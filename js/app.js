(function(){
'use strict';
const C=LabContent,S=LabScene,experiments=LabExperiments;let active='lever',previous=performance.now();
const workspace=document.getElementById('workspace');['lever','gears','incline','pulley'].forEach(id=>experiments[id].mount(workspace));
function guide(){document.getElementById('guide-content').innerHTML=`<p class="guide-section">${C.t('guideIntro')}</p>${['lever','pulley','gears','incline'].map(id=>`<section class="guide-section"><h3>${C.t(id+'Tab')}</h3><p>${C.t('guide'+id[0].toUpperCase()+id.slice(1))}</p></section>`).join('')}<p class="guide-assumptions">${C.t('assumptions')}</p><p class="guide-section">${C.t('otherMachines')}</p><p class="control-tip">${C.t('sources')}</p><p><a href="https://fliphtml5.com/gtinf/yrak/" target="_blank" rel="noopener">Sains Tahun 4 SJKC (KPM, 2019)</a> · <a href="https://github.com/production248/tools-SmartGeometryLab-MathYear2" target="_blank" rel="noopener">SmartGeometryLab</a></p>`;}
function soundLabel(){document.getElementById('sound-label').textContent=C.t(LabFeedback.enabled?'soundOn':'soundOff');document.getElementById('sound-icon').textContent=LabFeedback.enabled?'♪':'♫̸';document.getElementById('sound-toggle').setAttribute('aria-pressed',LabFeedback.enabled);}
function language(lang){C.language=lang;document.documentElement.lang=lang==='zh'?'zh-CN':lang;document.title=C.t('title');C.apply();document.querySelectorAll('[data-lang]').forEach(b=>{b.classList.toggle('active',b.dataset.lang===lang);b.setAttribute('aria-pressed',b.dataset.lang===lang);});Object.values(experiments).forEach(e=>e.render());soundLabel();guide();LabFeedback.refresh();}
function select(id){if(id===active)return;
 const leaving=active;
 S.cancelInteractions(document.getElementById('panel-'+leaving));
 experiments[leaving].stop();
 LabFeedback.reset(leaving);
 experiments[id].reset({defaults:true});
 active=id;previous=performance.now();document.querySelectorAll('[data-tab]').forEach(b=>{const selected=b.dataset.tab===id;b.classList.toggle('active',selected);b.setAttribute('aria-selected',selected);b.tabIndex=selected?0:-1;});Object.keys(experiments).forEach(key=>document.getElementById('panel-'+key).hidden=key!==id);experiments[id].render();LabFeedback.select(id);}
document.querySelectorAll('[data-tab]').forEach(b=>{S.activate(b,()=>select(b.dataset.tab));b.addEventListener('keydown',e=>{const tabs=[...document.querySelectorAll('[data-tab]')],i=tabs.indexOf(b);let index;if(e.key==='ArrowRight')index=(i+1)%tabs.length;if(e.key==='ArrowLeft')index=(i+tabs.length-1)%tabs.length;if(e.key==='Home')index=0;if(e.key==='End')index=tabs.length-1;if(index!==undefined){e.preventDefault();select(tabs[index].dataset.tab);tabs[index].focus();}});});
document.querySelectorAll('[data-lang]').forEach(b=>S.activate(b,()=>language(b.dataset.lang)));
S.activate(document.getElementById('sound-toggle'),()=>{LabFeedback.setSound(!LabFeedback.enabled);soundLabel();});
const dialog=document.getElementById('teacher-dialog');S.activate(document.getElementById('teacher-button'),()=>{experiments[active].stop();dialog.showModal();});dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)Object.values(experiments).forEach(e=>e.stop());previous=performance.now();});
function tick(now){const dt=Math.min(.05,(now-previous)/1000);previous=now;if(!document.hidden&&!dialog.open)experiments[active].tick(dt);LabFeedback.refresh();requestAnimationFrame(tick);}
const mobile=matchMedia('(max-width:480px)');
function sceneSizing(){
 const boxes={lever:'70 65 650 390',pulley:'180 25 520 430',gears:'140 40 500 400',incline:'70 80 725 345'};
 Object.keys(experiments).forEach(id=>{const svg=document.getElementById(id+'-scene');svg.setAttribute('viewBox',mobile.matches?boxes[id]:'0 0 800 480');const b=(mobile.matches?boxes[id]:'0 0 800 480').split(' ');svg.style.aspectRatio=b[2]+'/'+b[3];});
 document.getElementById('lever-effort-label').setAttribute('x',mobile.matches?165:125);
 document.querySelector('#lever-scene [data-i18n="loadPoint"]').setAttribute('x',mobile.matches?620:650);
 document.querySelector('#pulley-scene [data-i18n="ropeEnd"]').setAttribute('x',mobile.matches?590:631);
 document.querySelector('#gears-scene [data-i18n="smallGear"]').setAttribute('x',mobile.matches?535:558);
}
mobile.addEventListener('change',sceneSizing);sceneSizing();LabFeedback.select(active);language('zh');requestAnimationFrame(tick);
// Read-only snapshots for diagnostics and browser verification. No persisted student data.
window.SimpleMachinesLab=Object.freeze({snapshot(){return {active,language:C.language,sound:LabFeedback.enabled,audioState:LabFeedback.context?.state||'unprepared',soundCount:LabFeedback.playCount,completed:[...LabFeedback.completed],experiments:Object.fromEntries(Object.entries(experiments).map(([id,e])=>[id,{...e.state}]))};}});
})();
