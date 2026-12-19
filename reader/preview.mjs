import { mountRecordDialog } from './record-dialog.mjs';
import { languages, localizeData, resolveLanguage, translate } from '../i18n.mjs';

const pages = {
  search: { nav: 'previewSearchNav', heading: 'previewSearchHeading', intro: 'previewSearchIntro' },
  period: { nav: 'previewPeriodNav', heading: 'previewPeriodHeading', intro: 'previewPeriodIntro' },
  stories: { nav: 'previewStoriesNav', heading: 'previewStoriesHeading', intro: 'previewStoriesIntro' },
};
const page = document.body.dataset.preview;
const lang = resolveLanguage(new URLSearchParams(location.search).get('lang'));
const languageNames = { ko: '한국어', vi: 'Tiếng Việt', en: 'English' };
const preview = document.querySelector('#preview');
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[ch]);

async function loadJSON(file) {
  const response = await fetch(new URL('../' + file, import.meta.url));
  if (!response.ok) throw new Error(file);
  return response.json();
}

async function start() {
  const [base, catalogs, view] = await Promise.all([
    loadJSON('data.json'),
    Promise.all(languages.map(async language => [language, await loadJSON('locales/' + language + '.json')])),
    import('./' + page + '.mjs'),
  ]);
  const bundles = Object.fromEntries(catalogs);
  const bundle = bundles[lang];
  const t = (key, values) => translate(bundle, key, values);
  const data = localizeData(base, bundle, Object.values(bundles), lang);
  if (page === 'integrated') return view.mountIntegrated(preview, {data, base, bundle, bundles, lang, t, esc});
  const caption = pages[page];
  const archiveURL = '../index.html?lang=' + lang;
  const options = Object.entries(languageNames).map(([value, label]) =>
    `<option lang="${value}" value="${value}" ${value === lang ? 'selected' : ''}>${label}</option>`).join('');
  const navigation = Object.entries(pages).map(([name, item]) =>
    `<a href="${name}.html?lang=${lang}" ${name === page ? 'aria-current="page"' : ''}>${esc(t(item.nav))}</a>`).join('');

  document.documentElement.lang = lang;
  document.title = t(caption.heading) + ' · ' + t('brand');
  preview.innerHTML = `<a class="preview-skip" href="#preview-main">${esc(t('skip'))}</a>
    <header class="preview-mast"><div class="preview-wrap mast-inner">
      <a href="${archiveURL}" class="preview-brand"><span class="archive-mark" aria-hidden="true">≋</span>
        <span><b>${esc(t('brand'))}</b><small>${esc(t('previewArchiveName'))}</small></span></a>
      <label class="preview-language"><span>${esc(t('languageLabel'))}</span><select id="preview-language">${options}</select></label>
    </div></header>
    <div class="preview-wrap"><nav class="preview-nav" aria-label="${esc(t('viewLabel'))}">${navigation}</nav>
      <main id="preview-main" tabindex="-1"><div class="preview-intro">
        <h1>${esc(t(caption.heading))}</h1><p>${esc(t(caption.intro))}</p>
      </div><div id="preview-view"></div></main>
    </div><dialog id="preview-record" aria-labelledby="preview-record-title">
      <div class="dialog-tools"><button type="button" class="btn" data-dismiss>${esc(t('close'))} <span aria-hidden="true">×</span></button></div>
      <div id="preview-record-body"></div></dialog>`;
  document.querySelector('#preview-language').addEventListener('change', event => {
    const url = new URL(location.href);
    url.searchParams.set('lang', event.target.value);
    location.assign(url.href);
  });
  const {openRecord, recordLink, syncDialog} = mountRecordDialog({data, bundle, lang, t, esc, archiveURL});
  addEventListener('popstate', syncDialog);
  addEventListener('hashchange', syncDialog);
  view.mount(document.querySelector('#preview-view'), {data, base, bundle, bundles, lang, t, esc, openRecord, recordLink});
  syncDialog();
}

start().catch(error => {
  console.error(error);
  preview.textContent = {
    ko: '자료를 불러오지 못했습니다. 페이지를 새로 고쳐 주세요.',
    vi: 'Không thể tải tư liệu. Vui lòng tải lại trang.',
    en: 'The records could not be loaded. Please reload the page.'
  }[lang];
});
