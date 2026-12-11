// Mossbell • miniature actors. All drawings use local ink coordinates above the feet.
(() => {
  'use strict';
  const {sin,cos,PI,max,min,abs}=Math, tau=2*PI, ink='#201922';
  const outlines=new Map();
  let c;
  function wash(x0,y0,x1,y1,...colors){
    const g=c.createLinearGradient(x0,y0,x1,y1);
    for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i]);
    return g;
  }
  function glow(x,y,r,rgb,opacity){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+rgb+','+opacity+')');
    g.addColorStop(.38,'rgba('+rgb+','+opacity*.39+')');
    g.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=g;
    c.fillRect(x-r,y-r,r*2,r*2);
  }
  function paint(path,fill,line,w){
    if(fill){c.fillStyle=fill;path?c.fill(path):c.fill()}
    if(line){c.lineWidth=w;c.strokeStyle=line;path?c.stroke(path):c.stroke()}
  }
  function p(d,fill,line=ink,w=1.5){
    let path=outlines.get(d);
    if(!path){path=new Path2D(d);outlines.set(d,path)}
    paint(path,fill,line,w);
  }
  // Variable contours for cloth, tail and limbs; retain only the fixed silhouettes.
  function curve(d,fill,line=ink,w=1.5){
    c.beginPath();c.moveTo(d[0],d[1]);
    for(let i=2;i<d.length;i+=6)c.bezierCurveTo(d[i],d[i+1],d[i+2],d[i+3],d[i+4],d[i+5]);
    paint(null,fill,line,w);
  }
  function e(x,y,rx,ry,fill,line,w=1.4,rot=0){
    c.beginPath();c.ellipse(x,y,rx,ry,rot,0,tau);paint(null,fill,line,w);
  }
  const f=(d,color)=>p(d,color,null);
  const l=(d,color,width=1)=>p(d,null,color,width);
  function local(x,y,a=0,sx=1,sy=1){
    c.save();c.translate(x,y);if(a)c.rotate(a);if(sx!==1||sy!==1)c.scale(sx,sy);
  }
  const end=()=>c.restore();
  const scarlet=['#632039','#a03026','#de3424','#ff612f','#ffae61'];
  const cerulean=['#182d4d','#225987','#1e94bc','#39cadd','#bef9e7'];
  const gold=()=>wash(-5,0,5,0,'#ad5422','#ffbc3c','#fff9aa','#e48128');
  function lantern(x,y,angle,t,ring){
    local(x,y,angle);
    glow(0,11,ring?38:26,'255,185,44',ring?.86:.58);
    l('M0 0V5',ink,2.5);
    e(0,5,2.4,2.4,'#ffe499',ink,1.3);
    e(0,16,2.3,2.6,'#ffd34b','#6f3320');
    p('M-7 14Q-4 12 -4 9C-4 4 4 4 4 9Q4 12 7 14Q1 17 -7 14Z',gold(),'#65301d',1.3);
    l('M-6 14Q0 15.6 6 14','#ffffc8',1.25);
    e(1.7,9.4,1.1,2,'#fffedb');
    glow(0,13,13,'255,230,85',.42+.1*sin(t*8));
    end();
  }
  function mouseFoot(x,y,tilt,far){
    local(x,y,tilt);
    p('M-3 -11L3 -11 2 -3Q9 -3 7 0H-3Q-4 -4 -3 -11Z',far?'#bb8974':'#f0b299');
    p('M-4 -12L4 -12 3 -5Q0 -4 -4 -5Z',far?'#b69585':'#e5cfb1',ink,1.25);
    if(!far)l('M1 -2Q3 -3 4 -1','#ffe3c2',1.1);
    end();
  }
  function mouseHead(a,blink,hurt,breeze){
    local(2,-31,a);
    // Distant ear, brow and backlit cheek.
    local(4,-21,-.23+breeze*.12,1,.89);
    p('M-6 3C-9 -11 0 -17 7 -10C13 -4 9 3 6 6Z','#fff3d7',ink,1.7);
    f('M-3 1C-5 -9 1 -13 6 -8C10 -4 7 1 6 3Z','#da8883');
    end();
    p('M-13 -8Q-15 -17 -6 -21Q-7 -23 -9 -24Q-4 -24 -2 -22L-3 -25Q1 -24 2 -22C9 -22 14 -19 16 -14Q18 -10 23 -9C24 -4 17 1 8 2C2 4 -7 3 -12 0L-11 -2L-16 -2L-14 -6L-17 -5Z',
      wash(1,-21,-5,2,'#fffde3','#fffaeb','#dccab6'),ink,1.8);
    f('M-12 -10Q-4 -10 0 -17Q-2 -7 0 -4L-3 -6Q2 2 12 0Q6 4 -10 0L-8 -2L-13 -3Z','#bea8a5');
    f('M12 -10Q16 -7 22 -9Q23 -4 15 -2Q10 2 2 0Q13 0 12 -10Z','#fffce2');
    e(4,-5.8,4,2.35,'#f5a69086');
    l('M3.5 -6.5L2.7 -5.2M5.6 -6.7L4.8 -5.2','#d38170',.68);
    l('M15 -5L27 -4M14 -4L24 -.5M16 -6L26 -7','#623e39',.6);
    l('M-1 -6L1 -8M0 -4L1 -5M4 -12L3 -11M4 -14L2 -12','#ad81604d',.74);
    p('M20 -9Q21 -12 24 -10C26 -9 23 -6.5 21.5 -7Z','#422529',ink,1);
    e(22,-9.6,.8,.6,'#ffdbb5');
    l(hurt?'M14 -1Q15 -3 17 -2':'M13 -3Q15 -1 17 -3','#5b3531',1);
    if(hurt||blink<.2)l(hurt?'M7 -14L13 -11 7 -9':'M7 -10Q10 -8 13 -10',ink,1.7);
    else{
      local(10,-11,-.09,1,blink);
      e(0,0,3.9,5.25,'#191520');
      e(0,2.65,2.75,1.85,'#573936');
      e(.75,-1.9,1.68,1.68,'#fff');
      e(-1.5,1.95,.78,.78,'#ffd897');
      end();
    }
    l('M6.4 -17Q8.5 -18.8 10.3 -18','#9d7c6e',.9);
    // The near ear springs at its root.
    local(-7,-13,breeze-.18);
    p('M-4 4C-13 3 -20 -5 -16 -15C-13 -24 0 -25 5 -16Q9 -7 2 0',wash(0,-20,-14,-2,'#fffce3','#fff5dc','#c8b4ab'),ink,1.8);
    p('M-6 1C-13 0 -16 -9 -12 -15C-7 -22 2 -18 2 -10Q2 -4 -2 -1',wash(-4,-17,-9,1,'#f6aa92','#f7b3a0','#bf6869'),'#a96160',1.15);
    f('M-11 -9C-8 -16 0 -15 -2 -8Q-3 -12 -7 -10Q-3 -7 -7 -3Q-6 -7 -11 -9Z','#dc8174');
    l('M-13 -16Q-7 -23 -1 -20','#fff',1.45);
    f('M-8 3L-11 0L-6 1L-6 -2Q-1 3 3 1L2 6Z','#e7d6bf');
    end();
    end();
  }
  function mouse(pose,t,alt){
    const run=pose==='run',jump=pose==='jump',fall=pose==='fall',land=pose==='land',
      hurt=pose==='hurt',dash=pose==='dash',ring=pose==='swing',cloth=alt?cerulean:scarlet;
    const phase=t*16.8, stride=sin(phase), air=jump||fall;
    const bob=run?-2.1*stride*stride:land?2:dash?1:.74*sin(t*3.6);
    const wind=dash?1.34:run?1:jump?.58:fall?.45:ring?.72:.07;
    const flutter=sin(t*(run||dash?17:6));
    const blink=min(1,abs((t+(alt?1:0))%3.74-.38)*15);
    local(0,0,0,land?1.08:1,land?.85:dash?.84:1);
    const tx=-44-16*wind,ty=-16-1.5*wind+flutter*(2+2*wind)-(fall?10:0);
    const tail=[-6,-13+bob,-15,-10+bob,-24,-2-wind*(12-5*cos(t*13)),tx+7,ty+9,tx-7,ty+6,tx-2,ty-7,tx+4,ty-6,tx+11,ty-5,tx+9,ty+2,tx+5,ty+1];
    curve(tail,null,ink,4.1);
    curve(tail,null,'#e79481',2.05);
    curve(tail.slice(6),null,'#ffc2a1',1.3);
    for(let j=-1;j<=1;j+=2){
      const step=j*stride,foot=run?step*12:air?j*4:dash?-9:0;
      const x=j*(run?1:4.5)+foot,y=run?-max(0,j*cos(phase))*6:air?(j>0&&jump?-6:-2):0;
      if(run||dash||air){
        const hip=(run?2:dash?6:0)+j*3;
        const leg=[hip,-14+bob,hip+3,-11,x+4,-7+y,x,y-6];
        curve(leg,null,ink,7.2);
        curve(leg,null,j===1?'#e5cfb1':'#b69585',4.4);
      }
      mouseFoot(x,y,run?-.62*step:air?j*-.42:dash?.6:0,j===-1);
    }
    local(run?2:dash?6:ring?3:hurt?-4:0,bob);
    p('M-8 -27L4 -30Q14 -23 10 -10Q2 -5 -11 -10Z',wash(0,-27,5,-10,'#886b5d','#d7b693','#fff0cf'));
    f('M4 -23Q4 -16 1 -11L4 -12L3 -9L9 -11Q13 -19 4 -23Z','#fff8e1');
    l('M1 -13L1 -11M-1 -10L0 -11M6 -13L5 -11','#b58e73',.68);
    // Cape silhouette, underside, scalloped lining and sunlit fold.
    let u=-29-17*wind+flutter*1.5,v=-21-13*wind+flutter*3-(fall?15:0)+(jump?3:0);
    const cape=[-3,-31,-14,-38,u+16,v-9,u-2,v,
       u+10,v-5,u+4,v+6,u-1,v+9,
       u+12,v+5,-18,-5,-6,-9,
       -3,-11,0,-26,-3,-31];
    curve(cape,wash(-7,-32,-18,-8,cloth[3],cloth[2],cloth[0]),ink,1.8);
    curve([-6,-27,u+14,v-4,u+11,v+3,u+3,v+7,u+14,v+4,-16,-7,-9,-10],cloth[1],null);
    curve([u+3,v+7,u+13,v+4,-17,-7,-9,-10],null,cloth[4],.78);
    curve([-8,-31,-18,-34,u+14,v-7,u+2,v-1],null,cloth[4],1.3);
    curve([-8,-30,-15,-31,u+10,v+6,u+4,v+5],null,cloth[0],.95);
    p('M-12 -30Q-7 -36 5 -30Q-3 -21 -5 -11L-13 -11Z',cloth[2],ink,1.3);
    l('M3 -27L-10 -17','#47212a',4);
    l('M3 -27L-10 -17','#d09454',1.9);
    local(-10,-15,run?.18+.31*cos(phase):.19+.08*flutter);
    p('M-6 -3L6 -4L6 4Q2 7 -6 5Z','#83442e',ink,1.4);
    p('M-7 -4Q-3 -7 6 -5L6 0Q1 3 -7 1Z','#bd6935',ink,1.1);
    e(0,1,1.48,1.48,'#ffe58f','#422123',.8);
    end();
    p('M-5 -34C-15 -38 -20 -30 -20 -25Q-15 -21 -11 -23L-13 -20Q-7 -20 5 -25L10 -26L10 -32Z',
      wash(0,-34,0,-21,cloth[4],cloth[2],cloth[1]),ink,1.6);
    l('M-19 -27Q-17 -34 -11 -33M-14 -24Q-10 -28 -6 -28',cloth[3],1.6);
    const head=jump?-.23:fall?.18:run?.09+.06*cos(2*phase):land?.2:hurt?-.25:dash?.18:-.09+.08*sin(t*2.3);
    mouseHead(head,blink,hurt,run?-.15+.1*sin(phase*2):dash?-.45:.05*flutter+(fall?.22:0));
    p('M-8 -30Q3 -25 11 -29L10 -24Q-1 -21 -8 -25Z',cloth[2],ink,1.4);
    f('M-6 -29Q3 -26 10 -28Q5 -24 -5 -27Z',cloth[4]);
    e(6,-25,2.8,2.8,'#f8c244',ink,1.3);
    e(6.7,-26,.95,.95,'#fffad0');
    // Arm and lantern are a linked chain. The bell keeps swinging under gravity.
    const hx=ring?25:run?21+2*stride:jump?21:land||dash?23:19;
    const hy=ring?-28+sin(t*29)*3:run?-19+stride*3:jump?-22:fall?-16:-19+.9*cos(t*3.6);
    curve([1,-21,0,-11,hx-3,hy+4,hx,hy],null,ink,8.7);
    curve([1,-21,0,-11,hx-3,hy+4,hx,hy],null,wash(0,-20,2,-13,'#fdf5dd','#d8b995'),5.6);
    local(hx,hy,ring?.21:run?.15+.12*cos(phase):.1+.046*flutter,ring?1.28:1,1);
    const twig='M-4 7Q1 0 6 -9Q10 -18 18 -16L21 -14M10 -13L10 -18';
    l(twig,ink,4.3);l(twig,'#b97c3c',1.9);
    p('M10 -17Q6 -21 9 -24Q14 -22 10 -17Z','#adcd55',ink,1);
    lantern(21,-14,run?.38+stride*.45:ring?-.63+.27*cos(t*33):.17*sin(t*4),t,ring);
    end();
    e(hx,hy,4,3.65,'#ffd1ae',ink,1.4);
    end();end();
  }
  // The keeper has a pair of folded luna wings; their spots are echoed on the crook.
  function moth(pose,t){
    const beat=sin(t*3.6),sway=sin(t*1.9);
    p('M-10 -11Q-5 -5 -8 -1H-18Q-18 -4 -12 -5L-14 -11ZM6 -10L5 -1H16Q17 -5 11 -6L12 -10Z','#735545');
    local(0,beat*.86);
    local(8,-42,-.19+.04*beat,-.65,.92);
    p('M0 0C-12 -8 -33 6 -36 23Q-30 27 -27 24Q-24 33 -18 29L-19 41Q-6 39 0 0Z',wash(-6,5,-24,33,'#396466','#518a74','#d3d57b'));
    end();
    p('M-8 -44L10 -46C19 -37 12 -23 21 -8Q12 -7 9 -4Q3 -7 -4 -4Q-10 -8 -20 -7Q-12 -17 -8 -44Z',wash(13,-40,-8,-9,'#315059','#3b7876','#253851'),ink,2.1);
    f('M5 -36Q7 -19 2 -8L10 -12L15 -11L12 -32Z','#71ab8a');
    l('M-13 -11Q2 -14 8 -8Q11 -11 18 -11M8 -40Q9 -18 8 -10','#f4bc6f',1.5);
    p('M-11 -39Q-18 -28 -8 -15Q-4 -26 4 -36Z','#587672');
    local(-6,-42,.03+beat*.07);
    p('M0 0Q-25 -1 -33 32Q-29 29 -27 31Q-28 39 -38 44Q-19 45 -14 33Q1 34 0 0Z',wash(0,0,-25,40,'#59968a','#bbd989','#88c48c','#2f6264'),ink,1.8);
    p('M0 0C-9 -11 -38 -8 -46 19Q-42 24 -35 21Q-32 30 -25 24Q-20 30 -14 23Q-5 23 0 0Z',
      wash(-6,1,-16,26,'#fff4b8','#9ac875','#427f69'),'#132630',2.1);
    l('M-43 19Q-26 -3 -2 0M-35 21Q-21 5 -2 0M-25 24Q-18 9 -1 0M-14 23Q-8 9 -1 0','#38685e',.85);
    l('M-41 19Q-37 21 -34 17Q-32 25 -25 21Q-18 25 -14 19Q-11 21 -8 16','#e8efac',1.45);
    e(-28,8,6.4,5.4,'#263442','#f4dfa2',1.35,-.63);
    e(-28.4,7.6,3.3,3.3,'#f1ad66');
    e(-26.8,6.4,1.8,1.8,'#fff7d2');
    e(-16,12,2.65,2.65,'#374453','#e4e39d',1);
    end();
    // Jeweled staff and gloved hand.
    local(27,0,sway*.025);
    const crook='M0 0Q-3 -11 0 -22L3 -44C4 -50 -5 -51 0 -57C5 -63 13 -57 9 -52';
    l(crook,ink,5);l(crook,'#b27745',2.4);
    l('M1 -40L3 -43M-1 -17L1 -20M-3 -50L1 -53','#f7d67d',1.4);
    glow(6,-51,16,'122,255,199',.56);
    p('M6 -55Q0 -48 6 -46Q13 -47 6 -55Z','#a8fff0','#344b45',1.25);
    e(6,-50,1.6,2.25,'#fcffdc');
    end();
    p('M12 -38Q17 -30 25 -32L23 -22Q11 -18 5 -29Z','#438681');
    p('M22 -33C28 -39 34 -34 31 -29Q32 -26 26 -26L22 -25Z','#ecdeaf',ink,1.6);
    l('M19 -32L18 -23M22 -33L21 -24','#f6cd78',1.8);
    local(4,-44,sway*.055-.035);
    for(const side of [-1,1]){
      local(side*6,-13,side*(.33+.07*beat),side,1);
      l('M0 0Q0 -16 13 -24',ink,3.4);
      p('M1 -10Q-3 -25 16 -27L13 -23L17 -23Q11 -14 1 -10Z',wash(0,-10,10,-26,'#b87d55','#fff2be'));
      l('M0 -8L13 -24M5 -14L6 -20M8 -17L12 -18','#673d32',1);
      end();
    }
    p('M-14 -3L-23 -3L-19 2L-25 4L-16 9L-19 12Q-13 14 -9 12Q-9 19 -4 20L-2 17L3 25Q9 23 11 18L14 20L17 10Q24 9 23 3L18 3L21 -4Z',
      wash(-8,0,-4,18,'#f8edb9','#d0b78a','#936450'),ink,1.7);
    e(-9,12,4,4,'#dda24d',ink);e(-8.7,12,2.2,2.2,'#83f6d9');
    p('M-16 -2Q-22 -16 -9 -21L-9 -25L-3 -22L0 -27L3 -22Q19 -23 18 -7Q17 5 4 6Q-12 5 -16 -2Z',
      wash(6,-20,-11,1,'#fffbd7','#ebd2a5','#c2966b'),ink,1.7);
    f('M-12 -10Q4 -17 16 -10L15 -3Q8 7 -9 2Z','#3d3337');
    for(const k of [-1,1]){
      local(4+k*7,-5,.1*k,k,1);
      e(0,0,4.9,6.5,'#192134');
      if(t%4.7>.18){e(-.4,-.7,1.85,3.3,'#dcffd3');e(.3,-2,1,1,'#fff')}
      else l('M-2 0Q0 2 2 0','#dcffd3',1);
      p('M-6 -6Q-5 -11 1 -11Q7 -10 8 -7Q1 -8 -6 -5Z','#fff1bf','#865541',1.1);
      end();
    }
    p('M4 0Q14 -1 18 5L14 5L19 9Q8 11 5 4Q3 10 -9 10L-6 6L-12 5Q-4 -2 4 0Z','#fff1cb','#745044',1.35);
    l('M-3 5L2 2M9 3L13 6','#d6b17c',1.15);
    end();end();
  }
  function legs(speed,t,armored=false){
    const phase=speed*t;
    for(const row of [-1,1]){
      for(let k=-1;k<=1;k++){
        const a=phase+PI*(k+row*.5);
        const foot=k*18+row*3+sin(a)*(speed>5?5:1);
        const toe=-max(0,cos(a))*(speed>5?5:1);
        curve([k*9,-14,k*14+row*4,-21,foot,-11,foot,toe-2,foot,toe-1,foot+1,toe-1,foot+2,toe-1],null,ink,3.6);
        if(row===1){
          curve([k*9,-14,k*14+4,-21,foot,-11,foot,toe-2],null,'#90634b',1.25);
          if(armored){
            local(foot,toe,k*.28,1,1);
            p('M-1 -1L-4 -10L-1 -9L0 -13L3 -8L1 -2Z',wash(0,-12,2,-1,'#dc5a2a','#7d2739','#43203d'),ink,.95);
            l('M-2 -8L0 -6L2 -7','#ffb64d',.85);
            p('M.3 -1L1 -3L4 0Z','#e69958',ink,.72);
            end();
          }
        }
      }
    }
  }
  function beetle(pose,t){
    const speed=pose==='run'?18:3.2;
    legs(speed,t);
    local(0,-16+sin(t*speed),pose==='hurt'?-.2:.05*sin(t*speed));
    e(-2,-1,20,11,'#432f3d',ink,1.9);
    l('M-14 2Q-11 7 -13 8M-7 2Q-5 6 -6 10M0 2L-1 8','#ae6a45',1.15);
    local(11,-1,pose==='swing'?-.25:0);
    local(5,3,-.18+.12*sin(t*6));
    p('M-2 3Q9 7 13 -2Q13 9 0 8Z','#eac491',ink,1.4);
    end();
    p('M-9 3Q-12 -11 1 -12C9 -12 15 -3 12 5Q8 1 6 7L0 5L-3 8Z',wash(9,-12,1,5,'#895340','#422738','#181729'),ink,1.8);
    p('M1 -5Q2 2 9 1L8 -2Z','#ff9d3d','#130e23',1.1);
    e(5,-1.8,1.5,1.65,'#fff4a2');glow(5,-2,10,'255,89,18',.45);
    p('M8 -7Q15 -10 14 -17Q20 -10 15 -3L9 0Z',wash(15,-16,9,-2,'#ffd38a','#d75937','#69363b'));
    end();
    p('M-24 2Q-23 -16 -8 -18Q7 -21 10 -7L7 -8L7 -3Q-4 -5 -9 2Q-14 -1 -24 2Z',
      wash(-13,-17,-10,2,'#d97437','#923b36','#4b273a'),ink,1.9);
    p('M-11 -13Q-5 -17 2 -14Q-8 -12 -7 -2L-11 1Q-9 -7 -11 -13Z','#622c38',ink,1);
    for(const [x,y,tilt,size] of [[-20,-5,-1,.82],[-15,-12,-.72,1],[-6,-16,-.54,1.2],[3,-14,-.28,.86]]){
      local(x,y,tilt,size,size);
      p('M-4 1Q0 -1 -1 -10Q3 -8 4 1Q0 3 -4 1Z',wash(0,-9,0,1,'#ffd386','#e76c37','#a3312a'),ink,1.4);
      l('M1 -6L2 -2','#ffba67',1.1);
      end();
    }
    l('M-20 -3L-16 -4M-6 -6Q0 -11 4 -8','#fca961',1.15);
    e(-3,-5,1.2,1.2,'#f9c870');
    end();
  }
  function wasp(pose,t){
    const wing=sin(52*t),dive=pose==='dash'||pose==='swing',bob=cos(5*t);
    local(0,-16+1.5*bob,dive?.31:pose==='hurt'?-.5:.08*sin(t*4));
    local(-1,-4,-.25+wing*.65,-.9,.8);
    p('M0 0C-3 -18 -12 -23 -16 -18Q-22 -8 0 0Z','#b6eee898','#203144',1.35);
    end();
    for(let k=-1;k<=1;k++){
      local(k*4,1,k*-.51+.18*bob);
      l('M0 0L-4 7L-2 12L1 13',ink,2);
      l('M-2 5L-4 7L-3 9','#e18a40',.8);
      end();
    }
    local(-3,1,.33+.1*bob+(dive?.5:0));
    p('M-17 4L-27 9L-19 -1Z','#ffe499',ink,1.5);
    p('M2 -3C-9 -18 -21 -11 -22 4C-14 10 -4 9 2 -1Z',wash(-8,-10,-9,6,'#ffd54d','#e68d22','#ac4334'),ink,1.9);
    f('M-17 6Q-18 -5 -13 -10L-9 -9Q-14 -3 -12 7ZM-6 6Q-7 -2 -2 -7L2 -3L0 1Z','#342137');
    l('M-19 -2Q-17 -7 -13 -8M-11 -8L-7 -7','#ffde7a',1.25);
    end();
    e(0,-2,8,8,'#523044',ink,1.8);
    local(10,-2,dive?-.19:0);
    l('M2 -8Q0 -17 -6 -16M6 -8Q9 -13 15 -13',ink,1.7);
    e(-6,-16,1.5,1.5,'#fa903c',ink,1);
    e(15,-13,1.5,1.5,'#fa903c',ink,1);
    p('M-1 4L6 6L1 12L0 8L-3 11L-3 5Z','#eba851',ink,1.2);
    p('M-9 -5Q-8 -11 0 -11Q12 -11 11 3Q8 9 0 9L-3 6L-7 7Z',wash(0,-11,-1,8,'#ffaa31','#743037','#251932'),ink,1.7);
    p('M-6 -6Q0 -3 5 -2Q5 4 2 5C-4 7 -8 2 -6 -6Z','#1a1829',ink,1.2);
    f('M-5 -4L4 -1Q4 4 0 4Q-5 4 -5 -4Z','#ff7434');
    e(1,1,1.6,2.3,'#ffe485');glow(2,1,8,'255,84,17',.5);
    l('M-4 -8Q-1 -10 3 -9M6 -6L9 -3','#ffde83',1.2);
    end();
    local(-1,-7,.12+wing*.62);
    p('M0 0C-9 -18 -22 -23 -24 -14Q-26 -4 0 0Z',
      wash(-18,-16,-10,-3,'#f4ffeced','#b7ede7cc','#88bdd3b3'),'#232235',1.5);
    l('M-23 -13L-2 -1M-15 -16L-13 -8L-19 -7M-10 -10L-7 -4','#57889b',.75);
    l('M-21 -14L-19 -15M-17 -15Q-12 -14 -10 -11','#ffffe4',1.45);
    end();end();
  }
  function crown(tilt,far){
    local(far?24:6,-8,tilt,far?-.87:1,far?.93:1);
    const horn=wash(-1,-66,-2,-5,'#fff0aa','#df8a3d','#9c4531','#442739');
    p('M-6 3Q-5 -8 -20 -25Q-28 -36 -29 -57Q-25 -47 -20 -41C-15 -48 -26 -57 -20 -75Q-18 -60 -9 -54Q-1 -58 -3 -70C6 -61 4 -53 -6 -45Q-13 -37 -5 -27Q3 -30 5 -47Q11 -30 1 -20L7 -6L6 3Z',
      horn,ink,2.7);
    f('M-5 -2Q-5 -9 -17 -23Q-24 -30 -27 -49Q-20 -31 -14 -29Q-22 -53 -20 -63Q-16 -44 -10 -48Q-20 -38 -7 -24Q-1 -17 0 -4Z','#712a31a8');
    l('M-20 -69Q-19 -57 -12 -52M-8 -47Q3 -54 0 -63M-4 -26Q2 -27 5 -40','#ffe59c',1.75);
    l('M-12 -22L-16 -30M-10 -31Q-15 -38 -12 -42M-4 -18L-1 -11','#f39251',1.4);
    p('M-8 0L-10 -7Q-1 -11 7 -9L9 -1Z','#e69539',ink,1.8);
    l('M-9 -5L-7 -4L1 -7L5 -4L7 -5','#ffe490',1.25);
    end();
  }
  function boss(pose,t){
    const run=pose==='run'||pose==='dash',strike=pose==='swing',hit=pose==='hurt';
    const speed=run?12:2.5,bob=sin(speed*t),lift=cos(speed*t);
    const shell=wash(-56,-92,-61,-22,'#fe8c39','#b03431','#5c233a','#261d33');
    local(-7,0,0,3.18,2.53); legs(speed,t,true);end();
    local(-4,-46+3*bob+(strike?6:0),hit?-.17:run?.07:.032*lift);
    // Segmented apron, then the rear pair of elytra.
    e(-10,-2,60,30,'#341e34',ink,3.4);
    l('M-44 7Q-39 18 -47 21M-26 8Q-22 20 -29 25M-8 7Q-4 23 -9 26M8 5L8 22','#855341',3);
    f('M-65 -3Q-28 -19 34 -16L18 7Q-20 19 -65 -3Z','#21192e');
    p('M-68 14C-75 -38 -42 -62 2 -50Q31 -44 40 -15L16 -7L4 -11L-3 1L-19 -3L-33 8L-48 4Z',shell,ink,3.6);
    f('M-63 -10Q-44 -32 -19 -31Q-30 -13 -32 3Q-36 -16 -53 -11Z','#ab2e33');
    p('M-67 -4L-86 -13L-66 -19Q-67 -13 -67 -4ZM-59 -25Q-72 -38 -76 -49Q-57 -42 -47 -39ZM-39 -44L-41 -65L-20 -50Z','#d8773c',ink,3);
    p('M-52 -1Q-51 -28 -26 -42L-12 -37Q-30 -27 -32 -7L-35 4Z',wash(-41,-41,-34,4,'#ffbd60','#ff6345','#633045'),ink,2.6);
    l('M-64 7L-48 -.5L-35 4L-22 -8L-13 -6M-45 -8Q-42 -22 -28 -33','#f39446',2.4);
    l('M-64 -4L-58 -10L-58 -3L-61 -1ZM-25 -12L-22 -19L-20 -13L-23 -10Z','#ffcd62',1.6);
    l('M-54 -28Q-31 -54 -8 -47M-43 -18Q-36 -35 -23 -38','#ffb15d',2.1);
    // Head and amber antlers nod independently of the carapace.
    local(20,-15,hit?-.16:strike?.27:run?.12:.04*bob);
    crown(.58+.02*lift,true);
    for(const side of [1,-1]){
      local(side*13+17,16,(side===1?-1.13:-.27)+(strike?.45:.13*lift)*side,side,.93);
      p('M-9 -6C-15 15 -6 28 25 33Q7 21 10 7L4 9L6 4L13 3L7 -8Z',wash(10,-1,0,32,'#693741','#b45f47','#f9c865'),ink,2.8);
      l('M3 14Q6 24 18 30','#ffdc86',2.3);
      end();
    }
    p('M-29 -17C-12 -40 34 -41 47 -16Q57 3 47 20Q43 9 34 19L28 29L18 19Q7 26 3 33L-3 25L-16 30Q-35 15 -29 -17Z',
      wash(16,-31,4,22,'#bf4c32','#5a2833','#291c35'),ink,3.4);
    p('M-9 -11L25 -3L19 13Q-1 16 -9 -11Z','#171226',ink,2.5);
    f('M-4 -7L21 -2Q11 16 -4 -7Z','#ff6937');
    e(12,1,4.6,5.9,'#ffdf6d');e(13,.5,2.5,4.2,'#fffed2');
    f('M41 -4L51 -11L50 -1Q43 6 41 -4Z','#ffb143');
    glow(13,0,27,'255,77,7',.4);
    e(13,0,1.8,3.4,'#fff7b5');
    p('M-20 -7L-25 -15L-16 -16L-20 -28L-11 -26Q-7 -38 8 -40L22 -36L39 -37L50 -25L50 -15L38 -7L32 7L26 -7Q3 -17 -20 -7Z',wash(15,-41,10,2,'#ffa04a','#d54129','#662037'),ink,3.3);
    f('M19 -32L32 -27L37 -31L34 -11L31 -4L28 -18Z','#8b2536');
    l('M6 -18L22 -16L31 -4L36 -13L47 -19M19 -34L27 -30L38 -33','#ffc157',2.5);
    p('M25 -23L30 -29L35 -24L31 -15Z','#ffd664','#681b28',1.7);
    l('M28 10L32 15L36 9M2 13L9 17L13 15M-13 -1L-3 10','#d67039',2.5);
    crown(-.18-.035*lift,false);
    end();
    // Shoulder shield overlaps the neck to keep the silhouette solid during a charge.
    local(-10,-11,-.07+.03*lift);
    p('M-18 22Q-30 9 -23 -17L-33 -30L-21 -30L-18 -42L-5 -36L3 -48L8 -34Q17 -30 18 -12L14 -5L18 6L10 5L4 24L-5 18L-13 27Z',
      wash(4,-39,-4,27,'#f46f34','#a42634','#59243c','#2d2036'),ink,3.2);
    l('M-24 -27L-18 -26L-15 -36L-7 -31L1 -40L4 -31L10 -26M-18 17L-13 19L-5 12L3 18L6 1L12 0','#ffa953',2);
    p('M-7 7L-17 -9L-6 -24L6 -10Z','#722939','#f4a04c',2.5);
    f('M-7 -2L-11 -10L-6 -17L-1 -10Z','#ffe585');
    glow(-7,-9,16,'255,80,18',.48+.18*bob);
    end();end();
  }
  const actors={mouse,moth,beetle,wasp,boss};
  window.Cast={
    draw(ctx,kind,x,y,scale=1,facing=1,pose='idle',t=0,alt=false){
      const draw=actors[kind];
      if(!draw)return;
      c=ctx;
      local(x,y,0,facing<0?-scale:scale,scale);
      c.lineCap='round';c.lineJoin='round';
      draw(pose,t,alt);
      end();
    }
  };
})();
