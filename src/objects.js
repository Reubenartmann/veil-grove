// src/objects.js - Props, boulders, logs, brambles, bench, weapons, chest, undergrowth, and surface grounding.
import { boars } from './creatures.js';
import { brass, ironInside, ironSteel, leathWarm, onTable } from './player.js';
import { P, line, oval, poly } from './renderer.js';
import { T, abs, bench, berry, bone, chestItems, cl, cos, fungi, hyp, identity, limb, max, mesh, min, mint, mix, pi, radius, rnd, sin, smooth, st, tower, willowIdx } from './state.js';
import { fireFooting, grove, hearth, hearthGeometry, hillHeight, houseChest, hut, lakeDist, lakePoint, pathDist, pen, penDist, penWorld, pond, poolFloor, poolGeometry, sampleTreeGrid, stands } from './world.js';

export const brambles = [
 [-2.8,-1.6,1.05,1.08],[-13.8,-8.4,1.15,1.15],[-10.8,5.8,1.00,1.02],[0.8,10.6,1.10,1.12],
 [11.4,-7.2,1.12,1.16],[1.2,-10.8,1.05,1.05],[12.2,3.2,1.08,1.10],[13.6,17.6,1.10,1.14],
 [22.4,11.4,1.18,1.20],[25.4,21.8,1.06,1.08],[-16.6,11.8,1.12,1.14],[8.6,24.4,1.08,1.10]
].map(([x,z,r,h],i)=>({x,z,r,h,seed:613+i*277}));

export const rocks = [
 {name:'Skipper',x:5.0,z:11.6,h:.36,walkable:true,col:0x9fa8aa,
  ring:[[-.83,-.18],[-.53,-.56],[.21,-.68],[.77,-.35],[.86,.16],[.46,.56],[-.21,.66],[-.73,.43]],
  bands:[[1,0],[.84,.51],[.66,.86],[.51,1]]},
 {name:'Slate',x:8.2,z:15.0,h:1.06,col:0x85979e,
  ring:[[-1.39,-.15],[-.97,-.89],[.35,-1.04],[1.12,-.76],[1.34,.18],[.85,.69],[-.71,1.02],[-1.29,.67]],
  bands:[[1,0],[.97,.24],[.92,.78],[.81,.96],[.74,1]]},
 {name:'Crown',x:11.8,z:12.2,h:1.67,col:0x939da1,
  ring:[[-1.69,-.33],[-1.29,-1.22],[-.32,-1.59],[.72,-1.39],[1.41,-.74],[1.55,.36],[1.08,1.03],[.05,1.44],[-.93,1.29],[-1.48,.86]],
  bands:[[1,0],[.97,.21],[.92,.74],[.83,.94],[.74,1]]},
 {name:'Watchstone',x:6.8,z:19.6,h:3.68,jumpOnly:true,col:0x82959e,
  ring:[[-2.18,-.65],[-1.68,-1.77],[-.25,-2.04],[1.21,-1.82],[2.05,-.96],[2.22,.47],[1.52,1.75],[.15,2.08],[-1.31,1.84],[-2.11,.92]],
  bands:[[1,0],[.965,.16],[.935,.63],[.897,.83],[.80,.969],[.743,1]]}
];

export const logs = [[-14.8,6.2,0.72,1.95,0.3,0],[14.6,-0.2,-0.58,2.35,0.43,1],[-3.4,-14.2,0.18,2.9,0.55,2],[15.6,12.6,0.82,2.15,0.37,0],[-16.8,-14.8,1.15,2.2,0.43,1],[27.2,12.4,-0.42,2.45,0.47,2]].map(([x,z,a,l,r,id])=>({
 x,z,l,r,id,c:cos(a),s:sin(a),log:true,heights:new Float32Array(401*161),
 point(u,h,v){const px=this.x+u*this.c-v*this.s,pz=this.z+u*this.s+v*this.c;return [px,h+(this.wet?0:hillHeight(px,pz)),pz]}
}));

export const poolLogs = [[pond.x-2.60,pond.z-2.28,.58,1.50,.26,1],[pond.x+1.75,pond.z+2.58,-.34,1.42,.23,0]].map(([x,z,a,l,r,id])=>({
 x,z,l,r,id,c:cos(a),s:sin(a),log:true,wet:true,heights:new Float32Array(401*161),
 point:logs[0].point
}));

export function vertex(p,col,l){
 mesh[st.cursor++]=p[0];mesh[st.cursor++]=p[1];mesh[st.cursor++]=p[2];
 mesh[st.cursor++]=(col>>16)*l/255;mesh[st.cursor++]=(col>>8&255)*l/255;mesh[st.cursor++]=(col&255)*l/255
}

export function quad(a,b,d,e,col,light=1){
 vertex(a,col,light);vertex(b,col,light);vertex(d,col,light);
 vertex(a,col,light);vertex(d,col,light);vertex(e,col,light)
}

export function loft(joint,rings,col,n=12){
 let last;
 for(let [h,w,r,u=0,v=0,tint=col] of rings){
 let row=[];
 for(let i=0;i<n;i++){let a=2*pi*i/n;row.push(joint(u+w*sin(a),h,v+r*cos(a)))}
 if(last)for(let i=0;i<n;i++){
 let k=(i+1)%n,A=last[i],B=last[k],D=row[i],dx=B[0]-A[0],dz=B[2]-A[2],dh=B[1]-A[1],rx=D[0]-A[0],rz=D[2]-A[2],rh=D[1]-A[1];
 let nx=dh*rz-dz*rh,ny=dz*rx-dx*rz,nz=dx*rh-dh*rx;
 let l=.977+.045*(-.58*nx+.76*ny-.27*nz)/(hyp(nx,ny,nz)||1);
 quad(A,B,row[k],D,tint,tint===0xfff3ae?1:l)}
 last=row
 }}

export function orb(j,w,h,r,col,n=12){
 let profile=[];
 for(let k=0;k<=7;k++){
  let a=pi*(k/7-.5);
  profile.push([h*sin(a),w*cos(a),r*cos(a)])
 }
 loft(j,profile,col,n)
}

export function cord(a,b,w,tint){
 const len=hyp(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 if(len<1e-5)return;
 loft(limb(a,b),[[-len,w,w],[0,w,w]],tint,6)
}

export function panel(a,b,c,d,tint,l0,l1,l2,l3){
 vertex(a,tint,l0);vertex(b,tint,l1);vertex(c,tint,l2);
 vertex(a,tint,l0);vertex(c,tint,l2);vertex(d,tint,l3)
}

export function brambleCollide(old){
 for(const b of brambles){
  const by=hillHeight(b.x,b.z);
  if(old>=by+b.h*.85)continue;
  const dx=st.x-b.x,dz=st.z-b.z,d=hyp(dx,dz),clear=b.r*.70+radius;
  if(d>=clear)continue;
  const nx=d>1e-6?dx/d:1,nz=d>1e-6?dz/d:0,vn=min(0,st.vx*nx+st.vz*nz);
  st.x=b.x+nx*clear;st.z=b.z+nz*clear;st.vx-=vn*nx;st.vz-=vn*nz
 }
}

export function tableModel(){
 let faces=[];
 function timber(x,y,z,u,h,v,col){
  let corners=(level)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[bench.x-z+a*v/2,y+level*h/2,bench.z+x+b*u/2]);
  let lo=corners(-1),hi=corners(1);
  faces.push([hi,col,1.08],[lo,col,.51]);
  for(let i=0;i<4;i++){
   let j=(i+1)%4;faces.push([[lo[i],lo[j],hi[j],hi[i]],col,[.8,.61,.75,.93][i]])
  }
 }
 for(let s of [-1,1]){
  for(let f of [-1,1]){
   timber(s*.91,.54,f*.425,.154,1.08,.154,0x8f5736);
   timber(s*.91,.095,f*.425,.168,.085,.168,0x57392c);
   timber(s*.91,.94,f*.505,.047,.047,.018,0xd49752)
  }
  timber(0,.976,s*.426,1.76,.194,.101,0x905134);
  timber(s*.91,.95,0,.108,.2,.80,0x77452e);
  timber(s*.91,.315,0,.12,.123,.80,0x905733)
 }
 timber(0,.315,0,1.86,.11,.10,0x74412c);
 for(let i=0;i<5;i++){
  let z=(i-2)*.244;
  timber(0,1.15,z,2.26,.14,.238,[0xb47343,0xc3894d,0xb87a47,0x9d633e,0xc0874e][i]);
  for(let j of [-1,1])timber(.91*j,1.228,z,.037,.006,.037,0x433938);
  for(let j=0;j<4;j++){
   let n=i*47+j;timber(.98*(rnd(n)-.5),1.226,z+(j-1.5)*.049,.14+rnd(n+38)*.92,.002,.008,j%2?0x995733:0xdba264)
  }
 }
 return faces
}

export function drawTable(){
 let layers=[];
 for(let [face,col,k] of st.planks){
  let p=face.map(v=>P(...v));
  if(p.every(a=>a[3]>.15))layers.push([p,col,p.reduce((n,a)=>n+a[3],0)])
 }
 for(let [p,col] of layers.sort((a,b)=>b[2]-a[2]))poly(p,'#'+col.toString(16))
}

export function gapTo(o,u,v){
 return hyp(max(0,abs(u-o.x)-o.b),max(0,abs(v-o.z)-o.b))
}

export function onTop(o,u,v){return abs(u-o.x)<=o.b&&abs(v-o.z)<=o.b}

export function collide(o,old){
 let depth=o.depth||o.b;
 if(old>=o.h-.00001)return;
 let dx=st.x-cl(st.x,o.x-o.b,o.x+o.b),dz=st.z-cl(st.z,o.z-depth,o.z+depth),dist=hyp(dx,dz);
 let width=radius; 
 if(old>0&&st.vy<0)width=radius*smooth(0,.37,o.h-old);
 if(dist>=width)return;
 if(dist<1e-7){
  let a=st.x-o.x,b=st.z-o.z;
  if(abs(a)-o.b>abs(b)-depth){dx=Math.sign(a)||1;dz=0;st.x=o.x+dx*o.b}
  else{dz=Math.sign(b)||1;dx=0;st.z=o.z+dz*depth}
  dist=0
 }else{dx/=dist;dz/=dist}
 st.x+=dx*(width-dist);st.z+=dz*(width-dist);
 let vn=min(0,st.vx*dx+st.vz*dz);st.vx-=vn*dx;st.vz-=vn*dz
}

export function rockRadius(o,X,Z){
 let d=0;
 for(const [nx,nz,r] of o.edges)d=max(d,((X-o.x)*nx+(Z-o.z)*nz)/r);
 return d
}

export function stoneLevel(o,X,Z){
 const d=rockRadius(o,X,Z);
 if(d>=1)return 0;
 for(let j=1;j<o.bands.length;j++){
  const [r,h]=o.bands[j],[prev,low]=o.bands[j-1];
  if(d>=r)return o.h*mix(low,h,(prev-d)/(prev-r))
 }
 return o.h
}

export function rimDistance(o,nx,nz,side){
 let far=Infinity,cap=o.bands[o.bands.length-1][0];
 for(const [u,v,r] of o.edges){
  const dot=-nx*u-nz*v;
  if(dot>.00001)far=min(far,(cap*r-side*(nz*u-nx*v))/dot)
 }
 return far
}

export function startRock(o,dir,power){
 const dx=o.x-st.x,dz=o.z-st.z,d=hyp(dx,dz);
 if(d<.01||d>o.extent+.78)return false;
 const nx=dx/d,nz=dz/d,extent=rimDistance(o,nx,nz,0),gap=d-extent;
 const high=o.jumpOnly,into=st.vx*nx+st.vz*nz,aim=power*(nx*sin(dir)+nz*cos(dir));
 if(gap<.01||gap>extent*(1/o.bands[o.bands.length-1][0]-1)+(high?.62:.51))return false;
 if(high){
  if(st.ground||!st.canGrab||st.vy< -6.8||y<o.h-2.23||st.vy>1.7&&y<o.h-1.95)return false;
  if(aim<-.05||nx*sin(st.face)+nz*cos(st.face)<.14||aim<.1&&into<.3&&gap>.95)return false
 }else if(!st.ground||st.windup>0||st.braking||y>(o.base||0)+.29||aim<.13||into<.1)return false;
 const lateral=st.vx*nz-st.vz*nx,angleIn=cl(Math.atan2(lateral,max(into,aim*4,.5)),-.91,.91);
 const side=angleIn<0?-1:1,oblique=smooth(.15,1.08,abs(angleIn)),first=oblique>.18?side:sin(st.phase)>0?-1:1;
 const base=high?o.h-T:y,hang=high?cl((base-y+.12)/.91):0,end=cl(lateral*.075,-.21,.21);
 st.climb={box:o,rock:true,extent,span:.72,base,high,nx,nz,along:0,angleIn,oblique,side,first,
   start:st.time,startDepth:-gap,entry:st.face,entryY:y,end,velocity:max(1,hyp(st.vx,st.vz)),
   t:0,weight:0,fold:0,catchLoad:0,press:0,twist:0,height:y+1,hang,
   duration:high?.85+.34*hang:.64+.163*(o.h-(o.base||0))-.06*oblique,plant:end*.53+.13*first};
 st.canGrab=st.ground=st.braking=false;st.vx=st.vz=st.vy=st.grace=st.hold=st.skid=st.buffer=0;
 return true
}

export function rockContact(old){
 let top=0;
 for(const o of rocks){
  if(o.walkable||hyp(st.x-o.x,st.z-o.z)>o.extent+.55)continue;
  const h=stoneLevel(o,st.x,st.z);
  if(old>=o.h-.001||old>0&&h<=old+.001&&h>0||st.ground&&old>.1&&h>0&&h<=old+.105){
   top=max(top,h);continue
  }
  // Keep the body outside the sloped wall until the boots clear the lip.
  let scale=1;
  for(let j=1;j<o.bands.length;j++){
   let [r,h1]=o.bands[j],[p,h0]=o.bands[j-1];
   if(old<=h1*o.h){scale=mix(p,r,cl((old/o.h-h0)/(h1-h0)));break}
  }
  let gap=-Infinity,nx=0,nz=0;
  for(let [u,v,r] of o.edges){
   let d=(st.x-o.x)*u+(st.z-o.z)*v-r*scale;
   if(d>gap){gap=d;nx=u;nz=v}
  }
  // Never apply a fresh inward collision margin when stepping off the far edge.
  if(st.vx*nx+st.vz*nz>0&&gap>=-.001)continue;
  let push=.36*smooth(0,.36,o.h-old)-gap;
  if(push>0){
   st.x+=nx*push;st.z+=nz*push;
   const v=min(0,st.vx*nx+st.vz*nz);st.vx-=nx*v;st.vz-=nz*v
  }
 }
 return top
}

export function fieldstone(o,pt){
 o.faces=[];
 const point=(i,[r,h])=>[o.x+o.ring[i][0]*r,h*o.h,o.z+o.ring[i][1]*r];
 function face(a,b,c,k){
  o.faces.push([a,b,c,k]);
  for(const p of [a,b,c])pt(p,o.col,k*(.69+.35*p[1]/o.h),-2-p[1]/o.h)
 }
 for(let i=0;i<o.ring.length;i++){
  const j=(i+1)%o.ring.length,[nx,nz]=o.edges[i];
  for(let n=1;n<o.bands.length;n++){
   let lo=o.bands[n-1],hi=o.bands[n],k=.91+.11*n/o.bands.length+.11*(nz*.6-nx)+.08*rnd(i*32+n);
   k*=.91+.12*rnd(i*54+12);
   if(n===o.bands.length-1)k*=1.07;
   face(point(i,lo),point(i,hi),point(j,hi),k);
   face(point(i,lo),point(j,hi),point(j,lo),k*(.91+.1*rnd(3*i+n)))
  }
  if(o.wet){
   const a=point(i,[1,0]),b=point(j,[1,0]),c=[a[0],-.59,a[2]],d=[b[0],-.59,b[2]];
   for(const v of [a,b,c,c,b,d])pt(v,0x515f60,1)
  }
  const cap=o.bands[o.bands.length-1];
  face(point(i,cap),[o.x,o.h,o.z],point(j,cap),1.09)
 }
 // Little clumps in the weathered rim leave the central foothold clear.
 let seed=71+rocks.indexOf(o)*2971,random=()=>rnd(++seed);
 if(!o.walkable)for(let n=0;n<(o.jumpOnly?20:o===rocks[1]?6:10);n++){
  let a=6.28*random(),ux=cos(a),uz=sin(a),r=rimDistance(o,-ux,-uz,0)*(.84+.145*random());
  let X=o.x+r*ux,Z=o.z+r*uz;
  for(let j=0;j<10;j++){
   let t=2.4*j,b=X+.083*cos(t),d=Z+.083*sin(t),h=stoneLevel(o,b,d)-.015;
   let l=.07+random()*.12,w=.016+.021*random(),u=cos(t),v=sin(t);
   pt([b-v*w,h,d+u*w],0x497437);pt([b+v*w,h,d-u*w],0x5b8038);
   pt([b+.082*u,h+l,d+.082*v],j%3?0xbfd96a:0xe5de7d,1,l)
  }
  if(n%3===1)for(let k=0;k<3;k++){
   let b=X+.093*cos(2*k),d=Z+.09*sin(2*k),h=o.h+.14+.065*random();
   for(let j=0;j<5;j++){
    let u=.049*cos(1.257*j),v=.049*sin(1.257*j);
    pt([b,h,d],0xffb748,1,.12);pt([b+u-v*.55,h+.023,d+v+u*.55],0xfff7d7,1,.12);pt([b+u+v*.55,h+.032,d+v-u*.55],0xffffee,1,.12)
   }
  }
 }

}

export function canvasRock(o){
 const faces=o.faces.map(([a,b,d,k])=>[P(...a),P(...b),P(...d),k]);
 faces.sort((a,b)=>b[0][3]+b[1][3]+b[2][3]-a[0][3]-a[1][3]-a[2][3]);
 for(const [a,b,d,k] of faces){
  if(min(a[3],b[3],d[3])<.05)continue;
  st.c.beginPath();st.c.moveTo(a[0],a[1]);st.c.lineTo(b[0],b[1]);st.c.lineTo(d[0],d[1]);st.c.closePath();
  st.c.fillStyle=st.c.strokeStyle='rgb('+[o.col>>16,o.col>>8&255,o.col&255].map(v=>Math.round(k*v)).join(',')+')';st.c.lineWidth=.6;st.c.fill();st.c.stroke()
 }
}

export function stone(o){
 let {x,z,b,h}=o;
 const point=(a,y,d)=>[x+a*b,y,z+d*b];
 let rim=r=>[point(-r,h,-r),point(r,h,-r),point(r,h,r),point(-r,h,r)];
 let edge=rim(1);
 for(let [size,col] of [[.95,0x8cb4ad],[.88,0x567c7e],[.866,0xfed88f]]){
  let next=rim(size);
  for(let j=0;j<4;j++){let k=(j+1)%4;quad(edge[j],edge[k],next[k],next[j],col)}
  edge=next
 }
 quad(...edge,0x517777);
 for(let i=0;i<4;i++){
  let a=i*pi/2;
  let p=(u,y,f=1)=>point(u*cos(a)+f*sin(a),y,u*sin(a)-f*cos(a));
  function band(lo,hi,c){quad(p(-1,lo),p(1,lo),p(1,hi),p(-1,hi),c,[.96,.7,.84,1.17][i])}
  band(0,.09,0x162f3a);band(.09,h-.16,o===tower?0x35475d:0x234651);band(h-.16,h-.135,0xffdb84);band(h-.135,h,0x426771);
  for(let j of [-.92,.92])quad(p(j,.16,1.002),p(j+.01,.16,1.002),p(j+.01,h-.24,1.002),p(j,h-.24,1.002),0x76918d);
  for(let [k,f,c] of [[1,1.003,0xffdc88],[.82,1.005,0x305367],[.45,1.007,0xffefb5]])quad(p(-.15*k,h*.48,f),p(0,h*.48+.29*k,f),p(.15*k,h*.48,f),p(0,h*.48-.29*k,f),c)
 }
}

export function nearestLog(X,Z,reach){
 for(let t of logs){
  let dx=X-t.x,dz=Z-t.z;
  if(abs(dx*t.c+dz*t.s)<t.l+reach&&abs(dz*t.c-dx*t.s)<t.r+reach)return t
 }
}

export function logHeight(t,X,Z){
 let a=X-t.x,b=Z-t.z,u=200+50*(a*t.c+b*t.s),v=80+50*(b*t.c-a*t.s);
 if(u<1||u>=399||v<1||v>=159)return 0;
 let i=u|0,j=v|0,k=j*401+i,m=t.heights;
 const h=mix(mix(m[k],m[k+1],u-i),mix(m[k+401],m[k+402],u-i),v-j);
 return h>0?h+hillHeight(X,Z):0
}

export function logGeometry(t,pt){
 const {r,l,id,heights}=t,tau=2*pi;
 const colors=[0xba8460,0x805442,0x62434a];
 function tri(a,b,c,col,k){
  for(let v of [a,b,c]){
   const up=cl((v[1]/r-.62-.055*v[0]/l)/(1+.078*v[0]/l),-1,1);
   pt(t.point(...v),col,k,col===colors[id]?-5-id*2-up*.7:0)
  }
  // Rasterise the topmost surface for landings and ankle IK.
  let x=200+a[0]*50,z=80+a[2]*50,u=50*(b[0]-a[0]),v=50*(b[2]-a[2]),w=50*(c[0]-a[0]),q=50*(c[2]-a[2]),d=u*q-v*w;
  if(abs(d)<1e-6)return;
  let left=Math.ceil(x+min(0,u,w)),right=Math.floor(x+max(0,u,w)),end=Math.floor(z+max(0,v,q));
  for(let j=Math.ceil(z+min(0,v,q));j<=end;j++)for(let i=left;i<=right;i++){
   let f=((i-x)*q-(j-z)*w)/d,g=((j-z)*u-(i-x)*v)/d;
   if(f>=-1e-6&&g>=-1e-6&&f+g<1.000001){
    let idx=j*401+i;heights[idx]=max(heights[idx],a[1]*(1-f-g)+b[1]*f+c[1]*g)
   }
  }
 }
 function panel(a,b,c,d,col,k=1){tri(a,b,c,col,k);tri(a,c,d,col,k)}
 function ring(u,a,f=1){
  let h=r*(.62+.055*u/l),radius=r*(1+.078*u/l+.034*sin(6*a+u)+.021*cos(13*a-.35*u))*f;
  return [u,max(t.wet?-.6:.003,h+cos(a)*radius-(t.wet?.105:0)),sin(a)*radius]
 }
 // The same solid surface drives the mesh and the existing foot height map.
 for(let j=0;j<40;j++){
  let a=tau*j/40,b=a+tau/40;
  for(let m=0;m<24;m++){
   let u=l*(m/12-1),v=l*((m+1)/12-1);
   let k=.85+.16*cos(a)-.075*sin(a)+.04*sin(5*a+u);
   panel(ring(u,a),ring(u,b),ring(v,b),ring(v,a),colors[id],k)
  }
  // Off-centre heartwood and narrow growth lines follow the uneven cut.
  for(let side of [-1,1]){
   function cut(t,f){
    let v=ring(side*l,t,f*(1+.046*sin(3*t+f*5)*(1-f)));
    v[1]+=r*(1-f)*.085;v[2]+=r*(1-f)*.12*side;return v
   }
   let f=1;
   for(let [g,col] of [[.88,0x533c36],[.82,0xffdf9e],[.68,0xf1c085],[.651,0xcb8a58],[.46,0xeeb37a],[.429,0xcd8854],[.25,0xe4a268],[.214,0xc98250],[.08,0xe29c63],[0,0xbe7948]]){
    panel(cut(a,f),cut(b,f),cut(b,g),cut(a,g),col,.94+.05*cos(a));f=g
   }
  }
 }
 for(let side of [-1,1])for(let n=0;n<4;n++){
  const t=n*1.57+.37*id+.15*side;
  const split=(f,d)=>{let v=ring(l*side,t+d,f);v[0]+=side*.002;return v};
  tri(split(.95,-.021),split(.95,.025),split(n===0?.36:.68,.055),0x71432e,1)
 }
 // Tiny new shoots catch the breeze. They don't change the walkable surface.
 for(let n=0;n<[3,14,10][id];n++){
  let a=.95*sin(n*1.91+id),u=(l-.26)*(2*rnd(n*17+id*181)-1);
  const [X,Y,Z]=t.point(...ring(u,a,1.005));
  for(let m=0;m<6;m++){
   let b=2.4*m+n,dx=cos(b),dz=sin(b),s=(.08+.11*rnd(n*39+m+37))*(id?1:.71);
   const base=[X,Y-.019,Z],tip=[X+dx*s,Y+s*.89,Z+dz*s];
   for(let side of [-1,1]){
    const mid=[X+s*(.42*dx-.22*side*dz),Y+s*.61,Z+s*(.42*dz+.22*side*dx)];
    pt(base,0x385a2c);pt(mid,side>0?0x88bc44:0x598e42,1,s*.29);pt(tip,0xd4e672,1,s*.72)
   }
  }
 }
 // Layers of fan-shaped bracket fungi on the older trunk.
 if(id===2)for(let j=0;j<12;j++){
  let side=j<7?1:-1,u=-1.85+(j%7)*.57,h=.32+.36*rnd(8+j),size=.13+.13*rnd(99+j);
  function fan(a,f,y){return [u+cos(a)*size*f,h+y+.032*sin(a)*f,side*(r*.71+sin(a)*size*f*1.64)]}
  for(let i=0;i<10;i++){
   let a=i*pi/10,b=(i+1)*pi/10;
   for(let [f,g,y,z,col] of [[0,.66,.058,.04,0xb45232],[.66,.91,.04,.014,0xed8747],[.91,1,.014,0,0xffdf9e],[1,0,0,-.055,0xe7be86]])
    panel(fan(a,f,y),fan(b,f,y),fan(b,g,z),fan(a,g,z),col)
  }
 }
}

export function lowDetailLog(t){
 let a=P(...t.point(-t.l,t.r*.62,0)),b=P(...t.point(t.l,t.r*.62,0));
 if(min(a[3],b[3])<.3)return;
 let k=(a[2]+b[2])*t.r;
 line([a,b],[ '#b37b55','#755042','#593f44'][t.id],k);
 if(t.id===1)line([[a[0],a[1]-.29*k],[b[0],b[1]-.29*k]],'#87a544',k*.35);
 let p=a[3]<b[3]?a:b;
 for(let f of [.9,.67,.42,.21])oval(p,p[2]*t.r*f*.72,p[2]*t.r*f,f===.9||f===.42?'#eeb573':'#aa613c')
}

export function nearby(X,Z){
 if(hyp(X-hearth.x,Z-hearth.z)<1.27)return hearth;
 if(abs(X-pond.x)<5.72&&abs(Z-pond.z)<4.55&&lakeDist(X,Z)<1.34){
  const oldLog=nearestLog(X,Z,.53);
  return oldLog&&!oldLog.wet?oldLog:pond
 }
 if(hyp(X-rocks[0].x,Z-rocks[0].z)<1.48)return rocks[0];
 let log=nearestLog(X,Z,1.16);if(log)return log;let best=null,gap=1.65;
 for(let tree of stands){
  let d=hyp(X-tree.x,Z-tree.z)-tree.rMax;
  if(d<gap){gap=d;best=tree}
 }
 return best}

export function wood(t,X,Z){
 if(t===hearth)return fireFooting(X,Z);
 if(t===pond)return poolFloor(X,Z);
 if(t?.walkable)return stoneLevel(t,X,Z);
 if(t&&t.log)return logHeight(t,X,Z);
 if(!t)return hillHeight(X,Z);
 return hillHeight(X,Z)+sampleTreeGrid(t,X,Z)
}

export function rootFloor(t,X,Z){
 if(!t)return 0;
 let high=wood(t,X,Z),sum=high*3;
 for(let i=0;i<12;i++){
  let a=i*2.4,r=i<6?.16:.31,h=wood(t,X+r*sin(a),Z+r*cos(a));
  sum+=h;high=max(high,h)
 }
 return sum/15*.53+.47*high
}

export function footing(t,X,Z,a){
 const s=sin(a),c=cos(a);
 function at(u,v){return wood(t,X+c*u+s*v,Z-s*u+c*v)}
 const pitch=cl(Math.atan2(at(0,-.12)-at(0,.23),.35),-.48,.48);
 const bank=cl(Math.atan2(at(.146,.05)-at(-.146,.05),.292),-.29,.29);
 let h=t===pond?-1:0;
 for(let j=-3;j<=6;j++)for(let i=-3;i<=3;i++){
  let u=i*.035,v=j*.04;
  if((u/.128)**2+((v-.06)/.21)**2>1.23)continue;
  h=max(h,at(u,v)+v*Math.tan(pitch)-u*Math.tan(bank))
 }
 return {pitch,bank,h}
}

export function adjustBoot(t,p,ang,roll,gait,pin,footY){
 let b=footing(t,p[0],p[2],ang),over=st.ground?1:cl(1-(st.y-b.h)*2.4);
 let swing=cl(gait.height*4),goal=b.h;
 // Look ahead along the swing arc, also catching sideways turns.
 if(swing>0&&st.ground){
  let dx=sin(st.face)*.16+st.vx*.028,dz=cos(st.face)*.16+st.vz*.028;
  goal=max(goal,mix(goal,wood(t,p[0]+dx,p[2]+dz),swing))
 }
 let k=over*(1-.76*swing);
 roll+=k*b.pitch;
 let side=k*b.bank;
 if(t&&(t.log||t===pond)&&st.ground){
  let ahead=wood(t,p[0]+st.vx*.055,p[2]+st.vz*.055);
  goal=max(goal,t===pond?mix(b.h,ahead,swing):ahead*swing,st.y-.32)
 }
 let target=st.ground?goal+footY:p[1];
 // A low pass on the release prevents the trailing foot snapping down.
 let decay=Math.exp(-max(0,st.time-pin.when)*32);
 pin.raise=max(target,mix(target,pin.raise,decay));pin.when=st.time;
 p[1]=st.ground?pin.raise:target;
 const basis=bone(identity,p[0],0,p[2],roll,ang,side);
 let limit=t===pond?-1:0;
 for(let j=-3;j<=6;j++)for(let i=-3;i<=3;i++){
  let u=.035*i,v=.04*j;
  if((u/.122)**2+((v-.06)/.205)**2>1.2)continue;
  let q=basis(u,-.088,v),h=wood(t,q[0],q[2]);
  if(t===pond||h>0)limit=max(limit,h-q[1]+.009)
 }
 p[1]=max(p[1],limit);
 return [roll,side]
}

export function woodenSword(j,lit=false){
 const wood=lit?0xffd692:0xd69a5d,edge=lit?0xffeab1:0xf4c78b;
 loft(j,[[-.204,0,0],[-.198,.045,.04],[-.177,.06,.052],[-.146,.055,.048],[-.122,.035,.035],[.118,.036,.036]],0x97592e,12);
 let guard=bone(j,0,.153,0,0,0,-pi/2);
 loft(guard,[[-.226,0,0],[-.22,.03,.035],[-.201,.042,.046],[0,.055,.063],[.201,.042,.046],[.22,.03,.035],[.226,0,0]],0xb77640,12);
 function ring(y,w,d){
  return [[-.72,1],[.72,1],[1,.37],[1,-.37],[.72,-1],[-.72,-1],[-1,-.37],[-1,.37]].map(([x,z])=>j(w*x,y,d*z))
 }
 let prev=ring(.17,.094,.042);
 for(let row of [ring(.27,.092,.04),ring(1.147,.08,.033),ring(1.177,.076,.032),ring(1.204,.061,.029),ring(1.219,.039,.024),ring(1.224,.018,.014),ring(1.225,0,0)]){
  for(let k=0;k<8;k++){let n=(k+1)%8;quad(prev[k],prev[n],row[n],row[k],[wood,edge,0xc2884b,edge,wood,edge,0xc2884b,edge][k])}
  prev=row
 }
}

export function helmStand(){return bone(identity,bench.x+(-0.18),bench.h-.054,bench.z+(0.8),0,-1.1)}

export function ironHelm(j,lit=false){
 // Remodeled Brushed-Iron Helmet matching the Leather & Iron Armor Set:
 // rounded dome, raised central vertical crest ridge, riveted brow band,
 // flared rear nape guard, sweeping cheek guards & pointed central nasal.
 const steel=lit?0xb4c0ca:ironSteel,edge=lit?0xffe4aa:ironBright,shade=lit?0x84939e:ironDark,inside=ironInside;
 const ring=(a,h,r)=>j(.258*r*sin(a),h,.270*r*cos(a));
 const profile=[[.292,.94],[.292,1.018],[.302,1.048],[.342,1.048],[.352,.995]];
 for(let i=1;i<=10;i++){
  const t=i*pi/20;
  profile.push([.352+.188*sin(t),.995*cos(t)])
 }
 for(let n=0;n<36;n++){
  const a=n*2*pi/36,b=(n+1)*2*pi/36;
  const light=.90+.13*cos(a+.62)+.06*max(0,cos(a+1.0))**10;
  for(let i=1;i<profile.length;i++){
   const [h,r]=profile[i-1],[H,R]=profile[i];
   quad(ring(a,h,r),ring(b,h,r),ring(b,H,R),ring(a,H,R),
    i===1?inside:i===2||i===4?edge:i===3?shade:steel,light+.12*(1-r))
  }
  quad(ring(a,.294,.94),ring(b,.294,.94),j(0,.294,0),j(0,.294,0),inside)
 }
 // Raised central vertical crest ridge running from brow over crown to nape
 let prev;
 for(let k=0;k<=16;k++){
  const t=k/16,ang=mix(-.18,pi+.16,t);
  const ch=.345+.190*sin(ang),cz=.270*1.02*cos(ang);
  const hTop=.028*sin(cl(t,.05,.95)*pi)+.012,ny=sin(ang),nz=cos(ang);
  const row=[j(-.020,ch,cz),j(-.008,ch+ny*hTop,cz+nz*hTop),j(.008,ch+ny*hTop,cz+nz*hTop),j(.020,ch,cz)];
  if(prev){
   quad(prev[0],prev[1],row[1],row[0],shade,.94);
   quad(prev[1],prev[2],row[2],row[1],edge,1.08);
   quad(prev[2],prev[3],row[3],row[2],steel,.94)
  }
  prev=row
 }
 // Brass rivets encircling the brow band
 for(let k=0;k<14;k++){
  const a=k*2*pi/14;
  if(abs(sin(a))<.18&&cos(a)>0)continue;
  orb(bone(identity,...ring(a,.322,1.055)),.010,.010,.010,brass,5)
 }
 // Flared rear neck/nape guard and sweeping side cheek guards
 for(const side of [-1,1]){
  const segs=16;
  for(let i=0;i<segs;i++){
   const u0=i/segs,u1=(i+1)/segs,a0=side*mix(.68,pi,u0),a1=side*mix(.68,pi,u1);
   const fl0=1+.22*smooth(.18,.88,u0),fl1=1+.22*smooth(.18,.88,u1);
   const bot0=mix(.068,.015,smooth(.22,.85,u0)),bot1=mix(.068,.015,smooth(.22,.85,u1));
   const light=.90+.12*cos(a0+.55);
   quad(ring(a0,bot0,fl0),ring(a1,bot1,fl1),ring(a1,.296,1.01),ring(a0,.296,1.01),steel,light);
   quad(ring(a0,bot0-.014,fl0*.97),ring(a1,bot1-.014,fl1*.97),ring(a1,bot1,fl1),ring(a0,bot0,fl0),edge,1.02);
   quad(ring(a0,.296,.94),ring(a1,.296,.94),ring(a1,bot1-.014,fl1*.94),ring(a0,bot0-.014,fl0*.94),inside,.84)
  }
  quad(ring(side*.68,.054,.94),ring(side*.68,.068,1),ring(side*.68,.296,1.01),ring(side*.68,.296,.94),edge,1)
 }
 // Short pointed central nasal guard between the eyes
 loft(j,[[.150,.002,.002,0,.278,edge],[.176,.018,.011,0,.277,edge],[.246,.026,.014,0,.275,steel],[.316,.032,.016,0,.273,edge]],steel,10)
}

export function canvasSword(j,lit=false,model=woodenSword){
 let start=st.cursor,faces=[];
 model(j,lit);
 for(let i=start;i<st.cursor;i+=18){
  let p=[i,i+6,i+12].map(k=>P(mesh[k],mesh[k+1],mesh[k+2]));
  if(p.every(q=>q[3]>.12))faces.push([p,p[0][3]+p[1][3]+p[2][3],'rgb('+[3,4,5].map(k=>Math.round(255*mesh[i+k])).join(',')+')'])
 }
 st.cursor=start;
 for(let [p,d,col] of faces.sort((a,b)=>b[1]-a[1]))poly(p,col,.45)
}

export function displaySword(){
 if(onTable()){
  let base=bone(identity,bench.x+(0.24),1.292,bench.z+(-0.76),0,4.58,-pi/2);
  // Small glint above the blade, with a brighter pulse in pickup range.
  let sword=bone(base,0,0,0,0,pi/2);
  const near=st.closest===fungi.length;
  woodenSword(sword,near);
  let strength=(.5+.5*cos(3.9*st.time))**4;
  let size=(near?.05:.016)+.086*strength;
  let sparkle=bone(identity,...sword(0,.76+.18*sin(3.9*st.time),-.104),0,st.yaw);
  for(let j=0;j<4;j++){
   let a=bone(sparkle,0,0,0,0,0,j*pi/2+.16);
   quad(a(-size*.16,0,0),a(0,size*(j%2?.74:1.24),0),a(size*.16,0,0),a(0,0,0),0xfff3ae)
  }
 }
}

export function chestPickId(){return fungi.length+2+boars.length+2}

export function cottageChest(){
 const cx0=hut.x+houseChest.u,cz0=hut.z+houseChest.v,near=st.closest===chestPickId();
 const root=bone(identity,cx0,.14,cz0);
 const oakA=near?0xbc7948:0xa66538,oakB=near?0xa05f35:0x8c4f2c,oakRim=0x59311e;
 const band=near?0x687481:0x545f6a,rimM=near?0x93a1ae:0x7b8894,lockC=near?0xffe093:brass;
 function cbox(j,px,py,pz,w,h,d,col,l=1){
  const W2=w*.5,H2=h*.5,D2=d*.5,p=(a,b,g)=>j(px+a,py+b,pz+g);
  for(const s of [-1,1]){
   quad(p(-W2,-H2,D2*s),p(W2,-H2,D2*s),p(W2,H2,D2*s),p(-W2,H2,D2*s),col,l*(s>0?1.02:.88));
   quad(p(W2*s,-H2,-D2),p(W2*s,H2,-D2),p(W2*s,H2,D2),p(W2*s,-H2,D2),col,l*(s>0?.92:.84));
   quad(p(-W2,H2*s,-D2),p(-W2,H2*s,D2),p(W2,H2*s,D2),p(W2,H2*s,-D2),col,l*(s>0?1.10:.66))
  }
 }
 // Corner feet
 for(const sx of [-1,1])for(const sz of [-1,1])cbox(root,sx*.48,.04,sz*.25,.11,.08,.11,oakRim);
 // Planked wooden body (hollow upper interior so opening lid reveals stored items cleanly)
 cbox(root,0,.22,0,1.02,.32,.56,oakA);
 for(const sz of [-1,1])cbox(root,0,.43,sz*.255,1.02,.12,.05,oakA);
 for(const sx of [-1,1])cbox(root,sx*.485,.43,0,.05,.12,.46,oakA);
 cbox(root,0,.38,0,.92,.04,.46,0x2b1812);
 for(let k=0;k<3;k++)cbox(root,0,.14+k*.14,0,1.035,.018,.575,oakRim);
 // Subtle glimpse of gear inside when lid swings open and chest is non-empty
 if(houseChest.lid>.12&&chestItems.some(Boolean)){
  cbox(root,-.18,.42,.02,.34,.08,.30,leathWarm);
  cbox(root,.20,.43,-.02,.30,.08,.26,ironSteel)
 }
 // Riveted iron corner & vertical straps + hollow top rim + side carry handles
 for(const sx of [-1,1]){
  cbox(root,sx*.515,.28,0,.04,.44,.60,band);
  cbox(root,sx*.25,.28,0,.072,.44,.595,band);
  cbox(root,sx*.55,.31,0,.028,.028,.17,rimM);
  cbox(root,sx*.515,.485,0,.048,.042,.60,rimM)
 }
 cbox(root,0,.075,0,1.06,.042,.60,band);
 for(const sz of [-1,1])cbox(root,0,.485,sz*.282,1.06,.042,.048,rimM);
 // Brass lockplate & keyhole on front (+Z)
 cbox(root,0,.39,.305,.155,.165,.028,lockC);
 cbox(root,0,.38,.322,.034,.062,.010,0x241c1b);
 // Hinged domed wooden lid with iron bands, rear hinges & brass clasp
 const lid=bone(root,0,.50,-.29,-houseChest.lid,0,0);
 cbox(lid,0,.052,.29,1.04,.105,.58,oakB);
 cbox(lid,0,.128,.29,1.02,.075,.45,oakA);
 cbox(lid,0,.176,.29,1.00,.038,.29,oakB);
 for(const sx of [-1,1]){
  cbox(lid,sx*.52,.092,.29,.042,.18,.60,band);
  cbox(lid,sx*.25,.102,.29,.072,.20,.595,band);
  cbox(lid,sx*.25,.008,0,.078,.055,.055,lockC)
 }
 cbox(lid,0,-.02,.595,.072,.125,.024,lockC);
 // Subtle warm glint on front lockplate when player is in range
 if(near){
  const s=.032+.024*(.5+.5*cos(3.8*st.time)),sp=bone(identity,cx0,.56,cz0+.34,0,st.yaw);
  for(let j=0;j<4;j++){
   const a=bone(sp,0,0,0,0,0,j*pi/2+.2);
   quad(a(-s*.22,0,0),a(0,s*(j%2?.7:1.25),0),a(s*.22,0,0),a(0,0,0),0xfff3ae)
  }
 }
}

export function undergrowth(){
 const out=[];let seed=907,rand=()=>rnd(seed++);
 function pt(p,col,k=1,v=0){out.push(p[0],p[1],p[2],(col>>16)*k/255,(col>>8&255)*k/255,(col&255)*k/255,v)}
 function cap(x,z,h,col){
  if(lakeDist(x,z)<1.07)[x,z]=lakePoint(Math.atan2((z-pond.z)/pond.rz,(x-pond.x)/pond.rx),1.12);
  const log=nearestLog(x,z,.20);
  if(log){
   const u=(x-log.x)*log.c+(z-log.z)*log.s;
   const shift=(Math.sign(u)||1)*(log.l+.39)-u;
   x+=shift*log.c;z+=shift*log.s
  }
  const baseY=hillHeight(x,z);
  let mushroom=[x,z,h,col,baseY];mushroom.start=out.length;fungi.push(mushroom);let a=rand()*6.28,tilt=.14*sin(a),last;
  function pos(r,y,t){return [x+h*(r*cos(t)+tilt*y),baseY+h*y,z+h*r*sin(t)]}
  for(let [r,y,c] of [[.154,0,0xf7deaa],[.097,.38,0xffebc4],[.14,.62,0xdfbe8f],[.43,.59,0xffe4ad],[.44,.65,0xffd694],[.38,.80,col],[.25,.94,col],[.09,1,col],[0,1.01,col]]){
   let row=[];
   for(let j=0;j<=12;j++){
    let t=j*pi/6,p=pos(r,y,t);row.push(p);
    if(j&&last)for(let q of [last[j-1],last[j],p,last[j-1],p,row[j-1]])pt(q,c,.74+.26*y-.16*cos(t-.5))
   } last=row
  }
  for(let i=0;i<7;i++){
   let t=a+i*2.4,r=i?.194+.098*rand():.045,R=.033+.026*rand();
   function dot(u,v){let d=hyp(u,v);return pos(d,(d>.25?.94-(d-.25)*1.08:d>.09?1-(d-.09)*.375:1.01)+.013,Math.atan2(v,u))}
   let u=r*cos(t),v=r*sin(t);
   for(let j=0;j<6;j++)for(let k of [-1,j,j+1])pt(k<0?dot(u,v):dot(u+R*cos(k*pi/3),v+R*sin(k*pi/3)),0xfff1cf)
  }
  mushroom.end=out.length
 }
 // Helper ensuring woodland mushrooms, moonmint & flora never spawn on the dirt path or inside props/water/pen.
 function openFloor(X,Z,pad=.45){
  if(abs(X-hut.x)<hut.w+pad&&abs(Z-hut.z)<hut.d+pad)return false;
  if(abs(X-hut.x)<1.35&&Z>hut.z+hut.d-.2&&Z<hut.z+hut.d+4.1)return false;
  if(hyp(X-hearth.x,Z-hearth.z)<.88+pad)return false;
  if(lakeDist(X,Z)<1.03)return false;
  if(penDist(X,Z)<.55+pad*.6)return false;
  if(pathDist(X,Z)<1.05+pad*.4)return false;
  if(abs(X-bench.x)<bench.b+pad&&abs(Z-bench.z)<bench.depth+pad)return false;
  if(rocks.some(o=>rockRadius(o,X,Z)<1+pad/o.extent))return false;
  if(nearestLog(X,Z,.22+pad*.4))return false;
  if(grove.some(([a,b,,s])=>hyp(X-a,Z-b)<(s<.2?.42:.62+3.18*s)+pad*.5))return false;
  if(brambles.some(b=>hyp(X-b.x,Z-b.z)<b.r+pad))return false;
  if(stands.some(t=>hyp(X-t.x,Z-t.z)<t.rSpan&&sampleTreeGrid(t,X,Z)>.14))return false;
  if(hyp(X-(-4.0),Z-(2.4))<1.2)return false;
  return true
 }
 // Scatter woodland mushrooms naturally around forest tree roots, mossy fallen logs,
 // boulder bases, damp willow banks, and flanking the NE hillside trail.
 let groups=[
  [-17.2,-6.8],[-17.4,3.8],[-11.2,8.2],[-10.6,13.8],[-2.2,17.8],[2.2,15.6],[9.8,16.8],
  [14.8,11.2],[19.6,8.2],[23.8,19.4],[28.2,14.6],[19.2,22.8],[16.4,-3.8],[11.6,-11.4],
  [-2.6,-11.8],[-8.6,-12.6],[-15.2,-12.8],[12.4,2.4],[17.2,2.2],[-19.2,.6]
 ];
 for(let [i,[a,b,,size]] of grove.entries()){
  if(i>=26)break; // Keep saved pickup indices stable.
  const n=i===willowIdx?3:size<.2?1:size<.7?2:2;
  for(let j=0;j<n;j++)groups.push([a+(size<.2?1.25:5.3*size)*cos(j*2.4+i),b+(size<.2?1.25:5.3*size)*sin(j*2.4+i)])
 }
 for(let [a,b] of groups){
  if(!openFloor(a,b,.42))continue;
  let col=rand()<.72?0xf44c2d:0xf09526;
  for(let j=0;j<4;j++){
   let mx=a+.40*cos(j*2.4),mz=b+.39*sin(j*2.4);
   if(openFloor(mx,mz,.22))cap(mx,mz,(.44+.22*rand())*(1-.18*j),col)
  }
 }
 // Append herbs after all caps to preserve saved collection IDs.
 function herb(x,z,h){
  const baseY=hillHeight(x,z);
  let f=[x,z,h,mint,baseY];f.start=out.length;fungi.push(f);
  function tri(a,b,c,col){pt(a,col);pt(b,col);pt(c,col)}
  for(let i=0;i<12;i++){
   let t=i*2.4,dx=cos(t),dz=sin(t),a=[x,baseY+.015,z],l=h*(.53+.09*sin(i*5)-.023*i);
   let m=[x+dx*l*.54,baseY+h*(.20+i*.032),z+dz*l*.54],b=[x+dx*l,m[1]+h*(.06+.018*i),z+dz*l];
   for(let s of [-1,1]){
    let v=[m[0]-dz*.081*s,m[1]-.035,m[2]+dx*.081*s];
    tri(a,m,v,s===1?0x087256:0x16916a);tri(v,m,b,s===1?0x3dc791:0x93e19a)
   }
  }
  for(let i=0;i<3;i++){
   let dx=(i-1)*.135,dz=i===1?-.04:.066,H=h*(i===1?1:.76);
   for(let j=0;j<5;j++){
    let a=j*pi*.4,b=a+pi*.4;
    let stem=(t,k)=>[x+k*dx+.012*cos(t),baseY+H*k,z+k*dz+.012*sin(t)];
    tri(stem(a,0),stem(a,1),stem(b,1),0x248055);tri(stem(a,0),stem(b,0),stem(b,1),0x248055)
   }
   for(let j=0;j<10;j++){
    let a=j*2.4,v=.66+.034*j,w=.085-.004*j;
    let base=[x+v*dx,baseY+H*v,z+v*dz],tip=[base[0]+w*cos(a),base[1]+.085,base[2]+w*sin(a)];
    let mid=[base[0]+w*.79*cos(a),base[1]+.036,base[2]+w*.79*sin(a)];
    for(let k=0;k<4;k++){
     let edge=t=>[mid[0]-.04*cos(t)*sin(a),mid[1]+.03*sin(t),mid[2]+.04*cos(t)*cos(a)];
     tri(base,edge(k*pi/2),edge((k+1)*pi/2),0x8557bc);tri(tip,edge(k*pi/2),edge((k+1)*pi/2),j>6?0xffe5ff:0xd9afff)
    }
   }
  }
  f.end=out.length
 }
 // Moonmint along the damp pond edge, near the cottage garden, rocks, and up the NE hillside path!
 for(let [a,b] of [
  [-10.2,10.2],[-8.8,7.4],[.2,7.8],[1.6,10.2],[1.2,14.2],[-5.6,16.6],
  [-11.4,4.2],[-2.6,.2],[2.6,5.6],[8.8,7.8],[12.8,9.8],[16.6,15.4],
  [21.8,17.4],[23.8,13.6],[27.6,22.4],[11.8,-2.8],[11.2,-8.8],[-1.8,-10.2],[-16.2,-7.8],[6.8,16.4]
 ])if(openFloor(a,b,.26))herb(a,b,.52+.19*rnd(a*7+b));
 // Realistic wild blackberry brambles (Rubus fruticosus): 22 interwoven burgundy/olive thorny arching canes
 // across low sprawling, mid-mound, and tall sweeping tiers, clothed 100% in attached broad serrated
 // 3- & 5-leaflet palmate compound leaves, white/blush 5-petaled blossoms, unripe red/green berries,
 // and 3 prominent harvestable glossy ripe blackberry panicles per bush (zero smooth dome blob).
 function brambleBush(b,bIdx){
  let s=b.seed;const rdm=()=>rnd(s++),tau=2*pi;
  const deepCols=[0x102d1e,0x153a24,0x1b472a,0x225430];
  const midCols=[0x22572f,0x2c6835,0x38783b,0x478841];
  const sunCols=[0x4e9343,0x60a548,0x74b54d,0x87c156];
  const bronzeCols=[0x6b2f2a,0x7d3f2f,0x8c5135];
  const caneCols=[0x4a2227,0x5c2b2c,0x4b3326,0x67342f];
  function tri(a,b,c,col,k=1,w=0){pt(a,col,k,w);pt(b,col,k,w);pt(c,col,k,w)}
  function quadM(a,b,c,d,col,k=1,w0=0,w1=w0){
   pt(a,col,k,w0);pt(b,col,k,w0);pt(c,col,k,w1);
   pt(a,col,k,w0);pt(c,col,k,w1);pt(d,col,k,w1)
  }
  // Sculpted 6-triangle ovate serrated blackberry leaflet folded along its midrib with natural roll & tip droop.
  function leaflet(ox,oy,oz,fx,fy,fz,ln,wid,col,k,sw,roll=0){
   const fl=hyp(fx,fy,fz)||1;fx/=fl;fy/=fl;fz/=fl;
   const hl=hyp(fx,fz)||1e-4,rx0=-fz/hl,rz0=fx/hl;
   let ux0=-fy*rz0,uy0=fz*rx0-fx*rz0,uz0=fy*rx0;
   if(uy0<0){ux0=-ux0;uy0=-uy0;uz0=-uz0}
   const cr=cos(roll),sr=sin(roll);
   const rx=rx0*cr+ux0*sr,ry=uy0*sr,rz=rz0*cr+uz0*sr;
   const ux=ux0*cr-rx0*sr,uy=uy0*cr,uz=uz0*cr-rz0*sr;
   const loc=(a,s,h)=>[ox+fx*a+rx*s+ux*h,oy+fy*a+ry*s+uy*h,oz+fz*a+rz*s+uz*h];
   const p0=loc(0,0,0),mid=loc(ln*.50,0,ln*.03),tip=loc(ln,0,-ln*.13);
   const swM=sw+.015,swT=sw+.032;
   for(const sd of [-1,1]){
    const s1=loc(ln*.36,sd*wid,ln*.10),s2=loc(ln*.72,sd*wid*.64,ln*.03);
    const sk=k*(sd>0?1.07:.89);
    pt(p0,col,sk*.93,sw);pt(mid,col,sk*.98,swM);pt(s1,col,sk*.95,swM);
    pt(mid,col,sk*1.01,swM);pt(s2,col,sk*1.03,swT);pt(s1,col,sk*.98,swM);
    pt(mid,col,sk*1.04,swM);pt(tip,col,sk*1.10,swT);pt(s2,col,sk*1.05,swT)
   }
  }
  // Palmate compound blackberry leaf (3 or 5 broad serrated leaflets radiating from a short petiole).
  function leafSpray(ox,oy,oz,yaw,pitch,sc,col,k,sw,five=false,roll=0){
   const cY=cos(yaw),sY=sin(yaw),pLen=sc*.14;
   const px=ox+cY*pLen,py=oy+pitch*pLen,pz=oz+sY*pLen;
   leaflet(px,py,pz,cY,pitch-.10,sY,sc,sc*.45,col,k*1.04,sw,roll);
   for(const sd of [-1,1]){
    const a1=yaw+sd*.90;
    leaflet(px,py,pz,cos(a1),pitch-.14,sin(a1),sc*.82,sc*.37,col,k*(.96+.05*sd),sw,roll+sd*.22)
   }
   if(five)for(const sd of [-1,1]){
    const a2=yaw+sd*1.72;
    leaflet(px,py,pz,cos(a2),pitch-.18,sin(a2),sc*.56,sc*.26,col,k*.88,sw,roll+sd*.35)
   }
  }
  // Crisp faceted drupelet octahedron (8 tris) for glossy compound blackberries & flower centers.
  function drupe(cx,cy,cz,rad,col,k,sw){
   const top=[cx,cy+rad*1.08,cz],bot=[cx,cy-rad*1.02,cz];
   const r0=[cx+rad,cy,cz],r1=[cx,cy,cz+rad],r2=[cx-rad,cy,cz],r3=[cx,cy,cz-rad];
   const ring=[r0,r1,r2,r3];
   for(let i=0;i<4;i++){
    const n=(i+1)%4,sh=k*(.86+.18*cos(i*1.57-.6));
    tri(top,ring[i],ring[n],col,sh*1.12,sw);
    tri(bot,ring[n],ring[i],col,sh*.74,sw)
   }
  }
  // Compound blackberry aggregate (9 glossy drupelets + specular sheen + 5-point green calyx star).
  function fullBlackberry(px,py,pz,sc,ripe,sw){
   for(let sp=0;sp<5;sp++){
    const sa=sp*tau/5;
    tri([px,py+.036*sc,pz],[px+cos(sa)*.038*sc,py+.024*sc,pz+sin(sa)*.038*sc],[px+cos(sa+.55)*.020*sc,py+.034*sc,pz+sin(sa+.55)*.020*sc],0x326932,.98,sw)
   }
   if(ripe===2){
    const dCols=[0x140c20,0x201334,0x2c1a47,0x1a0f2a,0x39245a];
    for(let i=0;i<5;i++){
     const a=i*tau/5,gl=i===1;
     drupe(px+cos(a)*.019*sc,py+.009*sc,pz+sin(a)*.019*sc,.0175*sc,gl?0x765ca6:dCols[i],gl?1.28:1,sw)
    }
    for(let i=0;i<4;i++){
     const a=i*tau/4+.42,gl=i===0;
     drupe(px+cos(a)*.014*sc,py-.016*sc,pz+sin(a)*.014*sc,.016*sc,gl?0x624a8f:dCols[(i+2)%5],gl?1.20:.94,sw)
    }
    drupe(px,py-.034*sc,pz,.0145*sc,0x190f28,.92,sw)
   }else if(ripe===1){
    for(let i=0;i<5;i++){
     const a=i*tau/5;
     drupe(px+cos(a)*.015*sc,py+.004*sc,pz+sin(a)*.015*sc,.0145*sc,i%2?0xcc2c3e:0xa11b30,i===1?1.06:.96,sw)
    }
    drupe(px,py-.018*sc,pz,.0145*sc,0x8a152a,.92,sw)
   }else{
    drupe(px,py-.004*sc,pz,.022*sc,0x7cb048,1.02,sw)
   }
  }
  // 5-petaled wild rose-like blackberry blossom (white or pale blush pink + golden stamen center).
  function blossom(ox,oy,oz,yaw,sc,blush,sw){
   const pCol=blush?0xffdbe5:0xfffcf2;
   for(let p=0;p<5;p++){
    const pa=p*tau/5+yaw,dx=cos(pa),dz=sin(pa),rx=-dz,rz=dx;
    const r1=.028*sc,r2=.056*sc,w1=.021*sc;
    const c0=[ox,oy,oz];
    const pL=[ox+dx*r1+rx*w1,oy+.012*sc,oz+dz*r1+rz*w1];
    const pR=[ox+dx*r1-rx*w1,oy+.012*sc,oz+dz*r1-rz*w1];
    const pT=[ox+dx*r2,oy+.020*sc,oz+dz*r2];
    tri(c0,pL,pT,pCol,1.06,sw);tri(c0,pT,pR,pCol,.98,sw)
   }
   drupe(ox,oy+.012*sc,oz,.016*sc,0xf2c852,1.08,sw)
  }

  // 1. 22 interwoven thorny woody bramble canes across 3 natural tiers (low skirt, mid-mound, sweeping primocanes).
  const nCanes=22,canePts=[];
  for(let ci=0;ci<nCanes;ci++){
   const tier=ci<8?0:ci<17?1:2;
   const ang=ci*2.39996+bIdx*1.13+(rdm()-.5)*.26;
   const crownR=b.r*(.06+.22*rdm()),crownA=ang+(rdm()-.5)*1.6;
   const sx=b.x+cos(crownA)*crownR,sz=b.z+sin(crownA)*crownR;
   const reach=b.r*(tier===0?.86+.26*rdm():tier===1?.84+.26*rdm():1.06+.26*rdm());
   const peakH=b.h*(tier===0?.30+.20*rdm():tier===1?.64+.24*rdm():.92+.24*rdm());
   const wob=(rdm()-.5)*.48,cCol=caneCols[ci%caneCols.length];
   const steps=6,pts=[];
   for(let k=0;k<=steps;k++){
    const u=k/steps,a=ang+wob*sin(pi*u),rad=reach*Math.pow(u,.90);
    const wx=sx+rad*cos(a),wz=sz+rad*sin(a),gy=hillHeight(wx,wz);
    const arch=peakH*sin(pi*(.04+u*.87))*(1-.14*u*u);
    const wy=gy+max(.02,arch);
    const r=(tier===0?.019:tier===1?.022:.025)*(1-.72*u);
    pts.push([wx,wy,wz,r,u*(tier===2?.088:.058),a,gy])
   }
   canePts.push(pts);
   // 4-sided tapered thorny cane tube + curved rose-like prickles
   let prevR=null;
   for(let k=0;k<=steps;k++){
    const [wx,wy,wz,r,sw,a]=pts[k],rx=-sin(a),rz=cos(a),ring=[];
    for(let i=0;i<=4;i++){
     const th=i*pi*.5;
     ring.push([wx+rx*cos(th)*r,wy+sin(th)*r,wz+rz*cos(th)*r])
    }
    if(prevR)for(let i=0;i<4;i++){
     quadM(prevR[i],prevR[i+1],ring[i+1],ring[i],cCol,.80+.22*sin(i*1.57),pts[k-1][4],sw)
    }
    prevR=ring;
    if(k>=1&&k<=steps-1&&(k+ci)%2===0){
     const sd=ci%2===0?1:-1;
     tri([wx+rx*sd*r*.7,wy+r*.7,wz+rz*sd*r*.7],
         [wx+rx*sd*(r+.026)-cos(a)*.018,wy+r+.028,wz+rz*sd*(r+.026)-sin(a)*.018],
         [wx-cos(a)*.028,wy+r*.35,wz-sin(a)*.028],0x823c35,1.02,sw)
    }
   }
   // Clothe every node of every cane with attached, shingled broad serrated compound leaves
   for(let k=1;k<=steps;k++){
    const [wx,wy,wz,,sw,a,gy]=pts[k],u=k/steps;
    const nSprays=(k===steps||(tier===0&&k===1))?2:3;
    for(let li=0;li<nSprays;li++){
     const sd=li-(nSprays-1)*.5;
     const la=a+sd*(.82+.35*rdm())+(rdm()-.5)*.25;
     const pitch=.28-.56*u+(rdm()-.5)*.22;
     const hNorm=cl((wy-gy)/b.h);
     let lCol;
     if(rdm()<.065&&u>.35)lCol=bronzeCols[Math.floor(rdm()*bronzeCols.length)];
     else if(u<.36&&tier<2)lCol=deepCols[Math.floor(rdm()*deepCols.length)];
     else if(hNorm>.58)lCol=sunCols[Math.floor(rdm()*sunCols.length)];
     else if(hNorm>.26)lCol=midCols[Math.floor(rdm()*midCols.length)];
     else lCol=rdm()<.55?deepCols[Math.floor(rdm()*deepCols.length)]:midCols[Math.floor(rdm()*midCols.length)];
     const lSc=(.18+.08*rdm())*(1.08-.20*u);
     leafSpray(wx,wy,wz,la,pitch,lSc,lCol,.80+.22*hNorm,sw,tier>=1&&u>.25&&u<.8&&li===1&&rdm()<.5,(rdm()-.5)*.48)
    }
   }
  }

  // 2. Five decorative flowering & unripe fruiting panicles on outer mid-canes
  for(let p=0;p<5;p++){
   const cane=canePts[8+(p*2)%9];
   const [wx,wy,wz,,sw,a,gy]=cane[4];
   const sx=wx+cos(a)*.12,sy=max(gy+.24,wy+.03),sz=wz+sin(a)*.12,rx=-sin(a),rz=cos(a);
   quadM([wx,wy,wz],[wx+rx*.008,wy,wz+rz*.008],[sx+rx*.006,sy,sz+rz*.006],[sx,sy,sz],0x3b6334,.9,sw,sw+.012);
   blossom(sx+rx*.05,sy+.05,sz+rz*.05,a,1.05,p%2===0,sw+.015);
   blossom(sx-rx*.06,sy+.01,sz-rz*.06,a+1.1,.88,p%2===1,sw+.015);
   fullBlackberry(sx+cos(a)*.05,sy-.045,sz+sin(a)*.05,.98,1,sw+.012);
   fullBlackberry(sx-rx*.05+cos(a)*.03,sy-.03,sz-rz*.05+sin(a)*.03,.85,0,sw+.012)
  }

  // 3. Three prominent harvestable ripe blackberry panicles spaced ~120° around the outer rim!
  const ripeOffsets=[
   [0,0,0,1.22,2],[.068,-.055,.032,1.14,2],[-.064,-.048,.038,1.10,2],
   [.018,-.102,-.032,1.05,2],[-.042,.036,-.035,.96,1]
  ];
  // Pick 3 mid-tier canes whose azimuths are cleanly spread around the bush perimeter
  const midIndices=[8,9,10,11,12,13,14,15,16].sort((i,j)=>canePts[i][4][5]-canePts[j][4][5]);
  for(let c=0;c<3;c++){
   const cane=canePts[midIndices[(c*3+bIdx)%midIndices.length]];
   const [nx,ny,nz,,sw,a,gy]=cane[4+(c%2)];
   const bx0=nx+cos(a)*.18,bz0=nz+sin(a)*.18,by0=max(gy+.28,ny-.01);
   const rx=-sin(a),rz=cos(a);
   const item=[bx0,bz0,by0-gy,berry,gy];
   item.start=out.length;
   fungi.push(item);
   quadM([nx,ny,nz],[nx+rx*.009,ny,nz+rz*.009],[bx0+rx*.006,by0+.025,bz0+rz*.006],[bx0,by0+.025,bz0],0x3b6334,.92,sw,sw+.014);
   for(const [du,dy,dv,sc,ripe] of ripeOffsets){
    const px=bx0+cos(a)*dv+rx*du,pz=bz0+sin(a)*dv+rz*du,py=by0+dy;
    fullBlackberry(px,py,pz,sc,ripe,sw+.014)
   }
   item.end=out.length
  }
 }
 for(let bi=0;bi<brambles.length;bi++)brambleBush(brambles[bi],bi);
 for(let [face,col,k] of st.planks)for(let j of [0,1,2,0,2,3])pt(face[j],col,k);

 // Rustic split-rail wooden fence around the angled sheep pen (with open NE gateway).
 function penGeometry(){
  const postCol=[0x6d422c,0x7d4e34,0x613926],railCol=[0x8c593b,0x9b6644,0x7b4c32];
  function timberBox(cx,cy,cz,w,h,d,ang,col){
   const ca=cos(ang),sa=sin(ang),W=w*.5,H=h*.5,D=d*.5;
   const q=(u,v,z)=>[cx+u*ca-z*sa,cy+v,cz+u*sa+z*ca];
   for(const s of [-1,1]){
    const k=s>0?1:.84;
    for(const t of [[q(-W,-H,D*s),q(W,-H,D*s),q(W,H,D*s),q(-W,H,D*s),k],
      [q(W*s,-H,-D),q(W*s,H,-D),q(W*s,H,D),q(W*s,-H,D),.88],
      [q(-W,H*s,-D),q(-W,H*s,D),q(W,H*s,D),q(W,H*s,-D),s>0?1.1:.65]]){
     for(const idx of [0,1,2,0,2,3])pt(t[idx],col,t[4])
    }
   }
  }
  const walls=[
   [-pen.hw,-pen.hd,pen.hw,-pen.hd,6],
   [-pen.hw,-pen.hd,-pen.hw,pen.hd,4],
   [pen.hw,-pen.hd,pen.hw,pen.hd,4],
   [-pen.hw,pen.hd,-pen.gate,pen.hd,3],
   [pen.gate,pen.hd,pen.hw,pen.hd,3]
  ];
  let idx=0;
  for(const [u0,v0,u1,v1,segs] of walls){
   for(let k=0;k<=segs;k++){
    const f=k/segs,u=mix(u0,u1,f),v=mix(v0,v1,f),[px,pz]=penWorld(u,v);
    const h=.96+.06*sin(idx*3.1);
    timberBox(px,h*.5-.04,pz,.13,h,.13,pen.a+.08*sin(idx*2),postCol[idx%3]);
    // Gatepost caps slightly taller & crowned
    if((abs(u-pen.gate)<.05||abs(u+pen.gate)<.05)&&v>0){
     timberBox(px,h+.04,pz,.16,.11,.16,pen.a,0x9f6b47)
    }
    if(k<segs){
     const uN=mix(u0,u1,(k+1)/segs),vN=mix(v0,v1,(k+1)/segs);
     const [nx,nz]=penWorld(uN,vN),mx=(px+nx)*.5,mz=(pz+nz)*.5;
     const len=hyp(nx-px,nz-pz)+.08,ang=Math.atan2(nz-pz,nx-px);
     for(const [rh,ri] of [[.38,0],[.78,1]]){
      timberBox(mx,rh+.018*sin(idx+ri),mz,len,.095,.055,ang,railCol[(idx+ri)%3])
     }
    }
    idx++
   }
  }
 }
 penGeometry();

 for(let i=0;i<30500;i++){
  let a=rand()*pi*2,r=46*Math.sqrt(rand()),x=1+r*cos(a),z=1+r*sin(a);
  if(i>=28900){x=43+30*rand();z=10+rand()*12;if(z>=19&&x<62)continue}
  else if(i>=26000){x=36+rand()*26;z=19+rand()*23;if(hyp(x-1,z-1)<46)continue}
  let k=.55+.22*cos(x*1.4+sin(z))+.23*sin(z*1.9+x*.67);
  if(rand()>k+.23||(abs(x-hut.x)<3.78&&abs(z-hut.z)<3.27)||(abs(x-hut.x)<1.35&&z>hut.z&&z<hut.z+4.05)||hyp(x-hearth.x,z-hearth.z)<.82||lakeDist(x,z)<.965||pathDist(x,z)<.86||nearestLog(x,z,.04)||brambles.some(b=>hyp(x-b.x,z-b.z)<b.r*.88)||(abs(x-bench.x)<bench.b+.1&&abs(z-bench.z)<bench.depth+.1))continue;
  let col=[0xc8dc64,0x94bf45,0xf2e578,0xb0d44b,0x89ba42][i%5],by=hillHeight(x,z);
  for(let j=0;j<4;j++){
   let b=j*2.4+a,u=x+.091*cos(b),v=z+.091*sin(b),h=(.08+rand()*.24)*(.42+.78*k),w=h*.14;
   pt([u-w,by,v-w*sin(b)],0x467637);pt([u+w,by,v+w*sin(b)],0x63913e);
   pt([u+.47*h*cos(b),by+h,v+.5*h*sin(b)],col,.88+rand()*.2,h)
  }
 }
 // Loose drifts of meadow flowers carpeting the cottage glade, sheep pen & NE hillside edges.
 for(let i=0;i<303;i++){
  let angle=rand()*2*pi,R=1.5+Math.sqrt(rand())*34;
  let X=3+cos(angle)*R,Z=2+sin(angle)*R,colour=[0xffefae,0xffb5bd,0xffda52,0xfdfcf3,0xb5a1fa,0xf3899e][i%6];
  if(i>=289){X=43+rand()*27;Z=12+rand()*9}
  else if(i>=260){X=37+rand()*22;Z=23+rand()*16}
  for(let j=0;j<12;j++){
   let a=X+2.8*(rand()+rand()-1),b=Z+.87*(rand()+rand()-1);
   if((abs(a-hut.x)<3.7&&abs(b-hut.z)<3.31)||hyp(a-(-4.0),b-(2.4))<1.1||hyp(a-hearth.x,b-hearth.z)<.85||lakeDist(a,b)<.99||pathDist(a,b)<.94||nearestLog(a,b,.09)||brambles.some(o=>hyp(a-o.x,b-o.z)<o.r+.15)||(abs(a-bench.x)<bench.b+.15&&abs(b-bench.z)<bench.depth+.15))continue;
   let h=.134+.18*rand(),w=.033+.046*rand(),t=rand()*pi,by=hillHeight(a,b);
   pt([a-.014,by,b],0x356e30);pt([a+.014,by,b],0x497a32);pt([a,by+h,b],0xaabc48,1,h);
   for(let k=0;k<5;k++){
    let u=t+k*1.25664,dx=w*cos(u),dz=w*sin(u);
    pt([a,by+h,b],0xffb63c,.98,h);
    pt([a+dx+.55*dz,by+h+w*.59,b+dz-.55*dx],colour,1.04,h);
    pt([a+dx-.55*dz,by+h+w*.46,b+dz+.55*dx],colour,1.04,h)
   }
  }
 }
 for(const [a,b] of [[37,26],[44.65,25.85],[43.4,31],[49,36],[56,34.9],[55,27.2]]){
  for(let j=0;j<3;j++)cap(a+.39*cos(2.4*j),b+.38*sin(2.4*j),.36+.21*rand(),j?0xf44c2d:0xf09526)
 }
 for(let t of logs)logGeometry(t,pt);
 for(let o of rocks)fieldstone(o,pt);
 poolGeometry(pt);hearthGeometry(pt);
 return new Float32Array(out)
}

export function initObjects() {
 st.planks = tableModel();
 st.meadow = undergrowth();
}
