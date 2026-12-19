import {dateLabel} from '../core.mjs';
import {mediaPlan, mediaURL} from '../media.mjs';
import {term} from '../i18n.mjs';
import {buildStoryLinks} from './story-links.mjs';
import {mountFinder} from './story-finder.mjs';
import {renderAnswers} from './story-answers.mjs';
import {renderStoryMedia, wireStoryMedia} from './story-media.mjs';

export const courses = [
  {
    id:'trial', question:'prTrial', note:'prTrialNote', theme:'justice',
    steps:[
      {id:'e-phong', sources:['s-ph-testimony','evsrc-phong-study']},
      {id:'e-suit', sources:['evsrc-phong-trial','s-judgment']},
      {id:'e-first', sources:['evsrc-phong-trial']},
      {id:'e-appeal', sources:['evsrc-phong-appeal','s-judgment']},
    ],
  },
  {
    id:'paris', question:'prParis', note:'prParisNote', theme:'diplomacy',
    steps:[
      {id:'e-talks', sources:['c-nara-middle']},
      {id:'e-paris', sources:['s-paris','evsrc-paris-protocol']},
      {id:'e-us-withdrawal', sources:['c-nara-late']},
    ],
  },
  {
    id:'protest', question:'prProtest', note:'prProtestNote', theme:'peacework',
    steps:[
      {id:'e-us-ann-arbor', sources:['us-michigan-teachin']},
      {id:'e-us-march65', sources:['c-nara-middle']},
      {id:'e-us-veterans', sources:['c-nara-late']},
    ],
  },
  {
    id:'memory', question:'prArtMemory', note:'prArtMemoryNote', theme:'memory',
    steps:[
      {id:'e-kr-vietnam-pieta', sources:['mem-pieta','mem-pieta-khan']},
      {id:'e-kr-untold', sources:['mem-war-memories','mem-untold']},
    ],
  },
  {
    id:'images', question:'prImages', note:'prImagesNote', memorial:true,
    steps:[
      {id:'e-mylai', label:'prScene', sources:['arc-sonmy-pbs','mem-haeberle']},
      {id:'e-us-mylai-photos', label:'prPress', sources:['mem-haeberle','mem-pbs']},
      {id:'e-us-mylai-poster', label:'prPoster', sources:['mem-poster-moma','mem-poster-saam']},
    ],
  },
  {
    id:'geneva', question:'prGenevaVote', note:'prGenevaVoteNote', theme:'diplomacy',
    steps:[
      {id:'e-dienbienphu', sources:['ph-dien-sites','c-nara-early']},
      {id:'e-geneva', sources:['pol-geneva','s-country']},
      {id:'e-diem-referendum', sources:['pol-referendum','pol-ballot']},
    ],
  },
  {
    id:'ha-my', question:'prHaMyRites', note:'prHaMyRitesNote', theme:'memory',
    steps:[
      {id:'e-ha', sources:['s-ha-testimony','s-ha-chronology','s-kwon']},
      {id:'e-ha-my-memorial-2013', sources:['ha-my-nhandan-2013']},
      {id:'e-ha-my-memorial-2018', sources:['ha-my-thanhnien-2018']},
      {id:'e-ha-my-memorial-2023', sources:['ha-my-vnexpress-2023']},
    ],
  },
  {
    id:'dispatch', question:'prFirstDispatch', note:'prFirstDispatchNote', theme:'diplomacy',
    steps:[
      {id:'e-kr-offer-washington', sources:['kr-frus-1961-247']},
      {id:'e-kr-consent', sources:['c-nak-consent','kr-kdemo-debate']},
      {id:'e-kr-medical-saigon', sources:['kr-aks-deployment','op-dragon-defense-statistics']},
    ],
  },
  {
    id:'kim-phuc', question:'prKimPhuc', note:'prKimPhucNote', theme:'peacework',
    steps:[
      {id:'e-trang-bang', sources:['evsrc-kim-interview','ph-credit-review']},
      {id:'e-kim-phuc-paris', sources:['ph-paris-ceremony','ph-kim-foundation']},
    ],
  },
  {
    id:'pentagon-papers', question:'prPapers', note:'prPapersNote', theme:'media',
    steps:[
      {id:'e-us-papers', sources:['c-nara-late','evsrc-papers-release']},
      {id:'e-us-papers-ruling', sources:['us-papers-decision']},
    ],
  },
  {
    id:'binh-hoa', question:'prBinhHoa', note:'prBinhHoaNote', theme:'civilian',
    steps:[
      {id:'e-binh-hoa', sources:['evsrc-binhhoa-witness','v-binh-hoa-tuoitre','v-binh-hoa-nhandan']},
      {id:'e-binh-hoa-2026', sources:['press-binhhoa-2026']},
    ],
  },
  {
    id:'king-ali', question:'prKingAli', note:'prKingAliNote', theme:'peacework',
    steps:[
      {id:'e-us-king', sources:['en-stanford-beyond','c-nara-middle']},
      {id:'e-us-ali', sources:['evsrc-ali-records']},
    ],
  },
  {
    id:'tonkin', question:'prWarPowers', note:'prWarPowersNote',
    steps:[
      {id:'e-tonkin', sources:['s-tonkin','en-nsarchive-tonkin']},
      {id:'e-us-resolution', sources:['evsrc-tonkin-resolution']},
      {id:'e-us-war-powers', sources:['us-war-powers']},
    ],
  },
  {
    id:'voices', question:'prVoices', note:'prVoicesNote', memorial:true,
    steps:[
      {id:'e-mylai', label:'prWitness', sources:['arc-sonmy-pbs','arc-peers-vol1']},
      {id:'e-sonmy-reunion-2008', label:'prReunion', sources:['arc-sonmy-2008','arc-do-ba-2009']},
      {id:'e-us-mylai-recording', label:'prOpera', sources:['arc-mylai-folkways','arc-mylai-release']},
    ],
  },
  {
    id:'petition', question:'prTwoVillages', note:'prTwoVillagesNote', theme:'justice',
    steps:[
      {id:'e-phuoc-binh', sources:['v-dien-phuoc-government','v-dien-phuoc-ptq']},
      {id:'e-ha', sources:['s-ha-testimony','s-ha-chronology','s-kwon']},
      {id:'e-ha-phuoc-binh-petition-2026', sources:['arc-petition-foundation-2026','arc-petition-yonhap-2026']},
    ],
  },
  {
    id:'unification', question:'prReunification', note:'prReunificationNote',
    steps:[
      {id:'e-evacuation', sources:['c-nara-late']},
      {id:'e-end', sources:['s-country','c-nara-late']},
      {id:'e-vn-unification', sources:['mem-unification','mem-assembly-photos']},
    ],
  },
];

export function mount(root, ctx) {
  const {data, lang, t, esc, openRecord, bundle} = ctx;
  const links = buildStoryLinks(data);
  const people = new Map(data.people.map(row => [row.id, row]));
  const events = new Map(data.events.map(row => [row.id, row]));
  const sources = new Map(data.sources.map(row => [row.id, row]));
  let course, index, topic;
  let currentSearch;
  function restore() {
    currentSearch = location.search;
    const params = new URLSearchParams(location.search);
    const id = params.get('topic');
    topic = events.get(id) || people.get(id);
    course = topic ? {id, steps:links.route(id)} : courses.find(item => item.id === params.get('course'));
    const browsing = !course;
    root.querySelector('.pr-story').classList.toggle('pr-browsing',browsing);
    choices.hidden = !browsing;
    heading.hidden = browsing;
    reading.hidden = browsing;
    finder.restore(params, browsing);
    if (browsing) {
      heading.replaceChildren();
      track.replaceChildren();
      article.replaceChildren();
      return;
    }
    const initial = Number(params.get('step')) - 1;
    index = Number.isInteger(initial) && initial >= 0 && initial < course.steps.length ? initial : Math.max(0,course.steps.findIndex(step => step.id === id));
    const person = people.get(topic?.id);
    const question = topic ? t(person ? 'prWho' : 'prOrder',{name:person?.displayName || topic.title}) : t(course.question);
    const note = topic ? t(course.steps.length ? 'prChronology' : 'prNoEvent') : t(course.note);
    heading.innerHTML = `<div><button class="pr-back" type="button" data-featured>← ${esc(t('prBack'))}</button>
      <h2>${esc(question)}</h2>
      ${person ? `<p>${esc(person.role)} · <button type="button" data-cite="${esc(person.id)}">${esc(t('prOpen'))}</button></p>` : ''}
      <p>${esc(note)}</p></div>${course.memorial ? memorial() : ''}`;
    renderStep();
  }

  function reason(step) {
    if (!topic) return '';
    if (topic.id === step.id) return t('saFocus');
    if (people.has(topic.id)) return t(links.creatorSources(topic.id,step.id).length ? 'saMaterialCreator' : 'saRecordPerson');
    const link = links.related(topic.id).find(row => row.event.id === step.id);
    if (link.relations.length) return link.relations.map(edge => term(bundle, edge.type)).join(' · ');
    if (link.context) return t('saEditorial');
    return t(link.personIds.length ? 'saSharedPeople' : 'saSharedSources');
  }

  function memorial() {
    const item = sources.get('photo-sonmy-memorial-sculpture')?.media?.[0];
    const image = mediaPlan(item, lang);
    if (image.type !== 'image' || !image.src.startsWith('/media/')) return '';
    return `<figure class="pr-memorial"><img src="${esc(image.src)}" width="${image.width}" height="${image.height}" alt="${esc(image.alt)}">
      <figcaption>${esc(image.caption)} <span><a href="${esc(image.source)}" target="_blank" rel="noopener noreferrer">${esc(image.credit)}</a> ·
      <a href="${esc(mediaURL(item.licenseUrl))}" target="_blank" rel="noopener noreferrer">${esc(item.licenseName)}</a></span></figcaption></figure>`;
  }

  function sourceList(step) {
    return step.sources.map(id => {
      const s = sources.get(id);
      return `<li><a href="${esc(mediaURL(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.title)} <span aria-hidden="true">↗</span></a>
        <small>${esc(s.publisher)} · ${esc(s.access)}</small></li>`;
    }).join('');
  }

  root.innerHTML = `<div class="pr-story"><div class="pr-finder"></div><div class="pr-topic" tabindex="-1" hidden></div>
    <section class="pr-choices" aria-labelledby="pr-questions">
      <h2 id="pr-questions">${esc(t('prQuestions'))}</h2>
      <div>${courses.map(item => {
        const year = step => events.get(step.id).date.slice(0,4);
        return `<button type="button" data-course="${item.id}">
          <small>${[...new Set([year(item.steps[0]),year(item.steps.at(-1))])].join(' – ')}</small>
          <strong>${esc(t(item.question))}</strong><span aria-hidden="true">→</span></button>`;
      }).join('')}</div>
    </section>
    <div class="pr-reading"><nav class="pr-nav" aria-labelledby="pr-contents"><h2 id="pr-contents" class="pr-label">${esc(t('prContents'))}</h2>
      <ol></ol></nav><article class="pr-article"></article></div></div>`;
  const choices = root.querySelector('.pr-choices');
  const reading = root.querySelector('.pr-reading');
  const track = root.querySelector('.pr-nav ol');
  const article = root.querySelector('.pr-article');
  const heading = root.querySelector('.pr-topic');
  const finder = mountFinder(root.querySelector('.pr-finder'),ctx,links,courses, params => {
    const url = new URL(location.href);
    url.search = params.toString();
    history.replaceState(history.state,'',url);
    currentSearch = location.search;
  });

  function renderStep() {
    const person = people.get(topic?.id);
    track.parentElement.hidden = !course.steps.length;
    if (!course.steps.length) {
      track.replaceChildren();
      article.innerHTML = renderStoryMedia(ctx,[],person.id);
      wireStoryMedia(article);
      return;
    }
    track.innerHTML = course.steps.map((step, i) => `<li><button type="button" data-step="${i + 1}" ${i === index ? 'aria-current="step"' : ''}>
      <time>${esc(events.get(step.id).date.slice(0,4))}</time><span>${esc(step.label ? t(step.label) : events.get(step.id).title)}${topic ? `<small>${esc(reason(step))}</small>` : ''}</span></button></li>`).join('');
    const step = course.steps[index];
    const event = events.get(step.id);
    const detail = event.workStory || event.imageStory;
    article.innerHTML = `<div class="pr-meta"><span>${esc(t('prStep',{current:index+1,total:course.steps.length}))}</span>
      <time datetime="${esc(event.date)}">${esc(dateLabel(event,lang))}</time></div>
      <h2 tabindex="-1">${esc(event.title)}</h2><h3>${esc(t('prWhat'))}</h3><p>${esc(event.summary)}</p>
      ${detail ? `<p>${esc(detail)}</p>` : ''}
      ${event.note ? `<details class="pr-review" ${event.dateDisputed ? 'open' : ''}><summary>${esc(t('prCheck'))} · ${esc(term(bundle,event.review))}${event.dateDisputed ? ' · '+esc(t('dateDisputed')) : ''}</summary><p>${esc(event.note)}</p></details>` : ''}
      <button type="button" class="pr-record" data-story-record="${esc(event.id)}">${esc(t('prOpen'))} <span aria-hidden="true">↗</span></button>
      ${topic ? '' : `<section class="pr-sources"><h3>${esc(t('prSources'))}</h3><ul>${sourceList(step)}</ul></section>`}
      <div class="pr-paging">
        <button type="button" data-move="-1" ${index === 0 ? 'disabled' : ''}><span aria-hidden="true">←</span> ${esc(t('prEarlier'))}</button>
        <button type="button" data-move="1" ${index === course.steps.length-1 ? 'disabled' : ''}>${esc(t('prLater'))} <span aria-hidden="true">→</span></button>
      </div><div class="pr-jump">${['saLinks','saPeople','storyMediaQuestion'].map((key,position) => `<button type="button" data-jump="${position}">${esc(t(key))} ↓</button>`).join('')}</div>
      ${renderAnswers(ctx,links,event,topic?.id)}${renderStoryMedia(ctx,[event.id],person?.id)}`;
    const active = track.querySelector('[aria-current=step]');
    track.scrollTop = active.getBoundingClientRect().top - track.getBoundingClientRect().top + track.scrollTop - track.clientHeight / 3;
    wireStoryMedia(article);
  }

  function select(position) {
    index = position;
    const url = new URL(location.href);
    url.searchParams.set(topic ? 'topic' : 'course',course.id);
    url.searchParams.set('step',String(index + 1));
    history.replaceState(history.state,'',url);
    currentSearch = location.search;
    renderStep();
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-topic],[data-cite],[data-featured],[data-course]');
    if (!button) return;
    if (button.dataset.cite) return openRecord(button.dataset.cite);
    const url = new URL(location.href);
    for (const key of ['topic','course','step','q','type','theme']) url.searchParams.delete(key);
    if (button.dataset.topic) url.searchParams.set('topic',button.dataset.topic);
    if (button.dataset.course) url.searchParams.set('course',button.dataset.course);
    url.hash = '';
    if (button.dataset.topic && button.dataset.topic === topic?.id) history.replaceState(null,'',url);
    else history.pushState(null,'',url);
    restore();
    const target = course ? heading : root.querySelector('#pr-query');
    target.focus({preventScroll:true});
    if (course) heading.scrollIntoView({block:'start'});
    else window.scrollTo(0,0);
  });
  addEventListener('popstate', () => {
    if (currentSearch !== location.search) restore();
  });
  track.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    select(Number(button.dataset.step)-1);
    article.querySelector('h2').focus();
  });
  article.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.jump) {
      const target = article.querySelectorAll('.sa-related h3,.sa-people h3,.story-media h3')[Number(button.dataset.jump)];
      target.tabIndex = -1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    }
    if (button.dataset.storyRecord) openRecord(button.dataset.storyRecord);
    if (button.dataset.move && !button.disabled) {
      select(index+Number(button.dataset.move));
      article.querySelector('h2').focus();
    }
  });
  restore();
}
