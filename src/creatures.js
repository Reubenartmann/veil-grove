// src/creatures.js - Grazing sheep flock (AI, hoof IK, fleece mesh) and forest boars (AI, combat HUD, hides).
import { notifyItem, persist } from './inventory.js';
import { brambles, loft, nearestLog, orb, rockRadius } from './objects.js';
import { cancelCombo, reset, strokePose } from './player.js';
import { P, oval } from './renderer.js';
import { abs, angle, boarMax, bone, chargeDamage, cl, combatRadius, cos, fungi, hitNumbers, hyp, identity, limb, max, mesh, min, mix, pi, rnd, sin, smooth, st, stats } from './state.js';
import { grove, hillHeight, inPen, penWorld } from './world.js';

export const flock = [];

export const fleeceGrid = new Map();

export const lambVerts = new Float32Array(4608);

export const dens = [{x:49.4,z:31},{x:54,z:29.5},{x:52,z:35.1}];

export const boars = [];

export function pasture(u,v,self=null){
 if(!inPen(u,v,.62))return false;
 for(const other of flock)if(other!==self&&hyp(u-other.x,v-other.z)<1.08)return false;
 return true
}

export function nextPatch(s,flee=false){
 let best=-Infinity,choice;s.first=false;s.speed=0;
 for(let k=0;k<28;k++){
  let a=s.yaw+2.4*k+.28*rnd(++s.seed),u=sin(a),v=cos(a),limit=(flee?1.95:1.25)+1.45*rnd(++s.seed),d=0;
  let facingPlayer=st.y<1.2&&(st.x-s.x)*u+(st.z-s.z)*v>0;
  for(let j=.08;j<=limit;j+=.08){
   let X=s.x+u*j,Z=s.z+v*j;
   if(!pasture(X,Z,s)||(facingPlayer&&hyp(st.x-X,st.z-Z)<1.05))break;
   d=j
  }
  if(d<.42)continue;
  let away=((s.x-st.x)*u+(s.z-st.z)*v)/max(.01,hyp(s.x-st.x,s.z-st.z));
  let score=d*.77+cos(a-s.yaw)*.45+rnd(++s.seed)*1.5+(flee?away*4.5:0);
  if(score>best){best=score;choice=[a,d]}
 }
 if(!choice){s.mode='look';s.until=st.time+.85;return}
 s.heading=choice[0];s.remaining=choice[1];s.mode='walk'
}

export function hoofStep(dt){
 for(const s of flock){
  const turn=angle(s.heading-s.yaw),moving=s.mode==='walk'&&(abs(turn)>.001||s.speed>.005);
  const period=(.56-.09*cl((s.speed-.68)/.24))*(.86+.14*s.scale),duration=.41*period;
  for(let n=0;n<4;n++){
   const f=s.feet[n],dx=.196*s.scale*f.i,dz=.338*s.scale*f.j;
   const delay=(n>>1)*.5+(n%2)*.115;
   f.wait=moving?(f.wait??delay)-dt/period:delay;
   if(f.age>=1){
    if(moving){if(f.wait>0)continue;f.wait+=1}
    const ahead=moving?duration+.295*period:0;
    const a=s.yaw+cl(turn,-1.62*ahead,1.62*ahead);
    const durationLeft=max(0,ahead-abs(turn)/1.62),accel=min(durationLeft,max(0,(.68-s.speed)/2.6));
    const travel=min(s.remaining,s.speed*durationLeft+2.6*accel*(durationLeft-.5*accel));
    const u=s.x+travel*sin(s.heading)+dx*cos(a)+dz*sin(a);
    const v=s.z+travel*cos(s.heading)-dx*sin(a)+dz*cos(a);
    const gap=hyp(u-f.x,v-f.z);
    if(gap<(moving?.014:.046)){if(moving)f.wait=.18;continue}
    if(!moving&&s.feet.some(p=>p.age<1))continue;
    f.x0=f.x;f.z0=f.z;f.a0=f.yaw;f.da=angle(a-f.yaw);
    f.u=u;f.v=v;f.height=min(.098,.022+.18*gap)*s.scale;f.duration=moving?duration:.21;f.age=0
   }
   f.age=min(1,f.age+dt/f.duration);
   const k=smooth(0,1,f.age);
   f.x=mix(f.x0,f.u,k);f.z=mix(f.z0,f.v,k);f.yaw=f.a0+f.da*k;
   f.lift=f.height*16*f.age*f.age*(1-f.age)**2
  }
 }
}

export function flockStep(dt){
 for(const s of flock){
  const d=hyp(st.x-s.x,st.z-s.z),near=d<1.85&&st.y<1.4;
  if(st.time>s.blink+.19)s.blink=st.time+2.1+3.4*rnd(++s.seed);
  if(st.time>s.twitch+.56)s.twitch=st.time+1.3+2.9*rnd(++s.seed);
  if(s.mode!=='walk'&&st.time>=s.until){
   if(s.mode==='eat'){s.mode='look';s.until=st.time+2.0+2.2*rnd(++s.seed)}
   else nextPatch(s,near)
  }
  if(near&&d<1.05&&s.mode!=='walk'&&st.time>s.notice){nextPatch(s,true);s.notice=st.time+3.2}
  const grazing=s.mode==='eat'&&st.time>=s.grazingAt&&!near;
  const k=grazing?4.7:5.8;
  s.bend+=dt*((Number(grazing)-s.bite)*k*k-2*k*s.bend);
  s.bite=cl(s.bite+dt*s.bend);
  const attention=1-smooth(1.55,3.2,d);
  let look=mix(.11*sin(st.time*1.27+s.idx)+.07*sin(.71*st.time+s.idx*2),cl(angle(Math.atan2(st.x-s.x,st.z-s.z)-s.yaw),-.54,.54),attention);
  s.gaze=mix(s.gaze,look,1-Math.exp(-dt*4.3));
  const delta=angle(s.heading-s.yaw);
  let turn=cl(delta,-dt*1.62,dt*1.62);
  s.yaw+=turn;s.turn=mix(s.turn,turn/dt,1-Math.exp(-dt*9));
  const walk=s.mode==='walk'&&s.bite<.24&&abs(delta)<.11;
  const pace=walk?min(near?.86:.64,Math.sqrt(4.2*s.remaining)):0;
  s.speed+=cl(pace-s.speed,-dt*3,dt*2.6);
  if(s.mode!=='walk')continue;
  let step=min(s.remaining,s.speed*dt),U=sin(s.heading),V=cos(s.heading);
  if(near&&d<1.12&&(st.x-s.x)*U+(st.z-s.z)*V>0){s.speed=0;nextPatch(s,true);continue}
  if(step&&!pasture(s.x+U*step,s.z+V*step,s)){s.speed=0;s.mode='eat';s.until=st.time+2.5+2*rnd(++s.seed);continue}
  s.x+=U*step;s.z+=V*step;s.phase+=step*2*pi/(.78*s.scale)+abs(turn)*1.65;s.remaining-=step;
  if(s.remaining<.002){s.speed=0;s.mode='eat';s.grazingAt=st.time+.38;s.until=st.time+10+8*rnd(++s.seed)}
 }
}

export function lambModel(canvas=false,s=st.lamb){
 const parts=[],sc=s.scale||1,center=P(s.x,.64*sc,s.z);
 if(center[3]<-1.4||center[3]>50||abs(center[0]-st.W/2)>st.W/2+center[2]*1.65)return;
 const distant=center[3]>13;
 function puff(b,w,h,r,col,n=8,fleece=false){
  if(canvas){
   let p=P(...b());
   if(p[3]>.13)parts.push([p,w*sc,h*sc,r*sc,col,b]);
   return
  }
  if(distant)n=fleece?16:6;
  let grid=fleeceGrid.get(n);
  if(!grid){
   grid=[];let steps=Math.ceil(n*.64);
   for(let j=0;j<=steps;j++){
    let a=pi*(j/steps-.5);
    for(let k=0;k<n;k++){let t=2*pi*k/n;grid.push([cos(a)*sin(t),sin(a),cos(a)*cos(t)])}
   }
   fleeceGrid.set(n,grid)
  }
  let O=b(),p=b(1,0,0),q=b(0,1,0),v=b(0,0,1);
  const lit=col===0,red=(col>>16)/255,green=(col>>8&255)/255,blue=(col&255)/255;
  let offset=0;
  for(let [a,d,e] of grid){
   let X=(p[0]-O[0])*a+(q[0]-O[0])*d+(v[0]-O[0])*e;
   let Y=(p[1]-O[1])*a+(q[1]-O[1])*d+(v[1]-O[1])*e;
   let Z=(p[2]-O[2])*a+(q[2]-O[2])*d+(v[2]-O[2])*e;
   let k=cl(.51+.45*Y-.17*X-.14*Z);
   let volume=fleece?1+.027*sin(10*a+3*d)*cos(9*e-4*d)+.019*cos(11*d+4*e)*cos(7*a-2*e)+.013*sin(16*e+2*a):1;
   let pt=b(a*w*sc*volume,d*h*sc*volume,e*r*sc*volume),shade=.78+.32*k;
   lambVerts[offset++]=pt[0];lambVerts[offset++]=pt[1];lambVerts[offset++]=pt[2];
   if(lit){
    let f=cl(.24+.68*k+.22*(pt[1]/sc-.56));
    lambVerts[offset++]=.735+.318*f;lambVerts[offset++]=.75+.27*f;lambVerts[offset++]=.82+.151*f
   }else{
    lambVerts[offset++]=red*shade;lambVerts[offset++]=green*shade;lambVerts[offset++]=blue*shade
   }
  }
  function put(j){let at=j*6;for(let l=0;l<6;l++)mesh[st.cursor++]=lambVerts[at+l]}
  for(let j=n;j<grid.length;j++){
   let k=(j+1)%n?j+1:j+1-n;
   if(j>=2*n){put(j-n);put(k-n);put(j)}
   if(j<grid.length-n){put(k-n);put(k);put(j)}
  }
 }
 const root=bone(identity,s.x,0,s.z,0,s.yaw),t=s.phase,g=s.bite,walk=cl(s.speed/.82+abs(s.turn)*.24);
 const breath=sin(st.time*3.05+s.idx*1.7),bob=(.014*breath+.032*walk*sin(2*t-.5))*sc;
 const body=bone(root,.026*sc*sin(t)*walk,.716*sc+bob-.036*sc*g,0,.084*g+.026*walk*sin(t),0,.045*walk*sin(t));
 const black=0x343045,hoof=0x211f30;
 function shank(a,b,r){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=hyp(dx,dz);
  const axis=bone(identity,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,Math.atan2(h,dy),Math.atan2(dx,dz));
  puff(axis,r,hyp(h,dy)*.5/sc+.045,r,black,10)
 }
 for(const f of s.feet){
  const {i,j}=f,hip=body(.192*sc*i,-.233*sc,j*.32*sc);
  const foot=bone(identity,f.x,.058*sc+f.lift,f.z,0,f.yaw);
  const ankle=foot(0,.032*sc,-.009*sc);
  const bend=j*(.027*sc+.42*f.lift);
  const joint=[mix(ankle[0],hip[0],.44)+sin(s.yaw)*bend,mix(ankle[1],hip[1],.44),mix(ankle[2],hip[2],.44)+cos(s.yaw)*bend];
  puff(bone(body,.192*sc*i,-.255*sc,j*.32*sc),.127,.15,.136,0,10);
  shank(joint,hip,.084);shank(ankle,joint,.067);
  puff(bone(identity,...joint),.067,.069,.067,black,10);
  puff(bone(foot,0,.029*sc,-.009*sc),.059,.064,.058,black,10);
  puff(bone(foot,0,0,.012*sc),.073,.058,.089,hoof,12)
 }
 puff(body,.493,.475,.665,0,32,true);
 const twitch=cl((st.time-s.twitch)/.52),flick=sin(twitch*pi)*sin(4*pi*twitch);
 puff(bone(body,.025*sc*sin(4*st.time+s.idx),.018*sc+.018*sc*sin(5*st.time),-.639*sc),.091,.129,.104,0,12);
 const rhythm=st.time*1.52+.41*sin(st.time*.93+s.idx);
 const nibble=.5+.5*cos(rhythm),chew=sin(6.87*st.time+.44*sin(st.time*1.72+s.idx));
 const browse=g*(.15*sin(st.time*.87+s.idx)+.054*sin(st.time*1.94));
 const reach=sin(.5*pi*g),dip=(.50*g+.028*g*nibble)*sc;
 const sway=(browse*.62+.009*walk*sin(t))*sc;
 const neck=bone(root,sway*.58,.789*sc+.6*bob-.229*sc*g,(.464+.137*reach)*sc,.41*g,s.gaze*.3);
 puff(neck,.265,.292,.274,0,16);
 let nod=g*(.022*cos(rhythm)-.017*sin(2.25*st.time))+.026*walk*cos(2*t);
 const skull=bone(root,sway,.927*sc+bob*(1-.75*g)-dip+.041*sc*sin(pi*g),(.579+.196*reach+.061*sin(pi*g))*sc,.072+.793*g+nod,s.gaze*(1-.76*g)+browse,.034*sin(1.77*st.time+s.idx)+.017*flick);
 puff(bone(skull,0,.005*sc,.022*sc),.276,.277,.284,black,20);
 puff(bone(skull,0,-.098*sc,.167*sc,.42),.186,.175,.217,0x484051,16);
 const blink=1-.94*sin(pi*cl((st.time-s.blink)/.198))**2;
 for(let i of [-1,1]){
  const ear=bone(skull,i*.215*sc,.11*sc,-.016*sc,0,-i*.16,i*(-.245+.058*sin(2.41*st.time+s.idx)+.29*flick+.09*walk*cos(2*t)));
  puff(bone(ear,i*.161*sc,0,0),.199,.076,.07,black,12);
  puff(bone(ear,i*.184*sc,-.01*sc,.047*sc),.126,.039,.024,0x986d75,10);
  const eye=bone(skull,i*.18*sc,.002*sc,.232*sc,0,i*.65,-i*.11);
  puff(eye,.038,.04*blink,.021,0x10101c,10);
  if(blink>.32)puff(bone(eye,-.009*sc,.012*sc*blink,.019*sc),.009,.01,.006,0xfff4db);
 }
 puff(bone(skull,0,-.151*sc,.368*sc),.045,.024,.016,0x171624,10);
 puff(bone(skull,.005*sc*g*cos(6.87*st.time),(-.211+.011*g*chew)*sc,.239*sc),.101,.061,.092,0x484051,12);
 const stem=smooth(.81,.97,g)*(.64+.22*chew+.14*nibble);
 if(stem>.02)for(let side of [-1,1]){
  const sprig=bone(skull,side*.043*sc,(-.206+.01*g*chew)*sc,.325*sc,0,0,-side*(1.13+.09*chew));
  puff(bone(sprig,0,.067*sc*stem,0),.011*stem,.076*stem,.009*stem,side>0?0xb7da58:0x88b63c,6)
 }
 if(canvas){
  let foot=P(s.x,0,s.z);oval(foot,.66*sc*foot[2],.17*sc*foot[2],'#2c321b55');
  for(let [p,w,h,r,col,b] of parts.sort((a,b)=>b[0][3]-a[0][3])){
   let up=P(...b(0,h,0));
   oval(p,(w+r)*.5*p[2],h*p[2],col?'#'+col.toString(16).padStart(6,'0'):'#fdfcf6',Math.atan2(up[0]-p[0],p[1]-up[1]))
  }
 }
}

export function freshBoar(den,id){return {...den,den,id,hp:boarMax,a:[-1.32,-1.81,-2.58][id],mode:'root',timer:2.6+.61*id,beat:id*1.7,speed:0,flash:0,hit:-100,goal:0,turn:id*2.4,alert:false}}

export function dropIndex(b){return fungi.length+2+b.id}

export function selectedHide(){const i=st.closest-fungi.length-2;return i<0?null:i<boars.length?boars[i]:i===boars.length?st.trailHide:null}

export function combatNumber(amount,X,Y,Z,colour){
 hitNumbers.push({amount,X,Y,Z,colour,start:st.time})
}

export function hogClear(X,Z,den){
 for(const stone of ridge)if(hyp(X-stone.x,Z-stone.z)<stone.extent+.55&&rockRadius(stone,X,Z)<1+.55/stone.extent)return false;
 if(hyp(X-den.x,Z-den.z)>combatRadius||nearestLog(X,Z,.44))return false;
 for(const t of brambles)if(hyp(t.x-X,t.z-Z)<t.r*.7+.46)return false;
 for(const [a,b,,size] of grove)if(hyp(a-X,b-Z)<(size<.2?.46:.57+3.1*size))return false;
 return true
}

export function hogLane(b,a,distance){
 const n=Math.ceil(distance/.32),dx=sin(a)*distance/n,dz=cos(a)*distance/n;
 for(let k=1;k<=n;k++)if(!hogClear(b.x+k*dx,b.z+k*dz,b.den))return false;
 return true
}

export function boarStep(dt){
 st.boarHurt=max(0,st.boarHurt-dt);
 if(st.boarHurt)st.flinch=max(st.flinch,.75*sin(pi*st.boarHurt/.25));
 for(const b of boars)updateHog(b,dt);
 // Separate animals without pushing a neighbour through scenery.
 for(const a of boars)for(const b of boars){
  if(a.id>=b.id||!a.hp||!b.hp)continue;
  const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz);
  if(d>=1.48)continue;
  const q=(1.48-d)*.5,u=d?q*dx/d:q,v=d?q*dz/d:0;
  if(hogClear(a.x-u,a.z-v,a.den)){a.x-=u;a.z-=v}
  if(hogClear(b.x+u,b.z+v,b.den)){b.x+=u;b.z+=v}
 }
}

export function updateHog(b,dt){
 const den=b.den;
 b.timer-=dt;b.flash=max(0,b.flash-dt);
 if(!b.hp){
  if(b.mode==='down'&&b.timer<=0)b.mode='loot';
  if(b.mode==='waiting'&&b.timer<=0&&hyp(st.x-den.x,st.z-den.z)>10){
   boars[b.id]=freshBoar(den,b.id);persist()
  }
  return
 }
 const dx=st.x-b.x,dz=st.z-b.z,d=hyp(dx,dz),dy=st.y-hillHeight(st.x,st.z),to=d>.001?Math.atan2(dx,dz):b.a;
 const turn=(a,s)=>b.a+=cl(angle(a-b.a),-s*dt,s*dt);
 const enter=(mode,t)=>{b.mode=mode;b.timer=t};
 const faceDot=cos(st.face-to-pi),swing=strokePose();
 if(d<(st.armed?(st.move===2?3.12:2.59):1.78)&&faceDot>.32&&dy<1.18&&dy>-.86&&swing.stage&&swing.cut>.26&&b.hit!==st.attackStart){
  b.hit=st.attackStart;b.flash=.24;b.hp=max(0,b.hp-(st.armed?10:5));combatNumber(st.armed?10:5,b.x,hillHeight(b.x,b.z)+1.59,b.z,"#fff2af");b.speed=0;b.alert=true;
  for(let j=0;j<7;j++)st.sparks.push({x:b.x+.54*sin(to),y:st.y+.88,z:b.z+.54*cos(to),dx:sin(j*2.4)*1.7,dz:cos(j*2.4)*1.7,dy:1.8+sin(j),start:st.time,life:.24});
  if(!b.hp){
   enter('down',.48);persist();return
  }
  enter('stagger',.43)
 }
 const playerRange=hyp(st.x-den.x,st.z-den.z);
 if(d<5.7&&playerRange<=combatRadius+1.4)b.alert=true;
 if(d>9||playerRange>combatRadius+1.4)b.alert=false;
 if(b.alert&&(b.mode==='root'||b.mode==='walk'))enter('watch',.52);
 let speedWanted=0;
 switch(b.mode){
  case 'root':
   if(b.timer<=0){
    b.turn+=2.37;b.gx=den.x+1.85*cos(b.turn);b.gz=den.z+1.55*sin(b.turn);enter('walk',6)
   }break;
  case 'walk':
   const heading=Math.atan2(b.gx-b.x,b.gz-b.z);
   turn(heading,2.25);speedWanted=.78*max(0,cos(b.a-heading));
   if(b.timer<=0||hyp(b.gx-b.x,b.gz-b.z)<.2)enter('root',2.2+sin(b.turn)*.8);
   break;
  case 'stagger':case 'rest':
   if(b.timer<=0)enter('watch',.34);break;
  case 'watch':{
   if(!b.alert){b.gx=den.x;b.gz=den.z;enter('walk',7);break}
   const near=d<1.93;
   turn(to,near?9:5.5);
   if(b.timer<=0&&abs(angle(b.a-to))<.22){
    if(!near&&!hogLane(b,to,d-1.4)){
     // Step around cover before telegraphing, never steer a committed rush.
     let best=-Infinity,steer=to;
     for(let k=-7;k<=7;k++){
      const a=to+k*.29;
      if(!hogLane(b,a,1.05))continue;
      const next={den:b.den,x:b.x+sin(a),z:b.z+cos(a)},u=st.x-next.x,v=st.z-next.z;
      let score=cos(a-to)+.3*cos(a-b.a)+(hogLane(next,Math.atan2(u,v),hyp(u,v)-1.4)?2:0);
      if(score>best){best=score;steer=a}
     }
     if(best>-Infinity){b.goal=steer;enter('flank',.57)}
    }else{b.close=near;enter('paw',near?.42:.72)}
   }
   break
  }
  case 'flank':
   turn(b.goal,7);speedWanted=2.5*max(0,cos(b.a-b.goal));
   if(b.timer<=0||d<1.93)enter('watch',.08);
   break;
  case 'paw':
   if(d<1.93){b.close=true;turn(to,10)}
   else if(b.timer>.24)turn(to,5.5);
   if(b.timer<=0){
    const slope=(hillHeight(b.x,b.z)-hillHeight(b.x+sin(b.a),b.z+cos(b.a)));
    b.rush=b.close?5.8:cl(7.1+3.4*slope,6.1,8.3);
    enter('charge',b.close?.29:min(1.55,.23+d/b.rush))
   }
   break;
  case 'charge':
   speedWanted=b.rush;
   if(b.timer<=0){enter('rest',1.45);speedWanted=0}
 }
 b.speed=mix(b.speed,speedWanted,1-Math.exp(-dt*(speedWanted>2?19:10)));
 b.beat+=dt*b.speed*(b.speed>2?4.8:7.9);
 const rushing=b.mode==='charge',sx=sin(b.a),sz=cos(b.a);
 const push=rushing?0:min(3*dt,max(0,1.12-d))*(dy<1.1?1:0);
 let X=b.x+sx*b.speed*dt-sin(to)*push,Z=b.z+sz*b.speed*dt-cos(to)*push;
 const blocked=!hogClear(X,Z,den);
 if(rushing){
  // Sweep from chest to tusks before resolving movement or hitting a boundary.
  // Use height above the player's own ground, so slope never counts as a jump.
  const along=dx*sx+dz*sz,side=dx*sz-dz*sx;
  const reach=1.01+(blocked?0:b.speed*dt);
  const contact=hyp(side,along-cl(along,0,reach))<.64||(d<1.32&&(b.close||along>=0));
  if(contact&&dy<1.04&&dy>-.8&&!st.climb){
   stats.health=max(0,stats.health-chargeDamage);st.boarHurt=.25;
   combatNumber(chargeDamage,st.x,st.y+1.95,st.z,'#ff9281');
   st.vx+=sin(to)*4;st.vz+=cos(to)*4;enter('rest',1.45);b.speed=0;
   if(!stats.health){cancelCombo();reset();stats.health=100;notifyItem('Back in the clearing')}
   return
  }
 }
 if(!blocked){b.x=X;b.z=Z}
 else if(rushing){enter('rest',1.35);b.speed=0}
 else if(b.mode==='walk'){b.gx=den.x;b.gz=den.z;turn(Math.atan2(den.x-b.x,den.z-b.z),5);b.speed=0}
 if(b.mode==='charge'||b.mode==='paw'){
  if(Math.random()<dt*17)st.dust.push({x:b.x,y:hillHeight(b.x,b.z)+.08,z:b.z,u:sin(b.beat)*.6,v:cos(b.beat)*.6,t:0})
 }
}

export function boarHUD(){
 if(st.bagOpen)return;
 st.c.save();st.c.textAlign='center';st.c.lineJoin='round';st.c.strokeStyle='#26191c';st.c.lineWidth=3;
 for(let i=hitNumbers.length-1;i>=0;i--){
  const h=hitNumbers[i],t=(st.time-h.start)/.74;
  if(t>=1){hitNumbers.splice(i,1);continue}
  const [a,b,,depth]=P(h.X,h.Y,h.Z);
  if(depth<.25)continue;
  st.c.globalAlpha=1-smooth(.47,1,t);st.c.font='bold 16px system-ui';st.c.fillStyle=h.colour;
  const label='−'+h.amount,u=a+46+12*t,v=b-42*t;
  st.c.strokeText(label,u,v);st.c.fillText(label,u,v)
 }
 st.c.restore();
 for(const enemy of boars)drawBoarBar(enemy)
}

export function drawBoarBar(b){
 if(!b.hp||hyp(b.x-st.x,b.z-st.z)>9.5)return;
 const [u,v,,depth]=P(b.x,hillHeight(b.x,b.z)+1.98,b.z);
 if(depth<.35)return;
 st.c.save();st.c.translate(Math.round(u),Math.round(v));st.c.textAlign='center';
 st.c.fillStyle='#24191ad9';st.c.fillRect(-34,-3,68,7);
 st.c.fillStyle=b.mode==='paw'?'#ff5832':'#ffbd58';st.c.fillRect(-33,-2,66*b.hp/boarMax,5);
 st.c.lineWidth=3;st.c.lineJoin='round';st.c.strokeStyle='#24191a';st.c.fillStyle='#fff4d7';st.c.font='bold 12px system-ui';
 const label=b.hp+' / '+boarMax;
 st.c.strokeText(label,0,-7);st.c.fillText(label,0,-7);
 if(b.mode==='paw'){st.c.fillStyle='#ffcf66';st.c.font='bold 21px system-ui';st.c.strokeText('!',0,-23);st.c.fillText('!',0,-23)}
 st.c.restore()
}

export function hogBake(){
 const parts={},start=st.cursor;
 let part;
 function begin(name){part=parts[name]=[]}
 function shell(j,w,h,r,col,n=10,shape=null){
  let prev;
  for(let k=0;k<=7;k++){
   const t=pi*(k/7-.5),s=sin(t),f=cos(t),row=[];
   for(let l=0;l<=n;l++){
    const a=2*pi*l/n,u=sin(a)*f,v=cos(a)*f;
    const p=shape?j(...shape(u,s,v)):j(w*u,h*s,r*v);
    row.push([...p,(col>>16)/255,(col>>8&255)/255,(col&255)/255,.865+.195*s-.065*u+.054*v]);
    if(l&&k)for(const q of [prev[l-1],prev[l],row[l],prev[l-1],row[l],row[l-1]])part.push(...q)
   }
   prev=row
  }
 }
 const ball=(j,x,y,z,w,h,r,c,n=9,p=0,a=0,b=0)=>shell(bone(j,x,y,z,p,a,b),w,h,r,c,n);
 function spike(a,b,r,s,col,n=7){
  let ax=limb(a,b),len=hyp(...a.map((v,k)=>v-b[k])),prev;
  for(let k=0;k<=n;k++){
   const angle=k*2*pi/n,dx=sin(angle),dz=cos(angle);
   const pt=(y,w)=>[...ax(w*dx,y,w*dz),(col>>16)/255,(col>>8&255)/255,(col&255)/255,.94+.115*dz-.075*dx];
   let lo=pt(-len,s),hi=pt(0,r);
   if(k)for(const p of [prev.lo,lo,hi,prev.lo,hi,prev.hi])part.push(...p);
   prev={lo,hi}
  }
 }
 const I=identity,dark=0x4c322b,tip=0x352627,mane=0x5c3b2a;
 // Interpolated contours give a continuous surface from rump to shoulders,
 // and from forehead to nose. Each cross section carries its own warm shading.
 function form(rows,col,n=20,vertical=false,shape=null,sub=2){
  let prev;
  for(let k=0;k<=(rows.length-1)*sub;k++){
   let j=Math.floor(k/sub),t=k/sub-j;
   const [z,y,w,h,l]=rows[j].map((b,i)=>{
    const a=rows[max(0,j-1)][i],c=rows[min(j+1,rows.length-1)][i],d=rows[min(j+2,rows.length-1)][i];
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
   }),row=[];
   for(let m=0;m<=n;m++){
    const u=sin(m*2*pi/n),v=cos(m*2*pi/n),pt=shape?shape(w*u,y+h*v,z,u,v):vertical?[w*u,z,y+h*v]:[w*u,y+h*v,z];
    row.push([...pt,(col>>16)/255,(col>>8&255)/255,(col&255)/255,l*(1+(vertical?.103:.236)*v-.061*u)]);
    if(m&&prev)for(let a of [prev[m-1],prev[m],row[m],prev[m-1],row[m],row[m-1]])part.push(...a)
   }
   prev=row
  }
 }
 // Curved locks with a broad root and a swept, pointed tip.
 function lock(x,y,z,dx,dy,dz,w,h,col){
  let prev;
  for(let j=0;j<=4;j++){
   const t=j/4,r=(1-t)*(1+.64*t),row=[];
   for(let k=0;k<=7;k++){
    let u=sin(k*2*pi/7),v=cos(k*2*pi/7);
    row.push([x+t*dx+w*r*u,y+dy*(1.66*t-.66*t*t)+h*r*v,z+dz*t+.055*r*v,(col>>16)/255,(col>>8&255)/255,(col&255)/255,.89+.21*v+.18*t]);
    if(prev&&k)for(let a of [prev[k-1],prev[k],row[k],prev[k-1],row[k],row[k-1]])part.push(...a)
   }
   prev=row
  }
 }
 begin('body');
 form([[-.89,.003,0,0,.72],[-.82,.003,.25,.24,.91],[-.66,.016,.417,.413,.97],[-.45,.006,.48,.487,1],[-.22,.003,.487,.54,.98],[.03,.017,.524,.591,.96],[.29,.046,.566,.636,.94],[.49,.053,.539,.616,.89],[.69,.047,.44,.495,.77],[.81,.044,.295,.36,.71],[.86,.04,0,0,.64]],0x936b4c,28);
 for(let i of [-1,1]){
  for(let k=0;k<4;k++)lock(i*(.467-.008*k),.23-.115*k,.426,.135*i,-.16,-.31+.018*k,.078,.099,k%2?0x886044:0x916748)
 }
 for(let k=0;k<6;k++){
  let z=.67-.113*k;
  lock(.028*sin(4*k),.58-.012*k,z,.034*cos(k),.273-.025*k+.038*sin(4*k),-.35,.138,.092,k%2?0x60402d:0x694833);
  for(let i of [-1,1])lock(i*.126,.545-.015*k,z,.091*i,.197-.02*k,-.318,.12,.102,k%2?0x75503a:0x7b5438)
 }
 for(let k=0;k<31;k++){
  const a=2.4*k,f=Math.sqrt(k/31),u=.441*sin(a)*f,v=-.323+.296*cos(a)*f;
  ball(I,u,.557*Math.sqrt(max(.04,1-(u/.51)**2-(v/.865)**2))+.088*v+.046,v,.119,.068,.112,[0x84983a,0xa9b747,0x718230][k%3],7)
 }
 for(let i of [-1,1]){
  let a=[.165*i,.53,-.34],b=[.208*i,.686+.03*i,-.372];
  spike(a,b,.026,.018,0xe5cb94);
  ball(I,b[0],b[1],b[2],.079,.061,.077,i<0?0xd68b45:0xcc6333,10);
  ball(I,b[0]-.02,b[1]+.056,b[2],.013,.009,.017,0xffdfa5,6);
  spike([i*.25,.427,-.19],[i*.433,.602,-.18],.023,.011,mane);
  spike([i*.372,.54,-.18],[i*.483,.553,-.218],.017,.006,mane)
 }
 spike([0,.52,-.238],[.038,.873,-.319],.016,.008,0x594729);
 ball(I,.098,.847,-.32,.104,.042,.035,0xa3ba4b,8,0,0,.62);
 ball(I,-.028,.771,-.3,.081,.035,.046,0x758c31,8,0,0,-.57);
 begin('head');
 form([[-.33,.018,0,0,.74],[-.224,.029,.317,.359,.82],[-.028,.03,.433,.454,.96],[.152,.016,.447,.437,1.01],[.271,-.018,.413,.39,1.05],[.38,-.058,.355,.327,1.05],[.455,-.098,.281,.261,.93],[.519,-.137,.231,.208,.99],[.624,-.166,.185,.157,1.14],[.713,-.167,.161,.123,.93],[.742,-.17,0,0,.87]],0x9d714f,32,false,(x,y,z,u,v)=>{
   let hollow=Math.exp(-((abs(x)-.218)**2*182+(y-.054)**2*160))*smooth(.23,.42,z);
   return [x*(1-.068*v),y,z-.046*hollow]
 });
 for(let i of [-1,1]){
  for(let k=0;k<4;k++)lock(i*(.32-.012*k),.055-.08*k,.246,i*(.167-.013*k),-.125,-.213,.075,.083,k%2?0x996d4b:0x926448);
  const ear=bone(I,i*.314,.28,.105,-.23,0,-i*.623);
  shell(ear,.13,.19,.08,0x976445,14,(u,s,v)=>[u*.128*(1-.49*s),s*.207+.075,v*.075-.049*s*s]);
  shell(ear,.1,.15,.05,0x533326,12,(u,s,v)=>[u*.088*(1-.5*s),.086+s*.154,.062+.023*v-.026*s*s]);
  spike(ear(0,.165,.003),ear(.021*i,.344,-.046),.078,0,0x906245,10);
  const eye=bone(I,i*.216,.056,.408,0,.73*i,.53*i);
  ball(eye,0,0,0,.096,.063,.037,0x563529,14);
  ball(eye,0,0,.025,.075,.043,.027,0x271c1b,14);
  ball(eye,0,0,.048,.036,.026,.012,0xff9204,12);
  ball(eye,-.004*i,.003,.058,.015,.018,.006,0xfff6a2,9);
  ball(eye,.014*i,.071,-.031,.135,.049,.061,0x996846,14);
  // Shared rings sweep from a broad root around the cheek into a fine ivory point.
  let previous;
  for(let k=0;k<=12;k++){
   const t=k/12,a=t*2.12-.14,r=.083*(1-t)*(1+.19*t),ring=[];
   for(let n=0;n<=10;n++){
    const u=pi*n/5,f=.193+r*cos(u),l=.79+.22*t+.105*sin(u);
    ring.push([i*(.169+f*sin(a)),-.002-f*cos(a),.494+.107*sin(t*pi)+r*sin(u),1,.933,.747,l]);
    if(k&&n)for(let q of [previous[n-1],previous[n],ring[n],previous[n-1],ring[n],ring[n-1]])part.push(...q)
   }
   previous=ring
  }
 }
 form([[.68,-.167,.145,.097,.75],[.719,-.16,.18,.124,.86],[.752,-.154,.178,.121,1.16],[.767,-.154,.151,.098,1.03],[.772,-.154,0,0,.92]],0xdc9075,24,false,(x,y,z,u,v)=>[x*(1-.272*v),y,z-.208*(y+.154)]);
 for(let i of [-1,1])ball(I,i*.073,-.16,.773,.034,.046,.012,0x482724,12,-.205,0,i*.39);
 for(let j=-2;j<=2;j++)lock(j*.065,.271-.021*abs(j),.29-.025*abs(j)+.018*sin(j*4),j*.037,.31-.028*abs(j)+.028*sin(j*4),-.296,.084,.078,j%2?0x755039:0x69452f);
 begin('leg');
 form([[.204,0,0,0,.81],[.09,.001,.139,.161,.92],[-.096,.006,.154,.172,1],[-.209,.012,.121,.119,.86],[-.303,-.016,.089,.089,.87],[-.381,-.033,.071,.073,.91],[-.473,.005,.072,.08,.84],[-.524,.025,.075,.074,.65]],0x80573d,14,true);
 for(let i of [-1,1])ball(I,i*.044,-.513,.047,.053,.066,.105,tip,10,0,i*.062,0);
 begin('tail');
 let last=[0,0,0];
 for(let k=1;k<=13;k++){
  const a=k*.535,q=[.031*sin(a), .023*k+.105*sin(a),-.19+.142*cos(a)];
  spike(last,q,.024,.023,dark,6);last=q
 }
 lock(...last,.021,.176,-.147,.057,.057,dark);lock(...last,-.012,.124,-.18,.047,.042,mane);
 for(let k in parts)parts[k]=new Float32Array(parts[k]);
 st.cursor=start;return parts
}

export function forestBoar(){if(st.trailHide)drawHog(st.trailHide);for(const enemy of boars)drawHog(enemy)}

export function drawHog(b){
 if(b.mode==='waiting'||hyp(st.x-b.x,st.z-b.z)>29)return;
 const H=hillHeight(b.x,b.z),center=P(b.x,H+.9,b.z);
 if(center[3]<-1.6||center[3]>41||abs(center[0]-st.W/2)>st.W*.5+abs(center[2])*1.75)return;
 if(b.mode==='loot'){
  const j=bone(identity,b.x,H+.32+.042*sin(3*st.time),b.z,.13,st.time*.8);
  const lit=st.closest===dropIndex(b);
  for(let i of [-1,1]){
   let roll=bone(j,0,.063*i,0,0,0,pi*.5);
   loft(roll,[[-.221,.001,.001],[-.213,.085,.085,0,0,0xf0c386],[.213,.085,.085],[.221,0,0,0,0,0xf0c386]],lit?0xefad65:0xb5713f,12)
  }
  for(let i of [-1,1])loft(bone(j,.11*i,0,0,0,0,pi*.5),[[-.02,.157,.095],[.02,.157,.095]],0x54342a,12);
  for(let k=0;k<4;k++)orb(bone(j,.21*sin(k*3),.2+(st.time*.39+k*.25)% .45,.18*cos(k*3)),.014,.032,.014,0xfff3ae,5);
  return
 }
 if(!b.hp&&b.mode!=='down')return;
 if(!st.hogParts)st.hogParts=hogBake();
 const down=b.mode==='down'?1-cl(b.timer/.48):0,scale=1-smooth(.42,1,down),flash=cl(b.flash/.24);
 const step=(name,j)=>{
  const a=st.hogParts[name],o=j(),A=j(1,0,0),B=j(0,1,0),C=j(0,0,1);
  for(let k=0;k<3;k++){A[k]=(A[k]-o[k])*scale;B[k]=(B[k]-o[k])*scale;C[k]=(C[k]-o[k])*scale}
  for(let n=0;n<a.length;n+=7){
   const X=a[n],Y=a[n+1],Z=a[n+2],l=a[n+6];
   for(let k=0;k<3;k++)mesh[st.cursor++]=o[k]+A[k]*X+B[k]*Y+C[k]*Z;
   mesh[st.cursor++]=a[n+3]*l+flash*.58;mesh[st.cursor++]=a[n+4]*l+flash*.28;mesh[st.cursor++]=a[n+5]*l+flash*.18
  }
 };
 const s=sin(b.a),c0=cos(b.a),grade=hillHeight(b.x+s*.5,b.z+c0*.5)-hillHeight(b.x-s*.5,b.z-c0*.5);
 const pace=cl(b.speed/.77),bob=.014*sin(st.time*3.1)+pace*.036*sin(2*b.beat),root=bone(identity,b.x,H,b.z,0,b.a);
 const body=bone(root,0,.875*scale+bob,-.075*sin(pi*flash),-grade-.14*flash,0,1.32*down);
 const jab=b.mode==='rest'&&b.close?sin(pi*cl((1.45-b.timer)/.22)):0;
 const sniff=b.mode==='root'?.38+.059*sin(st.time*6):b.mode==='paw'?.23:b.mode==='charge'?.14:0;
 b.dip=mix(b.dip||0,sniff,1-Math.exp(-14*max(.001,st.time-(b.drawAt??st.time-.016))));b.drawAt=st.time;
 step('body',body);step('head',bone(body,0,.154-.2*b.dip+.065*jab,.576+.09*jab,-.032-.23*jab+1.56*b.dip+.031*sin(b.beat)-.21*flash,.075*sin(st.time*2),0));
 step('tail',bone(body,0,.057,-.852,0,.38*sin(st.time*4)));
 for(let i of [-1,1])for(let j of [-1,1]){
  const t=b.beat+(i*j<0?pi:0),paw=b.mode==='paw'&&j>0&&i===1?.097*max(0,sin(st.time*21)):0;
  const angle=.44*sin(t)*pace+paw*2,loc=root(i*.259,0,j*.46+.53*sin(angle));
  const floor=hillHeight(loc[0],loc[2])-H;
  step('leg',bone(root,i*.259,.57*scale*cos(angle)+.123*pace*max(0,cos(t))+floor+paw,j*.46,-angle))
 }
}

export function initCreatures() {
 flock.length = 0;
 const initialFlock = [
 [-2.35,-.65, 1.05,1.00,412, 1.4],
 [  .25, .75,-1.85, .88,731, 4.2],
 [ 2.55,-.75, 2.35, .80,919, 2.6]
].map(([u,v,a,scale,seed,until],idx)=>{
 const [sx,sz]=penWorld(u,v);
 const s={idx,x:sx,z:sz,yaw:a,heading:a,scale,first:true,phase:idx*1.9,speed:0,remaining:0,
  mode:'eat',until:6+until*2,grazingAt:1.2+idx*.4,bite:idx===1?0:.85,bend:0,gaze:0,notice:0,seed,blink:1.8+idx*.7,twitch:1.1+idx*.5,turn:0};
 s.feet=[[-1,-1],[1,1],[1,-1],[-1,1]].map(([i,j])=>({
  i,j,x:sx+.196*scale*i*cos(a)+.338*scale*j*sin(a),
  z:sz-.196*scale*i*sin(a)+.338*scale*j*cos(a),yaw:a,lift:0,age:1
 }));
 return s
});
 flock.push(...initialFlock);
 st.lamb = flock[0];
 boars.length = 0;
 boars.push(...dens.map(freshBoar));
}
