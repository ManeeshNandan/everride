import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const game=read('index.html').toString(), worker=read('sw.js');
const legacyWorker=read('tests/fixtures/legacy-sw.js');
const oldPage='<!doctype html><meta charset="utf-8"><h1 id="version">V2.0.0</h1><script>navigator.serviceWorker.register("./sw.js");</script>';
const staticAssets=new Map([
 ['manifest.webmanifest',[read('manifest.webmanifest'),'application/manifest+json']],
 ['icon.svg',[read('icon.svg'),'image/svg+xml']],
 ['vendor/three.module.js',[read('node_modules/three/build/three.module.js'),'application/javascript']],
 ['vendor/THREE-LICENSE',[read('node_modules/three/LICENSE'),'text/plain']]
]);
let release='legacy', failHTML=false, navigationHits=0;
const server=createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(!u.pathname.startsWith('/everride/')){res.writeHead(404);res.end();return;}
 const path=u.pathname.slice('/everride/'.length);
 let item=staticAssets.get(path);
 if(path==='sw.js')item=[release==='legacy'?legacyWorker:worker,'application/javascript'];
 if(['','index.html','latest.html'].includes(path)){
  navigationHits++;
  if(failHTML){res.writeHead(503,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<h1>Temporary server failure</h1>');return;}
  if(path==='latest.html'&&release==='legacy'){res.writeHead(404);res.end();return;}
  item=[release==='legacy'?oldPage:release==='next'?game.replace('THE ROAD GOES ON · V2.0.3','THE ROAD GOES ON · V2.0.4-TEST'):game,'text/html; charset=utf-8'];
 }
 if(item){res.writeHead(200,{'Content-Type':item[1],'Cache-Control':'no-store'});res.end(item[0]);}else{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/everride/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:720}});
 try{
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const ready=()=>page.waitForFunction(()=>document.querySelector('#start')?.textContent==='Start riding',null,{timeout:90000});
  const version=()=>page.locator('.brand small').textContent();
  await page.goto(url);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:90000});
  await page.evaluate(()=>{localStorage.setItem('everride.best.v1','3500');localStorage.setItem('everride.garage.v1',JSON.stringify({bike:'cruiser',paint:'blue'}));});
  release='current';
  await page.reload();assert.equal(await page.locator('#version').textContent(),'V2.0.0','legacy worker still serves old page');
  // Even a query string cannot bypass the legacy cache-first root rule.
  await page.goto(url+'?v=2.0.3');assert.equal(await page.locator('#version').textContent(),'V2.0.0');
  // The separate entry path is not intercepted by the old worker.
  await page.goto(url+'latest.html');await ready();assert.match(await version(),/V2\.0\.3/);
  await page.locator('#updateApp').waitFor({state:'visible',timeout:90000});
  await Promise.all([page.waitForEvent('load',{timeout:90000}),page.locator('#updateApp').click()]);
  await ready();
  await page.waitForFunction(async()=>{const keys=await caches.keys();return keys.some(k=>k.startsWith('everride-shell-v2.0.3'))&&!keys.some(k=>k.endsWith('legacy-test'));},null,{timeout:90000});
  await page.goto(url);await ready();assert.match(await version(),/V2\.0\.3/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('everride.best.v1')),'3500');
  assert.match(await page.locator('#garageToggle').textContent(),/Cruiser/);
  await page.locator('#garageToggle').click();
  assert.equal(await page.locator('#bikeColor').inputValue(),'blue');
  await page.locator('#garageToggle').click();
  console.log('Legacy cache migration and original URL recovery passed');
  // Simulate a future HTML deployment without changing the active worker.
  release='next';const before=navigationHits;
  await page.goto(url);await ready();assert.match(await version(),/V2\.0\.4-TEST/);
  assert.ok(navigationHits>before,'network reached for original URL');
  failHTML=true;
  await page.goto(url+'?server-error=1');await ready();assert.match(await version(),/V2\.0\.4-TEST/);
  failHTML=false;
  await context.setOffline(true);
  await page.goto(url);await ready();assert.match(await version(),/V2\.0\.4-TEST/);
  await page.goto(url+'latest.html');await ready();assert.match(await version(),/V2\.0\.4-TEST/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('everride.best.v1')),'3500');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('everride.garage.v1'))),{bike:'cruiser',paint:'blue'});
  await context.setOffline(false);
  assert.deepEqual(errors,[]);
  console.log('Network-first navigation, 503 fallback, offline alias and saved data passed');
 }finally{await context.close();}
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
