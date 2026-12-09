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

// Long-running traffic pool stress test. No WebGL required.
const trafficSource=slice('function trafficCount(','const headlight=');
const simulate=new Function(pre+`const slope=()=>0,skyU={storm:{value:0}};
const cars=Array.from({length:14},(_,i)=>({dir:i%2?-1:1,kind:['car','truck','car','bus','motorcycle','car','motorcycle'][i%7],halfL:[1.8,2.75,1.8,4,1.05,1.8,1.05][i%7],halfW:[.9,1.05,.9,1.125,.36,.9,.36][i%7],tail:{},g:{}}));
let mode='rush',trafficSide=-1,distance=0,lateral=0,hitCooldown=1,passes=0,nearMisses=0,speed=35;
const toast=()=>{},rewardEvent=()=>{},breakCombo=()=>{},impactSound=()=>{},endRide=()=>{throw Error('unexpected collision')};
`+trafficSource+`
resetTraffic();for(let i=0;i<60000;i++){const prev=distance;distance+=speed*.05;moveTraffic(.05,prev,lateral);for(const c of cars)if(!Number.isFinite(c.s)||!Number.isFinite(c.v)||c.v<0||Math.abs(c.s-distance)>(c.dir<0?4300:1600))throw Error('unbounded traffic');for(const dir of [1,-1]){const lane=cars.filter(c=>c.enabled&&c.dir===dir).sort((a,b)=>a.s-b.s);for(let j=1;j<lane.length;j++)if(lane[j].s-lane[j-1].s<lane[j].halfL+lane[j-1].halfL-1e-6)throw Error('traffic overlap');}}
return {distance,count:cars.length};`);
const long=simulate();assert.equal(long.count,14);assert.equal(long.distance,105000);
console.log('Long-run traffic stress passed: 60,000 frames, 105 km.');

const timing=load(slice('function simulationPlan(','function qualityDecision('),'simulationPlan');
for(const raw of [0,8.33,16.67,50,100,250,500,NaN,-5]){const plan=timing(raw);assert.ok(plan.dt<=1/60+1e-10);assert.ok(Math.abs(plan.count*plan.dt-Math.min(.25,Math.max(0,Number.isFinite(raw)?raw/1000:0)))<1e-9);}
for(const hz of [15,30,60,120]){let distance=0;for(let i=0;i<hz*10;i++){const plan=timing(1000/hz);for(let j=0;j<plan.count;j++)distance+=20*plan.dt;}assert.ok(Math.abs(distance-200)<1e-7);}
console.log('Physics timing checks passed: 15/30/60/120 Hz and slow-frame cap.');

const handling=load(slice('const bikeProfiles=','const bike=new T.Group()'),'{bikeProfiles,steeringStep,driveStep}');
function turn(speed,input,hold,hz,grip=1){let v=0,steer=0,x=0;const dt=1/hz;for(let i=0;i<Math.round(hold*hz);i++){const n=handling.steeringStep(steer,v,input,speed,1,grip,dt);v=n.velocity;steer=n.steer;x+=n.delta;}const atRelease=x;for(let i=0;i<hz;i++){const n=handling.steeringStep(steer,v,0,speed,1,grip,dt);v=n.velocity;steer=n.steer;x+=n.delta;}assert.equal(v,0);assert.equal(steer,0);return {x,drift:Math.abs(x-atRelease)};}
for(const hz of [30,60,120]){const low=turn(20,1,1,hz),high=turn(57,1,1,hz);assert.ok(high.x<low.x);assert.ok(low.drift<.32);assert.ok(Math.abs(turn(20,-1,1,hz).x+low.x)<1e-8);assert.ok(turn(20,1,.1,hz).x<.2);}
for(const p of handling.bikeProfiles){for(const grip of [1,.68]){let speed=20,cruise=20,pressure=0,steps=0;while(speed>0&&steps<600){({speed,cruise,pressure}=handling.driveStep(speed,cruise,pressure,true,true,true,p,grip,1/60));steps++;}assert.equal(speed,0);assert.equal(cruise,0);for(let i=0;i<120;i++)({speed,cruise,pressure}=handling.driveStep(speed,cruise,pressure,false,false,false,p,grip,1/60));assert.equal(speed,0);({speed,cruise,pressure}=handling.driveStep(speed,cruise,pressure,false,true,false,p,grip,1/60));assert.ok(speed>0);}}
console.log('Handling checks passed: mirrored steering, high-speed sensitivity, short taps, release drift, wet/dry braking, brake priority, stop hold and throttle restart.');

const lanes=load(slice('function laneZone(','function approach('),'{laneZone,laneRiskStep}');
for(const x of [0,.7,-.7,3.8,-4.4])for(const speed of [20,57,81.2]){let risk=0,i=0;while(risk<1&&i<600){risk=lanes.laneRiskStep(risk,x,x,speed/60,1/60).risk;i++;}assert.equal(risk,1);assert.ok(i<=181);}
for(const speed of [20,57,81.2])for(const sign of [-1,1]){let risk=0;for(let i=0;i<120;i++){const a=sign*(2.2-4.4*i/120),b=sign*(2.2-4.4*(i+1)/120);risk=lanes.laneRiskStep(risk,a,b,speed/60,1/60).risk;assert.ok(risk<1,'normal lane change');}for(let i=0;i<120;i++)risk=lanes.laneRiskStep(risk,-sign*2.2,-sign*2.2,speed/60,1/60).risk;assert.equal(risk,0);}
let risk=.8;for(let i=0;i<600;i++)risk=lanes.laneRiskStep(risk,0,0,0,1/60).risk;assert.equal(risk,.8,'stopping on centre cannot reset exposure');
for(let i=0;i<120;i++)risk=lanes.laneRiskStep(risk,2.2,2.2,20/60,1/60).risk;assert.equal(risk,0,'safe lane recovery');
for(const sign of [-1,1]){let x=sign*2.2,v=0,steer=0,speed=20,cruise=20,pressure=0,risk=0,phase=0;const p=handling.bikeProfiles[0];for(let i=0;i<600&&risk<1;i++){if(phase===0&&sign*x<.8)phase=1;const input=phase===0?-sign:0;const drive=handling.driveStep(speed,cruise,pressure,false,phase===1,false,p,1,1/60);const turn=handling.steeringStep(steer,v,input,drive.speed,1,1,1/60);risk=lanes.laneRiskStep(risk,x,x+turn.delta,(speed+drive.speed)/120,1/60).risk;x+=turn.delta;v=turn.velocity;steer=turn.steer;({speed,cruise,pressure}=drive);}assert.equal(risk,1,'centre throttle exploit must terminate');assert.equal(lanes.laneZone(x),'centre');}
console.log('Lane discipline regressions passed: centre/shoulder camping, normal crossings, stopped exposure, recovery, and held throttle from both sides.');

assert.equal(contact(0,10,1.2,1.2,5,5,3,1.8,.9,1.4),true,'swept moving vehicle hitbox');
assert.equal(contact(0,10,-2,-2,5,5,2,1.8,.9,1.6),false,'clear opposite lane');
const invalid=p.freshProgress();const invalidBefore=JSON.stringify(invalid);assert.equal(p.awardRide(invalid,{...ride,result:'violation',distance:100000},'2026-12-09').xp,0);assert.equal(JSON.stringify(invalid),invalidBefore);
// Exercise actual lane-risk, vehicle movement, swept collisions and held throttle
// at every fixed position, including the old gaps beside cars and motorcycles.
const runFixed=new Function(pre+slice('const bikeProfiles=','const bike=new T.Group()')+trafficSource+`
const slope=()=>0,skyU={storm:{value:0}};
const cars=Array.from({length:14},(_,i)=>({dir:i%2?-1:1,kind:['car','truck','car','bus','motorcycle','car','motorcycle'][i%7],halfL:[1.8,2.75,1.8,4,1.05,1.8,1.05][i%7],halfW:[.9,1.05,.9,1.125,.36,.9,.36][i%7],tail:{},g:{}}));
let mode,trafficSide,distance,lateral,hitCooldown,passes,nearMisses,speed,ended;
const toast=()=>{},rewardEvent=()=>{},breakCombo=()=>{},impactSound=()=>{},endRide=()=>{ended='collision'};
return function(x,side,rideMode,bike){mode=rideMode;trafficSide=side;distance=0;lateral=x;hitCooldown=0;passes=nearMisses=0;speed=20;ended='';let cruise=20,pressure=0,risk=0,crossing=newLaneCrossing();resetTraffic();
 for(let i=0;i<1800&&!ended;i++){const dt=1/60,prev=distance,old=speed;({speed,cruise,pressure}=driveStep(speed,cruise,pressure,false,true,false,bikeProfiles[bike],1,dt));distance+=(old+speed)*dt/2;
 risk=laneRiskStep(risk,x,x,distance-prev,dt,crossing).risk;if(risk>=1){ended='violation';break;}moveTraffic(dt,prev,x,laneZone(x)==='lane'&&risk<.4);}
 return {ended,distance};};`)();
let fixedCases=0,physical=0,violations=0,worst=0;
for(const mode of ['survival','rush','night'])for(const side of [-1,1])for(const bike of [0,1,2,3])for(let i=-96;i<=96;i++){const x=i/20;const result=runFixed(x,side,mode,bike);assert.ok(result.ended,'Unblocked position '+JSON.stringify({x,side,mode,bike,result}));if(result.ended==='collision')physical++;else violations++;worst=Math.max(worst,result.distance);fixedCases++;}
console.log('Fixed-position throttle sweep passed: '+fixedCases+' cases, '+physical+' physical collisions, '+violations+' lane violations, max '+worst.toFixed(1)+' m.');

// Exercise a full passing maneuver with real steering, acceleration, moving
// traffic, swept collisions and the same lane transition state as gameplay.
const runPass=new Function(pre+slice('const bikeProfiles=','const bike=new T.Group()')+trafficSource+`
const slope=()=>0,skyU={storm:{value:0}};
const cars=Array.from({length:14},(_,i)=>({dir:i%2?-1:1,kind:['car','truck','car','bus','motorcycle','car','motorcycle'][i%7],halfL:[1.8,2.75,1.8,4,1.05,1.8,1.05][i%7],halfW:[.9,1.05,.9,1.125,.36,.9,.36][i%7],tail:{},g:{}}));
let mode,trafficSide,distance,lateral,hitCooldown,passes,nearMisses,speed,ended;
const toast=()=>{},rewardEvent=()=>{},breakCombo=()=>{},impactSound=()=>{},endRide=reason=>{ended=reason};
return function(side,rideMode,bike,storm){mode=rideMode;trafficSide=side;distance=0;lateral=side*2.2;hitCooldown=0;passes=0;nearMisses=0;speed=20;ended='';skyU.storm.value=storm;const grip=1-storm*.32,p=bikeProfiles[bike],crossing=newLaneCrossing();let cruise=20,pressure=0,risk=0,v=0,steer=0,stage=0,peak=0;resetTraffic();
 for(let i=0;i<1500&&!ended;i++){const dt=1/60,prev=distance,old=speed,l0=lateral;
 if(stage===0&&side*lateral<=-1.9)stage=1;
 if(stage===1&&passes>0)stage=2;
 if(stage===2&&side*lateral>=1.9)stage=3;
 const input=stage===0?-side:stage===2?side:0;
 ({speed,cruise,pressure}=driveStep(speed,cruise,pressure,false,true,false,p,grip,dt));
 const turn=steeringStep(steer,v,input,speed,p.handling,grip,dt);lateral+=turn.delta;v=turn.velocity;steer=turn.steer;distance+=(old+speed)*dt/2;
 risk=laneRiskStep(risk,l0,lateral,distance-prev,dt,crossing).risk;peak=Math.max(peak,risk);if(risk>=1){ended='violation';break;}
 moveTraffic(dt,prev,l0,laneZone(lateral)==='lane'&&laneZone(l0)==='lane'&&risk<.4);
 if(stage===3&&Math.abs(v)<.01&&laneZone(lateral)==='lane')return {ok:!ended,ended,distance,time:i/60,passes,peak,offset:lateral};
 }
 return {ok:false,ended,stage,distance,lateral,passes,peak};};`)();
let passingCases=0;
for(const mode of ['survival','rush','night'])for(const side of [-1,1])for(const bike of [0,1,2,3])for(const storm of [0,1]){const result=runPass(side,mode,bike,storm);assert.ok(result.ok&&result.passes>0&&side*result.offset>1.35,'Passing failed '+JSON.stringify({mode,side,bike,storm,result}));passingCases++;}
console.log('Complete overtake and return passed: '+passingCases+' mode/bike/side/weather combinations.');
const crossingTests=load(slice('function laneZone(','function approach('),'{newLaneCrossing,laneRiskStep}');
let state=crossingTests.newLaneCrossing(),exposure=0;
for(let i=0;i<120;i++){const a=2.2-2.2*i/120,b=2.2-2.2*(i+1)/120;exposure=crossingTests.laneRiskStep(exposure,a,b,40/60,1/60,state).risk;}
for(let i=0;i<200&&exposure<1;i++)exposure=crossingTests.laneRiskStep(exposure,0,0,40/60,1/60,state).risk;
assert.equal(exposure,1,'crossing credit cannot make a centre-line hold safe');
state=crossingTests.newLaneCrossing();exposure=0;
for(let i=0;i<600&&exposure<1;i++){const a=i%2===0?.1:-.1,b=-a;exposure=crossingTests.laneRiskStep(exposure,a,b,40/60,1/60,state).risk;}
assert.equal(exposure,1,'oscillation in centre cannot reset exposure');
console.log('Crossing-credit abuse checks passed.');
