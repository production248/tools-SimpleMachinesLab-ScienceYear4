(function(){
'use strict';
const P=LabPhysics,S=LabScene,id='gears';
// Standard 30° involute (avoids undercut with a 10-tooth pinion) flanks, common module 12, exact 20:10 pitch radii.
function gearPath(teeth,module=12){
 const r=teeth*module/2,base=r*Math.cos(Math.PI/6),tip=r+module,root=r-1.25*module;
 const inv=a=>Math.tan(a)-a,invPitch=inv(Math.PI/6),half=Math.PI/(2*teeth),pts=[];
 const point=(rad,a)=>[rad*Math.cos(a),rad*Math.sin(a)];
 for(let t=0;t<teeth;t++){
  const c=t*2*Math.PI/teeth,begin=Math.max(base,root),startInv=inv(Math.acos(base/begin));
  pts.push(point(root,c-half-invPitch+startInv));pts.push(point(begin,c-half-invPitch+startInv));
  for(let j=1;j<=10;j++){const rad=begin+(tip-begin)*j/10,a=Math.acos(base/rad);pts.push(point(rad,c-half-invPitch+inv(a)));}
  for(let j=10;j>=0;j--){const rad=begin+(tip-begin)*j/10,a=Math.acos(base/rad);pts.push(point(rad,c+half+invPitch-inv(a)));}
  pts.push(point(root,c+half+invPitch-startInv));
  const next=c+2*Math.PI/teeth-half-invPitch+startInv;for(let j=1;j<=4;j++)pts.push(point(root,c+half+invPitch-startInv+(next-(c+half+invPitch-startInv))*j/4));
 }
 return pts.map((p,i)=>(i?'L':'M')+p.map(n=>n.toFixed(3)).join(' ')).join('')+'Z';
}
function wheel(teeth){const r=teeth*6,holes=teeth===20?6:4;return `<path d="${gearPath(teeth)}" transform="translate(0 7)" fill="#7f5c36" stroke="#7f5c36" stroke-width="3"/><path d="${gearPath(teeth)}" fill="url(#gears-${teeth===20?'gold':'metal'})" stroke="${teeth===20?'#96652d':'#506e5a'}" stroke-width="2"/><circle r="${r-22}" fill="none" stroke="${teeth===20?'#ffedb6':'#d7e4cc'}" stroke-width="2" opacity=".7"/>${Array.from({length:holes},(_,i)=>`<ellipse cx="0" cy="${-r*.56}" rx="${r*.13}" ry="${r*.23}" transform="rotate(${i*360/holes})" fill="#e9dec3" stroke="${teeth===20?'#a17741':'#6b8370'}" stroke-width="3"/>`).join('')}<circle r="${r*.24}" fill="url(#gears-hub)" stroke="#8a673f" stroke-width="3"/><circle r="${r*.11}" fill="#6c5a40"/><path d="M-7 -5L5 7" stroke="#c5b89a" stroke-width="4"/><circle cx="${r*.82}" r="7" fill="#fff1be" stroke="#885e2e" stroke-width="2"/>`;}
class Gears{
 constructor(){this.state={angle:0,target:null,direction:1};}
 mount(container){container.insertAdjacentHTML('beforeend',S.panel(id,`
 <ellipse cx="395" cy="378" rx="245" ry="17" fill="#6a4d2b" opacity=".14"/>
 <path d="M193 377V350Q193 333 210 333H574Q592 333 592 350V377Z" fill="url(#gears-wood)" stroke="#956332" stroke-width="2"/>
 <path d="M290 353V252H329V353M472 353V252H509V353" fill="#958c6d" stroke="#72684c" stroke-width="3"/>
 <circle cx="310" cy="250" r="136" fill="#886a36" opacity=".12"/><circle cx="490" cy="250" r="76" fill="#56765c" opacity=".1"/>
 <g transform="translate(310 250)"><g id="gears-driver" class="interactive" tabindex="0" role="slider" aria-valuemin="-1000000" aria-valuemax="1000000" aria-valuenow="0" data-i18n-aria="bigGear">${wheel(20)}</g></g>
 <g transform="translate(490 250)"><g id="gears-driven">${wheel(10)}</g></g>
 <circle cx="310" cy="250" r="7" fill="#d6ccad" stroke="#65573e" stroke-width="2"/><circle cx="490" cy="250" r="5" fill="#d6ccad" stroke="#65573e" stroke-width="2"/>
 <text x="291" y="69" text-anchor="middle" class="scene-label" data-i18n="bigGear"/><path d="M292 84V108" stroke="#a78a51" stroke-width="1.5"/>
 <text x="558" y="143" text-anchor="middle" class="scene-label" data-i18n="smallGear"/><path d="M529 151L516 171" stroke="#a78a51" stroke-width="1.5"/>
 <g id="gears-arrows"><path id="gears-big-arrow" d="M170 184A160 160 0 0 1 215 117" class="force-arrow" marker-end="url(#gears-arrowhead)"/><path id="gears-small-arrow" d="M578 280A95 95 0 0 0 577 221" class="force-arrow" marker-end="url(#gears-arrowhead)"/></g>
 <text id="gears-big-direction" x="216" y="418" text-anchor="middle" class="small-label"/><text id="gears-small-direction" x="535" y="418" text-anchor="middle" class="small-label"/>
 `,`<div class="reading-pair full-width">${S.metric('bigTurns','gears-big-count','<span data-i18n="turnUnit"></span>')}${S.metric('smallTurns','gears-small-count','<span data-i18n="turnUnit"></span>')}</div><button id="gears-turn" class="primary-button full-width" type="button" data-i18n="turnOnce"></button><p id="gears-status" class="status-text full-width"></p><p class="control-tip full-width" data-i18n="gearTip"></p>`));
 this.svg=document.getElementById('gears-scene');this.driver=document.getElementById('gears-driver');let last=0;
 const angle=e=>{const p=S.point(this.svg,e);return Math.atan2(p.y-250,p.x-310)*180/Math.PI;};
 S.drag(this.driver,{start:e=>{this.state.target=null;last=angle(e);document.getElementById('gears-turn').disabled=false;},move:e=>{const next=angle(e);let delta=next-last;if(delta>180)delta-=360;if(delta<-180)delta+=360;last=next;this.advance(delta);}});
 this.driver.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();this.state.target=null;this.advance(e.key==='ArrowRight'?15:-15);}});
 S.activate(document.getElementById('gears-turn'),()=>{if(this.state.target!==null)return;this.state.target=this.state.angle+360;document.getElementById('gears-turn').disabled=true;});S.activate(document.getElementById('gears-reset'),()=>this.reset());this.render();}
 advance(delta){this.state.angle+=delta;if(Math.abs(delta)>.01)this.state.direction=Math.sign(delta);this.render();if(Math.abs(this.state.angle)>=360-.001)LabFeedback.success(id,'gearSuccess');}
 tick(dt){if(this.state.target===null)return;const delta=Math.min(this.state.target-this.state.angle,dt*160);this.advance(delta);if(this.state.angle>=this.state.target-.0001){this.state.angle=this.state.target;this.state.target=null;this.render();document.getElementById('gears-turn').disabled=false;LabFeedback.success(id,'gearSuccess');}}
 stop(){this.state.target=null;document.getElementById('gears-turn').disabled=false;}
 reset(){this.stop();this.state.angle=0;this.state.direction=1;LabFeedback.reset(id);this.render();}
 render(){const s=this.state,m=P.gears(s.angle);this.driver.setAttribute('transform',`rotate(${m.driverAngle})`);this.driver.setAttribute('aria-valuenow',s.angle.toFixed(1));document.getElementById('gears-driven').setAttribute('transform',`rotate(${m.drivenAngle+18})`);document.getElementById('gears-big-arrow').setAttribute('d',s.direction>0?'M170 184A160 160 0 0 1 215 117':'M215 117A160 160 0 0 0 170 184');document.getElementById('gears-small-arrow').setAttribute('d',s.direction>0?'M578 280A95 95 0 0 0 577 221':'M577 221A95 95 0 0 1 578 280');document.getElementById('gears-big-count').textContent=S.number(Math.abs(m.driverTurns),2);document.getElementById('gears-small-count').textContent=S.number(Math.abs(m.drivenTurns),2);document.getElementById('gears-big-direction').textContent=LabContent.t(s.direction>0?'clockwise':'counterclockwise');document.getElementById('gears-small-direction').textContent=LabContent.t(s.direction>0?'counterclockwise':'clockwise');document.getElementById('gears-status').textContent=LabContent.t(s.angle===0?'gearReady':'gearMoving');}
}
LabExperiments.gears=new Gears();
})();
