// src/player.js - Player physics, climbing/vaulting IK, stride cycle, cloth sim, outfits, armour, and sword combat.
import { boarStep, flockStep, hoofStep } from './creatures.js';
import { notifyItem } from './inventory.js';
import { adjustBoot, brambleCollide, canvasSword, collide, cord, cottageChest, displaySword, footing, gapTo, helmStand, ironHelm, loft, nearby, onTop, orb, panel, quad, rimDistance, rockContact, rocks, rootFloor, startRock, wood, woodenSword } from './objects.js';
import { P, line, oval, poly } from './renderer.js';
import { B, BOOTS, BREECHES, HOOD, IRON, IRON_BOOTS, IRON_BRACERS, IRON_CHEST, IRON_LEGS, SWORD, T, TUNIC, abs, alignedFrame, angle, bench, blendJoint, bone, boxes, chestItems, cl, cos, faceFrame, fungi, hyp, identity, items, joint, key, limb, max, mesh, min, mix, pi, pressed, prints, radialSamples, radius, sin, slashes, smooth, spring, st, stats, stepBox, tower, wind, worn } from './state.js';
import { advect, cottageFloor, cottageView, fireFooting, firelight, grove, hearth, hillHeight, houseStep, hut, penCollide, pond, poolFloor, stove } from './world.js';
import { CharacterAnimator } from './characterAnimator.js';
import { getThreeContext } from './renderer.js';

let playerAnimator = null;

export function initPlayerAnimator(clips = {}) {
  const rig = getThreeContext()?.rigs?.characterRig;
  if (!rig) return null;
  playerAnimator = new CharacterAnimator(rig, clips);
  return playerAnimator;
}

export function triggerPlayerAttack() {
  if (!playerAnimator) initPlayerAnimator();
  return playerAnimator ? playerAnimator.requestAttack() : false;
}

export function stepPlayerAnimator(dt, state) {
  if (!playerAnimator) initPlayerAnimator();
  if (playerAnimator) playerAnimator.update(dt, state);
}


export const cycle = [
 [0,0,0,0],
 [.085,-.527,.121,.73],
 [.18,-.789,.236,1.04],
 [.266,-.85,.358,1.14],
 [.373,-.79,.535,1.14],
 [.46,-.568,.572,1.07],
 [.553,-.255,.525,.963],
 [.653,.046,.44,.79],
 [.73,.28,.319,.513],
 [.83,.526,.175,.027],
 [.898,.546,.093,-.222],
 [.956,.401,.028,-.121],
 [1,0,0,0]
];

export const armForm = [
 [[.323,.034],[.284,.036],[.225,.044],[.167,.055],[.117,.058],[.084,.057],[.046,.051]],
 [[.046,.049],[.102,.054],[.166,.062],[.229,.064],[.276,.072],[.324,.083],[.36,.087],[.383,.082],[.401,.071],[.42,.046],[.431,.001]],
 .365,.323,.047
];

export const legForm = [
 [[.535,.04],[.474,.041],[.401,.042],[.343,.048],[.282,.061],[.214,.073],[.157,.076],[.097,.068],[.053,.059]],
 [[.05,.059],[.11,.069],[.178,.082],[.257,.093],[.357,.099],[.426,.1],[.504,.094],[.558,.071],[.593,.003]],
 .5225,.5225,.055
];

export const skyLinen = 0x6ea3de;

export const capeCloth = 0x6196d6;

export const capeLining = 0x355b91;

export const deepLinen = 0x4b7cb7;

export const stitch = 0xe8d3a4;

export const stitchBright = 0xf5e5bf;

export const slatePant = 0x557796;

export const slateDark = 0x3a5470;

export const tan = 0xc69668;

export const hide = 0x8d573b;

export const pouchFlap = 0xaa6d47;

export const soleBrown = 0x4b2e26;

export const brass = 0xe9c27c;

export const trouserForm = [
 [[.196,.066],[.194,.086],[.162,.087],[.150,.084],[.140,.088],[.128,.107],[.102,.114],[.070,.114],[.040,.108]],
 [[.046,.105],[.136,.107],[.244,.110],[.340,.110],[.430,.109],[.506,.104],[.570,.086],[.612,.030]],.5225,.5225,.103];

export const ironLegForm = [
 [[.220,.068],[.190,.076],[.155,.084],[.118,.094],[.078,.100],[.042,.102]],
 [[.046,.103],[.140,.108],[.248,.111],[.345,.111],[.432,.109],[.506,.104],[.570,.086],[.612,.030]],.5225,.5225,.101];

export const ironBright = 0xc2cdd6;

export const ironSteel = 0x96a4ae;

export const ironDark = 0x6b7883;

export const ironInside = 0x39444e;

export const leathWarm = 0x9c6040;

export const leathMid = 0x854f34;

export const leathDark = 0x5c3624;

export const leathRim = 0x45281c;

export const shoeProfile = [[-.089,.001,.001,0,.061],[-.086,.054,.119,0,.067],[-.076,.066,.144,0,.078],[-.055,.069,.153,0,.083],[-.032,.066,.142,0,.072],[-.013,.061,.108,0,.043],[.012,.053,.079,0,.019],[.043,.046,.057,0,.003],[.071,.04,.044],[.086,.021,.022]];

export const outfitSlot = id=>id===HOOD||id===IRON?0:id===TUNIC||id===IRON_CHEST?1:id===IRON_BRACERS?2:id===BREECHES||id===IRON_LEGS?3:id===BOOTS||id===IRON_BOOTS?4:-1;

export const wearable = id=>outfitSlot(id)>=0;

export const moves = [
 // Wind-up, edge travel, first chain frame, recovery, latest follow-up.
 {wind:.128,travel:.112,link:.295,end:.51,window:.60},
 {wind:.082,travel:.104,link:.255,end:.475,window:.60},
 {wind:.235,travel:.126,link:.50,end:.71,window:.64}
];

export const relaxed = {weight:0,twist:0,drop:0,shift:0,lean:0,roll:0,side:0,load:0,stage:0,cut:0,stride:0,toe:0,extend:0,step:0,lift:0,drive:0,offArm:0,plant:0,pivot:0,hips:0};

export function idleRig(){
 return {shoulders:joint(),roll:joint(),hips:joint(),balance:joint(),chin:joint(),follow:joint(),phase:0,breath:0,cycle:0}
}

export function restMotion(dt,moving){
 const m=st.idle;
 if(moving&&st.still>2.6)m.cycle++;
 st.still=moving?0:st.still+dt;
 // A free-running breath keeps its phase when a gesture ends.
 m.phase+=dt*(1.74+.108*sin(.76*st.time)+.064*cos(.39*st.time));
 const cycle=Math.floor(st.still/23.6)+m.cycle,side=cycle%2?-1:1,t=st.still%23.6;
 const pulse=(a,b,c,d)=>smooth(a,b,t)-smooth(c,d,t);
 const survey=.535*pulse(2.6,3.35,4.06,5.15)-.49*pulse(4.48,5.54,6.21,7.14);
 const swap=cycle%3===1;
 const shrug=swap?pulse(17.6,18.17,18.26,19.02):pulse(8.24,8.75,8.93,9.61)-.115*pulse(9.6,9.86,9.9,10.38);
 const settle=pulse(11.72,12.68,14.36,15.49);
 const sky=pulse(12.12,13.12,13.98,15.08);
 const stretch=swap?pulse(8.3,9.01,9.28,10.15):pulse(18.18,18.96,19.18,20.15);
 const drop=swap?pulse(8.55,9.37,9.62,10.53):pulse(18.45,19.34,19.63,20.6);
 m.breath=sin(m.phase+.16*sin(m.phase))+.14*shrug+.24*stretch;
 // The head leads. The chest follows first, then the pelvis and loose arms.
 const track=(j,target,hz)=>spring(j,moving?0:target,moving?31:hz,.92,dt);
 track(st.gaze,side*(survey+.245*sky-.126*drop),13);
 track(st.chestLook,.355*st.gaze.x,8.8);
 track(m.hips,.31*st.chestLook.x,6.8);
 track(m.balance,side*(.045*settle-.022*stretch)+.092*st.chestLook.x,7.2);
 track(m.shoulders,.79*shrug+.41*stretch,13);
 track(m.roll,side*(.105*shrug+.51*stretch-.24*settle),10);
 track(m.chin,.089*shrug-.204*sky+.085*drop,9);
 track(m.follow,m.shoulders.x,9)
}

export function shoulderLift(i){
 return (.071*st.idle.shoulders.x+.047*i*st.idle.roll.x+.011*st.idle.breath*readyPose())
}

export function reset(){st.elevation=st.pitchCam=.172;st.zoom=st.range=6.8;st.canGrab=false;
 st.soles=[-1,1].map(i=>({i,locked:false,dx:0,dz:0,raise:0,when:-1}));st.pace=0;
 st.fabric=Array.from({length:25},()=>({...joint(.14),side:joint(),left:joint(),right:joint(),pressure:0}));st.priorLift=st.stopAge=st.brakeSpeed=0;
 st.stopPose=joint();st.pitchSpring=joint();st.headRoll=joint();st.poise=1;st.still=0;st.idle=idleRig();st.gaze=joint();st.chestLook=joint();st.climb=null;
 st.vaultStart=st.vaultEnd=-10;st.vaultStyle=0;st.touchJump=null;st.flight=st.landing=-10;st.prep=st.chain=0;st.shortHop=false;st.sparks=[];
 st.arms=[-1,1].map(i=>({i,pitch:joint(.15),spread:joint(.2),curl:joint(.28),hand:joint()}));
 st.jumpSide=1;st.rimReach=0;st.rollSpring=joint();st.bank=st.thrust=st.tuck=0;st.nod=joint();st.skid=st.skidClock=0;st.braking=false;st.hold=st.brace=st.drive=st.windup=st.loadJump=st.launch=st.armPhase=st.armWeight=0;st.lead=1;st.x=-4.0;st.z=2.4;st.y=st.vx=st.vz=st.vy=st.cy=st.phase=st.air=st.land=st.buffer=st.speed=st.lean=st.manual=st.turn=st.impact=0;st.cx=st.x;st.cz=st.z;st.yaw=1.18;st.face=0.96;st.clothYaw=st.face;st.grace=.1;st.ground=true;st.flow=0;st.dust=[];st.trail=Array(26).fill(st.face)}

export function puff(n){for(let i=0;i<n;i++)st.dust.push({x:st.x+Math.random()*.32-.16,z:st.z+Math.random()*.32-.16,y:st.y+.045,u:Math.random()*2-1-st.vx*.15,v:Math.random()*2-1-st.vz*.15,t:0})}

export function burst(n,energy){
 for(let i=0;i<n;i++){
  let a=i*2.4+st.time,r=(1.1+Math.random()*1.4)*energy;
  st.sparks.push({x: st.x,y:st.y+.045,z: st.z,dx:r*sin(a),dz:r*cos(a),dy:(.75+Math.random()*1.4)*energy,start:st.time,life:.21+.19*Math.random()})
 }
}

export function glints(){
 for(let m of st.sparks){
  let t=st.time-m.start,f=cl(t/m.life),p=P(m.x+t*m.dx,m.y+max(0,t*(m.dy-4*t)),m.z+t*m.dz);
  if(p[3]<1)continue;
  let r=(1-f)*p[2]*.033,X=p[0],Y=p[1];
  st.c.globalAlpha=.8*(1-f);oval(p,r*2,r*2,'#ffcd7550');
  poly([[X-r,Y],[X,Y-r*1.6],[X+r,Y],[X,Y+r*1.6]],'#fffce4')
 }
 st.c.globalAlpha=1
}

export function mount(nx,nz,ox,oz,dir,power,box=stepBox){
 const {x:bx,z:bz}=box,B=nx?(box.depth||box.b):box.b,extent=nx?box.b:(box.depth||box.b);
 let incoming=nx*st.vx+nz*st.vz,intent=nx*sin(dir)+nz*cos(dir);
 if(!st.ground||st.braking||st.windup>0||power<.14||intent<.11||incoming<.22)return false;
 let lateral=st.vx*nz-st.vz*nx,angleIn=Math.atan2(lateral,incoming),oblique=smooth(.18,1.1,abs(angleIn));
 let along=cl((ox-bx)*nz-(oz-bz)*nx,-B-.14,B+.14);
 st.climb={box,extent,span:B,base:0,nx,nz,along,start:st.time,t:0,height:.99,catchLoad:0,press:0,twist:0,weight:0,fold:0,angleIn,oblique,
   side:angleIn>=0?1:-1,first:oblique>.2?Math.sign(angleIn):sin(st.phase)>0?-1:1,
   duration:.824-.125*oblique+.052*(1-st.speed),ox,oz,entry:st.face,
   end:cl(along+lateral*.216,-B+.5,B-.5),velocity:hyp(st.vx,st.vz)};
 st.climb.plant=cl(mix(along,st.climb.end,.58)+.15*st.climb.first,-B+.2,B-.2);
 st.climb.startDepth=(ox-bx)*nx+(oz-bz)*nz+extent;
 st.x=ox;st.z=oz;st.y=st.vy=st.grace=st.hold=st.skid=st.buffer=0;st.ground=false;puff(4);return true
}

export function catchRim(dir,power){
 if(!st.canGrab||st.ground||st.y<tower.h-2.33||st.vy< -6.8)return false;
 // Delay commitment on ascent until the hands are near the rim.
 if(st.vy>0&&st.y<tower.h-1.93&&!(st.shortHop&&st.vy<1.75))return false;
 for(let [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  let gap=(tower.x-st.x)*nx+(tower.z-st.z)*nz-B;
  if(gap<.01||gap>.695)continue;
  let along=(st.x-tower.x)*nz-(st.z-tower.z)*nx;
  if(abs(along)>B-.035)continue;
  let into=st.vx*nx+st.vz*nz,aim=power*(sin(dir)*nx+cos(dir)*nz),facing=sin(st.face)*nx+cos(st.face)*nz;
  if(aim<-.08||facing<.16||(aim<.12&&into<.48&&!(gap<.51&&facing>.77)))continue;
  let lateral=st.vx*nz-st.vz*nx,angleIn=cl(Math.atan2(lateral,max(into,aim*4,.5)),-1.1,1.1);
  let oblique=smooth(.15,1.12,abs(angleIn)),side=angleIn<0?-1:1;
  let base=tower.h-T,end=cl(along+lateral*.134,-B+.53,B-.53);
  let first=oblique>.16?side:sin(st.phase)>0?-1:1;
  st.climb={box:tower,base,high:true,nx,nz,along,angleIn,oblique,side,first,
    start:st.time,startDepth:-gap,entry:st.face,entryY:st.y,end,velocity:max(2,hyp(st.vx,st.vz)),
    t:0,weight:0,fold:0,catchLoad:0,press:0,twist:0,height:st.y+.93,
    hang:cl((base-st.y+.12)/.91),duration:.78+.31*cl((base-st.y+.12)/.91),
    plant:cl(mix(along,end,.58)+.15*first,-B+.2,B-.2)};
  st.canGrab=st.ground=st.braking=false;st.vx=st.vz=st.vy=st.grace=st.hold=st.skid=st.buffer=0;
  return true
 }
 return false
}

export function stepUp(dt,dir,power){
 let m=st.climb,{nx,nz,angleIn,oblique,side}=m,t=m.t=cl((st.time-m.start)/m.duration),
 ease=k=>1-Math.exp(-k*dt),rise=smooth(.1,.82,t),over=smooth(.28,1.12,t),
 edge=Math.atan2(nx,nz),endYaw=edge+angleIn*.76;
 // Compress, catch, drive off the rear foot, plant the high boot, then rise.
 let reach=smooth(0,.18,t),transfer=smooth(.24,.77,t),finish=smooth(.66,1,t);
 spring(st.pitchSpring,0,31,.9,dt);spring(st.stopPose,0,28,.85,dt);spring(st.headRoll,st.bank,16,.83,dt);
 // Eyes lead: locate the lip, shift to the high boot, then look toward the exit.
 m.lookDown=.48*smooth(0,.17,t)-.38*smooth(.21,.45,t)+.39*smooth(.43,.582,t)-.63*smooth(.58,.8,t)+.14*smooth(.8,1,t);
 m.lookAcross=m.first*(-.22*smooth(0,.19,t)+.55*smooth(.23,.54,t)-.33*smooth(.56,.83,t))+
   .26*angleIn*sin(pi*smooth(.48,1,t));
 st.rimReach*=Math.exp(-dt*(t>.14?31:1.25));
 m.weight=smooth(0,.16,t)*(1-smooth(.78,1,t));
 m.fold=reach*(1-smooth(.54,.91,t));
 m.catchLoad=smooth(.153,.275,t)*(1-smooth(.29,.47,t));
 m.press=smooth(.26,.56,t)*(1-smooth(.58,.79,t));
 m.twist=m.first*(.13*m.catchLoad-.22*m.press)*(1+.42*m.oblique);
 m.height=1.008+.027*reach-.113*m.catchLoad+.71*smooth(.26,.64,t)+.212*smooth(.54,.81,t)+(.17+.105*power)*finish;
 let along=mix(m.along,m.end,.32*smooth(0,.53,t)+.68*smooth(.38,1,t));
 let depth=mix(m.startDepth,-.567,reach)+.216*smooth(.304,.55,t)+.57*smooth(.29,.78,t)+(.55-.14*oblique)*t**4;
 let offset=m.base;
 if(m.high){
  // Sink into the grip before the arms extend and the leading knee clears.
  let catchIn=smooth(0,.143,t),pull=smooth(.221,.478,t);
  let delta=m.entryY-m.base;
  offset+=delta>0?delta*(1-smooth(0,.345,t)):mix(delta,-.62*m.hang,catchIn)*(1-pull);
  let suspended=catchIn*(1-pull)*m.hang;
  depth+=.205*suspended;
  m.fold*=1-.73*suspended;m.catchLoad*=1-.65*suspended;
  m.lookDown-=.81*catchIn*(1-smooth(.21,.49,t));
  m.height+=.053*suspended;
  if(!m.caught&&t>=.145){
   m.caught=true;
   for(let i of [-1,1]){
    let [u,h,v]=grip(i);
    for(let k=0;k<4;k++)st.sparks.push({x:u,y:h,z:v,dx:cos(k*2)*.63,dz:sin(k*2)*.63,dy:.92+.16*k,start:st.time,life:.23})
   }
  }
 }
 if(m.rock){
  const extra=m.box.h-m.base-T;
  offset+=extra*smooth(.12,.71,t);
  depth-=(m.high?.24:.17)*sin(pi*smooth(0,.72,t));
 }
 m.offset=offset;m.height+=offset;
 let inset=depth-(m.extent??B);
 st.x=m.box.x+inset*nx+along*nz;st.z=m.box.z+inset*nz-along*nx;
 st.y=offset+T*smooth(.25,.86,t);
 st.face=m.entry+angle(edge+.28*angleIn-m.entry)*smooth(0,.23,t)+.48*angleIn*smooth(.43,1,t);
 st.face+=m.first*(.18+.21*oblique)*sin(pi*transfer);
 let exit=power?endYaw+cl(angle(dir-endYaw),-.64,.64):endYaw;
 st.face+=angle(exit-endYaw)*smooth(.74,1,t);
 st.buffer-=dt;st.phase+=dt*(1.8+8*smooth(.63,1,t));st.armPhase=st.phase;
 st.speed=mix(st.speed,.09+.57*power*smooth(.61,.91,t),ease(16));st.lean=mix(st.lean,.2+(.07+.31*power)*smooth(.56,.95,t),ease(12));
 st.bank=mix(st.bank,-side*oblique*.46*m.fold,ease(16));st.rollSpring.x=st.bank;st.rollSpring.v=0;
 st.turn*=.88;st.thrust*=.9;st.drive*=Math.exp(-dt*13);st.brace*=.88;st.air*=Math.exp(-dt*18);st.land*=.82;st.armWeight=mix(st.armWeight,st.speed*finish,ease(14));
 st.flow=mix(st.flow,.25+.54*sin(pi*transfer)+(.145+.105*power)*finish,ease(9));st.clothYaw+=angle(st.face-st.clothYaw)*ease(7);
 for(let j of st.arms){
  let out=j.i===side?oblique:0;
  const carry=finish*power,reachArm=m.fold*(1-.59*transfer);
  spring(j.pitch,mix(.11-1.16*reachArm+.39*out*m.weight-.81*j.i*sin(st.phase+.5)*carry,-2.55,st.rimReach),30,.9,dt);
  spring(j.spread,.2+.92*out*m.weight,25,.8,dt);
  spring(j.curl,.42+.74*m.fold+.68*carry,28,.87,dt);spring(j.hand,0,22,.8,dt)
 }
 if(t>.56&&!m.planted){
   m.planted=true;let [px,py,pz]=stepPoint(.255,m.plant,m.box.h);
   for(let k=0;k<5;k++)st.dust.push({x:px,y:py+.02,z:pz,u:sin(k*2)*.47,v:cos(k*2)*.47,t:.13})
 }
 if(t>=1){
   st.climb=null;st.ground=true;st.y=m.box.h;st.vy=0;st.landing=st.time;st.impact=8;puff(4);
   let carry=power*min(m.velocity*.73,4.25)*cl(1-abs(angle(dir-exit))/1.6);
   st.vx=sin(exit)*carry;st.vz=cos(exit)*carry
 }
}

export function stepLength(v){return .365+1.31*Math.pow(v,.78)}

export function recovery(u,start,end,sweep){
 let j=0;
 while(j<cycle.length-2&&cycle[j+1][0]<u)j++;
 let a=cycle[j],b=cycle[j+1],du=b[0]-a[0],f=cl((u-a[0])/du);
 function value(i,k){return k===1&&i===0?start:k===1&&i===cycle.length-1?end:cycle[i][k]}
 function derivative(i,k){
  if(i===0||i===cycle.length-1)return k===1?-sweep:0;
  let l=(value(i,k)-value(i-1,k))/(cycle[i][0]-cycle[i-1][0]);
  let r=(value(i+1,k)-value(i,k))/(cycle[i+1][0]-cycle[i][0]);
  return l*r<=0?0:2*l*r/(l+r)
 }
 function curve(k){
  return mix(value(j,k),value(j+1,k),f*f*(3-2*f))+du*f*(1-f)*((1-f)*derivative(j,k)-f*derivative(j+1,k))
 }
 return [curve(1),curve(2),curve(3)]
}

export function stridePose(i){
 const q=angle(st.phase+(i<0?pi:0)),r=smooth(.16,.92,st.pace),fast=smooth(.22,.83,st.pace);
 const half=mix(1.57,.705,r)-.172*fast,scale=stepLength(st.pace)/pi;
 let u=cl(((q<0?q+2*pi:q)-half)/(2*pi-2*half));
 const contact=abs(q)<=half;
 let z=scale*(contact?-q:-(half+(2*pi-2*half)*u)+2*pi*u*u*(3-2*u));
 let leg=contact?0:sin(pi*u),heel=leg*leg*(1+.44*cos(pi*u));
 let active=smooth(.004,.09,st.speed)*(1-readyPose());
 let h=heel*(.108+.306*r)+.032*leg,tilt=leg*(.14+.63*r)*(.43+.88*cos(pi*u));
 if(fast>0&&!contact){
  let [reach,lift,pitch]=recovery(u,-half*scale,half*scale,(2*pi-2*half)*scale);
  z=mix(z,reach,fast);h=mix(h,lift,fast);tilt=mix(tilt,pitch,fast)
 }
 return {contact,u,active,z:(z-.042*fast)*active,side:i*mix(.189,.138-.027*fast,active),height:h*active,angle:tilt*active}
}

export function contacts(dt,stop){
 for(let f of st.soles){
  let p=stridePose(f.i),px=st.x+p.side*cos(st.face)+p.z*sin(st.face),pz=st.z-p.side*sin(st.face)+p.z*cos(st.face);
  let support=st.ground&&!stop&&!st.climb&&p.contact&&st.speed>.05&&st.brace<.09&&st.air<.1&&abs(st.bank)<.57;
  if(support){
   if(!f.locked){
    f.x=px+f.dx;f.z=pz+f.dz;
    if(st.speed>.33)for(let k=0;k<3;k++)st.dust.push({x:f.x,y:st.y+.025,z:f.z,u:.5*Math.random()-.25-st.vx*.07,v:.5*Math.random()-.25-st.vz*.07,t:.07})
   }
   f.dx=f.x-px;f.dz=f.z-pz;
   let stretch=hyp(f.dx,f.dz);
   if(stretch>.145){f.dx*=.145/stretch;f.dz*=.145/stretch;f.x=px+f.dx;f.z=pz+f.dz}
  }else{
   let decay=Math.exp(-dt*(p.contact?19:12+26*sin(pi*p.u)));
   f.dx*=decay;f.dz*=decay
  }
  f.locked=support
 }
}

export function fireReaction(dt){
 if(!st.inFire){
  st.fireAge=0;
  const release=Math.exp(-dt*29);
  st.flinch*=release;st.rebound*=release;
  if(st.flinch+st.rebound<.001)st.flinch=st.rebound=0;
  return
 }
 const t=st.fireAge;
 st.flinch=smooth(0,.064,t)*(1-smooth(.072,.224,t));
 st.rebound=smooth(.102,.204,t)*(1-smooth(.211,.39,t));
 st.fireAge+=dt;
 if(st.fireAge>=1-1e-8)st.fireAge=max(0,st.fireAge-1)
}

export function campHeat(dt){
 st.inFire=st.ground&&!st.climb&&((st.y<.27&&hyp(st.x-hearth.x,st.z-hearth.z)<.385)||(st.y<.42&&hyp(st.x-stove.x,st.z-stove.z)<.391));
 fireReaction(dt);
 if(!st.inFire){st.heatTime=0;return}
 st.heatTime+=dt;
 if(st.heatTime<.5-1e-8)return;
 st.heatTime-=.5;
 stats.health=max(0,stats.health-1);
 if(!stats.health){
  cancelCombo();reset();st.inFire=false;st.heatTime=st.fireAge=st.flinch=st.rebound=0;stats.health=100;
  notifyItem('Back in the clearing')
 }
}

export function passiveHealing(dt){
 if(stats.health>=100||stats.health<=0){st.healingTime=0;return}
 st.healingTime+=dt;
 if(st.healingTime>=1-1e-8){
  stats.health=min(100,stats.health+1);
  st.healingTime=stats.health>=100?0:max(0,st.healingTime-1)
 }
}

export function tick(dt){
 passiveHealing(dt);
 if(st.climb)st.vaultStyle=0;
 advance(dt);houseStep(dt);campHeat(dt);sampleCut();flockStep(dt);hoofStep(dt);boarStep(dt)
}

export function advance(dt){
 if(st.climb)cancelCombo();
 if(st.ground&&st.speed>.79&&hyp(st.vx,st.vz)>4.9){
  stats.energy=max(0,stats.energy-6.5*dt);st.recoveredAt=st.time+.48
 }else if(st.time>st.recoveredAt&&st.ground)stats.energy=min(100,stats.energy+17*dt);

 while(st.sparks.length&&st.time-st.sparks[0].start>st.sparks[0].life)st.sparks.shift();
 st.time+=dt;st.manual-=dt;
 st.range=mix(st.range,mix(st.zoom,min(st.zoom,5.82),hut.inside),1-Math.exp(-14*dt));
 st.pitchCam=mix(st.pitchCam,mix(st.elevation,max(.48,st.elevation),hut.inside),1-Math.exp(-17*dt));advect(dt);
 let a=st.jx+key('D','Right')-key('A','Left'),b=st.jz+key('W','Up')-key('S','Down'),l=hyp(a,b),power=cl((l-.08)/.92),dir=st.yaw+Math.atan2(a,b);
 restMotion(dt,power>0||st.speed>.035||!st.ground||st.climb||st.windup>0||st.buffer>0||st.inFire||st.time-st.attackStart<moves[st.move].end);
 if(st.climb){stepUp(dt,dir,power);st.pace=st.speed;contacts(dt,true);follow(dt);return}
 let swing=strokePose();
 if(st.armed&&st.ground&&swing.stage&&!power){
  let push=swing.stage===3?2.4:1.15;
  st.vx=mix(st.vx,sin(st.face)*push,1-Math.exp(-16*dt));
  st.vz=mix(st.vz,cos(st.face)*push,1-Math.exp(-16*dt));
 }
 let beforeFace=st.face,oldVx=st.vx,oldVz=st.vz;let ease=k=>1-Math.exp(-k*dt),target=power*6.4,vel=hyp(st.vx,st.vz);
 let delta=power?angle(dir-st.face):0,change=power&&vel>.01?abs(angle(dir-Math.atan2(st.vx,st.vz))):0;
 // A sharp cut has three distinct stages: decelerate, transfer weight, push off.
 if(st.braking&&power&&change<.62)st.braking=false;
 if(st.ground&&!st.braking&&st.hold<=0&&vel>1.52&&change>1.87){
   st.braking=true;st.lead=sin(st.phase)>0?-1:1;
 }
 let stop=st.ground&&(st.braking||st.hold>0||!power);
 // Capture the leading boot once. Releasing at walking speed still stops promptly.
 if(stop&&vel>2.45&&!st.skid){st.skid=cl(vel/5.5);st.stopAge=0;st.brakeSpeed=vel;st.lead=sin(st.phase)>0?-1:1;st.skidClock=0}
 if(!stop||vel<.01)st.skid=0;
 if(stop){
   // Run_Stop: the front boot catches before the hips settle over it.
   if(st.skid)st.stopAge+=dt;
   let grip=st.skid?(st.braking?33:14+10*smooth(.025,.235,st.stopAge)):31;
   let next=max(0,vel-dt*grip),scale=vel?next/vel:0;
   st.vx*=scale;st.vz*=scale;
   if(!next&&st.braking){st.braking=false;st.hold=.068;puff(5)}
 }else{
   let dx=target*sin(dir)-st.vx,dz=target*cos(dir)-st.vz;
   // Steer through a corner without throwing away the whole stride.
   if(st.ground&&power&&vel>1&&change>.04){
    let heading=Math.atan2(st.vx,st.vz),limit=dt*min(8,28/vel),
        arc=cl(angle(dir-heading),-limit,limit);
    // Lose a little speed to the outside foot during a hard cut.
    vel*=Math.exp(-abs(arc)*.12*cl(change/1.4));
    st.vx=vel*sin(heading+arc);st.vz=vel*cos(heading+arc);
    dx=target*sin(dir)-st.vx;dz=target*cos(dir)-st.vz
   }
   let accel=st.ground?(target<vel-.08?25:20.5-8*vel/6.4):power?19+5*st.air:10.5;
   let step=min(1,dt*accel/max(.0001,hyp(dx,dz)));
   st.vx+=step*dx;st.vz+=step*dz
 }
 let pivot=st.hold>0;
 st.hold=max(0,st.hold-dt);
 let rotate=st.braking?.055:1,rate=pivot?21:st.ground?16:10;
 st.face+=cl(delta*ease(pivot?25:15),-rate*dt,rate*dt)*rotate;
 st.turn=mix(st.turn,cl(delta,-1,1)*st.speed*rotate,ease(8));
 spring(st.stopPose,st.skid?st.skid*(.84+.16*smooth(.03,.15,st.stopAge)):pivot?.68:0,st.skid?38:21,.84,dt);
 st.brace=cl(st.stopPose.x);
 
 if(power&&!stop&&abs(delta)<.32&&st.manual<=0&&st.drag===null)st.yaw+=cl(angle(st.face-st.yaw)*1.22,-1.45,1.45)*dt*st.speed*cl(1.05+b/max(l,.01));
 st.grace=st.ground?.125:st.grace-dt;
 if(st.buffer>0&&st.grace>0&&st.windup<=0){st.chain=cl(1-(st.time-st.landing)/.155);
   // Carry the advancing knee through takeoff, with the opposite arm leading.
   st.jumpSide=st.speed<.22?1:sin(st.phase+.31)>0?-1:1;
   st.vaultStyle=st.ground?(1-.48*smooth(.18,.85,st.speed))*(1-.74*st.chain):0;
   st.vaultStart=st.time;st.vaultEnd=-10;
   st.prep=st.windup=st.ground?mix(.049+.135*(1-smooth(.08,.5,st.speed)),.024,st.chain):dt;st.buffer=0}
 st.buffer-=dt;
 st.launch*=Math.exp(-dt*10);
 if(st.windup>0){
   st.windup-=dt;st.loadJump=sin(cl(1-st.windup/st.prep)*pi*.65);
   if(st.windup<=0){
     stats.energy=max(0,stats.energy-10);st.recoveredAt=st.time+.8;st.canGrab=st.y<tower.h-.1;st.flight=st.time;st.shortHop=false;st.vy=10.84+.36*st.chain;st.ground=st.braking=false;st.grace=st.hold=st.windup=0;st.launch=1;st.impact=st.land=0;puff(6);burst(6,.68)
   }
 }else st.loadJump*=Math.exp(-dt*36);
 // A tap still clears the block. Holding adds lift and time at the crest.
 if(st.vy>0&&!st.shortHop&&st.time-st.flight>.09&&st.touchJump===null&&!pressed.has('Space')){
   st.shortHop=true;st.vy*=.81
 }
 let old=st.y,gravity=st.vy>0?25.6:31.5;
 st.vy-=gravity*dt*(1-(st.shortHop?.27:.48)*Math.exp(-st.vy*st.vy/7.5));st.y+=st.vy*dt;
 let ox=st.x,oz=st.z;
 // Start the catch one short stride before impact. Never pull in a passing runner.
 if(st.ground&&old<.01&&power>.14&&!st.windup&&!st.braking){
  for(let box of [stepBox,bench])for(let [nx,nz] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const {x:bx,z:bz}=box,B=nx?(box.depth||box.b):box.b,extent=nx?box.b:(box.depth||box.b);
   let gap=(bx-st.x)*nx+(bz-st.z)*nz-extent,approach=st.vx*nx+st.vz*nz;
   if(gap<.01||approach<.025||gap>max(radius+.06,.32+.058*approach))continue;
   let side=(st.x-bx)*nz-(st.z-bz)*nx;
   if(abs(side)>B+.025||abs(side+(st.vx*nz-st.vz*nx)*gap/approach)>B+.03)continue;
   if(mount(nx,nz,st.x,st.z,dir,power,box)){follow(dt);return}
  }
 }
 st.x+=st.vx*dt;st.z+=st.vz*dt;
 for(let [treeX,treeZ,,size] of grove){let rx=st.x-treeX,rz=st.z-treeZ,rd=hyp(rx,rz),clearance=size<.2?.36:.52+3.10*size;
 if(rd<clearance){
  let nx=rd?rx/rd:1,nz=rd?rz/rd:0,v=min(0,nx*st.vx+nz*st.vz);
  st.x=treeX+nx*clearance;st.z=treeZ+nz*clearance;st.vx-=nx*v;st.vz-=nz*v
 }
 }for(let o of boxes)collide(o,old);collide(bench,old);penCollide(old);brambleCollide(old);
 if(catchRim(dir,power)){follow(dt);return}
 const hill=hillHeight(st.x,st.z);
 let floor=max(hill,abs(st.x-bench.x)<=bench.b&&abs(st.z-bench.z)<=bench.depth&&old>=bench.h-.00001?bench.h:0);
 floor=max(floor,cottageFloor(old));
 for(const o of rocks)if(!o.walkable&&startRock(o,dir,power)){follow(dt);return}
 const ledge=rockContact(old);
 if(ledge>0){
  floor=max(floor,ledge);
  if(st.ground&&abs(old-ledge)<.11)st.y=ledge
 }
 const campDist=hyp(st.x-hearth.x,st.z-hearth.z);
 if(campDist<.67){
  floor=max(floor,fireFooting(st.x,st.z));
  if(st.ground&&old<.24)st.y=floor
 }
 let tree=nearby(st.x,st.z);
 if(tree===pond&&!floor){
  floor=max(poolFloor(st.x,st.z),rootFloor(pond,st.x,st.z));
  if(st.ground&&abs(old-floor)<.68){
   floor=max(poolFloor(st.x,st.z)-.045,mix(old,floor,1-Math.exp(-dt*33)));
   st.y=floor
  }
 }else if(tree&&floor<=hill){
  let surface=rootFloor(tree,st.x,st.z);
  if(tree.log){
   let center=wood(tree,st.x,st.z);
   if(st.ground){
    // Ease the hips up before reaching bark. Keep the boots on the true surface.
    let approach=0;
    for(let i=0;i<12;i++){
     let a=i*pi/6;
     approach=max(approach,wood(tree,st.x+.43*sin(a),st.z+.43*cos(a)))
    }
    let dx=st.x-tree.x,dz=st.z-tree.z,along=dx*tree.c+dz*tree.s,across=dz*tree.c-dx*tree.s;
    let edge=abs(along)-tree.l;
    let lip=tree.point(cl(along,-tree.l+.04,tree.l-.04),0,across);
    surface=max(center,.85*surface,.30*approach,wood(tree,lip[0],lip[2])*(1-smooth(-.04,.59,edge)))
   }else surface=max(center,.77*surface)
  }
  if(tree.walkable&&st.ground&&old<.51){
   floor=max(wood(tree,st.x,st.z),surface*.88);
   st.y=floor
  }else if(st.ground&&old<hill+T-.001&&(surface>hill||old>hill)){
   // Maintain support over a crest without repeatedly firing a landing.
   floor=max(hill,mix(old,surface,1-Math.exp(-dt*(tree.log?34:28))));
   if(tree.log)floor=max(floor,wood(tree,st.x,st.z)-.12);
   if(floor<.001)floor=0;
   st.y=floor
  }else floor=max(floor,surface)
 }
 if(st.ground&&!st.windup&&hill>0&&old>floor&&old-floor<.16)st.y=floor;
 if(st.y<=floor&&st.vy<=0){st.canGrab=false;st.y=floor;if(!st.ground){if(st.flight>=st.vaultStart&&st.vaultStyle)st.vaultEnd=st.time;st.landing=st.time;st.impact=cl(-st.vy/10)*(32-7*st.speed);puff(9);burst(12,1)}st.ground=true;st.vy=0}else st.ground=false;
 st.impact+=(-501*st.land-16.7*st.impact)*dt;st.land+=st.impact*dt;st.air=mix(st.air,st.ground?0:st.vy<0?cl((st.y-floor)/1.06):1,ease(st.ground?32:st.vy<0?26:12));
 let actual=cl(hyp(st.x-ox,st.z-oz)/(dt*6.4));
 st.speed=mix(st.speed,actual,ease(stop?24:17));st.lean=mix(st.lean,st.speed,ease(8));
 // Bring the nearest foot into its contact pose before touchdown.
 if(!st.ground&&st.vy<0&&st.y-floor<1.25&&st.speed>.15){
   let contact=Math.round(st.phase/pi)*pi;
   st.phase+=(contact-st.phase)*ease(19)*cl(1-(st.y-floor)/1.25)
 }
 let distance=hyp(st.x-ox,st.z-oz);
 st.pace=mix(st.pace,actual,ease(17));
 if(st.ground&&!stop)st.phase+=pi*distance/stepLength(st.pace);
 st.armPhase+=angle(st.phase-st.armPhase)*ease(28);
 st.armWeight=mix(st.armWeight,st.speed*(1-st.air)*(1-.84*st.brace),ease(22));
 const gap=gapTo(tower,st.x,st.z),toward=(tower.x-st.x)*sin(st.face)+(tower.z-st.z)*cos(st.face);
 const seek=st.canGrab&&!st.ground&&toward>0?(1-smooth(.89,2.85,gap))*smooth(.39,1.42,st.y):0;
 st.rimReach=mix(st.rimReach,seek,ease(27));
 // Separate the quick change in velocity from the slower torso response.
 // Longitudinal acceleration is independent of how quickly the model turns to face input.
 let prior=hyp(oldVx,oldVz),moving=hyp(st.vx,st.vz),forward=(moving-prior)/dt;
 st.thrust=mix(st.thrust,cl(forward/20,-1,1),ease(19));
 spring(st.pitchSpring,st.ground&&!stop?cl(forward/20,-.18,1):0,31,.86,dt);
 st.drive=cl(st.pitchSpring.x);
 // Signed change of travel direction, weighted by speed. The head follows with a delay.
 let omega=Math.atan2(oldVz*st.vx-oldVx*st.vz,oldVx*st.vx+oldVz*st.vz)/dt;
 let load=cl(omega*min(prior,moving)/26,-1,1)*(st.ground?1:.32);
 spring(st.rollSpring,load,22,.81,dt);
 st.bank=st.rollSpring.x;
 spring(st.headRoll,st.bank,16,.83,dt);
 let heading=hyp(st.vx,st.vz)>.85?Math.atan2(st.vx,st.vz):st.face;
 st.clothYaw+=angle(heading-st.clothYaw)*ease(10);
 st.tuck=mix(st.tuck,st.air*Math.exp(-st.vy*st.vy/29),ease(21));
 spring(st.nod,.13*st.loadJump-.14*st.launch+.16*st.land-.10*st.tuck+.018*st.speed*cos(st.phase*2)*(1-st.air),23,.6,dt);
 for(let j of st.arms){
  const i=j.i,side=i*st.jumpSide,outside=max(0,-st.bank*i);
  const effort=cl(st.armWeight+.51*st.drive*(1-st.air))*(1-.65*st.brace);
  const swing=i*sin(st.phase+.429),beat=effort*swing;
  const rise=cl(st.vy/8),fall=cl(-st.vy/8);
  // Swing about the world vertical. cancel torso pitch in the final pose.
  const sprint=.15+.36*effort-.81*beat;
  const jumpPitch=.06+side*(.67+.29*rise-.22*fall)-.18*rise;
  const airborne=mix(jumpPitch,-2.675,st.rimReach);
  spring(j.pitch,mix(sprint,airborne,st.air)+.12*i*st.bank+.18*st.loadJump-.26*st.launch+
   (.16+.39*i*st.lead)*st.brace+.11*st.land,43,.88,dt);
  spring(j.spread,mix(.209+.025*effort+.24*outside,.27+.24*fall+.087*side,st.air*(1-st.rimReach))+.28*st.brace,34,.9,dt);
  const elbow=mix(.39+effort*1.056+.092*beat,mix(1.02-.32*side-.31*fall,.39,st.rimReach),st.air);
  spring(j.curl,elbow+.16*st.brace+.17*st.loadJump+.09*st.land,41,.88,dt);
  spring(j.hand,cl(j.pitch.v*.009,-.11,.11)+.052*st.launch-.047*st.land,25,.89,dt)
 }
 contacts(dt,stop);
 st.flow=mix(st.flow,cl(st.speed*.99+st.air*.28-st.vy*.03),ease(stop?3.6:5));
 if(st.ground&&st.skid&&actual>.08){
  st.skidClock-=dt;
  if(st.skidClock<=0){
   st.skidClock=.027;
   for(let i of [-1,1]){
    let f=i*st.lead*.32+.14,u=i*.15,px=st.x+cos(st.face)*u+sin(st.face)*f,pz=st.z-sin(st.face)*u+cos(st.face)*f;
    st.dust.push({x:px,y:st.y+.04,z:pz,u:-st.vx*.12+Math.random()-.5,v:-st.vz*.12+Math.random()-.5,t:.08*Math.random()})
   }
  }
 }
 follow(dt)
}

export function clothStep(dt){
 const rotation=strokePose().twist;
 const flick=cl((rotation-st.lastCombatTwist)/(dt*15),-1,1);
 st.lastCombatTwist=rotation;
 let lift=st.climb?0:st.vy,impulse=cl(lift-st.priorLift,-12,12);
 st.priorLift=lift;
 let runAir=st.climb?st.flow:cl(hyp(st.vx,st.vz)/6.4);
 let drag=cl(lift*Math.abs(lift)/90,-1,1);
 // Sense backward left/right elbow swing & velocity so the cloak physically billows when elbows hit it.
 const active=1-readyPose(),climbMute=st.climb?.25:1;
 const armBack=idx=>{
  const a=st.arms[idx];
  const back=smooth(.14,1.12,a.pitch.x)*active*climbMute;
  const kick=cl(a.pitch.v*.055,0,.55)*smooth(.04,.82,a.pitch.x)*active*climbMute;
  return cl(back+.38*kick)
 };
 const hitL=armBack(0),hitR=armBack(1);
 const prevL=st.fabric.map(f=>f.left.x),prevR=st.fabric.map(f=>f.right.x);
 for(let i=24;i>=0;i--){
  let u=i/24,j=st.fabric[i],back=st.fabric[max(0,i-1)].x,front=st.fabric[min(24,i+1)].x;
  // Coupled damped wave propagating left & right elbow strikes smoothly from shoulder to hem.
  for(const [wJoint,hit,arr] of [[j.left,hitL,prevL],[j.right,hitR,prevR]]){
   const direct=hit*Math.exp(-(((u-.17)/.21)**2));
   const above=i?arr[i-1]:hit*.55,below=i<24?arr[i+1]:arr[24];
   const wTarget=max(direct,.92*above)*(1-.18*u);
   const wf=19-6.5*u;
   wJoint.v+=dt*((wTarget-wJoint.x)*wf*wf+300*(above+below-2*arr[i])-1.58*wf*wJoint.v);
   wJoint.x=cl(wJoint.x+dt*wJoint.v,0,1.35)
  }
  const armEnergy=.5*(j.left.x+j.right.x),armAsym=j.right.x-j.left.x;
  let rest=.105+1.06*runAir+(.045-.155*runAir)*u+.24*st.drive*(1-runAir)+.14*armEnergy*(1-.35*u);
  let ripple=(.038+.162*runAir+.115*st.air)*sin(8.1*st.time-8.8*u)+.042*sin(4.8*st.time-5.5*u+.64);
  let target=rest+st.air*(.26+.13*u)-drag*(.46+.37*u)+ripple*(.26+.92*u);
  // Transfer pressure down the cape with a small delay. Keep the collar pinned.
  let a=st.trail[i],m=hyp(wind.x,wind.z);
  let lateral=(wind.x*cos(a)-wind.z*sin(a))/m,head=-(wind.x*sin(a)+wind.z*cos(a))/m;
  j.pressure+=dt*78*((i?st.fabric[i-1].pressure:wind.force)-j.pressure);
  let load=j.pressure*(.12+.88*u)*(st.climb?.52:1),billow=sin(9*st.time-8*u);
  target+=load*((.78*head+.47*abs(lateral))*(1-.62*runAir)+.18*billow+.18);
  // Shoulder rotation & alternating arm strikes send a fluid sway down to the hem.
  j.wake=mix(j.wake||0,i?(st.fabric[i-1].wake||0):flick,1-Math.exp(-195*dt));
  target+=abs(j.wake)*(.39+.27*u);
  spring(j.side,j.wake*(.36+.59*u)+.16*armAsym*(.35+.65*u)+load*lateral*(1.44-.58*runAir+.18*billow),21-9*u,.74,dt);
  let f=25-13*u;
  j.v-=impulse*(.32+.65*u);
  j.v+=dt*((cl(target,.11,1.83)-j.x)*f*f+590*(back+front-2*j.x)-1.18*f*j.v);
  j.x=cl(j.x+dt*j.v,.08,1.88);
  if(j.x===.08||j.x===1.88)j.v*=.25
 }
}

export function clothVector(i,a,pitch){
 let side=st.fabric[i].side.x,k=1/Math.sqrt(1+side*side);
 return [(cos(a)*side-sin(a)*sin(pitch))*k,-cos(pitch)*k,(-sin(a)*side-cos(a)*sin(pitch))*k]
}

export function follow(dt){
 // Settle after the last contact. Do not carry a frozen stride into the idle pose.
 let settling=st.ground&&!st.climb&&st.speed<.043&&st.brace<.28&&st.windup<=0&&st.drive<.15;
 st.poise=cl(st.poise+dt*(settling?3.85:-10.8));
 clothStep(dt);
 let ease=k=>1-Math.exp(-k*dt);
 st.trail[0]=st.face;for(let i=1;i<st.trail.length;i++)st.trail[i]+=angle(st.trail[i-1]-st.trail[i])*ease(68);
 st.cx=mix(st.cx,st.x,ease(10));st.cz=mix(st.cz,st.z,ease(10));st.cy=mix(st.cy,st.y-.23*min(st.y,T)+(st.ground?0:cl(st.vy*.025,-.105,.13)),ease(st.y<st.cy?13:8.6));
 for(let p of st.dust){p.t+=dt;p.x+=p.u*dt;p.z+=p.v*dt;p.y+=dt*.53}while(st.dust.length&&st.dust[0].t>.48)st.dust.shift()
}

export function hero(){
 const swingPose=strokePose();
 let f=st.face+(st.climb?.lookAcross||0)+st.gaze.x+st.chestLook.x-st.yaw,front=-cos(f),side=sin(f),run=st.speed*(1-st.air),breath=st.idle.breath*(.012+.009*readyPose()),hip=(st.climb?st.climb.height-st.y:.92+.126*readyPose())-.16*st.loadJump-.15*st.brace+.082*run*cos(st.phase*2)-st.land*.29-.085*st.tuck-.1*st.air-.062*st.flinch-.133*st.rebound,high=hip+.55+breath-.08*st.lean,reach=-.21*st.flinch+.075*st.rebound-.012*readyPose()+.22*(st.climb?.fold||0)+.1*(st.climb?.catchLoad||0)+(.31*st.lean+.43*st.drive*(1-.65*st.lean))*(1-st.brace)-.19*st.brace+.07*st.air,ink='#15182c';
 function A(u,h,v){return P(st.x+u*cos(st.face)+v*sin(st.face)+st.bank*(h-.85)*.51*cos(st.face),st.y+h,st.z-u*sin(st.face)+v*cos(st.face)-st.bank*(h-.85)*.51*sin(st.face))}
 if(swingPose.extend){
  hip-=swingPose.drop;high=hip+.55+breath;
  reach+=swingPose.drive+.5*swingPose.lean
 }
 let foot=P(st.x,abs(st.x-bench.x)<=bench.b&&abs(st.z-bench.z)<=bench.depth&&st.y>=bench.h-.01?bench.h:onTop(tower,st.x,st.z)&&st.y>=tower.h-.01?tower.h:onTop(stepBox,st.x,st.z)&&st.y>=T-.01?T:0,st.z),k=A(0,1,0)[2];
 oval(foot,k*.48,k*.115,'#45261523');oval(foot,k*.31,k*.075,'#29182c35');
 function leg(i){
 let t=st.phase+(i<0?pi:0),s=sin(t),b=cos(t),h=.07+run*.43*Math.pow(max(0,-b),1.6)+st.air*(i>0?.37:.24)+.2*st.tuck,
 v=run*(.59*s-.13*max(0,-b))+st.air*(i>0?.33:-.54)+i*.076,
 liftStep=st.climb?sin(st.climb.t*pi)*(i===st.climb.first?.46:.26):0;
 let gait=stridePose(i);
 v=mix(gait.z+.048*i*(1-gait.active),v,cl(st.air+st.brace));
 h=mix(.07+gait.height,h,cl(st.air+st.brace));
 if(swingPose.extend){
  v+=(i>0?swingPose.stride:-.08)*swingPose.plant*(1-run);
  h+=(i>0?swingPose.toe:swingPose.lift)*(1-run)
 }
 if(st.climb){let p=bootPath(i);h=mix(h,p[1]-st.y,st.climb.weight);v=mix(v,(p[0]-st.x)*sin(st.face)+(p[2]-st.z)*cos(st.face),st.climb.weight)}
 if(!st.climb&&st.ground&&st.y<T){
  let px=st.x+i*.18*cos(st.face)+v*sin(st.face),pz=st.z-i*.18*sin(st.face)+v*cos(st.face),t=nearby(px,pz);
  if(t)h+=footing(t,px,pz,st.face).h-st.y+.018
 }
 let dh=hip-h,d=max(.01,hyp(dh,v)),bend=Math.sqrt(max(.001,.492**2-d*d*.25)),p=A(i*.106,hip,0),q=A(i*(.14+.024*readyPose()),hip-dh*.5+v*bend/d,v*.5+dh*bend/d),r=A(i*(.165+.066*readyPose()),h,v);
 line([p,q],ink,k*.148);line([q,r],ink,k*.125);line([r,A(i*(.165+.094*readyPose()),h-.012,v+.126)],ink,k*.148);
 line([r,[mix(r[0],q[0],.27),mix(r[1],q[1],.27)]],'#26263a',k*.114)
 }
 function arm(i){
 let j=st.arms[i>0?1:0],u=.66*st.flinch+mix(j.spread.x,.291,readyPose()),a=mix(j.pitch.x+.47*st.lean,.166,readyPose()),b=a-.58*st.flinch-mix(j.curl.x,.39,readyPose());
 let hit=strokePose();
 if(i>0){a=mix(a,-1.4,hit.weight);b=mix(b,-1.55,hit.weight);u+=hit.weight*hit.side*.78}
 let sh=high+shoulderLift(i),forward=reach-i*.21*st.chestLook.x;
 let p=A(i*.211,sh,forward),h=sh-.365*cos(a)*cos(u),v=forward-.365*sin(a)*cos(u),
 q=A(i*(.211+.365*sin(u)),h,v),r=A(i*(.211+.365*sin(u)+.31*sin(u-.159*readyPose())),h-.344*cos(b)*cos(u),v-.344*sin(b)*cos(u));
 if(st.climb){
 let g=P(...grip(i)),w=strength(i);g[1]-=4*w*(1-w)*k*.26;
 for(let k=0;k<2;k++){r[k]=mix(r[k],g[k],w);q[k]=mix(q[k],(p[k]+g[k])*.5+(k===0?i*12:9),w)}
 }
 if(i>0&&st.armed&&!st.climb){
  let origin=[st.x+st.bank*(h-.344*cos(b)*cos(u)-.85)*.51*cos(st.face)+(.211+.675*sin(u))*cos(st.face)+(v-.344*sin(b)*cos(u))*sin(st.face),st.y+h-.344*cos(b)*cos(u),st.z-st.bank*(h-.344*cos(b)*cos(u)-.85)*.51*sin(st.face)-(.211+.675*sin(u))*sin(st.face)+(v-.344*sin(b)*cos(u))*cos(st.face)];
  let hand=bone(identity,...origin,b,st.face+.25,u);
  let grip=bone(hand,0,-.077,.009,pi/2);
  let swordPose=blendJoint(bone(grip,0,0,0,0,.96),hit.weight?strikeGrip(hit):grip,hit.weight);canvasSword(swordPose);r=P(...swordPose());
 }
 line([p,q,r],ink,k*.119);line([r,[r[0]+(r[0]-q[0])*.26,r[1]+(r[1]-q[1])*.26]],ink,k*.114)
 }
 function cape(){
 let X=st.x+(reach-.11)*sin(st.face)+st.turn*.14*cos(st.face),Z=st.z+(reach-.11)*cos(st.face)-st.turn*.14*sin(st.face),Y=st.y+high+.03,prev;
 for(let i=0;i<=24;i++){
 let t=i/24,a=st.trail[i],w=.248+t*.36+sin(t*4)*.043,sw=sin(st.time*4.7-t*6)*.1*t+(.23*(1-readyPose())+.065*sin(st.time*2))*t*(1-st.flow)-.43*t*t*st.flow,pitch=st.fabric[i].x;
 if(i){let v=clothVector(i,a,pitch),len=.058+.005*st.flow;X+=v[0]*len;Y+=v[1]*len;Z+=v[2]*len}
 let row=[];
 for(let j=0;j<=12;j++){
 let u=j/6-1,off=u*w+sw,fold=.054*sin(u*7+t*3-st.time*3)*(.2+t)+.035*u*u,flutter=t*t*(.09*sin(st.time*7-6*t+3*u)+.09*u*u+.045*cos(u*9)+.12*u*st.turn);
 row.push(P(X+off*cos(a)-fold*sin(a),max(.056,Y+flutter),Z-off*sin(a)-fold*cos(a)))}
 if(i)for(let j=0;j<12;j++)poly([prev[j],prev[j+1],row[j+1],row[j]],'#6ea3de',.85);
 prev=row
 }}
 let far=side>0?-1:1;
 if(st.headwear===HOOD&&front>0)cape();
 leg(far);leg(-far);arm(far);
 line([A(0,hip,0),A(0,high,reach)],ink,k*.29);
 poly([A(-.22,high,reach),A(.22,high,reach),A(.14,hip,0),A(-.14,hip,0)],ink);
 if(front<-.35)arm(-far);
 if(st.headwear===HOOD&&front<=0)cape();
 if(front>=-.35)arm(-far);
 let p=A(0,high,reach);
 st.c.save();st.c.translate(p[0],p[1]);st.c.scale(k,k);st.c.rotate(((.18*st.lean+.21*st.drive+.63*(st.climb?.lookDown||0))-.32*st.brace)*side+.11*st.turn*cos(f)+.025*sin(st.time*2));
 if(st.headwear!==HOOD){
  st.c.restore();
  canvasSword(poseBones(strokePose()).neck,false,j=>{
   loft((x,h,z)=>j(x*.975,.073+(h-.064)*.958,z*.983),[[.064,0,0,0,.09],[.091,.07,.092,0,.066],[.174,.122,.155,0,.018],[.26,.148,.171],[.335,.148,.163],[.402,.12,.131],[.445,.067,.072],[.46,0,0]],0x13172a,20);
   for(let i of [-1,1])orb(bone(j,i*.065,.226,.153,0,0,-i*.265),.0235,.032,.01,0xfffdf0,10);
   if(st.headwear===IRON)ironHelm((x=0,h=0,z=0)=>j(x*.667,.249+(h-.234)*.754,z*.705+.006))
  });return
 }
 poly([[0,-.60],[-side*.32,-.68],[-side*.48,-.64],[-side*.58,-.54],[-side*.64,-.40],[-side*.49,-.45],[-side*.33,-.36],[0,-.23]],'#6ea3de');
 oval([0,-.24],.34,.356,'#6ea3de');st.c.save();
 if(front>-.18){
 st.c.translate(side*.193,0);st.c.scale(.47+.53*front,1);
 poly([[-.265,-.137],[-.197,-.38],[-.04,-.513],[.148,-.442],[.255,-.215],[.176,-.06],[-.12,-.037]],'#51769e');
 oval([0,-.232],.218,.194,'#101124');
 for(let i of [-1,1])if(front>.35||i*side>0){st.c.shadowBlur=4;st.c.shadowColor='#fff4cd';oval([i*.079+side*.045,-.231],.025,.035,'#fffdf0',i*.265)}
 }
 st.c.restore();
 st.c.restore()
}

export function skin(j,profile,n=14,tag=-4,blend=null){
 if(!radialSamples.has(n))radialSamples.set(n,Array.from({length:n},(_,k)=>[sin(k*2*pi/n),cos(k*2*pi/n)]));
 let angles=radialSamples.get(n);
 let rows=profile.map(([h,w,d,z=0,x=0])=>{
  let row=[];
  for(let k=0;k<n;k++){
   let uv=angles[k];row.push(j(x+w*uv[0],h,z+d*uv[1]))
  }
  return row
 });
 shadeRings(rows,profile,n,tag,blend)
}

export function shadeRings(rows,profile,n,tag,blend){
 function put(p){
  mesh[st.cursor++]=p[0];mesh[st.cursor++]=p[1];mesh[st.cursor++]=p[2];
  mesh[st.cursor++]=p[3];mesh[st.cursor++]=p[4];mesh[st.cursor++]=p[5]
 }
 for(let t=0;t<rows.length;t++){
  let R=rows[t],L=rows[max(t-1,0)],H=rows[min(t+1,rows.length-1)];
  for(let k=0;k<n;k++){
   let A=R[(k+n-1)%n],B=R[(k+1)%n],C=L[k],D=H[k];
   let a=B[0]-A[0],b=B[1]-A[1],c=B[2]-A[2],d=D[0]-C[0],e=D[1]-C[1],f=D[2]-C[2];
   let X=b*f-c*e,Y=c*d-a*f,Z=a*e-b*d,l=hyp(X,Y,Z)||1;
   let nx=X/l,ny=Y/l,nz=Z/l;
   if(blend){
    const h=profile[t][0],region=blend.trunk?(h>.28?blend.shoulders:blend.hips):blend;
    const side=blend.trunk?+(k<n/2):0,origin=blend.trunk?region[side]:region[0];
    const w=blend.trunk?region[2]*smooth(region[3],region[4],abs(sin(k*2*pi/n))*profile[t][1])
      *smooth(region[5],region[6],h)*(1-smooth(region[7],region[8],h)):blend[1]*smooth(blend[2],blend[3],h);
    if(w>0){
     const P=R[k],o=origin,a=P[0]-o[0],b=(P[1]-o[1])*(blend.trunk?region[9]:blend[4]),c=P[2]-o[2],inv=1/(hyp(a,b,c)||1);
     nx=mix(nx,a*inv,w);ny=mix(ny,b*inv,w);nz=mix(nz,c*inv,w)
    }
   }
   R[k].push(tag+nx,ny,nz)
  }
  if(t)for(let k=0;k<n;k++){
   let q=(k+1)%n;
   put(L[k]);put(L[q]);put(R[q]);put(L[k]);put(R[q]);put(R[k])
  }
 }
}

export function flexSkin(top,joint,end,form,blend){
 const [distal,proximal,L1,L2,r]=form;
 const A=top(),B=joint(),C=end();
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{let d=hyp(...a)||1;return a.map(x=>x/d)};
 const high=sub(A,B),low=sub(B,C),l1=hyp(...high),l2=hyp(...low);
 const u=unit(high),v=unit(low),normal=cross(v,u),s=hyp(...normal),c=cl(dot(u,v),-1,1);
 const X=unit(s>.00001?normal:cross(v,abs(v[2])<.8?[0,0,1]:[1,0,0]));
 const Z=cross(X,v),Z2=cross(X,u);
 const bend=Math.atan2(s,c),tanHalf=Math.tan(bend*.5);
 const n=16,rows=[],profile=[];
 if(!radialSamples.has(n))radialSamples.set(n,Array.from({length:n},(_,k)=>[sin(k*2*pi/n),cos(k*2*pi/n)]));
 const circle=radialSamples.get(n),slope=min(tanHalf,4.8);
 // Each longitudinal strip has its own offset. On the outside of
 // the joint this is zero, so the silhouette rolls around B itself.
 const offset=circle.map(pair=>r*max(0,pair[1]+.16));
 function section(h,w,upper){
  const row=[],axis=upper?u:v,radial=upper?Z2:Z;
  const l=upper?l1:l2,L=upper?L1:L2,rest=h*l/L;
  for(let k=0;k<n;k++){
   const x=circle[k][0]*w,z=circle[k][1]*w;
   const crease=max(offset[k],z+.16*r)*slope;
   // Keep the entire back of the shin and thigh on the original
   // bone. Ease only the material that would cross the inner crease.
   const d=(upper?1:-1)*max(rest,crease+.22*rest);
   row.push([B[0]+axis[0]*d+X[0]*x+radial[0]*z,
             B[1]+axis[1]*d+X[1]*x+radial[1]*z,
             B[2]+axis[2]*d+X[2]*x+radial[2]*z])
  }
  rows.push(row);profile.push([upper?rest-l1:-l1-rest])
 }
 for(const [h,w] of distal)section(h,w,false);
 const steps=max(1,Math.ceil(bend/.30));
 for(let a=0;a<=steps;a++){
  const q=bend*a/steps,f=sin(q),g=cos(q),row=[];
  for(let k=0;k<n;k++){
   const x=circle[k][0]*r,z=circle[k][1]*r,R=offset[k];
   const axial=(R-z)*f-R*slope,depth=R+(z-R)*g;
   row.push([B[0]+x*X[0]+axial*v[0]+depth*Z[0],
             B[1]+x*X[1]+axial*v[1]+depth*Z[1],
             B[2]+x*X[2]+axial*v[2]+depth*Z[2]])
  }
  rows.push(row);profile.push([-l1])
 }
 for(const [h,w] of proximal)section(h,w,true);
 if(form===trouserForm||form===ironLegForm){
  const isIron=form===ironLegForm;
  for(let j=1;j<rows.length;j++)for(let k=0;k<n;k++){
   const m=(k+1)%n,a=rows[j-1],b=rows[j];
   const tint=isIron?(j<=2?0x2d2724:j<=4?0x3c3530:0x4b433c):(j===1?0x273a50:j===2?slateDark:j===3?0xdcc08f:j===4?0x354f6b:j===5?0x466583:slatePant);
   const gather=j<=7?1-j/10:0;
   const l=.95+.078*cos(k*pi/8)+(.028+.05*gather)*cos(k*3*pi/8+j*.18)+.025*sin(j*.7);
   quad(a[k],a[m],b[m],b[k],tint,l)
  }
 }else shadeRings(rows,profile,n,-4,blend)
}

export function pushCap(p,A,B,rA,rB,bx=0,by=0,bz=0,m=.045){
 const ax=B[0]-A[0],ay=B[1]-A[1],az=B[2]-A[2],ab2=ax*ax+ay*ay+az*az||1e-6;
 const t=cl(((p[0]-A[0])*ax+(p[1]-A[1])*ay+(p[2]-A[2])*az)/ab2);
 const cx=A[0]+t*ax,cy=A[1]+t*ay,cz=A[2]+t*az,R=mix(rA,rB,t),Rm=R+m;
 const dx=p[0]-cx,dy=p[1]-cy,dz=p[2]-cz,d=hyp(dx,dy,dz);
 if(d>=Rm)return p;
 const bl=hyp(bx,by,bz);
 let nx=d>1e-5?dx/d:bl>1e-5?bx/bl:0,ny=d>1e-5?dy/d:bl>1e-5?by/bl:1,nz=d>1e-5?dz/d:bl>1e-5?bz/bl:0;
 if(bl>1e-5){
  const bux=bx/bl,buy=by/bl,buz=bz/bl,dotb=nx*bux+ny*buy+nz*buz;
  const w=smooth(.85,-.35,dotb)*min(1,bl);
  nx=mix(nx,bux,w);ny=mix(ny,buy,w);nz=mix(nz,buz,w);
  const nl=hyp(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl
 }
 const dn=dx*nx+dy*ny+dz*nz,sOut=-dn+Math.sqrt(max(0,dn*dn-(d*d-Rm*Rm)));
 const s=sOut<2*m?sOut*sOut/(4*m):sOut-m;
 return [p[0]+nx*s,p[1]+ny*s,p[2]+nz*s]
}

export function linenHood(neck,spine,armsAt,elbowsAt,wristsAt,pelvis,thighs){
 // ONE single continuous piece of sky-blue linen from hood crown & rear peak, flowing
 // organically down the neck & collar folds over the shoulders and straight into the cape.
 const cloth=0x679dd9;
 let prev;
 const rings=[
 [-.236,.001,.001,.288,0,0x6196d3],[-.228,.078,.102,.280,0,0x6398d5],
 [-.202,.146,.182,.266,0,0x669bd8],[-.152,.182,.224,.250,0,0x679dd9],
 [-.078,.196,.240,.240,.010,cloth],[.018,.198,.240,.236,.022,0x6aa0dc],
 [.092,.194,.232,.233,.038,0x6ca2de],[.148,.188,.220,.229,.044,0x6ea4e0],
 [.178,.182,.210,.226,.046,0x699fd9],[.186,.176,.204,.224,.046,0x7ab0e4],
 [.184,.164,.194,.224,.044,0x5a89c2],[.174,.160,.192,.228,.040,0x375b8a],
 [.112,.164,.198,.236,.024,0x2a476f],[.016,.172,.208,.250,0,0x203759],
 [-.128,.168,.200,.258,0,0x1c304f],[-.192,0,0,.260,0,0x192b47]];
 function hoodPoint(rf,a,d=0,side=1){
  const r0=Math.floor(cl(rf,0,rings.length-2)),f=cl(rf-r0);
  const A=rings[r0],B=rings[r0+1];
  const z=mix(A[0],B[0],f),w=mix(A[1],B[1],f),h=mix(A[2],B[2],f),m=mix(A[3],B[3],f),s=mix(A[4],B[4],f);
  const u=side*sin(a),v=cos(a),low=max(0,-v),top=max(0,v);
  // Watertight poles + slender arched crown + neat pointed rear tail.
  // Outer hood opens naturally down toward the throat clasp instead of pinching like a helmet.
  const cap=smooth(0,1,rf)*smooth(15,14,rf);
  const peak=rf<=9.05?cap*smooth(-.03,-.225,z)*Math.pow(max(0,v-.18),1.7):0;
  const arch=rf<=12?cap*.034*Math.pow(top,3.2):0;
  const rx=w*(1.02-.14*v+.11*low)*(1-.32*peak);
  const ry=m+h*v+arch+.042*peak-(rf<=9.5?.022:.038)*cap*Math.pow(low,4);
  const rz=z*.97+s*top+d-.078*peak-(rf<=9.5?.025*Math.pow(low,5):.18*Math.pow(low,11))*cap*smooth(-.16,.18,z);
  return neck(rx*u,ry,rz)
 }
 for(let k=0;k<rings.length;k++){
  const row=[];
  for(let j=0;j<=40;j++){
   let a=j*pi/20,p=hoodPoint(k,a);row.push(p);
   if(j&&prev){
    let light=a=>.955+.105*cos(a)-.062*sin(a)+.022*cos(5*a+k*.22);
    let l=light(a-pi/20),m=light(a);
    panel(prev[j-1],prev[j],p,row[j-1],rings[k][5],l,m,m,l)
   }
  }
  prev=row
 }
 // Crisp dashed cream running-stitch along the front hood rim stopping cleanly at the throat clasp.
 for(let j=0;j<21;j++){
  let a=-2.74+j*.261;
  cord(hoodPoint(8,a,.004),hoodPoint(8,a+.136,.004),.0028,stitchBright)
 }
 // Subtle center-top crown seam from front arch back to the rear hood tail.
 for(let j=1;j<=8;j++)cord(hoodPoint(j-1,0,.002),hoodPoint(j,0,.002),.0020,deepLinen);
 // Continuous ONE-PIECE Hood -> Neck/Collar Drape -> Shoulder Yoke flowing directly into the 32-column cape!
 // Top row (k=0) sits directly on the lower cheek/nape surface of the outer hood in neck space,
 // transitioning smoothly into spine space with soft collar folds (no separate floating cowl ring!).
 const yoke=[],yokeTan=[],tones=[];
 const hasTunic=worn.has(TUNIC),hasIronChest=worn.has(IRON_CHEST);
 const shR0=hasIronChest?.142:hasTunic?.114:.102;
 const chestA=spine(0,.10,0),chestB=spine(0,.33,0);
 const spO=spine(),backDir=spine(0,0,-1),sideDir=spine(1,0,0);
 const spBX=backDir[0]-spO[0],spBZ=backDir[2]-spO[2],spSX=sideDir[0]-spO[0],spSZ=sideDir[2]-spO[2];
 // Ease front azimuth into the side plane (da/dj -> 0 at j=14) so front border curves vertically into the cape.
 const angleAt=j=>j<=14?1.54*sin(j/14*pi*.5):1.54+(pi-1.54)*(j-14)/16;
 for(const i of [-1,1]){
  const lift=shoulderLift(i);
  const shoulder=armsAt[i+1],tip=shoulder(0,-.155,0),pivot=shoulder();
  const S0=shoulder(0,.015,0),S1=elbowsAt?elbowsAt[i+1]():shoulder(0,-.365,0),W1=wristsAt?wristsAt[i+1]():S1;
  const project=axis=>axis.reduce((n,b,k)=>n+(b-spO[k])*(tip[k]-pivot[k]),0);
  const reach=project(spine(0,0,1)),out=i*project(spine(1,0,0)),raise=project(spine(0,1,0))+.155;
  const armWave=(i<0?st.fabric[0].left.x:st.fabric[0].right.x);
  function drape(jVal,u,inset=0){
   const a=angleAt(jVal),f=sin(a),v=cos(a),back=max(0,-v),front=max(0,v);
   // Anchor u=0 directly on the outer hood's lower cheek/nape contour so hood & cloak are ONE fabric.
   const uFB=.5*(1-v);
   const rf=mix(8.95,2.05,uFB)+.30*sin(pi*uFB);
   const aHood=mix(2.88,pi,Math.pow(uFB,2.1))-.72*Math.pow(sin(pi*uFB),1.15);
   const pHood=hoodPoint(rf,aHood,inset,i);
   // Smoothly sweep from the hood anchor through the soft neck/clavicle fold over the shoulders & back.
   const uSh=cl((u-.28)/.72,0,1),side=f*f*uSh,fall=smooth(0,1,uSh);
   const width=.156+.184*uSh+.018*sin(pi*uSh);
   const frontEdge=.030-.015*uSh*uSh;
   const cowl=sin(pi*smooth(0,.56,u))*(.014+.018*back);
   const x=i*(width*f+frontEdge*front+cowl*f+side*(out-.020)*.78);
   const sFront=cl(jVal/14,0,1),backArch=smooth(14,30,jVal);
   const yStart=.392-.052*front*front;
   const yDropEnd=mix(.032,.345,Math.pow(sFront,1.65))-.065*backArch;
   const y=yStart-yDropEnd*uSh+.050*sin(pi*uSh)*f+lift*f*smooth(.15,.55,u)+raise*side*.80-.020*back*sin(pi*smooth(0,.65,u));
   // Soft organic U-drape fold settling naturally down the upper back below the hood tail.
   const q=uSh-.42*back;
   const ridge=back*back*(.016*Math.exp(-((q+.07)**2)/.012)+.010*Math.exp(-((q-.22)**2)/.016));
   const z=(.156+.042*uSh)*v+.024*front+cowl*v+side*reach*.84+.005*sin(5*a)*uSh
      -.026*back*fall-ridge-.014*side+.010*sin(pi*uSh)*front+inset;
   const pSp=spine(x,y,z);
   const bSp=smooth(0,.48,u);
   let p=[mix(pHood[0],pSp[0],bSp),mix(pHood[1],pSp[1],bSp),mix(pHood[2],pSp[2],bSp)];
   // Sympathetic physics billow on the lower back/side of the yoke when the elbow strikes the cloak!
   const wArm=smooth(.35,1,u)*smooth(1.05,2.25,a)*armWave;
   if(wArm>.001){
    p[0]+=spBX*.085*wArm+i*spSX*.028*wArm;
    p[1]+=.024*wArm;
    p[2]+=spBZ*.085*wArm+i*spSZ*.028*wArm
   }
   const blend=smooth(.30,.54,u);
   if(blend>0){
    const bw=smooth(1,2,a);
    const bx=spBX*(.35+.85*bw)+i*spSX*(.28*(1-bw)),by=.44-.14*bw,bz=spBZ*(.35+.85*bw)+i*spSZ*(.28*(1-bw));
    let qPos=pushCap(p,S0,S1,shR0+inset,.108+inset,bx,by,bz,.052);
    qPos=pushCap(qPos,S1,W1,.104+inset,.066+inset,bx,by,bz,.046);
    qPos=pushCap(qPos,chestA,chestB,.176+inset,.168+inset,0,0,0,.024);
    p=[mix(p[0],qPos[0],blend),mix(p[1],qPos[1],blend),mix(p[2],qPos[2],blend)]
   }
   return p
  }
  const shade=(a,u)=>{
   const uSh=cl((u-.28)/.72,0,1),back=max(0,-cos(a));
   return .978+.052*cos(a)-.058*i*sin(a)+.038*cos(5*a+.7*uSh)-.032*uSh
     +.045*sin(pi*smooth(0,.56,u))-.085*back*back*sin(6.2*pi*(uSh-.42*back+.08))*(1-smooth(.6,1,uSh))
  };
  // Build full 15x31 drape grid, apply 1 gentle smoothing pass over the lower shoulder/back, then emit!
  const K=14,J=30,grid=[];
  for(let k=0;k<=K;k++){
   const row=[];
   for(let j=0;j<=J;j++)row.push(drape(j,k/K));
   grid.push(row)
  }
  // Gentle 1-pass Laplacian relaxation on lower back/side (k=5..K, j=8..J-1) so elbow contact is glassy smooth.
  const sm=grid.map(r=>r.map(p=>p.slice()));
  for(let k=5;k<=K;k++)for(let j=8;j<J;j++){
   const p=grid[k][j],L=grid[k][j-1],R=grid[k][j+1],U=grid[k-1][j],D=k<K?grid[k+1][j]:p;
   const wt=k<K?3.5:2.75,ax=(L[0]+R[0]+U[0]*.75+(k<K?D[0]*.75:0))/wt,ay=(L[1]+R[1]+U[1]*.75+(k<K?D[1]*.75:0))/wt,az=(L[2]+R[2]+U[2]*.75+(k<K?D[2]*.75:0))/wt;
   const w=.34*smooth(4,8,k);
   sm[k][j]=[mix(p[0],ax,w),mix(p[1],ay,w),mix(p[2],az,w)]
  }
  for(let k=1;k<=K;k++){
   const u0=(k-1)/K,u1=k/K;
   for(let j=0;j<=J;j++){
    const a=angleAt(j),p=sm[k][j];
    if(k===K&&j>=14){
     const slot=16+i*(J-j);
     yoke[slot]=p;tones[slot]=shade(a,1);
     const prevP=sm[K-1][j],dx=p[0]-prevP[0],dy=p[1]-prevP[1],dz=p[2]-prevP[2],dl=hyp(dx,dy,dz)||1e-5;
     yokeTan[slot]=[dx/dl,dy/dl,dz/dl]
    }
    if(j){
     const b=angleAt(j-1);
     panel(sm[k-1][j-1],sm[k-1][j],p,sm[k][j-1],cloth,
        shade(b,u0),shade(a,u0),shade(a,u1),shade(b,u1))
    }
   }
  }
  // Crisp dashed cream running-stitch sampled directly on the smoothed cloth edge from clasp into cape!
  for(let j=1;j<14;j+=2){
   const a0=angleAt(j),a1=angleAt(min(14,j+1));
   const spN=a=>{const q=spine(i*sin(a),0,cos(a));return [q[0]-spO[0],q[1]-spO[1],q[2]-spO[2]]};
   const n0=spN(a0),n1=spN(a1),pA=sm[K-1][j],pB=sm[K][j],qA=sm[K-1][j+1],qB=sm[K][j+1];
   const sA=[mix(pA[0],pB[0],.55)+n0[0]*.0045,mix(pA[1],pB[1],.55)+n0[1]*.0045,mix(pA[2],pB[2],.55)+n0[2]*.0045];
   const sB=[mix(qA[0],qB[0],.55)+n1[0]*.0045,mix(qA[1],qB[1],.55)+n1[1]*.0045,mix(qA[2],qB[2],.55)+n1[2]*.0045];
   cord(sA,sB,.0028,stitchBright)
  }
 }
 mantle(spine,yoke,yokeTan,tones,cloth,armsAt,elbowsAt,wristsAt,pelvis,thighs);
 // Neat wooden toggle button (wearer's left) + dual-strand twisted twine clasp right at the throat junction.
 const btn=bone(spine,-.064,.312,.224);
 orb(bone(btn,0,0,-.002),.031,.031,.015,soleBrown,12);
 orb(bone(btn,0,0,.009),.026,.026,.012,0xd5a46c,12);
 orb(bone(btn,-.007,.008,.020),.009,.007,.003,0xf8ddaa,8);
 // Stitched anchor knot on wearer's right collar edge.
 orb(bone(spine,.064,.312,.226),.011,.012,.009,soleBrown,8);
 orb(bone(spine,.064,.312,.230),.008,.008,.007,0xc49562,8);
 // Two parallel braided twine strands spanning across the throat and looping the button.
 for(const dy of [-.0055,.0055]){
  for(let j=0;j<8;j++){
   const loop=(u,d)=>spine(.064-.128*u,.312+dy-.008*sin(pi*u),.228+.012*sin(pi*u)+d);
   cord(loop(j/8,0),loop((j+1)/8,0),.0060,0x4a2f24);
   cord(loop(j/8,.0035),loop((j+1)/8,.0035),.0038,dy>0?0xd8ab76:0xb98957)
  }
 }
}

export function travelerTunic(map,pelvis,waist,thighs){
 // Fitted sky-blue linen tunic with open V-neck collar, jump-safe tummy/waist tracking,
 // slim A-line hip skirt, crisp wheat trim, snug leather belt, diagonal strap & hip pouch.
 const origin=pelvis(),vertical=pelvis(0,1,0),forward=pelvis(0,0,1);
 const bends=thighs.map(j=>{
  const knee=j(0,-1,0),hip=j();
  const dot=p=>p.reduce((n,v,k)=>n+(v-origin[k])*(knee[k]-hip[k]),0);
  return [dot(vertical),dot(forward)]
 });
 const legCaps=[thighs[0],thighs[2]].map(j=>[j(0,0,0),j(0,-.5225,0)]);
 const legClear=worn.has(BREECHES)?.124:.107;
 // Belt/waist frame matches bodyMap's exact pelvis->waist bend at belt height (h=0.082)
 // so tummy skin, shirt, belt, buckle & skirt top all move together cleanly during jumps!
 const beltFrame=blendJoint(pelvis,waist,smooth(-.06,.169,.082));
 const beltAt=(x,h,z)=>map(x,h,z);
 const N=40,step=2*pi/N;
 function skirt(a,t,extra=0){
  const u=sin(a),v=cos(a),weight=smooth(-.49,.49,u);
  const b=[mix(bends[0][0],bends[2][0],weight),mix(bends[0][1],bends[2][1],weight)];
  const high=smooth(-.986,-.17,b[0]),front=smooth(-.22,.55,b[1]*v);
  const lift=high*front*(.89+.11*abs(u));
  const h=.105-t*(.268+.024*v*v)+.220*lift*Math.pow(t,1.35);
  const fold=.0035*sin(8*a+.42)*t;
  const w=.181+.061*t+fold+extra+.024*high*t;
  const d=.139+.042*t+fold+extra+.056*lift*t;
  const sx=u*w*(1+.13*v*v*t),sz=v*d*(1+.18*u*u*t);
  let p=pelvis(sx,h,sz);
  // Join the skirt top seamlessly to bodyMap under the belt, then transition cleanly to pelvis.
  const topJoin=1-smooth(0,.26,t);
  if(topJoin>0){
   const pm=map(sx,h,sz);
   p=[mix(p[0],pm[0],topJoin),mix(p[1],pm[1],topJoin),mix(p[2],pm[2],topJoin)]
  }
  // Analytically glide the skirt hem & diagonal strap over both moving thighs/trousers.
  const fade=smooth(.04,.26,t);
  if(fade>0){
   const r=legClear+extra;
   for(const [A,B] of legCaps){
    const q=pushCap(p,A,B,r*.96,r,0,0,0,.024);
    p=[mix(p[0],q[0],fade),mix(p[1],q[1],fade),mix(p[2],q[2],fade)]
   }
  }
  return p
 }
 const row=(fn,prev,color,shade)=>{
  const R=[];
  for(let j=0;j<=N;j++){
   const a=j*step,p=fn(a);R.push(p);
   if(j&&prev){
    const l=shade(a-step),m=shade(a);
    panel(prev[j-1],prev[j],p,R[j-1],color,l,m,m,l)
   }
  }
  return R
 };
 const lit=a=>.90+.102*cos(a)-.104*sin(a);
 // Folded dark inner hem edge, crisp wheat outer hem band at the bottom,
 // then sunlit sky-blue linen rising cleanly to the cinched waist.
 let prev;
 for(const [t,c,ex] of [[.97,0x223552,-.008],[1,0x2b4163,-.002],[1,stitch,0],[.885,stitch,0],[.855,skyLinen,0],[.60,skyLinen,0],[.35,skyLinen,0],[.14,skyLinen,0],[0,skyLinen,0]]){
  prev=row(a=>skirt(a,t,ex),prev,c,a=>lit(a)+.038*cos(8*a+.35)*t-.065*(1-t))
 }
 // Crisp dashed cream running-stitch circling the blue tunic right above the wheat hem band.
 for(let j=0;j<28;j++){
  const a=j*2*pi/28;
  cord(skirt(a,.846,.0035),skirt(a+.115,.846,.0035),.0026,stitchBright)
 }
 // Tailored chest tunic on pure bodyMap (zero jump tummy clipping) with a wider,
 // relaxed open-top V-neck collar showing the real dark collarbone/neck & 2 brown X-laces.
 const rows=[[.074,.185,.140],[.109,.181,.139],[.129,.186,.144],[.149,.185,.144],
 [.180,.175,.135],[.224,.171,.132],[.281,.186,.141],[.325,.202,.151],
 [.354,.215,.156],[.388,.223,.161],[.419,.228,.162],[.453,.235,.157],
 [.490,.245,.146],[.532,.250,.135],[.562,.224,.118],[.585,.178,.107],
 [.595,.154,.101],[.596,.134,.090]];
 let old,edges;
 const throat=[];
 for(let k=0;k<rows.length;k++){
  const [h,w,d]=rows[k],R=[],L=[];
  const gather=Math.exp(-(((h-.148)/.044)**2));
  for(let j=0;j<=N;j++){
   const a=j*step,u=sin(a),v=cos(a),fold=gather*sin(9*a+h*24);
   const x=u*(w+.0045*fold),z=v*(d+.004*fold);
   const p=map(x,h,z);
   R.push(p);
   L.push(lit(a)+.064*fold+.024*cos(5*a+4*h)-.118*smooth(.46,.57,h)-.06*Math.exp(-(((h-.26-.119*u*u)/.074)**2))-.135*gather*(.4+.6*cos(a*6)));
   // Leave the front V-neck sector (j<=4 or j>N-4) open from k=8 all the way through the top collar!
   if(j&&old&&!(k>=8&&(j<=4||j>N-4))){
    const c=k===16?stitch:k===17?0x283c59:skyLinen;
    panel(old[j-1],old[j],p,R[j-1],c,edges[j-1],edges[j],L[j],L[j-1]);
   }
  }
  if(k>=7&&k<=16){
   const t=(h-.325)/.270;
   const xMax=w*sin(4*step);
   const gap=.004+.066*Math.pow(t,1.32);
   const width=min(xMax-.004,gap+.020*smooth(0,.18,t));
   const pt=(x,bias=0)=>map(x,h,d*Math.sqrt(max(.04,1-(x/w)**2))+bias);
   // [R[N-4], -width, -gap, -gapInner, +gapInner, +gap, +width, R[4]]
   const strip=[R[N-4],pt(-width),pt(-gap),pt(-gap,-.006),pt(gap,-.006),pt(gap),pt(width),R[4]];
   if(k===7){
    for(let m=1;m<=6;m++)strip[m]=R[0];
    for(let j=N-4;j<N;j++)quad(R[j],R[j+1],R[0],R[j],skyLinen);
    for(let j=0;j<4;j++)quad(R[0],R[j],R[j+1],R[0],skyLinen);
   }
   if(throat.length){
    const last=throat[throat.length-1];
    // Left linen, left wheat trim, left inner fold; open middle shows real dark neck/chest;
    // right inner fold, right wheat trim, right linen.
    quad(last[0],last[1],strip[1],strip[0],skyLinen,.98);
    quad(last[1],last[2],strip[2],strip[1],stitch,1);
    quad(last[2],last[3],strip[3],strip[2],0x283c59,.88);
    quad(last[4],last[5],strip[5],strip[4],0x283c59,.88);
    quad(last[5],last[6],strip[6],strip[5],stitch,1);
    quad(last[6],last[7],strip[7],strip[6],skyLinen,.98);
   }
   throat.push(strip)
  }
  edges=L;old=R
 }
 // Two crisp brown leather X-laces spanning across the wider open V-neck with dark eyelets on the wheat trim.
 for(const [h,span] of [[.370,.058],[.448,.092]]){
  for(const side of [-1,1]){
   const path=(t,extra)=>{
    const H=h+.046*t,x=side*(t-.5)*span;
    const q=rows.findIndex(r=>r[0]>=H),a=rows[q-1],b=rows[q];
    const u=(H-a[0])/(b[0]-a[0]),w=mix(a[1],b[1],u),d=mix(a[2],b[2],u);
    return map(x,H,d*Math.sqrt(max(.04,1-(x/w)**2))+.007+extra+(side>0?.008:0)*sin(pi*t))
   };
   for(let j=0;j<4;j++){
    cord(path(j/4,0),path((j+1)/4,0),.0062,0x452b21);
    cord(path(j/4,.0038),path((j+1)/4,.0038),.0039,0xc49263)
   }
   for(const e of [0,1])orb(bone(identity,...path(e,-.002)),.0052,.0052,.004,soleBrown,6);
  }
 }
 // Snug leather waist belt mapped directly on bodyMap so it stays locked to shirt & tummy during jumps!
 prev=null;
 for(let [h,w,d,c] of [[.048,.189,.146,soleBrown],[.054,.198,.154,soleBrown],[.061,.197,.153,hide],[.103,.194,.150,hide],[.110,.195,.151,soleBrown],[.114,.188,.144,tan],[.115,.173,.132,soleBrown]]){
  prev=row(a=>beltAt(w*sin(a),h,d*cos(a)),prev,c,lit)
 }
 // Secondary diagonal leather strap sweeping snugly across wearer's right hip (+X).
 const strap=(a,t)=>{
  const descent=.125+.275*sin(a)-.26*smooth(1.42,2.56,a);
  return skirt(a,descent+.110*t,.008-.026*smooth(2.12,2.56,a))
 };
 for(let j=0;j<22;j++){
  let a=-.10+.121*j,b=a+.121;
  quad(strap(a,0),strap(b,0),strap(b,1),strap(a,1),hide);
  cord(strap(a,0),strap(b,0),.0026,soleBrown);
  cord(strap(a,1),strap(b,1),.0026,soleBrown)
 }
 // Belt strap crossing front buckle to wearer's left keeper knot.
 const end=(t,dy,dz)=>beltAt(-.002-.106*t,.082-.014*t*t+dy,.167-.020*t*t+dz);
 for(let j=0;j<5;j++){
  const a=j/5,b=(j+1)/5;
  quad(end(a,-.021,0),end(b,-.021,0),end(b,.021,0),end(a,.021,0),hide);
  for(const i of [-1,1])cord(end(a,i*.021,0),end(b,i*.021,0),.0028,soleBrown)
 }
 // Sleek antique brass buckle flush on the front of the belt.
 const buckle=(x,h,z=.173)=>beltAt(x,h,z);
 for(const i of [-1,1]){
  cord(buckle(-.035,.082+i*.029,.169),buckle(.035,.082+i*.029,.169),.0070,soleBrown);
  cord(buckle(i*.035,.053,.169),buckle(i*.035,.111,.169),.0070,soleBrown);
  cord(buckle(-.035,.082+i*.029),buckle(.035,.082+i*.029),.0052,brass);
  cord(buckle(i*.035,.053),buckle(i*.035,.111),.0052,brass)
 }
 cord(beltAt(.034,.082,.170),beltAt(-.008,.082,.170),.0038,brass);
 // Wrapped leather keeper loop + rounded hanging strap tail beside the buckle.
 const keeper=bone(beltFrame,-.074,.081,.163,-.08,-.36,-.08);
 loft(keeper,[[-.035,.024,.021],[-.030,.026,.023,0,0,soleBrown],[.030,.026,.023,0,0,pouchFlap],[.035,.024,.021,0,0,soleBrown]],soleBrown,10);
 const tab=bone(beltFrame,-.076,.080,.172,-.16,-.18,-.04);
 loft(tab,[[-.152,.004,.004],[-.143,.017,.010,0,0,soleBrown],[-.125,.020,.011,0,0,hide],[.015,.021,.010,0,0,hide]],hide,10);
 // Three punched leather belt holes on wearer's right (+X).
 for(let j=0;j<3;j++)orb(bone(identity,...beltAt(.060+j*.025,.082,.150-j*.010)),.0042,.0042,.005,soleBrown,6);
 // Compact, neatly tucked left-hip leather satchel pouch with BOTH straps hooked cleanly onto the belt ellipse.
 const bag=bone(pelvis,-.186,-.012,.114,.06,-.78,.08);
 for(const [s,ab] of [[-1,-1.11],[1,-.77]]){
  const p0=bag(s*.032,.046,-.018);
  const p1=beltAt(.198*sin(ab),.064,.154*cos(ab));
  const p2=beltAt(.197*sin(ab),.098,.153*cos(ab));
  const p3=beltAt(.185*sin(ab),.115,.142*cos(ab));
  cord(p0,p1,.0075,soleBrown);cord(p1,p2,.0075,soleBrown);cord(p2,p3,.0070,soleBrown)
 }
 loft(bag,[[-.086,.026,.018],[-.074,.054,.036],[-.049,.064,.041],[.038,.060,.036],[.054,.045,.026],[.058,0,0]],hide,14);
 loft(bag,[[-.028,.029,.021,0,.018,soleBrown],[-.022,.058,.038,0,.011,soleBrown],[-.014,.061,.040,0,.009,pouchFlap],[.040,.063,.039,0,.006,pouchFlap],[.056,.046,.031,0,.003,pouchFlap],[.060,0,0]],pouchFlap,14);
 orb(bone(bag,0,-.009,.049),.012,.012,.006,soleBrown,8);
 orb(bone(bag,0,-.009,.054),.0085,.0085,.004,brass,8)
}

export function travelerSleeve(shoulder){
 // Trim, well-fitted mid-bicep short sleeve with guaranteed deltoid clearance & wheat cuff.
 loft(shoulder,[[-.218,.066,.069,0,0,0x22344f],[-.216,.086,.089,0,0,0x283c59],[-.182,.086,.089,0,0,stitch],[-.178,.085,.088,0,0,skyLinen],[-.110,.086,.089],[-.038,.095,.099],[.014,.096,.100],[.045,.081,.087],[.068,.046,.056],[.073,.010,.015]],skyLinen,20);
 for(let j=0;j<16;j++){
  const a=j*pi/8,pt=v=>shoulder(.086*sin(v),-.168,.089*cos(v));
  cord(pt(a),pt(a+.192),.0025,stitchBright)
 }
}

export function travelerBoot(ankle,lower){
 // Keep the sole & vamp locked to the foot (ankle) while smoothly aligning the upper boot shaft
 // and V-split folded cuff to the true shin bone (lower -> ankle) so the shin NEVER clips through!
 let bootPt=ankle;
 if(lower){
  const O=ankle(),K=lower(),dy=[K[0]-O[0],K[1]-O[1],K[2]-O[2]],ly=hyp(...dy)||1;
  const Y=[dy[0]/ly,dy[1]/ly,dy[2]/ly];
  const F=ankle(0,0,1),f=[F[0]-O[0],F[1]-O[1],F[2]-O[2]],dfy=f[0]*Y[0]+f[1]*Y[1]+f[2]*Y[2];
  let Z=[f[0]-dfy*Y[0],f[1]-dfy*Y[1],f[2]-dfy*Y[2]],lz=hyp(...Z)||1;
  Z=[Z[0]/lz,Z[1]/lz,Z[2]/lz];
  const X=[Y[1]*Z[2]-Y[2]*Z[1],Y[2]*Z[0]-Y[0]*Z[2],Y[0]*Z[1]-Y[1]*Z[0]];
  bootPt=(u=0,h=0,v=0)=>{
   const b=smooth(.015,.085,h),pa=ankle(u,h,v);
   if(b<=0)return pa;
   const ps=[O[0]+u*X[0]+h*Y[0]+v*Z[0],O[1]+u*X[1]+h*Y[1]+v*Z[1],O[2]+u*X[2]+h*Y[2]+v*Z[2]];
   return [mix(pa[0],ps[0],b),mix(pa[1],ps[1],b),mix(pa[2],ps[2],b)]
  }
 }
 // Soft, rounded chestnut leather boot with grounded dark sole & shin-centered ankle shaft.
 loft(bootPt,[[-.089,.054,.124,0,.060],[-.084,.073,.157,0,.071],[-.061,.074,.156,0,.071],[-.053,.070,.151,0,.070,0xa66a47],
 [-.018,.069,.146,0,.068,hide],[.006,.065,.128,0,.060,hide],[.034,.062,.094,0,.027,hide],[.066,.061,.072,0,.005,hide],[.118,.062,.066,0,0,hide],[.164,.062,.065,0,0,0x74452e],[.164,.034,.036,0,0,0x583324]],soleBrown,18);
 // Open-front folded tan suede cuff centered cleanly around the shin shaft.
 const cuffRows=[
  [.098,.068,.071,.24,0x6a432e],[.104,.077,.079,.26,tan],[.140,.080,.082,.38,tan],
  [.174,.083,.084,.48,0xdab082],[.180,.078,.079,.49,0xdcb589],[.168,.064,.067,.46,0x734932]
 ];
 const segs=18;
 let prev;
 const cuffGrid=[];
 for(let r=0;r<cuffRows.length;r++){
  const [h,w,d,gap,col]=cuffRows[r],row=[];
  for(let k=0;k<=segs;k++){
   const t=k/segs,a=gap+(2*pi-2*gap)*t;
   const edgeDip=r>=3?-.012*Math.pow(max(0,1-min(t,1-t)*6),2):0;
   row.push(bootPt(w*sin(a),h+edgeDip,d*cos(a)));
  }
  cuffGrid.push(row);
  if(prev)for(let k=0;k<segs;k++){
   const a=gap+(2*pi-2*gap)*(k+.5)/segs;
   const l=.90+.13*cos(a)-.06*sin(a);
   quad(prev[k],prev[k+1],row[k+1],row[k],col,l)
  }
  prev=row
 }
 for(const end of [0,segs]){
  quad(cuffGrid[1][end],cuffGrid[2][end],cuffGrid[5][end],cuffGrid[0][end],0x8d5d40,.92);
  quad(cuffGrid[2][end],cuffGrid[3][end],cuffGrid[4][end],cuffGrid[5][end],0xb68458,.96)
 }
 // Three fine crisscross twine laces climbing the front instep into the V-split cuff.
 for(let j=0;j<3;j++){
  const y0=.022+j*.035,z0=.117-j*.021,w0=.026+j*.003;
  for(const i of [-1,1]){
   const a=bootPt(i*w0,y0,z0),b=bootPt(-i*(w0+.003),y0+.029,z0-.014);
   const a2=bootPt(i*w0,y0,z0+.0035),b2=bootPt(-i*(w0+.003),y0+.029,z0-.0105);
   cord(a,b,.0052,soleBrown);
   cord(a2,b2,.0034,stitchBright)
  }
 }
}

export function ironChest(map,pelvis,waist,thighs){
 const origin=pelvis(),vertical=pelvis(0,1,0),forward=pelvis(0,0,1);
 const bends=thighs.map(j=>{
  const knee=j(0,-1,0),hip=j();
  const dot=p=>p.reduce((n,v,k)=>n+(v-origin[k])*(knee[k]-hip[k]),0);
  return [dot(vertical),dot(forward)]
 });
 const legCaps=[thighs[0],thighs[2]].map(j=>[j(0,0,0),j(0,-.5225,0)]);
 const legClear=(worn.has(BREECHES)||worn.has(IRON_LEGS))?.126:.108;
 const beltFrame=blendJoint(pelvis,waist,smooth(-.06,.169,.082));
 const N=32,step=2*pi/N;
 function skirt(a,t,extra=0){
  const u=sin(a),v=cos(a),weight=smooth(-.49,.49,u);
  const b=[mix(bends[0][0],bends[2][0],weight),mix(bends[0][1],bends[2][1],weight)];
  const high=smooth(-.986,-.17,b[0]),front=smooth(-.22,.55,b[1]*v);
  const lift=high*front*(.89+.11*abs(u));
  const h=.105-t*(.272+.022*v*v)+.220*lift*Math.pow(t,1.35);
  const w=.186+.064*t+extra+.024*high*t;
  const d=.144+.046*t+extra+.056*lift*t;
  const sx=u*w*(1+.12*v*v*t),sz=v*d*(1+.16*u*u*t);
  let p=pelvis(sx,h,sz);
  const topJoin=1-smooth(0,.26,t);
  if(topJoin>0){
   const pm=map(sx,h,sz);
   p=[mix(p[0],pm[0],topJoin),mix(p[1],pm[1],topJoin),mix(p[2],pm[2],topJoin)]
  }
  const fade=smooth(.04,.26,t);
  if(fade>0){
   const r=legClear+extra;
   for(const [A,B] of legCaps){
    const q=pushCap(p,A,B,r*.96,r,0,0,0,.024);
    p=[mix(p[0],q[0],fade),mix(p[1],q[1],fade),mix(p[2],q[2],fade)]
   }
  }
  return p
 }
 const row=(fn,prev,color,shade)=>{
  const R=[];
  for(let j=0;j<=N;j++){
   const a=j*step,p=fn(a);R.push(p);
   if(j&&prev){
    const l=shade(a-step),m=shade(a);
    panel(prev[j-1],prev[j],p,R[j-1],color,l,m,m,l)
   }
  }
  return R
 };
 const lit=a=>.90+.12*cos(a)-.08*sin(a);
 // Flared warm brown leather hip skirt / tassets with dark stitched hem
 let prev;
 for(const [t,c,ex] of [[.97,leathRim,-.008],[1,leathRim,-.002],[1,leathDark,0],[.91,leathDark,0],[.86,leathWarm,0],[.55,leathMid,0],[.25,leathMid,0],[0,leathMid,0]]){
  prev=row(a=>skirt(a,t,ex),prev,c,a=>lit(a)-.05*(1-t))
 }
 // Warm leather under-gambeson covering abdomen, waist & collar neckline
 prev=null;
 for(const [h,w,d,c] of [[.06,.192,.148,leathMid],[.12,.184,.142,leathWarm],[.18,.182,.140,leathWarm],[.24,.188,.146,leathMid],[.34,.208,.154,leathMid],[.46,.234,.155,leathMid],[.545,.236,.134,leathWarm],[.585,.176,.106,leathWarm],[.596,.150,.096,leathDark],[.596,.132,.088,leathRim]]){
  prev=row(a=>map(w*sin(a),h,d*cos(a)),prev,c,lit)
 }
 // Sculpted Brushed-Iron Breastplate & Backplate Cuirass
 const cRows=[
  [.222,.194,.153,ironDark],[.238,.201,.159,ironBright],[.275,.211,.166,ironSteel],
  [.352,.233,.174,ironSteel],[.435,.246,.172,ironSteel],[.514,.234,.154,ironSteel],
  [.540,.216,.142,ironBright],[.550,.198,.132,ironDark]
 ];
 prev=null;
 for(let r=0;r<cRows.length;r++){
  const [h,w,d,c]=cRows[r],R=[];
  for(let j=0;j<=N;j++){
   const a=j*step,sA=sin(a),cA=cos(a);
   const vDip=-.042*max(0,abs(cA)-.22)*(1-r/7);
   const neckCut=-.050*max(0,cA-.32)*smooth(4,7,r);
   const keel=.014*max(0,cA-.58)*sin(cl(r/7)*pi);
   R.push(map(w*sA,h+vDip+neckCut,(d+keel)*cA))
  }
  if(prev)for(let j=0;j<N;j++){
   const a=(j+.5)*step,cUse=abs(sin(a))>.91?leathDark:c;
   const l=(.87+.16*cos(a+.4))*(1+.08*max(0,cos(a)**4));
   quad(prev[j],prev[j+1],R[j+1],R[j],cUse,l)
  }
  prev=R
 }
 // Warm brown leather shoulder straps + antique brass rivets/buckles over the collarbones
 for(const sd of [-1,1]){
  const pts=[map(sd*.125,.485,.158),map(sd*.132,.556,.112),map(sd*.135,.586,.005),map(sd*.132,.550,-.105),map(sd*.125,.480,-.152)];
  for(let k=0;k<4;k++)cord(pts[k],pts[k+1],.023,leathWarm);
  orb(bone(identity,...map(sd*.126,.495,.166)),.019,.023,.010,brass,6);
  orb(bone(identity,...map(sd*.126,.490,-.158)),.017,.020,.010,brass,6)
 }
 // Twin lower-belly leather cinch straps & brass buckles below breastplate
 for(const hy of [.142,.192]){
  cord(map(-.050,hy,.152),map(.050,hy,.152),.010,leathDark);
  orb(bone(identity,...map(.016,hy,.158)),.013,.015,.008,brass,6)
 }
 // Snug leather waist belt + brass buckle + keeper + diagonal hip strap
 prev=null;
 for(const [h,w,d,c] of [[.046,.196,.153,leathRim],[.056,.204,.160,leathDark],[.104,.202,.158,leathMid],[.114,.195,.151,leathRim]]){
  prev=row(a=>map(w*sin(a),h,d*cos(a)),prev,c,lit)
 }
 const buckle=(x,h,z=.173)=>map(x,h,z);
 for(const i of [-1,1]){
  cord(buckle(-.035,.080+i*.028,.169),buckle(.035,.080+i*.028,.169),.0068,leathRim);
  cord(buckle(i*.035,.052,.169),buckle(i*.035,.108,.169),.0068,leathRim);
  cord(buckle(-.035,.080+i*.028),buckle(.035,.080+i*.028),.0050,brass);
  cord(buckle(i*.035,.052),buckle(i*.035,.108),.0050,brass)
 }
 cord(map(.033,.080,.170),map(-.008,.080,.170),.0038,brass);
 const tab=bone(beltFrame,-.076,.078,.172,-.16,-.18,-.04);
 loft(tab,[[-.140,.004,.004],[-.128,.017,.010,0,0,leathRim],[-.110,.020,.011,0,0,leathDark],[.015,.020,.010,0,0,leathDark]],leathDark,8);
 // Diagonal leather hip strap across front-right hip
 const strap=(a,t)=>{
  const desc=.125+.265*sin(a)-.25*smooth(1.42,2.56,a);
  return skirt(a,desc+.105*t,.008-.024*smooth(2.12,2.56,a))
 };
 for(let j=0;j<18;j++){
  const a=-.10+.148*j,b=a+.148;
  quad(strap(a,0),strap(b,0),strap(b,1),strap(a,1),leathDark)
 }
 // Left & right stitched leather hip pouches (matching 105275.jpg)
 for(const [sd,pw,ph,pd,pz,yaw] of [[-1,.064,.068,.040,.105,-.76],[1,.054,.058,.035,.122,.68]]){
  const bag=bone(pelvis,sd*.192,-.016,pz,.06,yaw,-sd*.08);
  loft(bag,[[-ph,.028,.018],[-ph*.82,pw*.86,pd*.88],[-ph*.52,pw,pd],[ph*.55,pw*.94,pd*.88],[ph*.82,pw*.70,pd*.62],[ph*.90,0,0]],leathWarm,10);
  loft(bag,[[-ph*.32,pw*.92,pd*.92,0,.010,leathDark],[ph*.56,pw*.98,pd*.96,0,.006,leathMid],[ph*.85,pw*.72,pd*.68,0,.003,leathMid],[ph*.92,0,0]],leathMid,10);
  orb(bone(bag,0,-.008,pd+.009),.010,.010,.005,brass,6)
 }
}

export function ironPauldron(shoulder,elbow,spine,i){
 const O=shoulder(),E=elbow(),spO=spine(),spR=spine(1,0,0);
 const frame=alignedFrame(O,[O[0]-E[0],O[1]-E[1],O[2]-E[2]],[spR[0]-spO[0],spR[1]-spO[1],spR[2]-spO[2]],false);
 function lame(yOff,rOut,rLen,arcS,arcE,tiltZ){
  const pj=bone(frame,i*.014,yOff,0,0,0,-i*tiltZ);
  const segs=10,stacks=4;
  let prev;
  for(let stack=0;stack<=stacks;stack++){
   const v=stack/stacks,phi=mix(arcS,arcE,v),rad=rOut*(.94+.10*sin(pi*v)),row=[];
   for(let sg=0;sg<=segs;sg++){
    const th=mix(-pi*.60,pi*.60,sg/segs);
    row.push(pj(i*(rad*cos(th)*sin(phi)+.016),rLen*cos(phi),rad*1.06*sin(th)*sin(phi)))
   }
   if(prev){
    const col=stack===stacks?ironBright:stack===1?ironDark:ironSteel;
    for(let sg=0;sg<segs;sg++)quad(prev[sg],prev[sg+1],row[sg+1],row[sg],col,.90+.14*cos((sg/segs-.5)*pi))
   }
   prev=row
  }
  const phiR=mix(arcS,arcE,.82),radR=rOut*1.03;
  for(const th of [-.82,0,.82])orb(bone(pj,i*(radR*cos(th)*sin(phiR)+.016),rLen*cos(phiR),radR*1.06*sin(th)*sin(phiR)),.008,.008,.008,brass,5)
 }
 lame(.010,.130,.122,.16,1.30,.18);
 lame(-.050,.122,.104,.80,1.56,.10);
 lame(-.104,.112,.092,.94,1.62,.04);
 loft(frame,[[-.176,.082,.084,0,0,leathDark],[-.148,.085,.087,0,0,leathMid]],leathMid,10)
}

export function ironBracer(elbow,wrist,i){
 const O=elbow(),W=wrist(),wR=wrist(1,0,0);
 const frame=alignedFrame(O,[O[0]-W[0],O[1]-W[1],O[2]-W[2]],[wR[0]-W[0],wR[1]-W[1],wR[2]-W[2]],false);
 loft(frame,[[-.304,.048,.050,0,0,leathDark],[-.294,.059,.061,0,0,leathWarm],[-.274,.056,.058,0,0,leathMid],[-.144,.065,.067,0,0,leathMid],[-.114,.072,.074,0,0,leathWarm],[-.101,.064,.066,0,0,leathDark]],leathMid,12);
 for(const [sy,sr] of [[-.248,.062],[-.164,.068]]){
  loft(frame,[[sy-.014,sr,sr+.002,0,0,leathDark],[sy,sr+.004,sr+.006,0,0,leathWarm],[sy+.014,sr,sr+.002,0,0,leathDark]],leathWarm,10);
  orb(bone(frame,-i*sr*.86,sy,.014),.008,.013,.013,brass,5)
 }
 let prev;
 for(let stack=0;stack<=5;stack++){
  const v=stack/5,yh=mix(-.292,-.108,v),rad=mix(.060,.074,v),row=[];
  for(let sg=0;sg<=6;sg++){
   const u=sg/6,th=mix(-1.16,1.16,u),ridge=.007*max(0,1-abs(u-.5)*3.2);
   row.push(frame(i*(rad*cos(th)+ridge),yh,rad*sin(th)))
  }
  if(prev)for(let sg=0;sg<6;sg++){
   const cP=(stack===1||stack===5||sg===0||sg===5)?ironBright:ironSteel;
   quad(prev[sg],prev[sg+1],row[sg+1],row[sg],cP,.90+.14*cos((sg/6-.5)*pi))
  }
  prev=row
 }
 for(const [yh,rad] of [[-.268,.064],[-.132,.075]])for(const th of [-.80,.80])orb(bone(frame,i*(rad*cos(th)+.003),yh,rad*sin(th)),.0065,.0065,.0065,brass,5)
}

export function ironKneeGuard(upper,lower,ankle){
 const H=upper(),K=lower(),A=ankle(),af=ankle(0,0,1);
 const u0=[H[0]-K[0],H[1]-K[1],H[2]-K[2]],d0=[K[0]-A[0],K[1]-A[1],K[2]-A[2]];
 const ul=hyp(...u0)||1,dl=hyp(...d0)||1;
 const bis=[u0[0]/ul+d0[0]/dl,u0[1]/ul+d0[1]/dl,u0[2]/ul+d0[2]/dl];
 const kn=alignedFrame(K,bis,[af[0]-A[0],af[1]-A[1],af[2]-A[2]],true);
 loft(kn,[[-.034,.097,.099,0,0,leathDark],[-.022,.106,.108,0,0,leathMid],[.022,.106,.108,0,0,leathMid],[.034,.097,.099,0,0,leathDark]],leathMid,12);
 const plate=bone(kn,0,0,.092,.06,0,0);
 loft(plate,[[-.084,.042,.012,0,.004,ironDark],[-.070,.084,.026,0,.016,ironBright],[-.042,.104,.038,0,.026,ironSteel],[0,.108,.048,0,.034,ironSteel],[.046,.100,.038,0,.026,ironSteel],[.074,.074,.024,0,.014,ironBright],[.088,.034,.010,0,.002,ironDark]],ironSteel,12);
 for(const sd of [-1,1])orb(bone(plate,sd*.078,0,.012),.010,.010,.008,brass,5)
}

export function ironBoot(ankle,lower,i){
 let bootPt=ankle;
 if(lower){
  const O=ankle(),K=lower(),dy=[K[0]-O[0],K[1]-O[1],K[2]-O[2]],ly=hyp(...dy)||1;
  const Y=[dy[0]/ly,dy[1]/ly,dy[2]/ly];
  const F=ankle(0,0,1),f=[F[0]-O[0],F[1]-O[1],F[2]-O[2]],dfy=f[0]*Y[0]+f[1]*Y[1]+f[2]*Y[2];
  let Z=[f[0]-dfy*Y[0],f[1]-dfy*Y[1],f[2]-dfy*Y[2]],lz=hyp(...Z)||1;
  Z=[Z[0]/lz,Z[1]/lz,Z[2]/lz];
  const X=[Y[1]*Z[2]-Y[2]*Z[1],Y[2]*Z[0]-Y[0]*Z[2],Y[0]*Z[1]-Y[1]*Z[0]];
  bootPt=(u=0,h=0,v=0)=>{
   const b=smooth(.015,.085,h),pa=ankle(u,h,v);
   if(b<=0)return pa;
   const ps=[O[0]+u*X[0]+h*Y[0]+v*Z[0],O[1]+u*X[1]+h*Y[1]+v*Z[1],O[2]+u*X[2]+h*Y[2]+v*Z[2]];
   return [mix(pa[0],ps[0],b),mix(pa[1],ps[1],b),mix(pa[2],ps[2],b)]
  }
 }
 loft(bootPt,[[-.089,.056,.124,0,.060,leathRim],[-.082,.075,.158,0,.072,leathRim],[-.058,.076,.157,0,.071,leathRim],[-.050,.072,.152,0,.070,leathWarm],[-.016,.070,.146,0,.068,leathMid],[.012,.066,.122,0,.054,leathMid],[.042,.065,.092,0,.024,leathMid],[.082,.066,.074,0,.004,leathMid],[.150,.068,.072,0,0,leathMid],[.185,.074,.077,0,0,leathWarm]],leathMid,14);
 loft(bootPt,[[.142,.076,.078,0,0,leathDark],[.154,.090,.092,0,0,leathWarm],[.226,.098,.098,0,0,leathWarm],[.238,.093,.094,0,0,leathMid],[.230,.072,.074,0,0,leathDark]],leathWarm,14);
 const toeCap=bone(ankle,0,-.024,.150,.24,0,0);
 loft(toeCap,[[-.036,.076,.086,0,0,ironDark],[-.026,.078,.088,0,.004,ironBright],[.006,.071,.080,0,.002,ironSteel],[.030,.050,.062,0,-.004,ironSteel],[.040,.012,.022,0,-.008,ironBright]],ironSteel,12);
 loft(ankle,[[-.056,.076,.088,0,.072,leathDark],[-.048,.079,.090,0,.070,leathWarm],[-.012,.076,.084,0,.060,leathWarm],[.006,.072,.078,0,.046,leathDark]],leathWarm,10);
 orb(bone(ankle,i*.074,-.014,.062),.011,.016,.016,brass,6)
}

export function torso(pelvis,waist,spine,neck,hitWeight,thighs){
 let lastH,ring;
 const chestAt=(x=0,h=0,z=0)=>spine(x,h-.246,z);
 const skullAt=(x=0,h=0,z=0)=>neck(x,h-.576,z);
 const open=readyPose()*(1-hitWeight),inhale=st.idle.breath*readyPose(),leftLift=shoulderLift(-1),rightLift=shoulderLift(1);
 const bodyMap=(x,h,z)=>{
  if(lastH!==h){
   lastH=h;
   const base=blendJoint(pelvis,waist,smooth(-.06,.169,h));
   const middle=blendJoint(base,chestAt,smooth(.075,.426,h));
   const basis=blendJoint(middle,skullAt,smooth(.558,.756,h));
   // Blend the centre independently from orientation so twist cannot
   // shorten the spine. The final two rings sit inside the skull.
   const centre=h<.246?waist(0,h,0):chestAt(0,h,0);
   if(h<.146){
    const hip=pelvis(0,h,0);
    for(let k=0;k<3;k++)centre[k]=mix(hip[k],centre[k],smooth(-.034,.146,h))
   }
   if(h>.555){
    const top=skullAt(0,h,0);
    for(let k=0;k<3;k++)centre[k]=mix(centre[k],top[k],smooth(.555,.748,h))
   }
   const o=basis();
   ring=(x,l,z)=>{
    const p=basis(x,l,z);
    for(let k=0;k<3;k++)p[k]+=centre[k]-o[k];
    return p
   }
  }
  let chest=smooth(.277,.37,h)*(1-smooth(.445,.527,h));
  if(z>0)z+=.013*chest*sin(min(1,abs(x)*5)*pi);
  const rib=smooth(.105,.395,h)*(1-smooth(.46,.602,h));
  const collar=smooth(.32,.485,h)*(1-smooth(.558,.652,h))*smooth(.035,.187,abs(x));
  const lift=collar*(x<0?leftLift:rightLift);
  // Follow the clavicles into the deltoids as the shoulders settle back.
  x*=.97+.021*rib*inhale+open*(.031*rib+.044*collar);
  z+=open*((z>0?.012:0)*chest-.017*collar);
  if(z>0)z+=open*.006*Math.exp(-((h-.48-.22*abs(x))**2)/.00052)*smooth(0,.065,abs(x));
  z+=rib*inhale*(z>0?.009:-.004);
  return ring(x,lift+.004*open*collar,z)
 };
 if(worn.has(TUNIC))travelerTunic(bodyMap,pelvis,waist,thighs);
 if(worn.has(IRON_CHEST))ironChest(bodyMap,pelvis,waist,thighs);
 if(worn.has(BREECHES)||worn.has(IRON_LEGS)){
  const s=(worn.has(TUNIC)||worn.has(IRON_CHEST))?.84:1,isIron=worn.has(IRON_LEGS);
  const baseC=isIron?0x4b433c:slatePant,bandC=isIron?leathDark:slateDark;
  loft(pelvis,[[-.149,.050*s,.066*s],[-.117,.158*s,.114*s],[-.05,.202*s,.142*s],[.018,.198*s,.145*s],[.089,.182*s,.136*s],[.101,.184*s,.138*s,0,0,bandC],[.127,.181*s,.136*s,0,0,bandC],[.13,.136*s,.100*s]],baseC,24)
 }
 skin(bodyMap,[[-.128,.008,.012],[-.112,.078,.068],[-.072,.158,.121,-.009],
 [-.022,.185,.127,-.007],[.044,.183,.131,-.007],[.111,.164,.117],
 [.19,.154,.112],[.24,.157,.116],[.304,.176,.127],[.35,.202,.139],
 [.409,.214,.145],[.46,.224,.137],[.5,.238,.118],[.54,.239,.113],
 [.565,.205,.097],[.581,.157,.085],[.604,.112,.075],[.629,.078,.069],
 [.65,.07,.067],[.679,.069,.066],[.704,.067,.069,.003],
 [.727,.071,.074,.008],[.75,.066,.062,.011],[.774,.034,.037,.012]],24,-4,{
   trunk:true,
   shoulders:[spine(-.132,.206+leftLift,0),spine(.132,.206+rightLift,0),.91,.109,.195,.337,.462,.545,.596,1.16],
   hips:[pelvis(-.044,-.045,0),pelvis(.044,-.045,0),.90,.029,.109,-.123,-.071,.025,.128,.5]
 })
}

export function wandererHead(neck){
 let O=neck(),X=neck(1,0,0),Y=neck(0,1,0);
 for(let k=0;k<3;k++){faceFrame[k]=O[k];faceFrame[3+k]=X[k]-O[k];faceFrame[6+k]=Y[k]-O[k]}
 skin((x,h,z)=>neck(x*.975,.073+(h-.064)*.958,z*.983),[[.064,.004,.005,.106],[.068,.037,.042,.093],[.082,.062,.076,.075],
 [.105,.081,.107,.055],[.14,.104,.139,.034],[.178,.123,.155,.021],
 [.216,.137,.165,.012],[.258,.147,.171,.004],[.301,.151,.169,-.001],
 [.338,.148,.163,-.004],[.372,.138,.151,-.006],[.403,.119,.131,-.007],
 [.429,.091,.1,-.007],[.447,.061,.068,-.006],[.457,.032,.036,-.006],
 [.46,.001,.001,-.006]],28,-8)
}

export function wandererHand(wrist,i,curl,contact){
 const grip=cl(curl)*(1-contact),p=bone(wrist,0,0,0,-.025,-i*(.235-.445*(1-grip))*(1-contact));
 const angle=(.665+1.715*grip)*(1-contact);
 const width=1+.16*contact+.11*grip,depth=1-.45*contact+.046*grip;
 skin((x,h,z)=>{
  let t=cl((-h-.067)/.118),a=angle*t;
  let arc=.118/max(.00001,angle);
  let bend=angle>.00001?arc*(1-cos(a)):0;
  let y=h>-.067||angle<=.00001?h:-.067-arc*sin(a);
  let wrap=.046*grip*smooth(.004,.069,-h);
  return p(x*cos(a)+i*(wrap-bend),y-i*x*sin(a),z)
 },[[-.185,.0004,.0005,.003],[-.182,.011,.022,.003],
 [-.174,.021,.039,.004],[-.16,.028,.051,.004],[-.139,.032,.058,.004],
 [-.112,.035,.061,.004],[-.087,.039,.062,.005],[-.063,.042,.059,.006],
 [-.042,.041,.052,.006],[-.024,.038,.045,.004],[-.007,.034,.038,.002],
 [.011,.034,.035],[.029,.031,.031],[.041,.019,.02]].map(([h,w,d,z])=>{
  let f=smooth(.0,.054,-h);
  return [h,w*mix(1,width,f),d*mix(1,depth,f),z]
 }),16);
 // A softly buried thumb root, open in repose and tucked across the fist.
 const thumb=bone(p,i*(.024*grip-.017-.009*(1-contact)*(1-grip)),-.04,.032*depth,.545-.18*grip-.37*contact-.54*(1-contact)*(1-grip),0,-i*(.52+.69*grip+.24*contact+.242*(1-grip)*(1-contact)));
 skin((x,h,z)=>{
  const t=cl(-h/.102);
  return thumb(x+i*.012*t*t,h*(1-.19*grip),z+.013*grip*t*t)
 },[[-.103,.0005,.0005],[-.1,.01,.01],[-.092,.016,.016],
 [-.078,.018,.019],[-.056,.02,.021],[-.032,.025,.025],[-.015,.027,.026],
 [.001,.023,.021],[.016,.013,.014],[.024,.001,.001]],12)
}

export function stepPoint(depth,along,h){
 const {nx,nz,extent:B=st.climb.box.b}=st.climb;
 return [st.climb.box.x+(depth-B)*nx+along*nz,h,st.climb.box.z+(depth-B)*nz-along*nx]
}

export function grip(i){
 let m=st.climb,B=m.span??m.box.b,center=cl(mix(m.along,m.end,.255),-B+.375,B-.375);
 if(m.rock){
  const along=center+i*.286;
  return stepPoint(m.extent-rimDistance(m.box,m.nx,m.nz,along)+.022,along,m.box.h+.038)
 }
 return stepPoint(m.high?.033:.119+.065*m.oblique,center+(m.high?.36:.312)*i,m.box.h+.045)
}

export function strength(i){
 if(!st.climb)return 0;
 let m=st.climb,first=i===m.first,d=first?.033:0;
 if(m.high)return smooth(.001+d*.5,.133+d*.5,m.t)*(1-smooth(first?.41:.464,first?.555:.64,m.t))
 return smooth(.006+d,.148+d,m.t)*(1-smooth(first?.433:.509-.046*m.oblique,first?.56:.635-.034*m.oblique,m.t))*(i===m.side?1-m.oblique:1)
}

export function readyPose(){
 return smooth(0,1,st.poise)*(1-smooth(0,.99,st.loadJump))*(1-st.air)*(st.climb?1-st.climb.weight:1)
}

export function bootPath(i){
 const m=st.climb,t=m.t,lead=i===m.first;
 let lift=smooth(lead?.178:.265,lead?.522:.728,t),travel=smooth(lead?.364:.51,lead?.604:.855,t);
 let depth=lead?mix(-.404,.32,travel):mix(-.628,.56,travel)-.108*sin(pi*lift);
 let along=mix(m.along+i*.185,lead?m.plant:m.end+i*.174,travel);
 along+=i*(lead?.205:.1)*sin(pi*smooth(lead?.16:.29,lead?.588:.82,t));
 let h=.095+T*lift+(lead?.125:.185)*sin(pi*smooth(lead?.23:.4,lead?.604:.86,t));
 if(m.high){
   let swing=m.hang*sin(pi*smooth(0,.44,t));
   depth-=.24*swing;h+=swing*(lead?.17:.08)
 }
 if(m.rock){
  const clearance=1-smooth(lead?.452:.648,lead?.56:.795,t);
  depth-=.19*(1-travel)+.22*clearance*sin(pi*lift);
  h+=.095*sin(pi*travel);
  if(!m.high)h+=(m.box.h-m.base-T)*(lift-smooth(.12,.71,t))
 }
 return stepPoint(depth,along,h+(m.offset??(m.entryY??0)))
}

export function solveLeg(i,a,upper,lower,ankle){
 let m=st.climb,f=i===m.first,t=m.t,w=smooth(0,.16,t)*(1-smooth(f?.754:.86,1,t));
 let goal=bootPath(i),p=ankle().map((v,k)=>mix(v,goal[k],w));
 // Keep the knee in a continuous forward plane. A foot passing close to
 // the hip used to flip the bend direction as the shin folded up.
 // Blend the ankle target and bend plane only, never joint positions.
 // Make space for the knee as the lead boot rolls over the edge.
 const below=a[1]-p[1],clear=.23;
 p[1]-=w*.5*(clear-below+hyp(below-clear,.045));
 let d=p.map((v,k)=>v-a[k]),dist=hyp(...d)||1;
 const cap=dist<.93?dist:.93+.112*(1-Math.exp(-((dist-.93)/.112)));
 let len=mix(dist,max(.337,cap),w);
 d=d.map(v=>v/dist);len=min(len,1.0445);p=a.map((v,k)=>v+len*d[k]);
 const rest=st.face+i*(.09+.16*readyPose());
 const goalYaw=Math.atan2(m.nx,m.nz)+m.angleIn*.32*smooth(.33,.87,t)
   +i*(.13+(f?.615:.22)*sin(pi*t)+(f?.24:.14)*sin(pi*smooth(.14,.50,t)));
 const yaw=rest+w*angle(goalYaw-rest);
 const ahead=d[0]*sin(yaw)+d[2]*cos(yaw);
 const norm=hyp(d[1],ahead)||1,n=[-d[1]*sin(yaw)/norm,ahead/norm,-d[1]*cos(yaw)/norm];
 const height=Math.sqrt(max(0,.5225**2-len**2*.25));
 const knee=a.map((v,k)=>(v+p[k])*.5+n[k]*height);
 let pitch=.63*sin(pi*smooth(f?.12:.23,f?.39:.72,t))-.36*sin(pi*smooth(f?.34:.65,f?.60:.865,t));
 const sole=blendJoint(ankle,bone(identity,...p,pitch,st.face+i*.11),w),origin=sole();
 return [limb(a,knee),limb(knee,p),(x=0,h=0,z=0)=>sole(x,h,z).map((v,k)=>v-origin[k]+p[k])]
}

export function plantArm(i,s,e,w){
 let a=s(),target=grip(i),weight=strength(i),t=st.climb.t;
 let p=w().map((v,k)=>mix(v,target[k],weight));
 // Lift the hand over the front edge and peel it away after extension.
 let arc=4*weight*(1-weight);
 p[1]+=arc*(t<.29?mix(.265,.024,st.rimReach):.112);
 if(st.climb.high){a=a.map((v,k)=>v-.085*weight*[st.climb.nx,0,st.climb.nz][k]*sin(pi*smooth(.245,.515,t)));let dist=hyp(...p.map((v,k)=>v-a[k]));if(dist>.68){let shrug=min(.072,dist-.68)*weight;a=a.map((v,k)=>v+(p[k]-v)*shrug/dist)}}
 let d=p.map((v,k)=>v-a[k]),len=cl(hyp(...d),.185,.686),norm=hyp(...d)||1;
 d=d.map(v=>v/norm);p=a.map((v,k)=>v+d[k]*len);
 const {nx,nz}=st.climb,flare=i*(.86+.29*st.climb.catchLoad);
 const unit=v=>{let l=hyp(...v)||1;return v.map(q=>q/l)};
 const project=v=>{let dot=v.reduce((sum,q,k)=>sum+q*d[k],0);return v.map((q,k)=>q-dot*d[k])};
 const rest=project(e().map((v,k)=>v-a[k]));
 const anchor=unit(project([flare*nz-nx,-.41,-flare*nx-nz]));
 const along=(len*len+.365**2-.323**2)/(2*len);
 const radius=Math.sqrt(max(0,.365**2-along**2));
 const pole=unit(rest.map((v,k)=>mix(v,.24*anchor[k],smooth(0,.88,weight))));
 const b=a.map((v,k)=>v+along*d[k]+radius*pole[k]);
 const flat=bone(identity,...p,-1.49,Math.atan2(nx,nz)+i*.09);
 const palm=blendJoint(w,flat,weight),origin=palm();
 return [limb(a,b),limb(b,p),(x=0,h=0,z=0)=>palm(x,h,z).map((v,k)=>v+p[k]-origin[k])]
}

export function groundedLeg(i,socket,p,roll,side=0,tree=null,kneeOut=0){
 let d=p.map((v,k)=>v-socket[k]),len=hyp(...d)||1;
 d=d.map(v=>v/len);
 const easeReach=smooth(.025,.15,p[1]-st.y-.093)*(1-(st.climb?.weight||0));
 let span=mix(min(1.0445,len),len<.998?len:.998+.0465*(1-Math.exp(-((len-.998)/.0465))),easeReach);
 let tip=socket.map((v,k)=>v+span*d[k]);
 if(tree&&span<len){
  // Recheck the actual reachable endpoint when the knee extends fully.
  let rise=footing(tree,tip[0],tip[2],st.face+i*(.085+.261*readyPose())).h;
  if((tree===pond||rise>0)&&tip[1]<rise+.10){
   tip[1]=rise+.10;
   d=tip.map((v,k)=>v-socket[k]);span=hyp(...d)||1;d=d.map(v=>v/span);
   if(span>1.0445){span=1.0445;tip=socket.map((v,k)=>v+span*d[k])}
  }
 }
 let a=st.face+i*(.09+.16*readyPose()+kneeOut),forward=d[0]*sin(a)+d[2]*cos(a);
 let scale=Math.sqrt(max(0,.5225**2-.25*span*span))/(hyp(d[1],forward)||1);
 let knee=[-d[1]*sin(a),forward,-d[1]*cos(a)].map((v,k)=>(socket[k]+tip[k])*.5+v*scale);
 return [limb(socket,knee),limb(knee,tip),bone(identity,...tip,roll,st.face+i*(.085+.261*readyPose()),side)]
}

export function hat(id){return id===HOOD||id===IRON}

export function wornIn(slot){
 if(slot===0)return st.headwear;
 for(const id of worn)if(outfitSlot(id)===slot)return id;
 return null
}

export function helmAvailable(){return st.headwear!==IRON&&!items.some(s=>s?.[0]===IRON)&&!chestItems.some(s=>s?.[0]===IRON)}

export function onTable(){return !st.armed&&!items.some(s=>s?.[0]===SWORD)}

export function cancelCombo(){
 st.attackStart=-5;st.buffered=0;st.move=0;st.previous=null
}

export function beginStrike(index){
 const pose=strokePose();
 st.previous=pose.weight>.001?pose:null;
 st.move=index;st.attackStart=st.time
}

export function attack(){
 if(st.bagOpen||st.climb)return;
 let elapsed=st.time-st.attackStart,info=moves[st.move];
 if(elapsed>=info.window){st.buffered=0;beginStrike(0);return}
 if(st.move===2)return;
 // Each physical press buys one follow-up. Buffer fast taps through the cut.
 if(elapsed>=info.link)beginStrike(st.move+1);
 else st.buffered=min(2-st.move,st.buffered+1)
}

export function strokePose(){
 const t=st.time-st.attackStart,{wind,travel,end}=moves[st.move];
 if(st.climb||t<0||t>=end)return relaxed;
 const back=st.move===1,fin=st.move===2,dir=back?-1:1;
 const edge=wind+travel,release=smooth(edge+(fin?.099:.073),end,t);
 const prep=smooth(0,fin?.168:wind,t),weight=mix(st.previous?.weight||0,1,prep)*(1-release);
 // Unwind from the ground up. Lead with the hips, whip the blade through
 // the centre, then let the wrist carry past the shoulder.
 const phase=cl((t-wind)/travel),cut=.28*phase+.72*smooth(.055,.945,phase);
 const hips=smooth(wind-.065,edge-.035,t),chest=smooth(wind-.039,edge-.019,t);
 const arm=smooth(wind-.019,edge+.006,t);
 const tail=smooth(edge-.012,edge+.065,t),settle=smooth(edge+.045,end-.045,t);
 const side=dir*(2*arm-1+.085*tail-.22*settle);
 const drive=smooth(wind-.044,edge+.01,t),snap=sin(pi*arm);
 const high=smooth(wind-.008,edge+.026,t);
 const coil=fin?smooth(.12,.235,t)*(1-smooth(wind,edge-.036,t)):0;
 // The rear leg loads first. The lead foot lands just before the wrist
 // accelerates, keeping the foot steady throughout the cutting arc.
 const plant=fin?smooth(.134,.265,t):0;
 const pushOff=fin?smooth(.186,.346,t):0;
 const unwind=fin?smooth(.244,.421,t):0;
 const recover=fin?smooth(.432,.61,t):0;
 const resetFoot=fin?smooth(.517,.704,t):0;
 const lunging=fin?cl(1-st.speed*.8)*(1-st.air):0;
 let pose={
  stride:.292*(plant-resetFoot),
  toe:.099*(sin(pi*plant)+.81*sin(pi*resetFoot)),
  extend:fin?(.198+.094*snap)*(1-release):0,
  weight,charge:fin?smooth(.142,.246,t)*(1-smooth(wind,edge,t)):0,stage:t>=wind&&t<edge?st.move+1:0,cut,side,
  yaw:dir*(mix(fin?-1.56:back?-1.79:-1.62,fin?1.41:back?1.76:1.61,cut)+.15*tail-.49*settle),
  elev:fin?mix(-.535,.815,cut)+.17*tail-.47*settle:back?-.084+.047*snap+.068*tail:mix(.39,-.35,cut)+.067*snap+.15*settle,
  height:fin?mix(.812,1.985,high)+.06*tail-.167*settle:back?1.04-.09*snap-.05*tail:mix(1.69,1.045,arm)+.095*snap-.048*tail,
  load:fin?.92:back?.29:.48,
  twist:-.15*coil+dir*((2*chest-1)*(fin?1.018:back?1.02:.87)+.09*tail-.21*settle),
  hips:fin?-.52+1.135*smooth(.176,.359,t)-.13*recover:dir*(2*hips-1)*.32,
  shift:fin?-.136+.291*pushOff-.054*recover:dir*(2*hips-1)*.11,
  drop:fin?.276+.123*coil-.212*unwind+.075*recover:back?.221+.032*drive+.062*snap:.094+.126*drive-.055*settle,
  lean:fin?.426+.098*coil-.603*unwind+.22*recover:back?.29-.05*drive:.061+.271*drive-.14*settle,
  roll:fin?.278+.109*coil-.538*drive+.106*recover:back?-.11+.225*drive:dir*(.139-.32*chest),
  drive:fin?.018-.107*coil+.219*pushOff+lunging*(.233*pushOff-.158*recover):back?.196-.11*drive:.012+.202*drive+.028*snap,
  step:.215,lift:fin?.151*pushOff-.077*recover:back?.062*(1-drive):.067*drive,
  pivot:dir*(2*hips-1)*(fin?.41:.205),
  offArm:fin?mix(-1.165,1.065,smooth(.222,.39,t))-.29*recover:mix(-.95,.86,.5+.46*side)
 };
 for(let key of ['twist','shift','drop','lean','roll','drive','step','lift','offArm','pivot','hips']){
  pose[key]=mix(st.previous?.[key]||0,pose[key],prep)*(1-release)
 }
 pose.plant=mix(st.previous?.plant||0,1,smooth(.015,fin?.174:wind+.018,t))*(1-smooth(end-.135,end,t));
 if(st.previous&&prep<1)for(let key of ['side','yaw','elev','height','load']){
  pose[key]=mix(st.previous[key],pose[key],prep)
 }
 return pose
}

export function strikeGrip(h,shoulder){
 const pivot=bone(identity,st.x,st.y,st.z,0,st.face);
 const arm=bone(pivot,.118,0,h.drive*.53,0,h.side*1.117);
 const hand=bone(arm,0,h.height,.636+.224*(1-h.side*h.side)+h.extend,0,h.yaw-h.side*1.117);
 const grip=bone(hand,0,0,0,pi/2-h.elev);
 return limitGrip(grip,shoulder||poseBones(h).spine(.238,.25,0))
}

export function limitGrip(grip,shoulder){
 const p=grip(0,-.009,-.077),d=p.map((v,k)=>v-shoulder[k]);
 const length=hyp(...d)||1;
 if(length<=.684&&length>=.19)return grip;
 const k=cl(length,.19,.684)/length-1;
 return (...args)=>grip(...args).map((v,i)=>v+k*d[i])
}

export function fightingArm(s,e,w,h){
 let ready=bone(w,0,-.077,.009,pi/2);
 if(!h.weight)return [s,e,w,ready];
 let grip=limitGrip(blendJoint(ready,strikeGrip(h,s()),h.weight),s());
 let a=s(),tip=grip(0,-.009,-.077),delta=tip.map((v,k)=>v-a[k]),d=hyp(...delta)||1;
 // Keep the elbow bent and outside the ribs. The shoulder follows the reach.
 let axis=delta.map(v=>v/d),len=cl(d,.19,.684);
 a=a.map((v,k)=>v+axis[k]*(d-len));
 let pole=[cos(st.face),-.85,-sin(st.face)].map((v,k)=>mix(e()[k]-a[k],v,h.weight)),dot=pole.reduce((n,v,k)=>n+v*axis[k],0);
 pole=pole.map((v,k)=>v-dot*axis[k]);
 let along=(len*len+.365**2-.323**2)/(2*len),bend=Math.sqrt(max(0,.365**2-along**2))/(hyp(...pole)||1);
 let joint=a.map((v,k)=>v+axis[k]*along+pole[k]*bend);
 let palm=bone(grip,0,-.009,-.077,-pi/2);
 let wrist=palm;
 return [limb(a,joint),limb(joint,wrist()),wrist,grip]
}

export function sampleCut(){
 if(st.climb){cancelCombo();slashes.length=0;st.apexFired=-1;return}
 if(st.buffered&&st.move<2&&st.time-st.attackStart>=moves[st.move].link){
  st.buffered--;beginStrike(st.move+1)
 }
 while(slashes.length&&st.time-slashes[0].time>(slashes[0].power?.22:.155))slashes.shift();
 if(st.time-st.attackStart>=moves[st.move].end)return;
 let h=strokePose();if(!h.stage)return;
 let grip=strikeGrip(h),power=h.stage===3,span=st.armed?1.24:.094;
 let base=grip(0,span-(st.armed?(power?.82:.61):.16),0),tip=grip(0,span,0);
 slashes.push({time: st.time,id:st.attackStart+h.stage,power,cut:h.cut,base,tip});
 if(st.armed&&h.cut>=.46&&st.apexFired!==st.attackStart+h.stage){
  st.apexFired=st.attackStart+h.stage;
  let n=power?7:3;
  for(let i=0;i<n;i++){
   let a=st.face+(i-(n-1)/2)*.38,r=(power?1.65:1.05)+Math.random()*.8;
   st.sparks.push({x:tip[0],y:tip[1],z:tip[2],dx:r*sin(a),dz:r*cos(a),dy:.35+Math.random()*.75,start:st.time,life:.16+.12*Math.random()})
  }
 }
}

export function ribbon(canvas=false){
 function point(q,t){
  let life=q.power?.22:.155;
  let f=cl(1-(st.time-q.time)/life);
  let strength=smooth(0,.62,f)*smooth(0,.08,q.cut)*(1-smooth(.86,1,q.cut));
  let u=1-(1-t)*(.28+.72*f)*(.18+.82*sin(pi*q.cut)**.6);
  let p=q.tip.map((v,k)=>mix(q.base[k],v,u));
  return {p,a:strength*(q.power?1.08:.92),edge:t,hot:q.power?1:0}
 }
 function emit(q){
  for(let v of q.p)mesh[st.cursor++]=v;
  mesh[st.cursor++]=q.a;mesh[st.cursor++]=q.edge;mesh[st.cursor++]=q.hot
 }
 for(let i=1;i<slashes.length;i++){
  let a=slashes[i-1],b=slashes[i];if(a.id!==b.id)continue;
  let bands=a.power?[[.02,.10],[.18,.56],[.56,.86],[.86,1.01],[1.05,1.10]]:[[.02,.08],[.16,.55],[.55,.84],[.84,1],[1.055,1.09]];
  for(let [l,r] of bands){
   let A=point(a,l),B=point(a,r),C=point(b,r),D=point(b,l);
   if(canvas){
    let pts=[A,B,C,D].map(q=>P(...q.p));
    if(pts.every(q=>q[3]>.12))poly(pts,'rgba('+(a.power?'255,223,151':'184,244,255')+','+cl(B.a*(l<.2?.36:l<.6?.74:.98))+')')
   }else for(let q of [A,B,C,A,C,D])emit(q)
  }
 }
}

export function leapPose(hit){
 if(st.climb||st.time-st.vaultStart>2.6)return {w:0,dip:0,sink:0,open:0,fold:0,drive:0,float:0,drop:0,side:0};
 if(!st.vaultStyle)return {w:0,dip:0,sink:0,open:0,fold:0,drive:0,float:0,drop:0,side:0};
 const age=st.time-st.vaultStart, landed=st.vaultEnd>=st.vaultStart, recovery=landed?st.time-st.vaultEnd:0;
 const pre=st.windup>0, t=pre?cl(age/st.prep):1, elapsed=pre?0:st.time-st.flight;
 const rise=smooth(.64,1,t)*.44+.56*smooth(0,.112,elapsed);
 const drop=landed?1:pre||st.vy>=0?0:smooth(.4,10.6,-st.vy);
 const sink=smooth(0,.121,recovery)*(1-smooth(.175,.59,recovery));
 const dip=smooth(0,.65,t)*(1-smooth(.65,1,t));
 const fold=smooth(.018,.275,elapsed)*(1-smooth(.19,1,drop));
 const open=smooth(.0,.74,drop)*(1-smooth(0,.27,recovery));
 const float=rise*(1-smooth(0,.40,recovery));
 const w=st.vaultStyle*(1-hit.weight)*(1-smooth(.08,.76,st.rimReach))*smooth(0,.072,age)*(1-smooth(.31,.63,recovery))*(1-smooth(.025,.22,recovery)*st.speed);
 return {w,dip,sink,open,fold,drive:rise*(1-smooth(.04,.22,elapsed)),float,drop,side:st.jumpSide};
}

export function poseBones(hit){
 const tree=st.climb?null:nearby(st.x,st.z);
 let settle=0;
 if((tree||hillHeight(st.x,st.z)>.005)&&st.ground&&st.y<T+hillHeight(st.x,st.z)){
  let low=Infinity;
  for(let i of [-1,1]){
   let h=footing(tree,st.x+i*.189*cos(st.face),st.z-i*.189*sin(st.face),st.face+i*.346).h;
   low=min(low,h)
  }
  settle=cl(low-st.y,-.34,.16)*(1-smooth(.01,.36,st.speed))
 }
 const leap=leapPose(hit),lw=leap.w;
 const lookDown=st.climb?.lookDown||0,lookAcross=st.climb?.lookAcross||0,load=st.climb?.catchLoad||0,pressUp=st.climb?.press||0,twist=st.climb?.twist||0,ready=readyPose(),stanceWeight=ready*(1-hit.weight),settleSide=stanceWeight*(.011*sin(st.time*.86)+.004*sin(st.time*1.54)),shift=twist*.18+st.idle.balance.x+settleSide,pull=st.climb?.fold||0,up=st.climb?.weight||0,push=st.drive*(1-st.air)*(1-st.brace),run=st.speed*(1-st.air)*(1-up),swing=sin(st.phase-.1)*run,breath=mix(sin(st.time*2.65),st.idle.breath,ready),bend=st.land*.275+st.loadJump*.125*(1-.62*st.chain)+st.brace*.215-st.launch*.064,
 bob=mix(.013,-.058*run,smooth(.32,.68,st.speed))*cos(st.phase*2-.15)*(1-st.brace)*(1-st.air)*(1-up),normalHip=mix(1.043+.025*(1-smooth(.19,.68,st.speed))*(1-st.air)-.052*push+bob+.009*breath-.055*st.air-.09*st.tuck,1.12+.002*breath-.26*abs(st.idle.balance.x)-.006*st.idle.shoulders.x,ready)-bend,
 hip=st.climb?mix(normalHip,st.climb.height-st.y,up):mix(normalHip,1.108-.303*leap.dip-.42*leap.sink-.094*leap.fold,lw)+settle-hit.drop-.062*st.flinch-.133*st.rebound,
 pelvicPitch=.041*stanceWeight+.142*push-.055*st.brace,coast=st.brace*(.15-.24*smooth(.04,.24,st.stopAge))*cl(st.brakeSpeed/6.4),root=bone(identity,st.x,st.y,st.z,0,st.face),pelvis=bone(root,hit.shift+shift+.017*run*cos(st.phase-.23)+.114*st.bank,hip-.061*st.bank*st.bank,coast-lw*(.179*leap.dip+.231*leap.sink)+hit.drive*(1-.55*run)-.068*st.flinch,pelvicPitch,hit.hips+.083*swing-.35*twist+st.idle.hips.x+.82*settleSide,.48*settleSide+.44*st.idle.balance.x-.115*st.bank-.022*run*cos(st.phase)+.004*ready*sin(st.time*1.54-.4)+.018*sin(st.time*1.7)*(1-run)*(1-ready)),
 baseTilt=hit.lean+.045+ready*(-.036-.016*breath)+.034*st.idle.shoulders.x+.018*run*sin(st.phase*2-.3)+.14*st.tuck+(.171*st.lean+.032*st.lean*st.lean+.363*st.drive*(1-.91*st.lean))*(1-.96*st.brace)*(1-.54*st.air)-(.17+.23*smooth(.035,.205,st.stopAge))*st.brace+.237*st.land+.13*st.loadJump-.086*st.air*cl(-st.vy/7),
 tilt=st.climb?mix(baseTilt,.265+.335*pull+.312*load+.37*pressUp+.052*sin(pi*st.climb.t),up):mix(baseTilt,.038+.37*leap.dip+.17*leap.fold+.50*leap.sink,lw)-.29*st.flinch+.14*st.rebound,
 waist=bone(pelvis,0,0,0,tilt*.58-pelvicPitch+.062*stanceWeight,-.079*swing,-.225*st.bank-.055*st.turn),
 spine=bone(waist,0,.246,0,tilt*.42-.097*stanceWeight,hit.twist-hit.hips-.95*settleSide+st.chestLook.x+twist+.009*ready*sin(st.time*1.38)-.103*sin(st.armPhase-.07)*st.armWeight+.12*st.turn,hit.roll-lw*leap.side*(.116*leap.fold+.32*leap.sink)-.87*settleSide-.092*st.chestLook.x-.39*st.idle.balance.x+.072*st.flinch-.045*st.turn-.275*st.bank+.54*twist+.026*run*cos(st.phase-.38)),
 skullPivot=bone(spine,0,.478+.006*breath-.014*st.idle.shoulders.x,.012*stanceWeight+.018*run,st.idle.chin.x+lw*(.22*leap.sink-.072*leap.fold)+.068*stanceWeight-tilt*.68-.19*st.flinch+.11*st.rebound+st.nod.x*(1-up)+lookDown-.15*pressUp-.073*abs(st.gaze.x)+ready*(.011*sin(st.time*2.15)-.011)+.05*st.air*cl(-st.vy/6),-.65*hit.twist+st.gaze.x+lookAcross-.57*twist+.094*swing+.24*st.turn+.045*sin(st.time*1.4)*(1-st.speed)*(1-ready),.055*st.turn+.19*st.bank-.165*st.headRoll.x-.085*st.gaze.x-.108*st.idle.roll.x-.18*lookAcross+.059*st.tuck),
 neck=bone(skullPivot,0,-.136,0);
 return {leap,tree,lookDown,lookAcross,load,pressUp,twist,ready,shift,pull,up,push,run,swing,breath,bend,hip,root,pelvis,waist,spine,neck,tilt}
}

export function avatar(){
 firelight();if(cottageView().some(o=>o.tag==="stove"))firelight(stove,.287);
 if(hyp(st.cx-hut.x,st.cz-hut.z)<36)cottageChest();
 displaySword();
 if(helmAvailable())ironHelm(helmStand(),st.closest===fungi.length+1);
 const hit=strokePose(),{leap,tree,lookDown,lookAcross,load,pressUp,twist,ready,shift,pull,up,push,run,swing,breath,bend,hip,root,pelvis,waist,spine,neck,tilt}=poseBones(hit);
 const armsAt=[],elbowsAt=[],wristsAt=[];
 const thighs=[];
 for(let i of [-1,1]){
 // Solve the thigh and shin together, keeping the support foot low.
 let gait=stridePose(i),pin=st.soles[i>0?1:0],kick=cl((st.vy+8)/15),plant=smooth(.015,.78,st.brace)*(1-st.air);
 let zLocal=mix(gait.z*(1-st.air)+st.air*(i===st.jumpSide?.18+.19*kick:-.22-.34*kick)+st.tuck*.045,i*st.lead*.354+.132-.075*smooth(.13,.34,st.stopAge),plant);
 const nearLip=cl(st.rimReach+((st.climb?.high)?st.climb.weight:0));
 zLocal-=nearLip*(i===st.jumpSide?.18:.03);
 let xLocal=mix(gait.side,i*.177,cl(plant+st.air)),weight=(1-st.air)*(1-plant)*(1-up);
 let footY=.093+gait.height*weight+st.air*(i===st.jumpSide?.105+.22*kick:.09+.19*kick)+st.tuck*(i===st.jumpSide?.24:.14);
 footY-=.11*nearLip*st.air;
 let stance=(1-st.speed)*(1-st.air),spread=hit.plant*stance;
 let plantLift=i>0?.085*sin(pi*hit.plant)+hit.toe:hit.lift;
 const {w,dip,sink,open,fold,drive:liftOff,float:aloft,drop}=leap, wide=i===leap.side;
 const spreadKnee=w*((wide?.50:.12)*fold+.31*dip+(wide?.56:.19)*sink);
 const toes=fold*(wide?.97:.79)+liftOff*.38;
 xLocal=mix(xLocal,i*(.173-.112*fold+.017*sink),w);
 zLocal=mix(zLocal,(wide?-.024:.048)+fold*(wide?.234:.115)+sink*(wide?-.06:.088),w);
 footY=mix(footY,.093+fold*(wide?.474:.463)+liftOff*.088,w);
 let ankleGoal=root(xLocal+i*.128*spread,footY+plantLift*stance,zLocal+(i>0?.32+hit.stride:-.128)*spread);
 ankleGoal[0]+=pin.dx*weight;ankleGoal[2]+=pin.dz*weight;
 let socket=pelvis(i*.106,0,0);
 let roll=gait.angle*weight+st.air*(i===st.jumpSide?.14:.67),side=0;
 roll=mix(roll,toes,w);
 if((tree||hillHeight(st.x,st.z)>.005)&&st.y<T+hillHeight(st.x,st.z)&&!st.climb)[roll,side]=adjustBoot(tree,ankleGoal,st.face+i*(.085+.261*ready),roll,gait,pin,footY);
 let [upper,lower,ankle]=groundedLeg(i,socket,ankleGoal,roll,side,tree,spreadKnee);
 if(tree&&st.y<1.5+hillHeight(st.x,st.z)){
  // A bent knee can carry the lower shin into a steeper neighbouring ridge.
  // Test the shin's swept radius, then re-solve both bones from the hip.
  for(let attempt=0;attempt<5;attempt++){
   let lift=0;
   for(let j=0;j<=12;j++){
    let t=j/12,p=lower(0,-.54*t,0),r=t>.62?.079:.085;
    for(let m=0;m<9;m++){
     let h=m===8?wood(tree,p[0],p[2]):wood(tree,p[0]+r*cos(m*pi/4),p[2]+r*sin(m*pi/4));
     if(tree===pond||h>0)lift=max(lift,(h+.046-p[1])/max(t,.36))
    }
   }
   if(tree.log||tree===pond){
    for(let [h,w,r,u=0,v=0] of shoeProfile)for(let j=0;j<16;j++){
     let a=j*pi/8,p=ankle(u+w*sin(a),h,v+r*cos(a));
     let bark=wood(tree,p[0],p[2]);
     if(tree===pond||bark>0)lift=max(lift,bark+.005-p[1])
    }
   }
   if(lift<.0001)break;
   ankleGoal[1]=max(ankleGoal[1],ankle()[1])+min(.18,lift+.009);
   [upper,lower,ankle]=groundedLeg(i,socket,ankleGoal,roll,side,tree,spreadKnee)
  }
 }
 if(st.climb)[upper,lower,ankle]=solveLeg(i,socket,upper,lower,ankle);
 if(stance>0&&hit.plant&&!tree&&!st.climb){
  let heel=i<0?hit.lift*stance:0;
  ankle=bone(ankle,0,0,0,heel*4.25,stance*(hit.pivot*.64+i*.215*hit.plant))
 }
 thighs[i+1]=upper;
 prints.set(ankle(0,-.086,.058),i>0?3:0);
 flexSkin(upper,lower,ankle,legForm,[pelvis(i*.044,-.045,0),.94-.38*max(st.air,up),-.182,-.048,.5]);
 if(worn.has(BREECHES)){
  flexSkin(upper,lower,ankle,trouserForm,null);
  const knot=lower(i*.087,-.156,.012);
  orb(bone(identity,...knot),.010,.009,.009,0xdcc08f,6);
  for(const s of [-1,1]){
   const mid=lower(i*(.097+.006*s),-.190+.004*s,.012+s*.013);
   const tip=lower(i*(.104+.011*s),-.226+.006*s,.009+s*.021);
   cord(knot,mid,.0042,0xdcc08f);
   cord(mid,tip,.0033,0xc4a471);
  }
 }else if(worn.has(IRON_LEGS)){
  flexSkin(upper,lower,ankle,ironLegForm,null);
  ironKneeGuard(upper,lower,ankle)
 }
 if(worn.has(BOOTS))travelerBoot(ankle,lower);
 else if(worn.has(IRON_BOOTS))ironBoot(ankle,lower,i);
 else skin(ankle,shoeProfile.map(([h,w,d,u,z])=>[h,w,d,z]),16);
 // Set the elbow wide and just behind the rib cage. The lower arm
 // falls back toward vertical so the hands hang free of the thighs.
 let lift=shoulderLift(i),lag=st.idle.follow.x,dragArm=i*.082*st.chestLook.x;
 const phaseLag=st.idle.phase-.52+i*.19,carry=ready*(1-hit.weight);
 const restSpread=.261+.011*breath+.054*lag-.024*i*st.idle.roll.x;
 const restPitch=.166+.017*sin(phaseLag)+.064*lag-dragArm;
 const restCurl=.34+.023*sin(phaseLag-.51)+.125*lag;
 // Match acceleration on this frame, even before the arm springs catch up.
 const driveArm=cl(st.drive*(1-st.air))*(1-ready)*(1-up);
 const counter=cl(tilt,-.27,.71)*(1-.86*up)*(1-hit.weight)*.94;
 const runPitch=cl(st.arms[i>0?1:0].pitch.x-counter-driveArm*(.055+i*.21*cos(st.phase-.38)),-2.71,1.48);
 const bendArm=cl(st.arms[i>0?1:0].curl.x+.34*driveArm,.22,1.87);
 let j=st.arms[i>0?1:0],
 shoulder=bone(spine,i*(.205+.034*load+.011*ready),.25+.074*st.flinch-.04*load+.025*pressUp+lift+.019*i*cos(st.armPhase)*run+.028*st.tuck,-.017*carry,
   mix(runPitch,restPitch,ready),-i*(.11-.043*ready),i*(mix(j.spread.x,restSpread,ready)+.66*st.flinch+.09*st.rebound)),
 elbow=bone(shoulder,0,-.365,0,-.58*st.flinch-mix(bendArm,restCurl,ready),-i*.11*run,-i*(.082+.055*run+.077*ready)),
 wrist=bone(elbow,0,-.323,0,mix(j.hand.x,.064+.023*sin(phaseLag-.81)-.064*lag,ready),-i*(.19+.15*ready),-i*.149*ready);
 if(w&&!(st.armed&&i===1)){
  // Open both elbows through the tuck, extend for balance, then
  // sweep one hand low as the hips absorb the landing.
  const arc=.24+.33*dip+aloft*(wide?.61:.76)+open*(wide?.64:.46)+sink*(wide?.24:.53);
  const pump=.14+.17*dip-.93*liftOff-.37*fold-.24*sink;
  const curl=.32+1.18*liftOff+fold*(wide?.82:.78)-.21*open;
  shoulder=bone(spine,i*(.205+.011*ready),.25+lift+.027*fold,-.017*carry,
   mix(mix(runPitch,restPitch,ready),pump-tilt*.73,w),mix(-i*(.11-.043*ready),-i*.13,w),
   i*mix(mix(j.spread.x,restSpread,ready),arc,w));
  elbow=bone(shoulder,0,-.365,0,-mix(mix(bendArm,restCurl,ready),curl,w),-i*.11*run,
    -i*mix(.082+.055*run+.077*ready,.15+.31*fold+.17*liftOff+.04*sink,w));
  wrist=bone(elbow,0,-.323,0,mix(j.hand.x,.19+.21*fold,w),-i*.22,-i*(.1+.23*open));
 }
 if(i<0&&hit.weight){
  let w=hit.weight;
  shoulder=blendJoint(shoulder,bone(spine,-.238,.25,0,hit.offArm,.11,-(.66+.19*hit.side)),w);
  elbow=bone(shoulder,0,-.365,0,-mix(mix(bendArm,restCurl,ready),.82-.44*hit.side,w),mix(.11*run,.18,w),mix(.082+.055*run+.077*ready,.12,w));
  wrist=bone(elbow,0,-.323,0,(1-w)*mix(j.hand.x,.064+.023*sin(phaseLag-.81)-.064*lag,ready),mix(.19+.15*ready,.13,w),.149*ready*(1-w))
 }
 if(i===1&&!st.climb&&(st.armed||hit.weight>0)){
  if(st.armed){
   const swing=mix(runPitch,.11+.036*breath,ready);
   shoulder=bone(spine,.238,.25+.074*st.flinch+lift,0,.1+.38*swing-.48*counter+.064*lag-dragArm,.17,.29+.055*run+.54*st.flinch);
   elbow=bone(shoulder,0,-.365,0,-.45-.32*run-.035*breath-.43*st.flinch,0,-.075);
   wrist=bone(elbow,0,-.323,0,.06-.12*swing-.22*run,.1)
  }
  let gripJoint;
  [shoulder,elbow,wrist,gripJoint]=fightingArm(shoulder,elbow,wrist,hit);
  if(st.armed){
   const blade=bone(gripJoint,0,0,0,0,mix(.96,.12+.67*hit.load,hit.weight));
   woodenSword(blade,hit.charge>.42);
   if(hit.charge>0){
    // A small glint runs up the bevel as the last cut loads.
    const shimmer=hit.charge,along=.25+.89*shimmer;
    const flash=bone(identity,...blade(0,along,0),0,st.yaw,.35+.62*shimmer);
    for(let j=0;j<4;j++){
     const ray=bone(flash,0,0,0,0,0,j*pi/2),w=.033*shimmer;
     quad(ray(-w,0,0),ray(0,(j%2?.15:.24)*shimmer,0),ray(w,0,0),ray(0,0,0),0xfff4b1)
    }
   }
  }

 }
 if(strength(i)>0)[shoulder,elbow,wrist]=plantArm(i,shoulder,elbow,wrist);
 armsAt[i+1]=shoulder;elbowsAt[i+1]=elbow;wristsAt[i+1]=wrist;
 if(worn.has(TUNIC))travelerSleeve(shoulder);
 if(worn.has(IRON_CHEST))ironPauldron(shoulder,elbow,spine,i);
 if(worn.has(IRON_BRACERS))ironBracer(elbow,wrist,i);
 flexSkin(shoulder,elbow,wrist,armForm,[spine(i*.132,.206+lift,0),.94-.4*up,-.125,-.009,1.16]);
 wandererHand(wrist,i,i>0&&st.armed?1:max(hit.weight,run*.89,carry*(.078+.017*sin(phaseLag-1))),strength(i))
 }
 torso(pelvis,waist,spine,neck,hit.weight,thighs);
 wandererHead(neck);
 if(st.headwear===IRON)ironHelm((x=0,h=0,z=0)=>neck(x*.667,.249+(h-.234)*.754,z*.705+.006));
 if(st.headwear===HOOD){linenHood(neck,spine,armsAt,elbowsAt,wristsAt,pelvis,thighs)}
}

export function mantle(spine,yoke,yokeTan,tones,cloth,armsAt,elbowsAt,wristsAt,pelvis,thighs){
 const shrugY=.043*st.idle.shoulders.x+.008*st.idle.breath*readyPose();
 let [X,Y,Z]=spine(0,.11+shrugY,-.162),torque=strokePose().twist+st.chestLook.x+st.idle.hips.x;
 const ready=readyPose(),M=32,halfM=M*.5;
 // True spine backward & lateral directions so elbow billows and clearance stay smoothly aligned.
 const spO=spine(),spBack=spine(0,0,-1),spSide=spine(1,0,0);
 const spBX=spBack[0]-spO[0],spBZ=spBack[2]-spO[2],spSX=spSide[0]-spO[0],spSZ=spSide[2]-spO[2];
 // Exact 3D body, skirt-hem, arm/elbow & leg collision capsules.
 const torsoA=spine(0,.22,-.01),torsoB=pelvis(0,-.14,-.01);
 const hipL=pelvis(-.058,-.045,-.005),hipR=pelvis(.058,-.045,-.005);
 const skirtL=pelvis(-.078,-.168,-.008),skirtR=pelvis(.078,-.168,-.008);
 const pouchPt=pelvis(-.186,-.012,.114);
 const armCaps=armsAt?[-1,1].map(i=>[armsAt[i+1](0,.01,0),elbowsAt[i+1](),wristsAt[i+1]()]):[];
 const legCaps=thighs?[thighs[0],thighs[2]].map(j=>[j(0,0,0),j(0,-.5225,0)]):[];
 const shR=worn.has(IRON_CHEST)?.138:worn.has(TUNIC)?.108:.096,trR=(worn.has(BREECHES)||worn.has(IRON_LEGS))?.130:.110;
 // Pass 1: Build the 25x33 cloth sheet with physics-coupled left/right elbow billow waves + wide C1 clearance.
 let grid=[yoke];
 const rowAngle=[],rowDrop=[];
 for(let i=1;i<=24;i++){
  let t=i/24,a=st.face+.57*torque*(1-t)**2+cl(angle(st.clothYaw-st.face),-1.1,1.1)*t*.7+cl(angle(st.trail[i]-st.face),-.95,.95)*t*.3,
   drop=st.fabric[i].x,length=.0432+.0105*st.flow;
  rowAngle[i]=a;rowDrop[i]=drop;
  let v=clothVector(i,a,drop);X+=v[0]*length;Y+=v[1]*length;Z+=v[2]*length;
  const ebL=st.fabric[i].left.x,ebR=st.fabric[i].right.x,waveRamp=smooth(0,.20,t);
  let row=[];
  for(let j=0;j<=M;j++){
   let u=j/halfM-1,au=abs(u);
   // Slender, centered A-line drape framing the arms cleanly, with soft pleats at the back.
   let pleat=cos(4.71*u)+.20*cos(9.42*u),wave=sin(6.2*u-4.8*t+3.8*st.time);
   let halfW=.358+(.108+.016*ready)*t+.014*sin(pi*t)-st.flow*(.018+.048*t);
   let off=u*halfW+t*t*((.065-.048*ready)*sin(st.time*4.1-5.1*t)+.055*sin(st.time*7.0-6.8*t)*st.flow-st.bank*.14);
   // Gently curve the outer flanks forward beside the arms & legs without puffing backward.
   let wrap=-(.122-.064*st.flow)*u*u*(.48+.52*t);
   let fold=(.014+.028*t+.032*t*st.fabric[i].pressure)*wave+.036*(1-u*u)*t*pleat+.042*(1-u*u)+.024*sin(pi*t)+wrap;
   let lift=t*t*(st.fabric[i].pressure*(.084*sin(10*st.time-8*t+4*u)+.095*u*st.fabric[i].side.x)+.044*sin(st.time*6.6-6.8*t+3*u)+.014*pleat+.075*u*st.bank);
   // Crisp pointed front-bottom cape corners hanging cleanly above the folded boot cuffs.
   let cornerTip=-.038*Math.pow(smooth(.70,1,au),1.6)*smooth(.55,1,t)*(1-.55*st.flow);
   let p=[X+off*cos(a)-fold*sin(a),max(.046,Y+lift+cornerTip+fold*sin(drop)*.40),Z-off*sin(a)-fold*cos(a)];
   p[1]=max(p[1],hillHeight(p[0],p[2])+.042);
   if(st.y<1.4+hillHeight(st.x,st.z))p[1]=max(p[1],wood(nearby(st.x,st.z),p[0],p[2])+.028);
   for(let o of boxes)if(p[1]<o.h+.035&&onTop(o,p[0],p[2])){
    if(st.y>=o.h-.06)p[1]=o.h+.035;
    else if(abs(st.x-o.x)-o.b>abs(st.z-o.z)-o.b)p[0]=o.x+Math.sign(st.x-o.x)*(o.b+.025);
    else p[2]=o.z+Math.sign(st.z-o.z)*(o.b+.025)
   }
   // Exact C1 tangent continuation out of the shoulder yoke into the free-draping cape!
   const seam=yoke[j],tanV=yokeTan[j],span=(1.04+.24*st.flow)*t,bSmooth=smooth(0,.44,t);
   for(let k=0;k<3;k++)p[k]=mix(seam[k]+tanV[k]*span,p[k],bSmooth);
   // Physics-coupled elbow billow: smoothly lifts and ripples the struck flank backward & outward!
   const wL=Math.pow(smooth(.28,-.95,u),1.35),wR=Math.pow(smooth(-.28,.95,u),1.35);
   const eb=(wL*ebL+wR*ebR)*waveRamp,ebOut=(wR*ebR-wL*ebL)*waveRamp;
   if(eb>.001){
    p[0]+=spBX*.155*eb+spSX*.044*ebOut;
    p[1]+=.036*eb;
    p[2]+=spBZ*.155*eb+spSZ*.044*ebOut
   }
   // Wide, silky C1 clearance so contact spreads naturally over the cloth before relaxation.
   p=pushCap(p,torsoA,torsoB,.208,.234,spBX*1.1,0,spBZ*1.1,.040);
   if(worn.has(TUNIC)||worn.has(IRON_CHEST)){
    p=pushCap(p,hipL,hipR,.218,.218,spBX*1.1,0,spBZ*1.1,.040);
    p=pushCap(p,skirtL,skirtR,.228,.228,spBX*1.1,0,spBZ*1.1,.042);
    p=pushCap(p,pouchPt,pouchPt,.094,.094,spBX*.9,0,spBZ*.9,.032);
   }
   for(const [S,E,W] of armCaps){
    if(i<=18)p=pushCap(p,S,E,shR,.108,spBX*1.25,.15,spBZ*1.25,.068);
    if(i<=21)p=pushCap(p,E,W,.104,.066,spBX*1.25,.08,spBZ*1.25,.058);
   }
   if(i>=7)for(const [A,B] of legCaps)p=pushCap(p,A,B,trR,trR*.96,spBX*.95,0,spBZ*.95,.040);
   row.push(p)
  }
  grid.push(row)
 }
 // Pass 2: 2 iterations of 2D Laplacian cloth relaxation so elbow/body billows flow like woven linen!
 for(let pass=0;pass<2;pass++){
  const nxt=[grid[0]];
  for(let i=1;i<=24;i++){
   const cur=grid[i],up=grid[i-1],dn=i<24?grid[i+1]:null,outRow=[];
   for(let j=0;j<=M;j++){
    const p=cur[j];
    let s0=0,s1=0,s2=0,wt=0;
    if(j>0){const q=cur[j-1];s0+=q[0];s1+=q[1];s2+=q[2];wt+=1}
    if(j<M){const q=cur[j+1];s0+=q[0];s1+=q[1];s2+=q[2];wt+=1}
    s0+=up[j][0]*.75;s1+=up[j][1]*.75;s2+=up[j][2]*.75;wt+=.75;
    if(dn){s0+=dn[j][0]*.75;s1+=dn[j][1]*.75;s2+=dn[j][2]*.75;wt+=.75}
    const w=(j>0&&j<M&&i<24)?.46:.26;
    outRow.push([mix(p[0],s0/wt,w),mix(p[1],s1/wt,w),mix(p[2],s2/wt,w)])
   }
   nxt.push(outRow)
  }
  grid=nxt
 }
 // Pass 3: Gentle C1 safety clearance guaranteeing zero clipping, then emit outer, lining & stitches!
 let prev=yoke,prevIn=yoke;
 for(let i=1;i<=24;i++){
  const t=i/24,a=rowAngle[i],drop=rowDrop[i],row=[],inRow=[];
  for(let j=0;j<=M;j++){
   const u=j/halfM-1;
   let p=grid[i][j];
   p=pushCap(p,torsoA,torsoB,.205,.230,spBX*1.1,0,spBZ*1.1,.026);
   if(worn.has(TUNIC)||worn.has(IRON_CHEST)){
    p=pushCap(p,hipL,hipR,.214,.214,spBX*1.1,0,spBZ*1.1,.026);
    p=pushCap(p,skirtL,skirtR,.222,.222,spBX*1.1,0,spBZ*1.1,.028);
   }
   for(const [S,E,W] of armCaps){
    if(i<=18)p=pushCap(p,S,E,shR-.006,.094,spBX*1.25,.14,spBZ*1.25,.042);
    if(i<=21)p=pushCap(p,E,W,.090,.060,spBX*1.25,.08,spBZ*1.25,.036);
   }
   if(i>=7)for(const [A,B] of legCaps)p=pushCap(p,A,B,trR-.004,trR*.92,spBX*.95,0,spBZ*.95,.026);
   // Offset outer cape slightly outward from cleared inner lining so NEITHER face can clip!
   let nx=sin(a)*cos(drop)-.34*u*cos(a),ny=-sin(drop),nz=cos(a)*cos(drop)+.34*u*sin(a);
   let nl=hyp(nx,ny,nz)||1,thick=.0055*smooth(0,.18,t);
   const pOut=[p[0]-nx*thick/nl,p[1]-ny*thick/nl,p[2]-nz*thick/nl];
   row.push(pOut);inRow.push(p);
   if(j){
    const light=(w,h)=>.94+.095*cos(4.71*w)+.042*cos(9.42*w+h*2-2*st.time)-.048*h;
    const tone=(k,h)=>mix(tones[k],light(k/halfM-1,h),smooth(0,.28,h));
    const edgeTint=i===24||j===1||j===M?deepLinen:cloth;
    panel(prev[j-1],prev[j],pOut,row[j-1],edgeTint,
      tone(j-1,t-1/24),tone(j,t-1/24),tone(j,t),tone(j-1,t));
    if(i>=2){
     const inShade=(w,h)=>.84+.09*cos(4.71*w)-.06*h;
     panel(prevIn[j-1],prevIn[j],inRow[j],inRow[j-1],capeLining,
       inShade((j-1)/halfM-1,t-1/24),inShade(j/halfM-1,t-1/24),inShade(j/halfM-1,t),inShade((j-1)/halfM-1,t))
    }
    // Crisp dashed cream running-stitch down both vertical borders (outer + inner front).
    if((j===1||j===M-1)&&i%2){
     const sA=prev[j],sB=sA.map((val,k)=>mix(val,pOut[k],.58));
     const oA=[sA[0]-nx*.0022/nl,sA[1]-ny*.0022/nl,sA[2]-nz*.0022/nl];
     const oB=[sB[0]-nx*.0022/nl,sB[1]-ny*.0022/nl,sB[2]-nz*.0022/nl];
     cord(oA,oB,.0028,stitchBright);
     if(i>=2){
      const iA=prevIn[j],iB=iA.map((val,k)=>mix(val,inRow[j][k],.58));
      const fA=[iA[0]+nx*.0022/nl,iA[1]+ny*.0022/nl,iA[2]+nz*.0022/nl];
      const fB=[iB[0]+nx*.0022/nl,iB[1]+ny*.0022/nl,iB[2]+nz*.0022/nl];
      cord(fA,fB,.0026,stitchBright)
     }
    }
    // Crisp dashed cream running-stitch along the entire bottom hem (outer + inner lining).
    if(i===23&&j%2){
     const hA=row[j-1],hB=hA.map((val,k)=>mix(val,pOut[k],.90));
     const oA=[hA[0]-nx*.0022/nl,hA[1]-ny*.0022/nl,hA[2]-nz*.0022/nl];
     const oB=[hB[0]-nx*.0022/nl,hB[1]-ny*.0022/nl,hB[2]-nz*.0022/nl];
     cord(oA,oB,.0028,stitchBright);
     const iA=inRow[j-1],iB=iA.map((val,k)=>mix(val,inRow[j][k],.90));
     const fA=[iA[0]+nx*.0022/nl,iA[1]+ny*.0022/nl,iA[2]+nz*.0022/nl];
     const fB=[iB[0]+nx*.0022/nl,iB[1]+ny*.0022/nl,iB[2]+nz*.0022/nl];
     cord(fA,fB,.0025,stitchBright)
    }
   }
  }
  prev=row;prevIn=inRow
 }
}

export function initPlayer() {
 for (const form of [armForm, legForm]) {
  const size = form === armForm ? .985 : 1;
  for (const row of [...form[0], ...form[1]]) row[1] *= size;
  form[4] *= size;
 }
 reset();
}
