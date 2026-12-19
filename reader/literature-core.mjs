import {normalize} from './search.mjs';
import {mediaURL} from '../media.mjs';

export const trails = {
  "phong": [
    "study-vi-phong-nhi-plaintiff",
    "evsrc-phong-trial",
    "study-ko-lee-conflict-laws"
  ],
  "ha-my": [
    "press-tuoitre-two-witnesses",
    "ha-my-thanhnien-2018",
    "evsrc-hamy-monument",
    "study-ko-yoon-memorials",
    "study-ko-hamy-application-2022"
  ],
  "son-my": [
    "arc-do-ba-2009",
    "study-arc-colburn-interview",
    "arc-sonmy-2008"
  ],
  "civilian-harm": [
    "study-en-hes",
    "study-en-bombing",
    "study-arc-rolling-thunder"
  ],
  "trang-bang": [
    "evsrc-kim-interview",
    "ph-trang-bang",
    "ph-credit-review"
  ],
  "binh-an": [
    "study-vi-binh-an-canh-buom",
    "v-binh-an-gialai",
    "role-binh-an-heritage"
  ],
  "sorrow-editions": [
    "b-sorrow-vi",
    "b-sorrow-ko",
    "b-sorrow-en",
    "a-ko-retranslation"
  ],
  "civilian-movement": [
    "evsrc-geneva-civilians",
    "c-untc-paris",
    "evsrc-paris-protocol"
  ],
  "deployment-dates": [
    "kr-kdemo-debate",
    "op-dragon-defense-statistics",
    "kr-aks-deployment"
  ],
  "thompson-opera": [
    "study-arc-house-thompson",
    "arc-mylai-folkways",
    "arc-mylai-release"
  ],
  "thuy-bo": [
    "arc-thuybo-tienphong",
    "arc-thuybo-danang",
    "arc-thuybo-usmc-history",
    "arc-thuybo-ttu-report"
  ],
  "tribunal-and-court": [
    "s-tribunal",
    "evsrc-ham-tribunal",
    "evsrc-phong-trial",
    "evsrc-phong-appeal"
  ],
  "pentagon-papers": [
    "us-papers-decision",
    "evsrc-papers-release",
    "en-nara-pentagon"
  ],
  "helicopters": [
    "mem-le-work",
    "mem-le-exhibit",
    "evsrc-moma-conversation"
  ],
  "thanh-phong": [
    "role-thanhphong-znews",
    "role-thanhphong-latimes",
    "v-thanh-phong-interviews",
    "v-thanh-phong-vnexpress"
  ],
  "phu-yen-memorial": [
    "v-vung-tau-tho-lam-memorial",
    "v-vung-tau-tho-lam-yeongnam",
    "v-vung-tau-phuyen-history"
  ]
};

export function doiKey(value) {
  const key = String(value || '').trim().toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//,'');
  return /^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/.test(key) ? key : '';
}

export function authorNames(source, people) {
  const ids = (source.creatorIds || []).map(id => people.get(id)).filter(Boolean);
  const known = new Set(ids.flatMap(person => [person.name,person.originalName,...(person.aliases||[])]));
  return [...ids.map(person => person.displayName), ...(source.creators||[]).filter(name => !known.has(name))];
}

export function reviewBand(scope='') {
  if (scope.startsWith('abstract')) return 'abstract';
  if (/^(selected-(pages|passages)|pdf-excerpts|document-transcription|web-text|web-essay|transcript|program-transcript|report-sections|text|document)$/.test(scope)) return 'sections';
  if (/metadata|catalog|guide|directory|bibliography|record-title|table-of-contents/.test(scope)) return 'catalog';
  return 'other';
}

export function catalogRows({data, bundles}) {
  const people = new Map(data.people.map(p => [p.id,p]));
  const events = new Map(data.events.map(e => [e.id,e]));
  const refs = new Map();
  for (const e of data.events) for (const id of e.sourceIds) {
    if (!refs.has(id)) refs.set(id,[]);
    refs.get(id).push(e.id);
  }
  return data.sources.map(s => {
    const creators = authorNames(s, people);
    const eventIds = [...new Set([...(s.relatedEventIds || []), ...refs.get(s.id) || []])];
    const primary = [s.originalTitle,s.workingTitle,s.containerTitle,s.translator,s.isbn, ...creators, s.doi, ...Object.values(bundles).map(b => b.sources[s.id].title)];
    const topics = eventIds.flatMap(id => Object.values(bundles).flatMap(b => [b.events[id]?.title,b.events[id]?.place]));
    const doi = doiKey(s.doi || s.url);
    return {...s, doi, creators, events:eventIds.map(id => events.get(id)).filter(Boolean),
      primary:normalize(primary.join(' ')), text:normalize([...primary,s.searchText,...topics,s.locator,doi].join(' '))};
  });
}

export function filterRows(rows, {q='',genre='',language='',from='',to='',scope='',sort='',batch='',trail=''}={}) {
  const phrase = normalize(doiKey(q) || q), tokens = phrase.split(' ').filter(Boolean);
  const group = trails[trail];
  const ranked = [];
  for (const row of rows) {
    const year = Number(row.published?.slice(0,4));
    if (group && !group.includes(row.id)) continue;
    if (scope && reviewBand(row.reviewScope)!==scope) continue;
    if ((batch && !row.reviewBatch) || (genre && row.genre!==genre) || (language && row.language!==language)) continue;
    if ((from || to) && (!year || (from && year < Number(from)) || (to && year > Number(to)))) continue;
    if (!tokens.every(word=>row.text.includes(word))) continue;
    const score = tokens.reduce((n,word)=>n+Number(row.primary.includes(word)),0) + (phrase && row.primary.includes(phrase) ? 5 : 0);
    ranked.push({row,score});
  }
  ranked.sort((a,b)=>{
    if (sort === 'recent' || sort === 'old') {
      const x=a.row.published,y=b.row.published;
      if (!x || !y) return Number(!x)-Number(!y);
      return (sort==='recent'?-1:1)*x.localeCompare(y);
    }
    if(group) return group.indexOf(a.row.id)-group.indexOf(b.row.id);
    return b.score-a.score || Number(!!b.row.reviewBatch)-Number(!!a.row.reviewBatch);
  });
  return ranked.map(x=>x.row);
}

export function externalRow(item) {
  const url = mediaURL(item?.url);
  if (!url || !['doi.org','openalex.org'].includes(new URL(url).hostname) || typeof item.title!=='string') return null;
  const doi=doiKey(item.doi);
  if (doi ? doiKey(url)!==doi : !/^https:\/\/openalex\.org\/W\d+$/.test(url)) return null;
  const list = a => Array.isArray(a) ? a.filter(x=>typeof x==='string').slice(0,6) : [];
  return {external:true,id:url,title:item.title,originalTitle:item.title,doi,url,
    creators:list(item.creators),publisher:String(item.venue || ''),venue:String(item.venue || ''),
    sources:list(item.sources),year:item.year,published:Number.isInteger(item.year)?String(item.year):'',
    retracted:item.retracted===true};
}

export function asRIS(rows) {
  const field=(tag,text)=>text ? tag+'  - '+String(text).replace(/[\r\n]+/g,' ')+'\r\n' : '';
  return rows.map(row=>{
    const pages=row.containerTitle && row.locator?.match(/^pp?\.\s*(\d+)(?:[–-](\d+))?$/);
    const type=row.containerTitle?'CHAP':row.editionKind==='web'?'ELEC':
      ({book:'BOOK',novel:'BOOK','short-fiction':'BOOK',poetry:'BOOK',academic:'JOUR',news:'NEWS'})[row.genre] || 'GEN';
    return field('TY',type)
    +field('TI',row.originalTitle)+row.creators.map(author=>field('AU',author)).join('')
    +field('T2',row.containerTitle)+field('SP',pages?.[1])+field('EP',pages?.[2])
    +field('SN',row.isbn)+field('A4',row.translator)+field('ID',row.editionKind?row.id:'')
    +field('N1',row.editionKind?row.workId:'')
    +field('PY',row.published?.slice(0,4))+field('PB',row.publisher)+field('LA',row.language)
    +field('DO',row.doi)+field('UR',row.url)+field('N1',row.access)+'ER  - \r\n';
  }).join('\r\n');
}
