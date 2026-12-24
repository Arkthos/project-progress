'use strict';

// Run the page's own event handlers on in-memory elements. No browser or network.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const read = name => readFileSync(join(__dirname, name), 'utf8');

class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.dataset = {};
    this.style = {setProperty() {}};
    this.handlers = {};
    this.value = '';
  }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children = items; }
  setAttribute(key, value) { this[key] = value; }
  addEventListener(type, handler) { this.handlers[type] = handler; }
  querySelectorAll(selector) {
    const nodes = this.children.flatMap(n => [n, ...n.querySelectorAll('*')]);
    if (selector === '*') return nodes;
    if (selector === 'details') return nodes.filter(n => n.tag === 'details');
    if (selector === '[data-project]') return nodes.filter(n => n.dataset.project);
    if (selector === '.stage[open]') return nodes.filter(n => n.className === 'stage' && n.open);
    if (selector === '.package[open]') return nodes.filter(n => n.className === 'package' && n.open);
    throw new Error('Unexpected selector ' + selector);
  }
}

async function loadPage(failure, {onLoading, snapshot} = {}) {
  const ids = new Map();
  const find = id => {
    if (!ids.has(id)) ids.set(id, new Element('div'));
    return ids.get(id);
  };
  const document = {
    createElement: tag => new Element(tag),
    querySelector: find,
    querySelectorAll: selector => {
      if (selector === '#stages details') return find('#stages').querySelectorAll('details');
      return find('#project-tabs').querySelectorAll(selector);
    },
  };
  find('#status-filter').value = 'all';
  find('#content').hidden = true;
  find('#load-error').hidden = true;
  find('#freshness').textContent = '';
  const skipMarkup = read('index.html').match(/<a\b[^>]*\bhref="#roadmap"[^>]*>/)[0];
  find('#skip-roadmap').hidden = /\shidden(?:\s|>)/.test(skipMarkup);
  const fetch = async url => {
    if (failure === 'unavailable') return {ok: false};
    if (failure === 'malformed') return {ok: true, json: async () => ({
      schema_version: 1, projects: [{}], updated_at: '2026-12-22T13:30:00Z',
    })};
    assert.equal(url, 'data/progress.json');
    return {ok: true, json: async () => snapshot ?? JSON.parse(read(url))};
  };
  const loading = vm.runInNewContext(read('app.js'), {document, fetch});
  if (onLoading) onLoading(find);
  await loading;
  if (failure) return find;
  assert.equal(find('#load-error').hidden, true);
  assert.equal(find('#content').hidden, false);
  const button = id => find('#project-tabs').children.find(n => n.dataset.project === id);
  const input = (id, event, value) => {
    find(id).value = value;
    find(id).handlers[event]();
  };
  const details = () => find('#stages').querySelectorAll('details');
  return {
    find,
    search: query => input('#search', 'input', query),
    filter: status => input('#status-filter', 'change', status),
    click: id => find(id).handlers.click(),
    button,
    project: id => button(id).handlers.click(),
    open: () => details().filter(n => n.open).map(n => n.children[0].children[0].textContent),
    toggle: id => {
      const node = details().find(n => n.children[0].children[0].textContent === id);
      node.open = !node.open;
    },
    results: () => find('#results').textContent,
    empty: () => !find('#empty').hidden,
  };
}

test('a temporary search does not undo Collapse all', async () => {
  const ui = await loadPage();
  ui.click('#collapse-all');
  ui.search('WP-180');
  assert.deepEqual(ui.open(), ['P8', 'WP-180']);
  assert.equal(ui.results(), '1 item shown');
  ui.search('');
  assert.deepEqual(ui.open(), []);
  assert.equal(ui.results(), '50 items shown');
});

test('clearing the last of two filters restores expanded packages, even after zero matches', async () => {
  const ui = await loadPage();
  ui.click('#expand-all');
  const before = ui.open();
  assert.equal(before.length, 59);
  ui.filter('done');
  ui.search('no such item');
  assert.equal(ui.empty(), true);
  assert.equal(ui.results(), '0 items shown');
  ui.search('');
  assert.equal(ui.empty(), false);
  ui.click('#collapse-all');
  ui.filter('all');
  assert.deepEqual(ui.open(), before);
});

test('manual disclosure choices survive project changes without leaking to the same stage ID', async () => {
  const ui = await loadPage();
  ui.click('#collapse-all');
  ui.toggle('P1');
  ui.toggle('WP-110');
  ui.search('WP-180');
  ui.project('casemate');
  assert.equal(ui.results(), '68 items shown');
  assert.ok(!ui.open().includes('P1'));
  ui.click('#collapse-all');
  ui.project('sparkforge');
  assert.deepEqual(ui.open(), ['P1', 'WP-110']);
  ui.project('casemate');
  assert.deepEqual(ui.open(), []);
});

test('a nested milestone search opens the containing package only temporarily', async () => {
  const ui = await loadPage();
  ui.project('vecna');
  ui.click('#collapse-all');
  ui.search('vwp-12');
  assert.deepEqual(ui.open(), ['P05', 'P05-milestone']);
  assert.equal(ui.results(), '1 item shown');
  ui.search('');
  assert.deepEqual(ui.open(), []);
  assert.equal(ui.results(), '10 items shown');
});

test('project activation keeps the same button nodes and updates the pressed state', async () => {
  const ui = await loadPage();
  const projects = ['sparkforge', 'vecna', 'casemate', 'codexarcanum'];
  const original = projects.map(id => ui.button(id));
  for (const selected of projects) {
    ui.project(selected);
    projects.forEach((id, i) => {
      assert.equal(ui.button(id), original[i]);
      assert.equal(ui.button(id)['aria-pressed'], String(id === selected));
    });
  }
});

test('unavailable or unrenderable data never presents a verified freshness claim', async () => {
  for (const reason of ['unavailable', 'malformed']) {
    const find = await loadPage(reason);
    assert.equal(find('#content').hidden, true);
    assert.equal(find('#updated').textContent, 'Snapshot unavailable');
    assert.equal(find('#load-error').hidden, false);
    assert.equal(find('#freshness').textContent, '');
  }
});

test('the skip link is available only when its keyboard target is ready', async () => {
  const target = read('index.html').match(/<section\b[^>]*\bid="roadmap"[^>]*>/)[0];
  const snapshot = {
    schema_version: 1,
    updated_at: '2026-12-24T00:00:00Z',
    projects: [{
      id: 'fictional-project', name: 'Fictional project', source_revision: 'abcdef0',
      stages: [], events: [], next: [], blockers: [],
    }],
  };
  const onLoading = find => {
    assert.equal(find('#content').hidden, true);
    assert.equal(find('#skip-roadmap').hidden, true, 'no skip link to hidden content');
  };
  const {find} = await loadPage(undefined, {onLoading, snapshot});
  assert.equal(find('#skip-roadmap').hidden, false);
  assert.match(target, /\btabindex="-1"/);
  for (const failure of ['unavailable', 'malformed']) {
    const failed = await loadPage(failure, {onLoading});
    assert.equal(failed('#load-error').hidden, false);
    assert.equal(failed('#skip-roadmap').hidden, true);
  }
});
