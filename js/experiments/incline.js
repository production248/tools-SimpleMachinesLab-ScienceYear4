(function(){
'use strict';
const P=LabPhysics,S=LabScene,id='incline',scale=125,top={x:650,y:235};
class Incline{
 constructor(){this.state={length:3,distance:0,pushing:false};}
 geometry(){const m=P.incline(this.state.length);return{...m,startX:top.x-m.run*scale,startY:top.y+scale,angleDeg:m.angle*180/Math.PI};}
 mount(container){container.insertAdjacentHTML('beforeend',S.panel(id,`
 <ellipse cx="433" cy="382" rx="300" ry="14" fill="#6b4b22" opacity=".13"/>
 <g id="incline-platform"><path d="M650 235L674 220H770L746 235Z" fill="#e8c58b" stroke="#9d743f" stroke-width="2"/><path d="M746 235L770 220V360L746 375Z" fill="#a57742" stroke="#936732" stroke-width="2"/><path d="M650 235H746V375H650Z" fill="url(#incline-wood)" stroke="#936732" stroke-width="2.5"/><path d="M659 247H735M659 259H735M667 268V362M728 268V362" stroke="#f2cf95" opacity=".45" stroke-width="3"/>${S.bolt(663,250,4)}${S.bolt(731,360,4)}</g>
 <g id="incline-ramp"><path id="incline-ramp-top" fill="#edc38a" stroke="#946630" stroke-width="2"/><path id="incline-ramp-front" fill="url(#incline-wood)" stroke="#946630" stroke-width="2"/><path id="incline-ramp-highlight" fill="none" stroke="#ffe3ad" stroke-width="3"/><path id="incline-ramp-support" fill="none" stroke="#ae8753" stroke-width="7"/></g>
 <g id="incline-box" class="interactive" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="3" aria-valuenow="0" data-i18n-aria="distanceMoved"><g id="incline-rest-visual">${S.crate(id,-43,-82,86,82)}</g></g>
 <path id="incline-arrow" class="force-arrow" marker-end="url(#incline-arrowhead)"/>
 <text x="644" y="115" text-anchor="middle" class="scene-label" data-i18n="platform"/>
 <path d="M782 235V360M775 235H789M775 360H789" class="scene-dimension"/><text x="755" y="308" text-anchor="middle" class="small-label">1 m</text>
 <text id="incline-length-label" text-anchor="middle" class="scene-label small-label"/>
 `,`<div class="full-width"><label for="incline-length"><span data-i18n="rampLength"></span><output id="incline-length-value" class="value">3.0 m</output></label><input id="incline-length" type="range" min="1.8" max="4.5" step="0.1" value="3"><div class="range-ends"><span data-i18n="shortSteep"></span><span data-i18n="longGentle"></span></div></div>${S.metric('pushForce','incline-required')}<div class="metric"><span class="metric-label" data-i18n="rampAngle"></span><span class="metric-number"><span id="incline-angle"></span><small>°</small></span></div><div class="full-width"><span class="metric-label" data-i18n="distanceMoved"></span><span id="incline-distance">0.0 / 3.0 m</span><div class="meter"><div class="meter-fill" id="incline-progress"></div></div></div><button id="incline-push" type="button" class="primary-button full-width" data-i18n="holdPush"></button><p id="incline-status" class="status-text full-width"></p><p class="control-tip full-width" data-i18n="inclineTip"></p>`));
 this.svg=document.getElementById('incline-scene');this.box=document.getElementById('incline-box');let dragStart=0,pointerStart;
 document.getElementById('incline-length').addEventListener('input',e=>{this.state.length=+e.target.value;this.state.distance=0;this.state.pushing=false;this.release();LabFeedback.reset(id);this.render();});
 S.drag(this.box,{start:e=>{dragStart=this.state.distance;pointerStart=S.point(this.svg,e);},move:e=>{const p=S.point(this.svg,e),m=this.geometry();const projected=(p.x-pointerStart.x)*Math.cos(m.angle)-(p.y-pointerStart.y)*Math.sin(m.angle);this.moveTo(dragStart+projected/scale);}});
 this.box.addEventListener('keydown',e=>{if(['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key)){e.preventDefault();this.moveTo(this.state.distance+(['ArrowRight','ArrowUp'].includes(e.key)?.15:-.15));}});
 this.release=S.hold(document.getElementById('incline-push'),v=>this.state.pushing=v);S.activate(document.getElementById('incline-reset'),()=>this.reset());this.render();}
 // Compare this trial with 3.0 m; tolerance is far below the 0.1 m slider step.
 successKey(){const difference=this.state.length-3;return Math.abs(difference)<=1e-6?'inclineDefaultSuccess':difference<0?'inclineShortSuccess':'inclineLongSuccess';}
 moveTo(distance){this.state.distance=P.clamp(distance,0,this.state.length);const atTop=this.state.distance>=this.state.length-.00001;this.render();if(atTop)LabFeedback.success(id,this.successKey());}
 tick(dt){if(this.state.pushing)this.moveTo(this.state.distance+dt*.75);}
 stop(){this.release();this.state.pushing=false;}
 reset(){this.stop();Object.assign(this.state,{length:3,distance:0});document.getElementById('incline-length').value=3;LabFeedback.reset(id);this.render();}
 render(){const s=this.state,m=this.geometry(),p=P.inclinePoint(s.length,s.distance),atTop=s.distance>=s.length-.00001,x=m.startX+p.x*scale,y=m.startY-p.y*scale;
 document.getElementById('incline-ramp-top').setAttribute('d',`M${m.startX} ${m.startY}L650 235L674 220L${m.startX+24} ${m.startY-15}Z`);
 document.getElementById('incline-ramp-front').setAttribute('d',`M${m.startX} ${m.startY}L650 235V249L${m.startX} ${m.startY+14}Z`);
 document.getElementById('incline-ramp-highlight').setAttribute('d',`M${m.startX+8} ${m.startY-2}L649 237`);
 document.getElementById('incline-ramp-support').setAttribute('d',`M${(m.startX+650)/2} ${(m.startY+235)/2+11}V375`);
 const pose=P.inclinePose(s.length,s.distance);this.box.setAttribute('transform',`translate(${pose.x} ${pose.y}) rotate(${pose.degrees})`);S.set(this.box,{'aria-valuemax':s.length,'aria-valuenow':s.distance.toFixed(2)});
 document.getElementById('incline-arrow').setAttribute('d',`M${m.startX+20} ${m.startY+51}l${Math.cos(m.angle)*65} ${-Math.sin(m.angle)*65}`);
 const label=document.getElementById('incline-length-label');S.set(label,{x:(m.startX+650)/2-20,y:(m.startY+235)/2+54});label.textContent=S.number(s.length)+' m';document.getElementById('incline-length-value').textContent=S.number(s.length)+' m';document.getElementById('incline-required').textContent=S.number(m.required);document.getElementById('incline-angle').textContent=S.number(m.angleDeg);document.getElementById('incline-distance').textContent=S.number(s.distance)+' / '+S.number(s.length)+' m';document.getElementById('incline-progress').style.width=(s.distance/s.length*100)+'%';document.getElementById('incline-status').textContent=LabContent.t(atTop?this.successKey():s.distance>0?'inclineMoving':'inclineReady');}
}
LabExperiments.incline=new Incline();
})();
