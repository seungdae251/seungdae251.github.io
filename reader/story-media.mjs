import {LITERATURE_GENRES} from '../core.mjs';
import {editionLabel, literaryEdition} from '../editions.mjs';
import {term} from '../i18n.mjs';
import {installMediaFallback, mediaPlan, mediaURL, renderMedia} from '../media.mjs';
import {indexPreviews} from '../media-preview.mjs';

const previewsByArchive = new WeakMap();
const linkLabels = {catalog:'storyMediaCatalog', document:'storyMediaDocument'};

function materials(data, eventIds, personId) {
  if (!previewsByArchive.has(data)) previewsByArchive.set(data, indexPreviews(data));
  const previews = previewsByArchive.get(data);
  const selected = data.events.filter(event => eventIds.includes(event.id));
  const direct = new Set(selected.flatMap(event => [event.imageSourceId, event.workSourceId, ...event.sourceIds]));
  const personal = new Set(data.people.find(person => person.id === personId)?.sourceIds);
  const related = new Map();
  const contextual = new Set();
  const depicted = new Set(selected.flatMap(event => (previews.get(event.id) || []).map(entry => entry.source.id)));
  for (const source of data.sources) {
    const byPerson = personal.has(source.id) || source.creatorIds?.includes(personId);
    const byEvent = direct.has(source.id) || source.relatedEventIds?.some(id => eventIds.includes(id));
    if (!byEvent && !byPerson) continue;
    for (const id of source.contextMediaSourceIds || []) contextual.add(id);
    const preview = previews.get(source.id)?.[0];
    const visual = depicted.has(source.id) || (preview && !preview.contextOnly && !source.visualEventIds);
    related.set(source.id, {
      source, visual, personal: byPerson && !byEvent,
      graphic: preview?.graphic || selected.some(event => event.graphicImage && event.sourceIds.includes(source.id) && visual)
    });
  }
  for (const id of contextual) {
    if (related.has(id)) continue;
    const preview = previews.get(id)?.[0];
    if (preview?.source.media?.length) related.set(id, {...preview, visual:true, context:true});
  }
  return Array.from(related.values());
}

function imageMarkup(item, {lang, t, esc}) {
  const image = mediaPlan(item, lang);
  if (image.type !== 'image') return '';
  const markup = renderMedia(item, lang, t);
  if ([image.src, ...image.variants.map(variant => variant.src)].every(src => /^\.?\/media\//.test(src))) return markup;
  return `<button type="button" class="btn" data-load-picture>${esc(t('storyMediaExternal'))}</button>
    <template>${markup}</template>`;
}

function material(entry, ctx) {
  const {source, graphic, visual, personal, context} = entry;
  const {t, bundle, esc} = ctx;
  const recording = source.genre === 'opera-recording';
  const url = mediaURL(source.url);
  const original = source.originalTitle && source.originalTitle !== source.title
    ? `<small>${esc(t(literaryEdition(source)?'edTitle':'originalTitle'))} · <bdi lang="${esc(source.language)}">${esc(source.originalTitle)}</bdi></small>` : '';
  const items = source.media || [];
  const notice = graphic || items.some(item => item.graphicImage || item.sensitive);
  const pictures = visual && !graphic ? items.filter(item => !item.sensitive && !item.graphicImage)
    .map(item => imageMarkup(item, ctx)).join('') : '';
  const metadata = [
    context ? t('mediaRelatedContext') : personal ? t('storyMediaPerson') : '',
    term(bundle, source.genre), t('lang_' + source.language), literaryEdition(source)?editionLabel(source,t):'', t(linkLabels[source.linkKind] || 'link_' + source.linkKind)
  ].filter(Boolean);
  const title = esc(source.title);
  const link = label => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  return `<div class="story-material" data-material="${esc(source.id)}">
    <small>${esc(metadata.join(' · '))}</small>
    ${notice ? `<strong class="story-notice">${esc(t('mediaGraphicNotice'))}</strong>` : ''}
    <strong>${url && !recording ? link(title) : title}</strong>
    ${original}
    <small>${esc(source.publisher)} · ${esc(source.access)}</small>
    ${LITERATURE_GENRES.includes(source.genre) ? `<small>${esc(t('literatureNote'))}</small>` : ''}
    ${recording && url ? `<p>${esc(source.note)}</p>${link(esc(t('storyMediaAlbum')))}` : ''}
    ${pictures}
  </div>`;
}

export function renderStoryMedia(ctx, eventIds = [], personId) {
  const {t, esc} = ctx;
  const rows = materials(ctx.data, eventIds, personId);
  if (!rows.length) return '';
  const featured = rows.filter(row => row.visual && (row.source.media?.length || row.source.genre === 'opera-recording'));
  const others = rows.filter(row => row.visual && !featured.includes(row));
  const references = rows.filter(row => !row.visual);
  const render = entries => entries.map(entry => material(entry, ctx)).join('');
  const disclosure = (key, entries) => entries.length
    ? `<details><summary>${esc(t(key, {count:entries.length}))}</summary>${render(entries)}</details>` : '';
  const visible = featured.length ? 0 : 2;
  return `<section class="story-media">
    <h3>${esc(t('storyMediaQuestion'))}</h3>
    ${featured.length ? `<div class="story-gallery">${render(featured)}</div>` : ''}
    ${render(others.slice(0, visible))}
    ${disclosure('storyMediaMore', others.slice(visible))}
    ${disclosure('storyMediaSources', references)}
  </section>`;
}

export function wireStoryMedia(root) {
  for (const section of root.querySelectorAll('.story-media')) {
    installMediaFallback(section);
    for (const button of section.querySelectorAll('[data-load-picture]')) {
      button.addEventListener('click', () => {
        const template = button.nextElementSibling;
        const figure = template.content.querySelector('figure');
        figure.tabIndex = -1;
        button.replaceWith(template.content);
        figure.focus({preventScroll:true});
      }, {once:true});
    }
  }
}
