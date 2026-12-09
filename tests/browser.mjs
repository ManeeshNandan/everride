import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium,devices} from 'playwright';
const html=readFileSync(new URL('../index.html',import.meta.url));
const three=readFileSync(new URL('../node_modules/three/build/three.module.js',import.meta.url));
const server=createServer((req,res)=>{if(req.url==='/'||req.url==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);}else{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [name,options] of [['desktop',{viewport:{width:1280,height:720}}],['mobile',{...devices['iPhone 13'],defaultBrowserType:undefined}]]){
  const context=await browser.newContext(options);
  try{
   await context.route(/https:\/\/(cdn\.jsdelivr\.net|unpkg\.com)\/.*three\.module\.js/,route=>route.fulfill({status:200,contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:three}));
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
   assert.deepEqual(errors,[],name+' page or shader errors');
   console.log(name+' browser smoke passed');
  }finally{await context.close();}
 }
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
