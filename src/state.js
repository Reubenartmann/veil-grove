// src/state.js - Shared DOM handles, math helpers, constants, and mutable runtime state (`st`).
export const $ = s=>document.querySelector(s);

export const cv = $('canvas');

export const bg = cv.getContext('2d');

export const sin = Math.sin;

export const cos = Math.cos;

export const pi = Math.PI;

export const abs = Math.abs;

export const min = Math.min;

export const max = Math.max;

export const hyp = Math.hypot;

export const cl = (v,a=0,b=1)=>max(a,min(b,v));

export const mix = (a,b,t)=>a+(b-a)*t;

export const angle = a=>Math.atan2(sin(a),cos(a));

export const rnd = i=>{let v=sin(i*4567.21+34)*45678;return v-Math.floor(v)};

export const pressed = new Set();

export const pad = $('#pad');

export const nub = $('#nub');

export const jump = $('#jump');

export const fingers = new Map();

export const strike = $('#strike');

export const bagPanel = $('#veilBag');

export const bagButton = $('#bagButton');

export const pick = $('#pick');

export const note = $('#note');

export const bx = 999;

export const bz = 999;

export const B = 1.68;

export const T = 1.22;

export const stepBox = {x:bx,z:bz,h:T,b:B};

export const tower = {x:999,z:999,h:4.1,b:B};

export const boxes = [];

export const radius = .43;

export const bench = {x:-12.62,z:-4.8,b:0.61,depth:1.13,h:1.22};

export const mint = 0x48cba0;

export const berry = 0x2a183b;

export const stats = {health:100,mana:100,energy:100};

export const woolShadows = new Float32Array(12);

export const LEATHER = -7;

export const boarMax = 25;

export const combatRadius = 8.6;

export const chargeDamage = 12;

export const hitNumbers = [];

export const identity = (u,h,v)=>[u,h,v];

export const mesh = new Float32Array(2100000);

export const faceFrame = new Float32Array(9);

export const radialSamples = new Map();

export const prints = new Float32Array(6);

export const ink = 0x15182c;

export const boot = 0x1b1e33;

export const blue = 0xa8dbfa;

export const SWORD = -1;

export const HOOD = -2;

export const IRON = -3;

export const TUNIC = -4;

export const BREECHES = -5;

export const BOOTS = -6;

export const IRON_CHEST = -8;

export const IRON_BRACERS = -9;

export const IRON_LEGS = -10;

export const IRON_BOOTS = -11;

export const linen = [TUNIC,BREECHES,BOOTS];

export const ironArmor = [IRON,IRON_CHEST,IRON_BRACERS,IRON_LEGS,IRON_BOOTS];

export const bodyGear = [TUNIC,BREECHES,BOOTS,IRON_CHEST,IRON_BRACERS,IRON_LEGS,IRON_BOOTS];

export const worn = new Set(linen);

export const slashes = [];

export const treeX = 6.35;

export const treeZ = 16.2;

export const wind = {x:.65,z:.12,force:.12,seq:1};

export const willowTips = [];

export const willowFalls = [];

export const willowArms = [];

export const buds = [];

export const twigs = [];

export const willowIdx = 12;

export const pollen = [];

export const fallen = [];

export const crowns = [];

export const boughs = [];

export const seedAir = 37*Math.random();

export const currentAir = {};

export const fungi = [];

export const key = (a,b)=>+(pressed.has('Key'+a)||pressed.has('Arrow'+b));

export const items = Array(23).fill(null);

export const chestItems = Array(16).fill(null);

export const cells = [];

export const chestCells = [];

export const saveKey = 'veil.windfall.inventory.v9';

export const eaten = [];

export const LIMIT = 99;

export function resize() {
 st.W = innerWidth;
 st.H = innerHeight;
 const r = min(devicePixelRatio || 1, 2, Math.sqrt(3000000 / (st.W * st.H)));
 cv.width = st.W * r;
 cv.height = st.H * r;
 cv.style.width = st.W + 'px';
 cv.style.height = st.H + 'px';
 st.c.setTransform(r, 0, 0, r, 0, 0);
 st.F = min(st.H * 1.04, st.W * 1.45);
 st.L = st.H * .32;
 st.D = 5.45;
}

export function spring(j,target,hz,damping,dt){
 j.v+=((target-j.x)*hz*hz-2*damping*hz*j.v)*dt;
 j.x+=j.v*dt
}

export function joint(x=0){return {x,v:0}}

export function smooth(a,b,v){
 let u=cl((v-a)/(b-a));return u*u*(3-2*u)
}

export function bone(parent,x,y,z,pitch=0,yaw=0,roll=0){
 const O=parent(x,y,z),a=cos(pitch),b=sin(pitch),d=cos(yaw),e=sin(yaw),f=cos(roll),g=sin(roll);
 const X=parent(x+d*f+e*b*g,y+a*g,z-e*f+d*b*g),
 Y=parent(x-d*g+e*b*f,y+a*f,z+e*g+d*b*f),Z=parent(x+e*a,y-b,z+d*a);
 for(let i=0;i<3;i++){X[i]-=O[i];Y[i]-=O[i];Z[i]-=O[i]}
 return (u=0,h=0,v=0)=>[O[0]+X[0]*u+Y[0]*h+Z[0]*v,O[1]+X[1]*u+Y[1]*h+Z[1]*v,O[2]+X[2]*u+Y[2]*h+Z[2]*v]
}

export function blendJoint(a,b,t){
 if(t<=0)return a;if(t>=1)return b;
 const v=(p,q)=>p.map((x,i)=>mix(x,q[i],t)),unit=p=>{let n=hyp(...p)||1;return p.map(x=>x/n)};
 const cross=([x,y,z],[u,w,v])=>[y*v-z*w,z*u-x*v,x*w-y*u];
 let o=v(a(),b()),axis=(...args)=>v(a(...args),b(...args)).map((x,k)=>x-o[k]);
 let Y=unit(axis(0,1,0)),Z=unit(cross(axis(1,0,0),Y)),X=cross(Y,Z);
 return (x=0,y=0,z=0)=>o.map((p,i)=>p+x*X[i]+y*Y[i]+z*Z[i])
}

export function limb(a,b){
 let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
 return bone(identity,...a,-Math.atan2(hyp(dx,dz),-dy),Math.atan2(dx,dz))
}

export function alignedFrame(O,Ydir,refVec,useAsZ=false){
 const ul=hyp(...Ydir)||1,Y=Ydir.map(v=>v/ul);
 const d=refVec[0]*Y[0]+refVec[1]*Y[1]+refVec[2]*Y[2];
 let R=[refVec[0]-d*Y[0],refVec[1]-d*Y[1],refVec[2]-d*Y[2]];
 const rl=hyp(...R)||1;R=R.map(v=>v/rl);
 const X=useAsZ?[Y[1]*R[2]-Y[2]*R[1],Y[2]*R[0]-Y[0]*R[2],Y[0]*R[1]-Y[1]*R[0]]:R;
 const Z=useAsZ?R:[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]];
 return (u=0,h=0,v=0)=>[O[0]+u*X[0]+h*Y[0]+v*Z[0],O[1]+u*X[1]+h*Y[1]+v*Z[1],O[2]+u*X[2]+h*Y[2]+v*Z[2]]
}

export const st = {
 C: undefined,
 D: undefined,
 F: undefined,
 H: undefined,
 L: undefined,
 S: undefined,
 W: undefined,
 air: undefined,
 apexFired: -1,
 armPhase: undefined,
 armWeight: undefined,
 armed: false,
 arms: undefined,
 attackStart: -5,
 bagOpen: false,
 bagTab: 'gear',
 bank: undefined,
 boarHurt: 0,
 brace: undefined,
 brakeSpeed: undefined,
 braking: undefined,
 buffer: undefined,
 buffered: 0,
 c: bg,
 cam: undefined,
 canGrab: false,
 chain: undefined,
 chestLook: undefined,
 chestOpen: false,
 climb: null,
 closest: -1,
 clothYaw: undefined,
 cp: 1,
 cursor: 0,
 cx: undefined,
 cy: undefined,
 cz: undefined,
 drag: null,
 drive: undefined,
 dust: [],
 elevation: .164,
 fabric: undefined,
 face: undefined,
 fireAge: 0,
 flight: undefined,
 flinch: 0,
 flow: undefined,
 gaze: undefined,
 gear: null,
 gesture: null,
 grace: undefined,
 ground: undefined,
 gust: front(4.5,1),
 headRoll: undefined,
 headwear: HOOD,
 healingTime: 0,
 heatTime: 0,
 hogParts: undefined,
 hold: undefined,
 houseMesh: null,
 idle: undefined,
 impact: 0,
 inFire: false,
 joy: null,
 jumpSide: undefined,
 jx: 0,
 jz: 0,
 lamb: null,
 land: undefined,
 landing: undefined,
 last: performance.now(),
 lastCombatTwist: 0,
 launch: undefined,
 lead: undefined,
 lean: undefined,
 loadJump: undefined,
 mainHand: null,
 manual: 0,
 markedItem: -1,
 meadow: null,
 move: 0,
 nod: undefined,
 oak: null,
 pace: undefined,
 paint: undefined,
 phase: undefined,
 pitchCam: .164,
 pitchSpring: undefined,
 planks: null,
 poise: undefined,
 prep: undefined,
 previous: null,
 priorLift: undefined,
 range: 6.4,
 rebound: 0,
 recoveredAt: 0,
 rest: 0,
 rimReach: undefined,
 rollSpring: undefined,
 sapStart: 0,
 shortHop: undefined,
 skid: 0,
 skidClock: 0,
 smokeBatch: null,
 soles: undefined,
 source: -1,
 sp: 0,
 sparks: undefined,
 speed: undefined,
 still: undefined,
 stopAge: undefined,
 stopPose: undefined,
 terrainMesh: null,
 thrust: undefined,
 time: 0,
 touchJump: null,
 trail: [],
 trailHide: null,
 treeRoots: null,
 tuck: undefined,
 turn: 0,
 until: 0,
 updateField: undefined,
 vaultEnd: -10,
 vaultStart: -10,
 vaultStyle: 0,
 vx: undefined,
 vy: undefined,
 vz: undefined,
 willowStart: 0,
 windup: undefined,
 x: undefined,
 y: undefined,
 yaw: undefined,
 z: undefined,
 zoom: 6.4
};

export function initState() {
 st.c = bg;
 resize();
}
