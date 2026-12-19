import {dateLabel} from '../core.mjs';
import {incidentEvidence} from '../massacre-evidence.mjs';

const readingNotes = {
  '동시기 배경':'saContext', '비교 연구':'saCompare', '피해 증언':'saWitness', '관련 소송':'saLitigation',
  '절차의 후속':'saProcedure', '전후 활동':'saPostwar', '사건 보도':'saPress', '작품과 추모':'saMemory',
  '진실규명 신청':'saPetition', '후속 작전':'saOperation', '같은 위령관에서 추모':'saMemorial'
};

export function renderAnswers(ctx, index, event, anchorId) {
  const {data, bundle, lang, esc, t} = ctx;
  const people = new Map(data.people.map(p => [p.id, p]));
  const sources = new Map(data.sources.map(s => [s.id, s]));
  const related = [...index.related(event.id)].sort((first, second) => Number(second.event.id === anchorId) - Number(first.event.id === anchorId));
  const eventRole = new Map(incidentEvidence(data, event).filter(edge => edge.personId).map(edge => [edge.personId, edge]));
  const materials = data.sources.filter(s => event.sourceIds.includes(s.id) || s.relatedEventIds?.includes(event.id));
  const text = key => esc(t(key));
  const term = key => esc(bundle.terms[key] || key);
  function topic(record, label = record.displayName || record.title) {
    return `<button type="button" class="sa-topic" data-topic="${esc(record.id)}">${esc(label)}</button>`;
  }
  function cites(ids, heading = 'evidenceSources') {
    const entries = [...new Set(ids || [])].map(id => sources.get(id)).filter(Boolean);
    if (!entries.length) return '';
    return `<details class="sa-cites"><summary>${text(heading)} <span>(${entries.length})</span></summary><ul>${entries.map(s =>
      `<li><button type="button" data-cite="${esc(s.id)}">${esc(s.title)}</button><small>${esc(s.publisher)} · ${term(s.genre)}</small></li>`
    ).join('')}</ul></details>`;
  }
  function expandable(items, count, key, listClass) {
    const list = rows => `<ul class="${listClass}">${rows.join('')}</ul>`;
    if (items.length <= count) return list(items);
    return list(items.slice(0, count)) + `<details class="sa-remaining"><summary>${esc(t(key, {count:items.length - count}))}</summary>
      ${list(items.slice(count))}</details>`;
  }
  function relationExplanation(edge) {
    const direction = edge.from === event.id ? 'saTo' : 'saFrom';
    const note = readingNotes[edge.type];
    return `<div class="sa-reading" role="group" aria-label="${text('saReason')}" data-edge-from="${esc(edge.from)}" data-edge-to="${esc(edge.to)}">
      <p class="sa-kind">${text(direction)} · <b>${term(edge.type)}</b></p>
      ${note ? `<p>${text(note)}</p>` : ''}${cites(edge.sourceIds)}</div>`;
  }
  function consequences() {
    const outcomes = related.flatMap(item => item.relations.flatMap(edge => {
      if (!['관련 소송','절차의 후속','사건 보도','진실규명 신청','작품과 추모','피해 증언'].includes(edge.type)) return [];
      const [earlier, later] = edge.from === event.id ? [event,item.event] : [item.event,event];
      return [`<li><strong>${esc(earlier.title)} → ${term(edge.type)} → ${esc(later.title)}</strong>
        <p>${esc(later.summary)}</p>${cites(edge.sourceIds)}</li>`];
    }));
    return `<details class="pr-review"><summary>${text('prCause')}</summary>
      ${outcomes.length ? `<ul class="sa-outcomes">${outcomes.join('')}</ul>` : ''}<p>${text('prLimit')}</p></details>`;
  }
  function branch(item) {
    const other = item.event;
    const direct = (item.relations || []).map(relationExplanation).join('');
    const editorial = item.context ? `<div class="sa-reading"><b class="sa-kind">${text('saEditorial')}</b>
      <p>${esc(item.context.note[lang])}</p>${cites(item.context.sourceIds)}</div>` : '';
    const peopleInBoth = (item.personIds || []).map(id => people.get(id)).filter(Boolean);
    const shared = peopleInBoth.length ? `<div class="sa-joint"><span>${text('saSharedPeople')}</span>
      ${peopleInBoth.map(person => topic(person)).join('')}</div>` : '';
    const pairedSources = cites(item.sourceIds, 'saSharedSources');
    return `<li class="sa-branch" data-related-event="${esc(other.id)}">
      <time datetime="${esc(other.date)}">${esc(dateLabel(other, lang))}</time>
      <h4>${topic(other)}</h4><p>${esc(other.summary)}</p>${direct}${editorial}
      ${!direct && !editorial ? `<p class="sa-kind">${text('saShared')}</p><p>${text('saOverlap')}</p>` : ''}${shared}${pairedSources}</li>`;
  }
  function personRow(person) {
    const role = eventRole.get(person.id);
    const authored = index.creatorSources(person.id, event.id);
    const roles = [];
    if (role) roles.push(text('villageRole_' + role.role));
    else if (event.people.includes(person.id)) roles.push(text('saRecordPerson'));
    if (authored.length) roles.push(text('saMaterialCreator'));
    const personEvidence = role?.sourceIds || person.sourceIds.filter(id => materials.some(s => s.id === id));
    const support = [...personEvidence, ...authored];
    return `<li data-course-person="${esc(person.id)}"><h4>${topic(person)}</h4>
      ${roles.length ? `<small class="sa-kind">${roles.join(' · ')}</small>` : ''}
      <p>${esc(role?.note || person.role)}</p>
      ${support.length ? cites(support) : cites(person.sourceIds, 'personSources')}</li>`;
  }
  const personLinks = (data.personRelations || []).filter(edge => edge.eventId === event.id);
  const participants = new Map(index.peopleForEvent(event.id).map(p => [p.id, p]));
  for (const id of [...eventRole.keys(), ...personLinks.flatMap(edge => [edge.from, edge.to])]) {
    if (people.has(id)) participants.set(id, people.get(id));
  }
  function personalLink(link) {
    return `<li data-person-link-from="${esc(link.from)}" data-person-link-to="${esc(link.to)}">
      <div class="sa-triple">${topic(people.get(link.from))}
        <span class="sa-verb"><span aria-hidden="true">→ </span>${term(link.type)}<span aria-hidden="true"> →</span></span>
        ${topic(people.get(link.to))}</div>${cites(link.sourceIds)}</li>`;
  }
  return `<div class="sa-answers">
    <section class="sa-related" aria-label="${text('saLinks')}"><h3>${text('saLinks')}</h3>
      ${related.length ? `${consequences()}
        <div class="sa-hub"><small>${text('saFocus')} · ${esc(dateLabel(event, lang))}</small>
        <strong>${esc(event.title)}</strong></div>${expandable(related.map(branch), 3, 'saMore', 'sa-branches')}` : `<p>${text('saEmpty')}</p>`}
    </section><section class="sa-people" aria-label="${text('saPeople')}"><h3>${text('saPeople')}</h3>
      ${participants.size ? expandable([...participants.values()].map(personRow), 4, 'saMorePeople', 'sa-profiles') : `<p>${text('visualNoPeople')}</p>`}
      ${personLinks.length ? `<h4>${text('saPersonal')}</h4><ul class="sa-person-links">${personLinks.map(personalLink).join('')}</ul>` : ''}
    </section></div>`;
}
