(function(root){
'use strict';
const interactions=[];
const S={
 isDragging(scope){return interactions.some(interaction=>scope.contains(interaction.el)&&interaction.dragging?.());},
 cancelInteractions(scope){for(const interaction of interactions)if(scope.contains(interaction.el))interaction.cancel();},
 defs(id){return `<defs>
 <linearGradient id="${id}-wall" x2="0" y2="1"><stop stop-color="#fff9eb"/><stop offset="1" stop-color="#f5e8c9"/></linearGradient>
 <linearGradient id="${id}-wood" x2="0.1" y2="1"><stop stop-color="#edc083"/><stop offset=".4" stop-color="#c88c4e"/><stop offset="1" stop-color="#9e602c"/></linearGradient>
 <linearGradient id="${id}-metal" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="#e3ece1"/><stop offset=".32" stop-color="#abc1af"/><stop offset=".65" stop-color="#789987"/><stop offset="1" stop-color="#4e6d5d"/></linearGradient>
 <linearGradient id="${id}-gold" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="#ffe3a0"/><stop offset=".38" stop-color="#edbb60"/><stop offset="1" stop-color="#bd7a30"/></linearGradient>
 <linearGradient id="${id}-orange" x2=".6" y2="1"><stop stop-color="#ffc86b"/><stop offset="1" stop-color="#cf6c26"/></linearGradient>
 <linearGradient id="${id}-floor" x2="0" y2="1"><stop stop-color="#eddbaf"/><stop offset="1" stop-color="#d3b786"/></linearGradient>
 <radialGradient id="${id}-hub"><stop stop-color="#fff9dc"/><stop offset=".65" stop-color="#d9b679"/><stop offset="1" stop-color="#88643d"/></radialGradient>
 <pattern id="${id}-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#bea677" stroke-width=".5" opacity=".19"/></pattern>
 <filter id="${id}-shadow" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="7" stdDeviation="5" flood-color="#684a25" flood-opacity=".2"/></filter>
 <marker id="${id}-arrowhead" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0L6 3.5L0 7" fill="none" stroke="#dd7b2d" stroke-width="1.7" stroke-linejoin="round"/></marker>
 </defs>`;},
 background(id){return `<rect width="800" height="480" fill="url(#${id}-wall)"/><rect width="800" height="375" fill="url(#${id}-grid)"/><path d="M0 375H800V480H0Z" fill="url(#${id}-floor)"/><path d="M0 375H800" stroke="#b7955e" stroke-width="3"/><path d="M0 415H800M0 459H800M125 375L70 480M635 375L710 480" stroke="#b89b6a" opacity=".3" stroke-width="1.5"/><path d="M28 20v22m0-22h22M772 20h-22m22 0v22" fill="none" stroke="#d3bd91" stroke-width="2"/>`;},
 bolt(x,y,r=7){return `<circle cx="${x}" cy="${y}" r="${r}" fill="#cfdbca" stroke="#617766" stroke-width="2"/><path d="M${x-r*.45} ${y+r*.45}L${x+r*.45} ${y-r*.45}" stroke="#667861" stroke-width="2"/>`;},
 crate(id,x,y,w=90,h=82){return `<g transform="translate(${x} ${y})"><ellipse cx="${w/2+7}" cy="${h+5}" rx="${w*.58}" ry="7" fill="#5b3910" opacity=".12"/><path d="M0 0L15 -12H${w+15}L${w} 0Z" fill="#d5e0c9" stroke="#536d54" stroke-width="2"/><path d="M${w} 0L${w+15} -12V${h-12}L${w} ${h}Z" fill="#5d7e65" stroke="#536d54" stroke-width="2"/><rect width="${w}" height="${h}" rx="4" fill="url(#${id}-metal)" stroke="#4e6953" stroke-width="2.5"/><path d="M4 7H${w-4}M4 ${h-8}H${w-4}" stroke="#d4dfc5" stroke-width="3" opacity=".65"/><path d="M${w*.24} 0V${h}M${w*.76} 0V${h}" stroke="#526e57" stroke-width="10" opacity=".5"/><path d="M${w*.24-2} 1V${h-1}M${w*.76-2} 1V${h-1}" stroke="#c7d4b6" stroke-width="3" opacity=".6"/><rect x="${w*.32}" y="${h*.32}" width="${w*.36}" height="${h*.35}" rx="4" fill="#ffefbe" stroke="#758369"/><text x="${w/2}" y="${h*.56}" text-anchor="middle" style="font-family:Arial,sans-serif;font-size:${w*.16}px;fill:#4f634d">100 N</text>${S.bolt(8,15,3)}${S.bolt(w-8,h-16,3)}</g>`;},
 wheel(id,r){return `<circle cy="5" r="${r}" fill="#7e552e"/><circle r="${r}" fill="url(#${id}-gold)" stroke="#886237" stroke-width="3"/><circle r="${r-6}" fill="none" stroke="#fff1bb" stroke-width="3"/><circle r="${r*.65}" fill="#ad8144" stroke="#8e662e" stroke-width="2"/>${[0,60,120].map(a=>`<path d="M${-r*.65} 0H${r*.65}" transform="rotate(${a})" stroke="#efd39a" stroke-width="8"/>`).join('')}<circle r="${r*.23}" fill="url(#${id}-hub)" stroke="#7c5d35" stroke-width="2"/><circle r="4" fill="#665039"/>`;},
 svg(id,body){return `<svg class="scene" id="${id}-scene" viewBox="0 0 800 480" role="group" aria-labelledby="${id}-title">${S.defs(id)}${S.background(id)}${body}</svg>`;},
 point(svg,event){const p=new DOMPoint(event.clientX,event.clientY);return p.matrixTransform(svg.getScreenCTM().inverse());},
 drag(el,handlers){
  let active=null;
  const cancel=(event={})=>{
   if(active===null||(event.pointerId!==undefined&&event.pointerId!==active))return;
   const pointer=active;active=null;
   if(el.hasPointerCapture(pointer))el.releasePointerCapture(pointer);
   if(handlers.end)handlers.end(event);
  };
  interactions.push({el,cancel,dragging:()=>active!==null});
  el.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();active=event.pointerId;el.setPointerCapture(active);if(handlers.start)handlers.start(event);});
  el.addEventListener('pointermove',event=>{if(event.pointerId===active)handlers.move(event);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,cancel);
  return cancel;
 },
 // Touch activates directly on release; ignore the subsequent compatibility click.
 // This also covers browsers that suppress mouse events after an SVG drag.
 activate(el,action){let start=null,lastTouch=-Infinity;el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')start={x:e.clientX,y:e.clientY,id:e.pointerId};});el.addEventListener('pointercancel',()=>start=null);el.addEventListener('pointerup',e=>{if(e.pointerType==='touch'&&start&&start.id===e.pointerId){const distance=Math.hypot(e.clientX-start.x,e.clientY-start.y);start=null;if(distance<12&&!el.disabled){lastTouch=performance.now();action(e);}}});el.addEventListener('click',e=>{if(e.detail>0&&performance.now()-lastTouch<600)return;action(e);});},
 hold(el,onChange){
  let held=false,pointer=null;
  const set=value=>{if(value===held)return;held=value;el.classList.toggle('holding',value);onChange(value);};
  const cancel=()=>{const captured=pointer;pointer=null;set(false);if(captured!==null&&el.hasPointerCapture(captured))el.releasePointerCapture(captured);};
  interactions.push({el,cancel});
  el.addEventListener('pointerdown',event=>{if(event.button!==0||el.disabled)return;event.preventDefault();pointer=event.pointerId;el.setPointerCapture(pointer);set(true);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,cancel);
  el.addEventListener('keydown',event=>{if((event.code==='Space'||event.code==='Enter')&&!event.repeat){event.preventDefault();set(true);}});
  el.addEventListener('keyup',event=>{if(event.code==='Space'||event.code==='Enter'){event.preventDefault();cancel();}});
  el.addEventListener('blur',cancel);window.addEventListener('blur',cancel);
  return cancel;
 },
 number(v,d=1){return Math.abs(v)<1e-8?(0).toFixed(d):v.toFixed(d);},
 set(el,attrs){Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));},
 metric(key,id,unit='N'){return `<div class="metric"><span class="metric-label" data-i18n="${key}"></span><span class="metric-number"><span id="${id}">0</span> <small>${unit}</small></span></div>`;},
 reset(id){return `<button class="secondary-button reset-button" id="${id}-reset" type="button"><span aria-hidden="true">↻</span> <span data-i18n="reset"></span></button>`;},
 panel(id,body,controls){return `<section id="panel-${id}" class="activity-card" role="tabpanel" aria-labelledby="tab-${id}" ${id==='lever'?'':'hidden'}><div class="activity-heading"><h2 id="${id}-title" data-i18n="${id}Title"></h2><span class="grade-badge" data-i18n="grade"></span></div><div class="lab-layout"><div class="experiment-area"><div class="instruction"><span class="instruction-icon" aria-hidden="true">☞</span><span data-i18n="${id}Instruction"></span></div><div class="stage">${S.svg(id,body)}</div><div class="stage-note"><span data-i18n="${id==='gears'?'gearRatio':'weightNote'}"></span><span data-i18n="idealNote"></span></div></div><aside class="control-panel" aria-labelledby="${id}-controls-title"><h3 id="${id}-controls-title" data-i18n="controls"></h3>${controls}${S.reset(id)}</aside></div></section>`;}
};root.LabScene=S;root.LabExperiments={};
})(globalThis);
