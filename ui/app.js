'use strict';

const T = window.__TAURI__;
const invoke = T.core.invoke;

const LANG = (navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
const I18N = {
  ru: {
    search: 'Поиск', newNote: 'Новая заметка', list: 'Список заметок', settings: 'Настройки',
    empty: 'Пустая заметка', none: 'Ничего не найдено', del: 'В корзину',
    find: 'Найти', thisNote: 'В заметке', allNotes: 'Во всех', noMatches: 'Нет совпадений',
    today: 'Сегодня', yesterday: 'Вчера', week: 'Предыдущие 7 дней',
    sTitle: 'Настройки', sFolder: 'Папка заметок', sChange: 'Изменить…', sOpen: 'Открыть',
    sMove: 'Перенести существующие заметки', sView: 'Вид', sChars: 'Показывать число символов сверху',
    sSize: 'Размер текста', sFont: 'Шрифт', sFontPh: 'Системный', sFontFind: 'Найти шрифт', sUpd: 'Обновления', check: 'Проверить', checking: 'Проверяю…', upToDate: 'Установлена последняя версия', newVer: 'Доступна версия', install: 'Обновить', downloading: 'Скачиваю…', updFail: 'Не удалось проверить', sAuto: 'Проверять при запуске', sKeys: 'Горячие клавиши', sReset: 'Сбросить',
    pressKeys: 'Нажмите клавиши…', used: 'Уже занято', needMod: 'Нужен Ctrl или Alt', chars: 'симв.',
    a_newNote: 'Новая заметка', a_toggleList: 'Список заметок', a_find: 'Поиск в заметке',
    a_findAll: 'Поиск по всем заметкам', a_nextNote: 'Следующая заметка', a_prevNote: 'Предыдущая заметка', sTheme: 'Тема', tAuto: 'Авто', tLight: 'Светлая', tDark: 'Тёмная', select: 'Выбрать заметки', selAll: 'Выбрать все', delete: 'Удалить', cancel: 'Отмена', confirmText: 'Они будут перемещены в корзину Windows.', errDel: 'Не удалось удалить', a_pin: 'Поверх всех окон', pin: 'Поверх всех окон', unpin: 'Открепить',
    pickFolder: 'Папка для заметок',
  },
  en: {
    search: 'Search', newNote: 'New note', list: 'Notes', settings: 'Settings',
    empty: 'Empty note', none: 'Nothing found', del: 'Move to Recycle Bin',
    find: 'Find', thisNote: 'This note', allNotes: 'All notes', noMatches: 'No results',
    today: 'Today', yesterday: 'Yesterday', week: 'Previous 7 days',
    sTitle: 'Settings', sFolder: 'Notes folder', sChange: 'Change…', sOpen: 'Open',
    sMove: 'Move existing notes', sView: 'View', sChars: 'Show character count in the header',
    sSize: 'Text size', sFont: 'Font', sFontPh: 'System default', sFontFind: 'Find a font', sUpd: 'Updates', check: 'Check now', checking: 'Checking…', upToDate: 'You have the latest version', newVer: 'Version available:', install: 'Update', downloading: 'Downloading…', updFail: 'Could not check', sAuto: 'Check on startup', sKeys: 'Shortcuts', sReset: 'Reset',
    pressKeys: 'Press keys…', used: 'Already used', needMod: 'Needs Ctrl or Alt', chars: 'chars',
    a_newNote: 'New note', a_toggleList: 'Notes list', a_find: 'Find in note',
    a_findAll: 'Search all notes', a_nextNote: 'Next note', a_prevNote: 'Previous note', sTheme: 'Theme', tAuto: 'Auto', tLight: 'Light', tDark: 'Dark', select: 'Select notes', selAll: 'Select all', delete: 'Delete', cancel: 'Cancel', confirmText: 'They will be moved to the Recycle Bin.', errDel: 'Could not delete', a_pin: 'Keep on top', pin: 'Keep on top', unpin: 'Unpin',
    pickFolder: 'Notes folder',
  },
}[LANG];

// Shortcuts are stored as physical keys (KeyboardEvent.code), so they work on any layout.
const DEFAULT_KEYS = {
  newNote: 'Ctrl+KeyT',
  toggleList: 'Ctrl+KeyO',
  find: 'Ctrl+KeyF',
  findAll: 'Ctrl+Shift+KeyF',
  nextNote: 'Ctrl+Tab',
  prevNote: 'Ctrl+Shift+Tab',
  pin: 'Ctrl+KeyP',
};
const ACTIONS = Object.keys(DEFAULT_KEYS);
const FIXED_KEYS = ['Ctrl+KeyS', 'Ctrl+Comma', 'Ctrl+Equal', 'Ctrl+Minus', 'Ctrl+Digit0', 'Ctrl+NumpadAdd', 'Ctrl+NumpadSubtract'];

const selectedText = (n) => (LANG === 'ru' ? `Выбрано: ${n}` : `${n} selected`);
function deleteTitle(n) {
  if (LANG !== 'ru') return n === 1 ? 'Delete this note?' : `Delete ${n} notes?`;
  const m10 = n % 10, m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? 'заметку' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'заметки' : 'заметок';
  return n === 1 ? 'Удалить заметку?' : `Удалить ${n} ${word}?`;
}

const $ = (id) => document.getElementById(id);
const editor = $('editor'), listEl = $('list'), search = $('search');
const body = document.body;

let cur = null;
let dirty = false;
let timer = null;
let queue = Promise.resolve();
let info = { state: {} };
let items = [];
let animateNext = false;
let keys = { ...DEFAULT_KEYS };
let selecting = false;
const selected = new Set();
let lastPicked = null;
let confirmOpen = false;

const setState = (patch) => { Object.assign(info.state, patch); return invoke('set_state', { patch }); };
const sideOpen = () => body.classList.contains('side');

/* ---------- saving (silent) ---------- */

function persist() {
  if (!cur || !dirty) return queue;
  const name = cur, text = editor.value;
  dirty = false;
  queue = queue
    .then(() => invoke('save_note', { name, text }))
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

/* ---------- formatting ---------- */

const loc = navigator.language;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const DAY = 86400000;
const fmtTime = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit' });
const fmtDay = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' });
const fmtDayYear = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', year: 'numeric' });
const fmtMonth = new Intl.DateTimeFormat(loc, { month: 'long' });
const fmtMonthYear = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' });
const fmtFull = new Intl.DateTimeFormat(loc, { dateStyle: 'long', timeStyle: 'short' });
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

/** 842 -> "842", 1234 -> "1.2K", 61000 -> "61K", 1.3 million -> "1.3M" */
function compact(n) {
  const trim = (v) => String(Math.round(v * 10) / 10).replace(/\.0$/, '');
  if (n < 1000) return String(n);
  if (n < 10000) return trim(n / 1000) + 'K';
  if (n < 1e6) return Math.round(n / 1000) + 'K';
  return trim(n / 1e6) + 'M';
}

let charsFrame = 0;
function updateChars() {
  const el = $('chars');
  const on = !!info.state.showChars;
  el.hidden = !on;
  if (!on) return;
  cancelAnimationFrame(charsFrame);
  charsFrame = requestAnimationFrame(() => { el.textContent = `${compact(editor.value.length)} ${I18N.chars}`; });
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
  for (const n of [...selected]) if (!items.some((it) => it.name === n)) selected.delete(n);
  listEl.classList.toggle('anim', animateNext);
  animateNext = false;
  let group = null, idx = 0;
  const frag = document.createDocumentFragment();
  for (const it of items) {
    const g = groupOf(it.created);
    if (g !== group) {
      group = g;
      const h = document.createElement('div');
      h.className = 'group';
      h.textContent = g;
      h.style.setProperty('--i', Math.min(idx++, 12));
      frag.append(h);
    }
    const b = document.createElement('button');
    b.className = 'item' + (it.name === cur ? ' cur' : '') + (selected.has(it.name) ? ' sel' : '');
    b.dataset.name = it.name;
    b.style.setProperty('--i', Math.min(idx++, 12));
    const t = document.createElement('span');
    t.className = 't' + (it.preview ? '' : ' empty');
    t.textContent = it.preview || I18N.empty;
    const m = document.createElement('span');
    m.className = 'm';
    m.textContent = metaOf(it.created);
    const chk = document.createElement('span');
    chk.className = 'chk';
    b.append(chk, t, m);
    b.addEventListener('click', (e) => onItemClick(e, it.name));
    frag.append(b);
  }
  listEl.append(frag);
  const c = listEl.querySelector('.cur');
  if (c) c.scrollIntoView({ block: 'nearest' });
}

/* ---------- notes ---------- */

function swapAnim() {
  editor.classList.remove('swap');
  void editor.offsetWidth;
  editor.classList.add('swap');
}

// The header shows when the note was created, never when it was last edited.
async function showTitle(name) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ _](\d{2})-(\d{2})-(\d{2})/.exec(name);
  let ts = m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : null;
  if (ts == null) ts = await invoke('note_created', { name }).catch(() => Date.now());
  if (name === cur) $('title').textContent = fmtFull.format(new Date(ts));
}

async function openNote(name) {
  if (name === cur) { editor.focus(); return; }
  await flush();
  const prev = cur;
  cur = name;
  if (prev) invoke('drop_if_empty', { name: prev }).catch(() => {});
  editor.value = await invoke('read_note', { name });
  dirty = false;
  swapAnim();
  showTitle(name);
  updateChars();
  setState({ lastNote: name });
  editor.focus();
  editor.setSelectionRange(editor.value.length, editor.value.length);
  editor.scrollTop = editor.scrollHeight;
  if (sideOpen()) refreshList();
  if (findOpen) updateFind(false);
}

async function newNote() {
  if (cur && editor.value.trim() === '') { editor.focus(); return; }
  await openNote(await invoke('create_note'));
}

async function deleteNames(names) {
  try {
    if (names.includes(cur)) {
      clearTimeout(timer);
      dirty = false;
      await queue;
    }
    for (const n of names) await invoke('trash_note', { name: n });
  } catch (e) {
    toast(`${I18N.errDel}: ${e}`);
  }
  exitSelect();
  if (cur && names.includes(cur) && !(await invoke('note_exists', { name: cur }))) {
    cur = null;
    const rest = await invoke('list_notes', { query: '' });
    await openNote(rest.length ? rest[0].name : await invoke('create_note'));
  }
  refreshList();
}

/* ---------- selection ---------- */

function paintSelection() {
  for (const el of listEl.querySelectorAll('.item')) el.classList.toggle('sel', selected.has(el.dataset.name));
  $('selCount').textContent = selectedText(selected.size);
  $('selDel').disabled = selected.size === 0;
}

function enterSelect() {
  selecting = true;
  $('side').classList.add('selecting');
  $('selBtn').classList.add('on');
  paintSelection();
}

function exitSelect() {
  selecting = false;
  selected.clear();
  lastPicked = null;
  $('side').classList.remove('selecting');
  $('selBtn').classList.remove('on');
  paintSelection();
}

function onItemClick(e, name) {
  if (!selecting && !(e.ctrlKey || e.metaKey || e.shiftKey)) { openNote(name); return; }
  if (!selecting) enterSelect();
  if (e.shiftKey && lastPicked) {
    const a = items.findIndex((it) => it.name === lastPicked), b = items.findIndex((it) => it.name === name);
    if (a >= 0 && b >= 0) for (let i = Math.min(a, b); i <= Math.max(a, b); i++) selected.add(items[i].name);
  } else if (selected.has(name)) selected.delete(name);
  else selected.add(name);
  lastPicked = name;
  paintSelection();
}

async function deleteSelected() {
  const names = [...selected];
  if (!names.length) return;
  if (await confirmBox(deleteTitle(names.length), I18N.confirmText, I18N.delete)) await deleteNames(names);
}

function confirmBox(title, text, ok) {
  return new Promise((resolve) => {
    $('cTitle').textContent = title;
    $('cText').textContent = text;
    $('cYes').textContent = ok;
    $('cNo').textContent = I18N.cancel;
    const box = $('confirm');
    const done = (v) => {
      confirmOpen = false;
      box.classList.remove('open');
      box.setAttribute('aria-hidden', 'true');
      $('cYes').onclick = $('cNo').onclick = null;
      box.onmousedown = null;
      resolve(v);
    };
    $('cYes').onclick = () => done(true);
    $('cNo').onclick = () => done(false);
    box.onmousedown = (e) => { if (e.target === box) done(false); };
    confirmDone = done;
    confirmOpen = true;
    box.classList.add('open');
    box.setAttribute('aria-hidden', 'false');
    $('cNo').focus();
  });
}
let confirmDone = null;

let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 4000);
}

async function cycle(dir) {
  const all = await invoke('list_notes', { query: '' });
  if (all.length < 2) return;
  const i = all.findIndex((n) => n.name === cur);
  await openNote(all[(i + dir + all.length) % all.length].name);
}

/* ---------- theme ---------- */

function applyTheme(t, notify = true) {
  const root = document.documentElement;
  if (t === 'light' || t === 'dark') root.dataset.theme = t; else root.removeAttribute('data-theme');
  for (const b of document.querySelectorAll('#themeSeg button')) b.classList.toggle('on', b.dataset.theme === (t || 'auto'));
  if (notify) { setState({ theme: t }); invoke('set_theme', { theme: t }); }
}

/* ---------- pin on top ---------- */

function setPinned(on) {
  $('pin').classList.toggle('on', on);
  $('pin').title = on ? I18N.unpin : I18N.pin;
  setState({ pinned: on });
  invoke('set_pinned', { pinned: on });
}

/* ---------- sidebar ---------- */

function setSidebar(on, focusSearch = false) {
  body.classList.toggle('side', on);
  setState({ sidebar: on });
  if (on) {
    animateNext = true;
    refreshList();
    if (focusSearch) { search.focus(); search.select(); }
  } else {
    search.value = '';
    editor.focus();
    setTimeout(() => { if (!sideOpen()) listEl.textContent = ''; }, 260);
  }
}

/* ---------- text size / font ---------- */

const fontSize = () => info.state.fontSize || 16;

function applyFont() {
  const root = document.documentElement.style;
  root.setProperty('--size', fontSize() + 'px');
  const fam = (info.state.fontFamily || '').trim().replace(/["\\;{}]/g, '');
  if (fam) root.setProperty('--font', `"${fam}", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`);
  else root.removeProperty('--font');
}

function setFont(px) {
  px = Math.max(11, Math.min(36, Math.round(px)));
  setState({ fontSize: px });
  applyFont();
  $('sSize').value = px;
}

/* ---------- find in note ---------- */

const hl = $('hl'), q = $('q');
let findOpen = false, matches = [], mi = -1;

function renderHighlights() {
  hl.textContent = '';
  const needle = q.value;
  if (!findOpen || !needle) return;
  const text = editor.value;
  const frag = document.createDocumentFragment();
  let last = 0;
  matches.forEach((pos, i) => {
    frag.append(text.slice(last, pos));
    const m = document.createElement('mark');
    m.textContent = text.slice(pos, pos + needle.length);
    if (i === mi) m.className = 'cur';
    frag.append(m);
    last = pos + needle.length;
  });
  frag.append(text.slice(last) + '\n');
  hl.append(frag);
  hl.scrollTop = editor.scrollTop;
}

function updateFind(jump = true) {
  const needle = q.value.toLowerCase();
  matches = [];
  if (needle) {
    const hay = editor.value.toLowerCase();
    for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + needle.length)) matches.push(i);
  }
  if (!matches.length) mi = -1;
  else if (jump) {
    mi = matches.findIndex((p) => p >= editor.selectionStart);
    if (mi < 0) mi = 0;
  } else mi = Math.min(Math.max(mi, 0), matches.length - 1);
  $('count').textContent = !q.value ? '' : matches.length ? `${mi + 1} / ${matches.length}` : I18N.noMatches;
  renderHighlights();
  if (jump) revealCurrent();
}

function revealCurrent() {
  const m = hl.querySelector('mark.cur');
  if (!m) return;
  const top = m.offsetTop, h = editor.clientHeight;
  if (top < editor.scrollTop + 40 || top > editor.scrollTop + h - 60) {
    editor.scrollTo({ top: Math.max(0, top - h / 3), behavior: 'smooth' });
  }
}

function stepFind(dir) {
  if (!matches.length) return;
  mi = (mi + dir + matches.length) % matches.length;
  $('count').textContent = `${mi + 1} / ${matches.length}`;
  renderHighlights();
  revealCurrent();
}

function openFind() {
  const sel = editor.value.slice(editor.selectionStart, editor.selectionEnd);
  if (sel && !sel.includes('\n')) q.value = sel;
  findOpen = true;
  $('find').classList.add('open');
  $('find').setAttribute('aria-hidden', 'false');
  q.focus();
  q.select();
  updateFind();
}

function closeFind(focusEditor = true) {
  if (!findOpen) return;
  if (mi >= 0) editor.setSelectionRange(matches[mi], matches[mi] + q.value.length);
  findOpen = false;
  $('find').classList.remove('open');
  $('find').setAttribute('aria-hidden', 'true');
  renderHighlights();
  if (focusEditor) editor.focus({ preventScroll: true });
}

function findInAllNotes() {
  const text = q.value;
  closeFind(false);
  setSidebar(true);
  search.value = text;
  refreshList();
  search.focus();
  search.select();
}

q.addEventListener('input', () => updateFind());
q.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); stepFind(e.shiftKey ? -1 : 1); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFind(); }
});
$('prev').addEventListener('click', () => stepFind(-1));
$('next').addEventListener('click', () => stepFind(1));
$('fclose').addEventListener('click', () => closeFind());
$('scopeAll').addEventListener('click', findInAllNotes);
$('scopeNote').addEventListener('click', () => q.focus());
editor.addEventListener('scroll', () => { hl.scrollTop = editor.scrollTop; });

/* ---------- shortcuts ---------- */

function comboOf(e) {
  const m = [];
  if (e.ctrlKey || e.metaKey) m.push('Ctrl');
  if (e.altKey) m.push('Alt');
  if (e.shiftKey) m.push('Shift');
  return [...m, e.code].join('+');
}

const CODE_NAMES = { Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Space: 'Space', Escape: 'Esc' };
function pretty(combo) {
  return combo.split('+').map((p) => CODE_NAMES[p] || p.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ')).join(' + ');
}

const ACTION_FN = {
  newNote: () => newNote(),
  toggleList: () => setSidebar(!sideOpen()),
  find: () => openFind(),
  findAll: () => setSidebar(true, true),
  nextNote: () => cycle(1),
  prevNote: () => cycle(-1),
  pin: () => setPinned(!info.state.pinned),
};

window.addEventListener('keydown', (e) => {
  if (recording) return;
  if (e.key === 'Process' || e.isComposing) return;
  const combo = comboOf(e);

  if (confirmOpen) {
    if (e.key === 'Escape') { e.preventDefault(); confirmDone(false); }
    else if (e.key === 'Enter' && e.target.id !== 'cNo') { e.preventDefault(); confirmDone(true); }
    return;
  }
  if (settingsOpen) {
    if (e.key === 'Escape') { e.preventDefault(); closeSettings(); }
    return;
  }
  const action = ACTIONS.find((a) => keys[a] === combo);
  if (action) { e.preventDefault(); ACTION_FN[action](); return; }

  if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && e.target === editor) {
    e.preventDefault();
    document.execCommand('insertText', false, '\t');
  } else if (combo === 'Ctrl+KeyS') { e.preventDefault(); flush(); }
  else if (combo === 'Ctrl+Comma') { e.preventDefault(); openSettings(); }
  else if (combo === 'Ctrl+Equal' || combo === 'Ctrl+NumpadAdd' || combo === 'Ctrl+Shift+Equal') { e.preventDefault(); setFont(fontSize() + 1); }
  else if (combo === 'Ctrl+Minus' || combo === 'Ctrl+NumpadSubtract') { e.preventDefault(); setFont(fontSize() - 1); }
  else if (combo === 'Ctrl+Digit0') { e.preventDefault(); setFont(16); }
  else if (e.key === 'Escape' && findOpen) closeFind();
  else if (e.key === 'Escape' && selecting) exitSelect();
  else if (e.key === 'Delete' && selecting && e.target !== search) { e.preventDefault(); deleteSelected(); }
  else if (e.key === 'Escape' && sideOpen() && e.target !== search) setSidebar(false);
  // Browser shortcuts that make no sense in a notepad.
  else if (['F3', 'F5', 'F7', 'F12'].includes(e.code)) e.preventDefault();
  else if ((e.ctrlKey || e.metaKey) && ['KeyR', 'KeyP', 'KeyU', 'KeyG', 'KeyJ', 'KeyL', 'KeyH', 'KeyD'].includes(e.code)) e.preventDefault();
  else if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['KeyI', 'KeyR', 'KeyC', 'KeyJ'].includes(e.code)) e.preventDefault();
}, true);

/* ---------- settings ---------- */

let settingsOpen = false;
let recording = null;

function renderKeyRows() {
  const box = $('keyRows');
  box.textContent = '';
  for (const a of ACTIONS) {
    const row = document.createElement('div');
    row.className = 'krow';
    const label = document.createElement('span');
    label.textContent = I18N['a_' + a];
    const btn = document.createElement('button');
    btn.className = 'kbtn';
    btn.textContent = pretty(keys[a]);
    btn.addEventListener('click', () => startRecording(a, btn));
    row.append(label, btn);
    box.append(row);
  }
}

function startRecording(action, btn) {
  stopRecording();
  btn.classList.remove('bad');
  btn.classList.add('rec');
  btn.textContent = I18N.pressKeys;
  const onKey = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (['ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(e.code)) return;
    if (e.code === 'Escape') return stopRecording();
    const combo = comboOf(e);
    const hasMod = e.ctrlKey || e.metaKey || e.altKey;
    const isF = /^F\d+$/.test(e.code);
    const clash = ACTIONS.find((a) => a !== action && keys[a] === combo) || (FIXED_KEYS.includes(combo) ? 'fixed' : null);
    if (!hasMod && !isF) return flashBad(btn, I18N.needMod);
    if (clash) return flashBad(btn, I18N.used);
    keys[action] = combo;
    setState({ keys });
    stopRecording();
  };
  recording = { onKey };
  window.addEventListener('keydown', onKey, true);
}

function flashBad(btn, msg) {
  btn.classList.add('bad');
  btn.textContent = msg;
}

function stopRecording() {
  if (!recording) return;
  window.removeEventListener('keydown', recording.onKey, true);
  recording = null;
  renderKeyRows();
}

function openSettings() {
  if (settingsOpen) return;
  settingsOpen = true;
  closeFind(false);
  $('sPath').textContent = info.dir;
  $('sErr').textContent = '';
  $('sChars').checked = !!info.state.showChars;
  $('sSize').value = fontSize();
  $('fontBtn').textContent = info.state.fontFamily || I18N.sFontPh;
  $('fontPanel').classList.remove('open');
  $('sAuto').checked = info.state.autoUpdate !== false;
  renderUpdate();
  renderKeyRows();
  $('settings').classList.add('open');
  $('settings').setAttribute('aria-hidden', 'false');
}

function closeSettings() {
  stopRecording();
  settingsOpen = false;
  $('settings').classList.remove('open');
  $('settings').setAttribute('aria-hidden', 'true');
  editor.focus();
}

async function changeFolder() {
  $('sErr').textContent = '';
  const picked = await T.dialog.open({ directory: true, multiple: false, defaultPath: info.dir, title: I18N.pickFolder });
  if (!picked || picked === info.dir) return;
  try {
    await flush();
    info.dir = await invoke('set_notes_dir', { path: picked, moveExisting: $('sMove').checked });
    $('sPath').textContent = info.dir;
    // The open note may have moved: reopen the most recent one.
    cur = null;
    const all = await invoke('list_notes', { query: '' });
    await openNote(all.length ? all[0].name : await invoke('create_note'));
  } catch (e) {
    $('sErr').textContent = String(e);
  }
}

$('gear').addEventListener('click', openSettings);
$('sClose').addEventListener('click', closeSettings);
$('settings').addEventListener('mousedown', (e) => { if (e.target === $('settings')) closeSettings(); });
$('sChange').addEventListener('click', changeFolder);
$('sOpen').addEventListener('click', () => invoke('open_folder'));
$('sChars').addEventListener('change', (e) => { setState({ showChars: e.target.checked }); updateChars(); });
$('sSize').addEventListener('change', (e) => setFont(+e.target.value || 16));

/* ---------- font picker ---------- */

let fontNames = null;

function renderFonts() {
  const f = $('fontFilter').value.trim().toLowerCase();
  const cur = info.state.fontFamily || '';
  const list = $('fontList');
  list.textContent = '';
  const add = (label, value, family) => {
    const b = document.createElement('button');
    b.className = 'fopt' + (value === cur ? ' on' : '');
    b.textContent = label;
    if (family) b.style.fontFamily = `"${family}", sans-serif`;
    b.addEventListener('click', () => {
      setState({ fontFamily: value });
      applyFont();
      $('fontBtn').textContent = value || I18N.sFontPh;
      toggleFontPanel(false);
    });
    list.append(b);
  };
  if (!f) add(I18N.sFontPh, '', null);
  for (const n of fontNames) if (!f || n.toLowerCase().includes(f)) add(n, n, n.replace(/["\\]/g, ''));
}

async function toggleFontPanel(on = !$('fontPanel').classList.contains('open')) {
  $('fontPanel').classList.toggle('open', on);
  if (!on) return;
  if (!fontNames) fontNames = await invoke('list_fonts');
  renderFonts();
  $('fontFilter').focus();
  const c = $('fontList').querySelector('.on');
  if (c) c.scrollIntoView({ block: 'center' });
}

$('fontBtn').addEventListener('click', () => toggleFontPanel());
$('fontFilter').addEventListener('input', renderFonts);

/* ---------- updates ---------- */

let upd = null;

function renderUpdate() {
  $('updText').textContent = upd ? (upd.available ? `${I18N.newVer} ${upd.latest}` : `${I18N.upToDate} (v${upd.current})`) : `Drafter v${info.version}`;
  $('updBtn').textContent = upd && upd.available ? I18N.install : I18N.check;
  $('gear').classList.toggle('dot', !!(upd && upd.available));
}

async function checkUpdate(manual) {
  const btn = $('updBtn');
  if (manual) { btn.disabled = true; $('updText').textContent = I18N.checking; }
  try {
    upd = await invoke('check_update');
    renderUpdate();
  } catch (e) {
    if (manual) $('updText').textContent = I18N.updFail;
  } finally {
    btn.disabled = false;
  }
}

async function installUpdate() {
  $('updBtn').disabled = true;
  $('updText').textContent = I18N.downloading;
  await flush();
  try {
    await invoke('install_update', { url: upd.url });
  } catch (e) {
    $('updText').textContent = `${I18N.updFail}: ${e}`;
    $('updBtn').disabled = false;
  }
}

$('updBtn').addEventListener('click', () => (upd && upd.available ? installUpdate() : checkUpdate(true)));
$('sAuto').addEventListener('change', (e) => setState({ autoUpdate: e.target.checked }));

$('sKeysReset').addEventListener('click', () => { keys = { ...DEFAULT_KEYS }; setState({ keys }); renderKeyRows(); });

/* ---------- input ---------- */

editor.addEventListener('input', () => { schedule(); updateChars(); if (findOpen) updateFind(false); });
editor.addEventListener('blur', flush);
window.addEventListener('blur', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
editor.addEventListener('wheel', (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  setFont(fontSize() + (e.deltaY < 0 ? 1 : -1));
}, { passive: false });

$('toggle').addEventListener('click', () => setSidebar(!sideOpen()));
$('new').addEventListener('click', newNote);
$('selBtn').addEventListener('click', () => (selecting ? exitSelect() : enterSelect()));
$('selCancel').addEventListener('click', exitSelect);
$('selAll').addEventListener('click', () => { items.forEach((it) => selected.add(it.name)); paintSelection(); });
$('selDel').addEventListener('click', deleteSelected);
for (const b of document.querySelectorAll('#themeSeg button')) b.addEventListener('click', () => applyTheme(b.dataset.theme));
$('pin').addEventListener('click', () => setPinned(!info.state.pinned));

let searchTimer = null;
search.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(refreshList, 120); });
search.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { search.value = ''; refreshList(); editor.focus(); }
  else if (e.key === 'Enter' && items[0]) openNote(items[0].name);
});

window.addEventListener('contextmenu', (e) => {
  if (e.target !== editor && e.target !== search && !(e.target instanceof HTMLInputElement)) e.preventDefault();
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
  search.placeholder = I18N.search;
  q.placeholder = I18N.find;
  $('new').title = `${I18N.newNote}`;
  $('toggle').title = I18N.list;
  $('gear').title = I18N.settings;
  $('scopeNote').textContent = I18N.thisNote;
  $('scopeAll').textContent = I18N.allNotes;
  $('sTitle').textContent = I18N.sTitle;
  $('sFolder').textContent = I18N.sFolder;
  $('sChange').textContent = I18N.sChange;
  $('sOpen').textContent = I18N.sOpen;
  $('sMoveLbl').textContent = I18N.sMove;
  $('sView').textContent = I18N.sView;
  $('sCharsLbl').textContent = I18N.sChars;
  $('sSizeLbl').textContent = I18N.sSize;
  $('sFontLbl').textContent = I18N.sFont;
  $('fontFilter').placeholder = I18N.sFontFind;
  $('sUpd').textContent = I18N.sUpd;
  $('sThemeLbl').textContent = I18N.sTheme;
  document.querySelector('#themeSeg [data-theme=auto]').textContent = I18N.tAuto;
  document.querySelector('#themeSeg [data-theme=light]').textContent = I18N.tLight;
  document.querySelector('#themeSeg [data-theme=dark]').textContent = I18N.tDark;
  $('selBtn').title = I18N.select;
  $('selAll').title = I18N.selAll;
  $('selDel').title = I18N.delete;
  $('selCancel').title = I18N.cancel;
  $('sAutoLbl').textContent = I18N.sAuto;
  $('sKeys').textContent = I18N.sKeys;
  $('sKeysReset').textContent = I18N.sReset;

  info = await invoke('init');
  keys = { ...DEFAULT_KEYS, ...(info.state.keys || {}) };
  applyFont();
  applyTheme(info.state.theme || 'auto', false);
  updateChars();
  if (info.state.pinned) setPinned(true); else $('pin').title = I18N.pin;
  if (info.state.sidebar) { body.classList.add('side'); refreshList(); }
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.remove('no-anim')));

  const last = info.state.lastNote;
  if (last && (await invoke('note_exists', { name: last }).catch(() => false))) await openNote(last);
  else await openNote(await invoke('create_note'));
  invoke('ready');
  if (info.state.autoUpdate !== false) setTimeout(() => checkUpdate(false), 4000);
}

start();
