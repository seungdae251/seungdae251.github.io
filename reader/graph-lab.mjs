import {caseFor, createExplorer, questions} from './graph-lab-core.mjs';
import {term} from '../i18n.mjs';
import {dateLabel,LITERATURE_GENRES} from '../core.mjs';
import {mediaURL} from '../media.mjs';
import {indexPreviews} from '../media-preview.mjs';
import {normalize} from './search.mjs';

const modes=['answer','path','compare'];
const modeNames=['glAnswer','glPath','glCompare'];
const cases=Object.keys(questions);

export async function mount(root,ctx) {
  const {t,esc,lang,bundle,bundles,data,recordLink,openRecord}=ctx;
  const response=await fetch(new URL('../graph-index.json',import.meta.url));
  if(!response.ok)throw new Error('graph-index');
  const graph=await response.json();
  const explorer=createExplorer(graph,data,bundles);
  const {records,nodes}=explorer;
  const previews=indexPreviews(data);
  const params=new URLSearchParams(location.search);
  const text=(key,values)=>esc(t(key,values));
  const title=id=>records.get(id)?.displayName||records.get(id)?.title;
  const record=(id,label=title(id))=>`<a class="gl-record" href="${esc(recordLink(id))}" data-gl-record="${esc(id)}">${esc(label)} <span aria-hidden="true">↗</span></a>`;
  const label=node=>node.kind==='source'?term(bundle,node.genre):t('boardKind_'+node.kind);
  const isSensitive=s=>s.sensitive||s.graphicImage||previews.get(s.id)?.some(p=>p.graphic)||['ph-trang-bang','mem-haeberle','mem-poster-moma','mem-poster-saam'].includes(s.id);
  const date=id=>nodes.get(id).kind==='event'?
    [dateLabel(records.get(id),lang),nodes.get(id).dateDisputed?t('dateDisputed'):''].filter(Boolean).join(' · '):
    records.get(id).published||'';
  const dateNote=(node,r)=>node.dateDisputed&&r.note?
    `<details class="gl-extra gl-dispute"><summary>${text('dateDisputed')}</summary><p>${esc(r.note)}</p></details>`:'';
  const relation=edge=>bundle.ui['boardEdge_'+edge.type]||term(bundle,edge.type);
  let mode=modes.includes(params.get('mode'))?params.get('mode'):'answer';
  let key=cases.includes(params.get('case'))?params.get('case'):'';
  let focus=key?questions[key].start:nodes.has(params.get('focus'))?params.get('focus'):'';
  let target=params.get('to')||'', current=0, hits=[], ambiguous=false, submitted=false;
  let view=explorer.explore(focus,key,target);
  const modeButtons=()=>modes.map((m,i)=>`<button type="button" data-gl-mode="${m}" aria-pressed="${m===mode}"><span aria-hidden="true">${'ABC'[i]}</span>${text(modeNames[i])}</button>`).join('');
  root.innerHTML=`<section class="gl">
    <header class="gl-lead"><div><div class="gl-kicker">${text('glPreview')}</div>
      <h1>${text('glTitle')}</h1></div>
      <form class="gl-form" role="search">
        <input type="search" id="gl-search" autocomplete="off" maxlength="200" aria-label="${text('glSearch')}" placeholder="${text('glSearch')}">
        <button type="submit"><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>${text('glAsk')}</button>
      </form>
    </header>
    <div class="gl-questions" role="group" aria-label="${text('glExample')}">${cases.map(k=>`<button type="button" data-gl-case="${k}">${text('glName_'+k)}</button>`).join('')}</div>
    <div class="gl-tabs" role="group" aria-label="${text('glSelectMode')}">${modeButtons()}</div>
    <div class="gl-results" aria-live="polite" aria-atomic="false"></div>
    <footer class="gl-foot"><details><summary>${text('glLocal')}</summary><p>${text('glMethod')}</p></details>
      <a href="${esc(ctx.archiveURL)}&amp;view=graphrag#explore">${text('glOriginal')} ↗</a></footer></section>`;
  const input=root.querySelector('#gl-search'), output=root.querySelector('.gl-results');
  function syncURL() {
    const url=new URL(location.href);
    // Keep raw free text out of location, storage and fetch requests.
    for(const [param,value] of Object.entries({mode,case:key,focus:key?'':focus,to:mode==='path'?target:''})) {
      if(value)url.searchParams.set(param,value);else url.searchParams.delete(param);
    }
    history.replaceState(history.state,'',url);
  }
  function questionTitle() {return key?t('glQ_'+key):title(focus);}
  function content(node) {
    const r=records.get(node.id);
    return r.summary||r.role||r.note||'';
  }
  function statement(s) {
    const i=view.sources.findIndex(v=>v.id===s.id);
    return key&&i>=0?t('glS_'+key+'_'+i):s.title;
  }
  function sourcePage(s) {
    const url=mediaURL(s.url);
    return url?`<a class="gl-external" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${text('glOpenPage')} ↗</a>`:'';
  }
  function sourceLine(s,i) {
    return `<li><span class="gl-number">${String(i+1).padStart(2,'0')}</span><div>
      ${key&&mode!=='path'?`<b>${esc(statement(s))}</b>`:''}
      ${record(s.id)}<small>${esc(s.publisher)}</small></div></li>`;
  }
  function sourceList(list,heading) {
    if (!list.length) return '';
    return `<div class="gl-sources"><h3>${text(heading)}</h3>
      <ol>${list.slice(0,3).map((s,i)=>sourceLine(s,i)).join('')}</ol>
      ${list.length>3?`<details><summary>${text('glFurther',{count:list.length-3})}</summary><ol>${list.slice(3).map((s,i)=>sourceLine(s,i+3)).join('')}</ol></details>`:''}</div>`;
  }
  function answer() {
    const body=key?t('glA_'+key):content(view.node);
    return `<div class="gl-answer"><article><div class="gl-cap">${text(key?'glEditorial':'glExtract')}</div>
      <h2>${esc(questionTitle())}</h2>
      <p class="gl-prose">${esc(body)}</p>
      ${LITERATURE_GENRES.includes(view.node.genre)?`<p class="gl-note">${text('ragLiterature')}</p>`:''}
      ${!key?dateNote(view.node,view.focus):''}
      <div class="gl-actions">${record(focus,t('glView'))}
        ${view.targets.length?`<button type="button" data-gl-mode="path">${text('glPath')} →</button>`:''}</div>
      </article>${sourceList(view.sources,'glGround')}</div>`;
  }
  function destinations(query='') {
    const tokens=normalize(query).split(' ').filter(Boolean);
    const options=view.targets.filter(id=>{
      const n=nodes.get(id);
      const names=normalize([id,...Object.values(n.locales).map(x=>x.title),n.originalTitle,n.originalName,date(id)].join(' '));
      return tokens.every(token=>names.includes(token));
    });
    return options.slice(0,5).map(id=>`<button type="button" data-gl-target="${esc(id)}" aria-pressed="${id===view.target}">
      <small>${esc([label(nodes.get(id)),date(id)].filter(Boolean).join(' · '))}</small>${esc(title(id))}</button>`).join('') ||
      `<p>${text('glNoTarget')}</p>`;
  }
  function path() {
    const {route,targets}=view;
    if(!targets.length)return `<h2>${esc(title(focus))}</h2><p>${text('glOnly')}</p>${sourceList(view.sources,'glGround')}`;
    const entry=route[current];
    const edge=entry.step?.edge;
    const edgeSources=(edge?.sourceIds||[]).filter(s=>!entry.evidence.slice(0,1).some(e=>e.id===s));
    const short=entry.evidence.slice(0,1);
    const heading=key&&view.target===questions[key].end?questionTitle():`${title(focus)} → ${title(view.target)}`;
    return `<header class="gl-path-head"><h2>${esc(heading)}</h2>
      <details class="gl-target"><summary>${text('glChange')}</summary>
      <label>${text('glTargetHint')}<input type="search" id="gl-to" maxlength="120" autocomplete="off" placeholder="${text('glFindTarget')}"></label>
      <div class="gl-targets">${destinations()}</div></details></header>
      <p class="gl-note">${text('glNoncausal')}</p>
      <div class="gl-path"><ol aria-label="${text('glTrail')}">${route.map(({node,step},i)=>`<li>
        ${step?`<div class="gl-relation"><span aria-hidden="true">${step.reverse?'↑':'↓'}</span> ${esc(relation(step.edge))}</div>`:''}
        <button type="button" data-gl-step="${i}" aria-pressed="${i===current}"><span class="gl-point">${i+1}</span><span>
          <small>${esc([date(node.id),label(node)].filter(Boolean).join(' · '))}</small><b>${esc(title(node.id))}</b></span></button>
        </li>`).join('')}</ol>
      <article class="gl-side"><div class="gl-cap">${text('glStage')} · ${current+1} / ${route.length}</div>
        <h3>${record(entry.node.id)}</h3><p>${esc(content(entry.node))}</p>
        ${dateNote(entry.node,entry.record)}
        ${sourceList(short,'glStageEvidence')}
        ${edgeSources.length?`<details class="gl-extra"><summary>${text('glEdge')}</summary>${edgeSources.map(id=>record(id)).join(' · ')}</details>`:''}
        <div class="gl-arrows"><button type="button" data-gl-step="${current-1}" ${current===0?'disabled':''}>← ${text('glPrev')}</button>
        <button type="button" data-gl-step="${current+1}" ${current===route.length-1?'disabled':''}>${text('glNext')} →</button></div>
      </article></div>`;
  }
  function compare() {
    const {sources}=view;
    function card(s,i) {
      return `<article class="gl-evidence"><div class="gl-cap">${String(i+1).padStart(2,'0')} · ${esc(term(bundle,s.genre))}</div>
        <h3>${esc(statement(s))}</h3>
        <p>${esc(s.note)}</p>
        <div class="gl-credit">${key?record(s.id):record(s.id,t('glView'))}<small>${esc(s.publisher)}</small></div>
        <div class="gl-review">${esc(s.access)}${isSensitive(s)?`<strong>${text('glWarn')}</strong>`:''}</div>
        ${sourcePage(s)}</article>`;
    }
    return `<div class="gl-compare"><h2>${esc(questionTitle())}</h2>
      <p class="gl-check">${esc(key?t('glC_'+key):t(sources.length<=1?'glOne':'glCompareNote'))}</p>
      <div class="gl-grid">${sources.slice(0,3).map(card).join('')}</div>
      ${sources.length>3?`<details class="gl-rest"><summary>${text('glFurther',{count:sources.length-3})}</summary><div class="gl-grid">${sources.slice(3).map((s,i)=>card(s,i+3)).join('')}</div></details>`:''}</div>`;
  }
  function choices(items) {
    return `<div class="gl-choices">${items.map(({id})=>{
      const n=nodes.get(id);
      return `<button type="button" data-gl-focus="${esc(id)}"><small>${esc([label(n),date(id)].filter(Boolean).join(' · '))}</small>
        <b>${esc(title(id))} →</b>${n.kind==='person'?`<span>${esc(content(n))}</span>`:''}</button>`;
    }).join('')}</div>`;
  }
  function draw() {
    root.querySelector('.gl-questions').hidden=!view;
    for(const b of root.querySelectorAll('.gl-tabs [data-gl-mode]'))b.setAttribute('aria-pressed',String(b.dataset.glMode===mode));
    for(const b of root.querySelectorAll('.gl-questions button'))b.setAttribute('aria-pressed',String(b.dataset.glCase===key));
    if (!view) {
      const prompt = ambiguous ? 'glAmbiguous' : submitted ? 'glEmpty' : 'glIntro';
      output.innerHTML=`<p class="gl-prompt">${text(prompt)}</p>`+(ambiguous?choices(hits.filter(h=>h.named)):
        `<div class="gl-starters">${cases.map(k=>`<button type="button" data-gl-case="${k}">${text('glQ_'+k)} <span>→</span></button>`).join('')}</div>`);
    } else {
      const other=hits.filter(h=>h.id!==focus).slice(0,5);
      output.innerHTML=({answer,path,compare})[mode]()+(!other.length?'':`<details class="gl-rest"><summary>${text('glMoreMatches')}</summary>${choices(other)}</details>`);
    }
  }
  function choose(id,guide='') {
    focus=id;key=guide;current=0;target='';
    view=explorer.explore(focus,key);
    syncURL();draw();
  }
  root.querySelector('.gl-form').addEventListener('submit',event=>{
    event.preventDefault();
    const q=input.value.trim(),guide=caseFor(q,t);
    submitted=Boolean(q);
    hits=guide?[]:explorer.search(q);
    ambiguous=hits.filter(h=>h.named).length>1;
    choose(guide?questions[guide].start:ambiguous?'':hits[0]?.id||'',guide);
  });
  input.addEventListener('input',()=>{
    if(!input.value){hits=[];ambiguous=false;submitted=false;choose('');}
  });
  root.addEventListener('input',event=>{
    if(event.target.id==='gl-to')root.querySelector('.gl-targets').innerHTML=destinations(event.target.value);
  });
  root.addEventListener('click',event=>{
    const b=event.target.closest('button,a[data-gl-record]');
    if(!b)return;
    const d=b.dataset;
    if(d.glRecord) {
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();openRecord(d.glRecord);return;
    }
    if(d.glTarget) {
      target=d.glTarget;current=0;view=explorer.explore(focus,key,target);syncURL();draw();
      root.querySelector('.gl-target summary').focus({preventScroll:true});
    } else if(d.glCase) {
      hits=[];ambiguous=false;submitted=false;input.value='';
      choose(questions[d.glCase].start,d.glCase);
      root.querySelector(`.gl-questions [data-gl-case="${d.glCase}"]`).focus({preventScroll:true});
    } else if(d.glFocus) {
      choose(d.glFocus);
      root.querySelector('.gl-tabs [aria-pressed=true]').focus({preventScroll:true});
    } else if(d.glMode) {
      mode=d.glMode;syncURL();draw();
      if(!b.isConnected)root.querySelector('.gl-tabs [aria-pressed=true]').focus();
    } else if(d.glStep!=null) {
      current=Number(d.glStep);draw();
      const button=root.querySelector(`.gl-path ol [data-gl-step="${current}"]`);
      button.focus({preventScroll:true});
      if(matchMedia('(max-width: 740px)').matches)root.querySelector('.gl-side').scrollIntoView({block:'nearest'});
    }
  });
  draw();
}
