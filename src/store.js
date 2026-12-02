import { loadData, makeEmpty, saveData, STORAGE_KEY } from './model.js';

const listeners = new Set();
let data;
let warning = '';
let canSave = true;
let original;
try {
  original = localStorage.getItem(STORAGE_KEY);
  data = loadData(localStorage);
  if (original === null) {
    saveData(localStorage, data);
    original = JSON.stringify(data);
  }
} catch {
  data ??= makeEmpty();
  warning = 'Yerel kayıtlar okunamadı veya kaydedilemedi. Bu oturumdaki değişiklikler geçici. Alan ayarlarından boş bir panel başlatabilirsin.';
  canSave = false;
}

let snapshot = { data, warning };
function publish() {
  snapshot = { data, warning };
  listeners.forEach(listener => listener());
}

function refresh() {
  if (!canSave) return;
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (serialized === original) return;
    data = serialized === null ? makeEmpty() : loadData(localStorage);
    original = serialized;
    publish();
  } catch {
    canSave = false;
    warning = 'Yerel kayıtlar okunamadı. Değişiklikler bu oturumda tutuluyor.';
    publish();
  }
}

function commit(change, reset) {
  if (reset) canSave = true;
  else refresh();
  const next = typeof change === 'function' ? change(data) : change;
  if (next === data) return;
  data = next;
  if (canSave) {
    try {
      saveData(localStorage, data);
      original = JSON.stringify(data);
      warning = '';
    } catch {
      canSave = false;
      warning = 'Tarayıcı verileri kaydedemedi. Bu oturumdaki değişiklikler geçici.';
    }
  }
  publish();
}

export function setData(change, reset = false) {
  if (navigator.locks) return navigator.locks.request(STORAGE_KEY, () => commit(change, reset));
  commit(change, reset);
}

window.addEventListener('storage', event => {
  if (event.key === null || event.key === STORAGE_KEY) refresh();
});
export function getSnapshot() { return snapshot; }
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
