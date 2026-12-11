/* Run with node tests/route.cjs from repository workspace, or pass a path to game.js.
 * This VM only observes game state. All movement, combat and interaction use
 * the same public keyboard methods and 60 Hz updates as the real title. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(process.argv.slice(2).find(a=>!a.startsWith('--')) || path.join(__dirname, '../site/game.js'), 'utf8');
const injected = src.replace('window.Adventure=', 'window.observe=()=>({g:G,prompt:prompt()});window.Adventure=');
assert.notEqual(src, injected, 'Simulation hook for isolated test not found');
const result = { writes: [], cues: {}, endings: [] };
const store = {
  window:{}, document:{getElementById(){return {}}}, Music:{
    play(name){result.cues[name]=(result.cues[name] || 0)+1;}, scene(name){result.scene=name;}
  },
  Grove:{
    prefs:{quality:1,shake:1}, width:1280, notify(){},
    save(data,pair){assert.equal(pair,false); result.writes.push(structuredClone(data));},
    finish(count){result.endings.push(count);}
  },
  Coop:{send(){},connected:false}
};
vm.runInNewContext(injected, store, {filename:'game.js'});
const {Adventure:game,observe} = store.window;
const G = () => observe().g, P = () => G().me, latest = () => result.writes.at(-1);
const left='ArrowLeft', right='ArrowRight', jump='Space', ring='KeyJ', use='KeyE';
const codeSet=[left,right,jump,ring,use,'ShiftLeft'];
let frame = 0, furthest = 0, expectFall=false;
const log = (...args) => console.log((frame/60).toFixed(2).padStart(6),'s',...args);
function status() {
  const {g,prompt} = observe(), p=g.me;
  return JSON.stringify({zone:g.zone,x:Math.round(p.x),y:Math.round(p.y),vx:p.vx,vy:p.vy,ground:p.ground,hearts:p.hp,respawn:g.respawn,cp:g.cp,locks:g.locks,prompt});
}
function step(...keys){
  if(frame++ > 60*420)throw Error('Timeout '+status());
  for(const code of codeSet)game.key(code,keys.includes(code));
  game.update(1/60,false);
  furthest=Math.max(furthest,P().x);
  if(!expectFall && (G().respawn||P().hp<5))throw Error('Unexpected damage '+status());
}
function idle(frames=1) {for(let i=0;i<frames;i++)step();}
function tap(code){step(code);step();}
function allow(n,command,until){
  for(let i=0;i<n&&!until();i++)command(i);
  assert.ok(until(),'Action timed out. '+status());
}
function settle(){
  allow(120,()=>step(),()=>P().ground && !P().vx);
}
function move(x){
  const dir=x>P().x?1:-1;
  allow(350,()=>step(dir<0?left:right),()=>dir*(x-P().x)<=11);
  settle();
  assert.ok(Math.abs(P().x-x)<=26,'Imprecise walk. '+status());
}
function leap(x,y,options={}){
  assert.ok(P().ground,'Jump must start on solid ground '+status());
  const start = P().x, baseline=P().y;
  const dir=x>start?1:-1;
  let top=baseline, land;
  for(let i=0;i<120;i++){
    const keys=[];
    if(dir*(x-P().x)>(P().ground?10:28))keys.push(dir<0?left:right);
    if(i<(options.hold??32))keys.push(jump);
    if(i===options.dash)keys.push('ShiftLeft');
    if(options.fight!=null){
      const f=G().foes[options.fight];
      if(f.hp&&!P().cool&&!P().dash&&Math.abs(f.x-P().x)<113&&Math.abs(f.y-P().y+9)<86)keys.push(ring);
    }
    step(...keys);top=Math.min(P().y,top);
    if(P().ground){land=P().x;break;}
  }
  settle();
  log('Jump',Math.round(start),'→',Math.round(land),'y='+P().y,'rise='+Math.round(baseline-top));
  assert.equal(P().y,y,'Expected landing at y='+y+'. '+status());
  return baseline-top;
}
function talk(who){
  assert.ok(G().speaking,'No dialogue '+status());
  assert.equal(G().speaking.speaker,who);
  let i=0;
  while(G().speaking && ++i<8)tap(use);
  assert.equal(G().speaking,null);
  return i;
}
function interact(x,pattern){
  move(x);
  assert.match(observe().prompt,pattern);
  tap(use);
}
function save(x,index){
  interact(x,/checkpoint|Rest at bell/i);
  assert.equal(G().cp,index);
  assert.equal(latest().cp,index);
  assert.equal(latest().z,G().zone);
  log('Saved checkpoint',index);
}
function memory(x,bit){
  interact(x,/memory/i);
  talk('An oak memory');
  assert.ok(G().mem&bit);
  assert.ok(latest().mem&bit);
  log('Read hidden memory',bit);
}
function fight(i){
  const f=G().foes[i], first=f.hp;
  let swings=0;
  const hurt=result.cues.hurt;
  allow(300,()=>{
    if(!P().cool&&Math.abs(f.x-P().x)<=104&&Math.abs(f.y-P().y+9)<88){step(ring);swings++;}
    else if(f.x-P().x>92)step(right);
    else if(f.x-P().x<-92)step(left);
    else step();
  },()=>f.hp===0);
  settle();
  assert.equal(swings,first,'More swings than expected '+status());
  assert.equal(result.cues.hurt,hurt,'Foe made contact');
  log('Defeated',f.kind,i,'with',swings,'rings');
}
function testRespawn(){
  const cp=P().x,y=P().y;
  expectFall=true;
  allow(180,()=>step(right),()=>G().respawn>0);
  allow(60,()=>step(),()=>!G().respawn);
  expectFall=false;
  assert.equal(P().x,G().area.shrines[G().cp][0]);
  assert.equal(P().y,y);
  assert.ok(Math.abs(P().x-cp)<14);
  assert.equal(P().hp,5);
  log('Respawned at first checkpoint after a fall');
}
function flowers(){
  const {arch,locks} = G().area;
  interact(arch[0],/Listen at the arch/i);
  talk('The old stones');
  assert.equal(G().transition,0);
  for(const i of [1,0]){
    move(locks[i][0]);tap(ring);
    assert.ok(G().locks&(1<<i));
    assert.equal(latest().locks,G().locks);
  }
  assert.equal(G().locks,3);
  log('Both flower locks open');
}
function portal(){
  assert.equal(G().collected[G().zone],(1<<G().area.beads.length)-1,'Missed sunseeds before portal');
  move(G().area.arch[0]);
  assert.match(observe().prompt,/Enter the arch/i);
  step(use);
  assert.ok(G().transition>0,'No transition '+status());
  log('Portal entered at',P().x,'with',G().total,'sunseeds.');
}
function reload(){
  const snap=structuredClone(latest());
  game.stop();
  game.start(snap,'solo');
  assert.deepEqual(latest(),snap);
  assert.equal(P().x,G().area.shrines[G().cp][0]);
  log('Reload restored',snap);
}
function tutorial(){
  game.start(null,'solo');
  assert.equal(G().zone,0);
  assert.match(observe().prompt,/Move/);
  const short=leap(P().x,548,{hold:1});
  const tall=leap(P().x,548);
  assert.ok(tall>short+60);
  move(570);leap(805,463);
  move(975);leap(1170,520,{hold:1});
  interact(1270,/Speak to Tallow/);assert.equal(talk('Tallow'),3);
  save(1740,0);testRespawn();
  move(1840);leap(2070,520,{hold:4});
  fight(0);
  move(2710);leap(2950,436);
  move(3110);leap(3080,298);
  move(3040);leap(2810,209);
  memory(2765,1);
  move(3160);
  assert.equal(P().y,298);
  move(3190);leap(3480,530);
  const [briarLeft,briarRight,briarHeight]=G().area.thorns[0];
  move(briarLeft-35);leap(briarRight+60,briarHeight,{hold:8});
  fight(1);
  move(4245);leap(4490,430);
  move(4590);leap(4820,347,{hold:8});
  move(4850);leap(5095,440,{hold:1});
  fight(2);
  move(5445);leap(5680,510,{hold:1});
  save(5740,1);
  flowers();
  reload();
  assert.ok(G().mem&1);
  assert.equal(G().locks,3);
  portal();
}
function transition(zone){
  allow(100,()=>step(),()=>G().zone===zone);
  assert.equal(latest().z,zone);
  assert.equal(G().cp,-1);
  assert.equal(G().locks,0);
  assert.equal(P().x,G().area.spawn[0]);
  log('Reached',G().area.name);
}
function rainvault(){
  transition(1);
  assert.match(observe().prompt,/Dash/i);
  expectFall=true;
  move(485);step(right,jump);
  allow(140,()=>step(right,jump),()=>G().respawn>0);
  allow(60,()=>step(),()=>!G().respawn);
  assert.equal(P().x,G().area.spawn[0]);
  expectFall=false;
  log('Recovered after falling short without Windstep');
  move(485);leap(968,495,{dash:23});
  interact(1160,/Speak to Tallow/);assert.equal(talk('Tallow'),3);
  move(1420);leap(1580,402,{fight:0,hold:11});
  fight(0);
  move(1680);leap(1700,253);
  move(1641);leap(1375,217,{hold:13});
  memory(1315,2);
  move(1400);leap(1680,253);
  move(1730);leap(2060,511,{hold:1});
  save(2240,0);
  move(2390);leap(2635,511);
  move(2705);leap(2890,416,{fight:1});
  fight(1);
  move(3110);leap(3295,330,{hold:8});
  // Intentionally miss the first flower and recover from the low shelf.
  move(3730);assert.equal(P().y,480);
  assert.match(observe().prompt,/flower|left/);
  move(3650);leap(3560,330);
  move(3460);tap(ring);
  assert.equal(G().locks,1);
  assert.equal(latest().locks,1);
  move(3560);leap(4015,350,{dash:23,fight:2});
  fight(2);
  move(4255);leap(4510,514);
  save(4610,1);
  // Return from the second bell by deliberately taking the two lower shelves.
  // This path must stay reachable even if the player skipped the first flower.
  move(4448);leap(4190,502,{hold:8});
  move(4040);leap(3780,480);
  leap(3560,330);
  log('Returned to the high flower from the far checkpoint via both low shelves');
  move(3580);leap(4015,350,{dash:13});
  move(4255);leap(4510,514);
  move(4785);leap(5035,514);
  move(5060);leap(5260,506,{fight:3,hold:6});
  fight(3);
  move(5650);tap(ring);
  assert.equal(G().locks,3);
  assert.equal(latest().locks,3);
  portal();
}
function belfry(){
  transition(2);
  const boss=G().foes[0];
  save(340,0);
  idle(160);assert.equal(boss.mode,'patrol');
  assert.equal(boss.hp,9);
  move(502);
  const dodgeStart=frame;
  let stages=[],prev,swings=0;
  allow(60*40,()=>{
    if(prev!==boss.mode){
      stages.push({from:frame-dodgeStart,mode:boss.mode,hp:boss.hp,x:Math.round(boss.x)});
      prev=boss.mode;
    }
    if(boss.mode==='rest'&&!P().cool&&Math.abs(P().x-boss.x)<=158){
      step(ring);swings++;
    } else step();
  },()=>boss.hp===0);
  log('Warden phases',stages);
  assert.equal(swings,9);
  assert.deepEqual(stages.slice(0,4).map(s=>s.mode),['patrol','windup','charge','rest']);
  assert.ok(stages[2].from-stages[1].from>=60,'First warning under one second');
  assert.ok(stages.some((s,i)=>s.mode==='charge'&&s.hp<=4&&s.from-stages[i-1].from>=45),'Missing second phase warning');
  assert.equal(latest().warden,true);
  reload();
  assert.equal(G().foes[0].hp,0,'Warden revived after a pre-ending reload');
  assert.equal(G().done,false);
  move(700);leap(855,382);
  move(912);leap(1170,334);
  move(1320);leap(1610,386);
  move(1760);leap(1930,247);
  memory(1910,4);
  assert.equal(G().total,40,'Expected all 40 sunseeds');
  interact(2040,/Ring for dawn/);
  assert.equal(result.scene,'end');
  assert.equal(G().done,true);
  assert.equal(latest().done,true);
  assert.deepEqual(result.endings,[3]);
  assert.equal(latest().mem,7);
  reload();
  assert.ok(G().done);
  assert.equal(G().foes[0].hp,0);
  assert.equal(latest().total,40);
  log('All 40 sunseeds and 3 memories found, ending persisted');
}
try {
  tutorial();
  if(!process.argv.includes('--tutorial')){
    rainvault();
    belfry();
  }
  console.log('PASS', {seconds:frame/60,saves:result.writes.length,furthest,cues:result.cues});
} catch(err){
  console.error('FAIL at frame',frame,status());
  throw err;
}

