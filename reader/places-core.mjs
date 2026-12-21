import {mapLocation} from '../map-core.mjs';
import {incidentEvidence,incidentLocalities} from '../massacre-evidence.mjs';
import {normalize} from './search.mjs';

const unique = values => [...new Set(values.filter(Boolean))];
const fields = values => unique(values.map(normalize));
const contains = (value,query) => /[가-힣]/u.test(query)
  ? value.includes(query)
  : (' '+value+' ').includes(' '+query+' ');

function identity(person,bundles) {
  const localized = Object.values(bundles).map(b=>b.people[person.id]).filter(Boolean);
  const names = fields([person.name,person.originalName,...(person.aliases||[]),...localized.map(p=>p.name)]);
  const qualifiers = fields([person.qualifier,...localized.map(p=>p.qualifier)]);
  return {names,qualifiers};
}

function identifiedBy({names,qualifiers},query) {
  if (names.some(name=>contains(name,query))) return true;
  // A qualifier can disambiguate a name, but a village by itself is not a name.
  return names.some(name=>{
    if (!contains(query,name)) return false;
    const rest=query.replace(name,'').trim();
    return qualifiers.some(q=>contains(q,rest));
  });
}

export function matchesPerson(person,query,bundles) {
  const q=normalize(query);
  return !!q && identifiedBy(identity(person,bundles),q);
}

// A person's general biography is not evidence that they witnessed each event.
// Outside the incident catalogue only use the role "related person", backed
// by a shared citation or a relationship explicitly scoped to this event.
function relatedPeople(data,event,people,sources) {
  const links=(data.personRelations||[]).filter(r=>r.eventId===event.id);
  const result=[];
  for(const id of new Set(event.people)) {
    const person=people.get(id);
    if(!person)continue;
    const shared=person.sourceIds.filter(sid=>event.sourceIds.includes(sid)||
      sources.get(sid)?.relatedEventIds?.includes(event.id));
    const cited=links.filter(r=>r.from===id||r.to===id).flatMap(r=>r.sourceIds);
    const sourceIds=unique([...shared,...cited]).filter(sid=>sources.has(sid));
    if(sourceIds.length)result.push({personId:id,role:'participant',note:person.role,sourceIds});
  }
  return result;
}

// Keep tokens for each person separate. A first name in one profile and a
// surname in another must not combine to identify a third person.
const searchIndex=new WeakMap();
export function placeRows({data,atlas,bundles,lang}) {
  const peopleById=new Map(data.people.map(p=>[p.id,p]));
  const sources=new Map(data.sources.map(s=>[s.id,s]));
  const names=new Map(data.people.map(p=>[p.id,identity(p,bundles)]));
  const localized=Object.values(bundles);
  return data.events.map(event=>{
    const place=mapLocation(event,atlas);
    const localities=incidentLocalities(event);
    const edges=localities.length?incidentEvidence(data,event):relatedPeople(data,event,peopleById,sources);
    const people=edges.filter(e=>e.personId&&peopleById.has(e.personId)).map(edge=>({
      person:peopleById.get(edge.personId),
      role:edge.role==='context'?'participant':edge.role,
      note:edge.note,sourceIds:unique(edge.sourceIds)
    }));
    const placeSources=unique(atlas.events[event.id]?.placeEvidenceSourceIds||[]).map(id=>sources.get(id)).filter(Boolean);
    // Shared reference points sometimes name neighbouring villages in
    // parentheses. Only the event and its own locality list assign villages.
    const location=fields([
      event.title,event.place,event.regionLabel,event.date,event.endDate,...(event.aliases||[]),
      ...localized.flatMap(b=>[b.events[event.id]?.title,b.events[event.id]?.place,b.terms[event.region]]),
      ...Object.values(place?.label||{}).map(value=>value.split('(')[0]),
      ...localities.flatMap(site=>[site.label[lang],...Object.values(site.label)])
    ]).join(' ');
    const identities=people.map(({person})=>names.get(person.id));
    const search=[location,...identities.flatMap(i=>i.names)].join(' ');
    const row={event,place,localities,people,placeSources,search};
    searchIndex.set(row,{location,identities});
    return row;
  });
}

export function findPlaces(rows,query) {
  const q=normalize(query);
  if(!q)return rows;
  return rows.filter(row=>{
    const {location,identities}=searchIndex.get(row) || {location:row.search,identities:[]};
    if(contains(location,q)||identities.some(i=>identifiedBy(i,q)))return true;
    // A year can narrow a place. Never split “Hà My”, for example, into
    // one syllable of a person's name and one syllable of “Mỹ Lai”.
    const year=q.match(/(?:^| )(\d{4})(?: |$)/)?.[1];
    if(year&&contains(location,year)) {
      const rest=q.replace(year,'').trim();
      if(contains(location,rest)||identities.some(i=>identifiedBy(i,rest)))return true;
    }
    return identities.some(i=>i.names.some(name=>
      name.length>1&&contains(q,name)&&contains(location,q.replace(name,'').trim())));
  });
}
