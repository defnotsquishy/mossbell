'use strict';
/* Simulation coordinates are in a 720-high world. Actors are positioned at their feet. */
(() => {
const regions = [
 {
  name:'The Lime Oak Forest',end:6710,spawn:[278,548],arch:[6510,510],
  ledges:[[-360,650,548],[716,997,463],[1090,1910,520],[1995,2780,520],
    [2870,3260,436],[3410,4300,530],[4410,4640,430],[4730,4940,347],[5050,5500,440],[5620,7040,510],
    [3000,3210,298],[2670,2900,209]],
  shrines:[[1740,520],[5740,510]],thorns:[[3670,3790,530]],
  locks:[[5970,510],[6260,510]],memory:[2765,209],
  kin:[1270,520],words:['Pip! Do you hear it? Even the rain has gone quiet.','The old oak used to ring at dawn. Then the Warden buried its voice beneath the roots.','Wake the wayside bells. They’ll remember your steps.'],
  story:'A drawing of the Warden carrying sleeping mice above a flood. He was our ferryman once.',
  foes:[['beetle',2400,520,2215,2685,2],['beetle',3980,530,3910,4205,2],['beetle',5300,440,5160,5400,2]],
  beads:[[500,502],[715,400],[815,398],[995,389],[1100,445],[1950,405],[2830,369],[3110,386],[3090,246],[2940,183],[3730,396],[4350,365],[4690,295],[4980,305],[5590,367]]
 },
 {
  name:'The Rainvault',end:6170,spawn:[155,520],arch:[5980,506],
  ledges:[[-360,548,520],[887,1430,495],[1570,1820,402],[1980,2760,511],
   [2880,3120,416],[3250,3640,330],[3980,4320,350],[4450,5110,514],[5240,6440,506],
   [1650,1880,253],[1240,1430,217],[3520,3820,480],[4020,4250,502]],
  shrines:[[2240,511],[4610,514]],thorns:[[2450,2580,511],[4840,4980,514]],
  locks:[[3460,330],[5650,506]],memory:[1315,217],
  kin:[1160,495],words:['That wind at your heels is the west bell’s gift. Try it halfway through a jump.',
  'The Warden hushed the dawn so the hollows could sleep through the flood. He never told them the water had gone.',
  'Look for two flowers. One grows high over the lake. The other waits by the far arch.'],
  story:'A brass plaque reads, “A bell is a promise. When it rings, I will take you home.” Signed with the mark of a stag beetle.',
  foes:[['wasp',1760,340,1590,1890,2],['beetle',2980,416,2940,3065,2],['wasp',4175,290,3995,4320,2],['beetle',5410,506,5330,5530,3]],
  beads:[[490,421],[620,333],[732,333],[845,333],[958,414],[1505,368],[1760,207],[1560,138],
    [1925,352],[2510,353],[2800,375],[3200,288],[3690,192],[3870,192],[3650,442],[4150,459],[4390,352],[4900,367],[5165,386]]
 },
 {
  name:'The Amber Belfry',end:2220,spawn:[130,530],arch:[2040,530],
  ledges:[[-400,810,530],[803,1630,530],[1623,2600,530],[735,950,382],[1150,1350,334],[1580,1800,386],[1810,2010,247]],
  shrines:[[340,530]],thorns:[],locks:[],memory:[1910,247],
  story:'A letter to Pip. “I knew you would hear the silence. I have kept our boat ready, just in case.”',
  foes:[['boss',1510,530,605,1840,9]],beads:[[810,328],[905,314],[1190,275],[1290,275],[1650,318],[1760,323]]
 }
];
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),near=(a,b,d)=>Math.abs(a-b)<d;
const bit=n=>1<<n;
let G,keys=new Set(),taps=new Set(),role='solo',paired=false,ready,guestWaiting=false, sending=0;
const P=()=>G.me, R=()=>G.area;
const key=(code,down)=>{if(down){if(!keys.has(code))taps.add(code);keys.add(code)}else keys.delete(code)};
function clearKeys(){keys.clear();taps.clear()}
const held=(...codes)=>codes.some(k=>keys.has(k)), pressed=(...codes)=>codes.some(k=>taps.has(k));
function mouse(x,y,alt=false){
 return {x,y,vx:0,vy:0,dir:1,pose:'idle',hp:5,ground:true,grace:.095,buffer:0,inv:0,hurt:0,land:0,swing:0,cool:0,dash:0,dashWait:0,canDash:true,steps:0,alt};
}
function enterRegion(n,cp=-1,locks=0,done=false){
 const a=regions[n];
 const [x,y]=a.shrines[cp]||a.spawn;
 const t=G?.t||0,mem=G?.mem||0,total=G?.total||0,collected=G?.collected||[0,0,0];
 const foes=a.foes.map(([kind,x,y,lo,hi,hp])=>({kind,x,y,lo,hi,hp,max:hp,dir:-1,restY:y,flash:0,phase:0,mode:'patrol',cool:1.6}));
 G={area:a,zone:n,t,me:mouse(x+(role==='guest'?46:0),y,role==='guest'),other:null,cam:0,cp,mem,total,collected,
    locks,foes,done,fx:[],shake:0,banner:3.8,toast:'',toastT:0,speaking:null,shade:1,
    remotePause:false,paused:false,respawn:0,sceneT:0,transition:0,focus:0,hasTalked:false,hadJump:false,hadRing:false};
 if(done&&n===2)foes.forEach(f=>f.hp=0);
 G.cam=camTarget();clearKeys();Music.scene(done?'end':['forest','cavern','boss'][n]);
 if(n===1&&cp<0)notice('Windstep learned  ·  Dash once per jump',4.4);
 document.getElementById('wind').hidden=!n;
}
function start(save,mode){
 role=mode;paired=mode!=='solo';G=null;sending=0;guestWaiting=mode==='guest';
 if(!save||save.v!==1||!regions[save.z])save={z:0,cp:-1};
 enterRegion(save.z,save.cp,save.locks||0,!!save.done);
 if(G.zone===2&&save.warden)G.foes[0].hp=0;
 G.mem=save.mem||0;G.total=save.total||0;G.collected=save.collected||[0,0,0];
 persist();
}
function persist(){
 if(role==='guest'||paired==='lost'||!G)return;
 Grove.save({v:1,z:G.zone,cp:G.cp,mem:G.mem,locks:G.locks,total:G.total,collected:G.collected,done:G.done,warden:G.zone===2&&open()},paired);
}
function camTarget(){
 const w=Grove.width;
 return clamp(P().x-w*.405+P().vx*.14,0,Math.max(0,R().end-w))
}
function notice(text,secs=2.7){G.toast=text;G.toastT=secs}
function burst(x,y,color='#ffe691',n=12,power=140){
 const count=Math.ceil(n*[.37,.62,1,1.3][Grove.prefs.quality]);
 for(let i=0;i<count;i++){
  const a=Math.random()*6.283,v=(.28+Math.random()*.72)*power;
  G.fx.push({x,y,color,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.31*power,life:.34+Math.random()*.42,r:1+Math.random()*3});
 }
}
function checkpoint(p=G.cp){return R().shrines[p]||R().spawn}
function respawn(){
 const [x,y]=checkpoint();
 G.me=mouse(x+(role==='guest'?44:0),y,role==='guest');G.me.inv=1.1;
 G.cam=camTarget();G.respawn=0;G.speaking=null;G.shade=.9;clearKeys();
 burst(P().x,y-22);notice(G.cp<0?'Back at the start of the path':'The bell calls you back',1.45);
}
function damage(dir,fall=false){
 let p=P();if(G.respawn||G.done)return;
 if(fall){
   p.hp--;G.respawn=.44;Music.play('hurt');return
 }
 if(p.inv>0||p.dash>0)return;
 p.hp--;p.inv=1.34;p.hurt=.23;p.swing=0;p.vy=-320;p.ground=false;p.vx=dir*333;
 G.shake=7;burst(p.x,p.y-28,'#ff9272',13);Music.play('hurt');
 if(p.hp<=0)G.respawn=.65
}
function open(){
 return G.zone===2?G.foes[0].hp<=0:G.locks===3
}
function closeTo(p,[x,y],r=82){return near(x,p.x,r)&&near(y,p.y,86)}
function target(p){
 const a=R();
 if(a.kin&&closeTo(p,a.kin,104))return ['talk',0,'Speak to Tallow'];
 const i=a.shrines.findIndex(o=>closeTo(p,o,91));if(i>=0)return ['save',i,i===G.cp?'Rest at bell':'Wake checkpoint'];
 if(!(G.mem&bit(G.zone))&&closeTo(p,a.memory))return ['memory',0,'Read a memory'];
 if(closeTo(p,a.arch,96))return ['arch',0,open()?(G.zone===2?'Ring for dawn':'Enter the arch'):'Listen at the arch'];
 return null
}
function talk(lines,speaker='Tallow'){
 G.speaking={lines,index:0,speaker};Music.play('dialog')
}
function interact(){
 if(G.speaking){
  if(++G.speaking.index>=G.speaking.lines.length)G.speaking=null;
  else Music.play('dialog');
  return
 }
 const res=target(P());if(!res)return;
 const [what,i]=res;
 if(what==='talk'){G.hasTalked=true;talk(R().words);return}
 if(what==='memory'){talk([R().story],'An oak memory')}
 if(what==='arch'&&!open()){talk([G.zone===2?'The Warden guards the last bell. Ring close to him when he stops to rest.':role==='solo'?'Two flowers guard this arch. Sound your bell beside each one.':'Each traveller must ring a different flower. Listen for your friend’s reply.'],'The old stones');return}
 action(what,i)
}
function action(what,i=0){
 if(role==='guest'){sendAction(what,i);return}
 resolveAction(what,i,P())
}
function resolveAction(what,i,p){
 const a=R();
 if(what==='save'&&a.shrines[i]&&closeTo(p,a.shrines[i],120)){
   G.cp=i;G.rests=(G.rests||0)+1;P().hp=5;Music.play('save');burst(...[a.shrines[i][0],a.shrines[i][1]-80],'#ffde63',35,230);
   notice(role==='solo'?'Checkpoint saved':'Shared checkpoint saved');persist();
 }
 if(what==='memory'&&!(G.mem&bit(G.zone))&&closeTo(p,a.memory,114)){
  G.mem|=bit(G.zone);burst(a.memory[0],a.memory[1]-36);Music.play('chime');persist()
 }
 if(what==='arch'&&open()&&closeTo(p,a.arch,119)&&!G.transition){
  if(role!=='solo'&&(!G.other||!closeTo(p.alt?P():G.other,a.arch,195))){notice('Bring both travellers to the arch');return}
  if(G.zone===2){finish();return}
  G.transition=1.05;Music.play('gate')
 }
 if(what==='bead'&&a.beads[i]&&!(G.collected[G.zone]&bit(i))&&closeTo(p,a.beads[i],90)){
  G.collected[G.zone]|=bit(i);G.total++;
  burst(...a.beads[i],'#ffef9d',7,80);
  if(G.total%6===0){P().hp=Math.min(5,P().hp+1);notice('Six sunseeds  ·  A heart restored',1.6)}
  Music.play('chime')
 }
 if(what==='swing'){
  for(const e of G.foes){
   const boss=e.kind==='boss';
   if(e.hp<=0||e.flash>.06||!near(e.x,p.x,boss?168:121)||!near(e.y-(boss?64:23),p.y-32,boss?105:93))continue;
   if(boss&&e.mode!=='rest'){if(!p.alt)notice('Wait for the Warden to rest',1);continue}
   e.hp--;e.flash=.20;G.shake=boss?6:3;Music.play('hit');
   if(!boss)e.x=clamp(e.x+Math.sign(e.x-p.x)*30,e.lo,e.hi);
   burst(e.x,e.y-30,'#ffbc5b',e.hp>0?12:33,199);
   if(e.hp===0&&boss){notice('The Warden bows. Ring for dawn.',4);Music.play('gate');persist()}
  }
  for(let j=0;j<a.locks.length;j++){
    if((G.locks&bit(j))||!closeTo(p,a.locks[j],126))continue;
    if(role!=='solo'&&j!==Number(p.alt)){if(!p.alt)notice('The blue flower answers to Rue.');continue}
    G.locks|=bit(j);const [x,y]=a.locks[j];burst(x,y-66,'#ffe56b',30,180);
    Music.play(open()?'gate':'save');notice(open()?'The arch awakens':'One flower answers');persist()
  }
 }
}
function finish(){
 const first=!G.done;G.done=true;G.shake=3;Music.scene('end');Music.play('win');
 if(first){burst(P().x,P().y-60,'#ffefa8',90,300);persist()}
 Grove.finish([1,2,4].filter(n=>n&G.mem).length);
}
function physics(dt){
 const p=P(),a=R(),prevY=p.y;
 for(const k of ['dashWait','cool','hurt','swing','dash','land','buffer','grace','inv'])p[k]=Math.max(0,p[k]-dt);
 const using=pressed('KeyE','Enter');
 if(using||(G.speaking&&pressed('Space','KeyJ','KeyX'))){interact();return}
 if(G.speaking||G.transition)return;
 const dir=Number(held('ArrowRight','KeyD'))-Number(held('ArrowLeft','KeyA'));
 const jump=['Space','KeyW','ArrowUp'];
 if(pressed(...jump))p.buffer=.13;
 if(p.ground){p.grace=.105;p.canDash=true}
 if(!p.hurt){
  if(!p.dash){
   if(dir)p.dir=dir;
   const accel=(dir?(p.ground?3300:2160):p.ground?4060:1820)*dt;
   p.vx+=clamp(dir*342-p.vx,-accel,accel);
  }
  if(p.buffer&&p.grace){
   p.buffer=p.grace=0;p.vy=-792;p.ground=false;p.dash=0;p.land=0;G.hadJump=true;
   burst(p.x,p.y-3,'#c3e797',6,87);Music.play('jump')
  }
  if(G.zone>0&&pressed('ShiftLeft','ShiftRight','KeyK')&&p.canDash&&!p.dashWait){
   p.dash=.185;p.dashWait=.52;p.canDash=false;p.vx=p.dir*904;p.vy=0;Music.play('dash');
  }
  if(pressed('KeyJ','KeyX')&&!p.cool&&!p.dash){
   p.swing=.277;p.cool=.37;G.hadRing=true;Music.play('swing');action('swing')
  }
 }
 if(!p.dash){
   p.vy=Math.min(990,p.vy+dt*(p.vy<0&&!held(...jump)?3650:1790))
 }else if(Math.floor(G.t*60)%2===0)burst(p.x,p.y-28,'#a7fbe6',3,80);
 p.x=clamp(p.x+p.vx*dt,35,a.end-32);p.y+=p.vy*dt;
 const was=p.ground;p.ground=false;
 for(const [l,r,y] of a.ledges){
  if(p.x>=l-12&&p.x<=r+12&&prevY<=y+.1&&p.y>=y&&p.vy>=0){
   if(!was&&p.vy>230){p.land=.09;Music.play('land');burst(p.x,y,'#b9d879',6,83)}
   p.y=y;p.vy=0;p.ground=true;break;
  }
 }
 if(p.y>655)damage(0,true);
 for(const [l,r,y] of a.thorns)if(p.x>l+6&&p.x<r-6&&p.y>y-42&&p.y<y+18)damage(p.x<(l+r)/2?-1:1);
 for(const f of G.foes){
   if(f.hp<=0||f.flash>0||G.speaking||f.mode==='rest')continue;
   const boss=f.kind==='boss';
   if(near(p.x,f.x,boss?80:33)&&near(p.y-29,f.y-(boss?61:23),boss?74:40))damage(p.x<f.x?-1:1)
 }
 if(!p.ground)p.steps=0;
 else if(Math.abs(p.vx)>150){p.steps+=dt;if(p.steps>.205){Music.play('step');p.steps=0}}
 p.pose=p.hurt?'hurt':p.dash?'dash':p.swing?'swing':p.land?'land':!p.ground?(p.vy<0?'jump':'fall'):Math.abs(p.vx)>38?'run':'idle';
 a.beads.forEach(([x,y],i)=>{
  if(!(G.collected[G.zone]&bit(i))&&near(p.x,x,27)&&near(p.y-32,y,45))action('bead',i)
 });
}
function enemies(dt){
 for(const f of G.foes){
   if(!f.hp)continue;
   f.flash=Math.max(0,f.flash-dt);
   if(f.kind==='boss'){warden(f,dt);continue}
   if(f.flash)continue;
   f.x+=f.dir*dt*(f.kind==='wasp'?108:68);
   if(f.x<=f.lo||f.x>=f.hi)f.dir*=-1;
   if(f.kind==='wasp')f.y=f.restY+Math.sin(G.t*3)*48
 }
}
function prompt(){
 const p=P(),x=p.x,a=R(),t=target(p);
 if(G.speaking||G.respawn||G.transition)return '';
 if(t)return '[E]  '+t[2];
 if(a.locks.some(o=>closeTo(p,o,130))&&!open())return role==='solo'?'[J]  Ring beside each flower':p.alt?'[J]  Ring the blue flower':'[J]  Ring the red flower';
 if(G.zone===0){
   if(x<406&&!G.hadJump)return '[A] [D]  Move      [Space]  Jump';
   if(x<1000)return '[Space]  Hold to jump higher';
   if(x<1520&&!G.hasTalked)return 'Meet the moth by the path';
   if(x<1830&&G.cp<0)return 'Ring the wayside bell to save';
   if(x>1860&&x<2750&&G.foes[0].hp)return '[J]  Ring to repel beetles';
   if(x>2770&&x<3310&&!(G.mem&1))return 'Look up  ·  A memory sleeps in the boughs';
   if(x>3310&&x<3710)return '[Space]  Leap over the red briars';
   if(x>5780&&!open())return 'Two bellflowers guard the arch'
 }
 if(G.zone===1&&x<1040)return '[Space]  Jump      [Shift]  Dash in midair';
 if(G.zone===1&&x>3600&&!(G.locks&1))return 'The red flower is on the high ledge to the left';
 if(G.zone===1&&x>3510&&x<4330&&p.y>452)return 'Jump back to the steps on the left';
 if(G.zone===2&&!open()&&x<620)return 'Dodge the charge  ·  Ring while he rests';
 if(x>a.arch[0]-255&&open())return role==='solo'?'[E]  Pass through the arch':'Meet at the arch';
 return ''
}
function update(dt,paused){
 if(!G)return;
 G.paused=paused;network(dt);
 if(paused||G.remotePause||guestWaiting){taps.clear();return}
 G.t+=dt;G.sceneT+=dt;
 G.banner=Math.max(0,G.banner-dt);G.toastT=Math.max(0,G.toastT-dt);
 G.shade=Math.max(0,G.shade-dt*1.9);G.shake=Math.max(0,G.shake-dt*29);
 if(G.other){let p=G.other;p.x+=(p.tx-p.x)*.34;p.y+=(p.ty-p.y)*.34;p.swing=Math.max(0,p.swing-dt)}
 if(G.transition){
   G.transition=Math.max(0,G.transition-dt);G.shade=1-G.transition;
   if(!G.transition&&role!=='guest'){enterRegion(G.zone+1);persist()}
 }else if(G.respawn){
   G.respawn-=dt;if(G.respawn<=0)respawn()
 }else{
   if(role!=='guest'&&(!G.speaking||paired))enemies(dt);
   physics(dt);
 }
 G.cam+=(camTarget()-G.cam)*(1-Math.exp(-6.1*dt));
 let i=0;for(const f of G.fx){f.life-=dt;if(f.life>0){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=285*dt;G.fx[i++]=f}}G.fx.length=i;
 taps.clear()
}
function prepare(){return ready??=Forest.load()}
function disconnect(){if(!G)return;if(role==='guest')paired='lost';role='solo';guestWaiting=false;G.remotePause=false;G.other=null}
window.Adventure={key,clearKeys,start,update,prepare,get ready(){return ready},render(c){Forest.paint(c,G,prompt(),guestWaiting)},retry:respawn,location:()=>R().name,disconnect,
  journal:()=>regions.map((a,i)=>[a.name,(G.mem&bit(i))?a.story:null]),
  receive(data){receive(data)},stop(){persist();G=null;role='solo';clearKeys()}};
// Ordered 20 Hz snapshots. Both travellers own their movement. Only the host
// resolves shared actions, runs the creatures, saves or changes the region.
const poses=['idle','run','jump','fall','land','swing','dash','hurt'];
const modes=['patrol','charge','rest','windup'];
const integer=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const tuple=(v,n)=>Array.isArray(v)&&v.length===n;
const ms=n=>Math.max(0,Math.round(n*1000));
function traveller(){
 const p=P();
 return [Math.round(p.x),Math.round(p.y),p.dir,poses.indexOf(p.pose),p.hp,ms(p.swing),ms(p.inv)];
}
function validTraveller(p,a){
 return tuple(p,7)&&integer(p[0],0,a.end)&&integer(p[1],-512,900)&&
  (p[2]===1||p[2]===-1)&&integer(p[3],0,poses.length-1)&&integer(p[4],0,5)&&
  integer(p[5],0,300)&&integer(p[6],0,2500)
}
function remote([x,y,dir,pose,hp,swing,inv]){
 const p=G.other??=mouse(x,y,role==='host');
 if(Math.abs(x-p.x)>240||Math.abs(y-p.y)>225){p.x=x;p.y=y}
 if(!p.swing&&swing&&near(P().x,x,500))Music.play('swing');
 Object.assign(p,{tx:x,ty:y,dir,pose:poses[pose],hp,swing:swing/1000,inv:inv/1000});
}
function network(dt){
 if(role==='solo'||guestWaiting||!Coop.connected)return;
 if(role==='guest'&&!G.paused&&!G.remotePause){
  for(const f of G.foes)if(f.glide>0){
   const step=Math.min(1,dt/f.glide);
   f.x+=(f.tx-f.x)*step;f.y+=(f.ty-f.y)*step;f.glide-=dt;
  }
 }
 sending-=dt;
 if(sending>.00001&&G.sentPause===G.paused)return;
 G.sentPause=G.paused;sending=G.paused?.2:.05;
 const s={z:G.zone,p:traveller(),b:G.paused};
 if(role==='host'){
  s.w=[G.cp,G.locks,G.mem,G.total,!!G.done,ms(G.transition),G.rests||0];
  s.c=G.collected;
  s.f=G.foes.map(e=>[Math.round(e.x),Math.round(e.y),e.dir,e.hp,ms(e.flash),modes.indexOf(e.mode),ms(e.cool)]);
 }
 Coop.send(s)
}
function sendAction(what,i){
 if(guestWaiting||!Coop.connected)return;
 if(what==='bead'){
  if(G.lastSeed===i&&G.t-G.seedTime<.25)return;
  G.lastSeed=i;G.seedTime=G.t;
 }
 if(what==='arch'&&(!G.other||!closeTo(G.other,R().arch,195)))notice('Bring both travellers to the arch');
 if(what==='swing'&&!(G.locks&1)&&R().locks[0]&&closeTo(P(),R().locks[0],126))notice('The red flower answers to Pip.');
 Coop.send({z:G.zone,a:what,i,p:traveller()})
}
function guestAction({a,i,p}){
 if(!['swing','bead','save','arch','memory'].includes(a)||!integer(i,0,30)||
    G.transition||G.paused||G.remotePause||!p[4])return;
 if(a==='swing'){
  if(G.t-G.lastSwing<.23)return;
  G.lastSwing=G.t;p[3]=poses.indexOf('swing');
 }
 remote(p);
 // Resolve at the position at button-down, independently of display easing.
 const actor={x:p[0],y:p[1],alt:true};
 const rests=G.rests||0;
 resolveAction(a,i,actor);
 if(a==='save'&&rests===(G.rests||0)&&R().shrines[i]&&closeTo(actor,R().shrines[i],120))G.rests=rests+1;
 sending=0
}
function validWorld({w,c,f},a){
 return tuple(w,7)&&integer(w[0],-1,a.shrines.length-1)&&integer(w[1],0,3)&&
  integer(w[2],0,7)&&integer(w[3],0,1000)&&typeof w[4]==='boolean'&&
  integer(w[5],0,1200)&&integer(w[6],0,1e7)&&tuple(c,3)&&
  c.every((n,i)=>integer(n,0,2**(regions[i]?.beads.length||0)-1))&&
  tuple(f,a.foes.length)&&f.every((v,i)=>tuple(v,7)&&integer(v[0],0,a.end)&&
   integer(v[1],-512,900)&&(v[2]===1||v[2]===-1)&&integer(v[3],0,a.foes[i][5])&&
   integer(v[4],0,1000)&&integer(v[5],0,modes.length-1)&&integer(v[6],0,60000))
}
function applyWorld({z,w,c,f},fresh){
 const [cp,locks,mem,total,done,gate,rests]=w;
 const a=R();
 if(!fresh){
  if(cp>=0&&(cp!==G.cp||rests!==(G.rests||0))){
   P().hp=5;Music.play('save');notice('Shared checkpoint saved');
   burst(a.shrines[cp][0],a.shrines[cp][1]-80,'#ffde63',35,230)
  }
  if(locks!==G.locks){
   a.locks.forEach(([x,y],i)=>{if((locks&~G.locks)&bit(i))burst(x,y-66,'#ffe56b',30,180)});
   Music.play(locks===3?'gate':'save');notice(locks===3?'The arch awakens':'One flower answers')
  }
  if((mem&~G.mem)&bit(z)){burst(a.memory[0],a.memory[1]-36);Music.play('chime')}
  if(total>G.total){
   a.beads.forEach(([x,y],i)=>{if((c[z]&~G.collected[z])&bit(i))burst(x,y,'#ffef9d',7,80)});
   const hearts=Math.floor(total/6)-Math.floor(G.total/6);
   if(hearts){P().hp=Math.min(5,P().hp+hearts);notice('Six sunseeds  ·  A heart restored',1.6)}
   Music.play('chime')
  }
  if(gate&&!G.transition)Music.play('gate')
 }
 Object.assign(G,{cp,locks,mem,total,rests,collected:c.slice(),transition:gate/1000});
 f.forEach(([x,y,dir,hp,flash,m,cool],i)=>{
  const e=G.foes[i],hit=!fresh&&hp<e.hp;
  if(hit){
   burst(x,y-30,'#ffbc5b',hp?12:33,199);G.shake=e.kind==='boss'?6:3;Music.play('hit');
   if(!hp&&e.kind==='boss'){notice('The Warden bows. Ring for dawn.',4);Music.play('gate')}
  }
  if(fresh||hit||Math.abs(e.x-x)>125){e.x=x;e.y=y}
  Object.assign(e,{tx:x,ty:y,glide:.05,dir,hp,flash:flash/1000,mode:modes[m],cool:cool/1000});
 });
 if(done&&!G.done)finish()
}
function receive(s){
 if(!G||role==='solo'||!s||!integer(s.z,0,regions.length-1)||!validTraveller(s.p,regions[s.z]))return;
 if(role==='host'){
  if(s.z!==G.zone)return;
  if(s.a!==undefined){guestAction(s);return}
 }else{
  if(typeof s.b!=='boolean'||!validWorld(s,regions[s.z])||s.z<G.zone||
    (!guestWaiting&&s.z>G.zone+1))return;
  const fresh=guestWaiting||s.z!==G.zone;
  if(fresh){
   const paused=G.paused;
   enterRegion(s.z,s.w[0],s.w[1],s.w[4]);
   G.paused=paused;guestWaiting=false;sending=0
  }
  applyWorld(s,fresh)
 }
 if(typeof s.b!=='boolean')return;
 G.remotePause=s.b;remote(s.p)
}

function warden(f,dt){
 const prey=G.other&&Math.abs(G.other.x-f.x)<Math.abs(P().x-f.x)?G.other:P();
 if(f.mode==='patrol'&&Math.max(P().x,G.other?.x||0)<485)return;
 f.cool-=dt;
 if(f.mode==='charge'){
  f.x=clamp(f.x+dt*f.dir*(f.hp<=4?580:490),f.lo,f.hi);
  if(f.x===f.lo||f.x===f.hi||f.cool<=0){
   f.mode='rest';f.cool=1.82;G.shake=7;burst(f.x,f.y,'#ffbc6b',24,197);Music.play('hit')
  }
 }else if(f.mode==='windup'){
  if(f.cool<=0){f.mode='charge';f.cool=1.87;Music.play('dash')}
 }else if(f.cool<=0){
  f.mode='windup';f.cool=f.hp<=4?.81:1.18;
  f.dir=f.x<=f.lo+30?1:f.x>=f.hi-30?-1:prey.x<f.x?-1:1;
  Music.play('swing')
 }
}
})();




