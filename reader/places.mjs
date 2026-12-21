import {dateLabel} from '../core.mjs';
import {mediaURL} from '../media.mjs';
import {placeRows,findPlaces,matchesPerson} from './places-core.mjs';
import {mountPlacesMap} from './places-map.mjs';

const roles=['survivor','victim','witness','relative','recorder','researcher','participant'];
const scopes={villages:'mpVillages',all:'mpAll',unlocated:'mpNoPin'};
const roleRank=edge=>roles.indexOf(edge.role);
const load=async name=>{
  const response=await fetch(new URL('../'+name+'.json',import.meta.url));
  if(!response.ok)throw new Error(name);
  return response.json();
};

export async function mount(root,ctx){
  const {lang,data,t,esc,bundles,openRecord,recordLink,archiveURL}=ctx;
  const [atlas,world]=await Promise.all([load('map-data'),load('world-map')]);
  const rows=placeRows({data,atlas,bundles,lang});
  const byId=new Map(rows.map(r=>[r.event.id,r]));
  const sources=new Map(data.sources.map(s=>[s.id,s]));
  const villages=new Map(rows.flatMap(r=>r.localities.map(l=>[l.id,l.label[lang]])));
  const eventsByScope={villages:rows.filter(r=>r.localities.length),all:rows,unlocated:rows.filter(r=>!r.place)};
  const u=(key,values)=>esc(t(key,values));
  const region=e=>e.regionLabel;
  const localName=row=>row.localities.map(l=>l.label[lang]).join(' · ') || row.event.place || region(row.event);
  const count=n=>u(n===1?'mpOne':'mpCount',{count:n});
  const peopleCount=n=>u(n===1?'mpPerson':'mpPeople',{count:n});
  const stamp=e=>esc(dateLabel(e,lang))+(e.dateDisputed?' · '+u('dateDisputed'):'');
  const locationNote=row=>row.place?esc(row.place.label[lang])+' · '+u('mapPrecision_'+row.place.precision):
    u(({nationwide:'mapNationwide',regional:'mapRegional'})[row.event.spatialScope]||'mapNoSinglePoint');
  const record=(id,label)=>`<a data-mp-record="${esc(id)}" href="${esc(recordLink(id))}">${esc(label)} <span aria-hidden="true">↗</span></a>`;
  const sourceLink=s=>`<li>${record(s.id,s.title)}<small>${esc(s.publisher)}</small></li>`;
  const match=edge=>matchesPerson(edge.person,query,bundles);
  const $=selector=>root.querySelector(selector);
  let scope,query,area,village,eventId,role,lastSearch;
  function restore(){
    const params=new URLSearchParams(location.search);
    const focus=byId.get(params.get('event'));
    scope=Object.hasOwn(scopes,params.get('scope'))?params.get('scope'):'villages';
    if(focus&&!eventsByScope[scope].includes(focus))scope='all';
    query=(params.get('q')||'').slice(0,140);
    village=villages.has(params.get('village'))?params.get('village'):'';
    area=(params.get('area')||'').split(',').filter(id=>atlas.places.some(p=>p.id===id));
    eventId=focus?.event.id||'';
    role=roles.includes(params.get('role'))?params.get('role'):'';
    lastSearch=location.search;
  }
  function update(params,replace=false){
    const url=new URL(location.href);
    for(const [k,v] of Object.entries(params))if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);
    if(url.search!==location.search)history[replace?'replaceState':'pushState'](history.state,'',url);
    restore();draw();
  }
  const reset={area:'',event:'',role:'',village:''};
  restore();
  root.className='mp';
  root.innerHTML=`<header class="mp-heading"><h1>${u('mpTitle')}</h1>
    <div class="mp-switch" role="group" aria-label="${u('mpRange')}">${Object.entries(scopes).map(([k,label])=>
      `<button type="button" data-mp-scope="${k}">${u(label)} <span>${eventsByScope[k].length}</span></button>`).join('')}</div>
    </header>
    <div class="mp-layout">
      <section class="mp-left">
        <div class="mp-map"></div>
        <p class="mp-tip">${u('mpPins')}</p>
        <div class="mp-links"><a class="mp-full" href="#">${u('mpDetailed')} ↗</a>
          <button type="button" class="mp-jump" data-jump="results">${u('mpShowResults')} ↓</button>
        </div>
      </section>
      <section class="mp-panel" aria-label="${u('mpList')}">
        <div class="mp-tools">
          <div class="mp-search">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
            <input id="mp-query" type="search" maxlength="140" autocomplete="off" aria-label="${u('mpHint')}" placeholder="${u('mpHint')}">
          </div>
          <select id="mp-village" aria-label="${u('mpVillageLabel')}"><option value="">${u('mpAllPlaces')}</option>
            ${[...villages].sort((a,b)=>a[1].localeCompare(b[1],lang)).map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('')}
          </select>
        </div>
        <div class="mp-results" tabindex="-1"></div>
        <button class="mp-jump" type="button" data-jump="map">↑ ${u('mpMap')}</button>
      </section>
    </div>
    <p class="mp-footer">${u('mpMapNote')}</p>`;
  const input=$('#mp-query'), select=$('#mp-village'), panel=$('.mp-results');
  const map=mountPlacesMap($('.mp-map'),{atlas,world,t,esc,lang,region,localName,onPick(members){
    if(members.length===1){
      if(eventId===members[0].event.id){openRecord(eventId);return;}
      choose(members[0].event.id);
    } else {
      update({area:[...new Set(members.map(m=>m.place.id))].join(','),event:'',role:''});
      reveal();
    }
  }});
  function reveal(){
    panel.focus({preventScroll:true});
    if(matchMedia('(max-width: 840px)').matches)panel.scrollIntoView({block:'start'});
  }
  function choose(id){
    update({event:id,role:''});
    reveal();
  }
  function contents(list){
    if(!list.length)return `<div class="mp-empty"><p>${u('mpNoMatch')}</p>
      ${scope!=='all'&&findPlaces(rows,query).length?`<button type="button" data-mp-scope="all">${u('mpSearchAll')} →</button>`:''}
      <button type="button" data-clear>${u('mpReset')}</button></div>`;
    const blocks=new Map();
    for(const item of list){
      const key=region(item.event);
      if(!blocks.has(key))blocks.set(key,[]);
      blocks.get(key).push(item);
    }
    const heading=area.length?'mpArea':'mpList';
    return `<div class="mp-list-head"><h2>${u(heading)}</h2><span role="status">${count(list.length)}</span>
      ${area.length?`<button type="button" data-reset-area>${u('mpAllPlaces')} ×</button>`:''}</div>
      ${area.length?`<p class="mp-caption">${u(new Set(list.map(r=>r.place.id)).size>1?'mpNear':'mpPlacesOnly')}</p>`:''}
      ${[...blocks].map(([label,items])=>`<section class="mp-block">
        <h3>${esc(label)}<span>${items.length}</span></h3>
        ${items.map(row=>{
          const {event,people}=row;
          const matched=query?people.filter(match):[];
          const names=matched.length?matched:[...people].sort((a,b)=>roleRank(a)-roleRank(b)).slice(0,2);
          const nameText=names.slice(0,3).map(x=>x.person.displayName).join(' · ');
          const caption=row.localities.length?localName(row):event.title;
          return `<button type="button" data-mp-event="${esc(event.id)}" class="mp-result">
            <span class="mp-primary"><b>${esc(caption)}</b><span aria-hidden="true">→</span></span>
            <span class="mp-meta">${stamp(event)}${!row.place?' · '+u('mpNoPin'):''}${people.length?' · '+peopleCount(people.length):''}</span>
            ${row.localities.length&&(!event.title.includes(caption)||items.filter(r=>localName(r)===caption).length>1)?`<span class="mp-event-title">${esc(event.title)}</span>`:''}
            ${names.length?`<span class="mp-names${matched.length?' is-match':''}">${esc(nameText)}${!matched.length&&people.length>2?' …':''}</span>`:''}
          </button>`;
        }).join('')}</section>`).join('')}`;
  }
  function personEntry(edge){
    const {person,note,sourceIds}=edge;
    const citations=sourceIds.map(id=>sources.get(id)).filter(Boolean);
    return `<li class="mp-person${match(edge)?' is-match':''}" data-person-id="${esc(person.id)}">
      ${record(person.id,person.displayName)}
      <details><summary>${u('mpEvidence',{count:citations.length})}</summary>
        <p>${esc(note)}</p><ul>${citations.map(sourceLink).join('')}</ul></details></li>`;
  }
  function mapCard(row){
    const edges=row.people.filter(p=>!role||p.role===role)
      .sort((a,b)=>Number(match(b))-Number(match(a))||roleRank(a)-roleRank(b));
    if(!edges.length)return '';
    return `<button type="button" data-jump="people">${u(role?'villageRole_'+role:'mpRelated')} · ${edges.length} →</button>
      <div>${edges.slice(0,2).map(({person})=>record(person.id,person.displayName)).join('')}</div>`;
  }
  function group(key,items){
    const more=items.length-4;
    return `<section class="mp-people-group" data-group="${esc(key)}"><h4>${u('villageRole_'+key)} <span>${items.length}</span></h4>
      <ul>${items.slice(0,4).map(personEntry).join('')}</ul>
      ${more>0?`<details class="mp-more"><summary>${u('mpShowMore',{count:more})}</summary><ul>${items.slice(4).map(personEntry).join('')}</ul></details>`:''}</section>`;
  }
  function detail(row){
    const {event,place,people,placeSources}=row;
    const groups=roles.map(key=>[key,people.filter(p=>p.role===key).sort((a,b)=>Number(match(b))-Number(match(a)))])
      .filter(([,items])=>items.length);
    if(!groups.some(([key])=>key===role))role='';
    if(query)groups.sort((a,b)=>Number(b[1].some(match))-Number(a[1].some(match)));
    const coord=place&&mediaURL(place.sourceUrl);
    return `<article class="mp-detail" data-selected="${esc(event.id)}">
      <button type="button" data-back-list>← ${u('mpBack')}</button>
      <div class="mp-meta">${esc(region(event))} · ${stamp(event)}</div>
      <h2>${record(event.id,event.title)}</h2>
      ${row.localities.length?`<p class="mp-locality">${esc(localName(row))}</p>`:''}
      <p class="mp-location">${locationNote(row)}</p>
      <div class="mp-evidence-links">${record(event.id,t('mpShowEvent'))}
      ${place?`<details class="mp-place-sources"><summary>${u('mpVerify')}</summary>
        <p>${u('mapCoordinates')} · ${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}</p>
        ${coord?`<a target="_blank" rel="noopener noreferrer" href="${esc(coord)}">${u('mapCoordinateSource')} ↗</a>`:''}
        ${place.sourceReviewScope==='indexed-entry'?`<small>${u('mapIndexedCoordinate')}</small>`:''}
        <ul>${placeSources.map(sourceLink).join('')}</ul></details>`:''}</div>
      <div class="mp-people-heading"><h3>${u('mpRelated')} <span>${people.length}</span></h3>
      ${groups.length>1?`<select aria-label="${u('mpRoles')}" id="mp-role"><option value="">${u('mpAllRoles')}</option>${groups.map(([k,p])=>`<option value="${k}" ${k===role?'selected':''}>${u('villageRole_'+k)} · ${p.length}</option>`).join('')}</select>`:''}</div>
      ${row.localities.length>1&&people.length?`<p class="mp-caption">${u('mpScopeNote')}</p>`:''}
      ${people.length?groups.filter(([k])=>!role||role===k).map(([k,p])=>group(k,p)).join(''):`<p>${u('mpNoPeople')}</p>`}
      </article>`;
  }
  function draw(){
    if(input.value!==query)input.value=query;
    select.value=village;
    select.hidden=scope!=='villages'||(!!eventId&&!village);
    root.querySelectorAll('[data-mp-scope]').forEach(b=>b.setAttribute('aria-pressed',String(scope===b.dataset.mpScope)));
    const matches=findPlaces(eventsByScope[scope],query).filter(r=>
      (!village||r.localities.some(l=>l.id===village))&&(!area.length||area.includes(r.place?.id)));
    const selected=matches.find(r=>r.event.id===eventId);
    const visible=selected?[selected]:matches;
    const anyPoints=visible.some(r=>r.place);
    $('.mp-layout').classList.toggle('mp-list-only',!anyPoints);
    $('.mp-map').hidden=!anyPoints;
    $('.mp-tip').textContent=t(!anyPoints?'mpNoPinNote':selected?'mpMapNote':'mpPins');
    $('.mp-tip').hidden=!visible.length;
    $('.mp-footer').hidden=!!selected||!anyPoints;
    $('.mp-full').href=archiveURL+'&view=map&map-basemap=outline'+(selected?'&event='+encodeURIComponent(selected.event.id):'')+'#atlas-stage';
    panel.innerHTML=selected?detail(selected):contents(matches);
    panel.scrollTop=0;
    map(visible,selected?.event.id,selected&&mapCard(selected));
  }
  input.addEventListener('input',()=>update({...reset,q:input.value},true));
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing){
      e.preventDefault();
      const options=panel.querySelectorAll('[data-mp-event]');
      if(options.length===1)choose(options[0].dataset.mpEvent);
      else options[0]?.focus();
    }
  });
  select.addEventListener('change',()=>{
    const village=select.value;
    const list=rows.filter(r=>r.localities.some(l=>l.id===village));
    update({...reset,q:'',village,event:list.length===1?list[0].event.id:''});
    if(list.length===1)reveal();
  });
  root.addEventListener('change',e=>{
    if(e.target.id==='mp-role'){
      update({role:e.target.value},true);
      $('#mp-role').focus({preventScroll:true});
    }
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('button,a');
    if(!b)return;
    const d=b.dataset;
    if(d.mpRecord){
      if(e.metaKey||e.shiftKey||e.altKey||e.ctrlKey)return;
      e.preventDefault();openRecord(d.mpRecord);
    } else if(d.mpScope)update({...reset,scope:d.mpScope});
    else if(d.mpEvent)choose(d.mpEvent);
    else if('backList' in d){
      const old=eventId;
      update({event:'',role:''},true);
      const button=panel.querySelector(`[data-mp-event="${CSS.escape(old)}"]`);
      button?.focus({preventScroll:true});button?.scrollIntoView({block:'nearest'});
    } else if('resetArea' in d){update({area:''},true);reveal();}
    else if('clear' in d){update({...reset,q:''},true);input.focus();}
    else if(d.jump==='results')reveal();
    else if(d.jump==='people'){
      const target=$('.mp-people-group .mp-person a');
      target?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});
    }
    else if(d.jump==='map'){$('.mp-canvas').focus({preventScroll:true});$('.mp-canvas').scrollIntoView({block:'center'});}
  });
  addEventListener('popstate',()=>{if(lastSearch!==location.search){restore();draw();}});
  draw();
}
