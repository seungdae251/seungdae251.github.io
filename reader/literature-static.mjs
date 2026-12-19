import {doiKey} from './literature-core.mjs';
import {normalize} from './search.mjs';

// Invoked only by the public reader's explicit bibliographic search action.
const options={credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'};
const clean=v=>typeof v==='string'?v.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,800):'';
let cache;
async function filters() {
  if(cache)return cache;
  const response=await fetch(new URL('./search-rules.json',import.meta.url),options);
  if(!response.ok)throw new Error('search rules');
  const {aliases,patterns}=await response.json();
  const rules=Object.fromEntries(Object.entries(patterns).map(([name,p])=>[name,new RegExp(p,'u')]));
  return cache={aliases,rules};
}
function matches(title,r) {
  const text=title.toLowerCase().replaceAll('đ','d').normalize('NFD').replace(/\p{M}/gu,'').normalize('NFC');
  if(r.NOTICES.test(text)||r.OTHER_CONTEXT.test(text))return false;
  return (r.VILLAGES.test(text)&&r.INCIDENT.test(text)) || (r.VIETNAM.test(text)&&r.WAR_EVIDENCE.test(text)) ||
    r.WAR.test(text.replace(r.ERA_COHORT,' ')) || r.FOCUS.test(text);
}
function metadata(row,source) {
  const cross=source==='Crossref';
  const doi=doiKey(cross?row?.DOI:row?.doi);
  const url=doi?'https://doi.org/'+doi:!cross&&/^https:\/\/openalex\.org\/W\d+$/.test(row?.id)?row.id:'';
  const title=clean(cross?row?.title?.[0]:row?.title);
  if(!title||!url)return;
  const year=cross?row.published?.['date-parts']?.[0]?.[0]:row.publication_year;
  const by=cross?row.author:row.authorships;
  const creators=(Array.isArray(by)?by:[]).slice(0,6).map(a=>cross?
    (clean([a?.given,a?.family].filter(Boolean).join(' '))||clean(a?.name)):clean(a?.author?.display_name)).filter(Boolean);
  const venue=clean(cross?(row['container-title']?.[0]||row.publisher):row.primary_location?.source?.display_name);
  return {title,url,doi,creators,venue,year:Number.isInteger(year)?year:null,
    sources:[source],retracted:!!row.is_retracted};
}
async function lookup(source,query,rules) {
  const cross=source==='Crossref',doi=doiKey(query);
  const url=new URL(cross?'https://api.crossref.org/works':'https://api.openalex.org/works');
  if(cross&&doi)url.pathname+='/'+doi;
  else url.search=new URLSearchParams(cross?
    {'query.bibliographic':query,rows:30,select:'DOI,title,author,published,publisher,container-title'}:
    {...(doi?{filter:'doi:'+doi}:{search:query}),per_page:30,select:'id,doi,title,publication_year,authorships,primary_location,is_retracted'});
  const report={source,status:'unavailable',retrieved:0,matched:0};
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try {
    const res=await fetch(url,{...options,signal:controller.signal});
    if(!res.ok) {
      if(res.status===404)report.status='not-found';
      return {report,items:[]};
    }
    if(!res.headers.get('content-type')?.includes('json') || Number(res.headers.get('content-length'))>2000000)throw new Error('metadata');
    const buffer=await res.arrayBuffer();
    if(buffer.byteLength>2000000)throw new Error('size');
    const doc=JSON.parse(new TextDecoder().decode(buffer));
    const rows=cross?(doi?[doc.message]:doc.message.items):doc.results;
    const items=rows.slice(0,30).map(r=>metadata(r,source)).filter(x=>x&&(doi?x.doi===doi:matches(x.title,rules)));
    return {report:{source,status:'ok',retrieved:rows.length,matched:items.length},items};
  } catch {
    return {report,items:[]};
  } finally {clearTimeout(timer);}
}
export async function searchPublic(input) {
  if(typeof input!=='string'||/[\p{Cc}\p{Cs}@]/u.test(input)||/\b(?:bearer\s+|(?:password|token|secret|api[_-]?key)\s*[=:])/i.test(input))return null;
  const value=input.trim().replace(/\s+/gu,' ');
  if([...value].length<2||[...value].length>160||(value.includes('://')&&!doiKey(value)))return null;
  const {rules,aliases}=await filters();
  const key=normalize(value);
  const query=Object.hasOwn(aliases,key)?aliases[key]:value;
  const results=await Promise.all(['Crossref','OpenAlex'].map(source=>lookup(source,query,rules)));
  const merged=new Map();
  for(const item of results.flatMap(result=>result.items)){
    const prior=merged.get(item.url);
    if(!prior) {merged.set(item.url,item);continue;}
    prior.sources=[...new Set([...prior.sources,...item.sources])];
    prior.retracted||=item.retracted;
    if(!prior.creators.length)prior.creators=item.creators;
    prior.year||=item.year;
    prior.venue||=item.venue;
  }
  const words=new Set(normalize(query).split(' '));
  const relevance=x=>[...new Set(normalize(x.title).split(' '))].filter(token=>words.has(token)).length;
  const items=[...merged.values()].sort((a,b)=>Number(a.retracted)-Number(b.retracted)||relevance(b)-relevance(a)||
    Number(!!(b.year&&b.creators.length))-Number(!!(a.year&&a.creators.length))||b.sources.length-a.sources.length);
  return {query,items,reports:results.map(x=>x.report)};
}
