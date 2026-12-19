import {indexPreviews} from '../media-preview.mjs';
import {mediaPlan, mediaURL} from '../media.mjs';

function thumbnail(item, type, lang) {
  if (!item || item.sensitive || item.graphicImage || (item.searchType && item.searchType !== type)) return null;
  const plan = mediaPlan(item, lang);
  // A list must never load an external image, including a variant, on a reader's behalf.
  if (plan.type !== 'image' || !plan.src.startsWith('/media/')) return null;
  const {src, width, height, alt, caption, credit, source} = plan;
  return {src, width, height, alt, caption, credit, source,
    licenseName:item.licenseName || '', licenseUrl:mediaURL(item.licenseUrl)};
}

// An event can use its reviewed visual sources. A name, a creator credit or a
// shared event alone cannot identify a person's portrait or a particular edition.
export function createThumbnailResolver({data, lang}, extras = {}) {
  const previews = indexPreviews(data);
  const byId = rows => new Map(rows.map(row => [row.id, row]));
  const events = byId(data.events);
  const people = byId(data.people);
  const sources = byId(data.sources);

  return function thumbnailFor({type, id}) {
    const record = type === 'people' ? people.get(id) : type === 'events' ? events.get(id) :
      type === 'works' ? sources.get(id) || (events.get(id)?.workSourceId && events.get(id)) : null;
    if (!record || record.sensitive || record.graphicImage) return null;
    const entries = previews.get(id) || [];
    if (type === 'works' && sources.has(id) && entries[0]?.graphic) return null;
    const preferred = Object.hasOwn(extras, id) && thumbnail(extras[id], type, lang);
    if (preferred) return preferred;
    for (const item of record.media || []) {
      const image = thumbnail(item, type, lang);
      if (image) return image;
    }
    if (type !== 'events') return null;

    // Keep the memorial sculpture and the commemorative roll distinct in results.
    const sculpture = id === 'e-mylai' && entries.find(e => e.source.id === 'photo-sonmy-memorial-sculpture');
    for (const entry of sculpture ? [sculpture, ...entries] : entries) {
      const {source} = entry;
      if (entry.graphic || entry.context || source.sensitive || source.graphicImage) continue;
      for (const item of source.media || []) {
        const image = thumbnail(item, type, lang);
        if (image) return image;
      }
    }
    return null;
  };
}
