'use strict';

const labels = { done: 'Completed', in_progress: 'In progress', blocked: 'Blocked', not_started: 'Planned', deferred: 'Deferred' };
let snapshot;
let selected = 'sparkforge';
const checkLabels = { verified: 'Evidence verified', open: 'Open', blocked: 'Blocked', not_run: 'Not run' };

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function statusNode(status) {
  return element('span', labels[status] || 'Unverified', `status ${status}`);
}

function sourceLink(label, url) {
  const node = element('a', label);
  if (/^https:\/\/github\.com\/Arkthos\//.test(url)) node.href = url;
  node.target = '_blank';
  node.rel = 'noopener noreferrer';
  return node;
}

function packages(project) {
  return project.stages.flatMap(stage => stage.packages);
}

function countedPackages(project) {
  return packages(project).filter(item => item.counted !== false);
}

function reviewDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: snapshot.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(snapshot.updated_at));
}

function shiftDate(date, days) {
  const shifted = new Date(date + 'T00:00:00Z');
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

function compareReviews(history, date, days) {
  const current = history.find(row => row.date === date);
  const previous = history.find(row => row.date === shiftDate(date, -days));
  if (!previous || !current) return 'Comparison unavailable';
  if (history.some(row => row.date > previous.date && row.date <= date && row.scope_changed)) return 'Scope changed';
  if (current.total !== previous.total) return 'Scope changed';
  const difference = current.done - previous.done;
  return difference > 0 ? '+' + difference + ' completed' : difference + ' completed';
}

function selectProject(id) {
  selected = id;
  document.querySelector('#search').value = '';
  document.querySelector('#status-filter').value = 'all';
  renderProject();
}

function renderActivity() {
  const date = reviewDate();
  const container = document.querySelector('#activity-cards');
  document.querySelector('#activity-date').textContent = 'Reviewed ' + date + ' · Costa Rica';
  container.replaceChildren();
  for (const project of snapshot.projects) {
    const history = project.history || [];
    const current = history.find(row => row.date === date);
    const weekRows = history.filter(row => row.date > shiftDate(date, -7) && row.date <= date);
    const known = weekRows.filter(row => row.new_events !== null);
    const weekEvents = known.reduce((sum, row) => sum + row.new_events, 0);
    const card = element('article', undefined, 'activity-card');
    const level = current?.new_events === null || current?.new_events === undefined ? 'Activity history unavailable' : current.new_events === 0 ? 'No new progress event recorded' : current.new_events + (current.new_events === 1 ? ' new progress event' : ' new progress events');
    const status = element('p', level, current?.new_events > 0 ? 'activity-new' : 'muted');
    const latest = project.events[0];
    card.append(element('h3', project.name), status);
    if (current?.recorded_events?.length) {
      for (const event of current.recorded_events) {
        const match = project.events.find(item => item.date === event.date && item.title === event.title);
        const entry = element('div', undefined, 'activity-event');
        entry.append(element('time', event.date, 'muted'), element('p', event.title, 'activity-title'));
        if (match) entry.append(element('p', match.description, 'activity-description'));
        card.append(entry);
      }
    } else if (latest) {
      card.append(element('p', 'Latest event · ' + latest.date, 'muted'), element('p', latest.title, 'activity-title'));
    }
    const stats = element('div', undefined, 'activity-stats');
    stats.append(element('div', '7-day activity: ' + (known.length ? weekEvents + ' recorded' + (known.length < 7 ? ' (partial history)' : '') : 'unavailable')), element('div', '7-day completion: ' + compareReviews(history, date, 7)));
    const open = element('a', 'View progress details', 'activity-link');
    open.href = '#roadmap';
    open.addEventListener('click', () => selectProject(project.id));
    card.append(stats, open);
    container.append(card);
  }
}

function renderTrend(project) {
  const container = document.querySelector('#review-trend');
  container.replaceChildren();
  const date = reviewDate();
  const history = project.history || [];
  const current = history.find(row => row.date === date);
  const summary = element('div', undefined, 'trend-grid');
  for (const [label, value] of [
    ['New events at latest review', current?.new_events ?? 'Unavailable'],
    ['Completion since yesterday', compareReviews(history, date, 1)],
    ['Completion in last 7 days', compareReviews(history, date, 7)]
  ]) {
    const item = element('div', undefined, 'trend-stat');
    item.append(element('span', label), element('strong', String(value)));
    summary.append(item);
  }
  container.append(summary);
  if (!history.length) return;
  const detail = element('details', undefined, 'review-history');
  detail.append(element('summary', 'Daily review history · ' + history.length + ' dates'));
  const table = element('table', undefined, 'history-table');
  const head = element('thead');
  const row = element('tr');
  for (const label of ['Review date', 'Completed / total', 'New events']) {
    const cell = element('th', label);
    cell.scope = 'col';
    row.append(cell);
  }
  head.append(row);
  table.append(head);
  const tbody = element('tbody');
  for (const record of [...history].reverse()) {
    const tr = element('tr');
    const scope = record.scope_changed ? ' (scope changed)' : '';
    const activity = element('td');
    if (record.recorded_events?.length) {
      const list = element('details', undefined, 'history-events');
      list.append(element('summary', String(record.new_events)));
      for (const event of record.recorded_events) list.append(element('p', event.date + ' · ' + event.title));
      activity.append(list);
    } else {
      activity.textContent = record.new_events === null ? 'Unknown' : String(record.new_events);
    }
    tr.append(element('td', record.date), element('td', record.done + ' / ' + record.total + scope), activity);
    tbody.append(tr);
  }
  table.append(tbody);
  detail.append(table, element('p', 'One row per successful local-date review. New events count newly recorded dated entries since the preceding review. Earliest available baseline and missing dates may limit comparisons.', 'activity-note'));
  container.append(detail);
}

function renderEvidence(project) {
  const container = document.querySelector('#validation-evidence');
  container.replaceChildren();
  for (const item of project.evidence || []) {
    const card = element('article', undefined, 'evidence-card');
    card.append(element('p', item.label, 'evidence-label'), element('strong', item.result, 'evidence-result'), element('p', item.scope, 'evidence-scope'));
    const foot = element('div', undefined, 'evidence-footer');
    foot.append(element('time', item.date), sourceLink('Source record ↗', item.source_url));
    card.append(foot);
    container.append(card);
  }
  if (!container.childElementCount) container.append(element('p', 'No structured validation evidence recorded for this review.', 'muted'));
}

function renderChecks(item) {
  const list = element('ul', undefined, 'check-list');
  for (const check of item.acceptance_checks || []) {
    const row = element('li', undefined, 'check-row');
    const label = element('span', checkLabels[check.status] || 'Unverified', 'check-label check-' + check.status);
    row.append(element('strong', check.title), label, element('p', check.detail), sourceLink('Evidence ↗', check.source_url));
    list.append(row);
  }
  return list;
}

function renderFocus(project) {
  const container = document.querySelector('#acceptance-focus');
  container.replaceChildren();
  for (const item of packages(project).filter(item => item.acceptance_checks?.length)) {
    const card = element('article', undefined, 'focus-card');
    const header = element('div', undefined, 'focus-head');
    header.append(element('span', item.id, 'package-id'), statusNode(item.status));
    card.append(header, element('h4', item.title));
    if (item.counted === false) card.append(element('p', 'Separately tracked draft · excluded from count', 'muted'));
    card.append(renderChecks(item));
    if (item.steps?.length) card.append(element('p', item.steps.filter(step => step.status === 'done').length + ' of ' + item.steps.length + ' nested items scoped complete · see roadmap for all statuses', 'muted'));
    container.append(card);
  }
  if (!container.childElementCount) container.append(element('p', 'No selected package checks recorded; consult the roadmap and open blockers below.', 'muted'));
}

function renderCards() {
  const cards = document.querySelector('#project-cards');
  const tabs = document.querySelector('#project-tabs');
  for (const project of snapshot.projects) {
    const items = countedPackages(project);
    const done = items.filter(item => item.status === 'done').length;
    const card = element('article', undefined, 'card');
    card.style.setProperty('--accent', ({codexarcanum:'#c7b8ff',sparkforge:'#b4efc8',casemate:'#a4c5ff',vecna:'#f5c58c'})[project.id] || '#a4c5ff');
    const header = element('div', undefined, 'card-head');
    const title = element('div');
    title.append(element('h2', project.name), element('p', project.subtitle, 'card-sub'));
    header.append(title, element('span', project.operating_status, 'badge'));
    const metric = element('div', undefined, 'metric');
    metric.append(element('strong', `${done} / ${items.length}`), element('span', `${project.unit} completed`));
    const bar = element('div', undefined, 'segments');
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', `${done} of ${items.length} ${project.unit} completed`);
    for (const item of items) bar.append(element('span', undefined, item.status));
    card.append(header, element('p', project.description, 'card-description'), element('p', project.relationship || '', 'card-relationship'), metric, bar, element('p', project.count_note, 'card-note'), element('p', project.headline, 'card-bottom'));
    cards.append(card);
    const tab = element('button', project.short_name);
    tab.type = 'button';
    tab.dataset.project = project.id;
    tab.addEventListener('click', () => {
      selectProject(project.id);
    });
    tabs.append(tab);
  }
}

function renderProject() {
  const project = snapshot.projects.find(item => item.id === selected);
  for (const tab of document.querySelectorAll('[data-project]')) tab.setAttribute('aria-pressed', String(tab.dataset.project === selected));
  document.querySelector('#project-title').textContent = project.name;
  document.querySelector('#project-description').textContent = project.description;
  document.querySelector('#roadmap-note').textContent = project.scope;
  const info = document.querySelector('#source-info');
  info.replaceChildren(element('span', `Source revision ${project.source_revision.slice(0, 7)}`), sourceLink('View roadmap ↗', project.source_url), element('span', 'Repository access required'));
  for (const source of project.supplemental_sources || []) info.append(sourceLink(source.label + ' ↗', source.url));
  renderTrend(project);
  renderEvidence(project);
  renderFocus(project);
  renderStages();
  const timeline = document.querySelector('#timeline');
  timeline.replaceChildren();
  for (const event of project.events) {
    const row = element('li');
    const date = element('time', event.date);
    date.dateTime = event.date;
    row.append(date, element('h3', event.title), element('p', event.description));
    timeline.append(row);
  }
  const next = document.querySelector('#next-steps');
  next.replaceChildren();
  for (const item of project.next) {
    const row = element('div', undefined, 'next-item');
    row.append(element('strong', item.title), element('p', item.description));
    next.append(row);
  }
  document.querySelector('#blockers').replaceChildren(...project.blockers.map(text => element('li', text)));
}

function renderStages() {
  const project = snapshot.projects.find(item => item.id === selected);
  const query = document.querySelector('#search').value.toLowerCase().trim();
  const filter = document.querySelector('#status-filter').value;
  const container = document.querySelector('#stages');
  const openIds = new Set([...container.querySelectorAll('.stage[open]')].map(node => node.dataset.stage));
  container.replaceChildren();
  let visibleCount = 0;
  for (const stage of project.stages) {
    const matches = stage.packages.filter(item => (filter === 'all' || filter === item.status) && `${stage.id} ${stage.title} ${item.id} ${item.title} ${(item.steps || []).map(step => `${step.id} ${step.title}`).join(' ')} ${(item.acceptance_checks || []).map(check => check.title).join(' ')}`.toLowerCase().includes(query));
    if (!matches.length) continue;
    visibleCount += matches.length;
    const details = element('details', undefined, 'stage');
    details.dataset.stage = `${project.id}-${stage.id}`;
    details.open = Boolean(query || filter !== 'all' || stage.status === 'in_progress' || openIds.has(details.dataset.stage));
    const summary = element('summary');
    const counted = stage.packages.filter(item => item.counted !== false);
    const done = counted.filter(item => item.status === 'done').length;
    const progress = element('div', counted.length ? `${done} of ${counted.length} completed` : 'Draft · not counted', 'stage-progress');
    const bar = element('div', undefined, 'tiny-bar');
    const fill = element('span');
    fill.style.width = `${counted.length ? 100 * done / counted.length : 0}%`;
    bar.append(fill);
    progress.append(bar);
    summary.append(element('span', stage.id, 'stage-id'), element('span', stage.title, 'stage-name'), progress, statusNode(stage.status), element('span', '›', 'chevron'));
    const content = element('div', undefined, 'stage-content');
    content.append(element('p', stage.scope, 'stage-scope'));
    for (const item of matches) {
      const pack = element('details', undefined, 'package');
      pack.open = Boolean(query);
      const title = element('summary');
      title.append(element('span', item.id, 'package-id'), element('span', item.title), statusNode(item.status), element('span', '›', 'chevron'));
      const body = element('div', undefined, 'package-body');
      body.append(element('p', item.summary));
      if (item.counted === false) body.append(element('p', 'Unmerged draft · excluded from completion totals.'));
      if (item.recorded_status) body.append(element('p', `Recorded status: ${item.recorded_status}`));
      if (item.depends_on.length) body.append(element('p', `Depends on ${item.depends_on.join(', ')}.`));
      if (item.steps) {
        const milestones = element('div', undefined, 'milestones');
        for (const step of item.steps) {
          const row = element('div', undefined, 'milestone');
          const stepText = element('div');
          stepText.append(element('span', step.title));
          if (step.summary || step.depends_on.length) stepText.append(element('p', [step.summary, step.depends_on.length ? 'Depends on ' + step.depends_on.join(', ') : ''].filter(Boolean).join(' · '), 'step-detail'));
          row.append(element('span', step.id, 'package-id'), stepText, statusNode(step.status));
          milestones.append(row);
        }
        body.append(milestones);
      }
      if (item.acceptance_checks?.length) {
        body.append(element('h4', 'Selected package checks'), renderChecks(item));
      }
      body.append(sourceLink('Open source record ↗', item.source_url || project.package_source_url));
      pack.append(title, body);
      content.append(pack);
    }
    details.append(summary, content);
    container.append(details);
  }
  document.querySelector('#empty').hidden = visibleCount > 0;
  document.querySelector('#results').textContent = `${visibleCount} ${visibleCount === 1 ? 'item' : 'items'} shown`;
}

async function initialize() {
  try {
    const response = await fetch('data/progress.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Snapshot unavailable');
    snapshot = await response.json();
    if (snapshot.schema_version !== 1 || !Array.isArray(snapshot.projects) || !snapshot.projects.length) throw new Error('Unsupported snapshot');
    const updated = new Date(snapshot.updated_at);
    if (!Number.isFinite(updated.getTime())) throw new Error('Invalid timestamp');
    const format = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Costa_Rica', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    document.querySelector('#updated').textContent = `Last reviewed ${format.format(updated)}`;
    const stale = Date.now() - updated.getTime() > 30 * 3600000;
    document.querySelector('#freshness').textContent = stale ? 'Update overdue · showing last verified snapshot' : 'Latest published snapshot';
    document.querySelector('#freshness').className = stale ? 'stale' : '';
    selected = snapshot.projects.some(item => item.id === 'sparkforge') ? 'sparkforge' : snapshot.projects[0].id;
    renderActivity();
    renderCards();
    renderProject();
    document.querySelector('#content').hidden = false;
  } catch (error) {
    document.querySelector('#updated').textContent = 'Snapshot unavailable';
    document.querySelector('#load-error').hidden = false;
  }
}

document.querySelector('#search').addEventListener('input', renderStages);
document.querySelector('#status-filter').addEventListener('change', renderStages);
document.querySelector('#expand-all').addEventListener('click', () => document.querySelectorAll('#stages details').forEach(node => { node.open = true; }));
document.querySelector('#collapse-all').addEventListener('click', () => document.querySelectorAll('#stages details').forEach(node => { node.open = false; }));
initialize();
