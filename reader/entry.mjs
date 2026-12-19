// Old bookmarks address the original reader by view, filter or section.
// Preserve the full query and fragment, including chosen map pins.
const params = new URLSearchParams(location.search);
const view = params.get('view');
const archiveViews = ['compare','timeline','tree','map','database','sources','graphrag'];
const archiveFilters = ['event','village','layout','orientation','from','to','topic','timeline','setting','kind','region','review','sort','foundation-group'];
const legacy = archiveViews.includes(view) || (!view && (
  [...params.keys()].some(key=>archiveFilters.includes(key) || /^(map|material)-/.test(key)) ||
  /^#(explore|selected-detail|atlas-|horizontal-|relationship-|village-|about)/.test(location.hash)
));
if (legacy) {
  location.replace('./archive.html' + location.search + location.hash);
} else {
  await import('./preview.mjs');
}
