import {mediaURL} from '../media.mjs';
import {normalize} from './search.mjs';

const kinds = {foundation:'newsFoundation', press:'newsPress', research:'newsResearch'};
const pageSize = 3;

function usable(item) {
  return item && Object.hasOwn(kinds, item.kind) && ['ko','vi','en'].includes(item.language)
    && typeof item.title === 'string' && item.title.trim() && mediaURL(item.url)
    && typeof item.publisher === 'string' && typeof item.firstSeen === 'string';
}

export function mountNews(section, {t, esc, lang}) {
  section.id = 'news';
  section.className = 'ih-news';
  section.tabIndex = -1;
  section.setAttribute('aria-labelledby', 'ih-news-title');
  section.innerHTML = `<h2 id="ih-news-title">${esc(t('newsTitle'))}</h2>
    <p class="ih-news-note">${esc(t('newsNote'))}</p>
    <p class="ih-news-status" role="status">${esc(t('newsLoading'))}</p>
    <ul class="ih-news-list" hidden></ul>
    <p class="ih-news-empty" hidden></p>
    <button type="button" data-news-more hidden>${esc(t('newsMore'))} <span aria-hidden="true">↓</span></button>`;
  const status = section.querySelector('.ih-news-status');
  const list = section.querySelector('.ih-news-list');
  const empty = section.querySelector('.ih-news-empty');
  const more = section.querySelector('[data-news-more]');
  const clock = new Intl.DateTimeFormat(lang, {dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Seoul'});
  let items, query = '', limit = pageSize, checking = false, lastCheck;

  function row(item) {
    const date = item.published ? t('newsPublished', {date:item.published}) : t('newsSeen', {date:item.firstSeen});
    return `<li>
      <span class="ih-news-meta">${esc(t(kinds[item.kind]))} · ${esc(t('lang_' + item.language))}</span>
      <a href="${esc(mediaURL(item.url))}" lang="${item.language}" target="_blank" rel="noopener noreferrer">${esc(item.title)} <span aria-hidden="true">↗</span></a>
      <span class="ih-news-byline"><bdi lang="${item.language}">${esc(item.publisher)}</bdi> · ${esc(date)}</span>
    </li>`;
  }

  function paint() {
    if (!items) return;
    const tokens = normalize(query).split(' ').filter(Boolean);
    const matches = items.filter(item => tokens.every(token => item.search.includes(token)));
    list.innerHTML = matches.slice(0, limit).map(row).join('');
    list.hidden = !matches.length;
    more.hidden = matches.length <= limit;
    empty.hidden = Boolean(matches.length);
    if (!matches.length) empty.textContent = items.length ? t('newsNoMatch', {query}) : t('newsEmpty');
  }

  more.addEventListener('click', event => {
    event.stopPropagation();
    const next = limit;
    limit += pageSize;
    paint();
    list.children[next]?.querySelector('a').focus();
  });

  async function refresh() {
    if (checking) return;
    checking = true;
    try {
      const response = await fetch(new URL('./news.json', import.meta.url), {cache:'no-store'});
      if (!response.ok) throw new Error('news.json');
      const data = await response.json();
      const {checkedAt, lastSuccessAt, total, succeeded, added, updated} = data;
      if (lastCheck && checkedAt === lastCheck) return;
      if (!Array.isArray(data.items) || !Number.isFinite(Date.parse(checkedAt))
        || ![total, succeeded, added, updated].every(n => Number.isInteger(n) && n >= 0)
        || succeeded > total) throw new Error('Invalid news snapshot');
      const notes = [t('newsChecked', {time:clock.format(new Date(checkedAt))}), t('newsCoverage', {total, succeeded})];
      if (succeeded) notes.push(t('newsDelta', {added, updated}));
      else if (lastSuccessAt) notes.push(t('newsLastGood', {time:clock.format(new Date(lastSuccessAt))}));
      status.textContent = notes.join(' · ');
      status.classList.toggle('ih-incomplete', !succeeded || succeeded < total);
      items = data.items.filter(usable).map(item => ({...item,
        search:normalize([item.title, item.publisher, item.published, t(kinds[item.kind]), t('lang_' + item.language)].join(' '))
      }));
      paint();
      lastCheck = checkedAt;
    } catch {
      lastCheck = null;
      status.textContent = t('newsUnavailable');
      status.classList.add('ih-incomplete');
    } finally {
      checking = false;
    }
  }

  refresh().then(() => {
    if (location.hash === '#news') requestAnimationFrame(() => section.scrollIntoView());
  });
  // A reader may leave the local preview open across the daily collection.
  const whenVisible = () => { if (!document.hidden) refresh(); };
  window.addEventListener('focus', whenVisible);
  window.addEventListener('pageshow', event => { if (event.persisted) whenVisible(); });
  document.addEventListener('visibilitychange', whenVisible);
  window.setInterval(whenVisible, 5 * 60 * 1000);
  return value => {
    if (value === query) return;
    query = value;
    limit = pageSize;
    paint();
  };
}
