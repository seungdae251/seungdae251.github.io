import {dateLabel, uniqueSources} from '../core.mjs';
import {term} from '../i18n.mjs';
import {mediaURL} from '../media.mjs';
import {editionLabel, editionPanel, literaryEdition} from '../editions.mjs';
import {courses} from './stories.mjs';

// A language change may mount a new controller on the same dialog.
const controllers = new WeakMap();

export function mountRecordDialog({data, bundle, lang, t, esc, archiveURL, courseURL, storiesURL, placesURL, archiveLinks = false, thumbnailFor, exploreURL}) {
  const dialog = document.querySelector('#preview-record');
  const body = dialog.querySelector('#preview-record-body');
  controllers.get(dialog)?.abort();
  const controller = new AbortController();
  controllers.set(dialog,controller);

  const byID = rows => new Map(rows.map(row => [row.id, row]));
  const events = byID(data.events), people = byID(data.people), sources = byID(data.sources);
  const lookup = new Map([...events, ...people, ...sources]);
  let displayed = '';
  let opener = null;

  function recordLink(id) {
    const url = new URL(location.href);
    url.hash = new URLSearchParams({record:id}).toString();
    return url.pathname + url.search + url.hash;
  }
  function pick(id) {
    const record = lookup.get(id);
    if (!record) return '';
    const date = events.has(id) ? `${dateLabel(record,lang)} · ` : '';
    return `<a data-detail="${esc(id)}" href="${esc(recordLink(id))}">${esc(date + (record.displayName || record.title))}</a>`;
  }
  function group(title, items) {
    const rows = items.filter(Boolean);
    return rows.length ? `<section class="detail-group"><h3>${esc(title)}</h3><ul>${rows.map(item => `<li>${item}</li>`).join('')}</ul></section>` : '';
  }
  function reference(source) {
    const url = mediaURL(source.url);
    const label = esc(source.title);
    const link = url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>` : label;
    return link + `<small>${esc(t('link_' + source.linkKind))} · ${esc(term(bundle,source.genre))} · ${esc(source.access)}</small>`;
  }
  function evidence(ids) {
    return uniqueSources(ids.map(id => sources.get(id)).filter(Boolean)).map(reference);
  }
  function archiveLink(record, view, anchor, caption, filters = {}) {
    const url = new URL(archiveURL,location.href);
    url.searchParams.set('view',view);
    if (events.has(record.id)) url.searchParams.set('event',record.id);
    for (const [key,value] of Object.entries(filters)) url.searchParams.set(key,value);
    url.hash = anchor;
    return `<a class="btn detail-full" href="${esc(url.pathname + url.search + url.hash)}">${esc(t(caption))} →</a>`;
  }
  function originalViews(record) {
    if (!archiveLinks) return archiveLink(record,'timeline','selected-detail','boardOpenArchive');
    const links = [archiveLink(record,'timeline','selected-detail','timelineTab')];
    if(placesURL) links.push(`<a class="btn detail-full" href="${esc(placesURL+'&event='+encodeURIComponent(record.id))}">${esc(t('mpOpen'))} →</a>`);
    else links.push(archiveLink(record,'map','atlas-stage','mapTab',{'map-basemap':'outline'}));
    if (record.kind === '민간인 학살') {
      links.push(archiveLink(record,'tree','village-relationships','treeTab'));
    } else if (courses.find(course => course.id === 'voices').steps.some(step => step.id === record.id)) {
      links.push(archiveLink(record,'tree','relationship-examples','treeTab'));
    } else {
      links.push(archiveLink(record,'tree','relationship-directory','treeTab',{q:record.title}));
    }
    return group(t('viewLabel'),links);
  }
  function readingRoutes(id) {
    const topicURL = (storiesURL || `stories.html?lang=${lang}`) + '&topic=' + encodeURIComponent(id);
    const links = (courseURL ? courses : []).flatMap(course => {
      const position = course.steps.findIndex(step => step.id === id);
      if (position < 0) return [];
      const step = course.steps[position];
      return [`<a data-reading-course="${esc(course.id)}" href="${esc(courseURL(course.id,position+1))}">${esc(t(course.question))}</a>
        <small>${esc(t('prStep',{current:position+1,total:course.steps.length}))} · ${esc(step.label ? t(step.label) : events.get(id).title)}</small>`];
    });
    links.push(`<a href="${esc(topicURL)}">${esc(t('prExplore'))} →</a>`);
    return group(t('previewStoriesNav'),links);
  }
  function relatedEvent(edge, otherId) {
    const supporting = evidence(edge.sourceIds).join('');
    return `${pick(otherId)}<small>${esc(term(bundle,edge.type))}</small>${supporting}`;
  }
  function renderRecord(id) {
    const record = lookup.get(id);
    let meta, summary, sections;
    if (events.has(id)) {
      meta = [dateLabel(record,lang),term(bundle,record.kind),record.place];
      summary = record.summary;
      const edges = data.relations.filter(edge => edge.from === id || edge.to === id);
      sections = `<p class="review-detail">${esc(record.note)}</p>` + originalViews(record) + readingRoutes(id);
      if (record.workSourceId) sections += group(t('caseWork'),[pick(record.workSourceId)]);
      sections += group(t('relatedRecords'),edges.map(edge => relatedEvent(edge,edge.from === id ? edge.to : edge.from)));
      sections += group(t('linkedPeople'),record.people.map(pick));
      sections += group(t('sources'),evidence(record.sourceIds));
      if (archiveLinks) {
        const reading = data.sources.filter(s => s.reviewBatch && s.relatedEventIds?.includes(id));
        sections += group(t('lrContext'),reading.map(s => pick(s.id)));
      }
    } else if (people.has(id)) {
      meta = [t('boardKind_person'),record.originalName];
      summary = record.role;
      sections = readingRoutes(id) + group(t('relatedRecords'),data.events.filter(event => event.people.includes(id)).map(event => pick(event.id)));
      sections += group(t('caseWork'),data.sources.filter(source => source.creatorIds?.includes(id)).map(source => pick(source.id)));
      sections += group(t('personSources'),evidence(record.sourceIds));
    } else {
      meta = [term(bundle,record.genre),record.published,t('lang_' + record.language)];
      if (literaryEdition(record)) meta.push(editionLabel(record,t));
      summary = record.note;
      sections = `<p class="review-detail">${esc(record.publisher)}<br>${esc(record.access)}</p>`;
      if (record.locator) sections += `<p><b>${esc(t('lrLocator'))}</b> · <bdi lang="${esc(record.language)}">${esc(record.locator)}</bdi></p>`;
      if (record.doi) sections += `<p>DOI · ${esc(record.doi)}</p>`;
      if (record.reviewBatch) {
        const links = (record.verificationUrls || []).map(url => mediaURL(url)).filter(Boolean);
        sections += group(t('lrLocator'),links.map(href => {
          const url=new URL(href);
          const label=/\/pdf\/|\.pdf$/i.test(url.pathname) ? 'PDF' : t('link_journal');
          return `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)} · ${esc(url.hostname)} ↗</a>`;
        }));
      }
      sections += group(t('lrCites'),(record.citationSourceIds || []).map(pick));
      sections += group(t('lrCitedBy'),data.sources.filter(s => s.citationSourceIds?.includes(id)).map(s => pick(s.id)));
      if (literaryEdition(record)) {
        sections = editionPanel(record,data.sources,{t,esc,recordLink}) + sections;
      } else if (record.originalTitle && record.originalTitle !== record.title) {
        sections += `<p><b>${esc(t('originalTitle'))}</b> · <bdi lang="${esc(record.language)}">${esc(record.originalTitle)}</bdi></p>`;
      }
      // A catalogue entry can document both a release and its relationship to an earlier incident.
      const workEvents = new Set(data.events.filter(event => event.workSourceId === id).map(event => event.id));
      const subjects = data.relations.filter(edge => workEvents.has(edge.to) && edge.type === '작품과 추모' && edge.sourceIds.includes(id));
      sections += group(t('relatedRecords'),(record.relatedEventIds || []).map(pick));
      sections += group(t('caseSubject'),subjects.map(edge => relatedEvent(edge,edge.from)));
      sections += group(t('linkedPeople'),(record.creatorIds || []).map(pick));
      sections += group(t('sources'),[reference(record)]);
      if (archiveLinks) sections += archiveLink(record,'sources','explore','sourcesTab',{q:record.title,'material-type':record.genre,'material-language':record.language});
    }
    const pic = thumbnailFor?.({id,type:events.has(id)?'events':people.has(id)?'people':'works'});
    if (pic?.foundation) {
      sections = `<aside class="ps-photo-credit"><strong>${esc(t('psImageCredit'))}</strong>
        <a href="${esc(pic.source)}" target="_blank" rel="noopener noreferrer">${esc(pic.archive)} · ${esc(t('psPhotoPage'))} ↗</a>
        <span>${esc(pic.credit)}</span><small>${esc(pic.notice)}</small></aside>` + sections;
    } else if (pic && (!pic.cover || [...document.querySelectorAll('.ps-thumbnail')].some(img=>img.src===pic.src && img.naturalWidth))) {
      const rights = pic.licenseUrl ? ` · <a href="${esc(pic.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(pic.licenseName)}</a>` : '';
      sections += group(t('psImageCredit'),[`${esc(pic.caption)}<small><a href="${esc(pic.source)}" target="_blank" rel="noopener noreferrer">${esc(pic.credit)} ↗</a>${rights}</small>`]);
    }
    const explore = exploreURL?`<p><a data-gl-focus-link href="${esc(exploreURL+'&focus='+encodeURIComponent(id))}">${esc(t('glJump'))} →</a></p>`:'';
    body.innerHTML = `<p class="kicker detail-meta">${esc(meta.filter(Boolean).join(' · '))}</p>
      <h2 id="preview-record-title" tabindex="-1">${esc(record.displayName || record.title)}</h2><p>${esc(summary)}</p>${explore}${sections}`;
  }

  const currentId = () => new URLSearchParams(location.hash.slice(1)).get('record');
  const currentDepth = () => history.state?.previewTrail?.depth || 0;
  function pushRecord(id,depth) {
    history.pushState({...history.state,previewTrail:{depth}},'',recordLink(id));
  }
  // A bookmarked record also needs a local list entry to return to on dismissal.
  function addBaseForBookmark(id) {
    history.replaceState({...history.state,previewTrail:null},'',location.pathname + location.search);
    pushRecord(id,1);
  }
  function syncDialog() {
    const id = currentId();
    if (!lookup.has(id)) {
      if (dialog.open) {
        dialog.close();
        if (opener?.isConnected) opener.focus({preventScroll:true});
      }
      opener = null;
      displayed = '';
      return;
    }
    if (!currentDepth()) addBaseForBookmark(id);
    if (dialog.open && id === displayed) return;
    renderRecord(id);
    displayed = id;
    if (!dialog.open) dialog.showModal();
    // Going back to a parent record returns to the exact link followed there.
    const {child,scroll} = history.state.previewTrail;
    const focus = child && body.querySelector(`[data-detail="${CSS.escape(child)}"]`);
    (focus || body.querySelector('h2')).focus({preventScroll:true});
    dialog.scrollTop = scroll || 0;
  }
  function openRecord(id) {
    if (!lookup.has(id) || displayed === id) return;
    if (dialog.open) {
      const trail = {...history.state.previewTrail,child:id,scroll:dialog.scrollTop};
      history.replaceState({...history.state,previewTrail:trail},'');
    } else {
      opener = document.activeElement;
    }
    pushRecord(id,dialog.open ? currentDepth()+1 : 1);
    syncDialog();
  }
  function dismiss() {
    const depth = currentDepth();
    if (depth) history.go(-depth);
    else {
      history.replaceState(history.state,'',location.pathname + location.search);
      syncDialog();
    }
  }
  dialog.addEventListener('click',event => {
    if (event.target.closest('[data-dismiss]')) return dismiss();
    if (event.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dismiss();
      return;
    }
    const anchor = event.target.closest('[data-detail]');
    if (anchor && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey && event.button === 0) {
      event.preventDefault();
      openRecord(anchor.dataset.detail);
    }
  },{signal:controller.signal});
  dialog.addEventListener('cancel',event => { event.preventDefault(); dismiss(); },{signal:controller.signal});
  return {openRecord,recordLink,syncDialog};
}
