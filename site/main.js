'use strict';
(() => {
const $ = id => document.getElementById(id);
const canvas=$('world'), {context:c}=kontra.init(canvas);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('mossbell.'+k))??d}catch{return d}};
function store(k,v){try{localStorage.setItem('mossbell.'+k,JSON.stringify(v));return true}catch{return false}}
const weak=navigator.hardwareConcurrency<=4 || navigator.deviceMemory<=4;
const prefs=Object.assign({quality:weak?1:2,res:0,cap:1,music:50,sound:70,shake:1,mute:false},load('prefs',{}));
const quality=['Low','Medium','High','Ultra'], resolutions=['Auto','540p','720p','900p','1080p','1440p'], fps=[30,60,90,120];
const home=$('home'), panel=$('panel'), veil=$('veil'), scene=$('scene');
let inGame=false, tab='', previous='', locked=false, selected=null, host=false, room='', noticeId, freshRoom=false;
let width,height,artW,artH,artX,artY,clock=0,lastFrame=-100,frame=0,activeRole='solo';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData=()=>load('journey',null);
const game=()=>window.Adventure;
function notify(message,duration=2600){
  clearTimeout(noticeId);$('notice').hidden=false;$('notice').textContent=message;
  noticeId=setTimeout(()=>$('notice').hidden=true,duration);
}
function resize(){
  const w=innerWidth,h=innerHeight,aspect=w/h;
  const ratio=inGame?Math.max(1.19,Math.min(2.6,aspect)):aspect;
  width=ratio*720;height=720;
  const displayH=Math.min(h,w/ratio);
  const realH=prefs.res?parseInt(resolutions[prefs.res]):Math.min([432,648,900,1260][prefs.quality],Math.max(432,displayH*devicePixelRatio));
  canvas.width=Math.round(realH*ratio);canvas.height=realH;
  canvas.style.width=displayH*ratio+'px';canvas.style.height=displayH+'px';
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality=prefs.quality>2?'high':'medium';
  const portrait=aspect<=1;
  artW=portrait?Math.max(w,h*.91):Math.max(w,h*1.776);
  artH=artW/1.776;
  artX=(w-artW)*(portrait?.87:.54);artY=portrait?0:(h-artH)*.55;
  Object.assign(scene.style,{width:artW+'px',height:artH+'px',left:artX+'px',top:artY+'px'});
}
function audio(){
  Music.set(prefs.mute?0:prefs.music/100,prefs.mute?0:prefs.sound/100);
  $('mute').querySelector('use').setAttribute('href',prefs.mute?'#quiet':'#vol');
  $('mute').title=prefs.mute?'Enable audio':'Mute audio';$('mute').setAttribute('aria-label',$('mute').title);
}
function dress(btn){
  btn.classList.add('choice');
  for(const dir of ['left','right'])btn.insertAdjacentHTML('beforeend','<svg class="'+dir+'" viewBox="0 0 110 34" aria-hidden="true"><use href="#branch"/></svg>');
}
function select(btn,sound=true){
  if(!btn||btn.disabled||btn===selected)return;
  selected?.classList.remove('selected');btn.classList.add('selected');selected=btn;
  if(sound)Music.play('move');
  if(tab)btn.scrollIntoView({block:'nearest'});
}
function options(){return [...(tab?panel:home).querySelectorAll('button:not(:disabled),input')]}
function nav(dir){
  const list=options(),i=list.indexOf(selected);
  const btn=list[(i+dir+list.length)%list.length];
  if(document.activeElement?.tagName==='INPUT'&&btn!==document.activeElement)document.activeElement.blur();
  select(btn);btn?.focus({preventScroll:true});
}
function refreshHome(){
 $('choices').querySelector('[data-do="continue"]').disabled=!saveData();
 select($('choices').querySelector(saveData()?'[data-do="continue"]':'[data-do="new"]'),false);
}
function close(){
  veil.hidden=true;tab='';home.inert=false;$('tools').inert=false;$('hud').inert=false;
  panel.replaceChildren();document.activeElement?.blur();game()?.clearKeys();
  if(!inGame)select(previous?.isConnected?previous:options()[0],false);
}
const controls='<div class="keys"><span>A / D or ← / →</span><span>Move</span><span>Space, W or ↑</span><span>Jump · hold for height</span><span>E</span><span>Use or talk</span><span>J or X</span><span>Ring your bell</span><span>Shift or K</span><span>Dash once unlocked</span><span>Esc or P</span><span>Pause</span></div>';
const button=(id,label)=>'<button data-do="'+id+'">'+label+'</button>';
function dialog(page,title,body,actions=[['back','Back']]){
  if(!tab)previous=selected;
  tab=page;home.inert=true;$('tools').inert=true;$('hud').inert=true;
  game()?.clearKeys();veil.hidden=false;
  panel.innerHTML='<h2 id="heading">'+title+'</h2>'+body+'<div class="actions">'+actions.map(a=>button(...a)).join('')+'</div>';
  panel.querySelectorAll('.actions button').forEach(dress);
  panel.scrollTop=0;select(options()[0],false);
  if(page==='join')$('code').focus();
}
const settings=[
 ['quality','Graphics',()=>quality[prefs.quality],4],['res','Resolution',()=>resolutions[prefs.res],6],
 ['cap','Frame limit',()=>fps[prefs.cap]+' fps',4],['music','Music',()=>prefs.music+'%',101],
 ['sound','Sound effects',()=>prefs.sound+'%',101],['shake','Screen shake',()=>prefs.shake?'On':'Off',2],
 ['fullscreen','Fullscreen',()=>document.fullscreenElement?'On':'Off',2]
];
function settingsPanel(){
  dialog('settings','Settings',settings.map(([key,title])=>'<button class="setting" data-do="'+key+'"><span>'+title+'</span><span></span></button>').join(''),[['back','Done']]);
  updateSettings();
}
function updateSettings(){
 if(tab!=='settings')return;
 settings.forEach(([key,title,value])=>{panel.querySelector('[data-do="'+key+'"] span:last-child').innerHTML='<b data-prev>‹</b> '+value()+' <b>›</b>'});
}
async function adjust(key,dir){
 if(key==='fullscreen'){
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Fullscreen is unavailable in this browser.')}
 }else if(key==='mute')prefs.mute=!prefs.mute;
 else{
   const row=settings.find(r=>r[0]===key);if(!row)return;
   const n=row[3];prefs[key]=n===101?Math.min(100,Math.max(0,prefs[key]+dir*5)):(prefs[key]+dir+n)%n;
   if(n===101)prefs.mute=false;
   if(key==='quality'||key==='res')resize();
 }
 updateSettings();audio();store('prefs',prefs);
}
function pause(){
 if(!inGame||tab||locked)return;
 const suffix=activeRole==='solo'?'':'<p class="note">Room '+room+' · Both players pause together.</p>';
 dialog('pause','Paused','<p>'+game().location()+'</p>'+suffix,[['resume','Resume'],['journal','Oak memories'],['controls','Controls'],['settings','Settings'],['retry','Return to checkpoint'],['quit','Main menu']]);
}
function back(){
 Music.play('back');
 if(tab==='pause'){close();return}
 if(['join','host','fresh'].includes(tab)){Coop.close();multiplayer();return}
 if(tab==='finish'){exitGame();return}
 if(inGame){close();pause();return}close()
}
function multiplayer(){
 const resume=!!load('duo',null);
 const actions=[['host',resume?'Resume as host':'Create room'],['join','Join room']];
 if(resume)actions.push(['fresh','Create new room']);
 dialog('multi','Multiplayer','<p>Explore as Pip and Rue. Ring the forest bells together and share each checkpoint.</p><p class="note">Two players · The host keeps the co-op save.</p>',[...actions,['back','Back']]);
}
function roomStatus(s){if($('status'))$('status').textContent=s}
async function startRoom(create){
 host=create;
 if(host){
   dialog('host','Invite a friend','<p class="small">Room code</p><strong id="room" class="code">······</strong><p id="status" role="status">Opening a room…</p><p class="note">'+(!freshRoom&&load('duo',null)?'Start together from your last shared checkpoint.':'Your adventure begins when your friend joins.')+'</p>',[['copy','Copy code'],['back','Cancel']]);
   panel.querySelector('[data-do="copy"]').disabled=true;select(options().at(-1),false);
 }else{
   const input=$('code');room=input.value.trim().toUpperCase();
   if(!/^[A-HJ-NP-Z2-9]{6}$/.test(room)){roomStatus('Enter the six characters from your friend.');input.focus();return}
   input.disabled=true;panel.querySelector('[data-do="connect"]').disabled=true;select(options().at(-1),false);
 }
 try{
   if(host){room=await Coop.host();if($('room')){$('room').textContent=room;panel.querySelector('[data-do="copy"]').disabled=false;select(options()[0],false)}}
   else await Coop.join(room);
 }catch(e){
   if(e.name==='AbortError')return;
   roomStatus(e.message);
   if($('code')){$('code').disabled=false;panel.querySelector('[data-do="connect"]').disabled=false;$('code').focus()}
 }
}
async function fade(work){
 if(locked)return;locked=true;$('curtain').classList.add('on');$('notice').hidden=true;
 await new Promise(r=>setTimeout(r,360));
 try{await work()}catch(e){console.error(e);notify('The forest could not load. Reload to try again.')}
 finally{locked=false;$('curtain').classList.remove('on')}
}
async function enter(save,role='solo'){
 if(!game()||locked)return;
 game().prepare();
 await fade(async()=>{
   await game().ready;
   if(role!=='solo'&&!Coop.connected){multiplayer();notify('Your friend left the room.');return}
   close();inGame=true;activeRole=role;
   for(const el of [home,$('hints'),$('painting'),$('tools')])el.hidden=true;
   $('hud').hidden=false;resize();
   game().start(save,role);
 });
}
function exitGame(){
 fade(()=>{
  Coop.close();activeRole='solo';game().stop();close();inGame=false;
  for(const el of [home,$('hints'),$('painting'),$('tools')])el.hidden=false;
  $('hud').hidden=true;refreshHome();Music.scene('menu');resize()
 });
}
function act(id,dir=1){
 if(locked)return;
 if(id==='back'){back();return}
 Music.play('select');
 switch(id){
 case 'new':
   if(saveData())dialog('new','Begin again?','<p>Your new journey will replace the solo checkpoint on this device.</p>',[['begin','Start new game'],['back','Cancel']]);
   else enter(null);break;
 case 'begin':enter(null);break;
 case 'continue':enter(saveData());break;
 case 'credits':
   dialog('credits','Credits','<p class="small">Created by</p><strong id="creditName"></strong><p>Mossbell</p><p class="note">A woodland adventure with Pip and Rue</p><p class="note">Built with Kontra.js and PeerJS<br>Type by Christian Thalmann · Cormorant Garamond<br>Forest illustrations created with OpenAI image generation</p>');
   $('creditName').textContent=$('creator').textContent;
   break;
 case 'settings':settingsPanel();break;
 case 'controls':dialog('controls','Controls',controls);break;
 case 'journal':dialog('journal','Oak memories',game().journal().map(([name,story])=>'<p class="small">'+name+'</p><p>'+(story||'Undiscovered')+'</p>').join(''));break;
 case 'multi':multiplayer();break;
 case 'fresh':dialog('fresh','A new journey?','<p>Your shared checkpoint will be replaced when your friend joins. Your solo save stays safe.</p>',[['restart','Create room'],['back','Cancel']]);break;
 case 'restart':freshRoom=true;startRoom(true);break;
 case 'host':freshRoom=false;startRoom(true);break;
 case 'copy':navigator.clipboard?.writeText(room).then(()=>notify('Room code copied')).catch(()=>notify('Share this code with your friend'));break;
 case 'join':dialog('join','Join a room','<p id="status" role="status">Enter your friend’s room code.</p><input id="code" placeholder="······" aria-label="Room code" maxlength="6" autocomplete="off" spellcheck="false">',[['connect','Join'],['back','Back']]);break;
 case 'connect':startRoom(false);break;
 case 'pause':pause();break;
 case 'retry':close();game().retry();break;
 case 'resume':close();break;
 case 'quit':exitGame();break;
 default:adjust(id,dir)
 }
}


document.querySelectorAll('#choices button').forEach(dress);
addEventListener('pointerdown',()=>Music.unlock());
for(const event of ['pointerover','focusin'])document.addEventListener(event,e=>{
 const b=e.target.closest('.choice,.setting,input');if(b&&!locked)select(b);
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(b&&!b.disabled)act(b.dataset.do,e.target.hasAttribute('data-prev')?-1:1);
 else if(e.target===veil)back();
});
document.querySelectorAll('[data-key]').forEach(btn=>{
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);if(!tab)game().key(btn.dataset.key,true)};
 btn.onlostpointercapture=()=>game().key(btn.dataset.key,false);
});
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 Music.unlock();if(locked)return;
 const k=e.code;
 if(e.key==='Escape'){e.preventDefault();if(e.repeat)return;if(tab)back();else if(inGame)pause();return}
 if(inGame&&!tab){
   if(['KeyP','Backquote'].includes(k)){if(!e.repeat)pause();return}
   if(k==='Tab')return;
   if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Enter'].includes(k))e.preventDefault();
   if(!e.repeat)game().key(k,true);return;
 }
 if(e.target.id==='code'&&k!=='ArrowDown'&&k!=='ArrowUp'&&k!=='Enter'&&k!=='Tab')return;
 if(!tab&&k==='Tab')return;
 if(['Tab','ArrowDown','ArrowUp','KeyS','KeyW'].includes(k)){e.preventDefault();nav(k==='ArrowUp'||k==='KeyW'||e.shiftKey?-1:1)}
 else if(['ArrowLeft','ArrowRight'].includes(k)&&selected?.classList.contains('setting')){e.preventDefault();act(selected.dataset.do,k==='ArrowLeft'?-1:1)}
 else if(k==='Enter'||k==='Space'){
   e.preventDefault();if(e.repeat)return;
   if(e.target.id==='code')act('connect');
   else if(e.target.closest('#tools'))act(e.target.dataset.do);
   else selected?.click();
 }
});
addEventListener('keyup',e=>{if(inGame)game().key(e.code,false)});
addEventListener('blur',()=>{if(inGame){game().clearKeys();if(activeRole==='solo')pause()}});
addEventListener('resize',resize);
document.addEventListener('fullscreenchange',updateSettings);
Coop.onstatus=roomStatus;
Coop.onconnect=()=>{enter(host&&!freshRoom?load('duo',null):null,host?'host':'guest')};
Coop.onmessage=data=>{if(inGame&&activeRole!=='solo')game().receive(data)};
Coop.ondisconnect=()=>{
 if(inGame){game().disconnect();notify(activeRole==='guest'?'The host left. You can keep playing without saving.':'Your friend left. You can keep exploring.',4500);activeRole='solo'}
 else{multiplayer();notify('Your friend left the room.')}
};
window.Grove={
 get width(){return width},prefs,notify,
 save:(data,pair)=>{if(!store(pair?'duo':'journey',data))notify('Saving is unavailable on this device.')},
 finish:(count)=>dialog('finish','The first morning','<p>The bells sound across the hollow. A hundred small doors open, one after another. Pip hears a kettle singing at home.</p><p class="note">Oak memories found · '+count+' of 3</p>',[['resume','Keep exploring'],['quit','Main menu']])
};
function halo(x,y,r,rgb,a){
 const gr=c.createRadialGradient(x,y,0,x,y,r);
 gr.addColorStop(0,'rgba('+rgb+','+a+')');gr.addColorStop(.37,'rgba('+rgb+','+a*.36+')');gr.addColorStop(1,'rgba('+rgb+',0)');
 c.fillStyle=gr;c.fillRect(x-r,y-r,r*2,r*2)
}
const motes=Array.from({length:145},(_,i)=>({x:Math.random(),y:Math.random(),r:Math.random()**3,s:Math.random(),p:i*4.16}));
function breeze(t){
 c.clearRect(0,0,width,height);
 const q=prefs.quality,scale=720/innerHeight,w=artW*scale,h=artH*scale,x=artX*scale,y=artY*scale;
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
 const warm='252,193,41';
 halo(w*.63,h*.593,h*.09,warm,.21+.08*Math.sin(t*2));
 if(q>0){
  for(let i=0;i<q+1;i++){
   c.save();c.translate(w*(.77-i*.047),h*.08);c.rotate(.49+.04*Math.sin(t*.34+i));
   const r=h*(.044+i*.013),g=c.createLinearGradient(-r,0,r,0);
   g.addColorStop(0,'#fff9c000');g.addColorStop(.51,'rgba(255,243,164,'+(.052+.025*Math.sin(i+t*.8))+')');g.addColorStop(1,'#fff9c000');
   c.fillStyle=g;c.fillRect(-r,0,r*2,h*(.65+.065*Math.sin(i+t)));c.restore()
  }
 }
 c.restore();
 for(let i=0;i<[22,52,92,145][q];i++){
   const m=motes[i],phi=m.p+t*(.34+m.s*.29);
   let px=m.x*width+Math.sin(phi*.65)*36,py=(m.y*800+800-t*(4+10*m.s)%800+Math.cos(phi)*13)%800-40;
   let a=.5+.42*Math.sin(phi*2.4);
   if(i%13===3){
     py=(m.y*820+t*(24+17*m.s))%820-55;px+=Math.sin(phi)*63+35*Math.sin(t*.45);
     c.save();c.translate(px,py);c.rotate(.3+Math.sin(phi*1.8)*1.25);c.scale(.6+m.r,Math.cos(phi)*.65+.25);
     c.fillStyle=i%2?'#c7ba3bca':'#789035db';c.beginPath();c.moveTo(-11,0);c.quadraticCurveTo(-4,-9,10,0);c.quadraticCurveTo(1,7,-11,0);c.fill();c.restore();continue;
   }
   if(px<width*.42)a*=.52;
   if(m.r>.43)halo(px,py,9+m.r*10,warm,a*.43);
   c.globalAlpha=a;c.fillStyle='#fffaae';c.beginPath();c.arc(px,py,.6+1.96*m.r,0,6.2832);c.fill();c.globalAlpha=1;
 }
}
function render(){
 const now=performance.now(),limit=1000/fps[prefs.cap];
 if(now-lastFrame<limit-.7)return;
 lastFrame+=Math.max(1,Math.floor((now-lastFrame+.7)/limit))*limit;
 c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
 if(inGame)game().render(c);
 else breeze(reduced?0:clock);
 frame++;
}
audio();resize();refreshHome();Music.scene('menu');
kontra.GameLoop({fps:60,clearCanvas:false,blur:true,update(dt){
 clock+=dt;
 if(inGame)game().update(dt,!!tab||locked);
},render}).start();
})();

