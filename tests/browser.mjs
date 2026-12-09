import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium,devices} from 'playwright';
const html=readFileSync(new URL('../index.html',import.meta.url));
const three=readFileSync(new URL('../node_modules/three/build/three.module.js',import.meta.url));
const assets=new Map([['/',[html,'text/html; charset=utf-8']],['/index.html',[html,'text/html; charset=utf-8']],['/vendor/three.module.js',[three,'application/javascript']],['/vendor/THREE-LICENSE',[readFileSync(new URL('../node_modules/three/LICENSE',import.meta.url)),'text/plain']],...['sw.js','manifest.webmanifest','icon.svg'].map((p,i)=>['/'+p,[readFileSync(new URL('../'+p,import.meta.url)),['application/javascript','application/manifest+json','image/svg+xml'][i]]])]);
const server=createServer((req,res)=>{const item=assets.get(new URL(req.url,'http://localhost').pathname);if(item){res.writeHead(200,{'Content-Type':item[1]});res.end(item[0]);}else{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [name,options] of [['desktop',{viewport:{width:1280,height:720}}],['mobile',{...devices['iPhone 13'],defaultBrowserType:undefined}]]){
  const context=await browser.newContext(options);
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(String(error)));
   page.on('console',m=>{if(m.type()==='error'&&/THREE\.WebGLProgram|shader error/i.test(m.text()))errors.push(m.text());});
   await page.goto(url);await page.waitForFunction(()=>document.querySelector('#start')?.textContent==='Start riding',{},{timeout:90000});
   assert.equal(await page.locator('#view canvas').count(),1);
   await page.locator('#garageToggle').click();
   await page.locator('#bikeColor').selectOption('blue');
   await page.locator('#garageToggle').click();
   await page.locator('#mode').selectOption('free');
   await page.locator('#start').click();
   await page.waitForFunction(()=>parseFloat(document.querySelector('#distance').textContent)>0,{},{timeout:90000});
   // Verify the actual keyboard and touch brake, including no automatic acceleration after release.
   if(name==='mobile'){
    const brake=page.locator('[data-control="brake"]');
    // Use a real browser touch sequence so pointer capture works.
    const box=await brake.boundingBox(),session=await context.newCDPSession(page);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
    try{await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0,null,{timeout:90000});}finally{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();}
   }else{
    await page.keyboard.down('ArrowDown');
    try{await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0,null,{timeout:90000});}finally{await page.keyboard.up('ArrowDown');}
   }
   await page.waitForTimeout(500);assert.equal(await page.locator('#speed').textContent(),'0');
   await page.keyboard.down('ArrowUp');try{await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>10,null,{timeout:90000});}finally{await page.keyboard.up('ArrowUp');}
   await page.locator('#camera').click();
   await page.waitForFunction(()=>!document.querySelector('#cockpit').classList.contains('hidden'));
   await page.locator('#camera').click();
   assert.equal(await page.locator('#camera').textContent(),'Cinematic');
   await page.locator('#pause').click();
   await page.locator('#finish').click();
   assert.equal(await page.locator('#panelTitle').textContent(),'Ride complete.');
   await page.locator('#start').click();
   await page.waitForFunction(()=>document.querySelector('#overlay').classList.contains('hidden'));
   await page.locator('#pause').click();
   await page.locator('#finish').click();
   await page.locator('#mode').selectOption('survival');
   await page.locator('#side').selectOption('1');
   await page.locator('#start').click();
   if(name==='desktop'){
    // Reproduce the centre-line exploit through the actual game controls.
    await page.keyboard.down('ArrowLeft');
    try{await page.waitForFunction(()=>Number(document.querySelector('#laneMarker').dataset.offset)<=.9,null,{timeout:90000});}finally{await page.keyboard.up('ArrowLeft');}
    await page.keyboard.down('ArrowUp');
    try{await page.waitForFunction(()=>!document.querySelector('#overlay').classList.contains('hidden')&&document.querySelector('#panelTitle').textContent==='Ride ended.',null,{timeout:90000});}finally{await page.keyboard.up('ArrowUp');}
    assert.match(await page.locator('#panelText').textContent(),/Unsafe lane position/);
    assert.match(await page.locator('#finalScore').textContent(),/invalid/);
    assert.equal(await page.locator('#finalXP').textContent(),'+0 XP');
    console.log('Centre-line held-throttle exploit blocked without rewards');
    await page.locator('#start').click();
    await page.waitForFunction(()=>document.querySelector('#overlay').classList.contains('hidden')&&document.querySelector('#panelTitle').textContent==='Riding');
    // No steering: a full throttle ride inside the valid lane must meet traffic.
    await page.keyboard.down('ArrowUp');
    try{await page.waitForFunction(()=>!document.querySelector('#overlay').classList.contains('hidden')&&document.querySelector('#panelTitle').textContent==='Ride ended.',null,{timeout:90000});}finally{await page.keyboard.up('ArrowUp');}
    assert.match(await page.locator('#panelText').textContent(),/collided with/);
    console.log('Fixed valid-lane full throttle met moving traffic');
    await page.locator('#start').click();
    await page.waitForFunction(()=>document.querySelector('#overlay').classList.contains('hidden')&&document.querySelector('#panelTitle').textContent==='Riding');
    // Real keyboard overtake: move into the opposite lane, pass, return.
    const activeRide=()=>page.locator('#overlay').evaluate(el=>el.classList.contains('hidden'));
    await page.keyboard.down('ArrowUp');
    try{
     await page.keyboard.down('ArrowLeft');
     try{await page.waitForFunction(()=>Number(document.querySelector('#laneMarker').dataset.offset)<=-1.9||!document.querySelector('#overlay').classList.contains('hidden'),null,{timeout:90000});}finally{await page.keyboard.up('ArrowLeft');}
     assert.ok(await activeRide(),'Lane crossing must not end a ride');
     await page.waitForFunction(()=>Number(document.querySelector('#passes').textContent)>=1||!document.querySelector('#overlay').classList.contains('hidden'),null,{timeout:90000});
     assert.ok(await activeRide(),'The overtake must complete without a crash');
     await page.keyboard.down('ArrowRight');
     try{await page.waitForFunction(()=>Number(document.querySelector('#laneMarker').dataset.offset)>=1.9||!document.querySelector('#overlay').classList.contains('hidden'),null,{timeout:90000});}finally{await page.keyboard.up('ArrowRight');}
     assert.ok(await activeRide(),'Return to the original lane must be allowed');
    }finally{await page.keyboard.up('ArrowUp');}
    await page.locator('#pause').click();
    await page.locator('#finish').click();
    assert.equal(await page.locator('#panelTitle').textContent(),'Ride complete.');
    console.log('Keyboard overtake and return passed');
    await page.locator('#start').click();
    await page.waitForFunction(()=>document.querySelector('#overlay').classList.contains('hidden')&&document.querySelector('#panelTitle').textContent==='Riding');
   }
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>!document.querySelector('#overlay').classList.contains('hidden')&&document.querySelector('#panelTitle')?.textContent==='Ride ended.',null,{timeout:90000});}finally{await page.keyboard.up('ArrowRight');}
   await page.locator('#start').click();
   await page.waitForFunction(()=>document.querySelector('#overlay').classList.contains('hidden'),null,{timeout:90000});
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:90000});
   assert.ok(await page.evaluate(async()=>{const cacheKeys=await caches.keys();return cacheKeys.some(k=>k.startsWith('everride-shell-v2.0'));}));
   await context.setOffline(true);
   await page.reload();
   await page.waitForFunction(()=>document.querySelector('#start')?.textContent==='Start riding',null,{timeout:90000});
   await page.locator('#garageToggle').click();
   assert.equal(await page.locator('#bikeColor').inputValue(),'blue');
   await page.locator('#garageToggle').click();
   await page.locator('#mode').selectOption('free');
   await page.locator('#start').click();
   await page.waitForFunction(()=>parseFloat(document.querySelector('#distance').textContent)>0,null,{timeout:90000});
   await context.setOffline(false);
   if(name==='desktop'){
    // Simulate a subsequent deployment while a ride is still active.
    const original=assets.get('/sw.js');
    const next=Buffer.from(original[0].toString().replace('BUILD_REVISION','test-update'));
    assets.set('/sw.js',[next,original[1]]);
    try{
     await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update();});
     await page.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting,null,{timeout:90000});
     assert.equal(await page.locator('#updateApp').isVisible(),false,'update unavailable mid-ride');
     assert.equal(await page.locator('#overlay').evaluate(e=>e.classList.contains('hidden')),true,'ride still running');
     await page.locator('#pause').click();
     assert.equal(await page.locator('#updateApp').isVisible(),false,'update unavailable while paused');
     await page.locator('#finish').click();
     await page.locator('#updateApp').waitFor({state:'visible',timeout:90000});
     await Promise.all([page.waitForEvent('load',{timeout:90000}),page.locator('#updateApp').click()]);
     await page.waitForFunction(()=>document.querySelector('#start')?.textContent==='Start riding',null,{timeout:90000});
     await page.waitForFunction(async()=>{const keys=await caches.keys();return keys.some(k=>k.endsWith('test-update'))&&!keys.some(k=>k.includes('BUILD_REVISION'));},null,{timeout:90000});
     console.log('Explicit offline update and active-ride protection passed');
    }finally{assets.set('/sw.js',original);}
   }
   assert.deepEqual(errors,[],name+' page or shader errors');
   console.log(name+' browser smoke passed');
  }finally{await context.close();}
 }
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
