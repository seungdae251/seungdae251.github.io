import {normalize} from './search.mjs';
import {LITERATURE_GENRES} from '../editions.mjs';

// Only the questions below have a source-by-source editorial reading. All other
// searches use the selected record's own localized text and the live evidence graph.
export const questions = {
  phong: {
    start:'e-phong', end:'e-appeal', names:['퐁니','퐁넛','퐁녓','Phong Nhị','Phong Nhất'],
    intent:['판결','배상','소송','재판','항소','court','suit','judgment','appeal','bồi thường','kiện','tòa'],
    sources:['s-ph-testimony','evsrc-phong-trial','evsrc-phong-appeal'],
    stages:{'e-phong':'s-ph-testimony','e-suit':'evsrc-phong-trial','e-first':'evsrc-phong-trial','e-appeal':'evsrc-phong-appeal'}
  },
  hamy: {
    start:'e-ha', end:'e-testimony', names:['하미','Hà My'],
    intent:['날짜','언제','일자','음력','양력','때','date','when','ngày','bao giờ','khi nào'],
    sources:['s-ha-chronology','s-kwon','s-ha-testimony','ha-my-lap','ha-my-tin'],
    stages:{'e-ha':'s-ha-chronology','e-testimony':'s-ha-testimony'}
  },
  photo: {
    start:'e-mylai', end:'e-us-mylai-poster', names:['미라이','선미','Mỹ Lai','Sơn Mỹ'],
    intent:['보도','신문','사진','포스터','photo','poster','press','affiche','ảnh','áp phích','báo'],
    sources:['mem-haeberle','mem-pbs','mem-poster-moma'],
    stages:{'e-mylai':'mem-haeberle','e-us-mylai-photos':'mem-pbs','e-us-mylai-poster':'mem-poster-moma'}
  },
  trang: {
    start:'e-trang-bang', end:'ph-credit-review', names:['짱방','트랑방','네이팜 소녀','Trảng Bàng','Napalm Girl','Terror of War','Em bé Napalm'],
    intent:['사진','촬영','기자','저작','누가','credit','photograph','photographer','photographed','author','ảnh','chụp','tác giả'],
    sources:['ph-trang-bang','ph-credit-review'],
    stages:{'e-trang-bang':'ph-trang-bang','ph-credit-review':'ph-credit-review'}
  }
};

const generic = new Set(['언제','무엇','어떻게','왜','사건','관련','대해','대해서','알려줘','검색','기록','관계','있는','누가','the','of','a','in','and','what','when','why','who','which','was','did','is','on','how','to','và','nào','là','của','về','một','đã','gì'].map(normalize));
const split = text => normalize(text).split(' ').filter(Boolean);
const stages=Object.assign({},...Object.values(questions).map(q=>q.stages));
const places=new Map(Object.values(questions).flatMap(q=>q.names.map(name=>[normalize(name),q.start])));
const stripSuffix = term => term.replace(/^([가-힣]{2,}?)(?:으로부터|에서는|에서|까지|으로|에게|에는|하고|과|와|의|을|를|은|는|이|가|에|로)$/u,'$1');
function includesTerm(hay,term) {
  return /[가-힣]/u.test(term) ? hay.includes(term) : (' '+hay+' ').includes(' '+term+' ');
}

export function caseFor(query, t) {
  const q=normalize(query);
  for (const [key,item] of Object.entries(questions)) {
    if (q===normalize(t('glQ_'+key))) return key;
    if (item.names.some(n=>includesTerm(q,normalize(n))) && item.intent.some(n=>includesTerm(q,normalize(n)))) return key;
  }
  return '';
}

export function createExplorer(graph,data,bundles) {
  const all = Object.values(bundles);
  const records = new Map([...data.events,...data.people,...data.sources].map(r=>[r.id,r]));
  const nodes = new Map(graph.nodes.map(n=>[n.id,n]));
  const adjacency = new Map();
  const add = (id,step) => {
    if (!adjacency.has(id)) adjacency.set(id,[]);
    adjacency.get(id).push(step);
  };
  // Store direction separately. A reading path can follow an edge either way.
  for (const edge of graph.edges) {
    const a=nodes.get(edge.from), b=nodes.get(edge.to);
    if (!a || !b || !edge.sourceIds.length || edge.type==='sameURL') continue;
    if (edge.type==='person' && !edge.sourceIds.some(id=>b.sourceIds.includes(id))) continue;
    add(a.id,{edge,to:b.id,reverse:false});
    add(b.id,{edge,to:a.id,reverse:true});
  }
  const index = graph.nodes.map(n=>{
    const r=records.get(n.id);
    const names=n.kind==='person' ? [r.originalName,...all.map(b=>b.people[n.id]?.name)] : [];
    const titles=Object.values(n.locales).map(x=>x.title);
    const qualified=n.kind==='person'?all.flatMap(b=>{
      const {name,qualifier}=b.people[n.id];
      const place=qualifier?.replace(/마을|village|làng/gi,'').trim();
      return place?[name+' '+place,place+' '+name]:[];
    }):[];
    const exact=[r.id,r.isbn,r.doi,r.originalTitle,r.containerTitle,r.workingTitle,...names,...qualified,...titles].filter(Boolean).map(normalize);
    const namesOnly=names.filter(Boolean).map(normalize);
    const aliases=(r.aliases||[]).map(normalize);
    const heading=[...exact,...aliases,r.translator,...(r.creators||[])].filter(Boolean).map(normalize).join(' ');
    const body=normalize(Object.values(n.locales).map(x=>[x.place,x.text].join(' ')).join(' '));
    return {id:n.id,kind:n.kind,exact,namesOnly,aliases,heading,body,workId: LITERATURE_GENRES.includes(r.genre) && r.workId};
  });
  function search(raw) {
    const query=normalize(raw);
    if (!query) return [];
    const parts=[...new Set(split(query).filter(w=>!generic.has(w)).map(stripSuffix))];
    const ranked=[];
    for (const doc of index) {
      const named=doc.namesOnly.includes(query);
      let score=named?1200:doc.exact.includes(query)?1100:places.get(query)===doc.id?1050:doc.aliases.includes(query)?900:0;
      if (!score) {
        if (!parts.length) continue;
        const direct=parts.filter(w=>includesTerm(doc.heading,w)).length;
        const coverage=parts.filter(w=>includesTerm(doc.heading,w)||includesTerm(doc.body,w)).length;
        if (!coverage || coverage < Math.ceil(parts.length*.65)) continue;
        score=direct*60 + coverage*14 + (includesTerm(doc.heading,query)?80:0) + (doc.kind==='event'?10:0);
      }
      ranked.push({id:doc.id,score,named,workId:doc.workId});
    }
    ranked.sort((a,b)=>b.score-a.score || a.id.localeCompare(b.id));
    const seen=new Set();
    return ranked.filter(item=>{
      if (!item.workId) return true;
      if (seen.has(item.workId)) return false;
      seen.add(item.workId);
      return true;
    });
  }
  function paths(start) {
    if (!nodes.has(start)) return new Map();
    const paths=new Map([[start,[]]]), queue=[start];
    const first=nodes.get(start);
    for (const id of queue) {
      const prior=paths.get(id);
      if (prior.length>=3) continue;
      for (const next of adjacency.get(id)||[]) {
        const dest=nodes.get(next.to);
        if (paths.has(dest.id)) continue;
        // Do not infer an incident-to-incident path through a prolific witness,
        // a bibliography, a shared URL or a work of literature.
        if (prior.length && nodes.get(id).kind!=='event') continue;
        if (prior.length && dest.kind!=='event') continue;
        if (first.kind==='source' && LITERATURE_GENRES.includes(first.genre) && dest.kind==='event') continue;
        if (first.kind==='source' && prior.length) continue;
        paths.set(dest.id,[...prior,next]);
        queue.push(dest.id);
      }
    }
    paths.delete(start);
    return paths;
  }
  function sourcesFor(ids) {
    const result=[],seen=new Set();
    for (const id of ids) {
      const r=records.get(id);
      if (!r || nodes.get(id)?.kind!=='source') continue;
      const keys=[r.url,r.workId].filter(Boolean);
      if (keys.some(key=>seen.has(key))) continue;
      keys.forEach(key=>seen.add(key));
      result.push(r);
    }
    return result;
  }
  function explore(id,key='',end='') {
    const focus=records.get(id);
    if (!focus) return null;
    const guide=Object.hasOwn(questions,key) && questions[key].start===id ? questions[key] : null;
    const options=paths(id);
    const weight=dest=>{
      const n=nodes.get(dest),step=options.get(dest).at(-1);
      if (['edition','sameWork','authoredBy'].includes(step.edge.type)) return 1;
      if (n.kind==='event') return (step.reverse?4:0)+options.get(dest).length;
      return n.kind==='person'?10:12;
    };
    const targets=[...options.keys()].sort((a,b)=>weight(a)-weight(b));
    const target=options.has(end)?end:options.has(guide?.end)?guide.end:targets[0];
    const steps=options.get(target)||[];
    const route=[id,...steps.map(s=>s.to)].map((nodeId,i)=>{
      const node=nodes.get(nodeId),step=steps[i-1];
      const attached=node.sourceIds;
      const preferred=guide?.stages[nodeId]||stages[nodeId];
      const evidence=sourcesFor([...(attached.includes(preferred)?[preferred]:[]),...(step?.edge.sourceIds||[]).filter(s=>attached.includes(s)),...attached]);
      return {node,record:records.get(nodeId),step,evidence};
    });
    const sources=sourcesFor(guide ? guide.sources : route[0].evidence.map(s=>s.id));
    return {focus,node:nodes.get(id),key:guide?key:'',route,targets,target,sources};
  }
  return {search,explore,nodes,records,paths};
}
