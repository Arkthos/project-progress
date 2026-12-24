'use strict';

const labels = { done: 'Completed', in_progress: 'In progress', blocked: 'Blocked', not_started: 'Planned', deferred: 'Deferred' };
let snapshot;
let selected = 'sparkforge';
const disclosureByProject = new Map();
let unfilteredProject = null;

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
      selected = project.id;
      document.querySelector('#search').value = '';
      document.querySelector('#status-filter').value = 'all';
      renderProject();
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
  // Save the outgoing full view. Filtered matches open temporarily and must
  // never replace a reader's choices, even when all results disappear.
  if (unfilteredProject) {
    disclosureByProject.set(unfilteredProject, {
      stages: new Set([...container.querySelectorAll('.stage[open]')].map(node => node.dataset.stage)),
      packages: new Set([...container.querySelectorAll('.package[open]')].map(node => node.dataset.package)),
    });
  }
  const filtered = Boolean(query || filter !== 'all');
  unfilteredProject = filtered ? null : selected;
  const saved = disclosureByProject.get(unfilteredProject);
  container.replaceChildren();
  let visibleCount = 0;
  for (const stage of project.stages) {
    const matches = stage.packages.filter(item => (filter === 'all' || filter === item.status) && `${stage.id} ${stage.title} ${item.id} ${item.title} ${(item.steps || []).map(step => `${step.id} ${step.title}`).join(' ')}`.toLowerCase().includes(query));
    if (!matches.length) continue;
    visibleCount += matches.length;
    const details = element('details', undefined, 'stage');
    details.dataset.stage = `${project.id}-${stage.id}`;
    details.open = filtered || (saved ? saved.stages.has(details.dataset.stage) : stage.status === 'in_progress');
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
      pack.dataset.package = item.id;
      pack.open = saved ? saved.packages.has(item.id) : Boolean(query);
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
    selected = snapshot.projects.some(item => item.id === 'sparkforge') ? 'sparkforge' : snapshot.projects[0].id;
    renderCards();
    renderProject();
    document.querySelector('#updated').textContent = `Last reviewed ${format.format(updated)}`;
    const stale = Date.now() - updated.getTime() > 30 * 3600000;
    document.querySelector('#freshness').textContent = stale ? 'Update overdue · showing last verified snapshot' : 'Latest published snapshot';
    document.querySelector('#freshness').className = stale ? 'stale' : '';
    document.querySelector('#content').hidden = false;
    document.querySelector('#skip-roadmap').hidden = false;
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
