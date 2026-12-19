import {mediaURL} from './media.mjs';

export const LITERATURE_GENRES = ['novel','poetry','short-fiction'];
export const translationLanguages = ['ko','vi','en'];
export function literaryEdition(s) {
  return Boolean(s?.workId && LITERATURE_GENRES.includes(s.genre) &&
    (!s.translationOf || translationLanguages.includes(s.language)));
}

export function workFamily(source, sources) {
  if (!literaryEdition(source)) return [];
  return sources.filter(s => s.workId === source.workId && literaryEdition(s));
}

export function workRoot(family) {
  return family.find(s => !s.translationOf && !s.editionOf);
}

// Cross-title retrieval is an explicit work-ID join. It never joins on title similarity.
export function workSearchIndex(sources, bundles) {
  const index = new Map();
  for (const s of sources.filter(literaryEdition)) {
    const values = [s.originalTitle,s.workTitle,s.workingTitle,s.containerTitle,s.isbn,s.translator,
      s.published,...(s.creators || []),...bundles.map(b=>b.sources[s.id]?.title)];
    const previous = index.get(s.workId) || '';
    index.set(s.workId,previous+' '+values.filter(Boolean).join(' '));
  }
  return index;
}

export function editionLabel(s,t) {
  const role = t(s.translationOf ? 'edTranslated' : 'edOriginal');
  const kind = s.editionKind && s.editionKind !== 'translation' ? t('edKind_'+s.editionKind) : '';
  return [role,kind].filter(Boolean).join(' · ');
}

// In the standalone library the row opens its bibliography. In previews it opens that
// edition's own local record and the dialog history retains the previous edition.
export function editionPanel(source, sources, {t,esc,recordLink,compact=false}) {
  const family = workFamily(source,sources);
  const root = workRoot(family);
  if (!root) return '';
  const workTitle = root.workTitle || root.originalTitle;
  const translated = family.filter(s=>s.translationOf);
  const originals = family.filter(s=>!s.translationOf);
  const text = (key,values)=>esc(t(key,values));
  const title = (value,language)=>`<bdi lang="${esc(language)}">${esc(value)}</bdi>`;
  const count = family.length===1 ? text('edSingle') : text('edCount',{count:family.length});
  const heading = `${text('edWork')} · ${text('lang_'+root.language)} <strong>${title(workTitle,root.language)}</strong>`;
  const overview = [];
  function outline(label,items,field='originalTitle') {
    const titles = [...new Set(items.map(s=>s[field]).filter(Boolean))];
    if (titles.length) overview.push(`<div><dt>${label}</dt><dd>${titles.map(v=>title(v,items[0].language)).join(' · ')}</dd></div>`);
  }
  outline(text('edOtherTitle'), originals.filter(s=>s.editionKind==='alternate'));
  outline(text('edIn'), originals.filter(s=>s.containerTitle),'containerTitle');
  for (const lang of translationLanguages) {
    const items = translated.filter(s=>s.language===lang).sort((a,b)=>(a.published||'').localeCompare(b.published||''));
    const standard = items.filter(s=>!['special','volume'].includes(s.editionKind));
    outline(`${text('edTranslated')} · ${text('lang_'+lang)}`,standard.length?standard:items);
  }
  const external = (url, label) => {
    const href = mediaURL(url);
    return href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>` : '';
  };
  function row(s) {
    const current = s.id === source.id;
    const published = title(s.containerTitle || s.originalTitle,s.language);
    const label = recordLink && !current
      ? `<a ${compact?'data-lr-record':'data-detail'}="${esc(s.id)}" href="${esc(recordLink(s.id))}">${published}</a>`
      : `<strong>${published}</strong>`;
    const translator = s.translationOf ? (s.translator ? text('translatorLabel')+' · '+esc(s.translator) : text('edNoTranslator')) : '';
    const kind = s.editionKind && s.editionKind !== 'translation' ? text('edKind_'+s.editionKind) : '';
    const container = s.containerTitle ? `<span class="ed-in">${title(s.originalTitle,s.language)} · ${esc(s.locator)}</span>` : '';
    const links = [...new Set([s.url,...(s.verificationUrls||[])].map(url=>mediaURL(url)).filter(Boolean))];
    return `<li data-edition="${esc(s.id)}"${current?' aria-current="true"':''}>
      <div class="ed-date">${esc(s.published || t('lrNoDate'))}<span>${text('lang_'+s.language)}</span></div>
      <div class="ed-body"><div class="ed-title">${label}${current?`<span class="ed-now">${text('edCurrent')}</span>`:''}</div>
      ${container}<span>${[kind,translator].filter(Boolean).join(' · ')}</span>
      <span>${esc(s.publisher)}${s.isbn?' · ISBN '+esc(s.isbn):''}</span>
      <div class="ed-links">${external(s.url,text('link_'+s.linkKind))}
      ${links.length>1?`<details><summary>${text('edSources')} (${links.length-1})</summary>${links.slice(1).map((url,i)=>external(url,(i+1)+' · '+esc(new URL(url).hostname))).join('')}</details>`:''}</div></div></li>`;
  }
  function group(items,label) {
    if (!items.length) return '';
    items.sort((a,b) => translationLanguages.indexOf(a.language)-translationLanguages.indexOf(b.language)
      || (a.published || '9999').localeCompare(b.published || '9999') || a.id.localeCompare(b.id));
    return `<div class="ed-group"><h4>${text(label)} <span>${items.length}</span></h4><ol>${items.map(row).join('')}</ol></div>`;
  }
  const content = `<section class="ed-panel" data-work="${esc(root.workId)}">
    <div class="ed-heading">${heading}${root.creators?.length?`<span>${esc(root.creators.join(' · '))}</span>`:''}</div>
    ${root.workingTitle ? `<div class="ed-working">${text('edWorking')} · ${title(root.workingTitle,root.language)}</div>` : ''}
    ${overview.length?`<dl class="ed-overview">${overview.join('')}</dl>`:''}
    ${group(originals,'edOriginal')}${group(translated,'edTranslated')}
    <div class="ed-hint">${text('edHint')} ${translated.length?text('edBasis'):text('edUnverified')} ${text('edScope')}</div></section>`;
  return compact ? `<details class="ed-fold"><summary>${heading} · ${count}</summary>${content}</details>` : content;
}
