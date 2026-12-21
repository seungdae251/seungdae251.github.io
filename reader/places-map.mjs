import {project, fitView, clusterEvents, zoomView, wheelZoomFactor} from '../map-core.mjs';
import {landPath,locationInset} from '../map-view.mjs';
import {mountTiles} from '../map-tiles.mjs';

export function mountPlacesMap(root,{atlas,world,t,esc,lang,region,localName,onPick}) {
  const u=key=>esc(t(key));
  root.innerHTML=`<div class="mp-canvas" tabindex="0" role="region" aria-label="${u('mapOverviewLabel')}">
    <div class="mp-tiles" aria-hidden="true"></div>
    <svg class="mp-outline" aria-hidden="true" preserveAspectRatio="none"></svg>
    <div class="mp-context" aria-hidden="true"></div>
    <div class="mp-markers"></div>
    <div class="mp-inset" aria-hidden="true"></div>
    <div class="mp-zoom">
      <button type="button" data-zoom="in" aria-label="${u('mapZoomIn')}" title="${u('mapZoomIn')}">+</button>
      <button type="button" data-zoom="out" aria-label="${u('mapZoomOut')}" title="${u('mapZoomOut')}">−</button>
      <button type="button" data-zoom="fit" aria-label="${u('mapFitAll')}" title="${u('mapFitAll')}"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7V2H7 M13 2H18V7 M18 13V18H13 M7 18H2V13" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
    </div>
    <button type="button" class="mp-layer">${u('mpRoad')}</button>
    <div class="mp-attribution"><a href="${esc(atlas.meta.basemapSource)}" target="_blank" rel="noopener noreferrer">Natural Earth</a></div>
    <div class="mp-scale" aria-hidden="true"></div>
  </div><div class="mp-callout" hidden></div><div class="mp-tile-error" role="status"></div>`;
  const get=s=>root.querySelector(s);
  const canvas=get('.mp-canvas'), svg=get('.mp-outline'), markers=get('.mp-markers'),layer=get('.mp-layer');
  let rows=[],focused='',viewport,groups=[],width,height,street=false,drag;
  const paths=world.features.map(f=>{
    const [a,b,c,d]=f.bbox;
    return {path:landPath(f),nw:project({lng:a,lat:d}),se:project({lng:c,lat:b})};
  });
  const tiles=mountTiles(get('.mp-tiles'),()=>{
    street=false;
    get('.mp-tile-error').textContent=t('mapTilesFailed');
    paint();
  });
  function fit(){
    width=canvas.clientWidth; height=canvas.clientHeight;
    if(!width||!height)return;
    const active=rows.find(r=>r.event.id===focused)?.place;
    const points=active?[active]:rows.map(r=>r.place);
    const bounds=fitView(points,width,height);
    const w=Math.max(bounds.w*.87, (street ? .15 : 3.2)*width/height);
    const h=w*height/width;
    viewport={x:bounds.x+(bounds.w-w)/2,y:bounds.y+(bounds.h-h)/2,w,h};
    paint();
  }
  function paint(){
    if(!viewport||!rows.length)return;
    const {x,y,w,h}=viewport;
    const prev=markers.contains(document.activeElement)?document.activeElement.dataset.pin:null;
    svg.style.display=street?'none':'';
    if(street)tiles.update(viewport,width);
    else {
      tiles.clear();
      svg.setAttribute('viewBox',[x,y,w,h].join(' '));
      svg.innerHTML=paths.filter(p=>p.nw.x<=x+w&&p.se.x>=x&&p.nw.y<=y+h&&p.se.y>=y).map(p=>p.path).join('');
    }
    layer.textContent=t(street?'mpOutline':'mpRoad');
    get('.mp-attribution a').href=street?'https://www.openstreetmap.org/copyright':atlas.meta.basemapSource;
    get('.mp-attribution a').textContent=street?'© OpenStreetMap contributors':'Natural Earth';
    const kmPerPixel=40075*w/1000/width/Math.cosh(Math.PI*(1-2*(y+h/2)/1000));
    const power=10**Math.floor(Math.log10(kmPerPixel*78));
    const distance=[5,2,1].map(n=>power*n).find(n=>n<=kmPerPixel*78);
    get('.mp-scale').style.width=distance/kmPerPixel+'px';
    get('.mp-scale').textContent=distance>=1?distance+' km':Math.round(distance*1000)+' m';
    const index=new Map(rows.map(r=>[r.event.id,r]));
    const selected=index.get(focused);
    // A selected event stays anchored to its own representative point even when
    // neighbouring points are closer than a button width at this zoom.
    groups=clusterEvents(rows.map(r=>r.event),atlas,viewport,width).map(group=>{
      const members=group.events.map(e=>index.get(e.id));
      const active=selected&&members.includes(selected);
      const point=active?project(selected.place):group;
      const px=(point.x-x)/w*width,py=(point.y-y)/h*height;
      return {px,py,members,active};
    }).filter(g=>g.px>=0&&g.px<=width&&g.py>=0&&g.py<=height);
    const occupied=groups.map(g=>[g.px-20,g.py-20,g.px+20,g.py+20]);
    occupied.push([width-62,0,width,148],[0,0,layer.offsetWidth+11,layer.offsetHeight+11]);
    const placement=(px,py,label)=>{
      const size=Math.min(135,Math.max(50,[...label].reduce((n,c)=>n+(/[가-힣]/.test(c)?14:8),12)));
      for(const side of [1,-1]){
        const left=side===1?px+22:px-22-size;
        if(left<3||left+size>width-3||py<21||py>height-35)continue;
        if(occupied.some(([a,b,c,d])=>left<c&&left+size>a&&py-15<d&&py+15>b))continue;
        occupied.push([left,py-15,left+size,py+15]);
        return side===1?'right':'left';
      }
      return '';
    };
    markers.innerHTML=groups.map(({px,py,members,active},i)=>{
      const first=active?selected:members[0];
      const single=members.length===1;
      const regions=[...new Set(members.map(r=>region(r.event)))];
      const countries=[...new Set(members.map(r=>r.place.country))];
      const caption=active||single?localName(first):regions.length<=2?regions.join(' · '):
        countries.length===1?t('mapCountry'+countries[0]):region(first.event)+' …';
      let side=caption?placement(px,py,caption):'';
      let label=caption;
      if(!side&&!single&&regions.length>1){
        label=region(first.event)+' …';
        side=placement(px,py,label);
      }
      const name=single?first.event.title:t('mpGroup',{place:caption||first.place.label[lang],count:members.length});
      const ids=members.map(r=>r.event.id).join(' ');
      return `<button type="button" class="mp-pin" style="left:${px}px;top:${py}px" data-pin="${i}" data-events="${esc(ids)}" aria-label="${esc(name)}" title="${esc(name)}" aria-pressed="${!!active}">
        <span class="mp-dot">${single?'':members.length}</span>${side?`<span class="mp-pin-label ${side}">${esc(label)}</span>`:''}</button>`;
    }).join('');
    const context=get('.mp-context');
    context.innerHTML=street||h>38?'':atlas.places.map(p=>{
      if(p.precision!=='city'||rows.some(r=>r.place.id===p.id))return '';
      const point=project(p),cx=(point.x-x)/w*width,cy=(point.y-y)/h*height;
      const label=p.label[lang];
      if(cx<8||cx>width-8||cy<22||cy>height-38)return '';
      const side=placement(cx,cy,label);
      return side?`<span class="mp-city" style="left:${cx}px;top:${cy}px"><span class="mp-pin-label ${side}">${esc(label)}</span></span>`:'';
    }).join('');
    if(prev!==null)markers.querySelector(`[data-pin="${prev}"]`)?.focus({preventScroll:true});
  }
  function zoom(factor,anchor){
    if(!viewport)return;
    viewport=zoomView(viewport,factor,anchor);paint();
  }
  canvas.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.pin!=null)onPick(groups[Number(b.dataset.pin)].members);
    if(b.dataset.zoom==='fit')fit();
    if(b.dataset.zoom==='in')zoom(1.8);
    if(b.dataset.zoom==='out')zoom(1/1.8);
    if(b===layer){
      street=!street; get('.mp-tile-error').textContent='';
      paint();
    }
  });
  canvas.addEventListener('keydown',e=>{
    if(!viewport)return;
    const shift={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
    if(shift){e.preventDefault();viewport.x+=shift[0]*viewport.w*.2;viewport.y+=shift[1]*viewport.h*.2;paint();}
    if(e.key==='+'||e.key==='=')zoom(1.6);
    if(e.key==='-')zoom(1/1.6);
    if(e.key==='Home'){e.preventDefault();fit();}
  });
  canvas.addEventListener('wheel',e=>{
    if(!viewport)return;
    e.preventDefault();
    const box=canvas.getBoundingClientRect();
    zoom(wheelZoomFactor(e,height),{x:(e.clientX-box.left)/width,y:(e.clientY-box.top)/height});
  },{passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if(!viewport||!e.isPrimary||e.button!==0||e.target.closest('button,a'))return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,view:{...viewport}};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    viewport.x=drag.view.x-(e.clientX-drag.x)/width*viewport.w;
    viewport.y=drag.view.y-(e.clientY-drag.y)/height*viewport.h;
    paint();
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  new ResizeObserver(()=>{if(rows.length&&(canvas.clientWidth!==width||canvas.clientHeight!==height))fit();}).observe(canvas);
  return (next,id,card)=>{
    rows=next.filter(r=>r.place);focused=id;
    const active=rows.find(r=>r.event.id===focused);
    get('.mp-inset').innerHTML=active?locationInset(active.place,world):'';
    get('.mp-callout').hidden=!active||!card;
    get('.mp-callout').innerHTML=active&&card?card:'';
    if(rows.length)fit();
    else {tiles.clear();markers.innerHTML='';svg.innerHTML='';viewport=null;}
  };
}
