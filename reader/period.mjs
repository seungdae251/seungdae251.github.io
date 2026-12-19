import {dateLabel, filterEvents} from '../core.mjs';
import {chronologicalEvents} from '../map-chronology.mjs';
import {LANES as tracks} from '../graph-rag.mjs';

const batchSize = 24;
const filterKeys = ['q', 'region', 'timeline', 'setting', 'topic', 'kind', 'review', 'sort'];

function getFilterForm(events, {bundle, lang, t, esc}) {
  function select(key, label, options, placeholder) {
    const all = placeholder ? `<option value="">${esc(t(placeholder))}</option>` : '';
    return `<label>${esc(t(label))}<select name="${key}">${all}${options.map(([value, name]) =>
      `<option value="${esc(value)}">${esc(name)}</option>`).join('')}</select></label>`;
  }
  const labels = key => [...new Set(events.flatMap(e => e[key] || []))]
    .map(value => [value, bundle.terms[value] ?? value]).sort((a, b) => a[1].localeCompare(b[1], lang));
  return `<details class="pp-filters"><summary>${esc(t('filterTitle'))}</summary>
    <form id="pp-filters">
      <label>${esc(t('searchLabel'))}<input type="search" name="q" autocomplete="off"></label>
      ${select('timeline', 'laneLabel', tracks.map(lane => [lane, t('lane_' + lane)]), 'laneAll')}
      ${select('region', 'regionLabel', labels('region'), 'allRegions')}
      ${select('setting', 'settingFilter', labels('setting'), 'allSettings')}
      ${select('topic', 'topicLabel', labels('topics'), 'allTopics')}
      ${select('kind', 'kindLabel', labels('kind'), 'allKinds')}
      ${select('review', 'reviewLabel', labels('review'), 'allReviews')}
      ${select('sort', 'sortLabel', [['date-asc', t('sortOldest')], ['date-desc', t('sortNewest')], ['region', t('sortRegion')], ['title', t('sortTitle')]])}
      <div class="pp-filter-actions"><button type="submit" class="pp-primary">${esc(t('visualApply'))}</button>
        <button type="button" id="pp-clear-filters">${esc(t('reset'))}</button></div>
    </form></details>`;
}

export function mount(root, ctx) {
  const {data, bundle, lang, t, esc, openRecord, integrated = false} = ctx;
  const startYear = event => Number(event.date.slice(0, 4));
  const endYear = event => Number((event.endDate || event.date).slice(0, 4));
  const min = Math.min(...data.events.map(startYear));
  const max = Math.max(...data.events.map(endYear));
  const inputMin = integrated ? Math.min(min, 1900) : min;
  const inputMax = integrated ? Math.max(max, 2100) : max;
  const years = Array.from({length:max - min + 1}, (_, index) => min + index);
  const covers = (event, start, end) => endYear(event) >= start && startYear(event) <= end;
  const valid = (start, end) => Number.isInteger(start) && Number.isInteger(end) &&
    start >= inputMin && start <= end && end <= inputMax;
  let events, bins, from, to, layout, sort, selected;
  let lastFilterSignature, lastSearch;
  let limit = batchSize;
  const anchorYear = years.includes(1968) ? 1968 : min;
  const yearName = year => t('ppYear', {year, count:bins.get(year).length});
  const ticks = years.filter(year => year === min || year === max || (year % 10 === 0 && year - min >= 8 && max - year >= 8));
  root.innerHTML = `<div class="pp-page">
    <section class="pp-figure" aria-labelledby="pp-title">
      <div class="pp-chart-head"><h2 id="pp-title">${esc(t('ppChart'))}</h2><span class="pp-chart-readout" aria-hidden="true"></span></div>
      <div class="pp-plot" id="pp-chart" role="group" aria-labelledby="pp-title" aria-describedby="pp-hint" style="--years:${years.length}"></div>
      <div class="pp-axis" aria-hidden="true">${ticks.map(year => `<span style="--offset:${(year - min + .5) / years.length * 100}%" class="${year % 20 === 0 || year === min || year === max ? '' : 'pp-secondary'}">${year}</span>`).join('')}</div>
      <ul class="pp-legend">${tracks.map(track => `<li><i class="pp-dot pp-${track}" aria-hidden="true"></i>${esc(t('lane_' + track))}</li>`).join('')}</ul>
      <p class="pp-hint" id="pp-hint">${esc(t('ppHint'))}</p>
    </section>
    <form class="pp-controls" aria-label="${esc(t('ppRange'))}" novalidate>
      <label>${esc(t('ppFrom'))}<input id="pp-from" type="number" inputmode="numeric" min="${inputMin}" max="${inputMax}" required></label>
      <label>${esc(t('ppTo'))}<input id="pp-to" type="number" inputmode="numeric" min="${inputMin}" max="${inputMax}" required></label>
      <button type="submit" id="pp-apply" class="pp-primary">${esc(t('ppApply'))}</button>
      <div class="pp-shortcuts"><button type="button" id="pp-featured">${esc(t('ppSingle', {year:anchorYear}))}</button>
        <button type="button" id="pp-all">${esc(t('ppAll'))}</button></div>
      <p id="pp-error" role="alert" hidden>${esc(t('ppError', {min:inputMin, max:inputMax}))}</p>
    </form>
    ${integrated ? getFilterForm(data.events, ctx) : ''}
    <section id="pp-results" aria-labelledby="pp-period">
      ${integrated ? `<div class="pp-mode" role="group" aria-label="${esc(t('chronologyLayout'))}">
        <button type="button" data-pp-layout="unified">${esc(t('chronologyUnified'))}</button>
        <button type="button" data-pp-layout="tracks">${esc(t('chronologyTracks'))}</button></div>` : ''}
      <div class="pp-results-head"><h2 id="pp-period"></h2><p id="pp-count" role="status"></p></div>
      ${integrated ? '<div id="pp-tracks" hidden></div>' : ''}
      <ol class="pp-list"></ol><p id="pp-empty" hidden>${esc(t('ppEmpty'))}</p><button type="button" class="pp-more" hidden></button>
    </section></div>`;

  const find = selector => root.querySelector(selector);
  const plot = find('#pp-chart'), inputFrom = find('#pp-from'), inputTo = find('#pp-to');
  const error = find('#pp-error'), readout = find('.pp-chart-readout');
  const list = find('.pp-list'), more = find('.pp-more');
  const filtersForm = find('#pp-filters'), comparison = find('#pp-tracks');
  function drawPlot() {
    const previous = Number(plot.querySelector('[tabindex="0"]')?.dataset.year);
    const focus = from === to && bins.has(from) ? from : previous || anchorYear;
    plot.style.setProperty('--peak', Math.max(1, ...years.map(year => bins.get(year).length)));
    plot.innerHTML = years.map(year => {
      const records = bins.get(year);
      const dots = tracks.map(track => `<i class="pp-dot pp-${track}" aria-hidden="true"></i>`
        .repeat(records.filter(e => e.timeline === track).length));
      return `<button type="button" data-year="${year}" aria-label="${esc(yearName(year))}" tabindex="${year === focus ? 0 : -1}">${dots.join('')}</button>`;
    }).join('');
  }
  function row(event) {
    const note = event.dateDisputed ? `<span class="pp-dispute">${esc(t('dateDisputed'))}</span>` : '';
    const current = selected === event.id ? ' aria-current="true"' : '';
    return `<li><button type="button" data-period-record="${esc(event.id)}"${current}><span class="pp-date">${esc(dateLabel(event, lang))}${note}</span>
      <span class="pp-caption"><strong>${esc(event.title)}</strong><small>${esc(bundle.terms[event.kind] ?? event.kind)} · ${esc(event.place)}</small></span>
      <span class="pp-open" aria-hidden="true">↗</span></button></li>`;
  }
  function comparisonTable(records) {
    const byYear = new Map();
    for (const event of records) {
      // Keep a spanning event once, in the first year of the visible period it covers.
      const year = Math.max(from, startYear(event));
      if (!byYear.has(year)) byYear.set(year, Object.fromEntries(tracks.map(lane => [lane, []])));
      byYear.get(year)[event.timeline].push(event);
    }
    const ordered = [...byYear.keys()].sort((a, b) => sort === 'date-desc' ? b - a : a - b);
    const header = tracks.map(lane => `<th scope="col">${esc(t('lane_' + lane))}</th>`).join('');
    const rows = ordered.map(year => `<tr><th scope="row">${year}</th>${tracks.map(lane => {
      const eventsInCell = byYear.get(year)[lane];
      const content = eventsInCell.length ? `<ul>${eventsInCell.map(row).join('')}</ul>` : `<span class="pp-no-record">${esc(t('noLaneRecord'))}</span>`;
      return `<td data-pp-track="${lane}"><span class="pp-mobile-lane" aria-hidden="true">${esc(t('lane_' + lane))}</span>${content}</td>`;
    }).join('')}</tr>`).join('');
    return `<table aria-label="${esc(t('chronologyTracks'))}"><thead><tr><th scope="col">${esc(t('yearHeading'))}</th>${header}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  function showResults() {
    const results = valid(from, to) ? events.filter(event => covers(event, from, to)) : [];
    find('#pp-period').textContent = from === to ? String(from) : `${from} — ${to}`;
    find('#pp-count').textContent = t(results.length === 1 ? 'ppOne' : 'ppCount', {count:results.length});
    const compare = integrated && layout === 'tracks';
    list.hidden = compare;
    list.innerHTML = compare ? '' : (integrated ? results : results.slice(0, limit)).map(row).join('');
    if (comparison) {
      comparison.hidden = !compare || !results.length;
      comparison.innerHTML = comparison.hidden ? '' : comparisonTable(results);
      find('.pp-mode').querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed', String(button.dataset.ppLayout === layout)));
    }
    find('#pp-empty').hidden = results.length > 0;
    more.hidden = integrated || limit >= results.length;
    more.textContent = t('ppMore', {count:Math.min(batchSize, Math.max(0, results.length - limit))});
  }
  function update() {
    inputFrom.value = from;
    inputTo.value = to;
    error.hidden = valid(from, to);
    for (const input of [inputFrom, inputTo]) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
    for (const button of plot.children) {
      const year = Number(button.dataset.year);
      button.classList.toggle('pp-dim', year < from || year > to);
      button.setAttribute('aria-pressed', String(from === to && year === from));
    }
    readout.textContent = from === to ? yearName(from) : `${from} — ${to}`;
    showResults();
  }
  function restore() {
    const params = new URL(location.href).searchParams;
    const start = params.get('from'), end = params.get('to');
    from = start ? Number(start) : Math.min(min, Number(end || min));
    to = end ? Number(end) : Math.max(max, Number(start || max));
    if (!integrated && !valid(from, to)) { from = min; to = max; }
    const requested = params.get('layout');
    layout = ['tracks', 'unified'].includes(requested) ? requested : params.get('view') === 'compare' ? 'tracks' : 'unified';
    selected = integrated ? params.get('event') : '';
    const filters = integrated ? Object.fromEntries(filterKeys.map(key => [key, params.get(key) || ''])) : {};
    const signature = JSON.stringify(filters);
    if (lastFilterSignature !== signature) {
      events = integrated ? filterEvents(data, filters, lang) : chronologicalEvents(data.events);
      bins = new Map(years.map(year => [year, events.filter(event => covers(event, year, year))]));
      if (filtersForm) {
        for (const key of filterKeys) filtersForm.elements[key].value = filters[key] || (key === 'sort' ? 'date-asc' : '');
        if (lastFilterSignature === undefined) find('.pp-filters').open = Object.values(filters).some(Boolean);
      }
      sort = filters.sort;
      lastFilterSignature = signature;
      drawPlot();
    }
    limit = batchSize;
    lastSearch = location.search;
    update();
  }
  function changeURL(values) {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(values)) {
      if (value === null || value === '') url.searchParams.delete(key);
      else url.searchParams.set(key, String(value));
    }
    if (url.href !== location.href) {
      if (integrated) history.pushState(history.state, '', url);
      else history.replaceState(history.state, '', url);
    }
    restore();
  }
  function select(start, end) {
    const all = start === min && end === max;
    changeURL({from:all ? null : start, to:all ? null : end});
  }
  function focusYear(button) {
    const previous = plot.querySelector('[tabindex="0"]');
    if (previous) previous.tabIndex = -1;
    button.tabIndex = 0;
    readout.textContent = yearName(Number(button.dataset.year));
  }
  plot.addEventListener('focusin', event => focusYear(event.target));
  plot.addEventListener('pointerover', event => {
    const button = event.target.closest('[data-year]');
    if (button) readout.textContent = yearName(Number(button.dataset.year));
  });
  const restoreReadout = () => { readout.textContent = from === to ? yearName(from) : `${from} — ${to}`; };
  plot.addEventListener('pointerleave', restoreReadout);
  plot.addEventListener('focusout', restoreReadout);
  plot.addEventListener('keydown', event => {
    const year = Number(event.target.dataset.year);
    const destination = {ArrowLeft: year - 1, ArrowRight: year + 1, Home:min, End:max}[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    plot.querySelector(`[data-year="${Math.max(min, Math.min(max, destination))}"]`).focus();
  });
  plot.addEventListener('click', event => {
    const button = event.target.closest('[data-year]');
    if (button) { focusYear(button); select(Number(button.dataset.year), Number(button.dataset.year)); }
  });
  find('.pp-controls').addEventListener('submit', event => {
    event.preventDefault();
    const start = inputFrom.valueAsNumber, end = inputTo.valueAsNumber;
    if (valid(start, end)) { select(start, end); return; }
    const invalid = !Number.isInteger(start) || start < inputMin || start > inputMax ? inputFrom : inputTo;
    error.hidden = false;
    const other = invalid === inputFrom ? inputTo : inputFrom;
    other.removeAttribute('aria-invalid');
    other.removeAttribute('aria-describedby');
    invalid.setAttribute('aria-invalid', 'true');
    invalid.setAttribute('aria-describedby', 'pp-error');
    invalid.focus();
  });
  find('#pp-all').addEventListener('click', () => select(min, max));
  find('#pp-featured').addEventListener('click', () => select(anchorYear, anchorYear));
  find('#pp-results').addEventListener('click', event => {
    const button = event.target.closest('[data-period-record]');
    if (button) openRecord(button.dataset.periodRecord);
    const mode = event.target.closest('[data-pp-layout]');
    if (mode && mode.dataset.ppLayout !== layout) changeURL({layout:mode.dataset.ppLayout});
  });
  more.addEventListener('click', () => {
    const firstNew = limit;
    limit += batchSize;
    showResults();
    list.children[firstNew]?.querySelector('button')?.focus();
  });
  if (integrated) {
    filtersForm.addEventListener('submit', event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(filtersForm));
      if (values.sort === 'date-asc') values.sort = null;
      changeURL(values);
    });
    find('#pp-clear-filters').addEventListener('click', () => changeURL(Object.fromEntries(filterKeys.map(key => [key, null]))));
    window.addEventListener('popstate', () => {
      if (lastSearch !== location.search) restore();
    });
  }
  restore();
}
