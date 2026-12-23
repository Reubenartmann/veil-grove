// src/inventory.js - Inventory bag, Foxglove Cottage chest, equipment slots, icons, localStorage saves, and pickups.
import { boars, dropIndex, selectedHide } from './creatures.js';
import { chestPickId } from './objects.js';
import { cancelCombo, hat, helmAvailable, onTable, outfitSlot, wearable, wornIn } from './player.js';
import { P, draw } from './renderer.js';
import { $, BOOTS, BREECHES, HOOD, IRON, IRON_BOOTS, IRON_BRACERS, IRON_CHEST, IRON_LEGS, LEATHER, LIMIT, SWORD, TUNIC, abs, bagButton, bagPanel, bench, berry, bodyGear, cells, chestCells, chestItems, cl, combatRadius, eaten, fungi, hyp, ironArmor, items, max, min, mint, note, pick, saveKey, st, stats, worn } from './state.js';
import { hillHeight, houseChest, hut } from './world.js';

export const gearSlots = [
 ['Helm','M5 19V10a7 7 0 1 1 14 0v9l-5 2v-7l4-3H6l4 3v7z M12 3v5'],
 ['Body','M8 3Q12 10 16 3l6 4-3 5-2-1 1 10H6l1-10-2 1-3-5z M7 16h10'],
 ['Gloves','M7 20l-4-8q0-3 3-1l2 2V5q1-3 3 0v5-7q1-2 3 0v7-5q2-2 3 0v6-3q2-2 3 1v6l-3 5z M7 17h11'],
 ['Pants','M6 3h12l2 18h-6L12 10 10 21H4z M6 6h12 M11 3v3'],
 ['Boots','M5 3h10l-1 10 6 3q2 1 1 5H4l1-8z M5 7h9 M5 18h16 M9 10h4 M9 13h4'],
 ['Necklace','M3 4q0 10 9 10t9-10 M12 14l3 4-3 4-3-4z M6 3q0 7 6 7t6-7'],
 ['Ring 1','M9 9a6.5 6.5 0 1 0 6 0 M7 6l2-3h6l2 3-5 5z M8 6h8'],
 ['Ring 2','M9 9a6.5 6.5 0 1 0 6 0 M7 6l2-3h6l2 3-5 5z M8 6h8'],
 ['Main hand','M7 14 17 3l5-1-1 5-11 10z M5 12l7 7 M8 16l-5 5 M2 20l2 2'],
 ['Off hand','M12 2l8 4v6q0 6-8 10-8-4-8-10V6z M12 6v12 M8 10h8']
].map(([label,path])=>({label,path,item:null}));

export function updateHUD(){
 const hp=$('#health');
 if(hp.hot!==st.inFire){hp.hot=st.inFire;hp.setAttribute('data-hot',st.inFire?'yes':'no')}
 for(let name of ['health','mana','energy']){
  let el=$('#'+name),value=Math.round(stats[name]);
  if(el.lastValue!==value){
   el.lastValue=value;el.setAttribute('aria-valuenow',value);
   el.setAttribute('style','--tone:'+({health:'#ff726e',mana:'#62bcff',energy:'#b4e779'})[name]+';--fill:'+value+'%')
  }
 }
}

export function stackableSame(a,b){
 if(!a||!b||a[0]!==b[0]&&!(a[0]>=0&&b[0]>=0))return false;
 if(a[0]===LEATHER&&b[0]===LEATHER)return true;
 return a[0]>=0&&b[0]>=0&&fungi[a[0]][3]===fungi[b[0]][3]
}

export function getSlot(i){return i<23?items[i]:chestItems[i-23]}

export function setSlot(i,v){if(i<23)items[i]=v;else chestItems[i-23]=v}

export function roomFor(id){
 let match=items.findIndex(stack=>stack&&stack[0]>=0&&stack.length<LIMIT&&fungi[stack[0]][3]===fungi[id][3]);
 if(match>=0)return match;
 let empty=items.indexOf(null,5);
 return empty<0?items.indexOf(null):empty
}

export function hasUnique(id){
 return st.headwear===id||worn.has(id)||(id===SWORD&&st.armed)||items.some(s=>s?.[0]===id)||chestItems.some(s=>s?.[0]===id)
}

export function persist(){
 try{localStorage.setItem(saveKey,JSON.stringify({items,chest:chestItems,eaten,armed: st.armed,headwear: st.headwear,trailHide: st.trailHide,encounters:boars.map(b=>b.hp?null:b.mode==='waiting'?{until:b.until}:{x:b.x,z:b.z}),linen:[...worn]}))}catch{}
}

export function harvest(id){
 let f=fungi[id];f.gone=true;
 f.original=st.meadow.slice(f.start,f.end);st.meadow.fill(0,f.start,f.end);
 if(st.updateField)st.updateField(f.start,f.end)
}

export function itemName(id){
 if(id===LEATHER)return 'Leather';
 if(id===TUNIC)return 'Blue linen tunic';
 if(id===BREECHES)return 'Traveler trousers';
 if(id===BOOTS)return 'Traveler boots';
 if(id===HOOD)return 'Blue linen hood & cloak';
 if(id===IRON)return 'Iron helm';
 if(id===IRON_CHEST)return 'Iron & leather cuirass';
 if(id===IRON_BRACERS)return 'Iron & leather bracers';
 if(id===IRON_LEGS)return 'Iron & leather greaves';
 if(id===IRON_BOOTS)return 'Iron & leather boots';
 if(id===SWORD)return 'Wooden sword';
 return fungi[id][3]===berry?'Blackberries':fungi[id][3]===mint?'Moonmint':fungi[id][3]===0xf44c2d?'Scarlet cap':'Golden cap'
}

export function icon(id){
 const badge=paths=>'<svg viewBox="0 0 48 48" aria-hidden="true" style="stroke:#23354f;stroke-linejoin:round;stroke-width:1.4">'+paths+'</svg>';
 if(id===LEATHER)return badge('<g transform="rotate(-33 24 24)" stroke="#583522"><rect x="6" y="10" width="36" height="15" rx="5" fill="#c88851"/><rect x="6" y="23" width="36" height="15" rx="5" fill="#ac663d"/><path fill="#f2c68d" d="M12 10h5v28h-5zm17 0h5v28h-5z"/><path stroke="#ffdb98" d="M19 15h8M19 28h8"/></g>');
 if(id===HOOD)return badge('<path fill="#73a6df" d="M24 3Q11 6 9 24L16 29Q9 29 3 38L19 44L24 33L29 44L45 38Q40 29 32 29L39 24Q36 6 24 3Z"/><path fill="#284568" d="M24 11Q15 14 14 24L24 30L34 24Q32 14 24 11"/><path stroke="#f4cf96" d="M18 31H30M6 37L17 41M42 37L31 41"/><circle fill="#f1c18d" cx="30" cy="31" r="2.6"/>');
 if(id===TUNIC)return badge('<path fill="#7aace2" d="M17 5Q24 13 31 5L39 9L46 20L37 25L34 20L37 42Q24 46 11 42L14 20L11 25L2 20L9 9Z"/><path stroke="#f8d8a2" stroke-width="3" d="M4 19L11 23M37 23L44 19M13 41H35M24 9V20"/><path stroke="#674533" d="M21 12L27 16M27 12L21 16M21 17L27 21M27 17L21 21"/><path fill="#986040" d="M12 29H36V34H12Z"/><rect fill="#f1c18d" x="21" y="28" width="6" height="7"/>');
 if(id===BREECHES)return badge('<path fill="#557ba5" d="M11 4H37L42 32L38 42H27L24 20L21 42H10L6 32Z"/><path fill="#385477" d="M11 4H37V9H11ZM10 38H21V44H10ZM27 38H38V44H27Z"/><path stroke="#d9b68a" d="M9 38H21M27 38H39"/>');
 if(id===BOOTS)return badge('<path fill="#915d42" d="M7 6H25L24 24L39 33Q45 37 41 42H5L8 24Z"/><path fill="#c08a61" d="M5 6H27L25 17H6Z"/><path stroke="#eac499" d="M17 20L26 26M24 20L19 26M21 28L30 32M28 27L24 32"/><path stroke="#492e27" stroke-width="4" d="M6 40H41"/>');
 // Remodeled Leather & Iron Armor Set Icons (matching 105275.jpg)
 if(id===IRON)return badge('<path fill="#39444e" d="M8 22H40V39H8Z"/><path fill="#96a4ae" d="M5 42L8 23A16 17 0 0 1 40 23L43 42H34V26H14V42Z"/><path fill="#7c8b96" d="M7 20H41V25H26.5V34L24 37L21.5 34V25H7Z"/><path fill="#c6d2da" d="M22.2 5.5H25.8V25H22.2Z"/><g fill="#e8be74" stroke="none"><circle cx="11" cy="22.5" r="1.4"/><circle cx="17" cy="22.5" r="1.4"/><circle cx="31" cy="22.5" r="1.4"/><circle cx="37" cy="22.5" r="1.4"/></g>');
 if(id===IRON_CHEST)return badge('<path fill="#8b5437" d="M15 6H33V43Q24 46 15 43Z"/><path fill="#9aa8b2" d="M13 10L24 14L35 10L34 29L24 33L14 29Z"/><path fill="#8e9ca6" d="M3 20Q5 8 15 9L14 21L4 24Z M45 20Q43 8 33 9L34 21L44 24Z"/><path fill="#b8c5ce" d="M5 17Q9 14 14 15 M43 17Q39 14 34 15"/><path fill="#7c4930" d="M15 7H19V17H15Z M29 7H33V17H29Z M14 33H34V38H14Z"/><rect x="21" y="32.5" width="6" height="6" rx="1" fill="#e5bb76"/><circle cx="17" cy="14" r="1.5" fill="#e5bb76" stroke="none"/><circle cx="31" cy="14" r="1.5" fill="#e5bb76" stroke="none"/>');
 if(id===IRON_BRACERS)return badge('<g stroke="#32231c"><path fill="#8d5638" d="M6 30L16 11L26 16L16 35Z M22 34L32 15L42 20L32 39Z"/><path fill="#9aa8b2" d="M8 28L16 13L22 16L14 31Z M24 32L32 17L38 20L30 35Z"/><path stroke="#c7d3db" d="M12 29L18 17 M28 33L34 21"/><path stroke="#533122" stroke-width="2.2" d="M13 24L21 28 M29 28L37 32"/></g>');
 if(id===IRON_LEGS)return badge('<path fill="#4c443d" d="M11 5H37L41 42H27L24 21L21 42H7Z"/><path fill="#6d432e" d="M11 5H37V10H11Z"/><rect x="22" y="6" width="4" height="3.2" fill="#e5bb76" stroke="none"/><ellipse cx="14.5" cy="30" rx="5.5" ry="6.2" fill="#9aa8b2"/><ellipse cx="33.5" cy="30" rx="5.5" ry="6.2" fill="#9aa8b2"/><path stroke="#cdd8e0" d="M12 28Q14.5 26 17 28 M31 28Q33.5 26 36 28"/>');
 if(id===IRON_BOOTS)return badge('<path fill="#8d5638" d="M8 7H25L24 25L39 33Q44 37 40 42H6L9 25Z"/><path fill="#a36846" d="M6 7H27L25 18H7Z"/><path fill="#9aa8b2" d="M27 31Q37 31 41 38L40 41H25Z"/><path stroke="#5a3423" stroke-width="2.6" d="M22 28L30 39"/><rect x="23.5" y="31.5" width="4.5" height="4" fill="#e5bb76"/><path stroke="#3c241c" stroke-width="3.8" d="M6 41H41"/>');
 if(id===SWORD)return '<svg viewBox="0 0 48 48" aria-hidden="true" style="stroke:#58371f;stroke-width:1.4"><g transform="rotate(45 24 24)"><path fill="#a76838" d="M21 30h6v14q4 6-3 6t-3-6Z"/><path fill="#f8cc8b" d="M18 33l1-30a5 5 0 0 1 10 0l1 30Z"/><path fill="#cd8a4e" stroke="none" d="M21 30V4q2-7 6 0v26Z"/><rect x="12" y="30" width="24" height="5" rx="2.5" fill="#bc804b"/></g></svg>'
 if(fungi[id][3]===berry)return '<svg viewBox="0 0 48 48" aria-hidden="true" style="stroke:#1a1026;stroke-width:1.3"><path fill="#3f8245" stroke="#1b3c24" d="M24 14Q12 4 6 12Q13 20 22 17ZM24 14Q36 4 42 12Q35 20 26 17Z"/><path d="M24 6v9" stroke="#4e3326" stroke-width="2.6"/><g fill="#2a183b"><circle cx="18" cy="21" r="5.5"/><circle cx="30" cy="21" r="5.5"/><circle cx="24" cy="19" r="5.5"/><circle cx="16" cy="29" r="5.5"/><circle cx="32" cy="29" r="5.5"/><circle cx="24" cy="27" r="6"/><circle cx="20" cy="36" r="5.2"/><circle cx="28" cy="36" r="5.2"/><circle cx="24" cy="40" r="4.6"/></g><g fill="#7d61a8" stroke="none"><circle cx="22" cy="17.5" r="1.7"/><circle cx="16.5" cy="27.2" r="1.6"/><circle cx="23" cy="25.5" r="1.9"/><circle cx="29.5" cy="27.5" r="1.4"/><circle cx="21.5" cy="34.5" r="1.5"/></g></svg>';
 if(fungi[id][3]===mint)return '<svg viewBox="0 0 48 48" style="stroke:#194941;stroke-width:1.4" aria-hidden="true"><path d="M18 44Q26 24 29 9M22 34 12 18M24 32 37 17" fill="none" stroke="#99e48e" stroke-width="3"/><path fill="#45bf91" d="M20 39Q2 39 4 22Q20 23 20 39ZM22 38Q26 23 44 25Q38 40 22 38Z"/><path fill="#89e398" d="M23 29Q12 24 18 12Q26 21 23 29Z"/><g fill="#d9aeff" stroke="#65529d"><ellipse cx="29" cy="11" rx="5" ry="9" transform="rotate(17 29 11)"/><ellipse cx="38" cy="17" rx="4" ry="7" transform="rotate(29 38 17)"/><ellipse cx="10" cy="15" rx="4" ry="7" transform="rotate(-28 10 15)"/></g></svg>'
 let red=fungi[id][3]===0xf44c2d;
 return '<svg viewBox="0 0 48 48" aria-hidden="true" style="stroke:#402d26;stroke-width:1.4"><path fill="#ffebc6" d="M20 23Q20 31 15 38Q14 44 24 44T33 38Q28 31 28 23Z"/><ellipse cx="24" cy="24" rx="20" ry="5" fill="#e4b97d"/><path d="M4 24C5 14 13 5 24 5S43 14 44 24Q24 29 4 24Z" fill="'+(red?'#f4583c':'#ffa42e')+'"/><g fill="#fff0c7" stroke="none"><ellipse cx="17" cy="13" rx="4" ry="2.5"/><circle cx="30" cy="15" r="3"/><circle cx="22" cy="21" r="2"/><circle cx="10" cy="20" r="1.7"/><circle cx="38" cy="21" r="1.5"/></g></svg>'
}

export function wear(i){
 const stack=getSlot(i),id=stack?.[0];if(!wearable(id))return;
 const slotIdx=outfitSlot(id),prev=wornIn(slotIdx);
 if(slotIdx===0)st.headwear=id;
 else{if(prev!==null)worn.delete(prev);worn.add(id)}
 setSlot(i,prev===null?null:[prev]);
 st.source=-1;persist();refresh();
 if(st.bagOpen)$('#guide').textContent=itemName(id)+' equipped.';
 else notifyItem(itemName(id)+' equipped')
}

export function equip(i){
 if(getSlot(i)?.[0]!==SWORD||st.armed)return;
 setSlot(i,null);cancelCombo();st.armed=true;st.source=-1;persist();refresh();
 if(st.bagOpen)$('#guide').textContent='Wooden sword equipped.';else notifyItem('Wooden sword equipped')
}

export function stow(){
 let i=items.indexOf(null,5);
 if(i<0){$('#guide').textContent='Free a bag slot first.';return}
 items[i]=[SWORD];cancelCombo();st.armed=false;st.source=-1;persist();refresh();
 $('#guide').textContent='Wooden sword stored. Tap it twice to equip.'
}

export function effect(id){
 if(id<0)return null;
 if(fungi[id][3]===mint)return null;
 if(fungi[id][3]===berry)return [['health','HP',6],['energy','stamina',6]];
 return fungi[id][3]===0xf44c2d?[['health','HP',10]]:[['energy','stamina',10]]
}

export function consume(i){
 if(i>=23)return;
 let stack=items[i];if(!stack)return;
 let id=stack[stack.length-1],use=effect(id),msg;
 if(id===LEATHER)msg='Leather · Crafting material';else if(!use)msg='Moonmint is a herb. It has no use yet.';
 else{
  let gains=[];
  for(const [key,label,val] of use){
   const amt=min(val,100-stats[key]);
   if(amt>0)gains.push([key,label,val,amt])
  }
  if(!gains.length)msg=use.length>1?'Health and stamina are full':use[0][0]==='health'?'Health is full':'Stamina is full';
  else{
   for(const [key,,val] of gains)stats[key]=min(100,stats[key]+val);
   eaten.push(stack.pop());if(!stack.length)items[i]=null;
   persist();updateHUD();
   msg=itemName(id)+' · '+gains.map(([,label,,amt])=>' +'+(amt<1?'<1':Math.round(amt))+' '+label).join(',').trim()
  }
 }
 st.source=-1;refresh();
 if(st.bagOpen)$('#guide').textContent=msg;else notifyItem(msg)
}

export function quickTransfer(i){
 const src=getSlot(i);if(!src)return false;
 const toBag=i>=23,start=toBag?5:23,end=toBag?23:39;
 // First merge into matching partial stacks
 for(let d=start;d<end&&src.length;d++){
  const dst=getSlot(d);
  if(dst&&dst.length<LIMIT&&stackableSame(src,dst)){
   dst.push(...src.splice(0,LIMIT-dst.length))
  }
 }
 if(!src.length){setSlot(i,null);return true}
 // Then move remaining stack to first empty destination slot
 for(let d=start;d<end;d++){
  if(getSlot(d)===null){setSlot(d,src);setSlot(i,null);return true}
 }
 // If transferring to bag and main bag is full, also try quickbar slots 0..4
 if(toBag)for(let d=0;d<5;d++){
  if(items[d]===null){items[d]=src;setSlot(i,null);return true}
 }
 return false
}

export function cancelHold(){
 if(!st.gesture)return;
 clearTimeout(st.gesture.timer);st.gesture.button.classList.remove('holding');st.gesture=null
}

export function connectSlot(b,i){
 let skip=false;
 b.onpointerdown=e=>{
  if(e.button!==0)return;
  cancelHold();skip=false;
  if(!st.bagOpen||i>=23||!items[i]||items[i][0]<0)return;
  b.setPointerCapture(e.pointerId);
  let stack=items[i],g=st.gesture={button:b,id:e.pointerId,x:e.clientX,y:e.clientY};
  b.classList.add('holding');
  g.timer=setTimeout(()=>{
   if(st.gesture!==g||!st.bagOpen||stack!==items[i])return;
   skip=true;cancelHold();consume(i)
  },500)
 };
 b.onpointermove=e=>{
  if(st.gesture&&st.gesture.id===e.pointerId&&hyp(e.clientX-st.gesture.x,e.clientY-st.gesture.y)>12){
   skip=true;cancelHold()
  }
 };
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=e=>{
  if(st.gesture&&st.gesture.id===e.pointerId)cancelHold()
 };
 b.onclick=e=>{
  if(skip&&e?.detail!==0){skip=false;return}
  skip=false;selectSlot(i)
 }
}

export function notifyItem(label){note.textContent=label;note.hidden=false;st.until=st.time+1.6}

export function refresh(){
 const showChest=st.chestOpen&&st.bagTab==='chest';
 $('#bagTitle').textContent=st.chestOpen?'Storage Chest':'Inventory';
 $('#bagTabs').hidden=!st.chestOpen;
 $('#tabChest').setAttribute('aria-pressed',String(showChest));
 $('#tabGear').setAttribute('aria-pressed',String(!showChest));
 $('#chestSec').hidden=!showChest;
 $('#gearSec').hidden=showChest;
 for(let idx=0;idx<=4;idx++){
  const slot=gearSlots[idx],active=wornIn(idx),b=slot.tile;
  slot.item=active;b.className='gearSlot'+(active===null?'':' loaded');
  b.innerHTML=active===null?slot.empty:icon(active);
  b.title=active===null?slot.label+' · Empty':itemName(active)+' · Tap to stow';
  b.setAttribute('aria-label',b.title)
 }
 st.mainHand.item=st.armed?SWORD:null;
 st.mainHand.tile.className='gearSlot'+(st.armed?' loaded':'');
 st.mainHand.tile.innerHTML=st.armed?icon(SWORD):st.mainHand.empty;
 st.mainHand.tile.title=st.armed?'Wooden sword · Tap to stow':'Main hand · Empty';
 st.mainHand.tile.setAttribute('aria-label',st.mainHand.tile.title);
 $('#strike').title=(st.armed?'Sword combo · Tap for each strike':'Attack · Tap for each strike')+' (F)';
 for(let [i,b] of cells.entries()){
  let stack=items[i],id=stack?stack[0]:null,name=stack?itemName(id)+' × '+stack.length:'Empty';
  b.innerHTML=stack?icon(id)+(stack.length>1?'<span class="qty">'+stack.length+'</span>':''):'';
  if(stack&&effect(id))name+=' · '+effect(id).map(([,l,v])=>'+'+v+' '+l).join(' / ');
  b.title=(i<5?'Quick item '+(i+1):'Bag '+(i-4))+' · '+name;
  b.setAttribute('aria-label',b.title);
  b.setAttribute('aria-pressed',String(st.bagOpen&&st.source===i))
 }
 for(let [i,b] of chestCells.entries()){
  const idx=23+i,stack=chestItems[i],id=stack?stack[0]:null,name=stack?itemName(id)+' × '+stack.length:'Empty';
  b.innerHTML=stack?icon(id)+(stack.length>1?'<span class="qty">'+stack.length+'</span>':''):'';
  if(stack&&effect(id))name+=' · '+effect(id).map(([,l,v])=>'+'+v+' '+l).join(' / ');
  b.title='Chest '+(i+1)+' · '+name;
  b.setAttribute('aria-label',b.title);
  b.setAttribute('aria-pressed',String(st.bagOpen&&st.source===idx))
 }
 const used=items.slice(5).filter(id=>id!==null).length;
 const cUsed=chestItems.filter(id=>id!==null).length;
 $('#count').textContent=used+' / 18';
 $('#chestCount').textContent=cUsed+' / 16';
 $('#takeAll').disabled=cUsed===0;
 const sel=st.source>=0?getSlot(st.source):null,selId=sel?sel[0]:null;
 $('#returnItem').hidden=st.source<0||st.source>=23||selId<0;
 $('#equipBtn').hidden=st.source<0||!(wearable(selId)||(selId===SWORD&&!st.armed));
 const label=sel?itemName(selId):'';
 $('#guide').textContent=st.source>=0&&showChest?label+' · Tap a destination, tap again to transfer, or equip.':st.source>=0&&selId===LEATHER?'Leather · Crafting material. Tap a destination.':st.source>=0&&wearable(selId)?label+' · Tap again or tap the matching slot to wear.':st.source>=0&&selId===SWORD?'Tap again or select the main hand to equip.':st.source>=0?label+' · Tap a destination or hold to use.':showChest?'Tap an item twice to move between chest & bag, or switch to Equipment.':'Tap worn gear to stow. Tap bag gear twice to equip.'
}

export function toggleBag(open,withChest=false){
 st.bagOpen=open;st.chestOpen=open&&withChest;st.bagTab=st.chestOpen?'chest':'gear';
 st.source=-1;bagPanel.hidden=!open;note.hidden=true;pick.hidden=true;
 bagButton.setAttribute('aria-expanded',String(open));bagButton.setAttribute('aria-label',open?'Close bag':'Open bag');
 if(st.chestOpen)houseChest.lid=1.24;
 window.onblur();refresh();if(open)draw()
}

export function selectSlot(i){
 if(!st.bagOpen){
  if(i>=23||items[i]===null){toggleBag(true);return}
  if(wearable(items[i][0]))wear(i);else if(items[i][0]===SWORD)equip(i);else consume(i);return
 }
 cancelHold();
 const showChest=st.chestOpen&&st.bagTab==='chest';
 if(st.source===i){
  const cur=getSlot(i);
  if(showChest&&cur){
   const ok=quickTransfer(i);
   st.source=-1;persist();refresh();
   if(!ok)$('#guide').textContent=i>=23?'Bag is full.':'Chest is full.';
   return
  }
  if(cur&&wearable(cur[0])){wear(i);return}
  if(cur&&cur[0]===SWORD){equip(i);return}
  st.source=-1;refresh();return
 }
 if(st.source<0){if(getSlot(i)!==null)st.source=i}
 else{
  let src=getSlot(st.source),dst=getSlot(i);
  if(dst&&stackableSame(src,dst)){
   dst.push(...src.splice(0,LIMIT-dst.length));
   if(!src.length)setSlot(st.source,null)
  }else{
   setSlot(i,src);setSlot(st.source,dst)
  }
  persist();st.source=-1
 }
 refresh()
}

export function findItem(){
 st.closest=-1;let distance=1.56;
 if(st.ground&&!st.climb&&st.y<hillHeight(st.x,st.z)+.85)for(let i=0;i<fungi.length;i++){
  let f=fungi[i];if(f.gone)continue;
  let d=(st.x-f[0])**2+(st.z-f[1])**2;
  if(d<distance){st.closest=i;distance=d}
 }
 if(st.ground&&!st.climb&&hyp(max(0,abs(st.x-bench.x)-bench.b),max(0,abs(st.z-bench.z)-bench.depth))<1.02){
  const sword=onTable(),helmet=helmAvailable();
  if(helmet&&(!sword||hyp(st.x-(bench.x+(-0.18)),st.z-(bench.z+(0.8)))<hyp(st.x-(bench.x+(0.174)),st.z-(bench.z+(-0.264)))))st.closest=fungi.length+1;
  else if(sword)st.closest=fungi.length
 }
 if(st.ground&&!st.climb&&hut.inside>.25){
  const cx0=hut.x+houseChest.u,cz0=hut.z+houseChest.v;
  if(hyp(max(0,abs(st.x-cx0)-houseChest.hw),max(0,abs(st.z-cz0)-houseChest.hd))<1.18)st.closest=chestPickId()
 }
 if(!st.climb&&st.ground){
  let best=1.75;
  for(const b of st.trailHide?[...boars,st.trailHide]:boars)if(b.mode==='loot'){
   const d=hyp(st.x-b.x,st.z-b.z);
   if(d<best){best=d;st.closest=dropIndex(b)}
  }
 }
 if(st.closest<0||st.bagOpen)pick.hidden=true;
 if(st.time>=st.until)note.hidden=true
}

export function placeHand(){
 if(st.closest<0||st.bagOpen){pick.hidden=true;return}
 const isChest=st.closest===chestPickId(),f=fungi[st.closest],hide=selectedHide();
 const [u,v,k,depth]=isChest?P(hut.x+houseChest.u,.92,hut.z+houseChest.v):hide?P(hide.x,hillHeight(hide.x,hide.z)+.49,hide.z):f?P(f[0],(f[4]||0)+f[2]+(f[3]===berry?.14:f[3]===mint?.09:.02),f[1]):st.closest===fungi.length+1?P(bench.x+(-0.18),1.72,bench.z+(0.8)):P(bench.x+(0.174),1.36,bench.z+(-0.264));
 if(depth<=.05||u<0||u>st.W||v<0||v>st.H){pick.hidden=true;return}
 if(st.markedItem!==st.closest){
  st.markedItem=st.closest;
  pick.setAttribute('aria-label',(isChest?'Open storage chest':hide?'Pick up leather':f?'Gather '+itemName(st.closest):st.closest===fungi.length+1?'Pick up iron helm':'Pick up wooden sword')+' (E)')
 }
 pick.style.setProperty('--px',(cl(u,24,st.W-24)-24)+'px');
 pick.style.setProperty('--py',(cl(v-32,24,st.H-24)-24)+'px');
 pick.hidden=false
}

export function gather(){
 if(st.bagOpen)return;
 findItem();if(st.closest<0)return;
 if(st.closest===chestPickId()){toggleBag(true,true);return}
 const hide=selectedHide();
 if(hide?.mode==='loot'){
  let slot=items.findIndex(s=>s?.[0]===LEATHER&&s.length<LIMIT);
  if(slot<0)slot=items.indexOf(null,5);
  if(slot<0)slot=items.indexOf(null);
  if(slot<0){notifyItem('Inventory full');return}
  (items[slot]??=[]).push(LEATHER);if(hide===st.trailHide)st.trailHide=null;
  else{hide.mode='waiting';hide.timer=45;hide.until=Date.now()+45000}
  persist();refresh();findItem();notifyItem('+1  Leather');return
 }
 if(st.closest===fungi.length+1){
  if(st.headwear!==null){
   const free=items.indexOf(null,5);
   if(free<0){notifyItem('Free a bag slot first');return}
   items[free]=[st.headwear]
  }
  st.headwear=IRON;st.source=-1;persist();refresh();findItem();notifyItem('Iron helm equipped');return
 }
 if(st.closest===fungi.length){
  st.armed=true;cancelCombo();persist();refresh();findItem();notifyItem('Wooden sword equipped');return
 }
 let i=roomFor(st.closest);
 if(i<0){notifyItem('Inventory full');return}
 if(!items[i])items[i]=[];items[i].push(st.closest);harvest(st.closest);notifyItem('+1  '+itemName(st.closest));persist();refresh();findItem()
}

export function initInventory() {
 st.gear = $('#gear');
 st.mainHand = gearSlots[8];
 try{
 let saved=JSON.parse(localStorage.getItem(saveKey));
 // Import single-drop saves, and keep each cleared den independent on reload.
 // Earlier builds saved the lone hill encounter before the three hollow slots.
 const prior=saved?.encounters||[];
 const oldHide=saved?.trailHide??(prior.length===4?prior[0]:saved?.hideDrop);
 if(Number.isFinite(oldHide?.x)&&Number.isFinite(oldHide?.z)&&hyp(oldHide.x-23,oldHide.z-16)<9)
  st.trailHide={id:boars.length,x:oldHide.x,z:oldHide.z,mode:'loot',hp:0};
 const states=prior.length===4?prior.slice(1):prior;
 boars.forEach((b,i)=>{
  const state=states[i];if(!state)return;
  if(Number.isFinite(state.until)){
   const remaining=(state.until-Date.now())/1000;
   if(remaining>0)Object.assign(b,{hp:0,mode:'waiting',timer:min(45,remaining),until:state.until})
  }else if(Number.isFinite(state.x)&&Number.isFinite(state.z)&&hyp(state.x-b.den.x,state.z-b.den.z)<=combatRadius+.01)
   Object.assign(b,{x:state.x,z:state.z,hp:0,timer:0,mode:'loot'})
 });
 st.armed=saved?.armed===true;
 if(saved&&(saved.headwear===null||hat(saved.headwear)))st.headwear=saved.headwear;
 if(Array.isArray(saved?.linen)){
  worn.clear();
  for(const id of saved.linen)if(bodyGear.includes(id)&&!wornIn(outfitSlot(id)))worn.add(id)
 }
 if(Array.isArray(saved?.eaten))for(let id of saved.eaten){
  if(Number.isInteger(id)&&fungi[id]&&!fungi[id].gone){harvest(id);eaten.push(id)}
 }
 let stored=saved?.items||JSON.parse(localStorage.getItem('veil.windfall.inventory.v2'));
 let legacy=!stored;
 if(legacy)stored=JSON.parse(localStorage.getItem('veil.windfall.inventory.v1'));
 function loadArray(srcArr,dstArr,isBag){
  srcArr.forEach((slot,i)=>{
   if(slot===null||i>=dstArr.length)return;
   for(let id of (legacy&&isBag?[slot]:Array.isArray(slot)?slot:[])){
    if(id===LEATHER&&(!dstArr[i]||dstArr[i][0]===LEATHER&&dstArr[i].length<LIMIT)){
     (dstArr[i]??=[]).push(id);continue
    }
    if(id===SWORD&&saved&&!hasUnique(SWORD)&&!dstArr[i]){dstArr[i]=[SWORD];continue}
    if(wearable(id)&&saved&&!hasUnique(id)&&!dstArr[i]){dstArr[i]=[id];continue}
    if(dstArr[i]?.[0]<0)continue;
    if(!Number.isInteger(id)||!fungi[id]||fungi[id].gone)continue;
    let dest=legacy&&isBag&&i>=5?roomFor(id):i;
    if(dest<0)continue;
    if(!dstArr[dest])dstArr[dest]=[];
    let stack=dstArr[dest];
    if(stack.length>=LIMIT||stack.length&&fungi[stack[0]][3]!==fungi[id][3])continue;
    stack.push(id);harvest(id)
   }
  })
 }
 if(Array.isArray(stored)&&stored.length===23)loadArray(stored,items,true);
 if(Array.isArray(saved?.chest)&&saved.chest.length===16){
  loadArray(saved.chest,chestItems,false)
 }else{
  // Seed the cottage chest with the complete Leather & Iron Armor Set (skipping any piece already owned).
  for(const id of ironArmor){
   if(hasUnique(id))continue;
   const slot=chestItems.indexOf(null);
   if(slot>=0)chestItems[slot]=[id]
  }
  persist()
 }
 if(!saved||!saved.linen)persist()
}catch{
 for(const id of ironArmor){
  if(!hasUnique(id)){const slot=chestItems.indexOf(null);if(slot>=0)chestItems[slot]=[id]}
 }
}
 for (let idx = 0; idx < gearSlots.length; idx++) {
  const slot = gearSlots[idx];
  const tile = slot.tile = document.createElement('button');
  tile.className = 'gearSlot';
  tile.disabled = idx > 4 && slot !== st.mainHand;
  tile.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + slot.path + '"/></svg>';
  slot.empty = tile.innerHTML;
  tile.title = slot.label + ' · Empty';
  tile.setAttribute('aria-label', tile.title);
  st.gear.appendChild(tile);
  if (idx <= 4) {
   tile.onclick = () => {
    if (!st.bagOpen) return;
    cancelHold();
    if (st.source >= 0 && outfitSlot(getSlot(st.source)?.[0]) === idx) { wear(st.source); return; }
    const cur = wornIn(idx);
    if (cur === null) { $('#guide').textContent = 'Select ' + slot.label.toLowerCase() + ' gear in the bag first.'; return; }
    const free = items.indexOf(null, 5);
    if (free < 0) { $('#guide').textContent = 'Free a bag slot first.'; return; }
    items[free] = [cur];
    if (idx === 0) st.headwear = null; else worn.delete(cur);
    st.source = -1; persist(); refresh();
   };
  }
 }
 st.mainHand.tile.onclick = () => {
  cancelHold();
  if (st.armed) stow();
  else if (st.source >= 0 && getSlot(st.source)?.[0] === SWORD) equip(st.source);
  else $('#guide').textContent = 'Select the wooden sword in your bag to equip it here.';
 };
 for (let i = 0; i < 23; i++) {
  const b = document.createElement('button');
  b.className = 'slot';
  if (i < 5) b.setAttribute('data-number', String(i + 1));
  connectSlot(b, i);
  cells.push(b);
  $(i < 5 ? '#quick' : '#storage').appendChild(b);
 }
 for (let i = 0; i < 16; i++) {
  const b = document.createElement('button');
  b.className = 'slot';
  connectSlot(b, 23 + i);
  chestCells.push(b);
  $('#chestGrid').appendChild(b);
 }
 $('#tabChest').onclick = () => { if (!st.chestOpen) return; st.bagTab = 'chest'; st.source = -1; refresh(); };
 $('#tabGear').onclick = () => { if (!st.chestOpen) return; st.bagTab = 'gear'; st.source = -1; refresh(); };
 $('#takeAll').onclick = () => {
  if (!st.chestOpen) return;
  let moved = 0, blocked = 0;
  for (let i = 0; i < 16; i++) {
   if (!chestItems[i]) continue;
   if (quickTransfer(23 + i)) moved++; else blocked++;
  }
  st.source = -1; persist(); refresh();
  if (blocked) $('#guide').textContent = 'Moved ' + moved + ' stack(s). Bag is full.';
  else if (moved) $('#guide').textContent = 'Moved all items to your bag.';
 };
 $('#equipBtn').onclick = () => {
  if (st.source < 0) return;
  const id = getSlot(st.source)?.[0];
  if (wearable(id)) wear(st.source);
  else if (id === SWORD) equip(st.source);
 };
 $('#returnItem').onclick = () => {
  if (!st.bagOpen || st.source < 0 || st.source >= 23 || items[st.source][0] < 0) return;
  const f = fungi[items[st.source].pop()];
  st.meadow.set(f.original, f.start);
  f.original = null; f.gone = false;
  if (st.updateField) st.updateField(f.start, f.end);
  if (!items[st.source].length) items[st.source] = null;
  st.source = -1; persist(); refresh();
 };
 bagButton.onclick = () => toggleBag(!st.bagOpen, false);
 $('#dismiss').onclick = () => toggleBag(false);
 bagPanel.onclick = e => { if (e.target === bagPanel) toggleBag(false); };
 pick.onclick = () => { if (st.markedItem === st.closest) gather(); };
}
