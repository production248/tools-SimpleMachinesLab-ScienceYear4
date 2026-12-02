(function(){
'use strict';
const P=LabPhysics,S=LabScene,id='lever';
class Lever{
 constructor(){this.state={pivot:350,effort:70,angle:0,pressing:false};this.attempted=false;this.strainTimer=null;this.resultHeld=false;}
 mount(container){container.insertAdjacentHTML('beforeend',S.panel(id,`
 <ellipse cx="403" cy="383" rx="305" ry="15" fill="#73502a" opacity=".12"/>
 <path d="M82 376V397H722V376" fill="#c7ab77" stroke="#ad8b54" stroke-width="2"/>
 <g transform="translate(0 -40)"><g id="lever-board"><path d="M98 303L692 303L707 295L114 295Z" fill="#f7ce96" stroke="#936132" stroke-width="2"/><rect x="98" y="303" width="594" height="17" rx="4" fill="url(#lever-wood)" stroke="#805025" stroke-width="2.5"/><path d="M110 308H680M175 314H310M420 313H589" stroke="#efc38a" opacity=".6" stroke-width="2"/>
 <g id="lever-load">${S.crate(id,607,213,86,82)}</g><g id="lever-effort-target" class="action-target" role="button" tabindex="0" data-i18n-aria="holdPress"><rect x="92" y="272" width="67" height="55" rx="20" fill="transparent"/><ellipse cx="125" cy="299" rx="23" ry="8" fill="#f7bf42" stroke="#9e6b20" stroke-width="2"/></g></g></g>
 <path id="lever-force-arrow" class="force-arrow" marker-end="url(#lever-arrowhead)"/>
 <g id="lever-pivot" class="interactive" role="slider" tabindex="0" aria-valuemin="250" aria-valuemax="560" aria-valuenow="350" data-i18n-aria="pivotPosition"><rect x="-50" y="306" width="100" height="126" fill="transparent"/><ellipse cy="420" rx="49" ry="8" fill="#6b4826" opacity=".2"/><path d="M0 320L-45 416H45Z" fill="url(#lever-orange)" stroke="#9f572b" stroke-width="2.5"/><path d="M0 320L13 330L58 415L45 416Z" fill="#a85729" stroke="#9f572b" stroke-width="2"/><path d="M-29 407L0 331L29 407" stroke="#ffdc8a" stroke-width="3" fill="none" opacity=".8"/>${S.bolt(0,375,7)}<path d="M-15 390H15m-11-4l-5 4 5 4m7-8l5 4-5 4" stroke="#8e5c28" stroke-width="2" fill="none"/></g>
 <text id="lever-effort-label" x="125" y="141" text-anchor="middle" class="scene-label" data-i18n="effortPoint"/><text x="650" y="133" text-anchor="middle" class="scene-label" data-i18n="loadPoint"/><text id="lever-pivot-label" x="350" y="430" text-anchor="middle" class="scene-label" data-i18n="fulcrum"/>
 `,`
 <div class="full-width"><label for="lever-pivot-input"><span data-i18n="pivotPosition"></span></label><input id="lever-pivot-input" type="range" min="250" max="560" step="1" value="350"><div class="range-ends"><span data-i18n="nearEffort"></span><span data-i18n="nearLoad"></span></div></div>
 <div class="full-width"><label for="lever-force"><span data-i18n="appliedForce"></span><output class="value" id="lever-force-value">70 N</output></label><input id="lever-force" type="range" min="0" max="200" step="1" value="70"><div class="range-ends"><span>0 N</span><span>200 N</span></div></div>
 <div class="metric force-comparison full-width" id="lever-force-comparison" role="group" data-i18n-aria="forceComparison" data-state="insufficient">
  <div class="force-reading"><span data-i18n="currentForce"></span><strong><span id="lever-applied">70</span> <small>N</small></strong></div>
  <div class="force-track" id="lever-applied-meter" role="meter" aria-valuemin="0" aria-valuemax="320" aria-valuenow="70" data-i18n-aria="currentForce"><div class="force-fill force-fill-applied" id="lever-applied-bar"></div></div>
  <div class="force-reading"><span data-i18n="neededForce"></span><strong><span id="lever-required">133.3</span> <small>N</small></strong></div>
  <div class="force-track" id="lever-required-meter" role="meter" aria-valuemin="0" aria-valuemax="320" aria-valuenow="133.3333" data-i18n-aria="neededForce"><div class="force-fill force-fill-required" id="lever-required-bar"></div></div>
  <span class="force-comparison-state" id="lever-comparison-state"></span>
 </div><button id="lever-press" type="button" class="primary-button" data-i18n="holdPress"></button><p id="lever-status" class="status-text full-width" role="status"></p><p class="control-tip full-width" data-i18n="leverTip"></p>`));
 this.panel=document.getElementById('panel-lever');this.svg=document.getElementById('lever-scene');this.pivot=document.getElementById('lever-pivot');
 this.panel.querySelector('#lever-pivot-input').addEventListener('input',e=>this.setPivot(+e.target.value));
 this.panel.querySelector('#lever-force').addEventListener('input',e=>{this.resultHeld=false;this.state.effort=+e.target.value;this.render();});
 S.drag(this.pivot,{move:e=>this.setPivot(S.point(this.svg,e).x)});
 this.pivot.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();this.setPivot(e.key==='Home'?250:e.key==='End'?560:this.state.pivot+(e.key==='ArrowRight'?10:-10));}});
 this.releases=[S.hold(document.getElementById('lever-press'),v=>this.press(v)),S.hold(document.getElementById('lever-effort-target'),v=>this.press(v))];
 S.activate(document.getElementById('lever-reset'),()=>this.reset());this.render();}
 setPivot(v){this.resultHeld=false;this.state.pivot=P.clamp(v,250,560);document.getElementById('lever-pivot-input').value=this.state.pivot;this.state.angle=0;this.render();}
 press(value){
  this.state.pressing=value;
  if(value){this.attempted=true;if(!P.lever(this.state.pivot,this.state.effort,this.state.angle).lifts){this.strain();LabFeedback.warning(id);}}
  this.render();
 }
 strain(){
  this.clearStrain();void this.svg.getBoundingClientRect();this.svg.classList.add('is-straining');
  this.strainTimer=setTimeout(()=>{this.svg.classList.remove('is-straining');this.strainTimer=null;},700);
 }
 clearStrain(){clearTimeout(this.strainTimer);this.strainTimer=null;this.svg.classList.remove('is-straining');}
 stop(){this.releases.forEach(fn=>fn());this.state.pressing=false;this.clearStrain();}
 reset(){this.stop();this.resultHeld=false;this.attempted=false;Object.assign(this.state,{pivot:350,effort:70,angle:0});document.getElementById('lever-pivot-input').value=350;document.getElementById('lever-force').value=70;LabFeedback.reset(id);this.render();}
 tick(dt){const s=this.state,m=P.lever(s.pivot,s.effort,s.angle),limit=Math.min(13,Math.asin(90/(s.pivot-98))*180/Math.PI);let a=s.angle;if(s.pressing&&m.lifts)a=Math.min(limit,a+dt*24);else if((!s.pressing&&!this.resultHeld)||s.effort<m.required)a=Math.max(0,a-dt*25);if(a!==s.angle){s.angle=a;this.render();}if(s.pressing&&s.angle>=9&&m.lifts)this.resultHeld=true;if(this.resultHeld&&m.lifts&&(!s.pressing||s.angle>=limit-1e-7))LabFeedback.success(id,'leverSuccess');}
 render(){const s=this.state,m=P.lever(s.pivot,s.effort,s.angle);S.set(document.getElementById('lever-board'),{transform:`rotate(${-s.angle} ${s.pivot} 320)`});const point=P.rotatePoint(125,299,s.pivot,320,-s.angle);document.getElementById('lever-force-arrow').setAttribute('d',`M${point.x} ${point.y-115}V${point.y-63}`);S.set(this.pivot,{transform:`translate(${s.pivot} -40)`,'aria-valuenow':Math.round(s.pivot)});document.getElementById('lever-pivot-label').setAttribute('x',s.pivot);document.getElementById('lever-required').textContent=S.number(m.required);document.getElementById('lever-force-value').textContent=s.effort+' N';const balanced=Math.abs(s.effort-m.required)<1e-7;
 const forceState=m.lifts?'enough':balanced?'balanced':'insufficient';
 const comparison=document.getElementById('lever-force-comparison');comparison.dataset.state=forceState;
 // Both bars share a fixed scale derived from the actual controls and model.
 const scale=Math.max(+document.getElementById('lever-force').max,P.lever(+document.getElementById('lever-pivot-input').min,0).required);
 document.getElementById('lever-applied').textContent=S.number(s.effort,0);
 for(const [name,value] of [['applied',s.effort],['required',m.required]]){
  document.getElementById('lever-'+name+'-bar').style.width=(value/scale*100)+'%';
  S.set(document.getElementById('lever-'+name+'-meter'),{'aria-valuemax':scale,'aria-valuenow':value});
 }
 document.getElementById('lever-comparison-state').textContent=LabContent.t(m.lifts?'forceEnough':balanced?'forceBalanced':'forceInsufficient');
 if(m.lifts&&this.strainTimer!==null)this.clearStrain();
 if(m.lifts)LabFeedback.clearWarning(id);
 const key=s.pressing?(m.lifts?'leverLifting':balanced?'leverBalanced':'leverInsufficient'):m.lifts?'leverEnough':this.attempted?(balanced?'leverBalanced':'leverInsufficient'):'leverReady';
 const status=document.getElementById('lever-status');status.textContent=LabContent.t(key);status.classList.toggle('effort-hint',this.attempted&&!m.lifts);}
}
LabExperiments.lever=new Lever();
})();
