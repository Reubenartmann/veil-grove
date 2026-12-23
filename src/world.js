// src/world.js - Terrain, paths, sheep paddock, willow pond, Foxglove Cottage, hearth fire, wind, trees, and roots.
import { canvasRock, fieldstone, loft, logHeight, logs, nearestLog, poolLogs, quad, ridge, rockRadius, rocks, stoneLevel, vertex } from './objects.js';
import { P, line, oval, poly } from './renderer.js';
import { abs, bone, boughs, buds, cl, cos, crowns, currentAir, fallen, hyp, identity, joint, max, mesh, min, mix, pi, pollen, rnd, seedAir, sin, smooth, spring, st, treeX, treeZ, twigs, willowArms, willowFalls, willowIdx, willowTips, wind } from './state.js';

export const pen = {x:5.2,z:-5.8,a:-0.44,c:cos(-0.44),s:sin(-0.44),hw:4.35,hd:2.65,gate:1.05,h:.96};

export const gatePt = penWorld(0,pen.hd+.25);

export const pathSegs = [
 [[-8.2,-.5],[-4.0,1.8]],[[-4.0,1.8],[.4,3.2]],
 [[-2.4,8.3],[-1.1,5.6]],[[-1.1,5.6],[.4,3.2]],
 [gatePt,[7.2,.4]],[[7.2,.4],[7.2,3.8]],
 [[.4,3.2],[7.2,3.8]],[[7.2,3.8],[13.4,7.4]],
 [[13.4,7.4],[19.4,12.2]],[[19.4,12.2],[25.6,18.0]],[[25.6,18.0],[32.4,24.8]],
 [[32.4, 24.8], [37.6, 24]], [[37.6, 24], [40.1, 24.9]], [[40.1, 24.9], [43.25, 24.15]], [[43.25, 24.15], [46.3, 21]], [[46.3, 21], [50.6, 18.35]], [[50.6, 18.35], [55.4, 16.7]], [[55.4, 16.7], [60, 16.95]], [[60, 16.95], [65, 16.2]], [[65, 16.2], [70, 13.3]], [[40.1, 24.9], [42, 26.9]], [[42, 26.9], [43.8, 30]], [[43.8, 30], [46.7, 31.5]], [[46.7, 31.5], [48.45, 32]]
];

export const hearth = {x:-13.2,z:1.6};

export const outdoorFire = hearth;

export const grove = [
 [-24.2,-4.6,0.4,1.04],
 [-22.2,-15.8,2.15,1.0],
 [-21.8,7.4,-1.1,0.98],
 [-11.4,-18.8,1.45,1.05],
 [2.0,-20.2,-0.75,1.02],
 [14.8,-16.8,2.65,1.0],
 [21.2,-4.4,0.9,1.04],
 [26.8,5.8,-2.1,0.98],
 [33.4,14.8,1.25,0.96],
 [-2.2,25.2,-0.45,1.02],
 [13.8,27.4,2.3,1.02],
 [24.4,28.6,-1.55,0.96],
 [-14.8,20.6,2.35,0.56],
 [-23.8,19.4,0.8,0.8],
 [18.4,19.8,-0.95,0.62],
 [34.4,31.6,1.7,0.92],
 [20.6,-11.8,0.2,0.68],
 [-13.2,29.8,1.5,0.68],
 [-16.8,-10.2,0.35,0.16],
 [13.6,-5.4,1.85,0.15],
 [1.2,16.4,-1.2,0.16],
 [19.8,6.0,2.4,0.15],
 [-33.6,-10.6,1.8,1.06],
 [-5.2,-30.2,0.55,1.08],
 [31.2,-14.2,-1.35,1.05],
 [-29.8,12.6,2.4,1.04],
 [35.9, 18.3, 2, 0.53], [39.9, 18, -1, 0.77], [39, 29.8, 1.6, 0.51], [42.8, 19.9, 1, 0.43], [47.25, 25.26, 0.35, 0.62], [41.5, 34.3, -1.7, 0.69], [44.5, 37.9, 1.2, 0.74], [48.7, 41.6, 2.5, 0.86], [56.8, 41.6, 1.4, 0.73], [62, 35.7, -1, 0.89], [61.7, 27, 0.3, 0.75], [55.8, 21.4, 2.9, 0.79], [50.8, 22.6, -1, 0.53], [37.8, 27.6, -1, 0.16], [43.2, 33.4, 1, 0.16], [49.15, 23.72, -1, 0.16], [60.1, 38.0, 0.22, 0.16], [63, 43, 1.2, 0.58], [67.5, 38, 2, 0.63], [66.5, 31.2, -1, 0.48], [64, 21.3, 1, 0.57], [60, 23, 0.4, 0.17], [64.8, 34.8, 0.6, 0.17], [60.2, 40, 0.1, 0.16], [54, 44, 1, 0.16], [45.5, 15.5, 1.1, 0.53], [50, 12.7, 2.4, 0.72], [55.8, 11.8, 0.48, 0.63], [62.4, 11.3, 1.9, 0.77], [67.8, 9.1, -1, 0.56], [70.6, 18.4, 0.7, 0.78], [58, 20.1, 1.2, 0.17], [48, 15.5, -1, 0.15], [65, 13.1, 2, 0.15]
];

export const treesAir = grove.map(([x,z,t,size],i)=>({
 x,z,size,phase:i*2.399+seedAir,rate:2.35+1.18*rnd(i+553)+4.5*(1-size),
 drag:.46+.25*rnd(i+141),exposure:.78+.31*rnd(i+20),
 east:joint(.12),north:joint(.01),shed:rnd(i+71),force:.13,dx:1,dz:0
}));

export const shadows = new Float32Array(grove.length*2);

export const ropes = Array.from({length:4},()=>[joint(.13),joint(0)]);

export const trailing = new Float32Array(8);

export const stands = grove.map(([x,z,t,size],idx)=>({
 x,z,t,size,idx,c:cos(t),s:sin(t),
 n:size<.2?49:97,rSpan:size<.2?2.4:9.6*size,
 grid:new Float32Array((size<.2?49:97)**2),
 rootPaths:[],rMax:size<.2?1.2:6.5*size
}));

export const pond = {x:-4.6,z:11.4,rx:4.45,rz:3.3,water:-.062,pool:true};

export const shoreStones = [
 [-4.3,-.62,.80,.63,.56],[-3.69,-.07,.44,.41,.26],[-4.52,.23,.31,.27,.18],
 [-3.16,2.47,.70,.59,.38],[-2.44,2.72,.36,.34,.19],[-2.14,2.84,.23,.18,.12],
 [.61,3.59,.81,.66,.48],[1.4,3.34,.38,.34,.26],[2.97,2.27,.56,.44,.33],
 [4.33,.88,.74,.51,.31],[4.62,.32,.4,.33,.21],[4.81,1.36,.27,.21,.15],
 [2.38,-3.04,.62,.51,.41],[1.8,-3.25,.42,.35,.27],[-2.21,-2.67,.58,.58,.46],
 [-1.84,-2.15,.36,.28,.22],[-.68,-1.13,.55,.52,.18],[.29,-.34,.53,.45,.11],
 [1.25,.29,.48,.42,.14],[2.26,.62,.74,.56,.38],[2.87,.97,.37,.32,.19]
].map(([u,v,w,d,h],i)=>{
 const o={x:pond.x+u,z:pond.z+v,h,walkable:true,wet:true,col:[0x909a95,0x88999d,0xafa695,0x738691][i%4],
 bands:[[1,0],[.91,.42],[.72,.88],[.49,1]],ring:[]};
 for(let n=0;n<9;n++){
  let a=n*2*pi/9+i*.74,k=.95+.085*sin(3*a+4*i);
  o.ring.push([k*w*cos(a),k*d*sin(a)])
 }
 o.extent=max(w,d)*1.04;
 return o
});

export const waterMesh = [];

export const padMap = [];

export const hut = {x:-8.2,z:-4.8,w:3.55,d:3.1,door:0,inside:0};

export const stove = {x:hut.x,z:hut.z-2.37};

export const houseWalls = [[-3.55,0,.11,3.22],[3.55,0,.11,3.22],[0,-3.1,3.55,.12],
 [-2.23,3.1,1.32,.12],[2.23,3.1,1.32,.12],[0,-2.88,.98,.31],[-.79,-2.39,.18,.35],[.79,-2.39,.18,.35]];

export const furnishings = [[-2.71,-.24,.61,.83,1.04],[2.69,2.30,.56,.46,.94],
 [-2.87,-2.24,.45,.45,1.34],[-1.99,-2.39,.373,.373,1.13],[-2.83,1.93,.413,.413,1.24]];

export const houseChest = {u:2.52,v:.96,hw:.54,hd:.32,h:.72,lid:0};

export const cottageParts = [];

export const rootRanges = [];

export function penWorld(u,v){return [pen.x+u*pen.c-v*pen.s,pen.z+u*pen.s+v*pen.c]}

export function penLocal(px,pz){const dx=px-pen.x,dz=pz-pen.z;return [dx*pen.c+dz*pen.s,-dx*pen.s+dz*pen.c]}

export function penDist(px,pz){const [u,v]=penLocal(px,pz);return hyp(max(0,abs(u)-pen.hw),max(0,abs(v)-pen.hd))}

export function inPen(px,pz,margin=.64){const [u,v]=penLocal(px,pz);return abs(u)<pen.hw-margin&&abs(v)<pen.hd-margin}

export function penCollide(old){
 if(old>=pen.h-.02)return;
 let [u,v]=penLocal(st.x,st.z);
 if(abs(u)>pen.hw+1.2||abs(v)>pen.hd+1.2)return;
 const r=.38,segs=[
  [-pen.hw,-pen.hd,pen.hw,-pen.hd],
  [-pen.hw,-pen.hd,-pen.hw,pen.hd],
  [pen.hw,-pen.hd,pen.hw,pen.hd],
  [-pen.hw,pen.hd,-pen.gate,pen.hd],
  [pen.gate,pen.hd,pen.hw,pen.hd]
 ];
 for(const [ax,az,bx,bz] of segs){
  const dx=bx-ax,dz=bz-az,t=cl(((u-ax)*dx+(v-az)*dz)/(dx*dx+dz*dz||1));
  let rx=u-(ax+t*dx),rz=v-(az+t*dz),d=hyp(rx,rz);
  if(d>=r||d<1e-6)continue;
  rx/=d;rz/=d;u+=rx*(r-d);v+=rz*(r-d);
  const nx=rx*pen.c-rz*pen.s,nz=rx*pen.s+rz*pen.c,vn=min(0,st.vx*nx+st.vz*nz);
  st.vx-=vn*nx;st.vz-=vn*nz
 }
 [st.x,st.z]=penWorld(u,v)
}

export function hillHeight(X,Z){
 const along=(X-5.0)*.74+(Z-5.0)*.67,across=-(X-5.0)*.67+(Z-5.0)*.74;
 if(along<=5.0)return 0;
 const rise=3.90*smooth(5.5,28.0,along)*(1-.14*smooth(9.0,24.0,abs(across)));
 const pass=-.38*smooth(6.5,17.0,along)*Math.exp(-(across*across)/28.0);
 const undul=.22*smooth(6.5,17.0,along)*(sin(X*.16+.5)*cos(Z*.14-.4));
 const flatC=smooth(9.5,17.5,hyp(X+1.0,Z-1.5));
 const flatP=smooth(6.0,11.0,hyp(X+4.6,Z-11.4));
 const flatR=smooth(5.2,9.8,hyp(X-8.2,Z-14.5));
 const flatS=smooth(5.8,11.0,penDist(X,Z)+.5);
 return max(0,(rise+pass+undul)*flatC*flatP*flatR*flatS)
}

export function pathDist(px,pz){
 let best=99;
 for(const [a,b] of pathSegs){
  const dx=b[0]-a[0],dz=b[1]-a[1],t=cl(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz||1e-6));
  best=min(best,hyp(px-(a[0]+t*dx),pz-(a[1]+t*dz)))
 }
 return best
}

export function fireFooting(X,Z){return .19*(1-smooth(.47,.68,hyp(X-hearth.x,Z-hearth.z)))}

export function canvasFire(){
 const p=P(hearth.x,.1,hearth.z);
 if(p[3]<.2)return;
 for(let i=0;i<12;i++){
  let a=i*pi/6,q=P(hearth.x+.53*sin(a),.09,hearth.z+.53*cos(a));
  oval(q,.15*p[2],.12*p[2],i%2?'#90796a':'#685652')
 }
 for(let i=0;i<6;i++){
  let [u,v,k]=P(hearth.x+.17*cos(i*2.4),.22,hearth.z+.17*sin(i*2.4));
  let w=k*(i?.116:.195),h=k*((i?.435:.77)+.095*sin(st.time*6+i)),b=w*sin(st.time*5+i);
  for(let col of ['#ff6623','#ffca35','#fff6b5']){
   st.c.beginPath();st.c.moveTo(u,v);
   st.c.bezierCurveTo(u-2*w,v-.18*h,u+.2*w,v-.57*h,u+b,v-h);
   st.c.bezierCurveTo(u+b*.4,v-.61*h,u+2*w,v-.21*h,u,v);
   st.c.fillStyle=col;st.c.fill();w*=.65;h*=.72;b*=.52
  }
 }
}

export function hearthGeometry(pt){
 const base=bone(identity,hearth.x,0,hearth.z);
 const begin=st.cursor;
 // Bake the cold stones and charred wood into the meadow once.
 for(let i=0;i<12;i++){
  const a=2*pi*i/12,stone=bone(base,.528*sin(a),.074,.528*cos(a),0,a,.15*sin(i*3));
  const r=.127+.036*rnd(i+62),h=.11+.061*rnd(i);
  loft(stone,[[-.115,.08,.08],[-.03,r,.13],[.04,r*.96,.122],[h*.91,r*.57,.079],[h,0,0]],[0x736a63,0x858386,0x716f78,0x959085][i%4],8)
 }
 for(let i=0;i<6;i++){
  const a=i*pi/3+.2;
  const stick=bone(base,.45*sin(a),.097,.45*cos(a),-.92-.11*sin(3*a),a);
  loft(stick,[[-.006,0,0],[0,.069,.069,0,0,0xffbf78],[.004,.085,.085,0,0,0x623527],[.22,.089,.088,0,0,0x64362a],[.47,.07,.07,0,0,0x392732],[.53,.06,.056,0,0,0x9f3a17],[.53,0,0,0,0,0xff922e]],9)
 }
 for(let n=begin;n<st.cursor;n+=6)pt([mesh[n],mesh[n+1],mesh[n+2]],(Math.round(mesh[n+3]*255)<<16)|(Math.round(mesh[n+4]*255)<<8)|Math.round(mesh[n+5]*255));
 st.cursor=begin
}

export function firelight(hearth=outdoorFire,height=0){
 if(hyp(st.cx-hearth.x,st.cz-hearth.z)>32)return;
 const start=st.cursor,t=st.time,root=bone(identity,hearth.x,height,hearth.z);
 // Propagate curls up each tongue. A narrow root swells, then peels away in the breeze.
 for(let i=0;i<9;i++){
  const a=i*2.4,r=i?.196:0,beat=t*(5.3+.83*sin(i))+a,
   h=(i?.45+.082*cos(i*4):.82)+.1*sin(beat)+.057*cos(beat*1.57),
   w=(i?.104:.205)*(1+.115*cos(beat+.3)),lift=.166+.03*sin(beat),
   dx=.125*wind.x-.09*sin(a),dz=.125*wind.z-.09*cos(a);
  const flame=bone(root,r*sin(a),lift,r*cos(a));
  let last;
  for(let n=0;n<=10;n++){
   const u=n/10,lag=u*5.5-beat,swirl=u*(.064*sin(lag)+.047*sin(lag*.62+a)),
    U=dx*u*u+swirl*cos(a),V=dz*u*u+swirl*sin(a),
    radius=w*(1-u**1.45)*(.65+.35*sin(pi*min(1,u*2+.16))+.11*sin(lag)),
    row=[];
   for(let k=0;k<=8;k++){
    const theta=k*pi/4,rad=radius*(1+.11*sin(3*theta+lag));
    row.push(flame(U+rad*sin(theta),h*u,V+rad*cos(theta)))
   }
   if(last)for(let k=0;k<8;k++){
    const emit=(p,v,theta)=>{
     vertex(p,0xff0000,1);
     mesh[st.cursor-2]=v;mesh[st.cursor-1]=.5+.5*cos(theta*pi/4+v*3+a+sin(beat))
    };
    for(let q of [0,1,2,0,2,3]){let j=k+Number(q===1||q===2);emit(q<2?last[j]:row[j],q<2?u-.1:u,j)}
   }
   last=row
  }
 }
 for(let i=0;i<23;i++){
  const k=(t*(.49+.51*rnd(23+i))+rnd(87+i))%1,a=i*2.4+k*2.4,
   s=(.009+.014*rnd(i+7))*sin(pi*k)**.6,p=bone(root,.245*sin(a)+wind.x*.45*k*k,.32+1.24*k,.245*cos(a)+wind.z*.36*k*k,0,st.yaw,.4*sin(a));
  quad(p(-s,0,0),p(0,1.95*s,0),p(s,0,0),p(0,-1.95*s,0),0xffbb42,1.45);
 }
 // Flag the emissive triangles without an extra draw call.
 for(let n=start;n<st.cursor;n+=6)mesh[n+3]+=2
}

export function front(start,n){
 const a=.15+.75*sin(n*2.17+seedAir),speed=10.6+4.3*rnd(n+seedAir);
 return {start,x:cos(a)/speed,z:sin(a)/speed,span:2.9+1.78*rnd(n+seedAir+17),
  strength:n===1?.87:.52+.43*rnd(n+seedAir+37),next:start+10.6+5.1*rnd(n+seedAir+19)}
}

export function sampleAir(X,Z){
 let a=st.time-.069*X-.023*Z,b=st.time+.064*Z-.044*X;
 let u=(st.time-st.gust.start-cl(X*st.gust.x+Z*st.gust.z,-3,3))/st.gust.span;
 let wave=0;
 if(u>0&&u<1){
  let push=smooth(0,.24,u)*(1-smooth(.29,.82,u));
  let wake=.34*smooth(.43,.64,u)*(1-smooth(.64,1,u));
  wave=st.gust.strength*(push+wake)*(.88+.12*sin(4.6*b+.31*Z)+.09*sin(2.34*a))
 }
 let base=.146+.057*sin(.82*a+seedAir)+.044*sin(1.64*b)+.026*cos(.45*X-.32*Z-st.time*2.1);
 let heading=.15+.58*sin(.341*a+seedAir)+.23*sin(.71*b)+.09*cos(a*2);
 heading+=cl(wave*1.45)*(st.gust.angle-heading);
 currentAir.force=cl(base+wave,.035,1.1);
 currentAir.x=cos(heading);currentAir.z=sin(heading);
}

export function releaseLeaf(k,initial=false,i=Math.floor(grove.length*rnd(k+59))){
 let [treeX,treeZ,t,size]=grove[i],w=treesAir[i],u=rnd(k+7);
 let tips=i===willowIdx?willowTips:size<.2?buds:crowns,b=tips[Math.floor(rnd(k)*tips.length)];
 let h=b[1]-.55*b[3],sway=1.77*(h*.048333)**2;
 fallen.push({x:treeX+size*(b[0]*cos(t)-b[2]*sin(t)+1.75*sin(k)+sway*w.east.x),
  y:size*(initial?.5+u*10:h),z:treeZ+size*(b[2]*cos(t)+b[0]*sin(t)+1.8*cos(k)+sway*w.north.x),
  k,dx:w.dx*w.force*4,dz:w.dz*w.force*4,age:0})
}

export function advect(dt){
 if(st.time>=st.gust.next-3)st.gust=front(st.gust.next,++wind.seq);
 st.gust.angle=Math.atan2(st.gust.z,st.gust.x);
 sampleAir(st.x,st.z);
 let response=1-Math.exp(-12*dt),speed=.11+4.5*currentAir.force;
 wind.x=mix(wind.x,currentAir.x*speed,response);wind.z=mix(wind.z,currentAir.z*speed,response);
 wind.force=mix(wind.force,currentAir.force,response);
 for(let i=0;i<treesAir.length;i++){
  let w=treesAir[i];
  sampleAir(w.x,w.z);
  let twist=.18*sin(w.phase+1.42*st.time)+.092*cos(2.3*st.time-w.phase);
  w.dx=currentAir.x*cos(twist)-currentAir.z*sin(twist);w.dz=currentAir.z*cos(twist)+currentAir.x*sin(twist);
  w.force=mix(w.force,currentAir.force*w.exposure,response);
  spring(w.east,w.force*w.dx,w.rate,w.drag,dt);
  spring(w.north,w.force*w.dz,w.rate,w.drag,dt);
  shadows[2*i]=1.35*w.east.x;shadows[2*i+1]=1.35*w.north.x;
  if(i===willowIdx){
   let east=w.dx*w.force,north=w.dz*w.force;
   for(let n=0;n<4;n++){
    let [a,b]=ropes[n];
    spring(a,east,10-n*1.12,.72,dt);spring(b,north,10-n*1.12,.72,dt);
    east=trailing[2*n]=a.x;north=trailing[2*n+1]=b.x
   }
  }
  w.shed+=dt*(.39+3.55*w.force*w.force)*w.size;
  if(w.shed>=1){w.shed--;releaseLeaf(st.time*131+i*47,false,i)}
 }
 while(pollen.length<118){
  let i=pollen.length;
  pollen.push({x:st.x+24*rnd(i+8)-12,y:.22+5.45*rnd(i+232),z:st.z+24*rnd(i+55)-12,k:i*3.81})
 }
 for(let p of pollen){
  sampleAir(p.x,p.z);
  let v=(.11+4.5*currentAir.force)*(.81+.18*sin(p.k));
  p.dx=v*currentAir.x+.19*sin(st.time+p.k);p.dz=v*currentAir.z+.24*cos(st.time*.88+p.k);
  p.x+=dt*p.dx;p.z+=dt*p.dz;
  p.y+=dt*(.096*sin(st.time*1.21+p.k)+.12*currentAir.force*sin(st.time*3+p.k));
  if(abs(p.x-st.x)>12)p.x+=p.x<st.x?24:-24;
  if(abs(p.z-st.z)>12)p.z+=p.z<st.z?24:-24
 }
 for(let i=fallen.length-1;i>=0;i--){
  let p=fallen[i];p.age+=dt;
  sampleAir(p.x,p.z);
  let v=.11+4.5*currentAir.force;
  p.dx+=dt*3.5*(v*currentAir.x+.59*sin(st.time*3.1+p.k)-p.dx);
  p.dz+=dt*3.5*(v*currentAir.z+.71*cos(st.time*2.6+p.k)-p.dz);
  p.x+=dt*p.dx;p.z+=dt*p.dz;p.y+=dt*(-1.27+.48*cos(st.time*3+p.k)+.34*currentAir.force);
  if(p.y<.02||p.age>26)fallen.splice(i,1)
 }
}

export function airborne(){
 for(let p of pollen){
  let q=P(p.x,p.y,p.z);
  if(q[3]<1.3||q[0]<0||q[0]>st.W||q[1]<0||q[1]>st.H)continue;
  let a=cl(1-hyp(p.x-st.x,p.z-st.z)/12)*smooth(1.3,4,q[3])*(.67+.3*sin(p.k+st.time*2));
  if(a<.05)continue;
  let len=.035+.028*wind.force;
  let tail=P(p.x-len*p.dx,p.y-.008*sin(st.time+p.k),p.z-len*p.dz);
  st.c.globalAlpha=a;let glow=cl(q[2]*.041,2.1,5.3);oval(q,glow,glow,'#ffe6754c');line([tail,q],'#fffde1',cl(q[2]*.027,1.4,3.1))
 }
 for(let p of fallen){
  let q=P(p.x,p.y,p.z);if(q[3]<1)continue;
  let r=cl(.115*q[2],1,16);
  st.c.globalAlpha=cl(p.age*2)*cl(p.y*2)*cl(26-p.age)*smooth(1,3,q[3]);
  oval(q,r,r*(.12+.34*abs(sin(st.time*6+p.k))),sin(p.k)>0?'#e3bd51':'#729b57',st.time*2.9+p.k)
 }
 st.c.globalAlpha=1
}

export function treeBase(treeX,treeZ,size,w){
 let by=hillHeight(treeX,treeZ),depth=P(treeX,by,treeZ)[3];
 if(depth<-14||depth>96)return;
 st.c.globalAlpha=1-smooth(68,96,depth);
 function shade(x,z,r,color,n){
  let pts=[];
  for(let j=0;j<n;j++){
   let a=2*pi*j/n,k=r*(1+.045*sin(7*a)+.03*cos(11*a));
   pts.push(P(treeX+size*(x-treeX+k*cos(a)),hillHeight(treeX+size*(x-treeX+k*cos(a)),treeZ+size*(z-treeZ+k*sin(a))),treeZ+size*(z-treeZ+k*sin(a))))
  }
  poly(pts,color)
 }
 let dx=w.east.x*size,dz=w.north.x*size;
 shade(treeX+2+dx,treeZ+1+dz,10.4,'#51523820',64);
 shade(treeX,treeZ,5.6,'#503f342b',48);
 for(let i=0;i<64;i++){
  let a=i*2.4,d=3+7*rnd(i+78);
  shade(treeX+cos(a)*d+dx,treeZ+sin(a)*d+dz,.4+.58*rnd(i+28),'#57553516',9)
 }
 st.c.globalAlpha=1
}

export function treeOpacity(treeX,treeZ,size=1){
 let dx=treeX-st.cx,dz=treeZ-st.cz,d=st.D+dx*st.S+dz*st.C,offset=abs(dx*st.C-dz*st.S);
 if(treeX>=35&&hyp(dx,dz)>51)return 0;
 if(d<-15||d>96||offset>17+max(0,d+17)*st.W/(2*st.F))return 0;
 let f=d<st.D? smooth(2.1*size,4.25*size,offset)+smooth(st.D-1.55,st.D,d):1;
 const treeGround=hillHeight(treeX,treeZ);
 if(st.cam-treeGround>9*size){
  for(let j=1;j<=12;j++){
   let t=j/12,h=(mix(st.y+1,st.cam,t)-treeGround)/size;
   if(h<9||h>26)continue;
   let radius=size*11.8*smooth(9,13,h)*(1-smooth(18,26,h));
   let gap=hyp(mix(st.x,st.cx-st.D*st.S,t)-treeX,mix(st.z,st.cz-st.D*st.C,t)-treeZ);
   f=min(f,.08+.92*smooth(radius,radius+2,gap))
  }
 }
 return cl(f)*smooth(-15,-2,d)*(1-smooth(68,96,d))
}

export function bakeTreeTri(stand,a,b,c){
 const {x:tx,z:tz,rSpan,n,grid}=stand,inv= (n-1)/(2*rSpan);
 const ax=(a[0]-tx+rSpan)*inv,az=(a[2]-tz+rSpan)*inv;
 const bx=(b[0]-tx+rSpan)*inv,bz=(b[2]-tz+rSpan)*inv;
 const cx=(c[0]-tx+rSpan)*inv,cz=(c[2]-tz+rSpan)*inv;
 const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
 if(abs(det)<1e-8)return;
 const lo=max(0,Math.ceil(min(ax,bx,cx))),hi=min(n-1,Math.floor(max(ax,bx,cx)));
 const bot=max(0,Math.ceil(min(az,bz,cz))),top=min(n-1,Math.floor(max(az,bz,cz)));
 for(let j=bot;j<=top;j++)for(let i=lo;i<=hi;i++){
  const u=((i-ax)*(cz-az)-(j-az)*(cx-ax))/det,v=((j-az)*(bx-ax)-(i-ax)*(bz-az))/det;
  if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001){
   const wy=(1-u-v)*a[1]+u*b[1]+v*c[1];
   const wx=tx+(i/inv-rSpan),wz=tz+(j/inv-rSpan);
   const dh=wy-hillHeight(wx,wz);
   if(dh>0){const k=j*n+i;if(dh>grid[k])grid[k]=dh}
  }
 }
}

export function sampleTreeGrid(t,X,Z){
 const {n,rSpan,grid}=t;
 const inv=(n-1)/(2*rSpan),u=(X-t.x+rSpan)*inv,v=(Z-t.z+rSpan)*inv;
 if(u<0||u>=n-1||v<0||v>=n-1)return 0;
 const i=u|0,j=v|0,k=j*n+i;
 return mix(mix(grid[k],grid[k+1],u-i),mix(grid[k+n],grid[k+n+1],u-i),v-j)
}

export function grow(){
 let data=[],seed=161,random=()=>rnd(seed++),tau=2*pi;
 function v(p,col,k,w=0){
  data.push(treeX+3*p[0],max(0,3*p[1]),treeZ+3*p[2],k*(col>>16)/255,k*(col>>8&255)/255,k*(col&255)/255,w)
 }
 function tri(a,b,c,col,k=1,w=0){v(a,col,k);v(b,col,k,w);v(c,col,k,w*.58)}
 function panel(a,b,c,d,col,k=1){tri(a,b,c,col,k);tri(a,c,d,col,k)}
 // Cross sections twist along the trunk. Raised flutes and dark fissures share its surface.
 function bark(h,a,extra=0){
  let t=h/4.68,b=a+.31*sin(1.37*h)+.13*h;
  let r=.686-.098*h+.64*Math.exp(-3.2*h)+.07*sin(2.6*h)+
    (.064+.155*Math.exp(-2*h))*sin(7*a+.33*h)+.035*sin(15*a+h)+extra;
  return [.22*sin(h*1.36)-.17*t+r*cos(b),h,.128*sin(h*1.65)+r*sin(b)]
 }
 let wood=[0x775047,0x885746,0x9b674b,0x865341,0xaa7853,0x70453b];
 for(let j=0;j<48;j++){
  let a=j*tau/48,b=(j+1)*tau/48,col=wood[Math.floor(random()*6)];
  for(let l=0;l<26;l++){
   let h=l*.18,k=h+.18;
   panel(bark(h,a),bark(h,b),bark(k,b),bark(k,a),col,.85-.16*cos(a+.7)-.11*sin(a)-.12*h/4.68)
  }
 }
 for(let i=0;i<280;i++){
  let a=random()*tau,h=random()*4.1,len=.18+random()*1.21,width=.013+.068*random(),col=[0x4a3232,0x5b3931,0xc58a5c,0x633c36,0xd69c6a][i%5];
  let last;
  for(let j=0;j<=10;j++){
   let u=j/10,b=a+.037*sin(6*u+i)+.088*u,half=sin(pi*u)*width*.5,k=min(4.6,h+len*u);
   let row=[bark(k,b-half,.018),bark(k,b+half,.018)];
   if(last)panel(...last,row[1],row[0],col,.86-.16*cos(b));
   last=row
  }
 }
 for(let [a,h,size] of [[-2.15,1.44,1],[-.94,2.42,.76],[.75,1.86,.93],[2.74,.84,.68],[-2.9,3.27,.72]]){
  for(let j=0;j<6;j++){
   let last;
   for(let i=0;i<=32;i++){
    let f=i*tau/32;
    let row=[j,j+1].map(m=>bark(h+.071*m*cos(f)*size,a+.064*m*sin(f)*size-.026*cos(f),.056+.012*cos(m*3)));
    if(last)panel(...last,row[1],row[0],[0x372631,0x754536,0xc58655,0x52322f,0xa86940,0x583932][j]);last=row
   }
  }
 }
 function limbPath(path,n=10){
  (st.willowStart?willowArms:st.sapStart?twigs:boughs).push(path.map(row=>row.map(v=>3*v)));
  let prev;
  for(let j=0;j<path.length;j++){
   let [x,y,z,r]=path[j],p=path[max(0,j-1)],q=path[min(j+1,path.length-1)],a=Math.atan2(q[2]-p[2],q[0]-p[0]),b=Math.atan2(q[1]-p[1],hyp(q[2]-p[2],q[0]-p[0])),row=[];
   for(let i=0;i<=n;i++){
    let t=i*tau/n,u=r*cos(t),v=r*sin(t);
    row.push([x-u*sin(a)-v*sin(b)*cos(a),y+v*cos(b),z+u*cos(a)-v*sin(b)*sin(a)]);
    if(prev&&i){
     let a=prev[i-1],b=prev[i],c=row[i],d=row[i-1];
     panel(a,b,c,d,wood[i%6],.76+.29*sin(t))
    }
   }
   prev=row
  }
 }
 let rootEnd=data.length;
 // Variable terrain-hugging roots are generated per tree in buildAllTreeRoots().
 // Advance RNG identically so oak/sapling/willow canopies keep their exact silhouettes.
 for(let j=0;j<11;j++)random();let palette=[0x24645b,0x38866b,0x55a16d,0x83b761,0xb3cf70,0xdbe589];
 function crown(x,y,z,r){
  crowns.push([3*x,3*y,3*z,3*r]);
  for(let j=0;j<8;j++){
   let a=j*2.4,d=j?r*.67*random():0,X=x+d*cos(a),Y=y+r*(random()-.5)*.64,Z=z+d*sin(a),R=r*(j?.44+.27*random():.91),base=cl(Math.floor(1.3+1.95*(Y-y)/r+random()+(y-4)*.36),0,3),last;
   for(let l=0;l<=5;l++){
    let row=[],b=pi*l/5-pi/2;
    for(let i=0;i<=10;i++){
     let t=(i%10)*tau/10+l*.18,w=R*cos(b)*(1+.09*sin(t*3+j));
     row.push([X+w*cos(t),Y+.7*R*sin(b)+.07*w*sin(5*t),Z+w*sin(t)]);
     if(last&&i)panel(last[i-1],last[i],row[i],row[i-1],palette[cl(base+l-3,0,5)],.88+.15*random())
    }
    last=row
   }
   for(let l=0;l<48;l++){
    let t=random()*tau,s=random()*2-1,d=R*Math.sqrt(1-s*s)*1.07;
    let p=[X+d*cos(t),Y+s*R*.74,Z+d*sin(t)],L=.075+random()*.153,dx=L*cos(t),dz=L*sin(t),dy=L*(random()-.38);
    let tip=[p[0]+dx,p[1]+dy,p[2]+dz],mid=[p[0]+dx*.55,p[1]+dy*.55,p[2]+dz*.55],col=palette[cl(base+Math.round(1.65*s+random()*1.7),0,5)];
    for(let side of [-1,1])tri(p,tip,[mid[0]+side*dz*.34,mid[1]+side*L*.29,mid[2]-side*dx*.34],col,side>0?1.03:.88,1)
   }
  }
 }
 for(let i=0;i<10;i++){
  let a=i*2.4,h=2.06+.197*i,d=3.19-.142*i+.31*random(),Y=4.12+.226*i+.33*random();
  let point=(r,b,y,w)=>[r*cos(b),y,r*sin(b),w];
  let fork=point(d*.57,a-.13,Y-.93,.17),tip=point(d,a,Y,.05);
  limbPath([[0,h,0,.39],point(.77,a-.23,h+.57,.27),fork,point(d*.84,a+.04,Y-.59,.105),tip]);
  limbPath([fork,point(d*.74,a-.42,Y-.37,.085),point(d*.82,a-.57,Y+.35,.018)],7);
  crown(tip[0],Y,tip[2],1.09+random()*.36);
  crown(d*.8*cos(a-.57),Y+.37,d*.8*sin(a-.57),.94)
 }
 crown(-.22,6.46,.25,1.51);
 // Base grass tufts are generated per tree on true terrain inside buildAllTreeRoots().
 for(let j=0;j<145;j++){random();random();for(let i=0;i<5;i++)random()}
 // Keep the oak's root mesh, then grow a separate slender leader and leaf sprays.
 st.sapStart=data.length/7;
 // Slender, naturally tapering young woodland sapling stem with a gentle basal root-collar swell.
 let trunk=[[0,0,0,.230],[.01,.42,.01,.175],[.04,1.15,.02,.148],[.08,2.05,.03,.128],[.06,3.00,.04,.108],[0,3.95,.03,.088],[-.05,4.90,.01,.068],[-.03,5.85,0,.047],[.03,6.65,.01,.028],[.08,7.24,.02,.011]];
 limbPath(trunk,12);
 function spray(p,a,n){
  let [x,y,z]=p;
  buds.push([3*x,3*y,3*z,1.2]);
  for(let k=0;k<n;k++){
   let t=a+k*2.4,L=.65+.58*random(),rise=(k/n-.39)*1.46,shade=palette[cl(Math.floor(y*.51+random()*1.6),1,5)];
   let last;
   for(let j=0;j<=10;j++){
    let f=j/10,w=L*[0,.064,.18,.104,.28,.205,.31,.192,.225,.146,0][j],r=L*f;
    let mid=[x+cos(t)*r,y+rise*r+.17*sin(pi*f),z+sin(t)*r];
    let row=[-1,0,1].map(i=>[mid[0]-i*w*sin(t),mid[1]-w*(.32*abs(i)+.46*i*cos(t)),mid[2]+i*w*cos(t)]);
    if(last)for(let side=0;side<2;side++){
     let k=side?.88:1.04;
     for(let [point,weight] of [[last[side],f-.1],[last[side+1],f-.1],[row[side],f],[row[side],f],[last[side+1],f-.1],[row[side+1],f]])v(point,shade,k,weight)
    }
    last=row
   }
  }
 }
 for(let j=0;j<10;j++){
  let t=j*2.4+.4,base=trunk[3+Math.floor(j/2)],d=2.05-.116*j+.24*random();
  let bw=min(.056,base[3]*.62);
  let point=(r,h,a,w)=>[base[0]+r*d*cos(t+a),base[1]+h,base[2]+r*d*sin(t+a),w];
  let fork=point(.61,.59,-.11,bw*.56),end=point(1,1.13,.06,.011),bud=point(.83,1.33,-.55,.009);
  limbPath([[...base.slice(0,3),bw],fork,end],7);
  limbPath([fork,bud],6);
  spray(end,t,8);spray(bud,t-.55,6)
 }
 spray(trunk[trunk.length-1],0,10);
 // The lower bark and roots share the grove's collision surface.
 st.willowStart=data.length/7;
 for(let j=0;j<rootEnd;j+=7){
  let h=data[j+1],lean=.008*max(0,h-2)**2;
  data.push(data[j]+lean,h,data[j+2],data[j+3]*.86,data[j+4]*.98,data[j+5]*.94,0)
 }
 // The entire crown is made of connected wood, hanging stems and individual leaves.
 const greens=[0x205c50,0x247056,0x398b5b,0x5dab55,0x88bc50,0xadd45b,0xd6e77a];
 function raceme(base,angle,length,light){
  const [x,y,z]=base,seed=random()*tau,s=sin(angle),c=cos(angle),splay=.16+.37*random(),bias=(random()-.5)*.36;
  const count=Math.ceil(length*5.5)+5;
  function at(t,w=0){
   let d=splay*(1-Math.exp(-9*t))+.062*(sin(6*t+seed)-sin(seed));
   let side=bias*t+.056*(sin(8*t+seed)-sin(seed))+w;
   return [x+d*c-side*s,y-length*t,z+d*s+side*c]
  }
  function emit(p,col,f){v(p,col,f,-.01-3*max(0,y-p[1]))}
  willowFalls.push([at(0).map(x=>x*3),at(1).map(x=>x*3)]);
  for(let j=0;j<count;j++){
   let t=j/count,u=(j+1)/count,w=.015-.011*t,p=at(t);
   let A=at(t,-w),B=at(t,w),C=at(u,-w*.96),D=at(u,w*.96);
   let shade=.87+.14*random(),col=greens[cl(Math.floor(light+1.14*t+.53*sin(seed+6*t)+.68*random()),0,6)];
   for(let q of [A,B,C,B,D,C])emit(q,col,.73);
   let a=angle+(j%2?1:-1)*(1.01+.98*random()),cs=cos(a),sn=sin(a);
   let width=(.048+.034*random())*(1-.46*t),spread=.12+.116*random(),drop=.17+.23*random();
   let mid=[p[0]+spread*cs*.68,p[1]-.33*drop,p[2]+spread*sn*.68];
   let tip=[p[0]+spread*cs,p[1]-drop,p[2]+spread*sn];
   let edge=h=>[mid[0]-h*width*sn,mid[1]+.023*h,mid[2]+h*width*cs];
   let l=edge(-1),b=edge(1);
   emit(p,col,.79*shade);emit(l,col,.93*shade);emit(b,col,1.12*shade);
   emit(l,col,.93*shade);emit(b,col,1.12*shade);emit(tip,col,1.19*shade)
  }
 }
 // Fork at real points on the parent, and follow each upward arc over its crest.
 function reach(p,a,d,h,r){return [p[0]+cos(a)*d,p[1]+h,p[2]+sin(a)*d,r]}
 for(let j=0;j<16;j++){
  let layer=j<8?0:j<13?1:2,a=j*2.4+.19*random();
  let h=1.32+1.25*layer+.62*random(),r=3.41-.95*layer+.73*random();
  let center=.22*sin(h*1.36)-.17*h/4.68+.008*(3*h-2)**2/3;
  let base=[center,h,.128*sin(1.65*h),.32-.047*layer],rise=2.45-.51*layer+.6*random();
  let main=[base];
  for(let n=1;n<=7;n++){
   let u=n/7;
   main.push(reach(base,a+.25*sin(3*u+j),r*u,rise*(1-(1-u)**2)-.39*u**5,.016+base[3]*(1-u)**1.24))
  }
  limbPath(main,10);
  for(let k=0;k<5;k++){
   let p=main[2+k],side=k%2?-1:1,b=a+side*(.52+random()*.82);
   let rise=.41+.69*random(),reachOut=.59+.67*random();
   let branch=[[...p.slice(0,3),.096-.012*k]];
   for(let n=1;n<5;n++){
    let t=n/4;
    branch.push(reach(p,b+.25*t,reachOut*t,rise*(1-(1-t)**2)-.25*t**4,.077*(1-t)+.012))
   }
   limbPath(branch,6);
   for(let m=0;m<3;m++){
    let joint=branch[m+2],d=b+(m===1?-.92:.78)*side+.47*(random()-.5);
    let crest=reach(joint,d,.24+.3*random(),.17+.3*random(),.022);
    let end=reach(crest,d+.23,.34+.22*random(),-.09-.32*random(),.008);
    let start=[...joint.slice(0,3),.039];
    let curve=[start];
    for(let t of [.25,.5,.75])curve.push(start.map((x,i)=>x*(1-t)**2+2*t*(1-t)*crest[i]+end[i]*t*t));
    crest=curve[2];
    limbPath([...curve,end],4);
    willowTips.push([3*end[0],3*end[1],3*end[2],1]);
    let len=(end[1]-.43)*(.49+.51*random())*(1-.185*layer);
    let light=1.5+layer*.72+.21*k+.9*random();
    raceme(end,d,len,light);
    raceme(crest,d+side*1.1,len*(.55+.4*random()),light+.36);
    raceme(joint,d-side*.93,min(joint[1]-.5,len*(.36+.48*random())),light-.32);
   }
  }
  raceme(main[7],a,(main[7][1]-.5)*.88,2.8+layer)
 }
 return new Float32Array(data)
}

export function fallbackOak(alpha,treeX,treeZ,t,size,w,isWillow=false,stand=null){
 const by=hillHeight(treeX,treeZ);
 if(isWillow)for(let [a,b] of willowFalls){
  let pts=[];
  for(let j=0;j<=4;j++){
   let t=j*.25,n=max(0,j-1),k=t*(a[1]-b[1])*.3;
   pts.push(P(treeX+mix(a[0],b[0],t)+k*trailing[2*n],by+mix(a[1],b[1],t),treeZ+mix(a[2],b[2],t)+k*trailing[2*n+1]))
  }
  if(pts.every(p=>p[3]>.6))line(pts,['#528e55','#92bb53','#659f56'][Math.floor(abs(a[0]*7))%3],pts[0][2]*.13)
 }
 function local(u,h,v){return P(treeX+size*(u*cos(t)-v*sin(t)),by+size*h,treeZ+size*(v*cos(t)+u*sin(t)))}
 st.c.globalAlpha=alpha;
 if(stand)for(let path of stand.rootPaths)for(let i=1;i<path.length;i++){
  let [a,h,b,r]=path[i-1],[u,k,v]=path[i],p=P(a,h,b),q=P(u,k,v);
  if(min(p[3],q[3])>.5)line([p,q],'#694134',p[2]*r*1.8)
 }
 for(let path of (isWillow?willowArms:size<.2?twigs:boughs))for(let i=1;i<path.length;i++){
  let [a,h,b,r]=path[i-1],[u,k,v]=path[i],p=local(a,h,b),q=local(u,k,v);
  if(min(p[3],q[3])>.5)line([p,q],'#694134',p[2]*r*1.55*size)
 }
 if(size>=.2)for(let i=0;i<21;i++){
  let a=(i-10)/10,ps=[];
  for(let j=0;j<18;j++){
   let h=j*.26,r=.63-.08*h+.56*Math.exp(-3*h);
   ps.push(P(treeX+size*3*(.21*sin(h*1.36)+st.C*r*a+w.east.x*h*h*.011),by+3*h*size,treeZ-3*st.S*r*a*size))
  }
  line(ps,['#81513a','#996142','#714332','#b47d54'][i%4],ps[0][2]*size*(.345+.045*sin(i)))
 }
 if(!isWillow)for(let [a,h,b,r] of (size<.2?buds:crowns))for(let i=0;i<7;i++){
  let p=local(a+.59*r*sin(i*2.4)+1.8*(w.east.x*cos(t)+w.north.x*sin(t)),h+.43*r*cos(i*2.4)+w.force*.08*sin(st.time*w.rate+i+w.phase),b+1.8*(w.north.x*cos(t)-w.east.x*sin(t)));
  if(p[3]>.6)oval(p,.73*r*p[2]*size,.55*r*p[2]*size,['#418468','#6ea960','#a3c768'][1+Math.round(cos(i*2.4))])
 }
 st.c.globalAlpha=1
}

export function shoreRadius(a){return 1+.074*sin(3*a+.6)+.048*cos(5*a-.5)+.022*sin(8*a)}

export function lakePoint(a,r){
 const d=shoreRadius(a)*r;
 return [pond.x+pond.rx*cos(a)*d,pond.z+pond.rz*sin(a)*d]
}

export function lakeDist(X,Z){
 const u=(X-pond.x)/pond.rx,v=(Z-pond.z)/pond.rz;
 if(abs(u)>1.6||abs(v)>1.6)return 2;
 return hyp(u,v)/shoreRadius(Math.atan2(v,u))
}

export function lakeBed(d){return -.005-.49*(1-smooth(.43,1,d))-.055*(1-smooth(.12,.65,d))}

export function poolFloor(X,Z){
 const d=lakeDist(X,Z);
 let h=d<1?lakeBed(d):0;
 for(const o of shoreStones){
  if(abs(X-o.x)>o.extent||abs(Z-o.z)>o.extent)continue;
  const r=rockRadius(o,X,Z);
  if(r<1)h=max(h,stoneLevel(o,X,Z));
  else if(r<1.28)h=max(h,lakeBed(d)*smooth(1,1.28,r))
 }
 for(const log of poolLogs){
  let dx=X-log.x,dz=Z-log.z,along=abs(dx*log.c+dz*log.s),across=abs(dz*log.c-dx*log.s);
  if(along>log.l+.35||across>log.r*1.48)continue;
  const lip=logHeight(log,X,Z);
  h=max(h,lip||lakeBed(d)*smooth(0,.31,max(along-log.l,across-log.r*.87)))
 }
 return h
}

export function poolGeometry(pt){
 const tau=2*pi;
 let seed=864,random=()=>rnd(++seed);
 const band=[0,.16,.34,.43,.53,.62,.71,.78,.83,.87,.91,.945,.98,1.045];
 for(let j=0;j<112;j++){
  const a=tau*j/112,b=tau*(j+1)/112;
  for(let k=1;k<band.length;k++){
   for(const [t,d] of [[a,k-1],[b,k-1],[b,k],[a,k-1],[b,k],[a,k]]){
    const [X,Z]=lakePoint(t,band[d]);
    pt([X,lakeBed(band[d]),Z],0x829187,1,-13);
    waterMesh.push(X,pond.water,Z,0,0,0,0)
   }
  }
 }
 // Scattered low blades grow out of the damp margin.
 for(let j=0;j<740;j++){
  const a=j*2.4,d=.91+.139*rnd(j+341),[X,Z]=lakePoint(a,d);
  if(d<.97+.038*sin(a*12)-.052*rnd(j+63))continue;
  const base=lakeBed(d)-.007;
  for(let i=0;i<3;i++){
   let v=i*2.09+j,s=sin(v),c=cos(v),h=.046+.106*rnd(i*29+j);
   pt([X-.018*c,base,Z+.018*s],0x436338);pt([X+.018*c,base,Z-.018*s],0x618336);
   pt([X+s*.067,base+h,Z+c*.067],i?0xaacb51:0x8cb045,1,h*.79)
  }
 }
 // Short, irregular clumps of rushes on alternating stretches of bank.
 for(let j=0;j<68;j++){
  let a=j*tau/68;
  if(sin(a*6+1.3)+.49*cos(a*11)<-.14)continue;
  let [X,Z]=lakePoint(a,.928+.104*random());
  for(let k=0;k<27;k++){
   let t=k*2.4,u=cos(t),v=sin(t),d=.31*random(),b=X+d*u,c=Z+d*v;
   let h=.13+random()*.43,w=.012+random()*.021,base=lakeBed(lakeDist(b,c))-.05;
   pt([b-w*v,base,c+w*u],0x355e35);pt([b+w*v,base,c-w*u],0x477a36);
   pt([b+.13*u,h,c+.13*v],k%2?0xbad852:0x83b749,1,h*.58)
  }
  if(j%3===0)for(let i=0;i<3;i++){
   let x=X+random()*.2,z=Z+random()*.25,h=.4+.31*random();
   for(let n=0;n<6;n++){
    const p=(k,y,r)=>[x+r*cos(k*tau/6),y,z+r*sin(k*tau/6)];
    for(const [lo,hi,r,col] of [[-.2,h,.012,0x567d37],[h,h+.15,.034,0x894329],[h+.15,h+.18,.019,0xd8974a]])
     for(const [m,y] of [[n,lo],[n+1,lo],[n,hi],[n+1,lo],[n,hi],[n+1,hi]])pt(p(m,y,r),col,.9+.1*cos(n),max(0,y)*.36)
   }
  }
 }
 const pads=padMap;
 for(let [u,v,count] of [[-2.86,.98,10],[-1.54,1.91,6],[.93,1.68,8],[2.79,-.73,9],[-1.91,-1.38,6],[.34,-2.27,6]]){
  for(let n=0;n<count;n++){
   let R=n?.13+random()*.163:.31,X,Z,ok=false;
   for(let k=0;k<26;k++){
    X=pond.x+u+(n?1.95*(random()-.5):0);Z=pond.z+v+(n?1.47*(random()-.5):0);
    if(lakeDist(X,Z)>.79||poolFloor(X,Z)>-.24||nearestLog(X,Z,R+.08))continue;
    if(shoreStones.some(o=>hyp(X-o.x,Z-o.z)<o.extent+R*.8))continue;
    if(!pads.some(([x,z,r])=>hyp(x-X,z-Z)<(r+R)*.93)){ok=true;break}
   }
   if(!ok)continue;
   pads.push([X,Z,R]);
   const start=random()*tau,green=[0x639744,0x86b941,0x459356,0xa0c64c][n%4];
   function leaf(p,c,k=1){pt([X+p[0],pond.water+.024+p[1],Z+p[2]],c,k,-12)}
   for(let k=0;k<22;k++){
    const p=(i,r)=>{let a=start+i*(tau-.39)/22;return [R*r*cos(a),.009*r+.004*sin(4*a),R*.89*r*sin(a)]};
    leaf([0,0,0],green,.7);leaf(p(k,1),green,1.1);leaf(p(k+1,1),green,1.03);
    if(k%3===1){leaf([0,0,0],green,.88);leaf(p(k,.86),0xc4da70);leaf(p(k+.24,.78),green)}
   }
   if(n===0||n===4&&R>.21){
    for(let k=0;k<16;k++){
     const a=k*2.4,w=k<9?.143:.083,h=k<9?.099:.17;
     const p=(d,e,y)=>[w*d*cos(a)-e*sin(a),y,w*d*sin(a)+e*cos(a)];
     for(let sign of [-1,1]){
      leaf(p(0,0,.014),0xf68499);leaf(p(.58,.046*sign,h*.51),0xffbfd5);leaf(p(1,0,h),0xfffceb);
      leaf(p(0,0,.014),0xffbb60);leaf(p(.58,.046*sign,h*.51),0xffc1d9);leaf(p(.63,0,h*.74),0xfff8ee)
     }
    }
   }
  }
 }
 for(const o of shoreStones)fieldstone(o,pt)
}

export function canvasPond(){
 const outline=[];
 for(let k=0;k<92;k++){
  let [a,b]=lakePoint(k*pi/46,.92);
  outline.push(P(a,pond.water,b))
 }
 if(outline.every(p=>p[3]>.1)){
  poly(outline,'#528e88');
  for(let i=0;i<650;i++){
   const [a,b]=lakePoint(i*2.4,.89*Math.sqrt(rnd(i+57))),p=P(a,pond.water,b);
   oval(p,p[2]*(.036+.068*rnd(i+8)),p[2]*.038,i%2?'#8bb8a691':'#336e6e76')
  }
  poly(outline,'#3ad8c43b')
 }
 for(const [a,b,r] of padMap){
  const p=P(a,pond.water+.018+.01*sin(st.time+2*a),b);
  if(p[3]<.1)continue;
  oval(p,p[2]*r,p[2]*r*.53,'#93bb43');
  if(r>.30)oval(p,.095*p[2],.063*p[2],'#ffd2dc')
 }
 for(const o of shoreStones)canvasRock(o)
}

export function houseStep(dt){
 let u=st.x-hut.x,v=st.z-hut.z;
 const open=abs(u)<1.85&&abs(v-3.1)<2.45;
 hut.door=mix(hut.door,open?1:0,1-Math.exp(-dt*(open?12:5)));
 const inside=abs(u)<3.55&&abs(v)<3.1;
 hut.inside=mix(hut.inside,inside?1:0,1-Math.exp(-dt*7));
 houseChest.lid=mix(houseChest.lid,st.chestOpen?1.24:0,1-Math.exp(-dt*11))
}

export function cottageFloor(old){
 let u=st.x-hut.x,v=st.z-hut.z;
 if(abs(u)>4.6||abs(v)>4.8)return 0;
 for(let [a,b,w,d] of houseWalls){
  let X=u-cl(u,a-w,a+w),Z=v-cl(v,b-d,b+d),r=hyp(X,Z);
  if(r>=.365||r<1e-6)continue;
  X/=r;Z/=r;
  const hit=min(0,st.vx*X+st.vz*Z);
  u+=X*(.365-r);v+=Z*(.365-r);st.vx-=hit*X;st.vz-=hit*Z
 }
 st.x=hut.x+u;st.z=hut.z+v;
 const indoor=abs(u)<3.55&&abs(v)<3.1;
 let floor=indoor||abs(u)<1.22&&v>=3.1&&v<3.92?.14:0;
 if(indoor){
  if(old<.78){
   const cu=u-cl(u,houseChest.u-houseChest.hw,houseChest.u+houseChest.hw);
   const cv=v-cl(v,houseChest.v-houseChest.hd,houseChest.v+houseChest.hd),cr=hyp(cu,cv);
   if(cr<.35&&cr>1e-6){
    const nx=cu/cr,nz=cv/cr,hit=min(0,st.vx*nx+st.vz*nz);
    u+=nx*(.35-cr);v+=nz*(.35-cr);st.vx-=hit*nx;st.vz-=hit*nz;
    st.x=hut.x+u;st.z=hut.z+v
   }
  }else if(abs(u-houseChest.u)<=houseChest.hw&&abs(v-houseChest.v)<=houseChest.hd)floor=.86;
  if(u>1.86&&u<3.28&&v> -2.32&&v<.41)floor=.76;
  for(let [a,b,w,d,h] of furnishings)if(abs(u-a)<=w&&abs(v-b)<=d)floor=h;
  if(abs(u)<1.05&&v< -1.86)floor=.32;
  let ceiling=abs(u)<1.1&&v>2.68?.68:min(2.32,2.83-.47*abs(u));
  if(st.y>ceiling){st.y=ceiling;st.vy=min(0,st.vy)}
 }
 if(st.ground&&old<=floor+.16)st.y=floor;
 return floor
}

export function cottageView(){
 const u=st.x-hut.x,v=st.z-hut.z,ex=st.cx-st.D*st.S-hut.x,ez=st.cz-st.D*st.C-hut.z;
 // Clip the sightline exactly so orbiting never skips a thin corner.
 let near=0,far=1;
 for(const [p,d,w] of [[u,ex-u,3.56],[v,ez-v,3.11]]){
  if(abs(d)<1e-6){if(abs(p)>w)far=-1;continue}
  const a=(-w-p)/d,b=(w-p)/d;
  near=max(near,min(a,b));far=min(far,max(a,b))
 }
 const cut=near<=far;
 return cottageParts.filter(o=>{
  if(!cut)return true;
  if(o.tag==='roof')return false;
  if(o.tag==='front'||o.tag==='door')return ez<3.02&&v<3.1;
  if(o.tag==='back')return ez> -3&&v> -3.1;
  if(o.tag==='left')return ex> -3.49&&u> -3.55;
  if(o.tag==='right')return ex<3.49&&u<3.55;
  if(o.tag==='stove')return ez> -2.1&&v> -2.35;
  return true
 })
}

export function buildHouse(){
 const buf=[],tau=pi*2,oak=0x683d2d,rim=0x492d2b,plaster=0xffdfa0,honey=0xc77c40,cedar=0x90502c;
 let seed=5512,rand=()=>rnd(++seed);
 const origin=bone(identity,hut.x,0,hut.z);
 function part(tag,fn){
  let start=buf.length/7;fn();cottageParts.push({tag,start,count:buf.length/7-start})
 }
 let flutterWeight=0;
 function point(a,col,k){buf.push(a[0],a[1],a[2],(col>>16)*k/255,(col>>8&255)*k/255,(col&255)*k/255,flutterWeight)}
 function face(a,b,c,d,col,k=1){for(let v of [a,b,c,a,c,d])point(v,col,k)}
 function box(j,x,y,z,w,h,d,col,angle=0){
  let p=bone(j,x,y,z,0,0,angle);w*=.5;h*=.5;d*=.5;
  for(let s of [-1,1]){
   face(p(-w,-h,d*s),p(w,-h,d*s),p(w,h,d*s),p(-w,h,d*s),col,s===1?1:.9);
   face(p(w*s,-h,-d),p(w*s,h,-d),p(w*s,h,d),p(w*s,-h,d),col,s===1?.78:.9);
   face(p(-w,h*s,-d),p(-w,h*s,d),p(w,h*s,d),p(w,h*s,-d),col,s>0?1.11:.62)
  }
 }
 function bulb(j,x,y,z,w,h,d,col,n=8){
  let p=(a,b)=>j(x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b));
  for(let i=0;i<n;i++)for(let l=-2;l<2;l++){
   let a=tau*i/n,b=a+tau/n,A=l*pi/4,B=A+pi/4;
   face(p(a,A),p(a,B),p(b,B),p(b,A),col,.93+.12*sin(A)-.052*sin(a))
  }
 }
 function round(j,x,y,z,r,t,col,n=24){
  let p=(a,k)=>j(x+k*sin(a),y+k*cos(a),z);
  for(let i=0;i<n;i++){
   let a=tau*i/n,b=a+tau/n;
   face(p(a,r),p(b,r),p(b,r-t),p(a,r-t),col)
  }
 }
 function window(j,x,y,z,r){
  round(j,x,y,z,r,r*.17,rim);round(j,x,y,z+.004,r*.84,r*.84,0xffbe55);
  round(j,x,y,z+.025,r*.89,.046,honey);
  for(let k of [0,pi/2])box(j,x,y,z+.04,r*1.74,.069,.073,oak,k)
 }
 // Stacked hewn logs with pale heartwood and concentric end grain.
 function timber(j,x,y,w,i){
  let l=x-w/2,h=x+w/2,r=.19,wood=[0xb46b3b,0xa65932,0xc17b46,0xab6037,0xb86d3a][i%5];
  let p=(X,k,R=r)=>j(X,y+R*cos(k*tau/12),R*sin(k*tau/12));
  for(let k=0;k<12;k++){
   face(p(l,k),p(h,k),p(h,k+1),p(l,k+1),wood,.84+.22*cos((k+.5)*tau/12));
   for(let a of [-1,1]){
    let X=(a<0?l:h)+.003*a;
    for(let [r1,r2,c] of [[r,.154,0x63331f],[.154,.09,0xd4975c],[.09,.067,0xad6032],[.067,0,0xe8b478]])
     face(p(X,k,r1),p(X,k+1,r1),p(X,k+1,r2),p(X,k,r2),c)
   }
  }
 }
 function furniture(){
  for(let [idx,[x,z,w,d,H]] of furnishings.entries()){
   const j=bone(origin,x,0,z);
   if(idx<2){
    for(let a of [-1,1])for(let b of [-1,1])box(j,a*(w-.134),H/2,b*(d-.123),.123,H-.02,.13,oak);
    box(j,0,H-.21,0,2*w-.16,.17,2*d-.15,cedar);
    for(let k=-2;k<=2;k++)box(j,k*w*.4,H-.065,0,w*.39,.13,2*d,[0xa36334,0xcb8546,0xb8783b][(k+2)%3]);
    const q=bone(j,.14,H,-.17);
    if(!idx){
     for(let k=0;k<3;k++)box(q,-.23,.054+.093*k,-.22,.51-.048*k,.085,.405,[0x28434b,0xecc586,0x973c24][k]);
     bulb(q,-.14,.103,.52,.294,.119,.243,0xe3924d);
     for(let k=0;k<4;k++)bulb(q,-.24+.15*(k%2),.21+.033*k,.47+.13*Math.floor(k/2),.097,.096,.097,k===2?0x849737:0xc23e29)
    }
    box(q,.084,.04,.17,.251,.07,.23,0x483334);
    box(q,.084,.206,.17,.153,.29,.15,0xffdfae);
    bulb(q,.084,.417,.17,.054,.115,.054,0xffc049);
   }else{
    let p=(a,t,r)=>j(w*r*sin(a),.14+(H-.14)*t,w*r*cos(a));
    for(let k=0;k<16;k++){
     let a=k*tau/16,b=(k+1)*tau/16;
     const hoop=(t,u,r,s,c)=>face(p(a,t,r),p(b,t,r),p(b,u,s),p(a,u,s),c,.86+.18*cos(a));
     let col=[0xad6532,0xbc7744,0x92502a,0xc68446][k%4];
     hoop(0,.5,.84,1,col);hoop(.5,1,1,.84,col);
     for(let t of [.125,.5,.875])hoop(t-.041,t+.041,1.033-.32*abs(.5-t),1.033-.32*abs(.5-t),0x393039);
     hoop(1,1,.84,.736,0xe69855);hoop(1,.963,.736,.736,oak);hoop(.963,.963,.736,0,cedar)
    }
   }
  }
 }
 // Fold each leaf along a centre rib. Let the tips catch the breeze.
 function sprig(j,x,y,z,dx,dy,dz,w,col,weight=1){
  let A=j(x,y,z),B=j(x+dx,y+dy,z+dz),M=j(x+dx*.52,y+dy*.52+.032,z+dz*.52+.028);
  let d=hyp(dx,dy)||1;
  for(let a of [-1,1]){
   let P=j(x+.43*dx+a*w*dy/d,y+.43*dy-a*w*dx/d,z+.43*dz);
   for(let [v,f] of [[A,0],[M,.53],[P,.47],[M,.53],[B,1],[P,.47]]){
    flutterWeight=f*weight;point(v,col,.96+.11*a+.09*f)
   }
  }
  flutterWeight=0
 }
 function garland(j,x,y,z,h,seed){
  let n=Math.ceil(h*8),a=x;
  for(let i=0;i<n;i++){
   let t=i/n,b=x+.092*sin(t*5+seed),Y=y-t*h,side=i%2?1:-1;
   box(j,(a+b)/2,Y+.046,z,.024,.167,.024,0x48542b,(b-a)*7);
   let l=(.17+.14*rand())*(1-.4*t);
   sprig(j,b,Y,z,side*l,-l*.82,.115,l*.43,[0x7d9a37,0xa6be48,0x568237,0x598740,0x91ac30][(i+seed)%5],.68+t);
   if(i%5===1){
    flutterWeight=.54;
    for(let k=0;k<3;k++)bulb(j,b-.045*side,Y-.064*k,z+.091,.048,.056,.046,[0x955cb1,0xc58be1,0xf3bee7][k],5);
    flutterWeight=0
   }
   a=b
  }
 }
 function star(j,x,y,z,R,col){
  let p=(k,r)=>j(x+R*r*sin(k*pi/4)*.79,y+R*r*cos(k*pi/4),z);
  for(let k=0;k<8;k+=2)face(j(x,y,z+.023),p(k-1,.36),p(k,1),p(k+1,.36),col,k===0?1.12:1)
 }
 function flowers(j,x,y,z,w){
  box(j,x,y,z,w,.27,.36,0x226365);
  for(let a of [-1,1])box(j,x+w*.39*a,y,z+.182,.053,.254,.04,0xe1ad65);
  star(j,x,y,z+.19,.108,0xffdb86);box(j,x,y+.114,z,w+.074,.068,.413,honey);
  for(let i=0;i<13;i++){
   let X=x+w*(rand()-.5),Y=y+.19+.11*rand();
   bulb(j,X,Y,z+.09,.132,.121,.145,[0x829b38,0x537635,0x436c43][i%3],5);
   flutterWeight=.6;bulb(j,X,Y+.09,z+.176,.078,.082,.073,[0xffaeac,0xffe9b9,0xe57579,0xffcc4e][i%4],5);flutterWeight=0
  }
 }
 part('floor',()=>{
  box(origin,0,.044,0,7.28,.13,6.33,rim);
  for(let i=0;i<23;i++)box(origin,0,.119,-2.97+i*.27,7.11,.042,.265,[0xb77546,0xb07247,0xbf8250][i%3]);
  for(let i=0;i<3;i++)box(origin,0,.06,3.27+i*.25,2.43,.16,.238,cedar);
  for(let k=0;k<7;k++)rand();
  // Woven central rug with a repeating leaf motif.
  box(origin,0,.15,.32,3.08,.018,3.43,0x733126);
  for(let s of [-1,1]){
   box(origin,s*1.41,.161,.32,.043,.007,3.28,0xeebb71);
   box(origin,0,.161,.32+s*1.58,2.88,.007,.044,0xeebb71);
   for(let i=0;i<20;i++)box(origin,-1.42+i*.15,.15,.32+s*1.762,.067,.01,.105,0xeacfa5)
  }
  let diamond=[[1.13,0xc5a26a],[1.,0x63272a],[.64,0xcd713b],[.39,0xeec380],[0,0]];
  for(let i=0;i<4;i++)for(let k=0;k<4;k++){
   let p=(n,a)=>origin(diamond[n][0]*cos(a*pi/2),.185,.32+diamond[n][0]*sin(a*pi/2));
   face(p(i,k),p(i,k+1),p(i+1,k+1),p(i+1,k),diamond[i][1])
  }
  // Meadow plants nestle into the stone footings and the path.
  for(let side of [-1,1])for(let k=0;k<22;k++){
   let a=k<14?1.45+rand()*2.37:.72+rand()*.66,b=k<14?3.42+.72*rand():4.4+rand()*2.15;
   let X=a*side,h=k<14?.22+.39*rand():.14+.17*rand();
   for(let i=0;i<7;i++){
    let t=tau*i/7;
    sprig(origin,X,0,b,h*cos(t),h*(.52+.62*rand()),h*sin(t),h*.159,[0x517935,0x81a537,0xb0bf44,0x719638][i%4])
   }
   if(k%3===1){
    let p=bone(origin,X,0,b);box(p,0,h*.52,0,.019,h,.019,0x628334);
    for(let i=0;i<5;i++)bulb(p,.068*sin(i*tau/5),h+.064*cos(i*tau/5),0,.055,.055,.042,k%2?0xffeac1:0xe3b4ee,5);
    bulb(p,0,h,.047,.052,.052,.049,0xfcc450,5)
   }
  }
  furniture();
  for(const s of [1]){
   const j=bone(origin,2.56*s,0,-.96);
   box(j,0,.36,0,1.39,.24,2.69,oak);
   box(j,0,.75,-1.27,1.43,.94,.125,cedar);
   for(const a of [-1,1])for(const b of [-1,1]){
    box(j,a*.654,.57,b*1.27,.127,b<0?1.17:.86,.123,oak);
    bulb(j,a*.654,b<0?1.17:1.27*.68,b*1.27,.092,.098,.092,honey)
   }
   box(j,0,.579,0,1.29,.226,2.48,0xffebc8);
   bulb(j,0,.761,-.859,.554,.137,.304,0xfff1ca,14);
   const quilt=0x367a81;
   for(let a of [-1,1])for(let k=0;k<12;k++){
    box(j,a*.553,.763,-.377+.105*k,.048,.008,.063,0xf3c686)
   }
   box(j,0,.709,.32,1.347,.087,1.84,quilt);
   for(let a of [-1,1])box(j,a*.65,.593,.32,.066,.285,1.84,quilt);
   for(let a of [-.51,.94,1.03])box(j,0,.755,a,1.347,.013,.045,0xfbd597);
   box(j,0,.797,-.546,1.341,.093,.203,0xffdfb2);
   for(let i=-1;i<=1;i++)face(j(i*.36,.76,.062),j(i*.36+.121,.76,.22),j(i*.36,.76,.378),j(i*.36-.121,.76,.22),0xfac47f)
  }
 });
 for(const s of [-1,1])part(s>0?'right':'left',()=>{
  let j=bone(origin,s*3.55,0,0,0,s*pi/2);
  for(let k=0;k<9;k++)timber(j,0,.235+k*.331,6.89+.11*(k%2),k);
  for(let i of [-3,-1.42,1.42,3])box(j,i,1.59,0,.153,3.18,.31,oak);
  for(let h of [.32,2.96])box(j,0,h,0,6.42,.19,.31,oak);
  if(s>0){
   // A little framed painting of the valley above the pillow.
   const art=bone(j,-1.98,1.98,-.242,0,pi);
   box(art,0,0,0,.954,.783,.086,0x62331f);
   box(art,0,0,.046,.877,.707,.021,0xe3b46a);
   box(art,0,0,.065,.789,.62,.022,0xffd59c);
   round(art,.137,.106,.084,.106,.106,0xd86f38);
   for(let k=0;k<3;k++){
    let z=.091+k*.012;
    for(let b=0;b<10;b++){
     let p=(i,h)=>art(-.392+i*.0784,h?-.026-.095*k+.093*sin(i*.69+2*k):-.307,z);
     face(p(b,0),p(b+1,0),p(b+1,1),p(b,1),[0x94aaa1,0x438480,0x215258][k])
    }
   }
  }
  if(s<0){
   // Drying rack above the work table.
   box(j,0,2.78,-.33,2.54,.066,.081,cedar);
   for(let a of [-1,1])for(let i=0;i<2;i++){
    let u=a*(.77+i*.32),h=2.49-.12*rand();
    box(j,u,(h+2.78)/2,-.336,.023,2.78-h,.023,0xd5b26a);
    for(let k=-2;k<=2;k++)sprig(j,u,h,-.34,k*.079,-.29-.18*rand(),-.11,.061,k%2?0x719048:0xa0ad48,.17);
    box(j,u,h-.03,-.36,.105,.054,.087,0xe4b472)
   }
  }
  for(let a of [-1,1]){
   for(let i=-1;i<=1;i++)box(j,.919*a+i*.106,1.886,.233,.098,1.24,.093,i?0x397571:0x41847a);
   for(let y of [1.47,2.24])box(j,.919*a,y,.296,.377,.07,.067,0x77432c);
   star(j,.919*a,1.89,.312,.155,0xffdc8a)
  }
  for(let dir of [-1,1])window(bone(j,0,0,0,0,dir<0?pi:0),0,1.89,.21,.657)
 });
 for(const s of [-1,1])part(s>0?'front':'back',()=>{
  let j=bone(origin,0,0,s*3.1,0,s<0?pi:0);
  for(let k=0;k<9;k++){
   const w=3.94-.09*(k%2),y=.22+.331*k;
   if(s<0||k===8)timber(j,0,y,w*2,k);
   else for(let a of [-1,1])timber(j,a*(w+.91)/2,y,w-.91,k)
  }
  for(let a of [-1,1]){
   for(let u of [.96,3.49])box(j,a*u,1.55,0,.17,3.1,.464,oak);
   box(j,2.21*a,.31,0,2.45,.31,.31,oak);
   box(j,a*3.16,2.62,0,.93,.127,.446,oak,a*.78);
   for(let i=0;i<6;i++)box(j,a*(1.22+.423*i),.23,.161,.409,.332+.08*rand(),.213,[0x827876,0xa09383,0x787580][i%3]);
   window(j,2.15*a,1.756,.213,.688);
   window(bone(j,0,0,0,0,pi),2.15*a,1.756,.213,.688);
   flowers(j,2.15*a,.936,.29,1.55)
  }
  box(j,0,3.01,0,7.29,.193,.382,oak);
  if(s>0){
   box(j,0,2.69,0,2.31,.27,.484,cedar);
   // Bracketed rain hood, with a brass star over the threshold.
   let aw=bone(j,0,3.022,.508,.253);
   box(aw,0,0,0,3.04,.14,1.043,oak);
   for(let k=-6;k<=6;k++)box(aw,k*.233,.092,0,.226,.096,1.135,k%2?0x36706a:0x498578);
   box(aw,0,0,.555,3.14,.132,.107,0xc4874c);
   box(j,0,2.837,1.139,.331,.331,.086,0x274547,pi/4);
   star(j,0,2.837,1.19,.215,0xffc452);
   for(let a of [-1,1]){
    box(j,1.22*a,2.665,.56,.126,.138,.723,0x774529);
    box(j,1.163*a,2.514,.367,.039,.298,.04,0x3d3030);
    garland(j,1.44*a,2.95,1.114,.38,a+2);
    for(let k of [-1,1])box(j,1.163*a+.102*k,2.117,.477,.023,.43,.027,0x593324)
   }
   for(let a of [-1,1]){
    box(j,a*1.163,2.117,.365,.245,.423,.238,0xffc665);
    for(let y of [1.88,2.36])box(j,a*1.163,y,.365,.331,.087,.325,rim)
   }
  }
 });
 part('door',()=>{
  const j=bone(origin,0,0,3.1);
  box(j,0,1.383,0,1.78,2.50,.104,rim);
  for(let i=-3;i<=3;i++)box(j,i*.25,1.383,0,.243,2.46,.139,i%2?0x347875:0x286966);
  for(let s of [-1,1]){
   const p=bone(j,0,0,0,0,s<0?pi:0);window(p,0,1.913,.08,.343);
   for(let y of [.52,1.39])box(p,0,y,.092,1.74,.114,.074,oak);
   bulb(p,.62*s,1.19,.165,.082,.081,.081,0xf4b449)
  }
 });
 part('stove',()=>{
  const j=bone(origin,0,0,-2.39);
  box(j,0,.219,-.079,2.19,.197,1.21,0x766669);
  box(j,0,1.02,-.484,1.88,1.66,.177,0x382633);
  for(let k=0;k<6;k++)for(let side of [-1,1])
   box(j,.797*side,.46+.32*k,-.04,.38+.08*rand(),.31,.9,[0x857473,0xa49381,0x847c79][(k+side+3)%3]);
  for(let i=0;i<4;i++)box(j,(i-1.5)*.31,1.746,-.01,.299,.45,.83,0x9a8e84);
  box(j,0,2.02,-.06,2.3,.176,1.12,oak);
  box(j,0,2.61,-.18,1.52,1.02,.72,0x807578);
  for(let i=0;i<3;i++){
   box(j,(i-1)*.48,.406,.095,.65,.16,.31,0x47232a,i*.22);
   box(j,.52+i*.154,2.27,.343,.099,.28+i*.059,.107,0xffdfb1);
   bulb(j,.52+i*.154,2.48+i*.03,.343,.041,.087,.041,0xffbc36)
  }
  for(const s of [-1,1]){
   box(j,1.371*s,.48,-.25,.629,.63,.61,cedar);
   box(j,1.371*s,.83,-.25,.703,.101,.67,honey);
   for(let k=0;k<3;k++)box(j,1.37*s,.937+.111*k,-.21,.368+.071*rand(),.094,.32,[0x315368,0xa9472c,0x548464][k])
  }
 });
 part('roof',()=>{
  // Roof, fascia, underside and both gables share these exact stations.
  let roof=t=>6.02-3.84*t+.74*t*t;
  for(let s of [-1,1]){
   const g=bone(origin,0,0,s*3.1,0,s<0?pi:0);
   for(let i=0;i<13;i++){
    const a=i/13,b=(i+1)/13;
    let p=(t,z,h)=>origin(s*4.18*t,roof(t)+h,z);
    face(p(a,-3.82,-.17),p(a,3.82,-.17),p(b,3.82,-.17),p(b,-3.82,-.17),0x46251d);
    face(p(a,-3.82,0),p(a,3.82,0),p(b,3.82,0),p(b,-3.82,0),0x242127);
    for(let end of [-1,1]){
     const z=end*3.82;
     face(p(a,z,-.17),p(b,z,-.17),p(b,z,.167),p(a,z,.167),oak);
     face(p(a,z,.167),p(b,z,.167),p(b,z-end*.152,.167),p(a,z-end*.152,.167),cedar);
     for(let h of [-.136,.072])face(p(a,z+end*.012,h),p(b,z+end*.012,h),p(b,z+end*.012,h+.047),p(a,z+end*.012,h+.047),honey);
     if(i<11)face(g(4.18*a*end,2.956,0),g(4.18*b*end,2.956,0),g(4.18*b*end,roof(b)-.084,0),g(4.18*a*end,roof(a)-.084,0),i%2?0xa65b30:0x99502c);
    }
    for(let k=0;k<18;k++){
     const l=-3.672+k*.408,u=l+.402;
     let c=[0x37534a,0x3f594f,0x465f52,0x536959,0x364844][Math.floor(rand()*5)];
     if(i>8&&sin(k*.8+i*.34)+rand()>.99)c=rand()<.5?0x71873c:0x819045;
     let h=.11+.029*rand();
     face(p(a,l,.024),p(a,u,.024),p(b,u,h),p(b,l,h),c);
     face(p(b,l,h),p(b,u,h),p(b,u,0),p(b,l,0),c,.58);
     for(let z of [l,u])face(p(a,z,0),p(a,z,.024),p(b,z,h),p(b,z,0),c,.76)
    }
   }
   box(origin,4.18*s,2.832,0,.145,.218,7.653,oak);
   box(origin,3.55*s,3.099,0,.39,.41,7.39,cedar);
   for(let a of [-1,1])box(g,a*1.53,3.59,.043,.159,1.21,.216,oak);
   window(g,0,4.189,.107,.679);box(g,0,3.48,.161,1.665,.106,.309,cedar);
   for(let a of [-1,1]){
    garland(g,3.64*a,3.32,.59,1.06+rand(),a+2);
    garland(g,3.17*a,3.52,.73,.49+rand()*.44,a+3);
    for(let k=0;k<19;k++){
     let t=.53+.47*rand(),z=.45+.26*rand();
     bulb(g,4.18*t*a,roof(t)+.147,z,.121+.102*rand(),.078+.109*rand(),.126,[0x557833,0x8ea634,0x708b37][k%3],6)
    }
    for(let k=0;k<5;k++){
     let t=.55+k*.079;
     if(rand()>.41)garland(g,4.18*t*a,roof(t)+.069,.783,.33+.53*rand(),k)
    }
   }
   for(let k=0;k<39;k++){
    let d=k/38;
    bulb(g,3.51*s+.115*sin(k)+.14*rand(),3.19-2.35*d,.324,.115+.12*rand(),.138,.112,[0x739340,0x456237,0x8fa740][k%3],5)
   }
  }
  for(let a of [-1,1]){
   for(let k=0;k<68;k++){
    let z=-3.6+rand()*7.2,t=.89+.116*rand();
    if(sin(z*3+a)+rand()<.12)continue;
    bulb(origin,4.18*t*a,roof(t)+.093,z,.189,.071+.148*rand(),.234,[0x537139,0x819536,0x6c903c][k%3],6)
   }
   for(let k=0;k<8;k++)garland(bone(origin,4.17*a,0,0,0,a*pi/2),-3.32+k*.932,2.993,.121,.41+rand()*.71,k)
  }
  box(origin,0,6.032,0,.322,.274,7.75,oak);
  for(let k=0;k<18;k++)box(origin,0,6.16,(k-8.5)*.435,.382,.122,.429,k%2?0x405f57:0x36554c);
  const j=bone(origin,0,0,-2.57);
  for(let k=0;k<12;k++){
   let y=3.18+k*.331;
   box(j,0,y,0,1.21,.328,1.03,k%2?0x897876:0x746968);
   for(let a of [-1,1])for(let i=0;i<3;i++)box(j,(i-1)*.403,y,a*.512,.383,.306,.043,[0x9c877c,0x907875,0x877773][(i+k)%3])
  }
  box(j,0,7.064,0,1.474,.24,1.295,rim);box(j,0,7.19,0,1.17,.04,.96,0x2b252a)
 });
 part('smoke',()=>{
  for(let i=0;i<20;i++)for(let [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])buf.push(a,b,i/20,a,b,i/20,0)
 });
 return new Float32Array(buf)
}

export function canvasHome(){
 if(hyp(st.x-hut.x,st.z-hut.z)>36)return;
 let faces=[];
 for(const part of cottageView()){
  if(part.tag==='door'&&hut.door>.32)continue;
  for(let n=part.start*7;n<(part.start+part.count)*7;n+=21){
   const v=[0,7,14].map(i=>P(st.houseMesh[n+i],st.houseMesh[n+i+1],st.houseMesh[n+i+2]));
   if(v.every(p=>p[3]>.08))faces.push([v,v[0][3]+v[1][3]+v[2][3],'rgb('+[3,4,5].map(i=>Math.round(255*st.houseMesh[n+i])).join(',')+')'])
  }
 }
 for(const [v,d,col] of faces.sort((a,b)=>b[1]-a[1]))poly(v,col,.55)
}

export function buildAllTreeRoots(){
 const data=[],tau=2*pi;
 const woodPalette=[0x775047,0x885746,0x9b674b,0x865341,0xaa7853,0x70453b];
 const grassPalette=[0x55a16d,0x83b761,0xb3cf70];
 function barkCenter(h){
  return [.22*sin(h*1.36)-.17*(h/4.68),.128*sin(h*1.65)]
 }
 function barkR(h,a){
  return .686-.098*h+.64*Math.exp(-3.2*h)+.07*sin(2.6*h)+
    (.064+.155*Math.exp(-2*h))*sin(7*a+.33*h)+.035*sin(15*a+h)
 }
 // Exact world-space point on bark(h, a) with radial scaling strictly about the trunk centerline.
 function trunkPt(tx,tz,treeY,cRot,sRot,size,isSap,h,a,radialScale=1){
  let lx,lz;
  if(isSap){
   const r=mix(.23,.175,cl(h/.42))*radialScale;
   lx=r*cos(a)*3*size;lz=r*sin(a)*3*size
  }else{
   const [cxL,czL]=barkCenter(h);
   const b=a+.31*sin(1.37*h)+.13*h,r=barkR(h,a)*radialScale;
   lx=(cxL+r*cos(b))*3*size;lz=(czL+r*sin(b))*3*size
  }
  return [tx+lx*cRot-lz*sRot,treeY+h*3*size,tz+lx*sRot+lz*cRot]
 }
 function rootGround(wx,wz){
  const h=hillHeight(wx,wz);
  return lakeDist(wx,wz)<1.02?min(h,lakeBed(lakeDist(wx,wz))):h
 }
 function blocked(wx,wz){
  if(lakeDist(wx,wz)<1.03||pathDist(wx,wz)<.88||penDist(wx,wz)<.15)return true;
  if(abs(wx-hut.x)<hut.w+.3&&abs(wz-hut.z)<hut.d+.3)return true;
  return rocks.some(o=>rockRadius(o,wx,wz)<1+.18/o.extent)
 }
 function emit(wx,wy,wz,col,k,w=0,tint=null){
  const tr=tint?tint[0]:1,tg=tint?tint[1]:1,tb=tint?tint[2]:1;
  data.push(wx,wy,wz,k*(col>>16)*tr/255,k*(col>>8&255)*tg/255,k*(col&255)*tb/255,w)
 }
 function clampDist(ox,oz,ang,desired,minLen){
  for(let d=minLen;d<=desired;d+=.25){
   if(blocked(ox+d*cos(ang),oz+d*sin(ang)))return max(minLen,d-.35)
  }
  return desired
 }
 for(let idx=0;idx<grove.length;idx++){
  const [tx,tz,rot,size]=grove[idx],stand=stands[idx];
  const isWillow=idx===willowIdx,isSap=size<.2;
  const tint=isWillow?[.86,.98,.94]:null;
  const treeY=hillHeight(tx,tz),cRot=cos(rot),sRot=sin(rot);
  let seed=1409+idx*733;const random=()=>rnd(seed++);
  const startVert=data.length/7;
  // Local terrain gradient guides downhill buttress length & thickness.
  const e=.6;
  const gx=(hillHeight(tx+e,tz)-hillHeight(tx-e,tz))/(2*e);
  const gz=(hillHeight(tx,tz+e)-hillHeight(tx,tz-e))/(2*e);

  // 1. Multi-band curved ground-collar skirt: tucked slightly inside h=0.02 (zero Z-fighting),
  //    exact match to bark(0, a) at treeY, then flaring smoothly down into the hillside.
  const segs=isSap?12:48;
  let prevCollar=null;
  for(let i=0;i<=segs;i++){
   const a=i*tau/segs;
   const pSeal=trunkPt(tx,tz,treeY,cRot,sRot,size,isSap,.02,a,.985);
   const p0=trunkPt(tx,tz,treeY,cRot,sRot,size,isSap,0,a,1.0);
   const gy0=rootGround(p0[0],p0[2]);
   const downSlope=cl((treeY-gy0)/max(.25,size),0,1.4);
   const pMid=trunkPt(tx,tz,treeY,cRot,sRot,size,isSap,0,a,1.05+.10*downSlope);
   const pGnd=trunkPt(tx,tz,treeY,cRot,sRot,size,isSap,0,a,1.12+.20*downSlope);
   const pBot=trunkPt(tx,tz,treeY,cRot,sRot,size,isSap,0,a,1.16+.26*downSlope);
   const gyM=rootGround(pMid[0],pMid[2]),gyG=rootGround(pGnd[0],pGnd[2]),gyB=rootGround(pBot[0],pBot[2]);
   pMid[1]=min(treeY,mix(treeY,gyM,.55))-.02;
   pGnd[1]=min(treeY,gyG)-.06;
   pBot[1]=min(treeY,gyB)-.36;
   const k=.85-.16*cos(a+.7)-.11*sin(a);
   const col=woodPalette[i%woodPalette.length];
   const cur=[pSeal,p0,pMid,pGnd,pBot];
   if(prevCollar)for(let b=0;b<4;b++){
    const A=prevCollar[b],B=cur[b],C=cur[b+1],D=prevCollar[b+1];
    for(const v of [A,B,C,A,C,D])emit(v[0],v[1],v[2],col,k,0,tint);
    if(b===1||b===2){bakeTreeTri(stand,A,B,C);bakeTreeTri(stand,A,C,D)}
   }
   prevCollar=cur
  }

  // Build one curved, slope-hugging root tube (primary or secondary forked rootlet).
  // Cross-section tilt ramps in gradually from k=0 so the anchored start ring never swings out of the trunk.
  function emitRoot(spine,nSides,colBase,bake=true){
   const nPts=spine.length;
   let prevRing=null;
   for(let k=0;k<nPts;k++){
    const [wx,cy,wz,rW,rH,gy,t,tExit]=spine[k];
    const pPrev=spine[max(0,k-1)],pNext=spine[min(nPts-1,k+1)];
    let txv=pNext[0]-pPrev[0],tyv=pNext[1]-pPrev[1],tzv=pNext[2]-pPrev[2];
    const tl=hyp(txv,tyv,tzv)||1;txv/=tl;tyv/=tl;tzv/=tl;
    const hLen=hyp(txv,tzv)||1e-5;
    const rx=-tzv/hLen,rz=txv/hLen;
    const tiltScale=smooth(0,.28,t);
    const ux=-txv*tyv/hLen*tiltScale,uy=mix(1,hLen,tiltScale),uz=-tzv*tyv/hLen*tiltScale;
    const ring=[];
    for(let i=0;i<=nSides;i++){
     const theta=i*tau/nSides;
     const cs=cos(theta),sn=sin(theta);
     const vx=wx+(rx*cs*rW+ux*sn*rH);
     const vz=wz+(rz*cs*rW+uz*sn*rH);
     let vy=cy+uy*sn*rH;
     const gyV=rootGround(vx,vz);
     // Smoothly press the lower arc into the soil once emerging from the trunk so zero slivers appear.
     if(sn<.12){
      const bury=mix(.06,.14,cl(-sn))*max(.35,size);
      const buryW=smooth(tExit*.55,tExit*.95,t);
      if(buryW>0)vy=min(vy,mix(vy,gyV-bury,buryW));
      else if(sn<-.25)vy=min(vy,gyV-.04)
     }else if(k===nPts-1){
      vy=min(vy,gyV-.03)
     }else if(t>tExit*.85){
      vy=max(vy,gyV+.014*(1-smooth(.68,1,t)))
     }
     ring.push([vx,vy,vz,.76+.29*sn])
    }
    if(prevRing)for(let i=0;i<nSides;i++){
     const A=prevRing[i],B=prevRing[i+1],C=ring[i+1],D=ring[i];
     const col=woodPalette[(i+colBase)%woodPalette.length];
     for(const p of [A,B,C,A,C,D])emit(p[0],p[1],p[2],col,p[3],0,tint);
     if(bake&&sin((i+.5)*tau/nSides)>-.15){
      bakeTreeTri(stand,A,B,C);bakeTreeTri(stand,A,C,D)
     }
    }
    prevRing=ring
   }
  }

  // 2. Variable primary buttress roots rooted deep inside the trunk core and emerging smoothly onto the terrain.
  const nRoots=isSap?4+Math.floor(random()*3):isWillow?10+Math.floor(random()*4):7+Math.floor(random()*6);
  const baseAng=rot+random()*tau;
  let maxReach=isSap?.55:3.8*size;
  for(let j=0;j<nRoots;j++){
   const ang=baseAng+(j+(random()-.5)*.48)*(tau/nRoots);
   const dirX=cos(ang),dirZ=sin(ang);
   const slopeAlong=gx*dirX+gz*dirZ; // >0 uphill, <0 downhill
   const downBoost=cl(-slopeAlong/.28,-.5,1);
   const aLocal=ang-rot;
   const rBaseLocal=isSap?.23:barkR(0,aLocal);
   const rBarkBase=rBaseLocal*3*size;
   const gyEdge=rootGround(tx+rBarkBase*dirX,tz+rBarkBase*dirZ);
   const upHillExtra=max(0,gyEdge-treeY)/max(.05,3*size);

   // Anchor deep inside the solid trunk centerline so open root ends can NEVER poke out or separate.
   const hStartLocal=min(isSap?.45:.85,isSap?.10+.06*random()+upHillExtra*.65:.34+.16*random()+.08*max(0,downBoost)+upHillExtra*.65);
   const [cxL,czL]=isSap?[0,0]:barkCenter(hStartLocal);
   const trCx=tx+(cxL*cRot-czL*sRot)*3*size,trCz=tz+(cxL*sRot+czL*cRot)*3*size;
   const rStart=(isSap?.025:.10)*3*size;
   const baseLen=isSap?.68+.45*random():isWillow?1.75+1.05*random():1.58+1.05*random();
   let dLen=clampDist(tx,tz,ang,baseLen*(1+.24*downBoost)*3*size,isSap?.25:max(1.9,rBarkBase*1.12));
   dLen=max(dLen,rBarkBase*(isSap?1.45:1.28));
   maxReach=max(maxReach,dLen);
   const r0=(isSap?.072+.024*random():.25+.07*random())*(1+(isSap?.14:.12)*max(0,downBoost))*3*size;
   const hStartWorld=treeY+hStartLocal*3*size;
   const tExit=cl((rBarkBase-rStart)/max(.01,dLen-rStart),.22,.65);
   const wobAmp=(random()-.5)*.24,wobFreq=1+random()*1.0,wobPh=random()*tau;
   const nSteps=isSap?7:10,nSides=isSap?6:10;
   const spine=[],path2D=[];
   for(let k=0;k<=nSteps;k++){
    const t=k/nSteps;
    const ox=mix(trCx,tx,smooth(0,.35,t)),oz=mix(trCz,tz,smooth(0,.35,t));
    const curAng=ang+wobAmp*sin(pi*t*wobFreq)*smooth(.15,.9,t)+.045*sin(3*t+wobPh)*smooth(.2,1,t);
    const rad=mix(rStart,dLen,t);
    const wx=ox+rad*cos(curAng),wz=oz+rad*sin(curAng);
    const gy=rootGround(wx,wz);
    const rBase=k===nSteps?.012*size:r0*(1-.92*Math.pow(t,.88));
    const inPinch=mix(.68,1,smooth(0,.22,t));
    const rH=rBase*inPinch*mix(1.12,.85,smooth(0,.55,t));
    const rW=rBase*inPinch*mix(.92,1.18,smooth(.15,.72,t));
    const buttress=treeY+(hStartWorld-treeY)*Math.pow(1-t,2.5);
    const embed=.44*(1-smooth(.58,1,t))-.60*smooth(.70,1,t);
    const hug=gy+rH*embed;
    const hugW=smooth(tExit*.30,tExit*1.05,t);
    let cy=mix(max(buttress,gy+rH*.15*(1-t)),hug,hugW);
    if(t>=tExit*.9)cy=max(cy,gy-rH*.45);
    spine.push([wx,cy,wz,rW,rH,gy,t,tExit]);
    path2D.push([wx,cy+rH*.35,wz,rW])
   }
   emitRoot(spine,nSides,j,true);
   stand.rootPaths.push(path2D);

   // 3. Secondary forked lateral rootlet branching cleanly outside the trunk flare.
   if(!isSap&&random()<(downBoost>.15?.52:.36)){
    const fk=cl(Math.ceil(tExit*nSteps)+Math.floor(random()*2),3,nSteps-3);
    const parent=spine[fk];
    const side=random()<.5?-1:1;
    const fAng=ang+side*(.48+.52*random());
    const fLen=clampDist(parent[0],parent[2],fAng,(.65+.55*random())*3*size*(1+.18*max(0,downBoost)),.35);
    const fSteps=6,fSpine=[];
    for(let m=0;m<=fSteps;m++){
     const u=m/fSteps;
     const curA=fAng+side*.12*sin(pi*u);
     const wx=parent[0]+fLen*u*cos(curA);
     const wz=parent[2]+fLen*u*sin(curA);
     const gy=rootGround(wx,wz);
     const rB=m===fSteps?.01*size:parent[3]*.58*(1-.88*Math.pow(u,.85));
     const pinch=mix(.75,1,smooth(0,.25,u));
     const rH=rB*pinch*.9,rW=rB*pinch*1.12;
     const emb=.44*(1-smooth(.50,1,u))-.60*smooth(.64,1,u);
     const cy=u===0?parent[1]-parent[4]*.12:mix(parent[1],gy+rH*emb,smooth(0,.35,u));
     fSpine.push([wx,cy,wz,rW,rH,gy,u,.15])
    }
    emitRoot(fSpine,6,j+3,true)
   }
  }
  stand.rMax=maxReach+.65;

  // 4. Terrain-hugging oak base grass tufts seated on true hillHeight around the root flare.
  if(!isSap&&!isWillow){
   const nTufts=115+Math.floor(random()*30);
   for(let j=0;j<nTufts;j++){
    const a=random()*tau,rad=(1.12+random()**1.7*1.25)*3*size;
    const wx=tx+cos(a)*rad,wz=tz+sin(a)*rad;
    if(pathDist(wx,wz)<.88||lakeDist(wx,wz)<1.02)continue;
    const gy=hillHeight(wx,wz);
    for(let i=0;i<5;i++){
     const h=(.07+.24*random())*3*size,d=cos(i*2.4),s=sin(i*2.4),w=.033*3*size;
     const col=grassPalette[i%3];
     emit(wx-w*s,gy+.01,wz+w*d,col,.93,0);
     emit(wx+.67*d*h,gy+h,wz+.67*s*h,col,.93,.66);
     emit(wx+w*s,gy+.01,wz-w*d,col,.93,.66*.58)
    }
   }
  }
  rootRanges.push({start:startVert,count:data.length/7-startVert})
 }
 return new Float32Array(data)
}

export function buildTerrain(){
 const out=[];
 function emit(X,Z){
  const Y=hillHeight(X,Z),e=.35;
  const nx=(hillHeight(X-e,Z)-hillHeight(X+e,Z))/(2*e);
  const nz=(hillHeight(X,Z-e)-hillHeight(X,Z+e))/(2*e);
  const nl=hyp(nx,1,nz)||1;
  out.push(X,Y,Z,nx/nl,1/nl,nz/nl,0)
 }
 function cell(x0,z0,x1,z1){
  emit(x0,z0);emit(x1,z0);emit(x1,z1);
  emit(x0,z0);emit(x1,z1);emit(x0,z1)
 }
 const xMin=-40,xMax=81,zMin=-36,zMax=53,step=1;
 for(let gx=xMin;gx<xMax;gx+=step)for(let gz=zMin;gz<zMax;gz+=step)cell(gx,gz,gx+step,gz+step);
 // Outer meadow skirt out to +/-200m meeting the dense hillside grid cleanly!
 const far=200;
 for(let gx=xMin;gx<xMax;gx+=step){cell(gx,-far,gx+step,zMin);cell(gx,zMax,gx+step,far)}
 for(let gz=zMin;gz<zMax;gz+=step){cell(-far,gz,xMin,gz+step);cell(xMax,gz,far,gz+step)}
 cell(-far,-far,xMin,zMin);cell(xMax,-far,far,zMin);cell(-far,zMax,xMin,far);cell(xMax,zMax,far,far);
 return new Float32Array(out)
}

export function initWorld() {
 st.gust = front(4.5, 1);
 ridge.length = 0;
 ridge.push(...[[56.7,36.5,2.25,1.28],[58.8,33.6,3.32,1.44],[59.2,30.4,1.53,.91],
 [57.6,27.8,1.18,.82],[53.5,38.6,1.33,.95],[48.3,37.4,.92,.67],[49,26.9,.88,.69],
 [45.6,33.8,1.07,.71]].map(([x,z,rise,size],idx)=>{
 const src=rocks[idx%2?2:1],base=hillHeight(x,z),h=base+rise,a=idx*2.4;
 return {x,z,name:'Hollow stone',h,base,jumpOnly:rise>1.9,col:idx%2?0x829190:0x929c94,
  ring:src.ring.map(([u,v])=>[size*(u*cos(a)-v*sin(a)),size*(v*cos(a)+u*sin(a))]),
  bands:[[1,0],...src.bands.map(([k,t])=>[k,(base-.2+(rise+.2)*t)/h])]}
}));
 rocks.push(...ridge);
 for (const o of [...rocks, ...shoreStones]) {
  o.edges = o.ring.map(([a, b], i) => {
   const [u, v] = o.ring[(i + 1) % o.ring.length], l = hyp(v - b, a - u), nx = (v - b) / l, nz = (a - u) / l;
   return [nx, nz, a * nx + b * nz];
  });
  o.extent = max(...o.ring.map(p => hyp(...p)));
 }
 poolLogs.length = 0;
 poolLogs.push(...[[pond.x-2.60,pond.z-2.28,.58,1.50,.26,1],[pond.x+1.75,pond.z+2.58,-.34,1.42,.23,0]].map(([x,z,a,l,r,id])=>({
 x,z,l,r,id,c:cos(a),s:sin(a),log:true,wet:true,heights:new Float32Array(401*161),
 point:logs[0].point
})));
 logs.push(...poolLogs);
 st.oak = grow();
 for (let i = 1; i <= 21; i++) releaseLeaf(i * 13, true);
 st.houseMesh = buildHouse();
 st.smokeBatch = cottageParts.pop();
 st.treeRoots = buildAllTreeRoots();
 st.terrainMesh = buildTerrain();
}
