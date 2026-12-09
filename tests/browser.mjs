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
   await page.locator('#start').click();
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>document.querySelector('#panelTitle')?.textContent==='Ride ended.',null,{timeout:90000});}finally{await page.keyboard.up('ArrowRight');}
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
   assert.deepEqual(errors,[],name+' page or shader errors');
   console.log(name+' browser smoke passed');
  }finally{await context.close();}
 }
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
