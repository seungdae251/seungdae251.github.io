import {dateLabel} from '../core.mjs';
import {term} from '../i18n.mjs';
import {literaryEdition, workFamily, workRoot, workSearchIndex} from '../editions.mjs';

const types = {all:'psAll', events:'psEvents', works:'psWorks', people:'psPeople'};
const genres = {all:'psAll', literature:'psLiterature', music:'psMusic', art:'psArt', film:'psFilm'};
const workForms = {
  'e-us-mylai-poster': ['art', 'psPoster', 'psPosterForm'],
  'e-us-farmers-helicopters': ['art', 'psInstallation', 'psInstallationForm'],
  'e-kr-vietnam-pieta': ['art', 'psPieta', 'psSculpture'],
  'e-kr-untold': ['film', 'psDocumentary', 'psDocumentaryForm'],
  'e-us-mylai-recording': ['music', 'psOpera', 'psRecording']
};
const startingRecords = ['e-mylai', 'e-phong', 'e-ha', 'arc-mylai-folkways', 'b-sorrow-vi',
  'e-danang', 'e-kr-vietnam-pieta', 'p-thanh-phong', 'p-thanh-ha', 'p-do-ba',
  'b-nguyen-refugees','p-viet-nguyen'];

export function normalize(text) {
  return String(text ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').normalize('NFC')
    .toLowerCase().replaceAll('đ','d').replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
}

export function searchableRecords({data, bundles, bundle, lang, t}, includeWorks = true) {
  const allBundles = Object.values(bundles);
  function localized(collection, id, fields) {
    return allBundles.flatMap(b => fields.map(field => b[collection][id]?.[field] || ''));
  }
  function create(type, record, title, meta, names, context, genre = '') {
    const pin = startingRecords.indexOf(record.id);
    return {type, id:record.id, title, meta, genre, primary:normalize([title, ...names].join(' ')),
      context:normalize(context.join(' ')), pin:pin === -1 ? Infinity : pin};
  }
  function eventTerms(e) {
    return [...localized('events', e.id, ['title', 'place']), ...(e.aliases || []), e.date];
  }
  const rows = data.events.map(e => create('events', e, e.title, [dateLabel(e, lang), e.regionLabel],
    eventTerms(e), [...localized('events', e.id, ['summary']), ...e.people.flatMap(id => localized('people', id, ['name', 'qualifier']))]));

  for (const p of data.people) {
    rows.push(create('people', p, p.displayName, [p.role], [p.originalName, ...(p.aliases || []),
      ...localized('people', p.id, ['name', 'qualifier'])], localized('people', p.id, ['role'])));
  }
  if (!includeWorks) return rows;
  const eventById = new Map(data.events.map(e => [e.id, e]));
  const sourceById = new Map(data.sources.map(s => [s.id, s]));
  for (const [id, [genre, titleKey, formKey]] of Object.entries(workForms)) {
    const e = eventById.get(id);
    const s = e && sourceById.get(e.workSourceId);
    if (!s) continue;
    // The sculpture has reporting as its source. Open its unveiling record, which links both reports.
    const record = s.genre === 'news' ? e : s;
    rows.push(create('works', record, t(titleKey), [t(formKey)], [s.originalTitle, ...allBundles.map(b => b.ui[titleKey]), ...eventTerms(e)],
      [...localized('events', id, ['summary', 'workStory']), ...localized('sources', s.id, ['title', 'publisher']), ...(s.creators || [])], genre));
  }
  const workTerms = workSearchIndex(data.sources,allBundles);
  for (const s of data.sources.filter(literaryEdition)) {
    const eventNames = (s.relatedEventIds || []).filter(id => eventById.has(id)).flatMap(id => eventTerms(eventById.get(id)));
    const family = workFamily(s,data.sources);
    const original = workRoot(family);
    const row = create('works', s, s.title, [term(bundle, s.genre), t('lang_' + s.language), t(s.translationOf?'edTranslated':'edOriginal'), s.published?.slice(0, 4)],
      [s.originalTitle, s.workingTitle, s.containerTitle, s.translator, s.isbn, s.published, ...localized('sources', s.id, ['title'])],
      [...eventNames, workTerms.get(s.workId), ...localized('sources', s.id, ['publisher']),
        ...(s.creatorIds || []).flatMap(id => localized('people', id, ['name']))], 'literature');
    rows.push({...row, workId:s.workId, publishedTitle:normalize(s.originalTitle), originalId:original?.id,
      workTitle:original?.workTitle || original?.originalTitle, originalLanguage:original?.language,
      count:family.length,workingTitle:s.workingTitle,author:s.creators?.join(' · ')});
  }
  return rows;
}

export function rank(row, query, tokens) {
  if (!query) return 1;
  if (row.publishedTitle === query) return 12;
  if (normalize(row.title) === query) return 10;
  if (row.primary.includes(query)) return 7;
  const text = row.primary + ' ' + row.context;
  return tokens.every(token => text.includes(token)) ? 1 : 0;
}

// Rank each publication first, so an ISBN, translator or alternate title opens the
// matching record. A broad query defaults to the representative original-language record.
export function groupWorks(matches) {
  const seen = new Set();
  return matches.filter(row=>{
    if (!row.workId) return true;
    if (seen.has(row.workId)) return false;
    seen.add(row.workId);
    return true;
  });
}

export function mount(root, ctx) {
  const {t, esc, lang, openRecord} = ctx;
  const rows = searchableRecords(ctx);
  const params = new URLSearchParams(location.search);
  let query = params.get('q') || '';
  let type = Object.hasOwn(types, params.get('type')) ? params.get('type') : 'all';
  let genre = type === 'works' && Object.hasOwn(genres, params.get('genre')) ? params.get('genre') : 'all';
  let limit = 15;
  const text = (key, values) => esc(t(key, values));
  root.innerHTML = `<div class="ps-page">
    <div class="ps-finder">
      <label class="ps-query-label" for="ps-query">${text('psQuery')}</label>
      <div class="ps-input-wrap"><span class="ps-lens" aria-hidden="true"></span>
        <input id="ps-query" type="search" autocomplete="off" placeholder="${text('psPlaceholder')}" value="${esc(query)}">
        <button class="ps-clear" type="button" aria-label="${text('psClear')}">×</button>
      </div>
      <div class="ps-examples"><span>${text('psExamples')}</span>${['psMyLai','psThanh','psPieta'].map(key =>
        `<button type="button" data-ps-example="${key}">${text(key)}</button>`).join('')}</div>
    </div>
    <div class="ps-tools"><div class="ps-types" role="group" aria-label="${text('psType')}">
      ${Object.entries(types).map(([value,key]) => `<button type="button" data-ps-type="${value}">${text(key)}</button>`).join('')}
      </div><p class="ps-count" aria-live="polite" role="status"></p></div>
    <div class="ps-genres" role="group" aria-label="${text('psGenre')}"><span>${text('psGenre')}</span>
      ${Object.entries(genres).map(([value,key]) => `<button type="button" data-ps-genre="${value}">${text(key)}</button>`).join('')}
    </div><p class="ed-guide" hidden>${text('edGuide')}</p><div class="ps-results"></div></div>`;
  const page = root.querySelector('.ps-page');
  const input = page.querySelector('input');
  const results = page.querySelector('.ps-results');

  function thumbnail(pic) {
    if (!pic) return '';
    const credit = [pic.caption,pic.archive,pic.credit,pic.licenseName].filter(Boolean).join(' · ');
    return `<img class="ps-thumbnail${pic.foundation?' ps-foundation-photo':''}" src="${esc(pic.src)}" alt="${esc(pic.alt)}" title="${esc(credit)}"
      loading="lazy" decoding="async" referrerpolicy="no-referrer" width="72" height="78">`;
  }
  function photoSource(pic) {
    if(!pic?.foundation)return '';
    return `<a class="ps-photo-link" target="_blank" rel="noopener noreferrer" href="${esc(pic.source)}"
      title="${text('psPhotoPage')}">${text('psImageCredit')} · ${esc(pic.archive)} ↗<span>${esc(pic.credit)}</span></a>`;
  }
  results.addEventListener('load', event => {
    const img = event.target;
    if (!img.matches?.('.ps-thumbnail')) return;
    if (img.naturalWidth > 1 && img.naturalHeight > 1) img.classList.add('ps-loaded');
    else img.remove();
  },true);
  results.addEventListener('error', event => {
    if (event.target.matches?.('.ps-thumbnail')) event.target.remove();
  },true);

  function save() {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries({q:query.trim(), type, genre})) {
      if (key === 'q' ? !value : value === 'all') url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    history.replaceState(history.state, '', url);
  }
  function paint() {
    const needle = normalize(query);
    const tokens = needle.split(' ').filter(Boolean);
    const matches = groupWorks(rows.filter(r => (type === 'all' || r.type === type) && (genre === 'all' || r.genre === genre))
      .map(row => ({row, score:rank(row, needle, tokens),secondary:Boolean(row.originalId && row.originalId!==row.id)})).filter(match => match.score)
      .sort((a, b) => b.score - a.score || a.row.pin - b.row.pin ||
        a.secondary - b.secondary ||
        a.row.title.localeCompare(b.row.title, lang))
      .map(match => match.row));
    page.querySelector('.ps-clear').hidden = !query;
    page.querySelector('.ps-count').textContent = t('psCount', {count:matches.length});
    page.querySelector('.ps-genres').hidden = type !== 'works';
    const literature = type==='works' && genre==='literature';
    page.querySelector('.ed-guide').hidden = !literature;
    input.placeholder=t(literature?'edSearch':'psPlaceholder');
    ctx.onSearchActive?.(Boolean(query.trim()) || type !== 'all');
    page.querySelectorAll('[data-ps-type]').forEach(b => b.setAttribute('aria-pressed', String(type === b.dataset.psType)));
    page.querySelectorAll('[data-ps-genre]').forEach(b => b.setAttribute('aria-pressed', String(genre === b.dataset.psGenre)));
    results.classList.toggle('ps-overview', type === 'all');
    if (!matches.length) {
      results.innerHTML = `<div class="ps-empty"><p>${text('psEmpty')}</p><button type="button" data-ps-reset>${text('psReset')}</button></div>`;
      return;
    }
    results.innerHTML = (type === 'all' ? ['events', 'works', 'people'] : [type]).map(group => {
      const items = matches.filter(r => r.type === group);
      if (!items.length) return '';
      const shown = items.slice(0, type === 'all' ? (ctx.integrated && !needle ? 4 : 3) : limit);
      const label = t(group === 'works' ? 'psWorksSection' : types[group]);
      return `<section class="ps-group" data-ps-group="${group}">
        <h2>${esc(label)} <span>${items.length}</span></h2>
        <ul>${shown.map(r => {
          const pic=ctx.thumbnailFor?.(r);
          return `<li><button type="button" data-ps-record="${esc(r.id)}">
          <span class="ps-item-meta">${esc(r.meta.filter(Boolean).join(' · '))}</span>
          <span class="ps-item-title">${esc(r.title)}${r.author?`<small class="ed-author">${esc(r.author)}</small>`:''}</span>${thumbnail(pic)}
          ${r.workId ? `<span class="ed-route">${text('edWork')} · <bdi lang="${esc(r.originalLanguage)}">${esc(r.workTitle)}</bdi>${r.workingTitle?` · ${text('edWorking')} · ${esc(r.workingTitle)}`:''}${r.count>1?` · ${text('edCount',{count:r.count})} →`:''}</span>` : ''}</button>${photoSource(pic)}</li>`;
        }).join('')}</ul>
        ${shown.length === items.length ? '' : `<button type="button" class="ps-more" data-ps-more="${group}">${type === 'all' ? text('psBrowseAll', {type:t(types[group])}) : text('psMore')} <span aria-hidden="true">→</span></button>`}
        </section>`;
    }).join('');
  }
  function update() { limit = 15; save(); paint(); }
  input.addEventListener('input', () => {query = input.value; update();});
  page.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b || !b.matches('[data-ps-record],[data-ps-more],[data-ps-type],[data-ps-genre],[data-ps-example],[data-ps-reset],.ps-clear')) return;
    if (b.dataset.psRecord) { openRecord(b.dataset.psRecord); return; }
    if (b.dataset.psMore) {
      const oldCount = results.querySelectorAll('[data-ps-record]').length;
      if (type === 'all') {
        type = b.dataset.psMore; update(); page.querySelector(`[data-ps-type="${type}"]`).focus();
      } else {
        limit += 15; paint(); results.querySelectorAll('[data-ps-record]')[oldCount]?.focus();
      }
      return;
    }
    if (b.dataset.psType) {type = b.dataset.psType; genre = 'all';}
    if (b.dataset.psGenre) genre = b.dataset.psGenre;
    if (b.dataset.psExample || b.matches('[data-ps-reset], .ps-clear')) {
      query = b.dataset.psExample ? t(b.dataset.psExample) : '';
      if (!b.classList.contains('ps-clear')) {type = 'all'; genre = 'all';}
      input.value = query;
      input.focus();
    }
    update();
  });
  paint();
  return {finder: page.querySelector('.ps-finder')};
}
