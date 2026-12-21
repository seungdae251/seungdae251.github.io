import {mountHome} from './integrated-home.mjs';
import {searchImages} from './search-images.mjs';
import {mount as mountTimeline} from './period.mjs';
import {mount as mountCourse} from './stories.mjs';
import {mountRecordDialog} from './record-dialog.mjs';

const languages = {ko:'한국어', vi:'Tiếng Việt', en:'English'};
const tools = [
  ['treeTab', 'tree'], ['sourcesTab', 'sources'],
  ['dbTab', 'database'], ['ragTab', 'graphrag'],
];

export async function mountIntegrated(root, ctx) {
  const {lang, t, esc, data} = ctx;
  const params = new URLSearchParams(location.search);
  const view = params.get('view');
  const published = document.body.hasAttribute('data-public-reader');
  const archivePath = published ? './archive.html' : '../index.html';
  const archiveURL = archivePath + '?lang=' + lang;
  // A saved archive tool link can be opened on the preview path as well.
  if (view === 'map' || tools.some(([, key]) => view === key) || params.get('orientation') === 'horizontal') {
    location.replace(archivePath + location.search + location.hash);
    return;
  }
  const section = ['compare','timeline','period'].includes(view) ? 'timeline' : ['places','stories','literature','connections'].includes(view) ? view : 'home';
  const navKeys = {home:'previewSearchNav',timeline:'previewPeriodNav',places:'mpNav',stories:'previewStoriesNav',literature:'lrNav'};
  const homeURL = (published ? './' : 'integrated.html') + '?lang=' + lang;
  const exploreURL = homeURL + '&view=connections';
  const timelineURL = () => homeURL + (published ? '&view=period' : '&view=timeline');
  const storiesURL = homeURL + '&view=stories';
  const courseURL = (id, step = 1) => storiesURL + '&course=' + encodeURIComponent(id) + '&step=' + encodeURIComponent(step);
  const placesURL = homeURL + '&view=places';
  const navURLs = {home:homeURL, timeline:timelineURL(), places:placesURL, stories:storiesURL, literature:homeURL + '&view=literature'};
  const links = tools.map(([label, key]) =>
    `<a href="${esc(archiveURL + '&view=' + key + '#explore')}">${esc(t(label))}</a>`
  ).join('');
  document.documentElement.lang = lang;
  document.title = section === 'home' ? t('pageTitle') : t(section==='connections'?'glNav':navKeys[section]) + ' · ' + t('brand');
  root.innerHTML = `<a class="preview-skip" href="#integrated-main">${esc(t('skip'))}</a>
    <header class="ia-mast"><div class="preview-wrap ia-mast-inner">
      <a class="ia-brand" href="${esc(homeURL)}"><span class="ia-brand-mark" aria-hidden="true">기</span>
        <span><strong>${esc(t('brand'))}</strong><small>${esc(t('previewArchiveName'))}</small></span></a>
      <div class="ia-settings"><label><span>${esc(t('languageLabel'))}</span><select id="preview-language">
        ${Object.entries(languages).map(([code,name]) => `<option lang="${code}" value="${code}" ${lang === code ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label>
        <label><span>${esc(t('readingSize'))}</span><select id="reading-size">
        ${[100,115,130,150,200].map(n => `<option value="${n}">${n}%</option>`).join('')}</select></label></div>
    </div></header>
    <div class="preview-wrap"><nav class="ia-nav" aria-label="${esc(t('viewLabel'))}">
      ${Object.entries(navKeys).map(([key,title]) => `<a data-integrated-nav="${key}" href="${esc(navURLs[key])}" ${key === section ? 'aria-current="page"' : ''}>${esc(t(title))}</a>`).join('')}
      <details class="ia-tools"><summary>${esc(t('integratedTools'))}</summary><div>
        <a href="${esc(exploreURL)}" data-gl-link>${esc(t('glPreview'))}</a>${links}
        <a href="../board.html?lang=${lang}">${esc(t('boardTab'))}</a>
        <a href="../visual-search.html?lang=${lang}">${esc(t('visualLink'))}</a></div></details>
    </nav>
    <main id="integrated-main" tabindex="-1">${['home','places','literature','connections'].includes(section) ? '' : `<div class="preview-intro">
      <h1>${esc(t(section === 'timeline' ? 'previewPeriodHeading' : 'previewStoriesHeading'))}</h1>
      <p>${esc(t(section === 'timeline' ? 'previewPeriodIntro' : 'previewStoriesIntro'))}</p></div>`}
      <div id="integrated-view"></div></main></div>
    <dialog id="preview-record" aria-labelledby="preview-record-title">
      <div class="dialog-tools"><button type="button" class="btn" data-dismiss>${esc(t('close'))} <span aria-hidden="true">×</span></button></div>
      <div id="preview-record-body"></div></dialog>`;
  const toolMenu = root.querySelector('.ia-tools');
  document.addEventListener('click', event => {
    if (toolMenu.open && !toolMenu.contains(event.target)) toolMenu.open = false;
  });
  toolMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      toolMenu.open = false;
      toolMenu.querySelector('summary').focus();
    }
  });
  root.querySelector('#preview-language').addEventListener('change', event => {
    const url = new URL(location.href);
    url.searchParams.set('lang', event.target.value);
    location.assign(url.href);
  });
  const portrait = section === 'home' && !published
    ? (await import('./foundation-portraits.mjs')).foundationPortraits(ctx) : undefined;
  const thumbnailFor = section === 'home' ? searchImages(ctx, portrait) : null;
  const dialog = mountRecordDialog({...ctx, archiveURL, courseURL, storiesURL, placesURL, archiveLinks:true, thumbnailFor,
    exploreURL:section==='connections'?null:exploreURL});
  const viewCtx = {...ctx, ...dialog, integrated:true, archiveURL, storiesURL, courseURL, timelineURL, thumbnailFor};
  const target = root.querySelector('#integrated-view');
  if (section === 'home') mountHome(target, viewCtx);
  if (section === 'places') await (await import('./places.mjs')).mount(target,viewCtx);
  if (section === 'timeline') mountTimeline(target, viewCtx);
  if (section === 'stories') mountCourse(target, viewCtx);
  if (section === 'literature') (await import('./literature.mjs')).mount(target, viewCtx);
  if (section === 'connections') await (await import('./graph-lab.mjs')).mount(target,viewCtx);

  addEventListener('popstate', dialog.syncDialog);
  addEventListener('hashchange', dialog.syncDialog);
  const eventId = params.get('event');
  if (section === 'timeline' && location.hash === '#selected-detail' && data.events.some(event => event.id === eventId)) {
    // Resolve an archive detail bookmark directly without creating an extra history entry.
    history.replaceState(history.state, '', dialog.recordLink(eventId));
  }
  dialog.syncDialog();
  await import('../reading-size.mjs');
}
