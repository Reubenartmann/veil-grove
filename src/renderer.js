// src/renderer.js - Step 2 GPU-Instanced Forest & GPU Particles renderer: standard projectionMatrix * modelViewMatrix,
// split painterly GLSL ES 3.00 materials, THREE.Vector3 camera projection, bounding-sphere culling, and 2D HUD overlay.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
 st, cv, bg, sin, cos, pi, abs, min, max, hyp, cl, mix, rnd,
 boxes, berry, mesh, faceFrame, prints, woolShadows, fungi,
 willowIdx, wind, seedAir, pollen, fallen,
} from './state.js';
import { stone, quad } from './objects.js';
import {
 hillHeight, grove, treesAir, shadows, trailing,
 pond, waterMesh, hut, cottageParts, cottageView, rootRanges, treeOpacity,
} from './world.js';
import { avatar, ribbon } from './player.js';
import { flock, boars, lambModel, forestBoar, boarHUD } from './creatures.js';
import { placeHand } from './inventory.js';

export const layer = document.createElement('canvas');
export const overlay = document.createElement('canvas');
export const effects = overlay.getContext('2d');
layer.style.cssText = overlay.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';

const VS_TERRAIN = `precision highp float;
in vec3 position, rgb;
uniform mat4 projectionMatrix, modelViewMatrix;
out highp vec3 worldPos;
out mediump vec3 color;
void main(){
 worldPos = position;
 color = rgb;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.);
}`;
const FS_TERRAIN = `precision highp float;
uniform sampler2D grain;
uniform vec3 eye, player;
uniform vec2 drift[60];
uniform float clock;
const vec2 slant = vec2(.59, -.34);
const vec3 horizonTint = vec3(.61, .761, .605);
float noiseAt(vec2 v){ return texture(grain, v/256.).r; }
float paintNoise(vec2 p){
 return .52*noiseAt(p)+.275*noiseAt(p*2.37+31.)+.14*noiseAt(p*5.27-17.)+.065*noiseAt(p*12.6);
}
float grove(vec2 q){
 float d=99.;
 d=min(d,length(q-vec2(-16.47,-9.05)-drift[0])*0.96);
 d=min(d,length(q-vec2(-14.77,-20.08)-drift[1])*1.00);
 d=min(d,length(q-vec2(-14.52,3.21)-drift[2])*1.02);
 d=min(d,length(q-vec2(-3.60,-23.29)-drift[3])*0.95);
 d=min(d,length(q-vec2(9.58,-24.57)-drift[4])*0.98);
 d=min(d,length(q-vec2(22.23,-21.08)-drift[5])*1.00);
 d=min(d,length(q-vec2(28.93,-8.85)-drift[6])*0.96);
 d=min(d,length(q-vec2(34.08,1.61)-drift[7])*1.02);
 d=min(d,length(q-vec2(40.53,10.69)-drift[8])*1.04);
 d=min(d,length(q-vec2(5.38,20.83)-drift[9])*0.98);
 d=min(d,length(q-vec2(21.38,23.03)-drift[10])*0.98);
 d=min(d,length(q-vec2(31.53,24.49)-drift[11])*1.04);
 d=min(d,length(q-vec2(-10.64,18.20)-drift[12])*1.61);
 d=min(d,length(q-vec2(-17.86,15.98)-drift[13])*1.25);
 d=min(d,length(q-vec2(23.01,17.15)-drift[14])*1.61);
 d=min(d,length(q-vec2(41.24,27.66)-drift[15])*1.09);
 d=min(d,length(q-vec2(25.65,-14.71)-drift[16])*1.47);
 d=min(d,length(q-vec2(-8.15,26.89)-drift[17])*1.47);
 d=min(d,length(q-vec2(-15.61,-10.88)-drift[18])*6.25);
 d=min(d,length(q-vec2(14.71,-6.04)-drift[19])*6.67);
 d=min(d,length(q-vec2(2.39,15.72)-drift[20])*6.25);
 d=min(d,length(q-vec2(20.91,5.36)-drift[21])*6.67);
 d=min(d,length(q-vec2(-25.72,-15.14)-drift[22])*0.94);
 d=min(d,length(q-vec2(2.82,-34.82)-drift[23])*0.93);
 d=min(d,length(q-vec2(39.00,-18.69)-drift[24])*0.95);
 d=min(d,length(q-vec2(-22.07,8.15)-drift[25])*0.96);
 if(q.x>27.){
  d=min(d,length(q-vec2(39.83,16.03)-drift[26])*1.887);
  d=min(d,length(q-vec2(45.61,14.70)-drift[27])*1.299);
  d=min(d,length(q-vec2(42.78,27.62)-drift[28])*1.961);
  d=min(d,length(q-vec2(45.99,18.06)-drift[29])*2.326);
  d=min(d,length(q-vec2(51.85,22.61)-drift[30])*1.613);
  d=min(d,length(q-vec2(46.62,31.35)-drift[31])*1.449);
  d=min(d,length(q-vec2(49.99,34.73)-drift[32])*1.351);
  d=min(d,length(q-vec2(55.08,37.92)-drift[33])*1.163);
  d=min(d,length(q-vec2(62.22,38.48)-drift[34])*1.370);
  d=min(d,length(q-vec2(68.60,31.89)-drift[35])*1.124);
  d=min(d,length(q-vec2(67.27,23.79)-drift[36])*1.333);
  d=min(d,length(q-vec2(61.66,18.02)-drift[37])*1.266);
  d=min(d,length(q-vec2(54.73,20.33)-drift[38])*1.887);
  d=min(d,length(q-vec2(38.99,26.92)-drift[39])*6.250);
  d=min(d,length(q-vec2(44.39,32.72)-drift[40])*6.250);
  d=min(d,length(q-vec2(50.34,23.04)-drift[41])*6.250);
  d=min(d,length(q-vec2(61.29,37.32)-drift[42])*6.250);
  d=min(d,length(q-vec2(67.30,40.52)-drift[43])*1.724);
  d=min(d,length(q-vec2(72.17,35.30)-drift[44])*1.587);
  d=min(d,length(q-vec2(70.06,29.15)-drift[45])*2.083);
  d=min(d,length(q-vec2(68.23,18.86)-drift[46])*1.754);
  d=min(d,length(q-vec2(61.26,22.27)-drift[47])*5.882);
  d=min(d,length(q-vec2(66.06,34.07)-drift[48])*5.882);
  d=min(d,length(q-vec2(61.39,39.32)-drift[49])*6.250);
  d=min(d,length(q-vec2(55.19,43.32)-drift[50])*6.250);
  d=min(d,length(q-vec2(49.43,13.23)-drift[51])*1.887);
  d=min(d,length(q-vec2(55.34,9.62)-drift[52])*1.389);
  d=min(d,length(q-vec2(60.47,9.10)-drift[53])*1.587);
  d=min(d,length(q-vec2(68.11,8.00)-drift[54])*1.299);
  d=min(d,length(q-vec2(71.96,6.70)-drift[55])*1.786);
  d=min(d,length(q-vec2(76.39,15.06)-drift[56])*1.282);
  d=min(d,length(q-vec2(59.26,19.37)-drift[57])*5.882);
  d=min(d,length(q-vec2(49.11,14.86)-drift[58])*6.667);
  d=min(d,length(q-vec2(66.11,12.46)-drift[59])*6.667);
 }
 return 1.-smoothstep(3.3,10.2,d);
}
float sunPatch(vec2 q,float crown){
 vec2 u=q+vec2(.081*sin(clock*.82+q.y),.066*cos(.68*clock+q.x*.62));
 float stipple=noiseAt(u*1.32)*.49+noiseAt(u*3.54+vec2(.065*clock,-.041*clock))*.33+noiseAt(u*8.74)*.18;
 return 1.-smoothstep(.61,.766,.654*crown+.84*(stipple-.31));
}
float boxOcclusion(vec2 p,vec2 origin,vec2 radius,float height){
 vec2 u=(p-origin-radius)/slant,v=(p-origin+radius)/slant;
 vec2 lo=min(u,v),hi=max(u,v);
 return smoothstep(-.14,.09,min(min(hi.x,hi.y),height)-max(max(lo.x,lo.y),-.06));
}
float beam(vec2 q,vec2 path,vec2 origin,float width,float len){
 vec2 a=q-origin;
 float t=clamp(-dot(a,path)/max(dot(path,path),.0001),.0,1.);
 vec2 delta=a+path*t;
 float f=dot(delta,delta)/(width*width);
 return max(0.,1.-f)*smoothstep(.0,.18,t)*smoothstep(.0,.13,1.-t)*min(1.,len*.092);
}
float poolRadius(vec2 p){
 vec2 q=(p-vec2(-4.6,11.4))/vec2(4.45,3.30);
 float a=atan(q.y,q.x+.00001);
 return length(q)/(1.+.074*sin(3.*a+.6)+.048*cos(5.*a-.5)+.022*sin(8.*a));
}
float footShade(vec3 delta){
 return (1.-smoothstep(.042,.224,length(delta.xz)))*(1.-smoothstep(.025,.34,abs(delta.y)));
}

float canopyDirect(vec2 p, float height, out vec2 lightUV){
 lightUV = p - slant * height;
 float crown = grove(lightUV);
 float sun = sunPatch(lightUV, crown);
 float skyLight = smoothstep(6., 19., height);
 float direct = mix(sun, 1., skyLight * .92);
 if(height<4.){
  float cover=999.;
  {vec2 v=p-vec2(-24.20,-4.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-22.20,-15.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-21.80,7.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-11.40,-18.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(2.00,-20.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(14.80,-16.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(21.20,-4.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(26.80,5.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(33.40,14.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-2.20,25.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(13.80,27.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(24.40,28.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-14.80,20.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-23.80,19.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(18.40,19.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(34.40,31.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(20.60,-11.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-13.20,29.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-33.60,-10.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-5.20,-30.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(31.20,-14.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-29.80,12.60);cover=min(cover,dot(v,v));}
  direct*=mix(.31,1.,smoothstep(7.,42.,cover));
 }
 return direct;
}

vec3 applyAtmosphere(vec3 col, vec3 worldPos, vec2 lightUV, float d){
 float height = worldPos.y;
 vec3 ray = normalize(worldPos - eye);
 float mist = smoothstep(8., 76., d) * (.94 - .28 * smoothstep(3., 19., height));
 col = mix(col, mix(vec3(.492, .749, .714), horizonTint, smoothstep(28., 74., d)), mist);
 vec2 source = eye.xz - slant * eye.y, travel = lightUV - source;
 float shafts = beam(source, travel, vec2(-3.2, 2.6), 1.05, d) + beam(source, travel, vec2(1.8, 3.6), .54, d)
  + beam(source, travel, vec2(-4.4, 10.8), 1.25, d) + beam(source, travel, vec2(-1.4, 12.8), .48, d)
  + beam(source, travel, vec2(5.4, -4.8), 1.10, d) + beam(source, travel, vec2(13.2, 7.2), 1.15, d)
  + beam(source, travel, vec2(19.4, 12.4), 1.25, d) + beam(source, travel, vec2(25.6, 18.2), 1.05, d)
  + beam(source, travel, vec2(-12.4, 1.4), .78, d) + beam(source, travel, vec2(8.0, 14.2), .74, d);
 vec3 stoveE = vec3(-8.2, .81, -7.17) - eye, campE = vec3(-13.2, .54, 1.6) - eye;
 vec3 ember = dot(stoveE, stoveE) < dot(campE, campE) ? stoveE : campE;
 float alongFire = dot(ember, ray);
 if(alongFire > 0. && alongFire < d + .3){
  vec3 offset = ember - ray * alongFire; offset.y *= .74;
  float falloff = max(0., 1. - dot(offset, offset) * 1.74);
  col += vec3(1., .366, .048) * falloff * falloff * (.32 + .04 * sin(clock * 7.) + .035 * sin(clock * 12.4));
 }
 float glow = pow(max(0., dot(ray, normalize(vec3(-.59, 1., .34)))), 5.);
 col += vec3(1., .901, .566) * (.139 + .26 * glow) * shafts * (.85 + .14 * sin(clock * .74));
 col += vec3(.131, .107, .062) * glow * smoothstep(2., 21., d);
 return mix(col, horizonTint, smoothstep(54., 108., d));
}

vec3 applyFireAndInterior(vec3 col, vec3 worldPos, bool isTerrain, bool isCottageFloor){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 vec2 localHouse = p - vec2(-8.2, -4.8);
 vec3 stoveF = worldPos - vec3(-8.2, .76, -7.17), campF = worldPos - vec3(-13.2, .30, 1.6);
 vec3 fromFire = dot(stoveF, stoveF) < dot(campF, campF) ? stoveF : campF;
 if(max(abs(localHouse.x) - 3.43, abs(localHouse.y) - 3.) < 0. && height < 3.1){
  col *= vec3(.97, .87, .837);
  float glow = max(0., 1. - length(vec3(abs(localHouse.x) - 2.15, height - 1.74, abs(localHouse.y) - 3.04)) * .636);
  col += vec3(.47, .243, .052) * glow * glow;
  if(isCottageFloor && height < .21){
   vec2 q = vec2(abs(localHouse.x) - 2.12, localHouse.y + 1.38);
   float pane = 1. - smoothstep(.63, .92, length(q * vec2(1., .59)));
   col += vec3(.23, .14, .047) * pane * smoothstep(.024, .105, min(abs(q.x), abs(q.y)));
  }
  col += vec3(.61, .286, .067) * max(0., 1. - length(fromFire) * .218) * (.89 + .084 * sin(6. * clock) + .05 * cos(10.5 * clock));
 }
 if(dot(fromFire, fromFire) < 4.){
  float burn = .94 + .09 * sin(7. * clock) + .066 * cos(11.8 * clock);
  float fireDist = length(fromFire);
  if(isTerrain){
   float dirt = length(fromFire.xz) + .14 * (noiseAt(p * 8.) - .5);
   col = mix(vec3(.18, .105, .078), col, smoothstep(.55, .91, dirt));
  }
  col += vec3(1., .39, .074) * burn * pow(max(0., 1. - fireDist * .52), 3.) * .61;
 }
 return col;
}

in highp vec3 worldPos;
in mediump vec3 color;
out vec4 fragColor;
uniform vec4 woolShadows[3];
uniform vec4 hogShadow[3];
float fallenShade(vec2 p,vec2 axis,float halfLen,float radius){
 float d=length(p-axis*clamp(dot(p,axis),-halfLen,halfLen));
 return 1.-smoothstep(radius*.42,radius*1.47,d);
}
float segDist(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/max(dot(d,d),.0001),0.,1.));}
float pathMask(vec2 p){
 float d=99.;
 d=min(d,segDist(p,vec2(-8.20,-0.50),vec2(-4.00,1.80)));
 d=min(d,segDist(p,vec2(-4.00,1.80),vec2(0.40,3.20)));
 d=min(d,segDist(p,vec2(-2.40,8.30),vec2(-1.10,5.60)));
 d=min(d,segDist(p,vec2(-1.10,5.60),vec2(0.40,3.20)));
 d=min(d,segDist(p,vec2(6.44,-3.18),vec2(7.20,0.40)));
 d=min(d,segDist(p,vec2(7.20,0.40),vec2(7.20,3.80)));
 d=min(d,segDist(p,vec2(0.40,3.20),vec2(7.20,3.80)));
 d=min(d,segDist(p,vec2(7.20,3.80),vec2(13.40,7.40)));
 d=min(d,segDist(p,vec2(13.40,7.40),vec2(19.40,12.20)));
 d=min(d,segDist(p,vec2(19.40,12.20),vec2(25.60,18.00)));
 d=min(d,segDist(p,vec2(25.60,18.00),vec2(32.40,24.80)));
 if(p.x>30.){
  d=min(d,segDist(p,vec2(32.40,24.80),vec2(37.60,24.00)));
  d=min(d,segDist(p,vec2(37.60,24.00),vec2(40.10,24.90)));
  d=min(d,segDist(p,vec2(40.10,24.90),vec2(43.25,24.15)));
  d=min(d,segDist(p,vec2(43.25,24.15),vec2(46.30,21.00)));
  d=min(d,segDist(p,vec2(46.30,21.00),vec2(50.60,18.35)));
  d=min(d,segDist(p,vec2(50.60,18.35),vec2(55.40,16.70)));
  d=min(d,segDist(p,vec2(55.40,16.70),vec2(60.00,16.95)));
  d=min(d,segDist(p,vec2(60.00,16.95),vec2(65.00,16.20)));
  d=min(d,segDist(p,vec2(65.00,16.20),vec2(70.00,13.30)));
  float sideTrail=99.;
  sideTrail=min(sideTrail,segDist(p,vec2(40.10,24.90),vec2(42.00,26.90)));
  sideTrail=min(sideTrail,segDist(p,vec2(42.00,26.90),vec2(43.80,30.00)));
  sideTrail=min(sideTrail,segDist(p,vec2(43.80,30.00),vec2(46.70,31.50)));
  sideTrail=min(sideTrail,segDist(p,vec2(46.70,31.50),vec2(48.45,32.00)));
  d=min(d,sideTrail+.32);
 }
 float wobble=.20*(paintNoise(p*.85)-.5)+.09*(noiseAt(p*6.)-.5);
 float w=.13*smoothstep(31.,40.,p.x)+mix(1.08,.90,smoothstep(6.,30.,p.x+p.y))+.24*(1.-smoothstep(0.,2.5,length(p-vec2(.4,3.2))));
 return 1.-smoothstep(w-.38,w+.28,d+wobble);
}
void main(){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 if(abs(p.x + 4.6) < 5.4 && abs(p.y - 11.4) < 4.2 && poolRadius(p) < 1.) discard;
 float d = length(eye - worldPos);
 vec2 q = p + vec2(.66 * noiseAt(p * .55), .71 * noiseAt(p * .76 + 9.));
 float broad = paintNoise(q * vec2(.33, .54));
 float fine = noiseAt(p * vec2(10., 18.)) * .6 + noiseAt(p * vec2(31., 43.)) * .4;
 float brush = smoothstep(.383, .658, broad + .182 * (fine - .5));
 vec3 col = mix(vec3(.231, .502, .243), vec3(.683, .81, .322), brush) + .108 * (fine - .5);
 col += vec3(.078, .072, .034) * smoothstep(.594, .64, noiseAt(q * vec2(2., 5.)) * .68 + fine * .32);
 float pm = pathMask(p);
 if(pm > .001){
  float grit = paintNoise(p * 3.8) + .35 * (fine - .5);
  vec3 dirt = mix(vec3(.59, .47, .32), vec3(.82, .71, .50), smoothstep(.25, .78, grit));
  dirt += vec3(.08, .07, .04) * smoothstep(.70, .84, noiseAt(p * 19.));
  col = mix(col, dirt, pm * .92);
 }
 col*=1.-.37*min(1.,fallenShade(p-vec2(-14.73,6.27),vec2(0.752,0.659),1.95,0.34)+fallenShade(p-vec2(14.67,-0.13),vec2(0.836,-0.548),2.35,0.47)+fallenShade(p-vec2(-3.33,-14.13),vec2(0.984,0.179),2.90,0.59)+fallenShade(p-vec2(15.67,12.67),vec2(0.682,0.731),2.15,0.41)+fallenShade(p-vec2(-16.73,-14.73),vec2(0.408,0.913),2.20,0.47)+fallenShade(p-vec2(27.27,12.47),vec2(0.913,-0.408),2.45,0.51));
 vec2 tableEdge = abs(p - vec2(-12.45, -4.66)) - vec2(0.57, 1.09);
 col *= .69 + .31 * smoothstep(-.035, .19, max(tableEdge.x, tableEdge.y));
 if(height < .33){
  float shadeLamb = 1.;
  for(int s = 0; s < 3; s++){
   vec4 ws = woolShadows[s];
   vec2 delta = p - ws.xy;
   vec2 local = vec2(dot(delta, vec2(ws.w, -ws.z)), dot(delta, ws.zw));
   shadeLamb = min(shadeLamb, smoothstep(.14, 1.02, length(local * vec2(1.55, 1.06))));
  }
  col *= .58 + .42 * shadeLamb;
 }
 float rHero = length(p - player.xz);
 col *= 1. - .42 * (1. - smoothstep(.06, .58, rHero)) * step(height, player.y + .04);
 vec2 lightUV;
 float direct = canopyDirect(p, height, lightUV);
 if(height < 1.18) direct *= 1. - boxOcclusion(p, vec2(-12.62, -4.80) + slant * (1.19 - height), vec2(0.61, 1.13), .05);
 float mineral = 0.;
 if(height<.43&&mineral<.5){
  float rockShade=1.;
  rockShade=min(rockShade,smoothstep(.72,1.13,length((p-vec2(5.0,11.6)-slant*0.226)/vec2(0.91,0.71))));
  rockShade=min(rockShade,smoothstep(.72,1.13,length((p-vec2(8.2,15.0)-slant*0.461)/vec2(1.49,1.10))));
  rockShade=min(rockShade,smoothstep(.72,1.13,length((p-vec2(11.8,12.2)-slant*0.785)/vec2(1.82,1.61))));
  rockShade=min(rockShade,smoothstep(.72,1.13,length((p-vec2(6.8,19.6)-slant*1.540)/vec2(2.65,2.22))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(-2.8,-1.6)-slant*0.454)/vec2(1.10,1.10))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(-13.8,-8.4)-slant*0.483)/vec2(1.21,1.21))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(-10.8,5.8)-slant*0.428)/vec2(1.05,1.05))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(0.8,10.6)-slant*0.470)/vec2(1.16,1.16))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(11.4,-7.2)-slant*0.487)/vec2(1.18,1.18))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(1.2,-10.8)-slant*0.441)/vec2(1.10,1.10))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(12.2,3.2)-slant*0.462)/vec2(1.13,1.13))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(13.6,17.6)-slant*0.479)/vec2(1.16,1.16))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(22.4,11.4)-slant*0.504)/vec2(1.24,1.24))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(25.4,21.8)-slant*0.454)/vec2(1.11,1.11))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(-16.6,11.8)-slant*0.479)/vec2(1.18,1.18))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(8.6,24.4)-slant*0.462)/vec2(1.13,1.13))));
  if(height<.28&&abs(p.x)<36.&&abs(p.y)<30.){
   float shade=1.;
   {vec2 rel=p-vec2(-14.80,6.20)-slant*0.174;vec2 ext=abs(vec2(dot(rel,vec2(0.752,0.659)),dot(rel,vec2(-0.659,0.752))))-vec2(1.95,0.30);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(14.60,-0.20)-slant*0.249;vec2 ext=abs(vec2(dot(rel,vec2(0.836,-0.548)),dot(rel,vec2(0.548,0.836))))-vec2(2.35,0.43);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(-3.40,-14.20)-slant*0.319;vec2 ext=abs(vec2(dot(rel,vec2(0.984,0.179)),dot(rel,vec2(-0.179,0.984))))-vec2(2.90,0.55);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(15.60,12.60)-slant*0.215;vec2 ext=abs(vec2(dot(rel,vec2(0.682,0.731)),dot(rel,vec2(-0.731,0.682))))-vec2(2.15,0.37);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(-16.80,-14.80)-slant*0.249;vec2 ext=abs(vec2(dot(rel,vec2(0.408,0.913)),dot(rel,vec2(-0.913,0.408))))-vec2(2.20,0.43);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(27.20,12.40)-slant*0.273;vec2 ext=abs(vec2(dot(rel,vec2(0.913,-0.408)),dot(rel,vec2(0.408,0.913))))-vec2(2.45,0.47);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   rockShade=min(rockShade,mix(shade,1.,smoothstep(.025,.275,height)));
  }
  direct*=rockShade;col*=.8+.2*rockShade;
 }
 if(height < 4.2){
  vec2 hero = p - player.xz - slant * max(0., player.y - height);
  float dist = length(hero - slant * clamp(dot(hero, slant) / dot(slant, slant), .0, 1.87));
  if(height <= player.y + .15) direct *= smoothstep(.17, .41, dist);
  if(height < .43){
   float wool = 1.;
   for(int s = 0; s < 3; s++){
    vec4 ws = woolShadows[s];
    vec2 fleece = p - ws.xy - slant * .66;
    wool = min(wool, smoothstep(.72, 1.05, length(vec2(dot(fleece, vec2(ws.w, -ws.z)) * 1.97, dot(fleece, ws.zw) * 1.48))));
   }
   direct *= wool;
  }
 }
 float hndl = dot(normalize(color), normalize(vec3(-.59, 1., .34)));
 float facing = .78 + .22 * smoothstep(-.25, .92, hndl);
 vec3 shadeColor = col * vec3(.395, .637, .762) + vec3(.017, .057, .092);
 vec3 sunlight = col * vec3(1.052, 1.014, .926) + vec3(.024, .012, .008);
 col = mix(shadeColor, sunlight, direct) * facing;
 col = applyFireAndInterior(col, worldPos, true, false);
 if(height < .4){
  vec2 localHouse = p - vec2(-8.2, -4.8);
  float shadeHouse = length(max(abs(localHouse - vec2(.8, -.51)) - vec2(3.95, 3.24), vec2(0.)));
  col *= .64 + .36 * smoothstep(.0, 1.14, shadeHouse);
 }
 for(int k = 0; k < 3; k++){
  vec4 hog = hogShadow[k]; vec2 h = p - hog.xy;
  if(dot(h, h) < 1.3) col *= .58 + .42 * smoothstep(.08, 1.09, length(vec2(1.55 * dot(h, vec2(hog.w, -hog.z)), dot(h, hog.zw))));
 }
 fragColor = vec4(applyAtmosphere(col, worldPos, lightUV, d), 1.);
}`;
const VS_MEADOW = `precision highp float;
in vec3 position, rgb;
in float leaf;
uniform mat4 projectionMatrix, modelViewMatrix;
uniform vec4 breeze, frontData;
uniform float clock, uHighlight;
out highp vec3 worldPos;
out mediump vec3 color;
out mediump float mineral;
void main(){
 worldPos = position;
 mineral = leaf < -1.9 ? -leaf - 1. : 0.;
 if(leaf == -12.){
  worldPos.y += .008 * sin(2.4 * position.x + 1.7 * position.z + clock * 1.21) + .005 * sin(4.2 * position.z - 1.1 * position.x - clock * .86);
  worldPos.x += .018 * sin(clock * .9 + position.z * 1.2);
  mineral = 0.;
 }
 float u = frontData.z - dot(position.xz, frontData.xy);
 float gust = frontData.w * (smoothstep(0., .24, u) * (1. - smoothstep(.29, .82, u)) + .34 * smoothstep(.43, .64, u) * (1. - smoothstep(.64, 1., u)));
 float heading = .15 + .58 * sin(.341 * (clock - .069 * position.x - .023 * position.z) + breeze.z) + .23 * sin(.71 * (clock + .064 * position.z - .044 * position.x));
 vec2 dir = mix(vec2(cos(heading), sin(heading)), normalize(frontData.xy), min(1., gust * 1.45));
 worldPos.xz += dir * max(0., leaf) * (.18 + .56 * gust + .125 * sin(clock * 3. - position.x * 1.4 - position.z * .64));
 color = uHighlight > .5 ? mix(rgb, vec3(1., .95, .58), .16 + .04 * sin(clock * 3.)) : rgb;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.);
}`;
const FS_MEADOW = `precision highp float;
uniform sampler2D grain;
uniform vec3 eye, player;
uniform vec2 drift[60];
uniform float clock;
const vec2 slant = vec2(.59, -.34);
const vec3 horizonTint = vec3(.61, .761, .605);
float noiseAt(vec2 v){ return texture(grain, v/256.).r; }
float paintNoise(vec2 p){
 return .52*noiseAt(p)+.275*noiseAt(p*2.37+31.)+.14*noiseAt(p*5.27-17.)+.065*noiseAt(p*12.6);
}
float grove(vec2 q){
 float d=99.;
 d=min(d,length(q-vec2(-16.47,-9.05)-drift[0])*0.96);
 d=min(d,length(q-vec2(-14.77,-20.08)-drift[1])*1.00);
 d=min(d,length(q-vec2(-14.52,3.21)-drift[2])*1.02);
 d=min(d,length(q-vec2(-3.60,-23.29)-drift[3])*0.95);
 d=min(d,length(q-vec2(9.58,-24.57)-drift[4])*0.98);
 d=min(d,length(q-vec2(22.23,-21.08)-drift[5])*1.00);
 d=min(d,length(q-vec2(28.93,-8.85)-drift[6])*0.96);
 d=min(d,length(q-vec2(34.08,1.61)-drift[7])*1.02);
 d=min(d,length(q-vec2(40.53,10.69)-drift[8])*1.04);
 d=min(d,length(q-vec2(5.38,20.83)-drift[9])*0.98);
 d=min(d,length(q-vec2(21.38,23.03)-drift[10])*0.98);
 d=min(d,length(q-vec2(31.53,24.49)-drift[11])*1.04);
 d=min(d,length(q-vec2(-10.64,18.20)-drift[12])*1.61);
 d=min(d,length(q-vec2(-17.86,15.98)-drift[13])*1.25);
 d=min(d,length(q-vec2(23.01,17.15)-drift[14])*1.61);
 d=min(d,length(q-vec2(41.24,27.66)-drift[15])*1.09);
 d=min(d,length(q-vec2(25.65,-14.71)-drift[16])*1.47);
 d=min(d,length(q-vec2(-8.15,26.89)-drift[17])*1.47);
 d=min(d,length(q-vec2(-15.61,-10.88)-drift[18])*6.25);
 d=min(d,length(q-vec2(14.71,-6.04)-drift[19])*6.67);
 d=min(d,length(q-vec2(2.39,15.72)-drift[20])*6.25);
 d=min(d,length(q-vec2(20.91,5.36)-drift[21])*6.67);
 d=min(d,length(q-vec2(-25.72,-15.14)-drift[22])*0.94);
 d=min(d,length(q-vec2(2.82,-34.82)-drift[23])*0.93);
 d=min(d,length(q-vec2(39.00,-18.69)-drift[24])*0.95);
 d=min(d,length(q-vec2(-22.07,8.15)-drift[25])*0.96);
 if(q.x>27.){
  d=min(d,length(q-vec2(39.83,16.03)-drift[26])*1.887);
  d=min(d,length(q-vec2(45.61,14.70)-drift[27])*1.299);
  d=min(d,length(q-vec2(42.78,27.62)-drift[28])*1.961);
  d=min(d,length(q-vec2(45.99,18.06)-drift[29])*2.326);
  d=min(d,length(q-vec2(51.85,22.61)-drift[30])*1.613);
  d=min(d,length(q-vec2(46.62,31.35)-drift[31])*1.449);
  d=min(d,length(q-vec2(49.99,34.73)-drift[32])*1.351);
  d=min(d,length(q-vec2(55.08,37.92)-drift[33])*1.163);
  d=min(d,length(q-vec2(62.22,38.48)-drift[34])*1.370);
  d=min(d,length(q-vec2(68.60,31.89)-drift[35])*1.124);
  d=min(d,length(q-vec2(67.27,23.79)-drift[36])*1.333);
  d=min(d,length(q-vec2(61.66,18.02)-drift[37])*1.266);
  d=min(d,length(q-vec2(54.73,20.33)-drift[38])*1.887);
  d=min(d,length(q-vec2(38.99,26.92)-drift[39])*6.250);
  d=min(d,length(q-vec2(44.39,32.72)-drift[40])*6.250);
  d=min(d,length(q-vec2(50.34,23.04)-drift[41])*6.250);
  d=min(d,length(q-vec2(61.29,37.32)-drift[42])*6.250);
  d=min(d,length(q-vec2(67.30,40.52)-drift[43])*1.724);
  d=min(d,length(q-vec2(72.17,35.30)-drift[44])*1.587);
  d=min(d,length(q-vec2(70.06,29.15)-drift[45])*2.083);
  d=min(d,length(q-vec2(68.23,18.86)-drift[46])*1.754);
  d=min(d,length(q-vec2(61.26,22.27)-drift[47])*5.882);
  d=min(d,length(q-vec2(66.06,34.07)-drift[48])*5.882);
  d=min(d,length(q-vec2(61.39,39.32)-drift[49])*6.250);
  d=min(d,length(q-vec2(55.19,43.32)-drift[50])*6.250);
  d=min(d,length(q-vec2(49.43,13.23)-drift[51])*1.887);
  d=min(d,length(q-vec2(55.34,9.62)-drift[52])*1.389);
  d=min(d,length(q-vec2(60.47,9.10)-drift[53])*1.587);
  d=min(d,length(q-vec2(68.11,8.00)-drift[54])*1.299);
  d=min(d,length(q-vec2(71.96,6.70)-drift[55])*1.786);
  d=min(d,length(q-vec2(76.39,15.06)-drift[56])*1.282);
  d=min(d,length(q-vec2(59.26,19.37)-drift[57])*5.882);
  d=min(d,length(q-vec2(49.11,14.86)-drift[58])*6.667);
  d=min(d,length(q-vec2(66.11,12.46)-drift[59])*6.667);
 }
 return 1.-smoothstep(3.3,10.2,d);
}
float sunPatch(vec2 q,float crown){
 vec2 u=q+vec2(.081*sin(clock*.82+q.y),.066*cos(.68*clock+q.x*.62));
 float stipple=noiseAt(u*1.32)*.49+noiseAt(u*3.54+vec2(.065*clock,-.041*clock))*.33+noiseAt(u*8.74)*.18;
 return 1.-smoothstep(.61,.766,.654*crown+.84*(stipple-.31));
}
float boxOcclusion(vec2 p,vec2 origin,vec2 radius,float height){
 vec2 u=(p-origin-radius)/slant,v=(p-origin+radius)/slant;
 vec2 lo=min(u,v),hi=max(u,v);
 return smoothstep(-.14,.09,min(min(hi.x,hi.y),height)-max(max(lo.x,lo.y),-.06));
}
float beam(vec2 q,vec2 path,vec2 origin,float width,float len){
 vec2 a=q-origin;
 float t=clamp(-dot(a,path)/max(dot(path,path),.0001),.0,1.);
 vec2 delta=a+path*t;
 float f=dot(delta,delta)/(width*width);
 return max(0.,1.-f)*smoothstep(.0,.18,t)*smoothstep(.0,.13,1.-t)*min(1.,len*.092);
}
float poolRadius(vec2 p){
 vec2 q=(p-vec2(-4.6,11.4))/vec2(4.45,3.30);
 float a=atan(q.y,q.x+.00001);
 return length(q)/(1.+.074*sin(3.*a+.6)+.048*cos(5.*a-.5)+.022*sin(8.*a));
}
float footShade(vec3 delta){
 return (1.-smoothstep(.042,.224,length(delta.xz)))*(1.-smoothstep(.025,.34,abs(delta.y)));
}

float canopyDirect(vec2 p, float height, out vec2 lightUV){
 lightUV = p - slant * height;
 float crown = grove(lightUV);
 float sun = sunPatch(lightUV, crown);
 float skyLight = smoothstep(6., 19., height);
 float direct = mix(sun, 1., skyLight * .92);
 if(height<4.){
  float cover=999.;
  {vec2 v=p-vec2(-24.20,-4.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-22.20,-15.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-21.80,7.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-11.40,-18.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(2.00,-20.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(14.80,-16.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(21.20,-4.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(26.80,5.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(33.40,14.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-2.20,25.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(13.80,27.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(24.40,28.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-14.80,20.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-23.80,19.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(18.40,19.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(34.40,31.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(20.60,-11.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-13.20,29.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-33.60,-10.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-5.20,-30.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(31.20,-14.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-29.80,12.60);cover=min(cover,dot(v,v));}
  direct*=mix(.31,1.,smoothstep(7.,42.,cover));
 }
 return direct;
}

vec3 applyAtmosphere(vec3 col, vec3 worldPos, vec2 lightUV, float d){
 float height = worldPos.y;
 vec3 ray = normalize(worldPos - eye);
 float mist = smoothstep(8., 76., d) * (.94 - .28 * smoothstep(3., 19., height));
 col = mix(col, mix(vec3(.492, .749, .714), horizonTint, smoothstep(28., 74., d)), mist);
 vec2 source = eye.xz - slant * eye.y, travel = lightUV - source;
 float shafts = beam(source, travel, vec2(-3.2, 2.6), 1.05, d) + beam(source, travel, vec2(1.8, 3.6), .54, d)
  + beam(source, travel, vec2(-4.4, 10.8), 1.25, d) + beam(source, travel, vec2(-1.4, 12.8), .48, d)
  + beam(source, travel, vec2(5.4, -4.8), 1.10, d) + beam(source, travel, vec2(13.2, 7.2), 1.15, d)
  + beam(source, travel, vec2(19.4, 12.4), 1.25, d) + beam(source, travel, vec2(25.6, 18.2), 1.05, d)
  + beam(source, travel, vec2(-12.4, 1.4), .78, d) + beam(source, travel, vec2(8.0, 14.2), .74, d);
 vec3 stoveE = vec3(-8.2, .81, -7.17) - eye, campE = vec3(-13.2, .54, 1.6) - eye;
 vec3 ember = dot(stoveE, stoveE) < dot(campE, campE) ? stoveE : campE;
 float alongFire = dot(ember, ray);
 if(alongFire > 0. && alongFire < d + .3){
  vec3 offset = ember - ray * alongFire; offset.y *= .74;
  float falloff = max(0., 1. - dot(offset, offset) * 1.74);
  col += vec3(1., .366, .048) * falloff * falloff * (.32 + .04 * sin(clock * 7.) + .035 * sin(clock * 12.4));
 }
 float glow = pow(max(0., dot(ray, normalize(vec3(-.59, 1., .34)))), 5.);
 col += vec3(1., .901, .566) * (.139 + .26 * glow) * shafts * (.85 + .14 * sin(clock * .74));
 col += vec3(.131, .107, .062) * glow * smoothstep(2., 21., d);
 return mix(col, horizonTint, smoothstep(54., 108., d));
}

vec3 applyFireAndInterior(vec3 col, vec3 worldPos, bool isTerrain, bool isCottageFloor){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 vec2 localHouse = p - vec2(-8.2, -4.8);
 vec3 stoveF = worldPos - vec3(-8.2, .76, -7.17), campF = worldPos - vec3(-13.2, .30, 1.6);
 vec3 fromFire = dot(stoveF, stoveF) < dot(campF, campF) ? stoveF : campF;
 if(max(abs(localHouse.x) - 3.43, abs(localHouse.y) - 3.) < 0. && height < 3.1){
  col *= vec3(.97, .87, .837);
  float glow = max(0., 1. - length(vec3(abs(localHouse.x) - 2.15, height - 1.74, abs(localHouse.y) - 3.04)) * .636);
  col += vec3(.47, .243, .052) * glow * glow;
  if(isCottageFloor && height < .21){
   vec2 q = vec2(abs(localHouse.x) - 2.12, localHouse.y + 1.38);
   float pane = 1. - smoothstep(.63, .92, length(q * vec2(1., .59)));
   col += vec3(.23, .14, .047) * pane * smoothstep(.024, .105, min(abs(q.x), abs(q.y)));
  }
  col += vec3(.61, .286, .067) * max(0., 1. - length(fromFire) * .218) * (.89 + .084 * sin(6. * clock) + .05 * cos(10.5 * clock));
 }
 if(dot(fromFire, fromFire) < 4.){
  float burn = .94 + .09 * sin(7. * clock) + .066 * cos(11.8 * clock);
  float fireDist = length(fromFire);
  if(isTerrain){
   float dirt = length(fromFire.xz) + .14 * (noiseAt(p * 8.) - .5);
   col = mix(vec3(.18, .105, .078), col, smoothstep(.55, .91, dirt));
  }
  col += vec3(1., .39, .074) * burn * pow(max(0., 1. - fireDist * .52), 3.) * .61;
 }
 return col;
}

in highp vec3 worldPos;
in mediump vec3 color;
in mediump float mineral;
out vec4 fragColor;
uniform vec3 leftPrint, rightPrint;
uniform vec4 woolShadows[3];
uniform vec4 hogShadow[3];
uniform float uHighlight;
float fallenShade(vec2 p,vec2 axis,float halfLen,float radius){
 float d=length(p-axis*clamp(dot(p,axis),-halfLen,halfLen));
 return 1.-smoothstep(radius*.42,radius*1.47,d);
}
vec3 riverbed(vec2 p){
 // Rounded stones with offset cells, a lit rim and sand in the seams.
 vec2 uv=p*vec2(4.6,6.4)+.24*sin(p.yx*3.3)+.083*sin(p.yx*9.+clock*.84)*(1.-smoothstep(.72,.88,poolRadius(p)));
 vec2 cell=floor(uv),loc=fract(uv),delta=vec2(0.);
 float best=9.,other=9.,seed=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 n=vec2(float(i),float(j)),q=cell+n;
  vec3 r=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
  r+=dot(r,r.yzx+33.33);r=fract((r.xxy+r.yzz)*r.zyx);
  vec2 dif=loc-n-.12-.76*r.xy;
  float d=dot(dif,dif)*(.72+.68*r.z);
  if(d<best){other=best;best=d;delta=dif;seed=r.z;}
  else other=min(other,d);
 }
 float edge=min(other-best,.41-best);
 vec3 stone=mix(vec3(.27,.364,.39),vec3(.85,.79,.61),seed);
 stone*=.86+.27*dot(delta,vec2(-1.,.8))+.19*smoothstep(.05,.23,edge);
 return mix(vec3(.244,.32,.279),stone,smoothstep(.012,.11,edge));
}
void main(){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 float d = length(eye - worldPos);
 vec3 col = color;
 if(mineral > 11.5){
  vec2 q = p + vec2(.66 * noiseAt(p * .55), .71 * noiseAt(p * .76 + 9.));
  float broad = paintNoise(q * vec2(.33, .54));
  float fine = noiseAt(p * vec2(10., 18.)) * .6 + noiseAt(p * vec2(31., 43.)) * .4;
  float brush = smoothstep(.383, .658, broad + .182 * (fine - .5));
  col = mix(vec3(.231, .502, .243), vec3(.683, .81, .322), brush) + .108 * (fine - .5);
  col += vec3(.078, .072, .034) * smoothstep(.594, .64, noiseAt(q * vec2(2., 5.)) * .68 + fine * .32);
  col*=1.-.37*min(1.,fallenShade(p-vec2(-14.73,6.27),vec2(0.752,0.659),1.95,0.34)+fallenShade(p-vec2(14.67,-0.13),vec2(0.836,-0.548),2.35,0.47)+fallenShade(p-vec2(-3.33,-14.13),vec2(0.984,0.179),2.90,0.59)+fallenShade(p-vec2(15.67,12.67),vec2(0.682,0.731),2.15,0.41)+fallenShade(p-vec2(-16.73,-14.73),vec2(0.408,0.913),2.20,0.47)+fallenShade(p-vec2(27.27,12.47),vec2(0.913,-0.408),2.45,0.51));
  vec2 tableEdge = abs(p - vec2(-12.45, -4.66)) - vec2(0.57, 1.09);
  col *= .69 + .31 * smoothstep(-.035, .19, max(tableEdge.x, tableEdge.y));
 }
 if(height < .33){
  float shadeLamb = 1.;
  for(int s = 0; s < 3; s++){
   vec4 ws = woolShadows[s];
   vec2 delta = p - ws.xy;
   vec2 local = vec2(dot(delta, vec2(ws.w, -ws.z)), dot(delta, ws.zw));
   shadeLamb = min(shadeLamb, smoothstep(.14, 1.02, length(local * vec2(1.55, 1.06))));
  }
  col *= .58 + .42 * shadeLamb;
 }
 if(height < 2.) col *= 1. - .48 * max(footShade(worldPos - leftPrint), footShade(worldPos - rightPrint));
 vec3 ray = normalize(worldPos - eye);
 vec2 lightUV;
 float direct = canopyDirect(p, height, lightUV);
 if(height < 1.18) direct *= 1. - boxOcclusion(p, vec2(-12.62, -4.80) + slant * (1.19 - height), vec2(0.61, 1.13), .05);
 if(mineral > 11.5){
  float r = poolRadius(p);
  vec3 bed = riverbed(p);
  float caustic = noiseAt(p * 4. + vec2(.2 * clock, .17 * clock)) + .11 * sin(8. * p.x + clock);
  bed += vec3(.18, .24, .174) * smoothstep(.78, .93, caustic);
  bed = mix(bed * vec3(.72, 1.06, 1.03), bed, smoothstep(.42, .93, r));
  float mud = paintNoise(p * 2.85) + .2 * (noiseAt(p * 22.) - .5);
  float bank = r + .096 * (mud - .5);
  float grass = max(smoothstep(.913, 1.012, bank), smoothstep(.965, 1., r));
  vec3 silt = mix(vec3(.42, .418, .241), vec3(.737, .663, .439), mud);
  bed = mix(bed * .92, silt, .76 * smoothstep(.827, .975, bank));
  col = mix(bed, col, grass);
 }else if(mineral > 3.){
  float kind = floor((mineral - 3.) * .5);
  float up = (mineral - 4. - 2. * kind) / .7;
  vec2 axis = kind < .5 ? vec2(.909, .417) : kind < 1.5 ? vec2(.814, -.581) : vec2(.971, .238);
  vec2 uv = vec2(dot(p, axis), dot(p, vec2(-axis.y, axis.x)) + .71 * height);
  uv.y += .08 * noiseAt(uv * 2.7) + .023 * sin(6. * uv.x + uv.y * 8.);
  float ridges = noiseAt(uv * vec2(1.1, 16.));
  float fine = noiseAt(uv * vec2(2.7, 39.));
  float mossPatch = paintNoise(p * 2.25 + height * 1.37);
  float chip = noiseAt(p * 19. + height * 8.);
  col *= .86 + .16 * smoothstep(.38, .44, ridges) + .13 * smoothstep(.68, .72, ridges);
  col *= .77 + .23 * smoothstep(.18, .245, fine);
  col += vec3(.112, .082, .049) * smoothstep(.71, .8, fine);
  col = mix(vec3(.185, .166, .215), col, .45 + .55 * smoothstep(.015, .32, height));
  float growth = mossPatch + .32 * up + .093 * (chip - .5) + .09 * (fine - .5);
  float border = kind < .5 ? .884 : kind < 1.5 ? .645 : .753;
  vec3 moss = mix(vec3(.18, .35, .205), vec3(.5, .666, .247), smoothstep(.04, .91, up));
  moss += vec3(.172, .156, .073) * smoothstep(border + .09, border + .13, growth) + .07 * step(.7, chip);
  col = mix(col, vec3(.19, .274, .16), smoothstep(border - .045, border - .015, growth));
  col = mix(col, moss, smoothstep(border - .014, border + .012, growth));
 }else if(mineral > .5){
  float h = mineral - 1.;
  vec2 uv = p + height * vec2(.41, .73);
  float brush = .62 * noiseAt(uv * 2.2) + .38 * noiseAt((p - height * vec2(.84, .38)) * 4.);
  float cuts = noiseAt(vec2(uv.x * 3., uv.y * 3.) + 31.);
  float flecks = noiseAt(p * 24. + vec2(height * 13., 0.));
  float split = height + .17 * p.x - .12 * p.y + .065 * noiseAt(uv * 3.);
  float seam = fract(split * .92);
  float ends = smoothstep(.50, .65, noiseAt(p * 1.65 + floor(split * .92)));
  float weight = ends * (1. - smoothstep(.70, .91, h)) * smoothstep(.12, .33, h);
  col *= 1. - weight * .32 * (1. - smoothstep(.0, .037, seam));
  col += weight * .094 * smoothstep(.95, .99, seam);
  col *= .94 + .065 * step(.41, brush) + .05 * step(.61, cuts);
  col = mix(col, vec3(.29, .40, .464), .39 * (1. - smoothstep(.0, .49, h)));
  col += vec3(.094, .082, .062) * smoothstep(.79, .98, h);
  float groveMoss = brush + .07 * (flecks - .5) + .20 * (1. - smoothstep(.01, .23, h)) + .24 * smoothstep(.72, .98, h);
  float cover = smoothstep(.675, .704, groveMoss);
  vec3 fern = mix(vec3(.245, .415, .225), vec3(.48, .659, .246), smoothstep(.05, .85, h));
  fern += vec3(.174, .155, .059) * smoothstep(.75, .79, groveMoss) + .052 * step(.65, flecks);
  col = mix(col, fern, cover);
  col += .1 * step(.83, flecks) * step(.56, brush);
  vec3 focusPoint = player + vec3(0., 1.05, 0.) - eye;
  float along = dot(worldPos - eye, focusPoint) / dot(focusPoint, focusPoint);
  float occlude = length((worldPos - eye - along * focusPoint) * vec3(1., .58, 1.));
  if(along < .82 && length(p - player.xz) > .92 && occlude < .98 && fract(dot(floor(gl_FragCoord.xy), vec2(.75488, .56984))) > smoothstep(.44, .98, occlude)) discard;
 }
 if(height<.43&&mineral<.5){
  float rockShade=1.;
  rockShade=min(rockShade,smoothstep(.72,1.13,length((p-vec2(5.0,11.6)-slant*0.226)/vec2(0.91,0.71))));
  rockShade=min(rockShade,smoothstep(.72,1.13,length((p-vec2(8.2,15.0)-slant*0.461)/vec2(1.49,1.10))));
  rockShade=min(rockShade,smoothstep(.72,1.13,length((p-vec2(11.8,12.2)-slant*0.785)/vec2(1.82,1.61))));
  rockShade=min(rockShade,smoothstep(.72,1.13,length((p-vec2(6.8,19.6)-slant*1.540)/vec2(2.65,2.22))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(-2.8,-1.6)-slant*0.454)/vec2(1.10,1.10))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(-13.8,-8.4)-slant*0.483)/vec2(1.21,1.21))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(-10.8,5.8)-slant*0.428)/vec2(1.05,1.05))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(0.8,10.6)-slant*0.470)/vec2(1.16,1.16))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(11.4,-7.2)-slant*0.487)/vec2(1.18,1.18))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(1.2,-10.8)-slant*0.441)/vec2(1.10,1.10))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(12.2,3.2)-slant*0.462)/vec2(1.13,1.13))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(13.6,17.6)-slant*0.479)/vec2(1.16,1.16))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(22.4,11.4)-slant*0.504)/vec2(1.24,1.24))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(25.4,21.8)-slant*0.454)/vec2(1.11,1.11))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(-16.6,11.8)-slant*0.479)/vec2(1.18,1.18))));
  rockShade=min(rockShade,smoothstep(.58,1.14,length((p-vec2(8.6,24.4)-slant*0.462)/vec2(1.13,1.13))));
  if(height<.28&&abs(p.x)<36.&&abs(p.y)<30.){
   float shade=1.;
   {vec2 rel=p-vec2(-14.80,6.20)-slant*0.174;vec2 ext=abs(vec2(dot(rel,vec2(0.752,0.659)),dot(rel,vec2(-0.659,0.752))))-vec2(1.95,0.30);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(14.60,-0.20)-slant*0.249;vec2 ext=abs(vec2(dot(rel,vec2(0.836,-0.548)),dot(rel,vec2(0.548,0.836))))-vec2(2.35,0.43);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(-3.40,-14.20)-slant*0.319;vec2 ext=abs(vec2(dot(rel,vec2(0.984,0.179)),dot(rel,vec2(-0.179,0.984))))-vec2(2.90,0.55);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(15.60,12.60)-slant*0.215;vec2 ext=abs(vec2(dot(rel,vec2(0.682,0.731)),dot(rel,vec2(-0.731,0.682))))-vec2(2.15,0.37);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(-16.80,-14.80)-slant*0.249;vec2 ext=abs(vec2(dot(rel,vec2(0.408,0.913)),dot(rel,vec2(-0.913,0.408))))-vec2(2.20,0.43);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   {vec2 rel=p-vec2(27.20,12.40)-slant*0.273;vec2 ext=abs(vec2(dot(rel,vec2(0.913,-0.408)),dot(rel,vec2(0.408,0.913))))-vec2(2.45,0.47);shade=min(shade,smoothstep(-.11,.24,max(ext.x,ext.y)));}
   rockShade=min(rockShade,mix(shade,1.,smoothstep(.025,.275,height)));
  }
  direct*=rockShade;col*=.8+.2*rockShade;
 }
 if(height < 4.2 || mineral > .5){
  vec2 hero = p - player.xz - slant * max(0., player.y - height);
  float dist = length(hero - slant * clamp(dot(hero, slant) / dot(slant, slant), .0, 1.87));
  if(height <= player.y + .15) direct *= smoothstep(.17, .41, dist);
  if(height < .43){
   float wool = 1.;
   for(int s = 0; s < 3; s++){
    vec4 ws = woolShadows[s];
    vec2 fleece = p - ws.xy - slant * .66;
    wool = min(wool, smoothstep(.72, 1.05, length(vec2(dot(fleece, vec2(ws.w, -ws.z)) * 1.97, dot(fleece, ws.zw) * 1.48))));
   }
   direct *= wool;
  }
 }
 float facing = 1., rim = 0.;
 if(mineral < 11.5){
  vec3 n = cross(dFdx(worldPos), dFdy(worldPos));
  n *= inversesqrt(max(1.e-18, dot(n, n)));
  float ndl = dot(n, normalize(vec3(-.59, 1., .34)));
  float band = smoothstep(-.145, .14, ndl);
  facing = mix(.68 + .22 * band + .1 * max(0., ndl), 1., .49);
  rim = smoothstep(.52, .98, 1. - abs(dot(n, ray))) * smoothstep(-.3, .55, ndl) * .21;
 }
 if(uHighlight > .5) direct = .98;
 vec3 shadeColor = col * vec3(.395, .637, .762) + vec3(.017, .057, .092);
 vec3 sunlight = col * vec3(1.052, 1.014, .926) + vec3(.024, .012, .008);
 col = mix(shadeColor, sunlight, direct) * facing + rim * (.34 + .66 * direct) * vec3(.236, .206, .132);
 col = applyFireAndInterior(col, worldPos, false, false);
 if(height < .4){
  vec2 localHouse = p - vec2(-8.2, -4.8);
  float shadeHouse = length(max(abs(localHouse - vec2(.8, -.51)) - vec2(3.95, 3.24), vec2(0.)));
  col *= .64 + .36 * smoothstep(.0, 1.14, shadeHouse);
 }
 for(int k = 0; k < 3; k++){
  vec4 hog = hogShadow[k]; vec2 h = p - hog.xy;
  if(dot(h, h) < 1.3) col *= .58 + .42 * smoothstep(.08, 1.09, length(vec2(1.55 * dot(h, vec2(hog.w, -hog.z)), dot(h, hog.zw))));
 }
 fragColor = vec4(applyAtmosphere(col, worldPos, lightUV, d), 1.);
}`;
const VS_GLOW = `precision highp float;
in vec3 position;
uniform mat4 projectionMatrix, modelViewMatrix;
uniform vec4 focus;
void main(){
 vec3 worldPos = focus.xyz + (position - focus.xyz) * focus.w;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.);
}`;
const FS_GLOW = `precision highp float;
out vec4 fragColor;
void main(){
 fragColor = vec4(1., .87, .48, .045);
}`;
const VS_ACTOR = `precision highp float;
in vec3 position, rgb;
uniform mat4 projectionMatrix, modelViewMatrix;
out highp vec3 worldPos;
out mediump vec3 color;
void main(){
 worldPos = position;
 color = rgb;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.);
}`;
const FS_ACTOR = `precision highp float;
uniform sampler2D grain;
uniform vec3 eye, player;
uniform vec2 drift[60];
uniform float clock;
const vec2 slant = vec2(.59, -.34);
const vec3 horizonTint = vec3(.61, .761, .605);
float noiseAt(vec2 v){ return texture(grain, v/256.).r; }
float paintNoise(vec2 p){
 return .52*noiseAt(p)+.275*noiseAt(p*2.37+31.)+.14*noiseAt(p*5.27-17.)+.065*noiseAt(p*12.6);
}
float grove(vec2 q){
 float d=99.;
 d=min(d,length(q-vec2(-16.47,-9.05)-drift[0])*0.96);
 d=min(d,length(q-vec2(-14.77,-20.08)-drift[1])*1.00);
 d=min(d,length(q-vec2(-14.52,3.21)-drift[2])*1.02);
 d=min(d,length(q-vec2(-3.60,-23.29)-drift[3])*0.95);
 d=min(d,length(q-vec2(9.58,-24.57)-drift[4])*0.98);
 d=min(d,length(q-vec2(22.23,-21.08)-drift[5])*1.00);
 d=min(d,length(q-vec2(28.93,-8.85)-drift[6])*0.96);
 d=min(d,length(q-vec2(34.08,1.61)-drift[7])*1.02);
 d=min(d,length(q-vec2(40.53,10.69)-drift[8])*1.04);
 d=min(d,length(q-vec2(5.38,20.83)-drift[9])*0.98);
 d=min(d,length(q-vec2(21.38,23.03)-drift[10])*0.98);
 d=min(d,length(q-vec2(31.53,24.49)-drift[11])*1.04);
 d=min(d,length(q-vec2(-10.64,18.20)-drift[12])*1.61);
 d=min(d,length(q-vec2(-17.86,15.98)-drift[13])*1.25);
 d=min(d,length(q-vec2(23.01,17.15)-drift[14])*1.61);
 d=min(d,length(q-vec2(41.24,27.66)-drift[15])*1.09);
 d=min(d,length(q-vec2(25.65,-14.71)-drift[16])*1.47);
 d=min(d,length(q-vec2(-8.15,26.89)-drift[17])*1.47);
 d=min(d,length(q-vec2(-15.61,-10.88)-drift[18])*6.25);
 d=min(d,length(q-vec2(14.71,-6.04)-drift[19])*6.67);
 d=min(d,length(q-vec2(2.39,15.72)-drift[20])*6.25);
 d=min(d,length(q-vec2(20.91,5.36)-drift[21])*6.67);
 d=min(d,length(q-vec2(-25.72,-15.14)-drift[22])*0.94);
 d=min(d,length(q-vec2(2.82,-34.82)-drift[23])*0.93);
 d=min(d,length(q-vec2(39.00,-18.69)-drift[24])*0.95);
 d=min(d,length(q-vec2(-22.07,8.15)-drift[25])*0.96);
 if(q.x>27.){
  d=min(d,length(q-vec2(39.83,16.03)-drift[26])*1.887);
  d=min(d,length(q-vec2(45.61,14.70)-drift[27])*1.299);
  d=min(d,length(q-vec2(42.78,27.62)-drift[28])*1.961);
  d=min(d,length(q-vec2(45.99,18.06)-drift[29])*2.326);
  d=min(d,length(q-vec2(51.85,22.61)-drift[30])*1.613);
  d=min(d,length(q-vec2(46.62,31.35)-drift[31])*1.449);
  d=min(d,length(q-vec2(49.99,34.73)-drift[32])*1.351);
  d=min(d,length(q-vec2(55.08,37.92)-drift[33])*1.163);
  d=min(d,length(q-vec2(62.22,38.48)-drift[34])*1.370);
  d=min(d,length(q-vec2(68.60,31.89)-drift[35])*1.124);
  d=min(d,length(q-vec2(67.27,23.79)-drift[36])*1.333);
  d=min(d,length(q-vec2(61.66,18.02)-drift[37])*1.266);
  d=min(d,length(q-vec2(54.73,20.33)-drift[38])*1.887);
  d=min(d,length(q-vec2(38.99,26.92)-drift[39])*6.250);
  d=min(d,length(q-vec2(44.39,32.72)-drift[40])*6.250);
  d=min(d,length(q-vec2(50.34,23.04)-drift[41])*6.250);
  d=min(d,length(q-vec2(61.29,37.32)-drift[42])*6.250);
  d=min(d,length(q-vec2(67.30,40.52)-drift[43])*1.724);
  d=min(d,length(q-vec2(72.17,35.30)-drift[44])*1.587);
  d=min(d,length(q-vec2(70.06,29.15)-drift[45])*2.083);
  d=min(d,length(q-vec2(68.23,18.86)-drift[46])*1.754);
  d=min(d,length(q-vec2(61.26,22.27)-drift[47])*5.882);
  d=min(d,length(q-vec2(66.06,34.07)-drift[48])*5.882);
  d=min(d,length(q-vec2(61.39,39.32)-drift[49])*6.250);
  d=min(d,length(q-vec2(55.19,43.32)-drift[50])*6.250);
  d=min(d,length(q-vec2(49.43,13.23)-drift[51])*1.887);
  d=min(d,length(q-vec2(55.34,9.62)-drift[52])*1.389);
  d=min(d,length(q-vec2(60.47,9.10)-drift[53])*1.587);
  d=min(d,length(q-vec2(68.11,8.00)-drift[54])*1.299);
  d=min(d,length(q-vec2(71.96,6.70)-drift[55])*1.786);
  d=min(d,length(q-vec2(76.39,15.06)-drift[56])*1.282);
  d=min(d,length(q-vec2(59.26,19.37)-drift[57])*5.882);
  d=min(d,length(q-vec2(49.11,14.86)-drift[58])*6.667);
  d=min(d,length(q-vec2(66.11,12.46)-drift[59])*6.667);
 }
 return 1.-smoothstep(3.3,10.2,d);
}
float sunPatch(vec2 q,float crown){
 vec2 u=q+vec2(.081*sin(clock*.82+q.y),.066*cos(.68*clock+q.x*.62));
 float stipple=noiseAt(u*1.32)*.49+noiseAt(u*3.54+vec2(.065*clock,-.041*clock))*.33+noiseAt(u*8.74)*.18;
 return 1.-smoothstep(.61,.766,.654*crown+.84*(stipple-.31));
}
float boxOcclusion(vec2 p,vec2 origin,vec2 radius,float height){
 vec2 u=(p-origin-radius)/slant,v=(p-origin+radius)/slant;
 vec2 lo=min(u,v),hi=max(u,v);
 return smoothstep(-.14,.09,min(min(hi.x,hi.y),height)-max(max(lo.x,lo.y),-.06));
}
float beam(vec2 q,vec2 path,vec2 origin,float width,float len){
 vec2 a=q-origin;
 float t=clamp(-dot(a,path)/max(dot(path,path),.0001),.0,1.);
 vec2 delta=a+path*t;
 float f=dot(delta,delta)/(width*width);
 return max(0.,1.-f)*smoothstep(.0,.18,t)*smoothstep(.0,.13,1.-t)*min(1.,len*.092);
}
float poolRadius(vec2 p){
 vec2 q=(p-vec2(-4.6,11.4))/vec2(4.45,3.30);
 float a=atan(q.y,q.x+.00001);
 return length(q)/(1.+.074*sin(3.*a+.6)+.048*cos(5.*a-.5)+.022*sin(8.*a));
}
float footShade(vec3 delta){
 return (1.-smoothstep(.042,.224,length(delta.xz)))*(1.-smoothstep(.025,.34,abs(delta.y)));
}

float canopyDirect(vec2 p, float height, out vec2 lightUV){
 lightUV = p - slant * height;
 float crown = grove(lightUV);
 float sun = sunPatch(lightUV, crown);
 float skyLight = smoothstep(6., 19., height);
 float direct = mix(sun, 1., skyLight * .92);
 if(height<4.){
  float cover=999.;
  {vec2 v=p-vec2(-24.20,-4.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-22.20,-15.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-21.80,7.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-11.40,-18.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(2.00,-20.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(14.80,-16.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(21.20,-4.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(26.80,5.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(33.40,14.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-2.20,25.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(13.80,27.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(24.40,28.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-14.80,20.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-23.80,19.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(18.40,19.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(34.40,31.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(20.60,-11.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-13.20,29.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-33.60,-10.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-5.20,-30.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(31.20,-14.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-29.80,12.60);cover=min(cover,dot(v,v));}
  direct*=mix(.31,1.,smoothstep(7.,42.,cover));
 }
 return direct;
}

vec3 applyAtmosphere(vec3 col, vec3 worldPos, vec2 lightUV, float d){
 float height = worldPos.y;
 vec3 ray = normalize(worldPos - eye);
 float mist = smoothstep(8., 76., d) * (.94 - .28 * smoothstep(3., 19., height));
 col = mix(col, mix(vec3(.492, .749, .714), horizonTint, smoothstep(28., 74., d)), mist);
 vec2 source = eye.xz - slant * eye.y, travel = lightUV - source;
 float shafts = beam(source, travel, vec2(-3.2, 2.6), 1.05, d) + beam(source, travel, vec2(1.8, 3.6), .54, d)
  + beam(source, travel, vec2(-4.4, 10.8), 1.25, d) + beam(source, travel, vec2(-1.4, 12.8), .48, d)
  + beam(source, travel, vec2(5.4, -4.8), 1.10, d) + beam(source, travel, vec2(13.2, 7.2), 1.15, d)
  + beam(source, travel, vec2(19.4, 12.4), 1.25, d) + beam(source, travel, vec2(25.6, 18.2), 1.05, d)
  + beam(source, travel, vec2(-12.4, 1.4), .78, d) + beam(source, travel, vec2(8.0, 14.2), .74, d);
 vec3 stoveE = vec3(-8.2, .81, -7.17) - eye, campE = vec3(-13.2, .54, 1.6) - eye;
 vec3 ember = dot(stoveE, stoveE) < dot(campE, campE) ? stoveE : campE;
 float alongFire = dot(ember, ray);
 if(alongFire > 0. && alongFire < d + .3){
  vec3 offset = ember - ray * alongFire; offset.y *= .74;
  float falloff = max(0., 1. - dot(offset, offset) * 1.74);
  col += vec3(1., .366, .048) * falloff * falloff * (.32 + .04 * sin(clock * 7.) + .035 * sin(clock * 12.4));
 }
 float glow = pow(max(0., dot(ray, normalize(vec3(-.59, 1., .34)))), 5.);
 col += vec3(1., .901, .566) * (.139 + .26 * glow) * shafts * (.85 + .14 * sin(clock * .74));
 col += vec3(.131, .107, .062) * glow * smoothstep(2., 21., d);
 return mix(col, horizonTint, smoothstep(54., 108., d));
}

vec3 applyFireAndInterior(vec3 col, vec3 worldPos, bool isTerrain, bool isCottageFloor){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 vec2 localHouse = p - vec2(-8.2, -4.8);
 vec3 stoveF = worldPos - vec3(-8.2, .76, -7.17), campF = worldPos - vec3(-13.2, .30, 1.6);
 vec3 fromFire = dot(stoveF, stoveF) < dot(campF, campF) ? stoveF : campF;
 if(max(abs(localHouse.x) - 3.43, abs(localHouse.y) - 3.) < 0. && height < 3.1){
  col *= vec3(.97, .87, .837);
  float glow = max(0., 1. - length(vec3(abs(localHouse.x) - 2.15, height - 1.74, abs(localHouse.y) - 3.04)) * .636);
  col += vec3(.47, .243, .052) * glow * glow;
  if(isCottageFloor && height < .21){
   vec2 q = vec2(abs(localHouse.x) - 2.12, localHouse.y + 1.38);
   float pane = 1. - smoothstep(.63, .92, length(q * vec2(1., .59)));
   col += vec3(.23, .14, .047) * pane * smoothstep(.024, .105, min(abs(q.x), abs(q.y)));
  }
  col += vec3(.61, .286, .067) * max(0., 1. - length(fromFire) * .218) * (.89 + .084 * sin(6. * clock) + .05 * cos(10.5 * clock));
 }
 if(dot(fromFire, fromFire) < 4.){
  float burn = .94 + .09 * sin(7. * clock) + .066 * cos(11.8 * clock);
  float fireDist = length(fromFire);
  if(isTerrain){
   float dirt = length(fromFire.xz) + .14 * (noiseAt(p * 8.) - .5);
   col = mix(vec3(.18, .105, .078), col, smoothstep(.55, .91, dirt));
  }
  col += vec3(1., .39, .074) * burn * pow(max(0., 1. - fireDist * .52), 3.) * .61;
 }
 return col;
}

in highp vec3 worldPos;
in mediump vec3 color;
out vec4 fragColor;
uniform vec3 maskBasis[3];
void main(){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 float d = length(eye - worldPos);
 if(color.r < -2.){
  bool head = color.r < -6.;
  vec3 N = normalize(color + vec3(head ? 8. : 4., 0., 0.)), V = normalize(eye - worldPos);
  float key = dot(N, normalize(vec3(-.54, .92, -.32)));
  float edge = 1. - clamp(dot(V, N), 0., 1.);
  vec3 shell = mix(vec3(.066, .077, .121), vec3(.168, .195, .271), smoothstep(-.55, 1., key));
  shell += vec3(.035, .042, .06) * pow(max(0., dot(N, normalize(V + vec3(-.64, 1., -.38)))), 14.);
  shell += vec3(.064, .098, .149) * pow(edge, 3.) * smoothstep(-.25, .72, N.y);
  shell = mix(shell, vec3(.015, .017, .042), smoothstep(.66, .98, edge) * (head ? 1. : .49));
  vec3 stoveH = vec3(-8.2, .76, -7.17) - worldPos, campH = vec3(-13.2, .44, 1.6) - worldPos;
  vec3 heat = dot(stoveH, stoveH) < dot(campH, campH) ? stoveH : campH;
  shell += vec3(.39, .15, .049) * max(0., dot(N, normalize(heat))) * max(0., 1. - length(heat) * .41) * (.92 + .08 * sin(clock * 7.));
  if(head){
   vec3 diff = worldPos - maskBasis[0];
   float u = abs(dot(diff, maskBasis[1])) - .065, v = dot(diff, maskBasis[2]) - .226;
   if(dot(diff, cross(maskBasis[1], maskBasis[2])) > .075){
    float blink = .07 + .93 * smoothstep(.0, .094, abs(mod(clock + .42 * sin(.76 * clock), 4.94) - 3.8));
    float r = length(vec2((u - .265 * v) / .0235, v / (.032 * blink)));
    float aa = clamp(.042 * d, .065, .49);
    shell += vec3(.211, .215, .228) * exp(-.67 * r * r);
    shell = mix(shell, mix(vec3(.998, .992, .938), vec3(.86, .865, .838), smoothstep(.49, 1.12, r)), 1. - smoothstep(1. - aa, 1. + aa, r));
   }
  }
  fragColor = vec4(mix(shell, vec3(.67, .84, .868), smoothstep(13., 44., d)), 1.);
  return;
 }
 if(color.r > 1.9){
  float h = color.g + .11 * (color.b - .5) + .042 * sin(19. * p.x + height * 7. - 5. * clock);
  vec3 fire = mix(vec3(1., .976, .64), vec3(1., .727, .122), smoothstep(.18, .46, h));
  fire = mix(fire, vec3(1., .355, .052), smoothstep(.46, .66, h));
  fire = mix(fire, vec3(1., .16, .038), smoothstep(.73, 1., h));
  if(color.r > 3.2) fire = vec3(1., .85, .32);
  fragColor = vec4(fire, 1.);
  return;
 }
 vec3 col = color;
 vec3 ray = normalize(worldPos - eye);
 vec2 lightUV;
 float direct = canopyDirect(p, height, lightUV);
 if(height < 1.18) direct *= 1. - boxOcclusion(p, vec2(-12.62, -4.80) + slant * (1.19 - height), vec2(0.61, 1.13), .05);
 vec3 n = cross(dFdx(worldPos), dFdy(worldPos));
 n *= inversesqrt(max(1.e-18, dot(n, n)));
 float ndl = dot(n, normalize(vec3(-.59, 1., .34)));
 float band = smoothstep(-.145, .14, ndl);
 float facing = mix(.68 + .22 * band + .1 * max(0., ndl), 1., .7);
 float rim = smoothstep(.52, .98, 1. - abs(dot(n, ray))) * smoothstep(-.3, .55, ndl) * .52;
 vec3 shadeColor = col * vec3(.715, .824, .929) + vec3(.016, .032, .063);
 vec3 sunlight = col * vec3(1.075, 1.03, .963) + vec3(.014, .008, .012);
 col = mix(shadeColor, sunlight, direct) * facing + rim * (.34 + .66 * direct) * vec3(.236, .206, .132);
 col = applyFireAndInterior(col, worldPos, false, false);
 if(height < -.062) col = mix(col, vec3(.044, .275, .286), .31 * smoothstep(.062, .55, -height));
 fragColor = vec4(applyAtmosphere(col, worldPos, lightUV, d), 1.);
}`;
const VS_COTTAGE = `precision highp float;
in vec3 position, rgb;
in float leaf;
uniform mat4 projectionMatrix, modelViewMatrix;
uniform vec4 breeze;
uniform float clock, doorSwing, isDoor;
out highp vec3 worldPos;
out mediump vec3 color;
void main(){
 worldPos = position;
 if(isDoor > .5){
  vec2 hinge = vec2(-9.09, -1.70);
  float c = cos(doorSwing), s = sin(doorSwing);
  worldPos.xz = hinge + mat2(c, -s, s, c) * (position.xz - hinge);
 }else if(leaf > 0.){
  float q = 1.77 * clock + position.x * 1.77 + position.z * .83;
  worldPos.xz += leaf * (.024 + .045 * breeze.w) * breeze.xy * (sin(q) + .41 * sin(2.27 * q));
  worldPos.y += .015 * leaf * cos(1.36 * q);
 }
 color = rgb;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.);
}`;
const FS_COTTAGE = `precision highp float;
uniform sampler2D grain;
uniform vec3 eye, player;
uniform vec2 drift[60];
uniform float clock;
const vec2 slant = vec2(.59, -.34);
const vec3 horizonTint = vec3(.61, .761, .605);
float noiseAt(vec2 v){ return texture(grain, v/256.).r; }
float paintNoise(vec2 p){
 return .52*noiseAt(p)+.275*noiseAt(p*2.37+31.)+.14*noiseAt(p*5.27-17.)+.065*noiseAt(p*12.6);
}
float grove(vec2 q){
 float d=99.;
 d=min(d,length(q-vec2(-16.47,-9.05)-drift[0])*0.96);
 d=min(d,length(q-vec2(-14.77,-20.08)-drift[1])*1.00);
 d=min(d,length(q-vec2(-14.52,3.21)-drift[2])*1.02);
 d=min(d,length(q-vec2(-3.60,-23.29)-drift[3])*0.95);
 d=min(d,length(q-vec2(9.58,-24.57)-drift[4])*0.98);
 d=min(d,length(q-vec2(22.23,-21.08)-drift[5])*1.00);
 d=min(d,length(q-vec2(28.93,-8.85)-drift[6])*0.96);
 d=min(d,length(q-vec2(34.08,1.61)-drift[7])*1.02);
 d=min(d,length(q-vec2(40.53,10.69)-drift[8])*1.04);
 d=min(d,length(q-vec2(5.38,20.83)-drift[9])*0.98);
 d=min(d,length(q-vec2(21.38,23.03)-drift[10])*0.98);
 d=min(d,length(q-vec2(31.53,24.49)-drift[11])*1.04);
 d=min(d,length(q-vec2(-10.64,18.20)-drift[12])*1.61);
 d=min(d,length(q-vec2(-17.86,15.98)-drift[13])*1.25);
 d=min(d,length(q-vec2(23.01,17.15)-drift[14])*1.61);
 d=min(d,length(q-vec2(41.24,27.66)-drift[15])*1.09);
 d=min(d,length(q-vec2(25.65,-14.71)-drift[16])*1.47);
 d=min(d,length(q-vec2(-8.15,26.89)-drift[17])*1.47);
 d=min(d,length(q-vec2(-15.61,-10.88)-drift[18])*6.25);
 d=min(d,length(q-vec2(14.71,-6.04)-drift[19])*6.67);
 d=min(d,length(q-vec2(2.39,15.72)-drift[20])*6.25);
 d=min(d,length(q-vec2(20.91,5.36)-drift[21])*6.67);
 d=min(d,length(q-vec2(-25.72,-15.14)-drift[22])*0.94);
 d=min(d,length(q-vec2(2.82,-34.82)-drift[23])*0.93);
 d=min(d,length(q-vec2(39.00,-18.69)-drift[24])*0.95);
 d=min(d,length(q-vec2(-22.07,8.15)-drift[25])*0.96);
 if(q.x>27.){
  d=min(d,length(q-vec2(39.83,16.03)-drift[26])*1.887);
  d=min(d,length(q-vec2(45.61,14.70)-drift[27])*1.299);
  d=min(d,length(q-vec2(42.78,27.62)-drift[28])*1.961);
  d=min(d,length(q-vec2(45.99,18.06)-drift[29])*2.326);
  d=min(d,length(q-vec2(51.85,22.61)-drift[30])*1.613);
  d=min(d,length(q-vec2(46.62,31.35)-drift[31])*1.449);
  d=min(d,length(q-vec2(49.99,34.73)-drift[32])*1.351);
  d=min(d,length(q-vec2(55.08,37.92)-drift[33])*1.163);
  d=min(d,length(q-vec2(62.22,38.48)-drift[34])*1.370);
  d=min(d,length(q-vec2(68.60,31.89)-drift[35])*1.124);
  d=min(d,length(q-vec2(67.27,23.79)-drift[36])*1.333);
  d=min(d,length(q-vec2(61.66,18.02)-drift[37])*1.266);
  d=min(d,length(q-vec2(54.73,20.33)-drift[38])*1.887);
  d=min(d,length(q-vec2(38.99,26.92)-drift[39])*6.250);
  d=min(d,length(q-vec2(44.39,32.72)-drift[40])*6.250);
  d=min(d,length(q-vec2(50.34,23.04)-drift[41])*6.250);
  d=min(d,length(q-vec2(61.29,37.32)-drift[42])*6.250);
  d=min(d,length(q-vec2(67.30,40.52)-drift[43])*1.724);
  d=min(d,length(q-vec2(72.17,35.30)-drift[44])*1.587);
  d=min(d,length(q-vec2(70.06,29.15)-drift[45])*2.083);
  d=min(d,length(q-vec2(68.23,18.86)-drift[46])*1.754);
  d=min(d,length(q-vec2(61.26,22.27)-drift[47])*5.882);
  d=min(d,length(q-vec2(66.06,34.07)-drift[48])*5.882);
  d=min(d,length(q-vec2(61.39,39.32)-drift[49])*6.250);
  d=min(d,length(q-vec2(55.19,43.32)-drift[50])*6.250);
  d=min(d,length(q-vec2(49.43,13.23)-drift[51])*1.887);
  d=min(d,length(q-vec2(55.34,9.62)-drift[52])*1.389);
  d=min(d,length(q-vec2(60.47,9.10)-drift[53])*1.587);
  d=min(d,length(q-vec2(68.11,8.00)-drift[54])*1.299);
  d=min(d,length(q-vec2(71.96,6.70)-drift[55])*1.786);
  d=min(d,length(q-vec2(76.39,15.06)-drift[56])*1.282);
  d=min(d,length(q-vec2(59.26,19.37)-drift[57])*5.882);
  d=min(d,length(q-vec2(49.11,14.86)-drift[58])*6.667);
  d=min(d,length(q-vec2(66.11,12.46)-drift[59])*6.667);
 }
 return 1.-smoothstep(3.3,10.2,d);
}
float sunPatch(vec2 q,float crown){
 vec2 u=q+vec2(.081*sin(clock*.82+q.y),.066*cos(.68*clock+q.x*.62));
 float stipple=noiseAt(u*1.32)*.49+noiseAt(u*3.54+vec2(.065*clock,-.041*clock))*.33+noiseAt(u*8.74)*.18;
 return 1.-smoothstep(.61,.766,.654*crown+.84*(stipple-.31));
}
float boxOcclusion(vec2 p,vec2 origin,vec2 radius,float height){
 vec2 u=(p-origin-radius)/slant,v=(p-origin+radius)/slant;
 vec2 lo=min(u,v),hi=max(u,v);
 return smoothstep(-.14,.09,min(min(hi.x,hi.y),height)-max(max(lo.x,lo.y),-.06));
}
float beam(vec2 q,vec2 path,vec2 origin,float width,float len){
 vec2 a=q-origin;
 float t=clamp(-dot(a,path)/max(dot(path,path),.0001),.0,1.);
 vec2 delta=a+path*t;
 float f=dot(delta,delta)/(width*width);
 return max(0.,1.-f)*smoothstep(.0,.18,t)*smoothstep(.0,.13,1.-t)*min(1.,len*.092);
}
float poolRadius(vec2 p){
 vec2 q=(p-vec2(-4.6,11.4))/vec2(4.45,3.30);
 float a=atan(q.y,q.x+.00001);
 return length(q)/(1.+.074*sin(3.*a+.6)+.048*cos(5.*a-.5)+.022*sin(8.*a));
}
float footShade(vec3 delta){
 return (1.-smoothstep(.042,.224,length(delta.xz)))*(1.-smoothstep(.025,.34,abs(delta.y)));
}

float canopyDirect(vec2 p, float height, out vec2 lightUV){
 lightUV = p - slant * height;
 float crown = grove(lightUV);
 float sun = sunPatch(lightUV, crown);
 float skyLight = smoothstep(6., 19., height);
 float direct = mix(sun, 1., skyLight * .92);
 if(height<4.){
  float cover=999.;
  {vec2 v=p-vec2(-24.20,-4.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-22.20,-15.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-21.80,7.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-11.40,-18.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(2.00,-20.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(14.80,-16.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(21.20,-4.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(26.80,5.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(33.40,14.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-2.20,25.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(13.80,27.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(24.40,28.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-14.80,20.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-23.80,19.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(18.40,19.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(34.40,31.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(20.60,-11.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-13.20,29.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-33.60,-10.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-5.20,-30.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(31.20,-14.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-29.80,12.60);cover=min(cover,dot(v,v));}
  direct*=mix(.31,1.,smoothstep(7.,42.,cover));
 }
 return direct;
}

vec3 applyAtmosphere(vec3 col, vec3 worldPos, vec2 lightUV, float d){
 float height = worldPos.y;
 vec3 ray = normalize(worldPos - eye);
 float mist = smoothstep(8., 76., d) * (.94 - .28 * smoothstep(3., 19., height));
 col = mix(col, mix(vec3(.492, .749, .714), horizonTint, smoothstep(28., 74., d)), mist);
 vec2 source = eye.xz - slant * eye.y, travel = lightUV - source;
 float shafts = beam(source, travel, vec2(-3.2, 2.6), 1.05, d) + beam(source, travel, vec2(1.8, 3.6), .54, d)
  + beam(source, travel, vec2(-4.4, 10.8), 1.25, d) + beam(source, travel, vec2(-1.4, 12.8), .48, d)
  + beam(source, travel, vec2(5.4, -4.8), 1.10, d) + beam(source, travel, vec2(13.2, 7.2), 1.15, d)
  + beam(source, travel, vec2(19.4, 12.4), 1.25, d) + beam(source, travel, vec2(25.6, 18.2), 1.05, d)
  + beam(source, travel, vec2(-12.4, 1.4), .78, d) + beam(source, travel, vec2(8.0, 14.2), .74, d);
 vec3 stoveE = vec3(-8.2, .81, -7.17) - eye, campE = vec3(-13.2, .54, 1.6) - eye;
 vec3 ember = dot(stoveE, stoveE) < dot(campE, campE) ? stoveE : campE;
 float alongFire = dot(ember, ray);
 if(alongFire > 0. && alongFire < d + .3){
  vec3 offset = ember - ray * alongFire; offset.y *= .74;
  float falloff = max(0., 1. - dot(offset, offset) * 1.74);
  col += vec3(1., .366, .048) * falloff * falloff * (.32 + .04 * sin(clock * 7.) + .035 * sin(clock * 12.4));
 }
 float glow = pow(max(0., dot(ray, normalize(vec3(-.59, 1., .34)))), 5.);
 col += vec3(1., .901, .566) * (.139 + .26 * glow) * shafts * (.85 + .14 * sin(clock * .74));
 col += vec3(.131, .107, .062) * glow * smoothstep(2., 21., d);
 return mix(col, horizonTint, smoothstep(54., 108., d));
}

vec3 applyFireAndInterior(vec3 col, vec3 worldPos, bool isTerrain, bool isCottageFloor){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 vec2 localHouse = p - vec2(-8.2, -4.8);
 vec3 stoveF = worldPos - vec3(-8.2, .76, -7.17), campF = worldPos - vec3(-13.2, .30, 1.6);
 vec3 fromFire = dot(stoveF, stoveF) < dot(campF, campF) ? stoveF : campF;
 if(max(abs(localHouse.x) - 3.43, abs(localHouse.y) - 3.) < 0. && height < 3.1){
  col *= vec3(.97, .87, .837);
  float glow = max(0., 1. - length(vec3(abs(localHouse.x) - 2.15, height - 1.74, abs(localHouse.y) - 3.04)) * .636);
  col += vec3(.47, .243, .052) * glow * glow;
  if(isCottageFloor && height < .21){
   vec2 q = vec2(abs(localHouse.x) - 2.12, localHouse.y + 1.38);
   float pane = 1. - smoothstep(.63, .92, length(q * vec2(1., .59)));
   col += vec3(.23, .14, .047) * pane * smoothstep(.024, .105, min(abs(q.x), abs(q.y)));
  }
  col += vec3(.61, .286, .067) * max(0., 1. - length(fromFire) * .218) * (.89 + .084 * sin(6. * clock) + .05 * cos(10.5 * clock));
 }
 if(dot(fromFire, fromFire) < 4.){
  float burn = .94 + .09 * sin(7. * clock) + .066 * cos(11.8 * clock);
  float fireDist = length(fromFire);
  if(isTerrain){
   float dirt = length(fromFire.xz) + .14 * (noiseAt(p * 8.) - .5);
   col = mix(vec3(.18, .105, .078), col, smoothstep(.55, .91, dirt));
  }
  col += vec3(1., .39, .074) * burn * pow(max(0., 1. - fireDist * .52), 3.) * .61;
 }
 return col;
}

in highp vec3 worldPos;
in mediump vec3 color;
out vec4 fragColor;
uniform float isDoor;
void main(){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 float d = length(eye - worldPos);
 vec3 col = color;
 float rHero = length(p - player.xz);
 col *= 1. - .42 * (1. - smoothstep(.06, .58, rHero)) * step(height, player.y + .04);
 vec3 ray = normalize(worldPos - eye);
 vec2 lightUV;
 float direct = canopyDirect(p, height, lightUV);
 vec3 n = cross(dFdx(worldPos), dFdy(worldPos));
 n *= inversesqrt(max(1.e-18, dot(n, n)));
 float ndl = dot(n, normalize(vec3(-.59, 1., .34)));
 float band = smoothstep(-.145, .14, ndl);
 float facing = .68 + .22 * band + .1 * max(0., ndl);
 float rim = smoothstep(.52, .98, 1. - abs(dot(n, ray))) * smoothstep(-.3, .55, ndl);
 vec3 shadeColor = col * vec3(.395, .637, .762) + vec3(.017, .057, .092);
 vec3 sunlight = col * vec3(1.052, 1.014, .926) + vec3(.024, .012, .008);
 col = mix(shadeColor, sunlight, direct) * facing + rim * (.34 + .66 * direct) * vec3(.236, .206, .132);
 vec2 localHouse = p - vec2(-8.2, -4.8);
 col *= .94 + .098 * noiseAt(p * 4. + height * vec2(2., 11.));
 float flicker = .91 + .065 * sin(4.7 * clock + p.x) + .028 * sin(clock * 11.1 + p.y);
 vec3 lantern = vec3(abs(localHouse.x) - 1.163, height - 2.12, localHouse.y - 3.54);
 col += vec3(.55, .264, .046) * flicker * max(0., 1. - length(lantern) * 1.13);
 if(color.r > .93 && color.g > .58 && color.b < .44){
  float light = .5 + .5 * sin(3.6 * height + noiseAt(p * 7.) * .36);
  col = vec3(1., .677, .209) + vec3(.07, .234, .326) * light * flicker;
 }
 if(height > 3. && color.g > color.r && color.b < color.g * .67) col = mix(col, vec3(.58, .72, .183), .19);
 col = applyFireAndInterior(col, worldPos, false, isDoor < .5);
 fragColor = vec4(applyAtmosphere(col, worldPos, lightUV, d), 1.);
}`;
const VS_FOLIAGE = `precision highp float;
in vec3 position, rgb;
in float leaf;
in vec4 aPlace;
in vec4 aSway;
in vec4 aBreeze;
in float aTreeY;
in float aOpacity;
in float aRootMode;
uniform mat4 projectionMatrix, modelViewMatrix;
uniform vec2 trailWind[4];
uniform float clock;
out highp vec3 worldPos;
out mediump vec3 color;
out highp float localY;
out mediump float vOpacity;
out vec4 vPlace;
void main(){
 float size = length(aPlace.zw);
 worldPos = position;
 if(aRootMode > .5){
  localY = worldPos.y - aTreeY;
 }else{
  worldPos.y = worldPos.y * size + aTreeY;
  worldPos.xz = aPlace.xy + mat2(aPlace.z, aPlace.w, -aPlace.w, aPlace.z) * (position.xz - vec2(6.35, 16.2));
  localY = position.y * size;
 }
 vec2 local = worldPos.xz - aPlace.xy;
 float phase = clock * aSway.w + aSway.z - dot(local, aBreeze.xy) * .49;
 float blade = max(leaf, 0.);
 vec3 disp = vec3(0.);
 if(aRootMode > .5){
  float flutter = sin(phase * 3.2 + localY * 4.0) + .37 * sin(phase * 5.1 + local.y * 2.2);
  disp.xz += size * blade * aBreeze.w * (.24 + .21 * flutter) * aBreeze.xy;
  disp.y += size * blade * (.045 + .17 * aBreeze.w) * flutter;
 }else{
  float drop = max(0., -leaf - .01), h = (position.y + drop) * .048333;
  float flutter = sin(phase * 3.2 + position.y * 4.0) + .37 * sin(phase * 5.1 + local.y * 2.2);
  float ripple = sin(phase + .41 * local.x) + .46 * cos(phase * .69 + position.y * .63);
  float flex = (size < .2 ? 1.56 : 1.) * h * h;
  if(leaf < 0.){
   float u = clamp(drop / 13., 0., 1.);
   vec2 lag = mix(mix(trailWind[0], trailWind[1], smoothstep(0., .36, u)), mix(trailWind[2], trailWind[3], smoothstep(.64, 1., u)), smoothstep(.25, .78, u));
   float wave = sin(phase * .82 - drop * .74 + local.x * .71) + .38 * sin(phase * 1.45 - drop * 1.08 + local.y * .77);
   vec2 driftV = lag * (.16 + .16 * u + .038 * wave) + vec2(-aBreeze.y, aBreeze.x) * (.021 + .041 * aBreeze.w) * wave;
   disp.xz += drop * driftV;
   disp.y += drop * dot(driftV, driftV) * .59;
  }
  disp.xz += size * (flex * (1.77 * aSway.xy + .24 * aBreeze.w * ripple * aBreeze.xy) + blade * aBreeze.w * (.24 + .21 * flutter) * aBreeze.xy);
  disp.y += size * (blade * (.045 + .17 * aBreeze.w) * flutter - .315 * h * h * dot(aSway.xy, aSway.xy));
 }
 color = rgb;
 if(aRootMode < .5 && size < .7 && localY > 8. && rgb.g > rgb.r) color *= vec3(1.09, 1.055, .96);
 vOpacity = aOpacity;
 vPlace = aPlace;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos + disp, 1.);
}`;
const FS_FOLIAGE = `precision highp float;
uniform sampler2D grain;
uniform vec3 eye, player;
uniform vec2 drift[60];
uniform float clock;
const vec2 slant = vec2(.59, -.34);
const vec3 horizonTint = vec3(.61, .761, .605);
float noiseAt(vec2 v){ return texture(grain, v/256.).r; }
float paintNoise(vec2 p){
 return .52*noiseAt(p)+.275*noiseAt(p*2.37+31.)+.14*noiseAt(p*5.27-17.)+.065*noiseAt(p*12.6);
}
float grove(vec2 q){
 float d=99.;
 d=min(d,length(q-vec2(-16.47,-9.05)-drift[0])*0.96);
 d=min(d,length(q-vec2(-14.77,-20.08)-drift[1])*1.00);
 d=min(d,length(q-vec2(-14.52,3.21)-drift[2])*1.02);
 d=min(d,length(q-vec2(-3.60,-23.29)-drift[3])*0.95);
 d=min(d,length(q-vec2(9.58,-24.57)-drift[4])*0.98);
 d=min(d,length(q-vec2(22.23,-21.08)-drift[5])*1.00);
 d=min(d,length(q-vec2(28.93,-8.85)-drift[6])*0.96);
 d=min(d,length(q-vec2(34.08,1.61)-drift[7])*1.02);
 d=min(d,length(q-vec2(40.53,10.69)-drift[8])*1.04);
 d=min(d,length(q-vec2(5.38,20.83)-drift[9])*0.98);
 d=min(d,length(q-vec2(21.38,23.03)-drift[10])*0.98);
 d=min(d,length(q-vec2(31.53,24.49)-drift[11])*1.04);
 d=min(d,length(q-vec2(-10.64,18.20)-drift[12])*1.61);
 d=min(d,length(q-vec2(-17.86,15.98)-drift[13])*1.25);
 d=min(d,length(q-vec2(23.01,17.15)-drift[14])*1.61);
 d=min(d,length(q-vec2(41.24,27.66)-drift[15])*1.09);
 d=min(d,length(q-vec2(25.65,-14.71)-drift[16])*1.47);
 d=min(d,length(q-vec2(-8.15,26.89)-drift[17])*1.47);
 d=min(d,length(q-vec2(-15.61,-10.88)-drift[18])*6.25);
 d=min(d,length(q-vec2(14.71,-6.04)-drift[19])*6.67);
 d=min(d,length(q-vec2(2.39,15.72)-drift[20])*6.25);
 d=min(d,length(q-vec2(20.91,5.36)-drift[21])*6.67);
 d=min(d,length(q-vec2(-25.72,-15.14)-drift[22])*0.94);
 d=min(d,length(q-vec2(2.82,-34.82)-drift[23])*0.93);
 d=min(d,length(q-vec2(39.00,-18.69)-drift[24])*0.95);
 d=min(d,length(q-vec2(-22.07,8.15)-drift[25])*0.96);
 if(q.x>27.){
  d=min(d,length(q-vec2(39.83,16.03)-drift[26])*1.887);
  d=min(d,length(q-vec2(45.61,14.70)-drift[27])*1.299);
  d=min(d,length(q-vec2(42.78,27.62)-drift[28])*1.961);
  d=min(d,length(q-vec2(45.99,18.06)-drift[29])*2.326);
  d=min(d,length(q-vec2(51.85,22.61)-drift[30])*1.613);
  d=min(d,length(q-vec2(46.62,31.35)-drift[31])*1.449);
  d=min(d,length(q-vec2(49.99,34.73)-drift[32])*1.351);
  d=min(d,length(q-vec2(55.08,37.92)-drift[33])*1.163);
  d=min(d,length(q-vec2(62.22,38.48)-drift[34])*1.370);
  d=min(d,length(q-vec2(68.60,31.89)-drift[35])*1.124);
  d=min(d,length(q-vec2(67.27,23.79)-drift[36])*1.333);
  d=min(d,length(q-vec2(61.66,18.02)-drift[37])*1.266);
  d=min(d,length(q-vec2(54.73,20.33)-drift[38])*1.887);
  d=min(d,length(q-vec2(38.99,26.92)-drift[39])*6.250);
  d=min(d,length(q-vec2(44.39,32.72)-drift[40])*6.250);
  d=min(d,length(q-vec2(50.34,23.04)-drift[41])*6.250);
  d=min(d,length(q-vec2(61.29,37.32)-drift[42])*6.250);
  d=min(d,length(q-vec2(67.30,40.52)-drift[43])*1.724);
  d=min(d,length(q-vec2(72.17,35.30)-drift[44])*1.587);
  d=min(d,length(q-vec2(70.06,29.15)-drift[45])*2.083);
  d=min(d,length(q-vec2(68.23,18.86)-drift[46])*1.754);
  d=min(d,length(q-vec2(61.26,22.27)-drift[47])*5.882);
  d=min(d,length(q-vec2(66.06,34.07)-drift[48])*5.882);
  d=min(d,length(q-vec2(61.39,39.32)-drift[49])*6.250);
  d=min(d,length(q-vec2(55.19,43.32)-drift[50])*6.250);
  d=min(d,length(q-vec2(49.43,13.23)-drift[51])*1.887);
  d=min(d,length(q-vec2(55.34,9.62)-drift[52])*1.389);
  d=min(d,length(q-vec2(60.47,9.10)-drift[53])*1.587);
  d=min(d,length(q-vec2(68.11,8.00)-drift[54])*1.299);
  d=min(d,length(q-vec2(71.96,6.70)-drift[55])*1.786);
  d=min(d,length(q-vec2(76.39,15.06)-drift[56])*1.282);
  d=min(d,length(q-vec2(59.26,19.37)-drift[57])*5.882);
  d=min(d,length(q-vec2(49.11,14.86)-drift[58])*6.667);
  d=min(d,length(q-vec2(66.11,12.46)-drift[59])*6.667);
 }
 return 1.-smoothstep(3.3,10.2,d);
}
float sunPatch(vec2 q,float crown){
 vec2 u=q+vec2(.081*sin(clock*.82+q.y),.066*cos(.68*clock+q.x*.62));
 float stipple=noiseAt(u*1.32)*.49+noiseAt(u*3.54+vec2(.065*clock,-.041*clock))*.33+noiseAt(u*8.74)*.18;
 return 1.-smoothstep(.61,.766,.654*crown+.84*(stipple-.31));
}
float boxOcclusion(vec2 p,vec2 origin,vec2 radius,float height){
 vec2 u=(p-origin-radius)/slant,v=(p-origin+radius)/slant;
 vec2 lo=min(u,v),hi=max(u,v);
 return smoothstep(-.14,.09,min(min(hi.x,hi.y),height)-max(max(lo.x,lo.y),-.06));
}
float beam(vec2 q,vec2 path,vec2 origin,float width,float len){
 vec2 a=q-origin;
 float t=clamp(-dot(a,path)/max(dot(path,path),.0001),.0,1.);
 vec2 delta=a+path*t;
 float f=dot(delta,delta)/(width*width);
 return max(0.,1.-f)*smoothstep(.0,.18,t)*smoothstep(.0,.13,1.-t)*min(1.,len*.092);
}
float poolRadius(vec2 p){
 vec2 q=(p-vec2(-4.6,11.4))/vec2(4.45,3.30);
 float a=atan(q.y,q.x+.00001);
 return length(q)/(1.+.074*sin(3.*a+.6)+.048*cos(5.*a-.5)+.022*sin(8.*a));
}
float footShade(vec3 delta){
 return (1.-smoothstep(.042,.224,length(delta.xz)))*(1.-smoothstep(.025,.34,abs(delta.y)));
}

float canopyDirect(vec2 p, float height, out vec2 lightUV){
 lightUV = p - slant * height;
 float crown = grove(lightUV);
 float sun = sunPatch(lightUV, crown);
 float skyLight = smoothstep(6., 19., height);
 float direct = mix(sun, 1., skyLight * .92);
 if(height<4.){
  float cover=999.;
  {vec2 v=p-vec2(-24.20,-4.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-22.20,-15.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-21.80,7.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-11.40,-18.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(2.00,-20.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(14.80,-16.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(21.20,-4.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(26.80,5.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(33.40,14.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-2.20,25.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(13.80,27.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(24.40,28.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-14.80,20.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-23.80,19.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(18.40,19.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(34.40,31.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(20.60,-11.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-13.20,29.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-33.60,-10.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-5.20,-30.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(31.20,-14.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-29.80,12.60);cover=min(cover,dot(v,v));}
  direct*=mix(.31,1.,smoothstep(7.,42.,cover));
 }
 return direct;
}

vec3 applyAtmosphere(vec3 col, vec3 worldPos, vec2 lightUV, float d){
 float height = worldPos.y;
 vec3 ray = normalize(worldPos - eye);
 float mist = smoothstep(8., 76., d) * (.94 - .28 * smoothstep(3., 19., height));
 col = mix(col, mix(vec3(.492, .749, .714), horizonTint, smoothstep(28., 74., d)), mist);
 vec2 source = eye.xz - slant * eye.y, travel = lightUV - source;
 float shafts = beam(source, travel, vec2(-3.2, 2.6), 1.05, d) + beam(source, travel, vec2(1.8, 3.6), .54, d)
  + beam(source, travel, vec2(-4.4, 10.8), 1.25, d) + beam(source, travel, vec2(-1.4, 12.8), .48, d)
  + beam(source, travel, vec2(5.4, -4.8), 1.10, d) + beam(source, travel, vec2(13.2, 7.2), 1.15, d)
  + beam(source, travel, vec2(19.4, 12.4), 1.25, d) + beam(source, travel, vec2(25.6, 18.2), 1.05, d)
  + beam(source, travel, vec2(-12.4, 1.4), .78, d) + beam(source, travel, vec2(8.0, 14.2), .74, d);
 vec3 stoveE = vec3(-8.2, .81, -7.17) - eye, campE = vec3(-13.2, .54, 1.6) - eye;
 vec3 ember = dot(stoveE, stoveE) < dot(campE, campE) ? stoveE : campE;
 float alongFire = dot(ember, ray);
 if(alongFire > 0. && alongFire < d + .3){
  vec3 offset = ember - ray * alongFire; offset.y *= .74;
  float falloff = max(0., 1. - dot(offset, offset) * 1.74);
  col += vec3(1., .366, .048) * falloff * falloff * (.32 + .04 * sin(clock * 7.) + .035 * sin(clock * 12.4));
 }
 float glow = pow(max(0., dot(ray, normalize(vec3(-.59, 1., .34)))), 5.);
 col += vec3(1., .901, .566) * (.139 + .26 * glow) * shafts * (.85 + .14 * sin(clock * .74));
 col += vec3(.131, .107, .062) * glow * smoothstep(2., 21., d);
 return mix(col, horizonTint, smoothstep(54., 108., d));
}

vec3 applyFireAndInterior(vec3 col, vec3 worldPos, bool isTerrain, bool isCottageFloor){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 vec2 localHouse = p - vec2(-8.2, -4.8);
 vec3 stoveF = worldPos - vec3(-8.2, .76, -7.17), campF = worldPos - vec3(-13.2, .30, 1.6);
 vec3 fromFire = dot(stoveF, stoveF) < dot(campF, campF) ? stoveF : campF;
 if(max(abs(localHouse.x) - 3.43, abs(localHouse.y) - 3.) < 0. && height < 3.1){
  col *= vec3(.97, .87, .837);
  float glow = max(0., 1. - length(vec3(abs(localHouse.x) - 2.15, height - 1.74, abs(localHouse.y) - 3.04)) * .636);
  col += vec3(.47, .243, .052) * glow * glow;
  if(isCottageFloor && height < .21){
   vec2 q = vec2(abs(localHouse.x) - 2.12, localHouse.y + 1.38);
   float pane = 1. - smoothstep(.63, .92, length(q * vec2(1., .59)));
   col += vec3(.23, .14, .047) * pane * smoothstep(.024, .105, min(abs(q.x), abs(q.y)));
  }
  col += vec3(.61, .286, .067) * max(0., 1. - length(fromFire) * .218) * (.89 + .084 * sin(6. * clock) + .05 * cos(10.5 * clock));
 }
 if(dot(fromFire, fromFire) < 4.){
  float burn = .94 + .09 * sin(7. * clock) + .066 * cos(11.8 * clock);
  float fireDist = length(fromFire);
  if(isTerrain){
   float dirt = length(fromFire.xz) + .14 * (noiseAt(p * 8.) - .5);
   col = mix(vec3(.18, .105, .078), col, smoothstep(.55, .91, dirt));
  }
  col += vec3(1., .39, .074) * burn * pow(max(0., 1. - fireDist * .52), 3.) * .61;
 }
 return col;
}

in highp vec3 worldPos;
in mediump vec3 color;
in highp float localY;
in mediump float vOpacity;
in vec4 vPlace;
out vec4 fragColor;
uniform vec3 leftPrint, rightPrint;
void main(){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 float d = length(eye - worldPos);
 if(vPlace.x == -14.8 && color.g > color.r &&
    abs(player.x + 8.2) < 3.56 && abs(player.z + 4.8) < 3.11 && dot(p - player.xz, eye.xz - player.xz) > 0.) discard;
 if(vPlace.x == -14.8 && color.g > color.r && player.x < -6.0 && player.z > 10.0){
  vec3 sight = player + vec3(0., 1., 0.) - eye;
  float k = dot(worldPos - eye, sight) / dot(sight, sight);
  if(k < 1. && length(worldPos - eye - k * sight) < 1.32) discard;
 }
 if(vPlace.x == -14.8 && color.g > color.r && d < 4.3 && fract(dot(floor(gl_FragCoord.xy), vec2(.7141, .3917))) > smoothstep(2.94, 4.3, d)) discard;
 if(vOpacity < .999 && fract(dot(floor(gl_FragCoord.xy), vec2(.75488, .56984))) > vOpacity) discard;
 vec3 col = color;
 if(height < 2.) col *= 1. - .48 * max(footShade(worldPos - leftPrint), footShade(worldPos - rightPrint));
 vec3 ray = normalize(worldPos - eye);
 vec2 lightUV;
 float direct = canopyDirect(p, height, lightUV);
 float skyLight = smoothstep(6., 19., height);
 if(col.r > col.g * 1.09 && localY < 9.){
  vec2 trunk = p - vPlace.xy;
  float litSide = smoothstep(-.47, .74, dot(normalize(trunk + .001), normalize(-slant)));
  direct *= .31 + .69 * litSide;
  col *= vec3(.79, .87, .91) + .12 * litSide;
  float mossH = max(0., localY);
  float moss = smoothstep(.53, .66, paintNoise(p * 2.24 + mossH * .94) + .30 - .112 * mossH);
  col = mix(col * vec3(.81, .85, .89), vec3(.38, .569, .189) * (.53 + col.r), moss);
 }
 vec3 n = cross(dFdx(worldPos), dFdy(worldPos));
 n *= inversesqrt(max(1.e-18, dot(n, n)));
 float ndl = dot(n, normalize(vec3(-.59, 1., .34)));
 float band = smoothstep(-.145, .14, ndl);
 float facing = mix(.68 + .22 * band + .1 * max(0., ndl), 1., .49);
 float rim = smoothstep(.52, .98, 1. - abs(dot(n, ray))) * smoothstep(-.3, .55, ndl) * .21;
 if(col.g > col.r * 1.03){
  float tone = smoothstep(.25, .83, col.g);
  col = mix(vec3(.064, .305, .244), vec3(.683, .854, .295), tone) * (.83 + .21 * skyLight);
 }
 vec3 shadeColor = col * vec3(.395, .637, .762) + vec3(.017, .057, .092);
 vec3 sunlight = col * vec3(1.052, 1.014, .926) + vec3(.024, .012, .008);
 col = mix(shadeColor, sunlight, direct) * facing + rim * (.34 + .66 * direct) * vec3(.236, .206, .132);
 col = applyFireAndInterior(col, worldPos, false, false);
 fragColor = vec4(applyAtmosphere(col, worldPos, lightUV, d), 1.);
}`;
const VS_WATER = `precision highp float;
in vec3 position;
uniform mat4 projectionMatrix, modelViewMatrix;
uniform float clock;
out highp vec3 worldPos;
void main(){
 worldPos = position;
 worldPos.y += .008 * sin(2.4 * position.x + 1.7 * position.z + clock * 1.21) + .005 * sin(4.2 * position.z - 1.1 * position.x - clock * .86);
 gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.);
}`;
const FS_WATER = `precision highp float;
uniform sampler2D grain;
uniform vec3 eye, player;
uniform vec2 drift[60];
uniform float clock;
const vec2 slant = vec2(.59, -.34);
const vec3 horizonTint = vec3(.61, .761, .605);
float noiseAt(vec2 v){ return texture(grain, v/256.).r; }
float paintNoise(vec2 p){
 return .52*noiseAt(p)+.275*noiseAt(p*2.37+31.)+.14*noiseAt(p*5.27-17.)+.065*noiseAt(p*12.6);
}
float grove(vec2 q){
 float d=99.;
 d=min(d,length(q-vec2(-16.47,-9.05)-drift[0])*0.96);
 d=min(d,length(q-vec2(-14.77,-20.08)-drift[1])*1.00);
 d=min(d,length(q-vec2(-14.52,3.21)-drift[2])*1.02);
 d=min(d,length(q-vec2(-3.60,-23.29)-drift[3])*0.95);
 d=min(d,length(q-vec2(9.58,-24.57)-drift[4])*0.98);
 d=min(d,length(q-vec2(22.23,-21.08)-drift[5])*1.00);
 d=min(d,length(q-vec2(28.93,-8.85)-drift[6])*0.96);
 d=min(d,length(q-vec2(34.08,1.61)-drift[7])*1.02);
 d=min(d,length(q-vec2(40.53,10.69)-drift[8])*1.04);
 d=min(d,length(q-vec2(5.38,20.83)-drift[9])*0.98);
 d=min(d,length(q-vec2(21.38,23.03)-drift[10])*0.98);
 d=min(d,length(q-vec2(31.53,24.49)-drift[11])*1.04);
 d=min(d,length(q-vec2(-10.64,18.20)-drift[12])*1.61);
 d=min(d,length(q-vec2(-17.86,15.98)-drift[13])*1.25);
 d=min(d,length(q-vec2(23.01,17.15)-drift[14])*1.61);
 d=min(d,length(q-vec2(41.24,27.66)-drift[15])*1.09);
 d=min(d,length(q-vec2(25.65,-14.71)-drift[16])*1.47);
 d=min(d,length(q-vec2(-8.15,26.89)-drift[17])*1.47);
 d=min(d,length(q-vec2(-15.61,-10.88)-drift[18])*6.25);
 d=min(d,length(q-vec2(14.71,-6.04)-drift[19])*6.67);
 d=min(d,length(q-vec2(2.39,15.72)-drift[20])*6.25);
 d=min(d,length(q-vec2(20.91,5.36)-drift[21])*6.67);
 d=min(d,length(q-vec2(-25.72,-15.14)-drift[22])*0.94);
 d=min(d,length(q-vec2(2.82,-34.82)-drift[23])*0.93);
 d=min(d,length(q-vec2(39.00,-18.69)-drift[24])*0.95);
 d=min(d,length(q-vec2(-22.07,8.15)-drift[25])*0.96);
 if(q.x>27.){
  d=min(d,length(q-vec2(39.83,16.03)-drift[26])*1.887);
  d=min(d,length(q-vec2(45.61,14.70)-drift[27])*1.299);
  d=min(d,length(q-vec2(42.78,27.62)-drift[28])*1.961);
  d=min(d,length(q-vec2(45.99,18.06)-drift[29])*2.326);
  d=min(d,length(q-vec2(51.85,22.61)-drift[30])*1.613);
  d=min(d,length(q-vec2(46.62,31.35)-drift[31])*1.449);
  d=min(d,length(q-vec2(49.99,34.73)-drift[32])*1.351);
  d=min(d,length(q-vec2(55.08,37.92)-drift[33])*1.163);
  d=min(d,length(q-vec2(62.22,38.48)-drift[34])*1.370);
  d=min(d,length(q-vec2(68.60,31.89)-drift[35])*1.124);
  d=min(d,length(q-vec2(67.27,23.79)-drift[36])*1.333);
  d=min(d,length(q-vec2(61.66,18.02)-drift[37])*1.266);
  d=min(d,length(q-vec2(54.73,20.33)-drift[38])*1.887);
  d=min(d,length(q-vec2(38.99,26.92)-drift[39])*6.250);
  d=min(d,length(q-vec2(44.39,32.72)-drift[40])*6.250);
  d=min(d,length(q-vec2(50.34,23.04)-drift[41])*6.250);
  d=min(d,length(q-vec2(61.29,37.32)-drift[42])*6.250);
  d=min(d,length(q-vec2(67.30,40.52)-drift[43])*1.724);
  d=min(d,length(q-vec2(72.17,35.30)-drift[44])*1.587);
  d=min(d,length(q-vec2(70.06,29.15)-drift[45])*2.083);
  d=min(d,length(q-vec2(68.23,18.86)-drift[46])*1.754);
  d=min(d,length(q-vec2(61.26,22.27)-drift[47])*5.882);
  d=min(d,length(q-vec2(66.06,34.07)-drift[48])*5.882);
  d=min(d,length(q-vec2(61.39,39.32)-drift[49])*6.250);
  d=min(d,length(q-vec2(55.19,43.32)-drift[50])*6.250);
  d=min(d,length(q-vec2(49.43,13.23)-drift[51])*1.887);
  d=min(d,length(q-vec2(55.34,9.62)-drift[52])*1.389);
  d=min(d,length(q-vec2(60.47,9.10)-drift[53])*1.587);
  d=min(d,length(q-vec2(68.11,8.00)-drift[54])*1.299);
  d=min(d,length(q-vec2(71.96,6.70)-drift[55])*1.786);
  d=min(d,length(q-vec2(76.39,15.06)-drift[56])*1.282);
  d=min(d,length(q-vec2(59.26,19.37)-drift[57])*5.882);
  d=min(d,length(q-vec2(49.11,14.86)-drift[58])*6.667);
  d=min(d,length(q-vec2(66.11,12.46)-drift[59])*6.667);
 }
 return 1.-smoothstep(3.3,10.2,d);
}
float sunPatch(vec2 q,float crown){
 vec2 u=q+vec2(.081*sin(clock*.82+q.y),.066*cos(.68*clock+q.x*.62));
 float stipple=noiseAt(u*1.32)*.49+noiseAt(u*3.54+vec2(.065*clock,-.041*clock))*.33+noiseAt(u*8.74)*.18;
 return 1.-smoothstep(.61,.766,.654*crown+.84*(stipple-.31));
}
float boxOcclusion(vec2 p,vec2 origin,vec2 radius,float height){
 vec2 u=(p-origin-radius)/slant,v=(p-origin+radius)/slant;
 vec2 lo=min(u,v),hi=max(u,v);
 return smoothstep(-.14,.09,min(min(hi.x,hi.y),height)-max(max(lo.x,lo.y),-.06));
}
float beam(vec2 q,vec2 path,vec2 origin,float width,float len){
 vec2 a=q-origin;
 float t=clamp(-dot(a,path)/max(dot(path,path),.0001),.0,1.);
 vec2 delta=a+path*t;
 float f=dot(delta,delta)/(width*width);
 return max(0.,1.-f)*smoothstep(.0,.18,t)*smoothstep(.0,.13,1.-t)*min(1.,len*.092);
}
float poolRadius(vec2 p){
 vec2 q=(p-vec2(-4.6,11.4))/vec2(4.45,3.30);
 float a=atan(q.y,q.x+.00001);
 return length(q)/(1.+.074*sin(3.*a+.6)+.048*cos(5.*a-.5)+.022*sin(8.*a));
}
float footShade(vec3 delta){
 return (1.-smoothstep(.042,.224,length(delta.xz)))*(1.-smoothstep(.025,.34,abs(delta.y)));
}

float canopyDirect(vec2 p, float height, out vec2 lightUV){
 lightUV = p - slant * height;
 float crown = grove(lightUV);
 float sun = sunPatch(lightUV, crown);
 float skyLight = smoothstep(6., 19., height);
 float direct = mix(sun, 1., skyLight * .92);
 if(height<4.){
  float cover=999.;
  {vec2 v=p-vec2(-24.20,-4.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-22.20,-15.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-21.80,7.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-11.40,-18.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(2.00,-20.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(14.80,-16.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(21.20,-4.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(26.80,5.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(33.40,14.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-2.20,25.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(13.80,27.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(24.40,28.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-14.80,20.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-23.80,19.40);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(18.40,19.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(34.40,31.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(20.60,-11.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-13.20,29.80);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-33.60,-10.60);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-5.20,-30.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(31.20,-14.20);cover=min(cover,dot(v,v));}
  {vec2 v=p-vec2(-29.80,12.60);cover=min(cover,dot(v,v));}
  direct*=mix(.31,1.,smoothstep(7.,42.,cover));
 }
 return direct;
}

vec3 applyAtmosphere(vec3 col, vec3 worldPos, vec2 lightUV, float d){
 float height = worldPos.y;
 vec3 ray = normalize(worldPos - eye);
 float mist = smoothstep(8., 76., d) * (.94 - .28 * smoothstep(3., 19., height));
 col = mix(col, mix(vec3(.492, .749, .714), horizonTint, smoothstep(28., 74., d)), mist);
 vec2 source = eye.xz - slant * eye.y, travel = lightUV - source;
 float shafts = beam(source, travel, vec2(-3.2, 2.6), 1.05, d) + beam(source, travel, vec2(1.8, 3.6), .54, d)
  + beam(source, travel, vec2(-4.4, 10.8), 1.25, d) + beam(source, travel, vec2(-1.4, 12.8), .48, d)
  + beam(source, travel, vec2(5.4, -4.8), 1.10, d) + beam(source, travel, vec2(13.2, 7.2), 1.15, d)
  + beam(source, travel, vec2(19.4, 12.4), 1.25, d) + beam(source, travel, vec2(25.6, 18.2), 1.05, d)
  + beam(source, travel, vec2(-12.4, 1.4), .78, d) + beam(source, travel, vec2(8.0, 14.2), .74, d);
 vec3 stoveE = vec3(-8.2, .81, -7.17) - eye, campE = vec3(-13.2, .54, 1.6) - eye;
 vec3 ember = dot(stoveE, stoveE) < dot(campE, campE) ? stoveE : campE;
 float alongFire = dot(ember, ray);
 if(alongFire > 0. && alongFire < d + .3){
  vec3 offset = ember - ray * alongFire; offset.y *= .74;
  float falloff = max(0., 1. - dot(offset, offset) * 1.74);
  col += vec3(1., .366, .048) * falloff * falloff * (.32 + .04 * sin(clock * 7.) + .035 * sin(clock * 12.4));
 }
 float glow = pow(max(0., dot(ray, normalize(vec3(-.59, 1., .34)))), 5.);
 col += vec3(1., .901, .566) * (.139 + .26 * glow) * shafts * (.85 + .14 * sin(clock * .74));
 col += vec3(.131, .107, .062) * glow * smoothstep(2., 21., d);
 return mix(col, horizonTint, smoothstep(54., 108., d));
}

vec3 applyFireAndInterior(vec3 col, vec3 worldPos, bool isTerrain, bool isCottageFloor){
 vec2 p = worldPos.xz;
 float height = worldPos.y;
 vec2 localHouse = p - vec2(-8.2, -4.8);
 vec3 stoveF = worldPos - vec3(-8.2, .76, -7.17), campF = worldPos - vec3(-13.2, .30, 1.6);
 vec3 fromFire = dot(stoveF, stoveF) < dot(campF, campF) ? stoveF : campF;
 if(max(abs(localHouse.x) - 3.43, abs(localHouse.y) - 3.) < 0. && height < 3.1){
  col *= vec3(.97, .87, .837);
  float glow = max(0., 1. - length(vec3(abs(localHouse.x) - 2.15, height - 1.74, abs(localHouse.y) - 3.04)) * .636);
  col += vec3(.47, .243, .052) * glow * glow;
  if(isCottageFloor && height < .21){
   vec2 q = vec2(abs(localHouse.x) - 2.12, localHouse.y + 1.38);
   float pane = 1. - smoothstep(.63, .92, length(q * vec2(1., .59)));
   col += vec3(.23, .14, .047) * pane * smoothstep(.024, .105, min(abs(q.x), abs(q.y)));
  }
  col += vec3(.61, .286, .067) * max(0., 1. - length(fromFire) * .218) * (.89 + .084 * sin(6. * clock) + .05 * cos(10.5 * clock));
 }
 if(dot(fromFire, fromFire) < 4.){
  float burn = .94 + .09 * sin(7. * clock) + .066 * cos(11.8 * clock);
  float fireDist = length(fromFire);
  if(isTerrain){
   float dirt = length(fromFire.xz) + .14 * (noiseAt(p * 8.) - .5);
   col = mix(vec3(.18, .105, .078), col, smoothstep(.55, .91, dirt));
  }
  col += vec3(1., .39, .074) * burn * pow(max(0., 1. - fireDist * .52), 3.) * .61;
 }
 return col;
}

in highp vec3 worldPos;
out vec4 fragColor;
void main(){
 vec2 p = worldPos.xz;
 float r = poolRadius(p);
 if(r > .96) discard;
 vec2 w = p * vec2(1.5, 3.8);
 float roll = noiseAt(w + vec2(clock * .155, .09 * clock));
 float fine = noiseAt(w * 2.6 - vec2(clock * .27, clock * .13));
 float crest = .7 * roll + .3 * fine;
 vec3 ray = normalize(worldPos - eye);
 float fresnel = pow(1. - abs(ray.y), 3.);
 vec2 n = vec2(roll - .5, fine - .5);
 vec2 mirror = p + (ray.xz + .19 * n) * min(17., 5. / max(.26, abs(ray.y)));
 float trees = grove(mirror + n * 1.2);
 vec3 reflected = mix(vec3(.59, .877, .955), vec3(.042, .32, .287), trees);
 vec3 tint = mix(vec3(.018, .478, .485), vec3(.15, .731, .63), crest);
 float shine = smoothstep(.73, .799, crest) * smoothstep(.54, .83, fine);
 float edge = 1. - smoothstep(.001, .011, abs(r - .874 - .015 * (fine - .5)));
 float poolLight = sunPatch(p, grove(p));
 float halo = 0.;
 if(player.y < .08){
  float dP = length(p - player.xz);
  halo = (1. - smoothstep(.0, .021, abs(fract(dP * .96 - clock * .43) - .5))) * smoothstep(.18, .34, dP) * (1. - smoothstep(.38, 1.28, dP));
 }
 vec3 water = mix(tint, reflected, .22 + .52 * fresnel + .14 * roll);
 water *= .75 + .25 * poolLight;
 float streak = smoothstep(.76, .84, noiseAt(p * vec2(3., 17.) + vec2(clock * .29, clock * .18))) * smoothstep(.47, .69, roll);
 float glint = min(1., shine + .6 * edge + .67 * halo + .62 * streak);
 fragColor = vec4(mix(water, vec3(.94, 1., .894), glint), min(.94, .55 + .30 * fresnel - .12 * smoothstep(.54, .9, r) + .51 * glint));
}`;
const VS_SKY = `precision highp float;
in vec3 position;
uniform vec3 eye;
uniform vec2 axes, scale, tilt;
uniform float horizon;
out highp vec3 worldPos;
void main(){
 vec2 ndc = sign(position.xz - eye.xz);
 vec2 uv = (ndc - vec2(0., horizon)) / scale;
 float forward = tilt.x + uv.y * tilt.y;
 worldPos = vec3(axes.y * uv.x + axes.x * forward, uv.y * tilt.x - tilt.y, -axes.x * uv.x + axes.y * forward);
 gl_Position = vec4(ndc, .9998, 1.);
}`;
const FS_SKY = `precision highp float;
in highp vec3 worldPos;
out vec4 fragColor;
uniform sampler2D grain;
uniform float clock;
const vec3 horizonTint = vec3(.61, .761, .605);
float noiseAt(vec2 v){ return texture(grain, v/256.).r; }
float paintNoise(vec2 p){
 return .52*noiseAt(p)+.275*noiseAt(p*2.37+31.)+.14*noiseAt(p*5.27-17.)+.065*noiseAt(p*12.6);
}
vec3 skyline(vec3 ray){
 float h=ray.y;
 vec2 bearing=normalize(ray.xz+vec2(.00001));
 vec3 sky=mix(vec3(.99,.955,.758),vec3(.245,.612,.895),smoothstep(-.06,.34,h));
 sky=mix(sky,vec3(.096,.295,.63),smoothstep(.22,.9,h));
 // Warp the sampling grid for a broken, brushed edge along the clouds.
 vec2 p=ray.xz/max(.099,h+.115)*1.52+vec2(.012*clock,0.);
 p+=.32*vec2(noiseAt(p*2.34),noiseAt(p*2.34+23.));
 float cloud=paintNoise(p)+.068*(noiseAt(p*18.)-.5);
 float edge=smoothstep(.534,.567,cloud)*smoothstep(.075,.20,h);
 float under=paintNoise(p+bearing*.165);
 float gleam=smoothstep(.47,.604,cloud-.73*(under-.51));
 vec3 cumulus=mix(vec3(.589,.735,.873),vec3(.984,.996,1.),gleam);
 cumulus+=vec3(.06,.037,.01)*smoothstep(.61,.74,cloud);
 sky=mix(sky,cumulus,edge);
 float glow=max(dot(ray,normalize(vec3(-.59,.76,.34))),0.);
 sky+=vec3(1.,.73,.31)*(.4*pow(glow,16.)+.84*pow(glow,160.));
 if(h<.31){
  vec2 v=bearing*5.;
  float r=.055+.166*paintNoise(v*1.33)+.011*noiseAt(v*22.);
  sky=mix(sky,vec3(.361,.61,.708)+.142*paintNoise(v*5.+vec2(h*14.,h*8.)),1.-smoothstep(r,r+.003,h));
  float ridge=.026+.142*paintNoise(v+19.)+.009*noiseAt(v*14.);
  float bank=paintNoise(v*3.3+vec2(h*9.,h*17.));
  vec3 hill=mix(vec3(.19,.462,.455),vec3(.59,.749,.359),smoothstep(.32,.72,bank+.11*smoothstep(ridge-.05,ridge,h)));
  vec2 foothills=v*24.+vec2(h*101.,h*47.);
  hill+=.109*(paintNoise(foothills)-.46)+.049*(noiseAt(foothills*9.)-.5);
  hill+=vec3(.09,.081,.046)*smoothstep(.68,.737,noiseAt(foothills*.31)+.16*bank)*smoothstep(ridge-.038,ridge,h);
  sky=mix(sky,hill,1.-smoothstep(ridge,ridge+.002,h));
  float line=.008+.065*paintNoise(v*2.5)+.013*noiseAt(v*45.)+.008*noiseAt(v*96.);
  sky=mix(sky,mix(vec3(.12,.392,.36),vec3(.36,.607,.413),noiseAt(v*18.+vec2(h*60.))),1.-smoothstep(line,line+.003,h));
  sky=mix(horizonTint,sky,smoothstep(-.013,.049,h));
 }
 return sky;
}
void main(){
 fragColor = vec4(skyline(normalize(worldPos)), 1.);
}`;
const VS_SMOKE = `precision highp float;
in vec3 position, rgb;
uniform mat4 projectionMatrix, modelViewMatrix;
uniform vec4 breeze;
uniform vec2 axes, tilt;
uniform float clock;
out mediump vec3 color;
out mediump float ageOut;
void main(){
 float age = fract(position.z + clock * .216);
 float rad = .22 + .65 * age;
 vec2 curl = vec2(sin(clock * 1.57 - age * 6.), cos(clock * 1.32 - age * 7.));
 vec3 worldPos = vec3(-8.2, 7.235 + age * 3.98, -7.37);
 worldPos.xz += age * (curl * .33 + age * breeze.xy * (1.16 + .54 * breeze.w));
 worldPos.xz += rad * (position.x * vec2(axes.y, -axes.x) + position.y * axes * tilt.y);
 worldPos.y += rad * position.y * tilt.x;
 color = rgb;
 ageOut = age;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.);
}`;
const FS_SMOKE = `precision highp float;
in mediump vec3 color;
in mediump float ageOut;
out vec4 fragColor;
void main(){
 float a = (1. - smoothstep(.13, 1., length(color.xy))) * smoothstep(0., .092, ageOut) * (1. - smoothstep(.14, 1., ageOut));
 fragColor = vec4(mix(vec3(.825, .815, .799), vec3(1., .964, .885), ageOut), .322 * a);
}`;
const VS_SLASH = `precision highp float;
in vec3 position, rgb;
uniform mat4 projectionMatrix, modelViewMatrix;
out mediump vec3 color;
void main(){
 color = rgb;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
const VS_PARTICLES = `precision highp float;
in vec3 position;
in vec4 aColor;
in float aSize;
uniform mat4 projectionMatrix, modelViewMatrix;
out vec4 vColor;
void main(){
 vColor = aColor;
 vec4 mv = modelViewMatrix * vec4(position, 1.);
 gl_Position = projectionMatrix * mv;
 gl_PointSize = clamp(aSize / max(0.25, -mv.z), 1.5, 64.0);
}`;
const FS_PARTICLES = `precision highp float;
in vec4 vColor;
out vec4 fragColor;
void main(){
 vec2 uv = gl_PointCoord * 2.0 - 1.0;
 float r2 = dot(uv, uv);
 if(r2 > 1.0) discard;
 float soft = exp(-r2 * 2.8) * (1.0 - r2);
 fragColor = vec4(vColor.rgb, vColor.a * soft);
}`;
const FS_SLASH = `precision highp float;
in mediump vec3 color;
out vec4 fragColor;
void main(){
 float u = color.g;
 vec3 hue = mix(vec3(.23, .78, 1.), vec3(1., .56, .12), color.b);
 float core = smoothstep(.44, .87, u);
 float light = u < .12 ? .7 : u > 1. ? .78 : .2 + .8 * smoothstep(.16, .67, u);
 fragColor = vec4(mix(hue, vec3(1., 1., .985), u > 1. ? .63 : core), color.r * light);
}`;

const _gltfLoader = new GLTFLoader();
const _gltfCache = new Map();

// Load an optional Blender .glb asset from assets/ with caching and safe no-op fallback.
export function loadPropGLB(url, onLoaded) {
 if (!url) return Promise.resolve(null);
 if (_gltfCache.has(url)) {
  const cached = _gltfCache.get(url);
  if (onLoaded && cached) onLoaded(cached.clone(true));
  return Promise.resolve(cached ? cached.clone(true) : null);
 }
 return new Promise(resolve => {
  _gltfLoader.load(
   url,
   gltf => {
    const root = gltf.scene || gltf.scenes?.[0] || null;
    if (root) {
     root.traverse(obj => {
      if (obj.isMesh) {
       obj.castShadow = true;
       obj.receiveShadow = true;
      }
     });
     _gltfCache.set(url, root);
     if (onLoaded) onLoaded(root.clone(true));
    }
    resolve(root ? root.clone(true) : null);
   },
   undefined,
   () => {
    _gltfCache.set(url, null);
    resolve(null);
   }
  );
 });
}

// Toggle modular equipment slots (e.g. 'blueLinen', 'leatherIron', 'starterSword', 'woodsStaff') on the character rig.
export function setEquipmentSlot(slotName, visible) {
 const slots = threeCtx?.rigs?.armourSlots;
 if (!slots || !slots[slotName]) return;
 slots[slotName].visible = Boolean(visible);
}

export function setBloomStrength(strength = 0.22) {
 if (!threeCtx?.post) return;
 threeCtx.post.bloomStrength = max(0, strength);
 if (threeCtx.post.bloomPass) {
  threeCtx.post.bloomPass.strength = threeCtx.post.bloomStrength;
 }
}

let threeCtx = null;
const _projVec = new THREE.Vector3();
const _viewVec = new THREE.Vector3();

export function getThreeContext() {
 return threeCtx;
}

// Native Three.js camera projection (matches original [screenX, screenY, scale, depth] return shape).
export function P(x, y, z) {
 if (threeCtx) {
  const cam = threeCtx.camera;
  _viewVec.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
  const d = -_viewVec.z;
  const k = st.F / max(0.05, d);
  _projVec.set(x, y, z).project(cam);
  return [(0.5 * _projVec.x + 0.5) * st.W, (0.5 - 0.5 * _projVec.y) * st.H, k, d];
 }
 const a = x - st.cx, b = z - st.cz, v = st.D + a * st.S + b * st.C, d = v * st.cp + (st.cam - y) * st.sp, k = st.F / max(0.05, d);
 return [st.W / 2 + (a * st.C - b * st.S) * k, st.H * 0.54 + ((st.cam - y) * st.cp - v * st.sp) * k, k, d];
}

export function path(ps) { st.c.beginPath(); for (const p of ps) st.c.lineTo(p[0], p[1]); }
export function poly(ps, col, edge = 0) { path(ps); st.c.closePath(); st.c.fillStyle = col; st.c.fill(); if (edge) { st.c.lineWidth = edge; st.c.strokeStyle = col; st.c.stroke(); } }
export function line(ps, col, w) { path(ps); st.c.lineWidth = w; st.c.strokeStyle = col; st.c.stroke(); }
export function oval(p, w, h, col, rot = 0) { st.c.beginPath(); st.c.ellipse(p[0], p[1], w, h, rot, 0, pi * 2); st.c.fillStyle = col; st.c.fill(); }
export function grad(a, b, colors) { const g = st.c.createLinearGradient(0, a, 0, b); colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s)); return g; }

function makeInterleaved(data, stride, dynamic = false) {
 const buf = new THREE.InterleavedBuffer(data, stride);
 if (dynamic) buf.setUsage(THREE.DynamicDrawUsage);
 return buf;
}

function makeGeom(interleaved, hasLeaf, start = 0, count = interleaved.count, computeBounds = false) {
 const geom = new THREE.BufferGeometry();
 geom.setAttribute('position', new THREE.InterleavedBufferAttribute(interleaved, 3, 0, false));
 geom.setAttribute('rgb', new THREE.InterleavedBufferAttribute(interleaved, 3, 3, false));
 if (hasLeaf) geom.setAttribute('leaf', new THREE.InterleavedBufferAttribute(interleaved, 1, 6, false));
 geom.setDrawRange(start, count);
 if (computeBounds && count > 0) {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const pos = geom.attributes.position;
  const end = min(pos.count, start + count);
  for (let i = start; i < end; i++) {
   v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
   box.expandByPoint(v);
  }
  geom.boundingBox = box;
  geom.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
 }
 return geom;
}

function makeMat(vs, fs, uniforms, { transparent = false, depthWrite = true, depthTest = true, additive = false } = {}) {
 return new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3,
  vertexShader: vs,
  fragmentShader: fs,
  uniforms,
  side: THREE.DoubleSide,
  transparent,
  depthWrite,
  depthTest,
  blending: transparent ? THREE.CustomBlending : THREE.NoBlending,
  blendEquation: THREE.AddEquation,
  blendEquationAlpha: THREE.AddEquation,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: additive ? THREE.ZeroFactor : THREE.OneFactor,
  blendDstAlpha: additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
 });
}

function syncCamera(camera) {
 const eyeX = st.cx - st.D * st.S;
 const eyeY = st.cam;
 const eyeZ = st.cz - st.D * st.C;
 const targetY = st.cy + 1.03;

 camera.fov = 2 * Math.atan(st.H / (2 * max(1, st.F))) * (180 / pi);
 camera.aspect = st.W / max(1, st.H);
 camera.setViewOffset(st.W, st.H, 0, -0.04 * st.H, st.W, st.H);
 camera.position.set(eyeX, eyeY, eyeZ);
 camera.lookAt(st.cx, targetY, st.cz);
 camera.updateMatrixWorld();
 camera.updateProjectionMatrix();
 // Preserve Windfall Grove's original screen-X handedness across all Three.js meshes & P().
 camera.projectionMatrix.elements[0] *= -1;
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 return [eyeX, eyeY, eyeZ];
}

function startThree() {
 const renderer = new THREE.WebGLRenderer({
  canvas: layer,
  alpha: true,
  antialias: true,
  depth: true,
  stencil: false,
  powerPreference: 'high-performance',
 });
 renderer.autoClear = false;
 renderer.sortObjects = false;
 renderer.toneMapping = THREE.NoToneMapping;
 renderer.setClearColor(0x000000, 0);
 renderer.setPixelRatio(1);
 renderer.setSize(cv.width, cv.height, false);

 const scene = new THREE.Scene();
 const camera = new THREE.PerspectiveCamera(50, 1, 0.15, 350);

 // 256x256 procedural grain noise texture (WebGL2 RedFormat).
 const grainBytes = Uint8Array.from({ length: 65536 }, (_, i) => rnd(i + 2) * 256);
 const grainTex = new THREE.DataTexture(grainBytes, 256, 256, THREE.RedFormat, THREE.UnsignedByteType);
 grainTex.wrapS = THREE.RepeatWrapping;
 grainTex.wrapT = THREE.RepeatWrapping;
 grainTex.minFilter = THREE.LinearMipmapLinearFilter;
 grainTex.magFilter = THREE.LinearFilter;
 grainTex.generateMipmaps = true;
 grainTex.flipY = false;
 grainTex.needsUpdate = true;

 const hogData = new Float32Array(12);
 const u = {
  grain: { value: grainTex },
  eye: { value: new THREE.Vector3() },
  axes: { value: new THREE.Vector2() },
  scale: { value: new THREE.Vector2() },
  horizon: { value: -0.08 },
  tilt: { value: new THREE.Vector2(1, 0) },
  player: { value: new THREE.Vector3() },
  clock: { value: 0 },
  breeze: { value: new THREE.Vector4(1, 0, seedAir, 0.12) },
  drift: { value: shadows },
  trailWind: { value: trailing },
  frontData: { value: new THREE.Vector4() },
  woolShadows: { value: woolShadows },
  hogShadow: { value: hogData },
  leftPrint: { value: new THREE.Vector3() },
  rightPrint: { value: new THREE.Vector3() },
  maskBasis: { value: faceFrame },
  doorSwing: { value: 0 },
 };

 const commonU = { grain: u.grain, eye: u.eye, player: u.player, drift: u.drift, clock: u.clock };

 // InterleavedBuffers bridging procedural geometry arrays.
 const terrainBuf = makeInterleaved(st.terrainMesh, 7, false);
 const meadowBuf = makeInterleaved(st.meadow, 7, true);
 const houseBuf = makeInterleaved(st.houseMesh, 7, false);
 const poolBuf = makeInterleaved(new Float32Array(waterMesh), 7, false);
 const oakBuf = makeInterleaved(st.oak, 7, false);
 const rootBuf = makeInterleaved(st.treeRoots, 7, false);
 const liveBuf = makeInterleaved(mesh, 6, true);

 // Partial GPU upload hook for harvest() and returnItem().
 st.updateField = (a, b) => {
  if (b <= a) return;
  meadowBuf.clearUpdateRanges();
  meadowBuf.addUpdateRange(a, b - a);
  meadowBuf.needsUpdate = true;
 };

 // 1. Terrain & NE hillside (static bounds -> frustum culled automatically)
 const terrainObj = new THREE.Mesh(
  makeGeom(terrainBuf, true, 0, terrainBuf.count, true),
  makeMat(VS_TERRAIN, FS_TERRAIN, { ...commonU, woolShadows: u.woolShadows, hogShadow: u.hogShadow })
 );
 terrainObj.renderOrder = 0;
 scene.add(terrainObj);

 // 2. Live opaque dynamic actors (wanderer, sheep, boars, campfire, chest, sword, helm)
 const liveOpaqueGeom = makeGeom(liveBuf, false, 0, 0);
 const liveOpaqueObj = new THREE.Mesh(
  liveOpaqueGeom,
  makeMat(VS_ACTOR, FS_ACTOR, { ...commonU, maskBasis: u.maskBasis })
 );
 liveOpaqueObj.frustumCulled = false;
 liveOpaqueObj.renderOrder = 1;
 scene.add(liveOpaqueObj);

 // 3. Meadow (grass, flowers, rocks, logs, pond bed, brambles, pickups) + focused highlight split
 const meadowBaseU = { ...commonU, breeze: u.breeze, frontData: u.frontData, leftPrint: u.leftPrint, rightPrint: u.rightPrint, woolShadows: u.woolShadows, hogShadow: u.hogShadow };
 const meadowMat = makeMat(VS_MEADOW, FS_MEADOW, { ...meadowBaseU, uHighlight: { value: 0 } });
 const meadowHiMat = makeMat(VS_MEADOW, FS_MEADOW, { ...meadowBaseU, uHighlight: { value: 1 } });
 const meadowAll = new THREE.Mesh(makeGeom(meadowBuf, true), meadowMat);
 const meadowBefore = new THREE.Mesh(makeGeom(meadowBuf, true, 0, 0), meadowMat);
 const meadowAfter = new THREE.Mesh(makeGeom(meadowBuf, true, 0, 0), meadowMat);
 const meadowTarget = new THREE.Mesh(makeGeom(meadowBuf, true, 0, 0), meadowHiMat);
 for (const m of [meadowAll, meadowBefore, meadowAfter, meadowTarget]) {
  m.frustumCulled = false;
  m.renderOrder = 2;
  m.visible = false;
  scene.add(m);
 }

 // 4. Foxglove Cottage parts (static bounds -> frustum culled; door keeps dynamic culling off)
 const cottageMat = makeMat(VS_COTTAGE, FS_COTTAGE, { ...commonU, breeze: u.breeze, doorSwing: u.doorSwing, isDoor: { value: 0 } });
 const doorMat = makeMat(VS_COTTAGE, FS_COTTAGE, { ...commonU, breeze: u.breeze, doorSwing: u.doorSwing, isDoor: { value: 1 } });
 const cottageGroup = new THREE.Group();
 const cottageMeshes = cottageParts.map(o => {
  const isDoor = o.tag === 'door';
  const meshObj = new THREE.Mesh(makeGeom(houseBuf, true, o.start, o.count, !isDoor), isDoor ? doorMat : cottageMat);
  meshObj.userData.part = o;
  meshObj.frustumCulled = !isDoor;
  meshObj.renderOrder = 3;
  cottageGroup.add(meshObj);
  return meshObj;
 });
 scene.add(cottageGroup);

 // 5 & 6. GPU-Instanced Forest & Roots (3 canopy batches + 3 root batches)
 const oakVertCount = st.oak.length / 7;
 const oakGeom = makeGeom(oakBuf, true, 0, st.sapStart);
 const sapGeom = makeGeom(oakBuf, true, st.sapStart, st.willowStart - st.sapStart);
 const willowGeom = makeGeom(oakBuf, true, st.willowStart, oakVertCount - st.willowStart);
 const treeGroup = new THREE.Group();
 const rootGroup = new THREE.Group();

 const treeBuckets = { oak: [], sap: [], willow: [] };
 grove.forEach((entry, i) => {
  const [, , , size] = entry;
  if (i === willowIdx) treeBuckets.willow.push(i);
  else if (size < 0.2) treeBuckets.sap.push(i);
  else treeBuckets.oak.push(i);
 });

 function makeInstancedFoliage(geom, indices, rootMode) {
  const count = max(1, indices.length);
  const iGeom = geom.clone();
  const placeArr = new Float32Array(count * 4);
  const swayArr = new Float32Array(count * 4);
  const breezeArr = new Float32Array(count * 4);
  const treeYArr = new Float32Array(count);
  const opacityArr = new Float32Array(count);
  const rootModeArr = new Float32Array(count).fill(rootMode);

  for (let k = 0; k < indices.length; k++) {
   const gi = indices[k];
   const [a, b, t, size] = grove[gi];
   placeArr[k * 4] = a; placeArr[k * 4 + 1] = b; placeArr[k * 4 + 2] = size * cos(t); placeArr[k * 4 + 3] = size * sin(t);
   treeYArr[k] = hillHeight(a, b);
   opacityArr[k] = 1;
  }

  const aPlace = new THREE.InstancedBufferAttribute(placeArr, 4).setUsage(THREE.StaticDrawUsage);
  const aSway = new THREE.InstancedBufferAttribute(swayArr, 4).setUsage(THREE.DynamicDrawUsage);
  const aBreeze = new THREE.InstancedBufferAttribute(breezeArr, 4).setUsage(THREE.DynamicDrawUsage);
  const aTreeY = new THREE.InstancedBufferAttribute(treeYArr, 1).setUsage(THREE.StaticDrawUsage);
  const aOpacity = new THREE.InstancedBufferAttribute(opacityArr, 1).setUsage(THREE.DynamicDrawUsage);
  const aRootMode = new THREE.InstancedBufferAttribute(rootModeArr, 1).setUsage(THREE.StaticDrawUsage);

  iGeom.setAttribute('aPlace', aPlace);
  iGeom.setAttribute('aSway', aSway);
  iGeom.setAttribute('aBreeze', aBreeze);
  iGeom.setAttribute('aTreeY', aTreeY);
  iGeom.setAttribute('aOpacity', aOpacity);
  iGeom.setAttribute('aRootMode', aRootMode);

  const mat = makeMat(VS_FOLIAGE, FS_FOLIAGE, {
   ...commonU,
   trailWind: u.trailWind,
   leftPrint: u.leftPrint,
   rightPrint: u.rightPrint,
  });
  const inst = new THREE.InstancedMesh(iGeom, mat, indices.length);
  inst.frustumCulled = false;
  inst.renderOrder = rootMode ? 5 : 4;
  inst.count = indices.length;
  inst.userData = { indices, aSway, aBreeze, aOpacity };
  return inst;
 }

 const treeInstanced = [
  makeInstancedFoliage(oakGeom, treeBuckets.oak, 0),
  makeInstancedFoliage(sapGeom, treeBuckets.sap, 0),
  makeInstancedFoliage(willowGeom, treeBuckets.willow, 0),
 ];
 for (const inst of treeInstanced) treeGroup.add(inst);
 scene.add(treeGroup);

 const rootInstanced = [];
 for (const [key, indices] of Object.entries(treeBuckets)) {
  if (!indices.length) continue;
  const firstRng = rootRanges[indices[0]];
  const rootGeom = makeGeom(rootBuf, true, firstRng.start, firstRng.count);
  const inst = makeInstancedFoliage(rootGeom, indices, 1);
  rootGroup.add(inst);
  rootInstanced.push(inst);
 }
 scene.add(rootGroup);

 // GPU Particle System (dust, combat sparks, pollen, falling leaves)
 const MAX_PARTICLES = 600;
 const pPos = new Float32Array(MAX_PARTICLES * 3);
 const pCol = new Float32Array(MAX_PARTICLES * 4);
 const pSize = new Float32Array(MAX_PARTICLES);
 const pGeom = new THREE.BufferGeometry();
 const pPosAttr = new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage);
 const pColAttr = new THREE.BufferAttribute(pCol, 4).setUsage(THREE.DynamicDrawUsage);
 const pSizeAttr = new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage);
 pGeom.setAttribute('position', pPosAttr);
 pGeom.setAttribute('aColor', pColAttr);
 pGeom.setAttribute('aSize', pSizeAttr);
 pGeom.setDrawRange(0, 0);
 const particlePoints = new THREE.Points(
  pGeom,
  new THREE.ShaderMaterial({
   glslVersion: THREE.GLSL3,
   vertexShader: VS_PARTICLES,
   fragmentShader: FS_PARTICLES,
   uniforms: {},
   transparent: true,
   depthWrite: false,
   blending: THREE.AdditiveBlending,
  })
 );
 particlePoints.frustumCulled = false;
 particlePoints.renderOrder = 9;
 scene.add(particlePoints);

 // 7. Procedural Sky Dome // 7. Procedural Sky Dome (fullscreen quad at z/w = 0.9998)
 const skyObj = new THREE.Mesh(
  makeGeom(liveBuf, false, 0, 6),
  makeMat(VS_SKY, FS_SKY, { grain: u.grain, eye: u.eye, axes: u.axes, scale: u.scale, tilt: u.tilt, horizon: u.horizon, clock: u.clock }, { depthWrite: false })
 );
 skyObj.frustumCulled = false;
 skyObj.renderOrder = 6;
 scene.add(skyObj);

 // 8. Transparent willow pond surface (static bounds -> frustum culled)
 const waterObj = new THREE.Mesh(
  makeGeom(poolBuf, true, 0, poolBuf.count, true),
  makeMat(VS_WATER, FS_WATER, commonU, { transparent: true, depthWrite: false })
 );
 waterObj.renderOrder = 7;
 scene.add(waterObj);

 // 9. Additive highlight shells for focused pickup
 const glowShellFactors = [0.048, 0.102, 0.175, 0.265];
 const glowShells = glowShellFactors.map(() => {
  const focusU = new THREE.Vector4();
  const meshObj = new THREE.Mesh(
   makeGeom(meadowBuf, true, 0, 0),
   makeMat(VS_GLOW, FS_GLOW, { focus: { value: focusU } }, { transparent: true, depthWrite: false, additive: true })
  );
  meshObj.userData.focus = focusU;
  meshObj.frustumCulled = false;
  meshObj.visible = false;
  meshObj.renderOrder = 8;
  scene.add(meshObj);
  return meshObj;
 });

 // 10. Chimney smoke
 const smokeBreeze = new THREE.Vector4(1, 0, 0, 0.12);
 const smokeObj = new THREE.Mesh(
  makeGeom(houseBuf, true, st.smokeBatch.start, st.smokeBatch.count),
  makeMat(VS_SMOKE, FS_SMOKE, { breeze: { value: smokeBreeze }, axes: u.axes, tilt: u.tilt, clock: u.clock }, { transparent: true, depthWrite: false })
 );
 smokeObj.frustumCulled = false;
 smokeObj.renderOrder = 9;
 scene.add(smokeObj);

 // 11. Sword slash ribbon
 const ribbonGeom = makeGeom(liveBuf, false, 0, 0);
 const ribbonObj = new THREE.Mesh(
  ribbonGeom,
  makeMat(VS_SLASH, FS_SLASH, {}, { transparent: true, depthWrite: false })
 );
 ribbonObj.frustumCulled = false;
 ribbonObj.visible = false;
 ribbonObj.renderOrder = 10;
 scene.add(ribbonObj);

 // Step 4: Modular character hierarchy & equipment slots (ready for SkinnedMesh / .glb swaps)
 const characterRig = new THREE.Group();
 characterRig.name = 'wandererRig';
 const armourSlots = {
  blueLinen: new THREE.Group(),
  leatherIron: new THREE.Group(),
  starterSword: new THREE.Group(),
  woodsStaff: new THREE.Group(),
 };
 for (const [k, g] of Object.entries(armourSlots)) {
  g.name = 'equip_' + k;
  g.visible = k === 'blueLinen';
  characterRig.add(g);
 }
 scene.add(characterRig);

 // Step 4: Optional post-processing composer (subtle selective bloom for embers, glints & eyes)
 let composer = null;
 let bloomPass = null;
 const postState = { enabled: false, bloomStrength: 0.22, bloomPass: null };
 try {
  const rt = new THREE.WebGLRenderTarget(max(1, cv.width), max(1, cv.height), {
   type: THREE.HalfFloatType,
   samples: 0,
  });
  composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(scene, camera);
  renderPass.clear = false;
  composer.addPass(renderPass);
  bloomPass = new UnrealBloomPass(
   new THREE.Vector2(max(1, cv.width), max(1, cv.height)),
   0.22, // subtle strength to preserve Ghibli palette
   0.45, // radius
   0.86  // high threshold so only bright embers/glints bloom
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  postState.bloomPass = bloomPass;
  postState.enabled = true;
 } catch (_) {
  composer = null;
  postState.enabled = false;
 }

 threeCtx = {
  renderer, scene, camera, uniforms: u,
  groups: { cottageGroup, treeGroup, rootGroup },
  meshes: { terrainObj, liveOpaqueObj, meadowAll, meadowBefore, meadowAfter, meadowTarget, skyObj, waterObj, glowShells, smokeObj, ribbonObj },
  rigs: { characterRig, armourSlots },
  post: postState,
  materials: { terrainMat: terrainObj.material, meadowMat, meadowHiMat, actorMat: liveOpaqueObj.material, cottageMat, doorMat, waterMat: waterObj.material, skyMat: skyObj.material, smokeMat: smokeObj.material, ribbonMat: ribbonObj.material },
 };

 return function paintFrame() {
  if (layer.width !== cv.width || layer.height !== cv.height) {
   renderer.setPixelRatio(1);
   renderer.setSize(cv.width, cv.height, false);
   if (composer) composer.setSize(cv.width, cv.height);
  }

  const [eyeX, eyeY, eyeZ] = syncCamera(camera);

  u.eye.value.set(eyeX, eyeY, eyeZ);
  u.axes.value.set(st.S, st.C);
  u.scale.value.set(2 * st.F / st.W, 2 * st.F / st.H);
  u.horizon.value = -0.08;
  u.tilt.value.set(st.cp, st.sp);
  u.player.value.set(st.x, st.y, st.z);
  u.clock.value = st.time % 5000;

  const windLen = max(1e-6, hyp(wind.x, wind.z));
  u.breeze.value.set(wind.x / windLen, wind.z / windLen, seedAir, wind.force);
  smokeBreeze.set(wind.x / windLen, wind.z / windLen, 0, wind.force);
  u.frontData.value.set(st.gust.x / st.gust.span, st.gust.z / st.gust.span, (st.time - st.gust.start) / st.gust.span, st.gust.strength);

  // Build per-frame dynamic vertex buffer (sky quad, boxes, player, sheep, boars, slash ribbon)
  st.cursor = 0;
  quad([st.cx - 200, 0, st.cz - 200], [st.cx + 200, 0, st.cz - 200], [st.cx + 200, 0, st.cz + 200], [st.cx - 200, 0, st.cz + 200], 0);
  for (const o of boxes) stone(o);
  const end = st.cursor / 6;
  avatar();
  for (let si = 0; si < flock.length; si++) {
   const s = flock[si];
   lambModel(false, s);
   woolShadows[si * 4] = s.x;
   woolShadows[si * 4 + 1] = s.z;
   woolShadows[si * 4 + 2] = sin(s.yaw);
   woolShadows[si * 4 + 3] = cos(s.yaw);
  }
  for (const b of boars) {
   const j = b.id * 4, hidden = b.mode === 'waiting', sz = b.mode === 'loot' ? 4 : 1;
   hogData[j] = hidden ? -999 : b.x;
   hogData[j + 1] = b.z;
   hogData[j + 2] = sin(b.a) * sz;
   hogData[j + 3] = cos(b.a) * sz;
  }
  u.leftPrint.value.set(prints[0], prints[1], prints[2]);
  u.rightPrint.value.set(prints[3], prints[4], prints[5]);
  forestBoar();
  const opaque = st.cursor / 6;
  ribbon();

  if (st.cursor > 0) {
   liveBuf.clearUpdateRanges();
   liveBuf.addUpdateRange(0, st.cursor);
   liveBuf.needsUpdate = true;
  }

  liveOpaqueGeom.setDrawRange(end, max(0, opaque - end));
  liveOpaqueObj.visible = opaque > end;

  const ribbonVerts = st.cursor / 6 - opaque;
  ribbonGeom.setDrawRange(opaque, max(0, ribbonVerts));
  ribbonObj.visible = ribbonVerts > 0;

  // Meadow highlight split
  const target = fungi[st.closest];
  if (target && !target.gone) {
   meadowAll.visible = false;
   const tStart = target.start / 7;
   const tCount = (target.end - target.start) / 7;
   const totalVerts = st.meadow.length / 7;
   meadowBefore.geometry.setDrawRange(0, tStart);
   meadowBefore.visible = tStart > 0;
   meadowAfter.geometry.setDrawRange(target.end / 7, max(0, totalVerts - target.end / 7));
   meadowAfter.visible = totalVerts > target.end / 7;
   meadowTarget.geometry.setDrawRange(tStart, tCount);
   meadowTarget.visible = tCount > 0;

   const [ux, uz, h, , by = 0] = target;
   const cyGlow = by + h * (target[3] === berry ? 0.96 : 0.55);
   for (let k = 0; k < glowShells.length; k++) {
    const sh = glowShells[k];
    sh.geometry.setDrawRange(tStart, tCount);
    sh.userData.focus.set(ux, cyGlow, uz, 1 + glowShellFactors[k] * (1 + 0.13 * sin(st.time * 3)));
    sh.visible = tCount > 0;
   }
  } else {
   meadowAll.visible = true;
   meadowBefore.visible = false;
   meadowAfter.visible = false;
   meadowTarget.visible = false;
   for (const sh of glowShells) sh.visible = false;
  }

  // Foxglove Cottage visibility & door swing
  const nearHut = hyp(st.cx - hut.x, st.cz - hut.z) < 72;
  const visibleParts = nearHut ? cottageView() : [];
  const visSet = new Set(visibleParts);
  u.doorSwing.value = hut.door * 1.57;
  for (const mObj of cottageMeshes) {
   mObj.visible = visSet.has(mObj.userData.part);
  }
  smokeObj.visible = nearHut && visibleParts.some(o => o.tag === 'roof');

  // GPU-instanced trees & roots wind sway + opacity dithering
  for (const inst of [...treeInstanced, ...rootInstanced]) {
   const { indices, aSway, aBreeze, aOpacity } = inst.userData;
   for (let k = 0; k < indices.length; k++) {
    const gi = indices[k];
    const [a, b, , size] = grove[gi];
    const opacity = treeOpacity(a, b, size);
    aOpacity.setX(k, opacity < 0.005 ? 0 : opacity);
    const w = treesAir[gi];
    aSway.setXYZW(k, w.east.x, w.north.x, w.phase, 1.38 + 0.26 * w.rate);
    aBreeze.setXYZW(k, w.dx, w.dz, 0, w.force);
   }
   aSway.needsUpdate = true;
   aBreeze.needsUpdate = true;
   aOpacity.needsUpdate = true;
  }

  // GPU particle batch (dust, combat sparks, floating pollen, falling leaves)
  let pCount = 0;
  const sparks = st.sparks || [];
  for (const p of st.dust) {
   if (pCount >= MAX_PARTICLES) break;
   const alpha = 0.66 * (1 - p.t / 0.48);
   pPos[pCount * 3] = p.x; pPos[pCount * 3 + 1] = p.y; pPos[pCount * 3 + 2] = p.z;
   pCol[pCount * 4] = 1.0; pCol[pCount * 4 + 1] = 0.96; pCol[pCount * 4 + 2] = 0.82; pCol[pCount * 4 + 3] = alpha;
   pSize[pCount] = (0.035 + 0.14 * p.t) * st.F * 0.55;
   pCount++;
  }
  for (const m of sparks) {
   if (pCount >= MAX_PARTICLES) break;
   const t = st.time - m.start, f = cl(t / m.life);
   pPos[pCount * 3] = m.x + t * m.dx;
   pPos[pCount * 3 + 1] = m.y + max(0, t * (m.dy - 4 * t));
   pPos[pCount * 3 + 2] = m.z + t * m.dz;
   pCol[pCount * 4] = 1.0; pCol[pCount * 4 + 1] = 0.84; pCol[pCount * 4 + 2] = 0.48; pCol[pCount * 4 + 3] = (1 - f) * 0.9;
   pSize[pCount] = (1 - f) * 0.08 * st.F;
   pCount++;
  }
  for (const p of pollen) {
   if (pCount >= MAX_PARTICLES) break;
   const a = cl(1 - hyp(p.x - st.x, p.z - st.z) / 12) * (0.55 + 0.3 * sin(p.k + st.time * 2));
   pPos[pCount * 3] = p.x; pPos[pCount * 3 + 1] = p.y; pPos[pCount * 3 + 2] = p.z;
   pCol[pCount * 4] = 1.0; pCol[pCount * 4 + 1] = 0.96; pCol[pCount * 4 + 2] = 0.72; pCol[pCount * 4 + 3] = a * 0.65;
   pSize[pCount] = 0.045 * st.F;
   pCount++;
  }
  for (const p of fallen) {
   if (pCount >= MAX_PARTICLES) break;
   const a = cl(p.age * 2) * cl(p.y * 2) * cl(26 - p.age);
   const warm = sin(p.k) > 0;
   pPos[pCount * 3] = p.x; pPos[pCount * 3 + 1] = p.y; pPos[pCount * 3 + 2] = p.z;
   pCol[pCount * 4] = warm ? 0.89 : 0.45; pCol[pCount * 4 + 1] = warm ? 0.74 : 0.61; pCol[pCount * 4 + 2] = warm ? 0.32 : 0.34; pCol[pCount * 4 + 3] = a * 0.72;
   pSize[pCount] = 0.095 * st.F;
   pCount++;
  }
  pGeom.setDrawRange(0, pCount);
  pPosAttr.needsUpdate = true;
  pColAttr.needsUpdate = true;
  pSizeAttr.needsUpdate = true;

  // Pond water visibility
  waterObj.visible = hyp(st.cx - pond.x, st.cz - pond.z) < 58;

  characterRig.position.set(st.x, st.y, st.z);
  characterRig.rotation.y = st.yaw || 0;

  renderer.clear(true, true, false);
  if (postState.enabled && composer && postState.bloomStrength > 0.001) {
   composer.render();
  } else {
   renderer.render(scene, camera);
  }
 };
}

export function initRenderer() {
 if (!layer.isConnected) cv.after(layer, overlay);
 try {
  st.paint = startThree();
  console.log('Veil · Step 4 character rig, GLTFLoader & post-processing ready, rev:', THREE.REVISION);
 } catch (err) {
  console.error('Three.js init failed:', err);
  st.paint = null;
 }
}

export function draw() {
 st.S = sin(st.yaw);
 st.C = cos(st.yaw);
 const target = st.cy + 1.03;
 const theta = max(st.pitchCam, Math.asin(cl((0.18 - target) / st.range, -1, 1)));
 st.sp = sin(theta);
 st.cp = cos(theta);
 st.D = st.range * st.cp;
 st.cam = target + st.range * st.sp;
 st.L = st.H * 0.54 - st.F * st.sp / st.cp;

 if (st.paint) st.paint();

 if (overlay.width !== cv.width || overlay.height !== cv.height) {
  overlay.width = cv.width;
  overlay.height = cv.height;
 }
 st.c = effects;
 st.c.setTransform(cv.width / st.W, 0, 0, cv.height / st.H, 0, 0);
 st.c.lineJoin = st.c.lineCap = 'round';
 st.c.clearRect(0, 0, st.W, st.H);

 boarHUD();
 st.c = bg;
 placeHand();
}
