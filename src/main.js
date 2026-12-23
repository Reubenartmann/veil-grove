// src/main.js - Application entry point, deterministic boot sequence, input bindings, and game loop.
import {
 st, cv, max, min, hyp, cl,
 pad, nub, jump, pressed, fingers, strike,
 initState, resize as resizeSync,
} from './state.js';
import { initWorld } from './world.js';
import { initObjects } from './objects.js';
import { initPlayer, tick, attack } from './player.js';
import { initCreatures } from './creatures.js';
import { initInventory, toggleBag, selectSlot, gather, cancelHold, findItem, updateHUD, refresh } from './inventory.js';
import { initQuests, advanceQuests } from './quests.js';
import { initRenderer, layer, draw } from './renderer.js';

function stick(e) {
 if (e.pointerId !== st.joy) return;
 const r = pad.getBoundingClientRect();
 const dx = e.clientX - r.left - r.width / 2;
 const dz = r.top + r.height / 2 - e.clientY;
 const d = max(r.width * 0.35, hyp(dx, dz));
 st.jx = dx / d;
 st.jz = dz / d;
 nub.style.transform = 'translate(' + st.jx * r.width * 0.3 + 'px,' + (-st.jz * r.width * 0.3) + 'px)';
}

function separation() {
 const [a, b] = fingers.values();
 return max(4, hyp(a.x - b.x, a.y - b.y));
}

function bindInputs() {
 window.onresize = () => {
  resizeSync();
  if (st.bagOpen) draw();
 };

 pad.onpointerdown = e => { if (st.joy === null) { st.joy = e.pointerId; pad.setPointerCapture(st.joy); stick(e); } };
 pad.onpointermove = stick;
 pad.onlostpointercapture = () => { st.joy = null; st.jx = st.jz = 0; nub.style.transform = ''; };
 pad.onpointerup = pad.onpointercancel = e => { if (e.pointerId === st.joy) { st.joy = null; st.jx = st.jz = 0; nub.style.transform = ''; } };

 cv.onpointerdown = e => {
  if (fingers.size >= 2) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  st.drag = e.pointerId;
  cv.setPointerCapture(st.drag);
 };
 cv.onpointermove = e => {
  const p = fingers.get(e.pointerId);
  if (!p) return;
  const d = fingers.size === 2 ? separation() : 0;
  if (!d) {
   st.yaw -= (e.clientX - p.x) * 5 / st.W;
   st.elevation = cl(st.elevation - (e.clientY - p.y) * 2.65 / st.H, -0.56, 1.554);
  }
  p.x = e.clientX;
  p.y = e.clientY;
  if (d) st.zoom = cl(st.zoom * d / separation(), 2.75, 32);
  st.manual = 2.2;
 };
 cv.onpointercancel = cv.onpointerup = cv.onlostpointercapture = e => {
  fingers.delete(e.pointerId);
  st.drag = fingers.keys().next().value ?? null;
 };
 cv.onwheel = e => {
  e.preventDefault();
  st.zoom = cl(st.zoom * Math.exp(cl(e.deltaY * (e.deltaMode ? 0.045 : 0.0013), -0.65, 0.65)), 2.75, 32);
 };

 jump.onpointerdown = e => {
  if (st.touchJump !== null) return;
  st.touchJump = e?.pointerId ?? -1;
  if (e) jump.setPointerCapture(e.pointerId);
  st.buffer = 0.18;
 };
 jump.onpointerup = jump.onpointercancel = jump.onlostpointercapture = e => {
  if (e.pointerId === st.touchJump) st.touchJump = null;
 };

 strike.onpointerdown = e => {
  if (e.button !== 0) return;
  strike.setPointerCapture(e.pointerId);
  attack();
 };
 strike.onclick = e => {
  if (e?.detail === 0 && !e.pointerType) attack();
 };

 window.onkeydown = e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyB' || e.code === 'KeyI' || e.code === 'Escape') {
   if (!e.repeat && (st.bagOpen || e.code !== 'Escape')) toggleBag(!st.bagOpen);
   return;
  }
  if (/^Digit[1-5]$/.test(e.code)) {
   if (!e.repeat) selectSlot(Number(e.code.slice(-1)) - 1);
   return;
  }
  if (st.bagOpen) return;
  if (e.code === 'KeyF') {
   if (!e.repeat && !pressed.has(e.code)) attack();
   pressed.add(e.code);
   return;
  }
  if (e.code === 'KeyE') {
   if (!e.repeat) gather();
   return;
  }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(e.code)) e.preventDefault();
  pressed.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Space') {
   st.buffer = 0.18;
   jump.classList.add('on');
  }
 };
 window.onkeyup = e => {
  pressed.delete(e.code);
  if (e.code === 'Space') jump.classList.remove('on');
 };
 window.onblur = () => {
  st.buffered = 0;
  cancelHold();
  fingers.clear();
  st.drag = null;
  st.touchJump = null;
  st.buffer = 0;
  pressed.clear();
  jump.classList.remove('on');
  st.jx = st.jz = 0;
  st.joy = null;
  nub.style.transform = '';
 };
 window.oncontextmenu = e => e.preventDefault();

 layer.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  st.paint = null;
  st.updateField = null;
 });
 layer.addEventListener('webglcontextrestored', initRenderer);
}

function frame(now) {
 if (st.bagOpen) {
  st.last = now;
  requestAnimationFrame(frame);
  return;
 }
 st.rest += min(0.08, (now - st.last) / 1000);
 st.last = now;
 while (st.rest >= 1 / 120) {
  tick(1 / 120);
  advanceQuests(1 / 120);
  st.rest -= 1 / 120;
 }
 findItem();
 updateHUD();
 draw();
 requestAnimationFrame(frame);
}

// Deterministic boot order (zero circular TDZ risk)
initState();
initPlayer();
initWorld();
initObjects();
initCreatures();
initInventory();
initQuests();
initRenderer();
bindInputs();
refresh();
st.last = performance.now();
st.rest = 0;
requestAnimationFrame(frame);
