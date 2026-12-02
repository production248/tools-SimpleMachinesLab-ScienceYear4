(function(){
'use strict';
const P=LabPhysics,S=LabScene,id='pulley',scale=115;
class Pulley{
 constructor(){this.state={segments:1,pull:0,pulling:false};this.distanceHighlighted=false;}
 mount(container){container.insertAdjacentHTML('beforeend',S.panel(id,`
 <ellipse cx="429" cy="378" rx="178" ry="15" fill="#73542a" opacity=".14"/>
 <path d="M222 375V52H661V375" fill="none" stroke="#9c6a37" stroke-width="20"/><path d="M216 375V45H654" fill="none" stroke="#e5b87b" stroke-width="6"/><rect x="207" y="38" width="468" height="25" rx="5" fill="url(#pulley-wood)" stroke="#855728" stroke-width="2.5"/>${S.bolt(228,50,5)}${S.bolt(651,50,5)}
 <path d="M510 63V90" stroke="#6e7761" stroke-width="10"/><g transform="translate(510 90)"><g id="pulley-fixed-wheel">${S.wheel(id,36)}</g></g>
 <g id="pulley-anchor"><path d="M402 63V76" stroke="#65785f" stroke-width="7"/><circle cx="402" cy="76" r="6" fill="#65785f"/></g>
 <path id="pulley-rope-shadow" fill="none" stroke="#886238" stroke-width="8" stroke-linejoin="round"/>
 <path id="pulley-rope" fill="none" stroke="#eac78c" stroke-width="5" stroke-linejoin="round"/>
 <path id="pulley-rope-marks" fill="none" stroke="#9c743f" stroke-width="5" stroke-dasharray="2 15" stroke-linejoin="round"/>
 <g id="pulley-moving"><g id="pulley-moving-wheel">${S.wheel(id,36)}</g><path d="M0 0V40" stroke="#73856a" stroke-width="8"/><circle r="7" fill="#d9d7b3" stroke="#69725a" stroke-width="2"/></g>
 <g id="pulley-load"><path d="M0 -110V-97Q-18 -97 -13 -85Q-8 -75 0 -82" fill="none" stroke="#78846b" stroke-width="6" stroke-linecap="round"/>${S.crate(id,-43,-82,86,82)}</g>
 <path id="pulley-target-line" d="M278 250H480" class="target-line"/><path d="M278 245V255M278 250h8" stroke="#658a65" stroke-width="3"/><text x="277" y="229" class="small-label scene-label" data-i18n="targetHeight"/>
 <g id="pulley-handle" class="interactive" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0" data-i18n-aria="ropePulled"><rect x="-52" y="-28" width="104" height="86" rx="16" fill="transparent"/><path d="M0 0V12" stroke="#8b632f" stroke-width="7"/><rect x="-23" y="12" width="46" height="19" rx="9" fill="url(#pulley-orange)" stroke="#985a2a" stroke-width="2.5"/><path d="M-14 17H14" stroke="#ffdf8f" stroke-width="2"/></g>
 <text x="631" y="183" text-anchor="middle" class="small-label scene-label" data-i18n="ropeEnd"/><path d="M631 201V250" class="force-arrow" marker-end="url(#pulley-arrowhead)"/>
 `,`<div class="full-width"><label data-i18n="pulleyType"></label><div class="segmented"><button id="pulley-fixed" type="button" aria-pressed="true" data-i18n="fixedPulley"></button><button id="pulley-block" type="button" aria-pressed="false" data-i18n="blockPulley"></button></div></div>${S.metric('pullForce','pulley-required')}<div class="reading-pair full-width">${S.metric('ropePulled','pulley-pull','m')}${S.metric('liftHeight','pulley-height','m')}</div><button id="pulley-pull-button" class="primary-button full-width" type="button" data-i18n="holdPull"></button><p id="pulley-status" class="status-text full-width"></p><p class="control-tip full-width" data-i18n="pulleyTip"></p>`));
 this.svg=document.getElementById('pulley-scene');this.handle=document.getElementById('pulley-handle');let lastY=0;
 this.readings=['pulley-required','pulley-pull','pulley-height'].map(key=>document.getElementById(key));
 this.readings.forEach(el=>el.addEventListener('animationend',event=>{if(event.target===el&&event.animationName==='pulley-reading-pulse')el.classList.remove('pulley-reading-highlight');}));
 S.drag(this.handle,{start:e=>lastY=S.point(this.svg,e).y,move:e=>{const y=S.point(this.svg,e).y,delta=y-lastY;lastY=y;this.moveTo(this.state.pull+delta/scale);}});
 this.handle.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();this.moveTo(this.state.pull+(e.key==='ArrowDown'?.1:-.1));}});
 this.release=S.hold(document.getElementById('pulley-pull-button'),v=>this.state.pulling=v);S.activate(document.getElementById('pulley-fixed'),()=>this.configure(1));S.activate(document.getElementById('pulley-block'),()=>this.configure(2));S.activate(document.getElementById('pulley-reset'),()=>this.reset());this.render();}
 highlightReadings(keys){keys.forEach(key=>{const el=document.getElementById(key);el.classList.remove('pulley-reading-highlight');void el.offsetWidth;el.classList.add('pulley-reading-highlight');});}
 configure(segments){if(segments===this.state.segments)return;this.stop();this.distanceHighlighted=false;Object.assign(this.state,{segments,pull:0});LabFeedback.reset(id);this.render();this.highlightReadings(['pulley-required']);}
 moveTo(pull){this.state.pull=P.clamp(pull,0,this.state.segments);this.render();if(this.state.pull>=this.state.segments-.00001){if(!this.distanceHighlighted){this.distanceHighlighted=true;this.highlightReadings(['pulley-pull','pulley-height']);}LabFeedback.success(id,this.state.segments===1?'pulleyFixedSuccess':'pulleyBlockSuccess');}}
 tick(dt){if(this.state.pulling)this.moveTo(this.state.pull+dt*.7);}
 stop(){this.release();this.state.pulling=false;this.readings.forEach(el=>el.classList.remove('pulley-reading-highlight'));}
 reset({defaults=false}={}){this.stop();this.distanceHighlighted=false;if(defaults)this.state.segments=1;this.state.pull=0;LabFeedback.reset(id);this.render();}
 render(){const s=this.state,m=P.pulley(s.pull,s.segments),h=m.height*scale,freeY=170+s.pull*scale,cy=215-h;
 const path=s.segments===1?`M474 ${255-h}V90A36 36 0 0 1 546 90V${freeY}`:`M402 76V${cy}A36 36 0 0 0 474 ${cy}V90A36 36 0 0 1 546 90V${freeY}`;
 ['pulley-rope','pulley-rope-shadow','pulley-rope-marks'].forEach(el=>document.getElementById(el).setAttribute('d',path));document.getElementById('pulley-rope-marks').setAttribute('stroke-dashoffset',-s.pull*scale);
 document.getElementById('pulley-fixed-wheel').setAttribute('transform',`rotate(${s.pull*scale/36*180/Math.PI})`);document.getElementById('pulley-moving-wheel').setAttribute('transform',`rotate(${-h/36*180/Math.PI})`);document.getElementById('pulley-moving').setAttribute('transform',`translate(438 ${cy})`);document.getElementById('pulley-moving').style.display=s.segments===2?'':'none';document.getElementById('pulley-anchor').style.display=s.segments===2?'':'none';document.getElementById('pulley-load').setAttribute('transform',`translate(${s.segments===1?474:438} ${365-h})`);S.set(this.handle,{transform:`translate(546 ${freeY})`,'aria-valuemax':s.segments,'aria-valuenow':s.pull.toFixed(2)});
 document.getElementById('pulley-required').textContent=S.number(m.required,0);document.getElementById('pulley-pull').textContent=S.number(s.pull,2);document.getElementById('pulley-height').textContent=S.number(m.height,2);
 const target=P.pulley(s.segments,s.segments),comparison={force:S.number(target.required,0),rope:S.number(target.pull,0),height:S.number(target.height,0)};
 document.getElementById('pulley-status').textContent=LabContent.t(s.segments===1?'pulleyFixedReady':'pulleyBlockReady').replace(/\{(force|rope|height)\}/g,(_,key)=>comparison[key]);
 document.getElementById('pulley-fixed').setAttribute('aria-pressed',s.segments===1);document.getElementById('pulley-block').setAttribute('aria-pressed',s.segments===2);}
}
LabExperiments.pulley=new Pulley();
})();
