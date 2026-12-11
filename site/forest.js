'use strict';
/* Layered illustration and HUD. Only artwork in the current view is drawn. */
window.Forest=(()=>{
 const A={},TAU=Math.PI*2,cos=Math.cos,sin=Math.sin,min=Math.min,max=Math.max;
 let c,W,Q,T,G,B,cam,night;
 const gold='#ffdf83',cream='#fff8da',ink='#072822',aqua='#8df9ec';
 const rand=n=>{const z=Math.sin(n*93.35+10.2)*32455.23;return z-Math.floor(z)};
 const clamp=(x,a,b)=>min(b,max(a,x));
 const pathCache=new Map();
 function shape(d,fill,stroke,w=1){
    let p=pathCache.get(d);if(!p){p=new Path2D(d);pathCache.set(d,p)}
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
 }
 function oval(x,y,rx,ry,color,rot=0){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,TAU);c.fill()
 }
 function gradient(x1,y1,x2,y2,stops){
   const g=c.createLinearGradient(x1,y1,x2,y2);
   for(let i=0;i<stops.length;i+=2)g.addColorStop(stops[i],stops[i+1]);return g
 }
 function glow(x,y,r,col='#ffda65',a=.45){
   const prior=c.globalAlpha;c.globalAlpha*=a;
   const g=c.createRadialGradient(x,y,.1,x,y,r);g.addColorStop(0,col);g.addColorStop(.36,col+'66');g.addColorStop(1,col+'00');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=prior
 }
 function rect(x,y,w,h,col,r=0){
   c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);
   else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 }
 function text(str,x,y,size=24,col=cream,align='center'){
   c.font='600 '+size+'px Wood,Georgia,serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y)
 }
 function spark(x,y,r,col=cream){
   c.save();c.translate(x,y);c.scale(r,r);
   shape('M0 -1.6Q.1 -.2 1 0Q.1 .2 0 1.6Q-.1 .2 -1 0Q-.1 -.2 0 -1.6',col);c.restore()
 }
 function leaf(x,y,s,a,fill,edge){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  shape('M0 0 C-5 -12 4 -26 26 -32 Q24 -7 0 0',fill,edge,1.2);
  if(edge)shape('M-2 3 Q9 -8 21 -24M4 -4L6 -15 M9 -12L18 -14',null,edge,.8);c.restore()
 }
 function thicket(){
  const bg=document.createElement('canvas');bg.width=1200;bg.height=240;
  c=bg.getContext('2d');
  for(let i=0;i<34;i++){
   const x=i*37,z=rand(i+122),h=z*100+42;
   c.save();c.translate(x,213);c.rotate((rand(i+5)-.5)*1.42);
   const color=z>.43?'#031916':'#082b24';
   c.strokeStyle=color;c.lineWidth=4;
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(0,-h*.76,-12,-h);c.stroke();
   for(let j=0;j<7;j++)leaf(-j*j*.26,-j*h/7,(1.65-j*.13),j%2?.66:-2.08,color,'#031916');
   leaf(-12,-h,1.1,-.8,color,'#041914');c.restore()
  }
  rect(0,186,1200,54,'#031916');A.leaves=bg
 }
 async function load(){
  thicket();
  await Promise.all(['lime','root','oak','relics','canopy','vault','belfry','ledge'].map(async s=>{
   const im=new Image();im.src='art/'+s+'.webp';await im.decode();A[s]=im;
  }));
 }
 function background(){
   const bg=A[['lime','vault','belfry'][G.zone]]||A.lime;
   const w=Math.max(W*1.12,1540),dx=G.zone===2?(W-w)*.52+(B.end*.48-cam-W*.5)*.1:-cam*.157% (w*2);
   for(let i=0;i<4;i++){
    let x=dx+i*w;if(x>W||x+w<0)continue;
    c.save();c.translate(x+(i%2?w:0),0);if(i%2)c.scale(-1,1);
    c.drawImage(bg,0,0,w+1,720);c.restore()
   }
   rect(0,0,W,720,gradient(0,0,0,720,[0,'#04292165',.5,night?'#02212822':'#467e562b',1,'#05262066']));
   if(Q>0){
    for(let i=0;i<3;i++){
     c.save();c.translate((W*2+W*(.46+i*.19)-cam*.19)%(W*1.48)-W*.14,-60);c.rotate(.33+.03*cos(T*.24+i));
     rect(-98,0,220,720,gradient(-98,0,122,0,[0,'#fff9ad00',.4,night?'#98eaff12':'#fffaad25',1,'#fff9ad00']));c.restore()
    }
   }
   // Tree trunks travel faster than the village behind them.
   for(let i=0;i<(G.zone===0?9:0);i++){
    const x=i*1130-cam*.57-162;
    if(x>W+230||x< -960)continue;
    const w=i===0?687:660+rand(i)*210,h=w*1.131,flip=i%2!==0;
    c.save();c.translate(x+(flip?w:0),0);if(flip)c.scale(-1,1);
    c.globalAlpha=i===0?1:.88;c.drawImage(A.oak,0,(i===0?646:722)-h,w,h);c.restore();
   }
   if(G.zone!==2)rect(0,336,W,362,gradient(0,336,0,698,[0,'#47876100',.7,night?'#1b9dae38':'#64c18f40',1,'#0c5c5266']));
   if(Q>0)for(let i=0;i<7;i++){
    const x=rand(i+33)*W;
    const y=130+rand(i+39)*250;
    const bx=(x+W*3+30*sin(T*.55+i)-cam*.3+W)%W;
    c.save();c.translate(bx,y+21*cos(T*.68+i));const flap=.4+.55*Math.abs(sin(T*8+i));c.scale(flap,.84);
    oval(-3,-3,3.5,7,'#fff8bebe',-.76);oval(3,-3,3.5,7,'#ffde77de',.76);
    oval(0,0,1.3,4,'#5e3d20');c.restore();
   }
 }
 function visible(x,r=100){return x>cam-r&&x<cam+W+r}
 function platform(l,r,y){
   if(l>cam+W+5||r<cam-5)return;
   const w=r-l,h=Math.min(149,Math.max(78,w*.223)),m=h/.30;
   if(y>485&&w>=460){
    c.save();c.beginPath();
    c.moveTo(l+38,y+10);c.lineTo(r-38,y+10);c.bezierCurveTo(r-55,y+82,r-107,649,r-51,730);c.lineTo(l+44,730);c.bezierCurveTo(l+108,656,l+52,y+73,l+38,y+10);c.closePath();c.clip();
    rect(l,y,w,230,'#0a2520');c.globalAlpha=.57;c.drawImage(A.oak,40,190,580,685,l,y,w,320);c.restore();
   }
   c.save();if(l%3===0){c.translate(l+r,0);c.scale(-1,1)}
   if(w<431){
    const height=Math.min(186,w*.53);
    c.drawImage(A.ledge,l-5,y-height*.33,w+10,height)
   }else c.drawImage(A.root,l-3,y-m*.384,w+6,m);
   c.restore()
 }
 function relic(num,x,y,w,h){
  const [l,top,r]=[[10,164,592],[595,8,1177],[1178,284,1765]][num];
  const k=A.relics.width/1774;
  c.drawImage(A.relics,l*k,top*k,(r-l)*k,(824-top)*k,x-w*.5,y-h,w,h)
 }
 function flower(x,y,index){
  const lit=G.locks&(1<<index),t=T*1.8+index,col=lit?gold:index===0?'#ff7959':'#76e7ff';
  c.save();c.translate(x,y);
  shape('M-3 1Q21 -36 0 -70M4 0Q23 -30 1 -62',null,'#214627',5);
  leaf(6,0,1,-1.92,'#84b54a','#21472c');leaf(0,0,1.24,.49,'#7fb742','#21472c');leaf(9,-23,.72,.19,'#c2da64','#21472c');
  c.translate(cos(t)*3,-68+3*sin(t));glow(0,0,lit?69:42,col,.68);
  for(let j=0;j<6;j++){
    c.rotate(TAU/6);shape('M0 -1Q-18 -13 0 -30Q18 -13 0 -1',col,'#472a20',1.8);
    shape('M0 -3Q-8 -8 0 -22Q8 -8 0 -3',lit?'#fff5d6':'#fff5d684')
  }
  oval(0,0,11,11,'#784526');oval(0,0,8,8,lit?'#fffce5':gold);spark(0,0,5);c.restore()
 }
 function architecture(){
  const [ax,ay]=B.arch;
  if(visible(ax,170)){
   const open=G.zone===2?!G.foes[0].hp:G.locks===3;
   if(open)glow(ax,ay-92,196,'#fff270',.52);
   c.save();c.translate(ax,ay);
   shape('M-48 2L-48 -120Q-48 -151 0 -178Q48 -151 48 -120V2Z',open?gradient(0,-180,0,0,[0,'#fffdf0',.68,'#ffd851',1,'#fffdf0']):'#03191de8');
   if(open)for(let j=0;j<8;j++)spark(35*sin(72*j+T*.43),-12-(T*28+j*32)%122,4);
   c.restore();relic(1,ax,ay+5,174,253);
  }
  B.shrines.forEach(([x,y],j)=>{
   if(!visible(x))return;
   const lit=G.cp===j;
   relic(0,x,y+6,149,172);glow(x,y-59,lit?105:54,'#ffdd5d',(lit?.63:.31)+.12*sin(T*3));
   if(lit){for(let n=0;n<7;n++)spark(x+42*sin(n*7+T*.8),y-18-(T*28+17*n)%171,3)}
  });
  for(const [l,r,y] of B.thorns)if(visible(l,180))relic(2,(l+r)/2,y+4,r-l+14,68);
  B.locks.forEach(([x,y],i)=>{if(visible(x))flower(x,y,i)});
  const [x,y]=B.memory;
  if(visible(x)&&!(G.mem&(1<<G.zone))){
   c.save();c.translate(x,y-49+6*sin(T*2));glow(0,0,74,aqua,.88);
   c.rotate(-.55);shape('M0 21Q-29 5 -4 -18Q17 -36 9 -6Q24 6 0 21','#c7ffe8','#17665b',2);
   shape('M-1 26Q-6 10 7 -17M-3 6L-10 -1M-3 15L8 2',null,'#45b393',2);c.restore()
  }
  B.beads.forEach(([x,y],i)=>{
   if(!visible(x)||G.collected[G.zone]&(1<<i))return;
   sunseed(x,y+sin(T*2+i)*4)
  })
 }
 function sunseed(x,y){
   c.save();c.translate(x,y);glow(0,0,30,'#ffe470',.83);
   shape('M0 10Q-14 5 -5 -6L0 -12L5 -6Q14 5 0 10','#ffdc68','#8e5923',1.6);
   shape('M0 6Q-6 2 0 -7Q7 2 0 6','#ffffdd');spark(5,-5,3);c.restore()
 }
 function shadow(x,y,w){oval(x,y,w,5,'#00161176')}
 function traveller(p){
   if(!visible(p.x,150))return;
   const x=p.x,y=p.y;
   if(p.ground)shadow(x,y,29);
   if(p.dash>0){glow(x,y-28,94,aqua,.55);spark(x-20*p.dir,y-32,18)}
   if(Q>0)glow(x+41*p.dir,y-27,52,'#ffda59',.43);
   c.save();if(p.inv>0&&sin(T*32)>.1)c.globalAlpha=.51;
   Cast.draw(c,'mouse',x,y,1.06,p.dir,p.pose,T,p.alt);c.restore();
   if(p.swing>0){
    const k=1-p.swing/.28;
    c.save();c.translate(x,y-30);c.globalAlpha=min(1,1-k+.1);c.scale(1,.84);
    c.strokeStyle=p.alt?'#adfbff':'#fff8bd';c.lineWidth=6-4*k;c.beginPath();c.arc(0,0,29+k*112,0,TAU);c.stroke();
    for(let j=0;j<8;j++)spark((52+k*86)*sin(j*.79),(52+k*86)*cos(j*.79),9*(1-k)+1);
    c.restore()
   }
 }
 function actors(){
   if(B.kin&&visible(B.kin[0])){
    const [x,y]=B.kin;shadow(x,y,38);Cast.draw(c,'moth',x,y,1.06,G.me.x<x?-1:1,'idle',T);
    if(!G.hasTalked&&!G.speaking){
     const h=y-117+sin(T*2)*3;
     rect(x-20,h-12,40,23,'#09241fea',12);for(let i=-1;i<=1;i++)oval(x+i*8,h,2.4,2.4,cream)
    }
   }
   for(let e of G.foes){
     if(!visible(e.x,175)||!e.hp)continue;
     const boss=e.kind==='boss';
     if(e.kind!=='wasp')shadow(e.x,e.y,boss?90:28);
     if(boss&&e.mode==='windup')glow(e.x+e.dir*70,e.y-64,123,'#ff633a',.8);
     c.save();if(e.flash>0)c.globalAlpha=.61;
     Cast.draw(c,e.kind,e.x,e.y,1.04,e.dir,e.flash?'hurt':e.mode==='rest'?'land':e.mode==='charge'?'dash':'run',T);
     c.restore();if(e.flash)glow(e.x,e.y-27,69,'#fff89c',.7)
   }
   if(G.other)traveller(G.other);
   traveller(G.me);
   G.fx.forEach(f=>{
    c.globalAlpha=min(1,f.life*3);oval(f.x,f.y,f.r,f.r,f.color)
   });c.globalAlpha=1
 }


 function foreground(){
   const top=644+1.9*sin(T*.92);
   if(G.zone!==2){
   rect(0,top,W,100,gradient(0,top,0,722,[0,'#baffd898',.04,'#66dbc499',.36,'#137a73c9',1,'#05342fee']));
   rect(0,top,W,1.7,'#c9ffecb0');
   if(Q>0)for(let i=0;i<(Q+1)*12;i++){
     const x=(rand(i)*W+5*W-.63*cam+8*sin(T*1.2+i))%W;
     oval(x,top+50*rand(i+44)**3,4+rand(i+86)*29,.4+rand(i)*1.15,'#bbffee77')
   }
   }
   for(let i=0;i<1+W/910;i++)c.drawImage(A.leaves,i*915-(cam*1.18)%915,572+4*sin(T+i),919,184);
   // Close canopy. A different drift speed frames the camera.
   for(let j=0;j<4;j++){
    const x=j*980-(cam*1.27+69)%980;
    if(x>W||x< -992)continue;
    c.drawImage(A.canopy,x,(G.zone===2?-140:-88)+sin(T*.68+j)*3,998,324)
   }
   const r=gradient(0,0,0,720,[0,'#001411ad',.18,'#00141107',.68,'#00161300',1,'#0015128c']);
   rect(0,0,W,720,r);
   rect(0,0,W,720,gradient(0,0,W,0,[0,'#001a1994',.14,'#03181800',.86,'#03181800',1,'#001a1980']));
   for(let i=0;i<[18,43,77,123][Q];i++){
    const x=(rand(i+202)*W+8*W-cam*(rand(i)*.91+.12)+sin(T*.44+i)*24)%W;
    const y=(rand(i+343)*740+740-T*(4+rand(i)*8)%740+cos(T*.53+i)*16)%740;
    if(i%11===3){leaf(x,740-y,.25,.67+sin(T*2.3+i),'#b8c441af','#7fa34388');continue}
    const col=i%3===1?'#ffef86':'#ffffc6',a=.53+.31*sin(T*2.4+i);
    if(Q&&i%4===0)glow(x,y,16,col,.31*a);
    c.globalAlpha=a;oval(x,y,.8+rand(i+29)*1.7,.8+rand(i+29)*1.7,col);c.globalAlpha=1
   }
 }
 function heart(x,y,filled){
  c.save();c.translate(x,y);
  shape('M0 13C-5 9 -19 -2 -13 -11C-9 -16 -3 -14 0 -10C5 -17 14 -15 14 -6Q14 2 0 13Z',filled?gradient(0,-13,0,13,[0,'#fffabe',.32,'#ffb744',1,'#db5225']):'#0d322c','#2b1b16',4);
  shape('M0 13C-5 9 -19 -2 -13 -11C-9 -16 -3 -14 0 -10C5 -17 14 -15 14 -6Q14 2 0 13Z',null,'#ffe8a0',1.25);
   if(filled)oval(-6,-8,4.2,2.3,'#fffde9',-.48);c.restore()
 }
 function ribbon(y,w,h){
  const l=W/2-w/2;
  rect(l,y-h/2,w,h,gradient(l,0,l+w,0,[0,'#03171500',.14,'#041d1bf2',.86,'#041d1bf2',1,'#03171500']));
  const line=gradient(l,0,l+w,0,[0,'#f3cf7800',.27,'#e6ce82aa',.5,'#ffecb3e6',.73,'#e6ce82aa',1,'#f3cf7800']);
  rect(l,y-h/2,w,1,line);rect(l,y+h/2,w,1,line)
 }
 function hint(str,y){
   const tokens=str.split(/(\[[^\]]+\])/g).filter(Boolean);
   c.font='600 24px Wood,Georgia,serif';
   const sizes=tokens.map(s=>s.startsWith('[')?Math.max(29,c.measureText(s.slice(1,-1)).width+16):c.measureText(s).width);
   const total=sizes.reduce((a,b)=>a+b,0);ribbon(y,total+163,54);let x=W/2-total/2;
   tokens.forEach((s,i)=>{
    const w=sizes[i];
    if(s.startsWith('[')){
     rect(x,y-14,w,28,'#ffecac',5);text(s.slice(1,-1),x+w/2,y+2,21,'#0a2821')
    }else text(s,x+w/2,y+1);
    x+=w
   })
 }
 function hud(prompt,waiting){
   const p=G.me;
   glow(95,16,201,'#001716',.85);
   for(let i=0;i<5;i++)heart(44+i*35,40,i<p.hp);
   sunseed(43,79);text('× '+G.total,61,80,23,cream,'left');
   if(G.mem){
    for(let i=0;i<3;i++)if(G.mem&(1<<i))leaf(129+i*19,87,.54,-.34,'#98f2d4',ink)
   }
   if(G.other){
    const o=G.other,x=o.x-cam;const col=o.alt?'#b6f8ff':'#ffe1a6';
    text((o.alt?'Rue':'Pip')+'   '+o.hp+' / 5',43,113,21,col,'left');
    if(x<0||x>W){
     const right=x>W;rect(right?W-86:0,321,86,40,'#041916bc',8);
     text((right?'':'‹  ')+(o.alt?'Rue':'Pip')+(right?'  ›':''),right?W-42:42,342,21,col)
    }
   }
   if(waiting||G.remotePause){hint(waiting?'Waiting for the forest…':'Your friend has paused',336);return}
   if(G.zone===2&&G.foes[0].hp>0&&G.banner<=.4){
    const f=G.foes[0];ribbon(58,420,77);
    text(f.mode==='windup'?'The Warden prepares to charge':f.mode==='rest'?'Ring now!':'The Briar Warden',W/2,44,25,gold);
    rect(W/2-124,68,248,9,'#061615',4);rect(W/2-124,68,248*f.hp/f.max,9,'#ef9362',4)
   }else if(G.banner>0){
    c.save();c.globalAlpha=Math.min(1,G.banner*1.5);
    ribbon(91,Math.min(674,W*.71),84);text(B.name,W/2,87,43,cream);
    spark(W/2,133,6,gold);c.restore()
   }
   if(G.toastT>0){c.save();c.globalAlpha=min(1,G.toastT*3);hint(G.toast,184);c.restore()}
   if(G.speaking){
    const s=G.speaking;
    c.save();
    if(G.me.y>380)c.translate(0,-270);
    ribbon(568,Math.min(W,928),177);text(s.speaker,W/2,513,30,gold);
    let line='',lines=[];c.font='600 25px Wood,Georgia,serif';
    for(const word of s.lines[s.index].split(' ')){
     if(c.measureText(line+' '+word).width>Math.min(667,W*.74)){lines.push(line);line=''}
     line+=(line?' ':'')+word
    }
    lines.push(line);lines.forEach((str,i)=>text(str,W/2,568+(i-(lines.length-1)/2)*29,25));
    text((matchMedia('(pointer:coarse)').matches?'Use':'E')+'   ·   '+(s.index+1===s.lines.length?'Close':'Next'),W/2,627,21,gold);
    c.restore()
   }else if(prompt){
    const touch=matchMedia('(pointer:coarse)').matches;
    if(touch)prompt=prompt.replace('[A] [D]','[←] [→]').replace('[Space]','[Jump]').replace('[J]','[Ring]').replace('[E]','[Use]').replace('[Shift]','[Dash]');
    hint(prompt,touch?252:610)
   }
 }
 function paint(ctx,state,prompt,waiting){
  c=ctx;G=state;B=G.area;T=G.t;Q=Grove.prefs.quality;W=Grove.width;cam=G.cam;night=G.zone===1;
  c.save();c.imageSmoothingEnabled=true;c.lineJoin='round';c.lineCap='round';
  if(Grove.prefs.shake&&G.shake>0)c.translate(G.shake*sin(T*201),G.shake*cos(T*175));
  background();
  c.save();c.translate(-cam,0);B.ledges.forEach(p=>platform(...p));architecture();actors();c.restore();
  foreground();hud(prompt,waiting);
  if(G.shade||G.respawn){c.globalAlpha=G.respawn?clamp(1-G.respawn*2.4,0,1):G.shade;rect(-8,-8,W+16,736,'#001711')}
  c.restore()
 }
 return {load,paint};
})();

