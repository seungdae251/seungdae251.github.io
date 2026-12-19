import {mountQuestions, questionNav} from './question-rail.mjs';
import {installMediaFallback, mediaPlan, renderMedia} from '../media.mjs';
import {mount as mountSearch} from './search.mjs';
import {courses} from './stories.mjs';
import {mountNews} from './news.mjs';

function memorialFigure({data, lang, t}) {
  const source = data.sources.find(row => row.id === 'photo-sonmy-memorial-sculpture');
  if (source?.graphicImage) return '';
  const item = source?.media?.find(media => !media.sensitive && !media.graphicImage && media.src?.startsWith('/media/'));
  if (mediaPlan(item, lang).type !== 'image') return '';
  return `<div class="ih-photo">${renderMedia(item, lang, t)}</div>`;
}

export function mountHome(root, ctx) {
  const {t, esc, storiesURL, courseURL, timelineURL} = ctx;
  const home = document.createElement('div');
  home.className = 'ih-home';
  root.replaceChildren(home);

  const hero = document.createElement('div');
  hero.className = 'ih-hero';
  const titleTags = new Map([['<br>', '<br> '], ['<em>', '<em>'], ['</em>', '</em>']]);
  const title = t('heroTitle').split(/(<br>|<em>|<\/em>)/u).map(part => titleTags.get(part) ?? esc(part)).join('');
  const eventById = new Map(ctx.data.events.map(event => [event.id, event]));
  const questions = courses.map(course => {
    const first = eventById.get(course.steps[0].id).date.slice(0, 4);
    const last = eventById.get(course.steps.at(-1).id).date.slice(0, 4);
    return `<li><a data-home-course="${esc(course.id)}" href="${esc(courseURL(course.id, 1))}">
      <span class="ih-course-years">${esc(first===last?first:first+' – '+last)}</span>
      <span class="ih-course-question">${esc(t(course.question))}</span><span aria-hidden="true" class="ih-arrow">→</span>
    </a></li>`;
  }).join('');
  hero.innerHTML = `<div class="ih-lead"><h1>${title}</h1>
      <p>${esc(t('heroDescription').replaceAll('<br>', ' '))}</p></div>
    <section class="ih-courses" aria-labelledby="ih-course-title">
      <div class="ih-course-heading qr-header"><h2 id="ih-course-title"><a href="${esc(storiesURL)}">${esc(t('prQuestions'))} <span>${esc(t('prSeeAll'))} →</span></a></h2>
        <a class="ih-timeline" data-home-timeline href="${esc(timelineURL())}">${esc(t('previewPeriodHeading'))} <span aria-hidden="true">→</span></a>
        ${questionNav('ih-questions',ctx,true)}</div>
      <ul class="qr-track" id="ih-questions">${questions}</ul>
    </section>${memorialFigure(ctx)}`;
  const later = document.createElement('div');
  later.className = 'ih-after-results';
  const news = document.createElement('section');
  hero.append(news);
  const filterNews = mountNews(news, ctx);
  const reading = [...hero.querySelectorAll('.ih-courses, .ih-photo'), news];
  function arrangeReading(active) {
    const target = active ? later : hero;
    if (reading[0].parentElement !== target) target.append(...reading);
    later.hidden = !active;
    hero.classList.toggle('ih-searching', active);
    filterNews(new URLSearchParams(location.search).get('q') || '');
  }
  const {finder} = mountSearch(home, {...ctx, onSearchActive:arrangeReading});
  // Keep the live finder inside the search component's delegated event scope.
  finder.replaceWith(hero);
  const label = finder.querySelector('.ps-query-label');
  const heading = document.createElement('div');
  heading.className = 'ih-search-heading';
  label.replaceWith(heading);
  heading.append(label);
  heading.insertAdjacentHTML('beforeend', `<a href="#news">${esc(t('newsTitle'))} <span aria-hidden="true">↓</span></a>`);
  hero.querySelector('.ih-lead').append(finder);
  home.append(later);
  mountQuestions(home.querySelector('.ih-courses'),ctx);
  installMediaFallback(home);
}
