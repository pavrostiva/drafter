'use strict';

const T = window.__TAURI__;
const invoke = T.core.invoke;

const LANG = (navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
const I18N = {
  ru: {
    search: 'Поиск', newNote: 'Новая заметка (Ctrl+T)', list: 'Список заметок (Ctrl+O)',
    saved: 'Сохранено', empty: 'Пустая заметка', none: 'Ничего не найдено', del: 'В корзину',
    folder: 'Открыть папку', today: 'Сегодня', yesterday: 'Вчера', week: 'Предыдущие 7 дней',
  },
  en: {
    search: 'Search', newNote: 'New note (Ctrl+T)', list: 'Notes (Ctrl+O)',
    saved: 'Saved', empty: 'Empty note', none: 'Nothing found', del: 'Move to Recycle Bin',
    folder: 'Open folder', today: 'Today', yesterday: 'Yesterday', week: 'Previous 7 days',
  },
}[LANG];

const $ = (id) => document.getElementById(id);
const editor = $('editor'), listEl = $('list'), search = $('search');

let cur = null;          // name of the open note
let dirty = false;
let timer = null;
let savedTimer = null;
let queue = Promise.resolve();
let info = { state: {} };
let items = [];          // last rendered list
let ready = false;

const setState = (patch) => invoke('set_state', { patch });

/* ---------- saving ---------- */

function persist() {
  if (!cur || !dirty) return queue;
  const name = cur, text = editor.value;
  dirty = false;
  queue = queue
    .then(() => invoke('save_note', { name, text }))
    .then(flashSaved)
    .catch((e) => { dirty = true; console.error(e); });
  return queue;
}

function schedule() {
  dirty = true;
  clearTimeout(timer);
  timer = setTimeout(persist, 250);
}

function flush() {
  clearTimeout(timer);
  return persist();
}

function flashSaved() {
  const el = $('saved');
  el.textContent = I18N.saved;
  el.classList.add('on');
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => el.classList.remove('on'), 1100);
}

/* ---------- formatting ---------- */

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const DAY = 86400000;
const fmtTime = new Intl.DateTimeFormat(navigator.language, { hour: '2-digit', minute: '2-digit' });
const fmtDay = new Intl.DateTimeFormat(navigator.language, { day: 'numeric', month: 'short' });
const fmtDayYear = new Intl.DateTimeFormat(navigator.language, { day: 'numeric', month: 'short', year: 'numeric' });
const fmtMonth = new Intl.DateTimeFormat(navigator.language, { month: 'long' });
const fmtMonthYear = new Intl.DateTimeFormat(navigator.language, { month: 'long', year: 'numeric' });
const fmtFull = new Intl.DateTimeFormat(navigator.language, { dateStyle: 'long', timeStyle: 'short' });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function groupOf(ts) {
  const now = new Date(), d = new Date(ts);
  const diff = Math.round((startOfDay(now) - startOfDay(d)) / DAY);
  if (diff <= 0) return I18N.today;
  if (diff === 1) return I18N.yesterday;
  if (diff < 8) return I18N.week;
  return cap(d.getFullYear() === now.getFullYear() ? fmtMonth.format(d) : fmtMonthYear.format(d));
}

function metaOf(ts) {
  const now = new Date(), d = new Date(ts);
  const day = d.getFullYear() === now.getFullYear() ? fmtDay.format(d) : fmtDayYear.format(d);
  return `${day}, ${fmtTime.format(d)}`;
}

/* ---------- list ---------- */

async function refreshList() {
  const q = search.value;
  items = await invoke('list_notes', { query: q });
  if (q !== search.value) return;
  listEl.textContent = '';
  if (!items.length) {
    const n = document.createElement('div');
    n.className = 'none';
    n.textContent = I18N.none;
    listEl.append(n);
    return;
  }
  let group = null;
  const frag = document.createDocumentFragment();
  for (const it of items) {
    const g = groupOf(it.mtime);
    if (g !== group) {
      group = g;
      const h = document.createElement('div');
      h.className = 'group';
      h.textContent = g;
      frag.append(h);
    }
    const b = document.createElement('button');
    b.className = 'item' + (it.name === cur ? ' cur' : '');
    b.dataset.name = it.name;
    const t = document.createElement('span');
    t.className = 't' + (it.preview ? '' : ' empty');
    t.textContent = it.preview || I18N.empty;
    const m = document.createElement('span');
    m.className = 'm';
    m.textContent = metaOf(it.mtime);
    const x = document.createElement('span');
    x.className = 'x';
    x.title = I18N.del;
    x.innerHTML = '<svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg>';
    x.addEventListener('click', (e) => { e.stopPropagation(); remove(it.name); });
    b.append(t, m, x);
    b.addEventListener('click', () => openNote(it.name));
    frag.append(b);
  }
  listEl.append(frag);
  const c = listEl.querySelector('.cur');
  if (c) c.scrollIntoView({ block: 'nearest' });
}

/* ---------- notes ---------- */

function showTitle(ts) {
  $('title').textContent = ts ? fmtFull.format(new Date(ts)) : '';
}

function createdOf(name) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2})-(\d{2})-(\d{2})/.exec(name);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : null;
}

async function openNote(name, { caretEnd = true } = {}) {
  if (name === cur) { editor.focus(); return; }
  await flush();
  const prev = cur;
  cur = name;
  if (prev) invoke('drop_if_empty', { name: prev }).catch(() => {});
  editor.value = await invoke('read_note', { name });
  dirty = false;
  showTitle(createdOf(name) || Date.now());
  setState({ lastNote: name });
  editor.focus();
  if (caretEnd) {
    editor.setSelectionRange(editor.value.length, editor.value.length);
    editor.scrollTop = editor.scrollHeight;
  }
  if (document.body.classList.contains('side')) refreshList();
}

async function newNote() {
  if (cur && editor.value.trim() === '') { editor.focus(); return; }
  await openNote(await invoke('create_note'));
}

async function remove(name) {
  if (name === cur) {
    clearTimeout(timer);
    dirty = false;
    await queue;
  }
  await invoke('trash_note', { name });
  if (name === cur) {
    cur = null;
    const rest = (await invoke('list_notes', { query: '' })).filter((n) => n.name !== name);
    if (rest.length) await openNote(rest[0].name); else await openNote(await invoke('create_note'));
  }
  refreshList();
}

async function cycle(dir) {
  const all = await invoke('list_notes', { query: '' });
  if (all.length < 2) return;
  const i = all.findIndex((n) => n.name === cur);
  await openNote(all[(i + dir + all.length) % all.length].name);
}

/* ---------- sidebar & font ---------- */

function setSidebar(on, focusSearch = false) {
  document.body.classList.toggle('side', on);
  setState({ sidebar: on });
  if (on) {
    refreshList();
    if (focusSearch) { search.focus(); search.select(); }
  } else {
    search.value = '';
    listEl.textContent = '';
    editor.focus();
  }
}

function setFont(px) {
  px = Math.max(11, Math.min(36, px));
  document.documentElement.style.setProperty('--size', px + 'px');
  info.state.fontSize = px;
  setState({ fontSize: px });
}
const fontSize = () => info.state.fontSize || 16;

/* ---------- input ---------- */

editor.addEventListener('input', schedule);
editor.addEventListener('blur', flush);
window.addEventListener('blur', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
editor.addEventListener('wheel', (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  setFont(fontSize() + (e.deltaY < 0 ? 1 : -1));
}, { passive: false });

$('toggle').addEventListener('click', () => setSidebar(!document.body.classList.contains('side')));
$('new').addEventListener('click', newNote);
$('folder').addEventListener('click', () => invoke('open_folder'));

let searchTimer = null;
search.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(refreshList, 120); });
search.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { search.value = ''; refreshList(); editor.focus(); }
  else if (e.key === 'Enter' && items[0]) openNote(items[0].name);
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  const ctrl = e.ctrlKey || e.metaKey;
  if (e.key === 'Tab' && !ctrl && e.target === editor) {
    e.preventDefault();
    document.execCommand('insertText', false, '\t');
  } else if (ctrl && k === 't') { e.preventDefault(); newNote(); }
  else if (ctrl && k === 'o') { e.preventDefault(); setSidebar(!document.body.classList.contains('side')); }
  else if (ctrl && k === 'f') { e.preventDefault(); setSidebar(true, true); }
  else if (ctrl && k === 's') { e.preventDefault(); flush(); }
  else if (ctrl && e.key === 'Tab') { e.preventDefault(); cycle(e.shiftKey ? -1 : 1); }
  else if (ctrl && (e.key === '=' || e.key === '+')) { e.preventDefault(); setFont(fontSize() + 1); }
  else if (ctrl && e.key === '-') { e.preventDefault(); setFont(fontSize() - 1); }
  else if (ctrl && e.key === '0') { e.preventDefault(); setFont(16); }
  else if (e.key === 'Escape' && document.body.classList.contains('side') && e.target !== search) setSidebar(false);
  // Browser shortcuts that make no sense in a notepad.
  else if (e.key === 'F5' || e.key === 'F3' || e.key === 'F7' || e.key === 'F12') e.preventDefault();
  else if (ctrl && ['r', 'p', 'u', 'g', 'j', 'l'].includes(k)) e.preventDefault();
  else if (ctrl && e.shiftKey && ['i', 'r', 'c', 'j'].includes(k)) e.preventDefault();
});

window.addEventListener('contextmenu', (e) => {
  if (e.target !== editor && e.target !== search) e.preventDefault();
});

/* ---------- start / quit ---------- */

T.event.listen('flush-and-quit', async () => {
  try {
    await flush();
    if (cur) await invoke('drop_if_empty', { name: cur });
  } finally {
    invoke('quit');
  }
});

async function start() {
  editor.placeholder = '';
  search.placeholder = I18N.search;
  $('new').title = I18N.newNote;
  $('toggle').title = I18N.list;
  $('folder').textContent = I18N.folder;

  info = await invoke('init');
  $('ver').textContent = 'v' + info.version;
  $('folder').title = info.dir;
  document.documentElement.style.setProperty('--size', fontSize() + 'px');
  if (info.state.sidebar) { document.body.classList.add('side'); refreshList(); }

  const last = info.state.lastNote;
  if (last && (await invoke('note_exists', { name: last }).catch(() => false))) await openNote(last);
  else await openNote(await invoke('create_note'));
  ready = true;
  invoke('ready');
}

start();
