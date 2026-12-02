const {test,expect}=require('@playwright/test');
const state=page=>page.evaluate(()=>SimpleMachinesLab.snapshot());
async function slider(page,id,value){await page.locator('#'+id).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},value);}
async function pt(page,svg,x,y){return page.locator('#'+svg).evaluate((el,p)=>{const q=new DOMPoint(p.x,p.y).matrixTransform(el.getScreenCTM());return{x:q.x,y:q.y};},{x,y});}
async function hold(page,id,condition){const b=page.locator('#'+id);await b.scrollIntoViewIfNeeded();const box=await b.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();try{await page.waitForFunction(condition,null,{timeout:12000});}finally{await page.mouse.up();}}
async function dragScene(page,svg,start,end){await page.locator('#'+svg).scrollIntoViewIfNeeded();const a=await pt(page,svg,...start),b=await pt(page,svg,...end);await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:15});await page.mouse.up();}
test.beforeEach(async({page})=>{await page.goto('/');await expect(page.locator('#lever-scene')).toBeVisible();});
test('all tabs, keyboard navigation, dialogs and unique SVG IDs',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const id of ['lever','pulley','gears','incline']){await page.locator('#tab-'+id).click();await expect(page.locator('#panel-'+id)).toBeVisible();expect((await state(page)).active).toBe(id);}
 await page.locator('#tab-incline').press('ArrowRight');await expect(page.locator('#tab-lever')).toBeFocused();
 await page.locator('#teacher-button').click();await expect(page.locator('#teacher-dialog')).toBeVisible();await expect(page.locator('.guide-section')).toHaveCount(6);await page.keyboard.press('Escape');await expect(page.locator('#teacher-dialog')).not.toBeVisible();
 const duplicate=await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);return ids.filter((x,i)=>ids.indexOf(x)!==i);});expect(duplicate).toEqual([]);expect(errors).toEqual([]);
});
test('lever rejects insufficient torque, lifts around pivot, resets, and sounds once',async({page})=>{
 await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().experiments.lever.pressing);await expect(page.locator('#lever-board')).toHaveAttribute('transform','rotate(0 350 320)');expect((await state(page)).completed).not.toContain('lever');
 await slider(page,'lever-pivot-input',500);await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().completed.includes('lever')&&SimpleMachinesLab.snapshot().experiments.lever.angle>=12);
 const snap=await state(page);expect(snap.experiments.lever.angle).toBeGreaterThanOrEqual(9);expect(snap.soundCount).toBe(1);await expect(page.locator('#discovery-card')).toBeVisible();
 const card=await page.locator('#discovery-card').boundingBox();expect(card.y+card.height).toBeLessThanOrEqual(page.viewportSize().height);
 await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().experiments.lever.angle>=12);expect((await state(page)).soundCount).toBe(1);
 await page.locator('#lever-reset').click();expect((await state(page)).experiments.lever).toEqual({pivot:350,effort:70,angle:0,pressing:false});await expect(page.locator('#discovery-card')).toBeHidden();
 await page.locator('#sound-toggle').click();await slider(page,'lever-pivot-input',500);await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().completed.includes('lever'));expect((await state(page)).soundCount).toBe(1);
 await page.locator('#lever-reset').click();await page.locator('#sound-toggle').click();await slider(page,'lever-pivot-input',500);await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().completed.includes('lever'));expect((await state(page)).soundCount).toBe(2);
 await page.screenshot({path:'test-results/lever-success.png',fullPage:true});
});
test('lever direct pointer drag and keyboard fulcrum controls work',async({page})=>{
 await dragScene(page,'lever-scene',[350,355],[510,355]);expect((await state(page)).experiments.lever.pivot).toBeCloseTo(510,0);await page.locator('#lever-pivot').press('Home');expect((await state(page)).experiments.lever.pivot).toBe(250);await page.locator('#lever-pivot').press('End');expect((await state(page)).experiments.lever.pivot).toBe(560);
});
test('gears turn 360° and -720°, count 1:2, retain phase, and reset',async({page})=>{
 await page.locator('#tab-gears').click();await page.locator('#gears-turn').click();await page.waitForFunction(()=>SimpleMachinesLab.snapshot().experiments.gears.target===null);expect((await state(page)).experiments.gears.angle).toBeCloseTo(360,6);await expect(page.locator('#gears-driver')).toHaveAttribute('transform','rotate(360)');await expect(page.locator('#gears-driven')).toHaveAttribute('transform','rotate(-702)');await expect(page.locator('#gears-big-count')).toHaveText('1.00');await expect(page.locator('#gears-small-count')).toHaveText('2.00');await expect(page.locator('#discovery-card')).toBeVisible();await page.screenshot({path:'test-results/gears-success.png',fullPage:true});await page.locator('#gears-reset').click();expect((await state(page)).experiments.gears.angle).toBe(0);
});
test('gears respond to real circular mouse drag and reverse direction',async({page})=>{
 await page.locator('#tab-gears').click();await page.locator('#gears-scene').scrollIntoViewIfNeeded();const a=await pt(page,'gears-scene',400,250);await page.mouse.move(a.x,a.y);await page.mouse.down();for(let i=1;i<=36;i++){const t=i*Math.PI/18,p=await pt(page,'gears-scene',310+90*Math.cos(t),250+90*Math.sin(t));await page.mouse.move(p.x,p.y);}await page.mouse.up();expect((await state(page)).experiments.gears.angle).toBeCloseTo(360,3);
 await page.locator('#gears-reset').click();await page.locator('#gears-driver').focus();for(let i=0;i<24;i++)await page.keyboard.press('ArrowLeft');expect((await state(page)).experiments.gears.angle).toBe(-360);await expect(page.locator('#gears-big-direction')).toHaveText('逆时针');await expect(page.locator('#gears-small-direction')).toHaveText('顺时针');
});
test('incline force follows length; pointer and held motion follow model through platform',async({page})=>{
 await page.locator('#tab-incline').click();await slider(page,'incline-length',4.5);await expect(page.locator('#incline-required')).toHaveText('22.2');await slider(page,'incline-length',1.8);await expect(page.locator('#incline-required')).toHaveText('55.6');
 await hold(page,'incline-push',()=>SimpleMachinesLab.snapshot().experiments.incline.distance>.4);const before=(await state(page)).experiments.incline.distance;await page.waitForTimeout(150);expect((await state(page)).experiments.incline.distance).toBe(before);
 const valid=await page.evaluate(()=>{const s=SimpleMachinesLab.snapshot().experiments.incline,p=LabPhysics.inclinePose(s.length,s.distance);return document.getElementById('incline-box').getAttribute('transform')===`translate(${p.x} ${p.y}) rotate(${p.degrees})`;});expect(valid).toBe(true);
 await hold(page,'incline-push',()=>SimpleMachinesLab.snapshot().completed.includes('incline'));
 const settled=await page.locator('#incline-box').evaluate(el=>{const m=el.transform.baseVal.consolidate().matrix;return{x:m.e,y:m.f,angle:Math.atan2(m.b,m.a)*180/Math.PI};});
 expect(settled.x).toBeCloseTo(693,4);expect(settled.y).toBeCloseTo(235,4);expect(settled.angle).toBeCloseTo(0,4);await page.screenshot({path:'test-results/incline-success.png',fullPage:true});
 await page.locator('#incline-reset').click();const pose=await page.evaluate(()=>LabPhysics.inclinePose(3,0));await dragScene(page,'incline-scene',[pose.x,pose.y-40],[pose.x+Math.sqrt(8)*125+10,pose.y-175]);expect((await state(page)).completed).toContain('incline');
});
test('pulley actual rope drag is proportional in both configurations',async({page})=>{
 await page.locator('#tab-pulley').click();await dragScene(page,'pulley-scene',[546,192],[546,307]);expect((await state(page)).experiments.pulley.pull).toBeCloseTo(1,3);await expect(page.locator('#pulley-height')).toHaveText('1.00');await expect(page.locator('#pulley-required')).toHaveText('100');await page.screenshot({path:'test-results/pulley-fixed-success.png',fullPage:true});
 await page.locator('#pulley-block').click();await expect(page.locator('#pulley-required')).toHaveText('50');expect((await state(page)).experiments.pulley.pull).toBe(0);await dragScene(page,'pulley-scene',[546,192],[546,307]);await expect(page.locator('#pulley-height')).toHaveText('0.50');expect((await state(page)).completed).not.toContain('pulley');const h=(await state(page)).experiments.pulley.pull;await page.waitForTimeout(150);expect((await state(page)).experiments.pulley.pull).toBe(h);
 await dragScene(page,'pulley-scene',[546,307],[546,422]);await expect(page.locator('#pulley-height')).toHaveText('1.00');expect((await state(page)).completed).toContain('pulley');const rope=await page.locator('#pulley-rope').getAttribute('d');expect(rope).toContain('M402 76V100');await page.screenshot({path:'test-results/pulley-system-success.png',fullPage:true});await page.locator('#pulley-reset').click();expect((await state(page)).experiments.pulley.pull).toBe(0);expect((await state(page)).experiments.pulley.segments).toBe(2);
});
test('pulley accessible hold button lifts with the same distance model',async({page})=>{await page.locator('#tab-pulley').click();await page.locator('#pulley-block').click();await hold(page,'pulley-pull-button',()=>SimpleMachinesLab.snapshot().completed.includes('pulley'));const snap=await state(page);expect(snap.experiments.pulley.pull).toBe(2);expect(snap.soundCount).toBe(1);});
test('language changes preserve the active experiment and discovery',async({page})=>{
 await slider(page,'lever-pivot-input',500);await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().completed.includes('lever'));await expect(page.locator('#discovery-card')).toBeVisible();
 const before=(await state(page)).experiments;
 for(const lang of ['ms','en','zh']){await page.locator('[data-lang='+lang+']').click();expect((await state(page)).experiments).toEqual(before);const empty=await page.locator('[data-i18n]').evaluateAll(els=>els.filter(e=>!e.textContent.trim()).map(e=>e.dataset.i18n));expect(empty).toEqual([]);await expect(page.locator('#discovery-card')).toBeVisible();}
 await page.locator('[data-lang=en]').click();await expect(page.locator('#discovery-card')).toContainText('fulcrum');await page.locator('#teacher-button').click();await expect(page.locator('#guide-title')).toHaveText('Teacher guide');await page.keyboard.press('Escape');
 await page.locator('#tab-gears').click();await page.locator('#gears-driver').press('ArrowRight');await page.locator('[data-lang=ms]').click();expect((await state(page)).experiments.gears.angle).toBe(15);
});
for(const viewport of [{width:1440,height:900},{width:1024,height:768},{width:768,height:1024},{width:390,height:844},{width:320,height:740}])test(`responsive ${viewport.width}×${viewport.height} in all languages`,async({page})=>{
 await page.setViewportSize(viewport);const errors=[];page.on('pageerror',e=>errors.push(e.message));for(const lang of ['zh','ms','en']){await page.locator('[data-lang='+lang+']').click();for(const id of ['lever','pulley','gears','incline']){await page.locator('#tab-'+id).click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await expect(page.locator('#'+id+'-scene')).toBeVisible();}}await page.locator('[data-lang=zh]').click();for(const id of ['lever','pulley','gears','incline']){await page.locator('#tab-'+id).click();await page.screenshot({path:`test-results/${viewport.width}-${id}.png`,fullPage:true});}expect(errors).toEqual([]);
});
test('real touch inputs operate all four mechanisms on mobile',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const page=await context.newPage();await page.goto('http://127.0.0.1:8765/');const cdp=await context.newCDPSession(page);
 async function touch(svg,points){await page.locator('#'+svg).scrollIntoViewIfNeeded();const p=await pt(page,svg,...points[0]);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y,id:1}]});for(const point of points.slice(1)){const q=await pt(page,svg,...point);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:q.x,y:q.y,id:1}]});}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 await touch('lever-scene',[[350,355],[390,355],[430,355],[470,355],[510,355]]);expect((await state(page)).experiments.lever.pivot).toBeCloseTo(510,0);
 await page.locator('#tab-gears').tap();await touch('gears-scene',Array.from({length:37},(_,i)=>[310+90*Math.cos(i*Math.PI/18),250+90*Math.sin(i*Math.PI/18)]));expect((await state(page)).experiments.gears.angle).toBeCloseTo(360,0);
 await page.locator('#tab-incline').tap();const pose=await page.evaluate(()=>LabPhysics.inclinePose(3,0));await touch('incline-scene',[[pose.x,pose.y-40],[pose.x+60,pose.y-62],[pose.x+120,pose.y-84]]);expect((await state(page)).experiments.incline.distance).toBeGreaterThan(.9);
 await page.locator('#tab-pulley').tap();await touch('pulley-scene',[[546,192],[546,220],[546,250],[546,280],[546,307]]);expect((await state(page)).experiments.pulley.pull).toBeCloseTo(1,2);await expect(page.locator('#discovery-card')).toBeVisible();const card=await page.locator('#discovery-card').boundingBox();expect(card.y).toBeGreaterThan(0);expect(card.y+card.height).toBeLessThanOrEqual(844);await page.screenshot({path:'test-results/mobile-touch-success.png',fullPage:true});await context.close();
});
test('reduced motion retains correct mechanical result and visible discovery',async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#tab-gears').click();await page.locator('#gears-turn').click();await page.waitForFunction(()=>SimpleMachinesLab.snapshot().completed.includes('gears'));await expect(page.locator('#discovery-card')).toBeVisible();await expect(page.locator('#gears-small-count')).toHaveText('2.00');const visual=await page.locator('#gears-driver > path:nth-of-type(2)').evaluate(el=>({stroke:getComputedStyle(el).stroke,animation:getComputedStyle(el).animationName}));expect(visual.stroke).toBe('rgb(214, 157, 34)');expect(visual.animation).toBe('none');});
test('all local resources work under GitHub Pages style project prefix',async({page})=>{const failures=[];page.on('response',r=>{if(r.status()>=400)failures.push(r.url());});await page.goto('http://127.0.0.1:8766/tools-SimpleMachinesLab-ScienceYear4/');await expect(page.locator('#lever-scene')).toBeVisible();for(const id of ['pulley','gears','incline'])await page.locator('#tab-'+id).click();expect(failures).toEqual([]);});
test('rendered involute gear profiles remain separated over one tooth cycle',async({page})=>{
 await page.locator('#tab-gears').click();
 const overlaps=await page.evaluate(()=>{
  const points=id=>[...document.querySelector('#'+id+' path:nth-of-type(2)').getAttribute('d').matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(m=>[+m[1],+m[2]]);
  const big=points('gears-driver'),small=points('gears-driven');
  const rotate=(pts,deg,x)=>{const r=deg*Math.PI/180;return pts.map(([a,b])=>[a*Math.cos(r)-b*Math.sin(r)+x,a*Math.sin(r)+b*Math.cos(r)]);};
  function inside([x,y],pts){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const p=pts[i],q=pts[j];if(((p[1]>y)!==(q[1]>y))&&x<(q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0])c=!c;}return c;}
  let found=0;for(let deg=0;deg<18;deg+=.25){const a=rotate(big,deg,0),b=rotate(small,-2*deg+18,180);for(const p of b)if(p[0]<133&&inside(p,a))found++;for(const p of a)if(p[0]>107&&inside(p,b))found++;}return found;
 });expect(overlaps).toBe(0);
});
test('direct file entry and offline HTTP need no external resources',async({page,context})=>{
 const {pathToFileURL}=require('node:url');const path=require('node:path');await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await expect(page.locator('#lever-scene')).toBeVisible();await page.locator('#tab-gears').click();await page.locator('#gears-driver').press('ArrowRight');expect((await state(page)).experiments.gears.angle).toBe(15);
 const requests=[];page.on('request',r=>requests.push(r.url()));await page.goto('http://127.0.0.1:8765/');expect(requests.every(u=>u.startsWith('http://127.0.0.1:8765/'))).toBe(true);await context.setOffline(true);for(const id of ['lever','pulley','gears','incline']){await page.locator('#tab-'+id).click();await expect(page.locator('#'+id+'-scene')).toBeVisible();}await context.setOffline(false);
});

async function completeForFeedback(page,id,waitForCard=true){
 await page.locator('#tab-'+id).click();
 await page.locator('#'+id+'-scene').scrollIntoViewIfNeeded();
 if(id==='lever'){
  await slider(page,'lever-pivot-input',500);await page.locator('#lever-effort-target').focus();await page.keyboard.down('Space');
  await page.waitForFunction(()=>SimpleMachinesLab.snapshot().completed.includes('lever'));await page.keyboard.up('Space');
 }else if(id==='gears'){
  await page.locator('#gears-driver').focus();for(let i=0;i<24;i++)await page.keyboard.press('ArrowRight');
 }else if(id==='incline'){
  await slider(page,'incline-length',1.8);await page.locator('#incline-box').focus();for(let i=0;i<12;i++)await page.keyboard.press('ArrowUp');
 }else{
  await page.locator('#pulley-handle').focus();for(let i=0;i<10;i++)await page.keyboard.press('ArrowDown');
 }
 if(waitForCard)await expect(page.locator('#discovery-card')).toBeVisible();
}
async function noticeGeometry(page,id){
 return page.evaluate(id=>{
  const card=document.getElementById('discovery-card'),r=card.getBoundingClientRect(),svg=document.getElementById(id+'-scene');
  const ids={lever:['lever-load','lever-board','lever-pivot','lever-force-arrow'],pulley:['pulley-load','pulley-target-line','pulley-fixed-wheel'],gears:['gears-big-arrow','gears-small-arrow'],incline:['incline-box']}[id];
  const nodes=[...ids.map(key=>document.getElementById(key)),...document.querySelectorAll('button,input,.topbar,.mode-tabs')];
  const intersects=a=>r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top;
  const hits=nodes.filter(el=>!el.closest('.discovery')&&el.getClientRects().length&&intersects(el.getBoundingClientRect())).map(el=>el.id||el.className);
  const contact=id==='gears'?[410,205,35,90]:id==='incline'?[630,215,60,50]:null;
  if(contact){const [x,y,w,h]=contact,m=svg.getScreenCTM(),a=new DOMPoint(x,y).matrixTransform(m),b=new DOMPoint(x+w,y+h).matrixTransform(m);if(intersects({left:a.x,right:b.x,top:a.y,bottom:b.y}))hits.push('mechanical-contact');}
  const close=card.querySelector('button').getBoundingClientRect();
  return{hits,inside:r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5,safe:card.dataset.safe,overflow:card.scrollWidth>card.clientWidth+1,closeSize:[close.width,close.height],closeInside:close.left>=r.left&&close.right<=r.right&&close.top>=r.top&&close.bottom<=r.bottom};
 },id);
}
for(const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844},{width:320,height:740}])test('polished feedback '+viewport.width+': completed motion precedes the timely floating card',async({page})=>{
 test.setTimeout(50000);await page.setViewportSize(viewport);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const expected={lever:['load-discovery','beam-discovery','pivot-discovery'],pulley:['load-discovery','target-discovery'],gears:['gear-discovery','direction-discovery'],incline:['platform-discovery','crate-settle']};
 for(const id of ['lever','pulley','gears','incline']){
  await page.locator('[data-lang=zh]').click();await completeForFeedback(page,id,false);
  const compact=await page.locator('#panel-'+id+' .experiment-area').evaluate(el=>({children:[...el.children].map(c=>c.className),gap:el.querySelector('.stage').getBoundingClientRect().top-el.querySelector('.instruction').getBoundingClientRect().bottom}));expect(compact.children).toEqual(['instruction','stage','stage-note']);expect(compact.gap).toBe(12);
  await expect(page.locator('#discovery-card')).toBeHidden();
  const probe=await page.locator('#'+id+'-scene').evaluate(el=>({names:el.getAnimations({subtree:true}).map(a=>a.animationName),box:el.getBoundingClientRect().toJSON(),scroll:scrollY}));
  for(const name of expected[id])expect(probe.names).toContain(name);
  await page.screenshot({path:'test-results/central-'+viewport.width+'-'+id+'-result.png'});
  const background=await page.locator('#panel-'+id).evaluate(el=>({board:getComputedStyle(el).backgroundImage,title:getComputedStyle(el.querySelector('h2')).color,stage:getComputedStyle(el.querySelector('.stage')).backgroundColor,controls:getComputedStyle(el.querySelector('.control-panel')).color}));
  expect(background.board).toContain('rgb(152, 68, 20)');expect(background.title).toBe('rgb(255, 250, 240)');expect(background.stage).toBe('rgb(252, 245, 223)');expect(background.controls).toBe('rgb(63, 43, 20)');
  await expect(page.locator('#discovery-card')).toBeVisible();await page.waitForTimeout(320);
  const after=await page.locator('#'+id+'-scene').evaluate(el=>({box:el.getBoundingClientRect().toJSON(),scroll:scrollY,active:el.getAnimations({subtree:true}).filter(a=>a.playState==='running').map(a=>a.animationName)}));
  expect(after.box).toEqual(probe.box);expect(after.scroll).toBe(probe.scroll);
  let geometry=await noticeGeometry(page,id);expect(geometry.inside).toBe(true);expect(geometry.hits).toEqual([]);expect(geometry.closeSize).toEqual([44,44]);expect(geometry.closeInside).toBe(true);
  await page.screenshot({path:'test-results/central-'+viewport.width+'-'+id+'-success.png'});
  const stable=(await state(page)).experiments[id];
  for(const lang of ['ms','en','zh']){
   await page.locator('[data-lang='+lang+']').click();await page.waitForTimeout(70);
   expect((await state(page)).experiments[id]).toEqual(stable);geometry=await noticeGeometry(page,id);expect(geometry.inside).toBe(true);expect(geometry.hits).toEqual([]);expect(geometry.overflow).toBe(false);
   await expect(page.locator('.discovery-close')).toHaveAccessibleName({zh:'关闭提示',ms:'Tutup maklum balas',en:'Close feedback'}[lang]);
  }
  const sound=(await state(page)).soundCount;await page.locator('.discovery-close').click();await expect(page.locator('#discovery-card')).toBeHidden();expect((await state(page)).experiments[id]).toEqual(stable);expect((await state(page)).soundCount).toBe(sound);
  await page.waitForTimeout(100);await expect(page.locator('#discovery-card')).toBeHidden();
  await page.locator('#'+id+'-reset').click();await expect(page.locator('#discovery-card')).toBeHidden();await expect(page.locator('#'+id+'-scene')).not.toHaveClass(/is-celebrating/);
 }
 expect(errors).toEqual([]);
});
test('audio is prepared before success and first note is scheduled with the visual cue',async({page})=>{
 await page.evaluate(()=>{
  window.audioProbe={contexts:0,starts:[]};const Original=window.AudioContext;
  window.AudioContext=new Proxy(Original,{construct(target,args){audioProbe.contexts++;audioProbe.preparedAt=performance.now();return new target(...args);}});
  const originalCreate=Original.prototype.createOscillator;
  Original.prototype.createOscillator=function(){const oscillator=originalCreate.call(this),start=oscillator.start.bind(oscillator);oscillator.start=function(when){audioProbe.starts.push({at:performance.now(),delay:when-LabFeedback.context.currentTime});return start(when);};return oscillator;};
  const success=LabFeedback.success.bind(LabFeedback);LabFeedback.success=function(id,key){if(!this.completed.has(id))audioProbe.successAt=performance.now();return success(id,key);};
 });
 await page.locator('[data-lang=en]').click();await page.waitForFunction(()=>SimpleMachinesLab.snapshot().audioState==='running');
 expect(await page.evaluate(()=>audioProbe.contexts)).toBe(1);
 await slider(page,'lever-pivot-input',500);await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().completed.includes('lever'));
 const result=await page.evaluate(()=>audioProbe);expect(result.contexts).toBe(1);expect(result.starts).toHaveLength(3);expect(result.starts[0].at-result.successAt).toBeLessThan(30);expect(result.starts[0].delay).toBeLessThan(.02);expect(result.successAt-result.preparedAt).toBeGreaterThan(100);
 await page.locator('#sound-toggle').click();await page.locator('#lever-reset').click();await slider(page,'lever-pivot-input',500);await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().completed.includes('lever'));expect(await page.evaluate(()=>audioProbe.starts.length)).toBe(3);expect(await page.evaluate(()=>audioProbe.contexts)).toBe(1);
});


const defaultExperiments={lever:{pivot:350,effort:70,angle:0,pressing:false},pulley:{segments:1,pull:0,pulling:false},gears:{angle:0,target:null,direction:1},incline:{length:3,distance:0,pushing:false}};
async function forceBars(page){return page.evaluate(()=>({state:document.getElementById('lever-force-comparison').dataset.state,applied:+document.getElementById('lever-applied-meter').getAttribute('aria-valuenow'),required:+document.getElementById('lever-required-meter').getAttribute('aria-valuenow'),scale:+document.getElementById('lever-applied-meter').getAttribute('aria-valuemax'),appliedWidth:parseFloat(document.getElementById('lever-applied-bar').style.width),requiredWidth:parseFloat(document.getElementById('lever-required-bar').style.width),color:getComputedStyle(document.getElementById('lever-applied-bar')).backgroundColor}));}
for(const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844}])test(`lever teaching feedback ${viewport.width}: insufficient effort, force increase and movable fulcrum`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize(viewport);
 let bars=await forceBars(page);
 expect(bars.state).toBe('insufficient');expect(bars.applied).toBe(70);expect(bars.required).toBeCloseTo(133.333333,4);expect(bars.appliedWidth).toBeCloseTo(70/bars.scale*100,3);expect(bars.requiredWidth).toBeCloseTo(bars.required/bars.scale*100,3);expect(bars.color).toBe('rgb(223, 139, 44)');
 await hold(page,'lever-press',()=>document.getElementById('lever-scene').classList.contains('is-straining'));
 expect((await state(page)).experiments.lever.angle).toBe(0);expect((await state(page)).completed).not.toContain('lever');expect((await state(page)).soundCount).toBe(0);
 await expect(page.locator('#lever-status')).toHaveText('力量还不够！试着增加施力，或把支点移近重物。');
 const names=await page.locator('#lever-scene').evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName));expect(names).toContain('effort-pressure');expect(names).toContain('effort-highlight');
 await page.screenshot({path:`test-results/lever-guidance-${viewport.width}-insufficient.png`,fullPage:true});
 await slider(page,'lever-force',140);bars=await forceBars(page);expect(bars.state).toBe('enough');expect(bars.applied).toBe(140);expect(bars.required).toBeCloseTo(133.333333,4);expect(bars.color).toBe('rgb(84, 135, 79)');
 await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().completed.includes('lever'));await expect(page.locator('#discovery-card')).toContainText('移动支点或改变施力大小');expect((await state(page)).soundCount).toBe(1);await page.screenshot({path:`test-results/lever-guidance-${viewport.width}-lifted.png`,fullPage:true});
 await page.locator('#lever-reset').click();expect((await state(page)).experiments.lever).toEqual(defaultExperiments.lever);await expect(page.locator('#lever-status')).not.toHaveClass(/effort-hint/);
 await dragScene(page,'lever-scene',[350,355],[500,355]);bars=await forceBars(page);expect(bars.required).toBeCloseTo(40,2);expect(bars.state).toBe('enough');expect(bars.requiredWidth).toBeCloseTo(40/bars.scale*100,2);await page.screenshot({path:`test-results/lever-guidance-${viewport.width}-fulcrum.png`,fullPage:true});
 await slider(page,'lever-pivot-input',300);bars=await forceBars(page);expect(bars.required).toBe(200);expect(bars.state).toBe('insufficient');expect((await state(page)).experiments.lever.angle).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
test('different tabs reset all four experiments while the current tab and global settings persist',async({page})=>{
 test.setTimeout(40000);await page.locator('[data-lang=en]').click();await page.locator('#sound-toggle').click();
 const ids=['lever','pulley','gears','incline'];
 for(let index=0;index<ids.length;index++){
  const id=ids[index];await completeForFeedback(page,id);
  if(id==='lever')await expect(page.locator('#discovery-card')).toBeVisible();
  if(id==='pulley'){await page.locator('#pulley-block').click();for(let i=0;i<20;i++)await page.locator('#pulley-handle').press('ArrowDown');expect((await state(page)).experiments.pulley.segments).toBe(2);}
  const before=(await state(page)).experiments[id];await page.locator('#tab-'+id).click();expect((await state(page)).experiments[id]).toEqual(before);await expect(page.locator('#discovery-card')).toBeVisible();
  const other=ids[(index+1)%ids.length];await page.locator('#tab-'+other).click();expect((await state(page)).experiments[other]).toEqual(defaultExperiments[other]);await expect(page.locator('#discovery-card')).toBeHidden();
  await page.locator('#tab-'+id).click();const snapshot=await state(page);expect(snapshot.experiments[id]).toEqual(defaultExperiments[id]);expect(snapshot.language).toBe('en');expect(snapshot.sound).toBe(false);expect(snapshot.completed).toEqual([]);expect(snapshot.soundCount).toBe(0);
  for(const lang of ['ms','zh','en']){await page.locator('[data-lang='+lang+']').click();expect((await state(page)).experiments[id]).toEqual(defaultExperiments[id]);}
 }
 await page.locator('#teacher-button').click();await expect(page.locator('#guide-title')).toHaveText('Teacher guide');await page.keyboard.press('Escape');
});
test('tab switching cancels an ongoing gear turn and held lever, pulley and incline controls',async({page})=>{
 await page.locator('#tab-gears').click();await page.locator('#gears-turn').click();await page.waitForFunction(()=>SimpleMachinesLab.snapshot().experiments.gears.angle>30);await page.locator('#tab-lever').click();const stopped=(await state(page)).experiments.gears;expect(stopped.target).toBe(null);await page.waitForTimeout(200);expect((await state(page)).experiments.gears).toEqual(stopped);await page.locator('#tab-gears').click();expect((await state(page)).experiments.gears).toEqual(defaultExperiments.gears);
 for(const [id,control,next] of [['lever','lever-press','pulley'],['pulley','pulley-pull-button','incline'],['incline','incline-push','lever']]){
  await page.locator('#tab-'+id).click();await page.locator('#'+control).focus();await page.keyboard.down('Space');await page.waitForTimeout(80);await page.locator('#tab-'+next).click();await page.keyboard.up('Space');
  const snapshot=(await state(page)).experiments[id];expect(snapshot.pressing||snapshot.pulling||snapshot.pushing||false).toBe(false);await expect(page.locator('#'+control)).not.toHaveClass(/holding/);await expect(page.locator('#'+id+'-scene')).not.toHaveClass(/is-straining|is-celebrating/);await page.waitForTimeout(100);expect((await state(page)).experiments[id]).toEqual(snapshot);
 }
});
test('leaving a captured drag ignores late pointer events from the hidden experiment',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.locator('#tab-gears').click();await page.locator('#gears-scene').scrollIntoViewIfNeeded();
 const a=await pt(page,'gears-scene',400,250),b=await pt(page,'gears-scene',310,340);await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:6});expect((await state(page)).experiments.gears.angle).toBeGreaterThan(80);
 await page.locator('#tab-lever').focus();await page.keyboard.press('Enter');const before=(await state(page)).experiments.gears;
 expect(await page.locator('#gears-driver').evaluate(el=>el.hasPointerCapture(1))).toBe(false);
 await page.locator('#gears-driver').evaluate(el=>{el.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX:600,clientY:100,bubbles:true}));el.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,bubbles:true}));});
 await page.mouse.up();expect((await state(page)).experiments.gears).toEqual(before);await page.locator('#tab-gears').click();expect((await state(page)).experiments.gears).toEqual(defaultExperiments.gears);expect(errors).toEqual([]);
});
test('switching clears scheduled notes and old success timers, and permits success again',async({page})=>{
 await completeForFeedback(page,'gears');const first=await state(page);expect(first.soundCount).toBe(1);
 await page.locator('#tab-lever').click();const cleared=await page.evaluate(()=>({voices:LabFeedback.voices.size,timer:LabFeedback.effectTimer,position:LabFeedback.positionFrame,completed:[...LabFeedback.completed]}));expect(cleared.voices).toBe(0);expect(cleared.timer).toBe(null);expect(cleared.position).toBe(null);expect(cleared.completed).toEqual([]);
 await slider(page,'lever-force',140);await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().completed.includes('lever'));expect((await state(page)).soundCount).toBe(2);
 await expect(page.locator('#lever-scene')).toHaveClass(/is-celebrating/);await expect(page.locator('#discovery-card')).toBeVisible();
 await page.locator('#tab-gears').click();expect((await state(page)).experiments.gears).toEqual(defaultExperiments.gears);await completeForFeedback(page,'gears');expect((await state(page)).soundCount).toBe(3);
});
async function unifiedCardStyle(page){return page.locator('#discovery-card').evaluate(el=>{const s=getComputedStyle(el),title=getComputedStyle(el.querySelector('strong')),body=getComputedStyle(el.querySelector('.discovery-message')),icon=getComputedStyle(el.querySelector('.discovery-check'));return{width:s.width,padding:s.padding,border:s.borderWidth,radius:s.borderRadius,shadow:s.boxShadow,gap:s.gap,title:title.fontSize,body:body.fontSize,titleLine:title.lineHeight,bodyLine:body.lineHeight,spacing:title.marginBottom,iconWidth:icon.width,iconHeight:icon.height,iconFont:icon.fontSize};});}
async function fullNoticeGeometry(page,id){return noticeGeometry(page,id);}
for(const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844},{width:320,height:740}])test(`unified cards ${viewport.width}: warning and all successes share readable geometry`,async({page})=>{
 test.setTimeout(50000);await page.setViewportSize(viewport);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.evaluate(()=>document.addEventListener('pointerdown',e=>{if(e.target.closest('#lever-press'))window.warningStartScroll=scrollY;},{capture:true}));
 await hold(page,'lever-press',()=>LabFeedback.notice?.kind==='warning');
 expect(await page.evaluate(()=>scrollY===warningStartScroll)).toBe(true);expect((await state(page)).soundCount).toBe(0);expect((await state(page)).experiments.lever.angle).toBe(0);
 await expect(page.locator('#discovery-card strong')).toHaveText('力量还不够！');await expect(page.locator('#discovery-card .discovery-message')).toHaveText('试着增加施力，或把支点移近重物。');await page.waitForTimeout(320);
 const common=await unifiedCardStyle(page);expect(common.width).toBe(Math.min(440,viewport.width-24)+'px');expect(common.title).toBe('20px');expect(common.body).toBe('18px');expect(common.padding).toBe('18px');expect(common.iconWidth).toBe('36px');
 const compact=await page.locator('#panel-lever .experiment-area').evaluate(el=>({children:[...el.children].map(c=>c.className),gap:el.querySelector('.stage').getBoundingClientRect().top-el.querySelector('.instruction').getBoundingClientRect().bottom}));expect(compact.children).toEqual(['instruction','stage','stage-note']);expect(compact.gap).toBe(12);
 let geometry=await fullNoticeGeometry(page,'lever');expect(geometry.inside).toBe(true);expect(geometry.hits).toEqual([]);expect(geometry.overflow).toBe(false);
 await page.screenshot({path:`test-results/central-${viewport.width}-warning.png`,fullPage:true});
 for(const lang of ['ms','en','zh']){await page.locator('[data-lang='+lang+']').click();await page.waitForTimeout(50);expect(await unifiedCardStyle(page)).toEqual(common);geometry=await fullNoticeGeometry(page,'lever');expect(geometry.hits).toEqual([]);expect(geometry.inside).toBe(true);}
 await slider(page,'lever-force',140);await expect(page.locator('#discovery-card')).toBeHidden();
 for(const id of ['lever','pulley','gears','incline']){
  await completeForFeedback(page,id);await page.waitForTimeout(320);expect(await unifiedCardStyle(page)).toEqual(common);
  expect(await page.locator('.discovery').count()).toBe(1);expect(await page.locator('.compact-notice').count()).toBe(0);geometry=await fullNoticeGeometry(page,id);expect(geometry.hits).toEqual([]);expect(geometry.inside).toBe(true);expect(geometry.overflow).toBe(false);
  await page.screenshot({path:`test-results/central-${viewport.width}-${id}.png`,fullPage:true});
  if(id==='lever')await expect(page.locator('#discovery-card')).toBeVisible();
  const before=(await state(page)).experiments[id];
  for(const lang of ['ms','en','zh']){await page.locator('[data-lang='+lang+']').click();await page.waitForTimeout(50);expect((await state(page)).experiments[id]).toEqual(before);expect(await unifiedCardStyle(page)).toEqual(common);geometry=await fullNoticeGeometry(page,id);expect(geometry.hits).toEqual([]);expect(geometry.inside).toBe(true);expect(geometry.overflow).toBe(false);}
  if(id==='pulley'){await page.locator('#pulley-block').click();for(let i=0;i<20;i++)await page.locator('#pulley-handle').press('ArrowDown');await page.waitForTimeout(320);expect(await unifiedCardStyle(page)).toEqual(common);await expect(page.locator('#discovery-card')).toContainText('两段绳');await page.screenshot({path:`test-results/central-${viewport.width}-pulley-system.png`,fullPage:true});}
 }
 expect(errors).toEqual([]);
});
test('warning is immediate, persists once per hold, closes with Esc and clears after correcting effort',async({page})=>{
 await page.evaluate(()=>{window.warningCalls=0;const show=LabFeedback.showNotice.bind(LabFeedback);LabFeedback.showNotice=function(...args){if(args[1]==='warning')warningCalls++;return show(...args);};});
 await slider(page,'lever-force',60);await expect(page.locator('#discovery-card')).toBeHidden();await page.locator('#lever-effort-target').focus();await page.keyboard.down('Space');
 await expect(page.locator('#discovery-card')).toBeVisible();await page.waitForTimeout(3300);expect(await page.evaluate(()=>warningCalls)).toBe(1);await expect(page.locator('#discovery-card')).toBeVisible();
 expect((await state(page)).soundCount).toBe(0);expect((await state(page)).completed).toEqual([]);expect((await state(page)).experiments.lever.angle).toBe(0);
 await page.keyboard.press('Escape');await expect(page.locator('#discovery-card')).toBeHidden();await page.waitForTimeout(200);expect(await page.evaluate(()=>warningCalls)).toBe(1);await expect(page.locator('#discovery-card')).toBeHidden();
 await page.keyboard.up('Space');await page.keyboard.down('Space');await expect(page.locator('#discovery-card')).toBeVisible();expect(await page.evaluate(()=>warningCalls)).toBe(2);await page.keyboard.up('Space');
 await slider(page,'lever-force',140);await expect(page.locator('#discovery-card')).toBeHidden();expect((await state(page)).soundCount).toBe(0);
});
test('success persists, Esc preserves the result, and closing does not replay sound or reopen the card',async({page})=>{
 await completeForFeedback(page,'lever');const before=await state(page);expect(before.experiments.lever.angle).toBeGreaterThanOrEqual(9);await page.waitForTimeout(4300);await expect(page.locator('#discovery-card')).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.locator('#discovery-card')).toBeHidden();expect(await state(page)).toEqual(before);await page.waitForTimeout(300);await expect(page.locator('#discovery-card')).toBeHidden();expect((await state(page)).soundCount).toBe(1);
 await page.locator('#lever-reset').click();await completeForFeedback(page,'lever');expect((await state(page)).soundCount).toBe(2);
});
test('Reset and tab changes cancel pending animation callbacks; old feedback cannot replace the new experiment',async({page})=>{
 await completeForFeedback(page,'gears',false);await expect(page.locator('#discovery-card')).toBeHidden();await page.locator('#gears-reset').click();await page.waitForTimeout(1700);await expect(page.locator('#discovery-card')).toBeHidden();
 await completeForFeedback(page,'gears',false);await page.locator('#tab-lever').click();await hold(page,'lever-press',()=>LabFeedback.notice?.kind==='warning');await page.waitForTimeout(1700);await expect(page.locator('#discovery-card')).toHaveAttribute('data-state','warning');
 await slider(page,'lever-force',140);await hold(page,'lever-press',()=>SimpleMachinesLab.snapshot().completed.includes('lever'));await page.keyboard.press('Escape');await page.waitForTimeout(1700);await expect(page.locator('#discovery-card')).toBeHidden();
});
test('short mobile viewport keeps the close control visible and permits internal text scrolling',async({page})=>{
 await page.setViewportSize({width:320,height:240});await page.locator('[data-lang=ms]').click();await completeForFeedback(page,'gears');await page.waitForTimeout(320);
 const geometry=await noticeGeometry(page,'gears');expect(geometry.inside).toBe(true);expect(geometry.overflow).toBe(false);expect(geometry.closeInside).toBe(true);
 const before=await state(page);const scrolling=await page.locator('.discovery-copy').evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollHeight>el.clientHeight&&el.scrollTop>0;});expect(scrolling).toBe(true);await page.locator('.discovery-close').click();await expect(page.locator('#discovery-card')).toBeHidden();expect(await state(page)).toEqual(before);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('touch can close the floating card without resetting the mechanism',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const page=await context.newPage();await page.goto('http://127.0.0.1:8765/');await completeForFeedback(page,'pulley');const before=await state(page);
 await page.locator('.discovery-close').tap();await expect(page.locator('#discovery-card')).toBeHidden();expect(await state(page)).toEqual(before);await context.close();
});
test('a long decorative glow does not delay the card after completed motion',async({page})=>{
 await page.addStyleTag({content:'.scene .celebrate-gear > path:nth-of-type(2), .scene .celebrate-direction .force-arrow { animation-duration: 2.2s !important; }'});
 await page.evaluate(()=>{const success=LabFeedback.success.bind(LabFeedback);LabFeedback.success=(id,key)=>{if(!LabFeedback.completed.has(id))window.goalAt=performance.now();return success(id,key);};const show=LabFeedback.showNotice.bind(LabFeedback);LabFeedback.showNotice=(...args)=>{if(args[1]==='success')window.shownAt=performance.now();return show(...args);};});
 await completeForFeedback(page,'gears',false);expect((await state(page)).soundCount).toBe(1);await expect(page.locator('#discovery-card')).toBeVisible();
 const delay=await page.evaluate(()=>shownAt-goalAt);expect(delay).toBeGreaterThanOrEqual(200);expect(delay).toBeLessThanOrEqual(400);expect((await state(page)).experiments.gears.angle).toBe(360);
});
test('finishing a gear drag keeps the result unobstructed until the student releases it',async({page})=>{
 await page.locator('#tab-gears').click();await page.locator('#gears-scene').scrollIntoViewIfNeeded();const a=await pt(page,'gears-scene',400,250);await page.mouse.move(a.x,a.y);await page.mouse.down();
 for(let i=1;i<=36;i++){const t=i*Math.PI/18,p=await pt(page,'gears-scene',310+90*Math.cos(t),250+90*Math.sin(t));await page.mouse.move(p.x,p.y);}
 await page.waitForTimeout(1600);expect((await state(page)).completed).toContain('gears');await expect(page.locator('#discovery-card')).toBeHidden();await page.mouse.up();await expect(page.locator('#discovery-card')).toBeVisible();expect((await state(page)).soundCount).toBe(1);
});
test('continuing to move away from a completed result cancels its pending card',async({page})=>{
 await completeForFeedback(page,'incline',false);await page.locator('#incline-box').press('ArrowDown');await page.waitForTimeout(1700);await expect(page.locator('#discovery-card')).toBeHidden();
 await page.locator('#incline-reset').click();await completeForFeedback(page,'incline');await expect(page.locator('#discovery-card')).toBeVisible();
});
