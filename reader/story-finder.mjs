import {normalize, rank, searchableRecords} from './search.mjs';
import {sourceTopicsForEvent} from '../graph-rag.mjs';
import {term} from '../i18n.mjs';

const themes = ['diplomacy','civilian','justice','media','memory','peacework'];
const suggestedEvents = ['e-tet','e-phong','e-paris','e-us-march65','e-tribunal'];
const suggestedPeople = ['p-ho-chi-minh','p-thanh-phong','p-thanh-ha','p-phan-thi-kim-phuc','p-lee-kil-bora'];
const groups = {all:'psAll', events:'psEvents', people:'psPeople'};

function themeIndex(ctx, links, courses) {
  const {data, bundles} = ctx;
  const sources = new Map(data.sources.map(source => [source.id,source]));
  const members = new Map(themes.map(key => [key,new Set()]));
  const terms = new Map();
  for (const event of data.events) {
    const topics = new Set(event.topics);
    for (const course of courses) {
      if (course.theme && course.steps.some(step => step.id === event.id)) topics.add(course.theme);
    }
    for (const id of event.sourceIds) {
      for (const key of sourceTopicsForEvent(sources.get(id),event.id)) topics.add(key);
    }
    terms.set(event.id, Object.values(bundles).flatMap(bundle => [...topics].map(key => term(bundle,key))));
    for (const key of topics) {
      const group = members.get(key);
      if (!group) continue;
      group.add(event.id);
      for (const person of links.peopleForEvent(event.id)) group.add(person.id);
    }
  }
  return {members, terms};
}

export function mountFinder(root, ctx, links, courses, onChange) {
  const {esc, t, lang, bundle} = ctx;
  const records = searchableRecords(ctx, false);
  const {members, terms} = themeIndex(ctx,links,courses);
  const names = new Map(records.map(row => [row.id,row.title]));
  for (const row of records) {
    if (terms.has(row.id)) row.context += ' ' + normalize(terms.get(row.id).join(' '));
  }
  const typeButtons = Object.keys(groups).map(key => `<button type="button" data-filter="${key}" aria-controls="pr-results"></button>`).join('');
  function keywords(label, keys, attribute) {
    return `<section><h2>${esc(t(label))}</h2><div>${keys.map(key => {
      const name = attribute === 'theme' ? term(bundle,key) : names.get(key);
      return `<button type="button" data-${attribute}="${esc(key)}">${esc(name)}</button>`;
    }).join('')}</div></section>`;
  }
  root.innerHTML = `<form class="pr-search" role="search" aria-label="${esc(t('prFind'))}">
    <div class="pr-input">
      <input type="search" id="pr-query" aria-label="${esc(t('prFind'))}" placeholder="${esc(t('prHint'))}" autocomplete="off" aria-controls="pr-results">
      <button type="submit">${esc(t('boardSearchSubmit'))}</button>
    </div>
    <div class="pr-types" role="group" aria-label="${esc(t('psType'))}">${typeButtons}</div>
  </form>
  <div id="pr-results" hidden>
    <div class="pr-result-bar"><span role="status" tabindex="-1"></span><button type="button" data-hide>${esc(t('close'))} ×</button></div>
    <div class="pr-list"></div>
  </div>
  <div class="pr-shortcuts">
    ${keywords('topicLabel',themes,'theme')}
    ${keywords('psEvents',suggestedEvents,'topic')}
    ${keywords('psPeople',suggestedPeople,'topic')}
  </div>`;
  const input = root.querySelector('input');
  const results = root.querySelector('#pr-results');
  const shortcuts = root.querySelector('.pr-shortcuts');
  const list = results.querySelector('.pr-list');
  let type, theme, browsing, showAll;

  function paint() {
    const query = normalize(input.value);
    const tokens = query.split(' ').filter(Boolean);
    const selected = members.get(theme);
    const matches = records.filter(row => !selected || selected.has(row.id))
      .map(row => ({row, score:normalize(row.id) === query ? 15 : rank(row, query, tokens)}))
      .filter(match => match.score);
    for (const button of root.querySelectorAll('[data-filter]')) {
      const key = button.dataset.filter;
      const count = matches.filter(({row}) => key === 'all' || row.type === key).length;
      button.textContent = `${t(groups[key])} ${count}`;
      button.setAttribute('aria-pressed', String(type === key));
    }
    results.hidden = !showAll && !theme && !input.value.trim() && type === 'all';
    shortcuts.hidden = !browsing || !results.hidden;
    if (results.hidden) {
      list.replaceChildren();
      return;
    }
    const shown = matches.filter(({row}) => type === 'all' || row.type === type);
    shown.sort((first, second) => second.score - first.score ||
      first.row.type.localeCompare(second.row.type) || first.row.title.localeCompare(second.row.title, lang));
    const count = shown.length ? t('psCount',{count:shown.length}) : t('psEmpty');
    results.querySelector('[role=status]').textContent = theme ? term(bundle,theme) + ' · ' + count : count;
    list.innerHTML = shown.map(({row}) => `<button type="button" data-topic="${esc(row.id)}"><strong>${esc(row.title)}</strong>
      <small>${esc([t(groups[row.type]), ...row.meta].filter(Boolean).join(' · '))}</small></button>`).join('');
    list.scrollTop = 0;
  }

  function update() {
    const params = new URLSearchParams(location.search);
    for (const [key,value] of Object.entries({q:input.value.trim(), type:type === 'all' && !showAll ? '' : type, theme})) {
      if (value) params.set(key,value);
      else params.delete(key);
    }
    onChange(params);
    paint();
  }
  function reset() {
    type = 'all';
    showAll = false;
    theme = '';
    input.value = '';
    update();
    input.focus();
  }
  input.addEventListener('input', () => {
    showAll = false;
    update();
  });
  root.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    if (results.hidden) {
      showAll = true;
      update();
    }
    list.querySelector('button')?.focus();
  });
  root.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && !results.hidden) {
      event.preventDefault();
      reset();
    }
    if (event.target === input && event.key === 'ArrowDown' && !results.hidden) {
      event.preventDefault();
      list.querySelector('button')?.focus();
    }
  });
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.filter) {
      type = button.dataset.filter;
      showAll = type === 'all' && !theme && !input.value.trim();
      update();
    }
    if (button.dataset.theme) {
      theme = button.dataset.theme;
      type = 'all';
      showAll = false;
      update();
      results.querySelector('[role=status]').focus();
    }
    if (button.hasAttribute('data-hide')) reset();
  });
  return {
    restore(params, showKeywords) {
      browsing = showKeywords;
      input.value = params.get('q') || '';
      theme = members.has(params.get('theme')) ? params.get('theme') : '';
      type = Object.hasOwn(groups,params.get('type')) ? params.get('type') : 'all';
      showAll = params.get('type') === 'all';
      paint();
    }
  };
}
