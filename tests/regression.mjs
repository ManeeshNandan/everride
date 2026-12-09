import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=html.split('<script type="module">')[1]?.split('</script>')[0];
assert.ok(script,'game module present');
const dir=mkdtempSync(join(tmpdir(),'everride-'));
try{const p=join(dir,'game.mjs');writeFileSync(p,script);const result=spawnSync(process.execPath,['--check',p],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);}finally{rmSync(dir,{recursive:true,force:true});}
const slice=(a,b)=>{const i=script.indexOf(a),j=script.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return script.slice(i,j);};
const pre='const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);';
const load=(source,output)=>new Function(pre+source+';return '+output)();
const q=load(slice('function qualityDecision(','const fxCanvas='),'qualityDecision');
assert.equal(q('high',2.9,0),'high');assert.equal(q('high',3,0),'low');assert.equal(q('low',0,11.9),'low');assert.equal(q('low',0,12),'high');
const world=load(slice('const BIOME_LENGTH=','const mat='),'{biomeAt,biomeValue,zoneAt,groundY,roadX,roadY}');
for(let s=-500;s<72000;s+=7){assert.ok(Number.isFinite(world.groundY(s,-30)));assert.ok(Number.isFinite(world.roadY(s)));assert.ok(Math.abs(world.roadX(s+1)-world.roadX(s))<1);}
assert.ok(world.zoneAt(600).tunnel);assert.ok(world.zoneAt(2500).bridge);
for(const s of [0,1800,3600,5400,7200])assert.ok(Math.abs(world.biomeValue(s-.001,'hill')-world.biomeValue(s+.001,'hill'))<.01);
const bikes=load(slice('const bikeProfiles=','const bike=new T.Group()'),'{bikeProfiles,profileFor,gearFor,nextSpeed}');
for(const b of bikes.bikeProfiles){assert.equal(bikes.profileFor(b.id,b.unlock).id,b.id);if(b.unlock)assert.equal(bikes.profileFor(b.id,b.unlock-1).id,'sport');assert.equal(bikes.gearFor(0,b.max),1);assert.equal(bikes.gearFor(b.max,b.max),6);let v=0;for(let i=0;i<2000;i++)v=bikes.nextSpeed(v,b.max,b,1,.05);assert.ok(Math.abs(v-b.max)<.001);for(let i=0;i<2000;i++)v=bikes.nextSpeed(v,b.max*1.16,b,1,.05,true);assert.ok(Math.abs(v-b.max*1.16)<.001);for(let i=0;i<2000;i++)v=bikes.nextSpeed(v,0,b,.68,.05);assert.ok(v<.001);}
const contact=load(slice('function contact(','function spawnSlot('),'contact');
assert.equal(contact(0,10,2.2,2.2,7,7,2.2,1.8,.9),true);assert.equal(contact(0,10,2.2,2.2,7,7,-2.2,1.8,.9),false);assert.equal(contact(0,10,-2.2,2.2,5,5,0,1.8,.9),true);
const p=load(slice('const MODES=','let progression='),'{freshProgress,awardRide,cleanProgress,comboMultiplier,nitroStep}');
const data=p.freshProgress(),ride={mode:'rush',distance:2000,passes:10,near:3,score:500,speed:230,combo:5,result:'finished'};
assert.equal(p.awardRide(data,ride,'2026-12-09').daily,true);assert.equal(p.awardRide(data,ride,'2026-12-09').daily,false);assert.equal(p.awardRide(data,ride,'2026-12-10').daily,true);
for(let i=0;i<30;i++)p.awardRide(data,ride,'2026-12-10');assert.equal(data.history.length,20);assert.equal(p.cleanProgress({xp:'bad'}).xp,0);assert.equal(p.comboMultiplier(100),5);
let nitro={value:100,locked:false};for(let i=0;i<100;i++)nitro=p.nitroStep(nitro.value,true,false,.05,nitro.locked);assert.ok(nitro.locked&&!nitro.active);assert.equal(p.nitroStep(nitro.value,false,false,.05,nitro.locked).locked,false);
console.log('Everride regression checks passed: syntax, terrain, bikes, collisions, progression, nitro, adaptive graphics.');
