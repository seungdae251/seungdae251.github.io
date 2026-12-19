// Native scrolling keeps touch, trackpads and tab navigation available without a drag handler.
export function questionNav(id, {t, esc}, rotate = false) {
  const arrow = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="m7.5 4 6 6-6 6"/></svg>';
  const button = (action, key, icon) => `<button type="button" data-rail="${action}" aria-controls="${id}"
    aria-label="${esc(t(key))}" title="${esc(t(key))}">${icon}</button>`;
  return `<div class="qr-controls">
    <span class="qr-count" aria-live="${rotate?'off':'polite'}" aria-atomic="true"></span>
    ${button('prev','qrPrevious',arrow)}
    ${rotate ? button('play','qrPause','') : ''}
    ${button('next','qrNext',arrow)}
  </div>`;
}

export function mountQuestions(section, {t}) {
  const track = section.querySelector('.qr-track');
  const items = [...track.children];
  const controls = section.querySelector('.qr-controls');
  const toggle = controls.querySelector('[data-rail=play]');
  const count = controls.querySelector('.qr-count');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const total = items.length;
  let playing = !!toggle && !motion.matches;
  let timer, hovering = false, touching = false, inView = false;
  function metrics() {
    const width = items[0].getBoundingClientRect().width || 1;
    const size = Math.max(1, Math.round(track.clientWidth / width));
    const max = Math.max(0, total-size);
    const first = Math.max(0, Math.min(max, Math.round(track.scrollLeft / width)));
    return {width, size, max, first};
  }
  function display() {
    const {first, size, max} = metrics();
    controls.hidden = !max;
    const last = Math.min(total,first + size);
    count.textContent = (size === 1 ? last : (first+1)+'–'+last) + ' / ' + total;
    if (toggle) {
      const label = t(playing ? 'qrPause' : 'qrPlay');
      toggle.setAttribute('aria-label',label);
      toggle.title = label;
      toggle.dataset.playing = String(playing);
      count.setAttribute('aria-live',playing ? 'off' : 'polite');
    }
  }
  function schedule() {
    clearTimeout(timer);
    if (!playing || !inView || hovering || touching || document.hidden || track.contains(document.activeElement)) return;
    timer = setTimeout(() => {
      if (!document.querySelector('dialog[open]')) advance(1);
      schedule();
    }, 7000);
  }
  function move(first, animate) {
    const {width,max} = metrics();
    track.scrollTo({left:Math.min(max,Math.max(0,first))*width,
      behavior:animate && !motion.matches ? 'smooth' : 'instant'});
  }
  function advance(direction) {
    const {size,first,max} = metrics();
    const wrap = direction === 1 ? first === max : first === 0;
    move(wrap ? (direction === 1 ? 0 : max) : first + direction*size, !wrap);
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-rail]');
    if (!button) return;
    event.stopPropagation();
    if (button === toggle) {
      playing = !playing;
      display();
    } else advance(button.dataset.rail === 'prev' ? -1 : 1);
    schedule();
  });
  track.addEventListener('keydown', event => {
    const i = items.findIndex(item => item.contains(event.target));
    if (i < 0 || event.altKey || event.metaKey || event.ctrlKey) return;
    const index = {ArrowLeft:(i+total-1)%total, ArrowRight:(i+1)%total, Home:0, End:total-1}[event.key];
    if (!Number.isInteger(index)) return;
    event.preventDefault();
    const item = items[index];
    const {first,size} = metrics();
    if (index<first || index>=first+size) move(Math.floor(index/size)*size,false);
    (item.matches('button,a') ? item : item.querySelector('button,a')).focus({preventScroll:true});
  });
  track.addEventListener('scroll', () => { display(); schedule(); }, {passive:true});
  const reveal = () => {
    const chosen = items.findIndex(item => item.matches('[aria-pressed=true]'));
    if (chosen < 0 || !track.clientWidth) return;
    const {first,size} = metrics();
    if (chosen < first || chosen >= first+size) move(Math.floor(chosen/size)*size,false);
  };
  new ResizeObserver(() => { reveal(); display(); }).observe(track);
  display();
  if (toggle) {
    track.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') {hovering=true; schedule();} });
    track.addEventListener('pointerleave', () => { hovering=false; schedule(); });
    track.addEventListener('touchstart', () => {touching=true; schedule();}, {passive:true});
    for (const name of ['touchend','touchcancel']) track.addEventListener(name, () => {touching=false; schedule();});
    track.addEventListener('focusin', schedule);
    track.addEventListener('focusout', () => queueMicrotask(schedule));
    document.addEventListener('visibilitychange', schedule);
    motion.addEventListener('change', () => {playing=!motion.matches;display();schedule();});
    new IntersectionObserver(([entry]) => {inView=entry.isIntersecting; schedule();}).observe(track);
  }
  return {reveal};
}
