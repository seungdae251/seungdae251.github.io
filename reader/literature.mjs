import {mountQuestions, questionNav} from './question-rail.mjs';
import {term} from '../i18n.mjs';
import {editionLabel, editionPanel, literaryEdition} from '../editions.mjs';
import {mediaURL} from '../media.mjs';
import {asRIS, catalogRows, externalRow, filterRows, trails} from './literature-core.mjs';

const storageKey='vpa.research.reading.v1';
const modes={local:'lrLocal',online:'lrOnline',saved:'lrSaved'};
const countPerPage=10;

export function mount(root,ctx) {
  const {t,esc,lang,bundle,recordLink,openRecord}=ctx;
  const rows=catalogRows(ctx);
  const local=new Map(rows.map(row=>[row.id,row]));
  const doiIndex=new Map(rows.filter(r=>r.doi).map(r=>[r.doi,r]));
  const saved=new Map(), compare=new Map();
  const params=new URLSearchParams(location.search);
  let mode=Object.hasOwn(modes,params.get('mode')) ? params.get('mode') : 'local';
  let trail=Object.hasOwn(trails,params.get('trail')) ? params.get('trail') : '';
  let batch=params.get('batch')==='new';
  let limit=countPerPage, online=[], report=null, running=false, problem='', searched='', storageProblem=false;
  try {
    for (const value of JSON.parse(localStorage.getItem(storageKey)||'[]')) {
      const row=typeof value==='string'?local.get(value):externalRow(value);
      if (row) saved.set(row.id,row);
    }
  } catch { storageProblem=true; }

  const text=key=>esc(t(key));
  const option=(value,title)=>`<option value="${esc(value)}">${esc(title)}</option>`;
  const options=(values,label)=>[...new Set(values)].map(v=>[v,label(v)]).sort((a,b)=>a[1].localeCompare(b[1],lang))
    .map(([v,l])=>option(v,l)).join('');
  const buttons=(items,attr)=>Object.entries(items).map(([id,label])=>
    `<button type="button" ${attr}="${esc(id)}">${esc(label)}</button>`).join('');
  root.className='lr';
  root.innerHTML=`<header class="lr-head"><h1>${text('lrTitle')}</h1>
    <div class="lr-switch">${buttons(Object.fromEntries(Object.entries(modes).map(([k,v])=>[k,t(v)])),'data-mode')}</div></header>
    <section class="lr-tools">
      <p class="lr-guide" id="lr-guide"></p>
      <form class="lr-form" role="search">
        <input type="search" id="lr-query" aria-label="${text('lrQuery')}" placeholder="${text('lrHint')}" maxlength="160" aria-describedby="lr-guide" autocomplete="off">
        <button type="submit" id="lr-run">${text('lrRun')} ↗</button>
      </form>
      <div class="lr-examples" aria-label="${text('lrExamples')}">${buttons({'Mỹ Lai':'Mỹ Lai','Hà My':'Hà My','Phong Nhi massacre':'Phong Nhị','Vietnam war civilian violence':'Vietnam war civilian violence'},'data-example')}</div>
      <div class="lr-filter">
        <label>${text('lrType')}<select id="lr-genre">${option('',t('allSourceTypes'))}${options(rows.map(r=>r.genre),g=>term(bundle,g))}</select></label>
        <label>${text('sourceLanguage')}<select id="lr-language">${option('',t('allLanguages'))}${options(rows.map(r=>r.language),l=>t('lang_'+l))}</select></label>
        <label>${text('lrScope')}<select id="lr-scope">${option('',t('psAll'))}${['sections','abstract','catalog','other'].map(key=>option(key,t('lrBand_'+key))).join('')}</select></label>
        <label>${text('lrYears')}<span class="lr-range"><input type="number" id="lr-from" min="1000" max="9999" inputmode="numeric" aria-label="${text('fromYear')}" placeholder="1900"> – <input type="number" id="lr-to" min="1000" max="9999" inputmode="numeric" aria-label="${text('toYear')}" placeholder="2026"></span></label>
        <label>${text('lrOrder')}<select id="lr-sort">${option('',t('lrRank'))}${option('recent',t('lrRecent'))}${option('old',t('lrOld'))}</select></label>
        <button type="button" data-reset>${text('lrReset')} ↺</button>
      </div>
      <div id="lr-storage" role="status"></div>
    </section>
    <section class="lr-trails" aria-labelledby="lr-trail-title">
      <div class="qr-header"><h2 id="lr-trail-title">${text('lrTrail')}</h2>${questionNav('lr-questions',ctx)}</div>
      <div class="qr-track" id="lr-questions">${Object.keys(trails).map((key,i)=>
      `<button type="button" data-trail="${key}" aria-controls="lr-answer"><span>${String(i+1).padStart(2,'0')}</span>${text('lrQuestion_'+key)}</button>`).join('')}</div>
      <article class="lr-answer" id="lr-answer" aria-labelledby="lr-active-title" hidden></article>
    </section>
    <div id="lr-comparison"></div>
    <section class="lr-results"><div class="lr-caption"><div class="lr-limits">
      <button type="button" data-batch="all">${text('lrAll')} <b>${rows.length}</b></button>
      <button type="button" data-batch="new">${text('lrNew')} <b>${rows.filter(r=>r.reviewBatch).length}</b></button></div>
      <strong role="status" id="lr-count"></strong><button class="btn" type="button" data-export>${text('lrExport')}</button></div>
      <div class="lr-method"></div><div class="lr-list"></div>
      <button class="btn" id="lr-more" type="button">${text('lrMore')} ↓</button>
    </section>`;
  const $=selector=>root.querySelector(selector);
  const rail=mountQuestions($('.lr-trails'),ctx);
  const query=$('#lr-query'), filters=['genre','language','scope','from','to','sort'];
  let typed=params.get('q')||'', externalQuery='';
  query.value=mode==='local'?typed:'';
  for(const key of filters) $('#lr-'+key).value=params.get(key)||'';
  const values=()=>Object.fromEntries(filters.map(key=>[key,$('#lr-'+key).value]));
  const activeRow=id=>local.get(id)||saved.get(id)||online.find(r=>r.id===id)||compare.get(id);
  function save() {
    try {
      localStorage.setItem(storageKey,JSON.stringify([...saved.values()].map(row=>row.external?row:row.id)));
      storageProblem=false;
    } catch { storageProblem=true; }
  }
  function remember() {
    const url=new URL(location.href);
    for(const [key,val] of Object.entries({...values(),mode:mode==='local'?'':mode,q:typed,trail,batch:batch?'new':''})) {
      if(val) url.searchParams.set(key,val); else url.searchParams.delete(key);
    }
    history.replaceState(history.state,'',url);
  }
  function detail(row) {
    return `<a href="${esc(recordLink(row.id))}" data-lr-record="${esc(row.id)}">${esc(row.title)}</a>`;
  }
  function sourceLink(row) {
    const url=mediaURL(row.url);
    return url ? `<a class="lr-source" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${text('lrOriginal')} ↗</a>` : '';
  }
  function review(row) {
    return `<p>${esc(row.note)}</p><dl>
      <dt>${text('lrScope')}</dt><dd>${esc(row.access)}</dd>
      ${row.locator?`<dt>${text('lrLocator')}</dt><dd><bdi lang="${esc(row.language)}">${esc(row.locator)}</bdi></dd>`:''}
      ${row.events.length?`<dt>${text('lrRelated')}</dt><dd>${row.events.map(detail).join(' · ')}</dd>`:''}
      ${row.citationSourceIds?.length?`<dt>${text('lrCites')}</dt><dd>${row.citationSourceIds.map(id=>detail(local.get(id))).join(' · ')}</dd>`:''}
      </dl>`;
  }
  function line(row) {
    const tags=row.external?[t('lrCandidate'),...row.sources]:[term(bundle,row.genre),t('lang_'+row.language)];
    if(literaryEdition(row)) tags.push(editionLabel(row,t));
    const known=row.external && doiIndex.get(row.doi);
    const id=esc(row.id), marked=compare.has(row.id);
    return `<article class="lr-row" data-lr-id="${id}">
      <div class="lr-side"><b>${esc(tags.join(' · '))}</b><span>${esc(row.published||t('lrNoDate'))}</span>
      ${!row.external?`<small>${esc(row.access)}</small>`:''}</div>
      <div class="lr-body">
        <h3>${row.external?esc(row.title):detail(row)}</h3>
        ${row.retracted?`<strong class="lr-alert">${text('lrRetracted')}</strong>`:''}
        ${known?`<p>${text('lrKnown')} · ${detail(known)}</p>`:''}
        ${row.originalTitle!==row.title?`<p class="lr-original" lang="${esc(row.language)}">${esc(row.originalTitle)}</p>`:''}
        <p class="lr-by">${esc([...row.creators,row.publisher].filter(Boolean).join(' · '))}</p>
        ${literaryEdition(row)?editionPanel(row,ctx.data.sources,{t,esc,recordLink,compact:true}):''}
        ${row.doi?`<small>DOI · ${esc(row.doi)}</small>`:''}
        ${row.external?'':`<details><summary>${text('lrDetails')}</summary>${review(row)}</details>`}
      </div>
      <div class="lr-actions">${sourceLink(row)}
        <button type="button" data-save="${id}" aria-pressed="${saved.has(row.id)}">${saved.has(row.id)?'✓ '+text('lrRemove'):'+ '+text('lrSave')}</button>
        <label><input type="checkbox" data-compare="${id}" ${marked?'checked':compare.size>=3?'disabled':''}> ${text('lrCompare')}</label>
      </div></article>`;
  }
  function comparison() {
    const chosen=[...compare.values()];
    const families=chosen.filter(s=>!literaryEdition(s)).map(s=>s.evidenceFamily).filter(Boolean);
    const works=chosen.filter(literaryEdition).map(s=>s.workId);
    $('#lr-comparison').innerHTML=!chosen.length?'':`<section class="lr-compare"><div class="lr-caption"><h2>${esc(t('lrCompareHead',{count:chosen.length}))}</h2>
      <button type="button" data-clear>${text('lrClearCompare')} ×</button></div>
      ${chosen.length===1?`<p>${text('lrCompareHint')}</p>`:''}
      ${new Set(works).size<works.length?`<p class="lr-alert">${text('edCompare')}</p>`:''}
      ${new Set(families).size<families.length?`<p class="lr-alert">${text('lrSame')}</p>`:''}
      <div>${chosen.map(row=>`<article><h3>${row.external?esc(row.title):detail(row)}</h3>
        <small>${esc([row.published,literaryEdition(row)?editionLabel(row,t):'',row.translator,...row.creators,row.publisher].filter(Boolean).join(' · '))}</small>
        ${row.external?`<p>${text(row.retracted?'lrRetracted':'lrCandidate')} · ${esc(row.doi)}</p>`:review(row)}
        ${sourceLink(row)} <button type="button" data-drop="${esc(row.id)}" aria-label="${text('lrClearCompare')} · ${esc(row.title)}">×</button></article>`).join('')}</div></section>`;
    for(const el of root.querySelectorAll('[data-compare]')) {
      el.checked=compare.has(el.dataset.compare);
      el.disabled=!el.checked && compare.size>=3;
    }
  }
  function render() {
    remember();
    const offline=mode==='local', web=mode==='online', reading=mode==='saved';
    for(const b of root.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',b.dataset.mode===mode);
    $('[data-mode=saved]').textContent=t('lrSaved')+' ('+saved.size+')';
    $('#lr-guide').textContent=t(offline?'lrOffline':web?'lrNetwork':'lrSavedHelp');
    $('#lr-storage').textContent=storageProblem?t('lrStorageError'):'';
    $('.lr-filter').hidden=$('.lr-trails').hidden=$('.lr-limits').hidden=!offline;
    $('.lr-form').hidden=reading;
    $('.lr-examples').hidden=$('#lr-run').hidden=!web;
    $('#lr-run').disabled=running;
    $('[data-export]').hidden=!reading||!saved.size;
    for(const b of root.querySelectorAll('[data-batch]')) b.setAttribute('aria-pressed',batch===(b.dataset.batch==='new'));
    for(const b of root.querySelectorAll('[data-trail]')) b.setAttribute('aria-pressed',b.dataset.trail===trail);
    const answer=$('.lr-answer');
    answer.hidden=!trail;
    if(trail) answer.innerHTML=`<h3 id="lr-active-title">${text('lrQuestion_'+trail)}</h3>
      <p>${text('lrAnswer_'+trail)}</p><b>${text('lrReadOrder')}</b>
      <ol>${trails[trail].map(id=>`<li>${detail(local.get(id))}</li>`).join('')}</ol>`;
    const inputs=values();
    const invalid=offline&&inputs.from&&inputs.to&&Number(inputs.from)>Number(inputs.to);
    const stale=web&&report&&searched!==query.value.trim();
    const results=offline?filterRows(rows,{...inputs,trail,batch,q:typed}):reading?[...saved.values()]:(stale?[]:online);
    const status=web?(running?'lrLoading':problem||(stale?'lrRunAgain':'')):'';
    $('#lr-count').textContent=invalid?t('yearError'):status?t(status):web&&!report?'':t('lrFound',{count:results.length});
    $('.lr-method').innerHTML=web&&report&&!stale?`<p><b>${text('lrQuery')} · ${esc(report.query)}</b></p>
      <p>${report.reports.map(r=>esc(r.source)+' · '+esc(r.status==='ok'?t('lrHits',{total:r.retrieved,count:r.matched}):t(r.status==='not-found'?'lrMissing':'lrUnavailable'))).join('　/　')}</p>
      <p>${esc(t('lrSummary',{count:results.length,known:results.filter(r=>doiIndex.has(r.doi)).length}))}</p>
      <p>${text('lrMatch')}</p>`:'';
    const list=$('.lr-list');
    list.innerHTML=results.slice(0,limit).map(line).join('');
    if(!results.length&&!status&&(!web||report)&&!invalid) list.innerHTML=`<p>${text(reading?'lrSavedEmpty':'lrEmpty')}</p>`;
    $('#lr-more').hidden=limit>=results.length;
    comparison();
  }

  function reset() {
    for(const key of filters) $('#lr-'+key).value='';
    query.value=typed=trail='';
    batch=false;
  }
  root.addEventListener('input',event=>{
    if(event.target===query) {
      if(mode==='online'){externalQuery=query.value;problem='';}
      else typed=query.value;
    } else if(!event.target.closest('.lr-filter')) return;
    limit=countPerPage;render();
  });
  $('.lr-form').addEventListener('submit',async event=>{
    event.preventDefault();
    if(mode!=='online'||running) return;
    const term=query.value.trim();
    if(term.length<2){problem='lrInvalid';render();return;}
    report=null;online=[];running=true;problem='';searched=term;limit=countPerPage;render();
    try {
      if(document.body.hasAttribute('data-public-reader')) {
        const {searchPublic}=await import('./literature-static.mjs');
        report=await searchPublic(term);
        if(!report){problem='lrInvalid';return;}
      } else {
        const response=await fetch('/api/literature',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:term}),cache:'no-store'});
        if(response.status===400){problem='lrInvalid';return;}
        if(!response.ok)throw new Error('search');
        report=await response.json();
      }
      online=report.items.map(externalRow).filter(Boolean);
      if(report.reports.every(r=>!['ok','not-found'].includes(r.status))) problem='lrError';
    } catch {problem='lrError';report=null;}
    finally {running=false;render();}
  });
  root.addEventListener('change',event=>{
    const el=event.target.closest('[data-compare]');
    if(!el) return;
    const id=el.dataset.compare;
    if(el.checked&&compare.size<3) compare.set(id,activeRow(id));
    else compare.delete(id);
    comparison();
  });
  root.addEventListener('click',event=>{
    const a=event.target.closest('a[data-lr-record]');
    if(a&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey) {
      event.preventDefault();openRecord(a.dataset.lrRecord,a);return;
    }
    const b=event.target.closest('button[type=button],#lr-more');
    if(!b) return;
    const d=b.dataset;
    if(d.mode) { mode=d.mode;query.value=mode==='online'?externalQuery||typed:typed; }
    else if(d.example){query.value=externalQuery=d.example;query.focus();problem='';}
    else if(d.trail){const pick=trail===d.trail?'':d.trail;reset();trail=pick;}
    else if(d.batch){batch=d.batch==='new';trail='';}
    else if('reset' in d)reset();
    else if('clear' in d||d.drop){if(d.drop)compare.delete(d.drop);else compare.clear();comparison();return;}
    else if(d.save){
      const row=activeRow(d.save);
      if(saved.has(row.id)) saved.delete(row.id);else saved.set(row.id,row);
      save();
      if(mode==='saved')render();
      else {
        b.setAttribute('aria-pressed',saved.has(row.id));
        b.textContent=saved.has(row.id)?'✓ '+t('lrRemove'):'+ '+t('lrSave');
        $('[data-mode=saved]').textContent=t('lrSaved')+' ('+saved.size+')';
        $('#lr-storage').textContent=storageProblem?t('lrStorageError'):'';
      }
      return;
    } else if('export' in d) {
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([asRIS([...saved.values()])],{type:'application/x-research-info-systems;charset=utf-8'}));
      link.download='vietnam-peace.ris';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);return;
    } else if(b.id==='lr-more'){
      const start=limit;limit+=countPerPage;render();
      $('.lr-list').children[start]?.querySelector('a')?.focus();return;
    } else return;
    limit=countPerPage;render();
  });
  render();
  rail.reveal();
}
