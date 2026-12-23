// src/quests.js - Starter quest registry and save state (ready for quests, NPCs, and dialogue).
// Uses its own localStorage key so existing inventory saves stay untouched.

const QUEST_SAVE_KEY = 'veil.windfall.quests.v1';
const registry = new Map();
const questState = new Map();

export function registerQuest(def) {
 if (!def || !def.id) throw new Error('Quest definition requires an id');
 registry.set(def.id, def);
 if (!questState.has(def.id)) {
  questState.set(def.id, { status: 'available', step: 0, progress: {} });
 }
 return def;
}

export function getQuestState(id) {
 return questState.get(id) || null;
}

export function saveQuests() {
 try {
  const payload = {};
  for (const [id, data] of questState.entries()) payload[id] = data;
  localStorage.setItem(QUEST_SAVE_KEY, JSON.stringify(payload));
 } catch {}
}

export function loadQuests() {
 try {
  const saved = JSON.parse(localStorage.getItem(QUEST_SAVE_KEY));
  if (!saved || typeof saved !== 'object') return;
  for (const [id, data] of Object.entries(saved)) {
   if (data && typeof data === 'object') questState.set(id, data);
  }
 } catch {}
}

export function notifyQuestEvent(type, payload = {}) {
 let changed = false;
 for (const [id, def] of registry.entries()) {
  if (typeof def.onEvent !== 'function') continue;
  const entry = questState.get(id);
  if (entry && def.onEvent(entry, type, payload)) changed = true;
 }
 if (changed) saveQuests();
}

export function advanceQuests(dt) {
 for (const [id, def] of registry.entries()) {
  if (typeof def.onTick === 'function') def.onTick(questState.get(id), dt);
 }
}

export function initQuests() {
 loadQuests();
 // Example quest template (uncomment and customise when ready):
 // registerQuest({
 //  id: 'grove-forage',
 //  title: 'Morning Harvest',
 //  onEvent(entry, type) {
 //   if (type === 'gather' && entry.status !== 'done') {
 //    entry.progress.count = (entry.progress.count || 0) + 1;
 //    if (entry.progress.count >= 5) entry.status = 'done';
 //    return true;
 //   }
 //   return false;
 //  }
 // });
}
