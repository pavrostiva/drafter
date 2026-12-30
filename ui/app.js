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
    sView: 'Вид', sChars: 'Показывать число символов сверху', sSel: 'Показывать число выделенных символов', chars2: 'симв.',
    sSize: 'Размер текста', sFont: 'Шрифт', sFontPh: 'Системный', sFontFind: 'Найти шрифт', sUpd: 'Обновления', check: 'Проверить', checking: 'Проверяю…', upToDate: 'Установлена последняя версия', newVer: 'Доступна версия', install: 'Обновить', downloading: 'Скачиваю…', updFail: 'Не удалось проверить', sAuto: 'Предлагать обновление при запуске', updAsk: 'Обновление займёт несколько секунд. Заметки сохранятся, приложение перезапустится само.', later: 'Позже', sBullet: 'Ставить пробел после маркера списка', sKeys: 'Горячие клавиши', sReset: 'Сбросить',
    pressKeys: 'Нажмите клавиши…', used: 'Уже занято', needMod: 'Нужен Ctrl или Alt', chars: 'симв.',
    a_newNote: 'Новая заметка', a_toggleList: 'Список заметок', a_find: 'Поиск в заметке',
    a_findAll: 'Поиск по всем заметкам', a_nextNote: 'Более новая заметка', a_prevNote: 'Более старая заметка', sTheme: 'Тема', sSort: 'Порядок заметок', sortCreated: 'По созданию', sortModified: 'По изменению', sHeader: 'Шапка', sShTitle: 'Дата заметки', sShToggle: 'Кнопка списка заметок', sShMode: 'Кнопка режима чтения', sShPin: 'Кнопка «поверх окон»', sShNew: 'Кнопка новой заметки', tGeneral: 'Общие', tHelp: 'Справка', helpIntro: 'Текст сразу выглядит оформленным, а в файле остаётся обычная разметка Markdown. Знаки разметки видны только на строке, где стоит курсор. Строку с разделителем стрелками не раскрывает, она открывается кликом мышью.', helpOutro: 'Вставка из Word и PowerPoint даёт простой текст. Ctrl+Shift+V вставляет любой текст без оформления. Страницы из веба превращаются в разметку, если включено в настройках.', tEditor: 'Редактор', tKeys: 'Клавиши', sText: 'Текст', a_read: 'Режим чтения', a_settings: 'Настройки', a_bold: 'Жирный', a_italic: 'Курсив', a_strike: 'Зачёркнутый', sShGear: 'Кнопка настроек', readOn: 'Режим чтения', readOff: 'Вернуться к редактированию', sMd: 'Вставлять страницы из веба как Markdown', sImg: 'Картинки', imgNone: 'Картинок нет', imgClean: 'Удалить неиспользуемые', imgClean0: 'Нечего удалять', copyImg: 'Копировать картинку', showFolder: 'Показать в папке', ctxSelect: 'Выбрать', ctxDelete: 'Удалить…', copyCode: 'Копировать', copied: 'Готово', errImg: 'Не удалось сохранить картинку', copiedImg: 'Картинка скопирована', errCopy: 'Не удалось скопировать картинку', cleanTitle: 'Удалить неиспользуемые картинки?', cleaned: 'Удалено картинок:', tAuto: 'Авто', tLight: 'Светлая', tDark: 'Тёмная', select: 'Выбрать заметки', selAll: 'Выбрать все', delete: 'Удалить', cancel: 'Отмена', confirmText: 'Они будут перемещены в корзину Windows.', errDel: 'Не удалось удалить', a_pin: 'Поверх всех окон', pin: 'Поверх всех окон', unpin: 'Открепить',
    pickFolder: 'Папка для заметок',
  },
  en: {
    search: 'Search', newNote: 'New note', list: 'Notes', settings: 'Settings',
    empty: 'Empty note', none: 'Nothing found', del: 'Move to Recycle Bin',
    find: 'Find', thisNote: 'This note', allNotes: 'All notes', noMatches: 'No results',
    today: 'Today', yesterday: 'Yesterday', week: 'Previous 7 days',
    sTitle: 'Settings', sFolder: 'Notes folder', sChange: 'Change…', sOpen: 'Open',
    sView: 'View', sChars: 'Show character count in the header', sSel: 'Show the number of selected characters', chars2: 'chars',
    sSize: 'Text size', sFont: 'Font', sFontPh: 'System default', sFontFind: 'Find a font', sUpd: 'Updates', check: 'Check now', checking: 'Checking…', upToDate: 'You have the latest version', newVer: 'Version available:', install: 'Update', downloading: 'Downloading…', updFail: 'Could not check', sAuto: 'Offer updates at startup', updAsk: 'The update takes a few seconds. Your notes are saved and the app restarts by itself.', later: 'Later', sBullet: 'Add a space after a list marker', sKeys: 'Shortcuts', sReset: 'Reset',
    pressKeys: 'Press keys…', used: 'Already used', needMod: 'Needs Ctrl or Alt', chars: 'chars',
    a_newNote: 'New note', a_toggleList: 'Notes list', a_find: 'Find in note',
    a_findAll: 'Search all notes', a_nextNote: 'Newer note', a_prevNote: 'Older note', sTheme: 'Theme', sSort: 'Note order', sortCreated: 'Created', sortModified: 'Modified', sHeader: 'Header', sShTitle: 'Note date', sShToggle: 'Notes list button', sShMode: 'Reading mode button', sShPin: 'Keep on top button', sShNew: 'New note button', tGeneral: 'General', tHelp: 'Help', helpIntro: 'Text looks formatted right away, while the file keeps plain Markdown. The marks show only on the line where the caret is. A divider line is not opened by the arrow keys, click it with the mouse to edit.', helpOutro: 'Pasting from Word or PowerPoint gives plain text. Ctrl+Shift+V pastes any text without formatting. Web pages are converted to Markdown if that is enabled in settings.', tEditor: 'Editor', tKeys: 'Shortcuts', sText: 'Text', a_read: 'Reading mode', a_settings: 'Settings', a_bold: 'Bold', a_italic: 'Italic', a_strike: 'Strikethrough', sShGear: 'Settings button', readOn: 'Reading mode', readOff: 'Back to editing', sMd: 'Paste web pages as Markdown', sImg: 'Images', imgNone: 'No images', imgClean: 'Remove unused', imgClean0: 'Nothing to remove', copyImg: 'Copy image', showFolder: 'Show in folder', ctxSelect: 'Select', ctxDelete: 'Delete…', copyCode: 'Copy', copied: 'Done', errImg: 'Could not save the image', copiedImg: 'Image copied', errCopy: 'Could not copy the image', cleanTitle: 'Remove unused images?', cleaned: 'Images removed:', tAuto: 'Auto', tLight: 'Light', tDark: 'Dark', select: 'Select notes', selAll: 'Select all', delete: 'Delete', cancel: 'Cancel', confirmText: 'They will be moved to the Recycle Bin.', errDel: 'Could not delete', a_pin: 'Keep on top', pin: 'Keep on top', unpin: 'Unpin',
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
  read: 'Ctrl+KeyE',
  settings: 'Ctrl+Comma',
  bold: 'Ctrl+KeyB',
  italic: 'Ctrl+KeyI',
  strike: 'Ctrl+Shift+KeyX',
};
const ACTIONS = Object.keys(DEFAULT_KEYS);
const FIXED_KEYS = ['Ctrl+KeyS', 'Ctrl+Equal', 'Ctrl+Minus', 'Ctrl+Digit0', 'Ctrl+NumpadAdd', 'Ctrl+NumpadSubtract'];

const selectedText = (n) => (LANG === 'ru' ? `Выбрано: ${n}` : `${n} selected`);
function deleteTitle(n) {
  if (LANG !== 'ru') return n === 1 ? 'Delete this note?' : `Delete ${n} notes?`;
  const m10 = n % 10, m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? 'заметку' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'заметки' : 'заметок';
  return n === 1 ? 'Удалить заметку?' : `Удалить ${n} ${word}?`;
}

const $ = (id) => document.getElementById(id);
const editorEl = $('editor'), listEl = $('list'), search = $('search');
const inEditor = (t) => !!t && editorEl.contains(t);
let pickedImage = null;
const editor = DrafterEditor.create(editorEl, {
  resolveImage: (src) => { const path = resolveAsset(src); return path ? { path, url: assetUrl(path) } : null; },
  picked: () => pickedImage,
  pick: (path, el) => {
    pickedImage = path;
    for (const i of editorEl.querySelectorAll('.cm-img.picked')) i.classList.remove('picked');
    el.classList.add('picked');
  },
  onSelection: (n) => showSelCount(n),
  autoBullet: () => info.state.autoBullet !== false,
  openUrl: (url) => invoke('open_url', { url }).catch(() => {}),
});
const body = document.body;

// F12: caret diagnostics. Click the box to copy its text.
let diagEl = null, diagTimer = 0;
function diagText() {
  const v = editor.view, r = (el) => { const b = el.getBoundingClientRect(); return `${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
  const sel = getSelection();
  const nat = sel.rangeCount ? sel.getRangeAt(0).getClientRects()[0] : null;
  const lines = [
    `ranges=${v.state.selection.ranges.map((x) => x.anchor + '-' + x.head).join(' ')} len=${v.state.doc.length} focus=${v.hasFocus}`,
    `drawn cursors=${[...document.querySelectorAll('.cm-cursor')].map(r).join(' | ') || 'none'}`,
    `cursor layers=${document.querySelectorAll('.cm-cursorLayer').length} editors=${document.querySelectorAll('.cm-editor').length}`,
    `native=${nat ? Math.round(nat.left) + ',' + Math.round(nat.top) : 'none'} caret-color=${getComputedStyle(v.contentDOM).caretColor}`,
    `content=${r(v.contentDOM)} scroller=${r(v.scrollDOM)} dpr=${devicePixelRatio} zoom=${getComputedStyle(document.body).zoom}`,
  ];
  return lines.join('\n');
}
function toggleDiag() {
  if (diagEl) { clearInterval(diagTimer); diagEl.remove(); diagEl = null; return; }
  diagEl = document.createElement('pre');
  diagEl.style.cssText = 'position:fixed;left:4px;right:4px;bottom:4px;margin:0;padding:6px 8px;z-index:99;background:#000d;color:#9f9;font:10px/1.35 monospace;white-space:pre-wrap;border-radius:8px';
  diagEl.addEventListener('mousedown', (e) => e.preventDefault());
  diagEl.addEventListener('click', () => navigator.clipboard && navigator.clipboard.writeText(diagEl.textContent).catch(() => {}));
  document.body.appendChild(diagEl);
  diagTimer = setInterval(() => { diagEl.textContent = diagText(); }, 250);
}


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
    .then(() => listSoon())
    .catch((e) => { dirty = true; console.error(e); });
  return queue;
}

// While the sidebar is open its list follows what is being typed (a new note appears as soon as it has text).
let listTimer = 0;
function listSoon() {
  if (!sideOpen() || selecting) return;
  clearTimeout(listTimer);
  listTimer = setTimeout(async () => {
    const top = listEl.scrollTop;
    await refreshList();
    listEl.scrollTop = top;
  }, 500);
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
const fmtTime = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fmtDay = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' });
const fmtDayYear = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', year: 'numeric' });
const fmtMonth = new Intl.DateTimeFormat(loc, { month: 'long' });
const fmtMonthYear = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' });
const fmtFull = new Intl.DateTimeFormat(loc, { dateStyle: 'long', timeStyle: 'short', hourCycle: 'h23' });
// The date in the header gets shorter step by step when the window is narrow.
const TITLE_FORMATS = [
  fmtFull,
  new Intl.DateTimeFormat(loc, { dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' }),
  new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  new Intl.DateTimeFormat(loc, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
];
let titleTs = null;
function fitTitle() {
  const el = $('title');
  if (titleTs == null || getComputedStyle(el).display === 'none') return;
  for (const f of TITLE_FORMATS) {
    el.textContent = f.format(new Date(titleTs));
    if (el.scrollWidth <= el.clientWidth) break;
  }
}
new ResizeObserver(fitTitle).observe($('title'));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Notes are ordered and dated by creation time unless the user picks the modified time in settings.
const byModified = () => info.state.sortBy === 'modified';
const timeOf = (n) => (byModified() ? n.mtime : n.created);
async function fetchNotes(query) {
  const list = await invoke('list_notes', { query });
  return byModified() ? list.sort((a, b) => b.mtime - a.mtime) : list;
}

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
// A small badge in the bottom right corner shows how many characters are selected.
let selTimer = 0;
function showSelCount(n) {
  const el = $('selcount');
  const on = n > 0 && info && info.state.showSel !== false;
  clearTimeout(selTimer);
  if (!on) { el.classList.remove('on'); return; }
  el.textContent = `${compact(n)} ${I18N.chars2}`;
  el.classList.add('on');
}

function updateChars() {
  const el = $('chars');
  const on = !!info.state.showChars;
  el.hidden = !on;
  if (!on) return;
  cancelAnimationFrame(charsFrame);
  charsFrame = requestAnimationFrame(() => { el.textContent = `${compact(editor.length)} ${I18N.chars}`; });
}

/* ---------- list ---------- */

async function refreshList() {
  const q = search.value;
  if (q !== lastQuery) { lastQuery = q; listLimit = BATCH; listEl.scrollTop = 0; }
  items = await fetchNotes(q);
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
  // Only the first batch is drawn; older notes are added while the list is scrolled down.
  const at = items.findIndex((it) => it.name === cur);
  listLimit = Math.max(listLimit, BATCH, at + 12);
  listDrawn = { count: 0, group: null, idx: 0 };
  drawItems();
  const c = listEl.querySelector('.cur');
  if (c) c.scrollIntoView({ block: 'nearest' });
}

let lastQuery = '';
const BATCH = 40;
let listLimit = BATCH;
let listDrawn = { count: 0, group: null, idx: 0 };

function drawItems() {
  const end = Math.min(items.length, listLimit);
  if (listDrawn.count >= end) return;
  const frag = document.createDocumentFragment();
  let { group, idx } = listDrawn;
  for (let i = listDrawn.count; i < end; i++) {
    const it = items[i];
    const g = groupOf(timeOf(it));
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
    m.textContent = metaOf(timeOf(it));
    const chk = document.createElement('span');
    chk.className = 'chk';
    b.append(chk, t, m);
    b.addEventListener('click', (e) => onItemClick(e, it.name));
    frag.append(b);
  }
  listDrawn = { count: end, group, idx };
  listEl.append(frag);
}

listEl.addEventListener('scroll', () => {
  if (listDrawn.count < items.length && listEl.scrollTop + listEl.clientHeight > listEl.scrollHeight - 400) {
    listLimit = listDrawn.count + BATCH;
    drawItems();
  }
}, { passive: true });

/* ---------- notes ---------- */

function swapAnim() {
  editorEl.classList.remove('swap');
  void editorEl.offsetWidth;
  editorEl.classList.add('swap');
}

// The header shows when the note was created, never when it was last edited.
async function showTitle(fullName) {
  const name = fullName.split('/').pop();
  const m = /^(\d{4})-(\d{2})-(\d{2})[ _](\d{2})-(\d{2})-(\d{2})/.exec(name);
  let ts = m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : null;
  if (ts == null) ts = await invoke('note_created', { name: fullName }).catch(() => Date.now());
  if (fullName === cur) { titleTs = ts; fitTitle(); }
}

/* ---------- reading position of every note ---------- */

// Where each note was scrolled to and where its caret was, so coming back lands in the same place.
const positions = new Map();
let posTimer = 0;

function rememberPos() {
  if (!cur) return;
  const v = editor.view;
  positions.delete(cur);
  positions.set(cur, { top: Math.round(v.scrollDOM.scrollTop), head: v.state.selection.main.head });
  while (positions.size > 200) positions.delete(positions.keys().next().value);
}

function savePositions() {
  rememberPos();
  setState({ pos: Object.fromEntries(positions) });
}

function restorePos(name) {
  const p = positions.get(name);
  const v = editor.view;
  if (!p || p.head > v.state.doc.length) { editor.toEnd(); return; }
  v.dispatch({ selection: { anchor: p.head } });
  const apply = () => { v.scrollDOM.scrollTop = p.top; };
  apply();
  requestAnimationFrame(apply);
  setTimeout(apply, 120);
}

editor.addEventListener('scroll', () => {
  clearTimeout(posTimer);
  posTimer = setTimeout(savePositions, 1500);
});
window.addEventListener('blur', () => { if (cur) savePositions(); });

async function openNote(name) {
  if (name === cur) { editor.focus(); return; }
  await flush();
  savePositions();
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
  restorePos(name);
  if (sideOpen()) refreshList();
  if (findOpen) updateFind(false);
  if (body.classList.contains('reading')) renderReader();
}

async function newNote() {
  if (cur && editor.value.trim() === '') { setReading(false); editor.focus(); return; }
  setReading(false);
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
    const rest = await fetchNotes('');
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

function confirmBox(title, text, ok, { cancel = I18N.cancel, danger = true } = {}) {
  return new Promise((resolve) => {
    $('cYes').classList.toggle('danger', danger);
    $('cTitle').textContent = title;
    $('cText').textContent = text;
    $('cYes').textContent = ok;
    $('cNo').textContent = cancel;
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
  const all = await fetchNotes('');
  if (all.length < 2) return;
  const i = all.findIndex((n) => n.name === cur);
  await openNote(all[(i + dir + all.length) % all.length].name);
}

/* ---------- note switcher (hold Ctrl, press Tab) ---------- */

const fmtLong = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long' });
const fmtLongYear = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric' });
const fmtClock = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fmtClockSec = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
let sw = null; // { list, idx, labels, loading, released }

// "25 December · 01:53"; seconds are added only when two notes share the same minute.
function switchLabels(list) {
  const minute = (t) => Math.floor(t / 60000);
  const count = new Map();
  for (const n of list) count.set(minute(timeOf(n)), (count.get(minute(timeOf(n))) || 0) + 1);
  const year = new Date().getFullYear();
  return list.map((n) => {
    const d = new Date(timeOf(n));
    const day = (d.getFullYear() === year ? fmtLong : fmtLongYear).format(d);
    const time = (count.get(minute(timeOf(n))) > 1 ? fmtClockSec : fmtClock).format(d);
    return `${day} · ${time}`;
  });
}

function paintSwitcher() {
  const box = $('switch');
  const { list, idx, labels } = sw;
  // Show as many rows as fit the window, always an odd number so the selection stays centered.
  const fit = Math.floor((innerHeight - 70) / 58);
  const SHOW = Math.max(1, Math.min(7, fit % 2 ? fit : fit - 1, list.length));
  let from = Math.max(0, Math.min(idx - Math.floor(SHOW / 2), list.length - SHOW));
  const to = Math.min(list.length, from + SHOW);
  box.textContent = '';
  const note = (text) => { const m = document.createElement('div'); m.className = 'more'; m.textContent = text; box.append(m); };
  if (from > 0) note('···');
  for (let i = from; i < to; i++) {
    const row = document.createElement('div');
    row.className = 'row' + (i === idx ? ' sel' : '') + (list[i].name === cur ? ' now' : '') + (i === 0 ? ' newest' : '') + (i === list.length - 1 ? ' oldest' : '');
    const dot = document.createElement('span'); dot.className = 'dot';
    const when = document.createElement('div'); when.className = 'when'; when.textContent = labels[i];
    const what = document.createElement('div'); what.className = 'what'; what.textContent = list[i].preview || I18N.empty;
    row.append(dot, when, what);
    box.append(row);
  }
  if (to < list.length) note('···');
  box.classList.add('open');
  box.setAttribute('aria-hidden', 'false');
}

async function switchStep(dir) {
  const needsHold = /^(Ctrl|Alt)\+/.test(keys.nextNote) || /^(Ctrl|Alt)\+/.test(keys.prevNote);
  if (!needsHold) return cycle(dir);
  if (sw) {
    if (!sw.loading) { sw.idx = (sw.idx + dir + sw.list.length) % sw.list.length; paintSwitcher(); }
    return;
  }
  sw = { loading: true, released: false, list: [], idx: 0, labels: [] };
  const mine = sw;
  const list = await fetchNotes('');
  if (sw !== mine) return;
  if (list.length < 2) { sw = null; return; }
  sw.list = list;
  sw.labels = switchLabels(list);
  const at = Math.max(0, list.findIndex((n) => n.name === cur));
  sw.idx = (at + dir + list.length) % list.length;
  sw.loading = false;
  if (sw.released) { commitSwitch(); return; }
  paintSwitcher();
}

function closeSwitcher() {
  sw = null;
  $('switch').classList.remove('open');
  $('switch').setAttribute('aria-hidden', 'true');
}

function commitSwitch() {
  if (!sw) return;
  if (sw.loading) { sw.released = true; return; }
  const target = sw.list[sw.idx];
  closeSwitcher();
  if (target && target.name !== cur) openNote(target.name);
}

window.addEventListener('keyup', (e) => { if (sw && (e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta')) commitSwitch(); }, true);
window.addEventListener('blur', () => { if (sw) closeSwitcher(); });
window.addEventListener('keydown', (e) => {
  if (!sw) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSwitcher(); }
  else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !sw.loading) {
    e.preventDefault(); e.stopPropagation();
    sw.idx = (sw.idx + (e.key === 'ArrowDown' ? 1 : -1) + sw.list.length) % sw.list.length;
    paintSwitcher();
  }
}, true);

/* ---------- theme ---------- */

function applyTheme(t, notify = true) {
  const root = document.documentElement;
  if (t === 'light' || t === 'dark') root.dataset.theme = t; else root.removeAttribute('data-theme');
  for (const b of document.querySelectorAll('#themeSeg button')) b.classList.toggle('on', b.dataset.theme === (t || 'auto'));
  if (notify) { setState({ theme: t }); invoke('set_theme', { theme: t }); }
}

/* ---------- lazy scripts, reading mode ---------- */

const loaded = {};
const loadScript = (src) => (loaded[src] ||= new Promise((resolve, reject) => {
  const el = document.createElement('script');
  el.src = src;
  el.onload = resolve;
  el.onerror = () => reject(new Error('could not load ' + src));
  document.head.append(el);
}));

const dirOf = (name) => (name.includes('/') ? name.slice(0, name.lastIndexOf('/')) : '');

function resolveAsset(src) {
  if (!src || /^[a-z][a-z0-9+.-]*:/i.test(src) || src.startsWith('//')) return null;
  let rel;
  try { rel = decodeURI(src); } catch { return null; }
  const parts = [...(dirOf(cur) ? dirOf(cur).split('/') : []), ...rel.split('/')];
  const out = [];
  for (const p of parts) {
    if (p === '' || p === '.') continue;
    if (p === '..') { if (!out.length) return null; out.pop(); } else out.push(p);
  }
  return out.join('/');
}

const assetUrl = (path) => T.core.convertFileSrc(path, 'drafter');

async function renderReader() {
  const el = $('reader');
  const name = cur, text = editor.value;
  if (/\.txt$/i.test(name)) {
    el.className = 'reader plain';
    el.textContent = text;
    return;
  }
  try {
    await Promise.all([loadScript('vendor/marked.js'), loadScript('vendor/purify.min.js')]);
  } catch (e) {
    el.className = 'reader plain';
    el.textContent = text;
    return;
  }
  if (name !== cur) return;
  el.className = 'reader';
  el.innerHTML = DOMPurify.sanitize(marked.parse(text, { gfm: true, breaks: true }));
  for (const img of el.querySelectorAll('img')) {
    const path = resolveAsset(img.getAttribute('src'));
    if (path) { img.dataset.path = path; img.src = assetUrl(path); }
  }
  for (const pre of el.querySelectorAll('pre')) {
    const b = document.createElement('button');
    b.className = 'copybtn';
    b.textContent = I18N.copyCode;
    b.addEventListener('click', async () => {
      await navigator.clipboard.writeText((pre.querySelector('code') || pre).textContent.replace(/\n$/, ''));
      b.textContent = I18N.copied;
      setTimeout(() => (b.textContent = I18N.copyCode), 1200);
    });
    pre.append(b);
  }
}

async function setReading(on) {
  if (on === body.classList.contains('reading')) return;
  if (on) { closeFind(false); await flush(); await renderReader(); }
  body.classList.toggle('reading', on);
  $('mode').classList.toggle('on', on);
  $('mode').title = on ? I18N.readOff : I18N.readOn;
  setState({ reading: on });
  if (!on) editor.focus();
}

$('mode').addEventListener('click', () => setReading(!body.classList.contains('reading')));
$('reader').addEventListener('click', (e) => {
  for (const el of $('reader').querySelectorAll('img.picked')) el.classList.remove('picked');
  if (e.target.tagName === 'IMG') e.target.classList.add('picked');
  const a = e.target.closest('a[href]');
  if (!a) return;
  e.preventDefault();
  invoke('open_url', { url: a.getAttribute('href') }).catch(() => {});
});

/* ---------- context menu ---------- */

const ctx = $('ctx');

function showCtx(x, y, entries) {
  ctx.textContent = '';
  for (const [label, fn, danger] of entries) {
    const b = document.createElement('button');
    b.textContent = label;
    if (danger) b.className = 'danger';
    b.addEventListener('click', () => { hideCtx(); fn(); });
    ctx.append(b);
  }
  ctx.classList.add('open');
  const r = ctx.getBoundingClientRect();
  ctx.style.left = Math.max(6, Math.min(x, innerWidth - r.width - 6)) + 'px';
  ctx.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 6)) + 'px';
}

function hideCtx() { ctx.classList.remove('open'); }
window.addEventListener('mousedown', (e) => { if (!ctx.contains(e.target)) hideCtx(); }, true);
window.addEventListener('blur', hideCtx);
window.addEventListener('resize', hideCtx);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideCtx(); }, true);

async function copyImage(path) {
  try {
    await invoke('copy_image', { path });
    toast(I18N.copiedImg);
    return;
  } catch { /* fall back to the browser clipboard */ }
  try {
    const blob = await (await fetch(assetUrl(path))).blob();
    let source, cleanup = () => {};
    try {
      source = await createImageBitmap(blob);
    } catch {
      // SVG and a few other formats: decode through an <img> instead.
      const url = URL.createObjectURL(blob);
      source = new Image();
      await new Promise((res, rej) => { source.onload = res; source.onerror = () => rej(new Error('unsupported image')); source.src = url; });
      cleanup = () => URL.revokeObjectURL(url);
    }
    const canvas = document.createElement('canvas');
    canvas.width = source.naturalWidth || source.width || 1;
    canvas.height = source.naturalHeight || source.height || 1;
    canvas.getContext('2d').drawImage(source, 0, 0);
    cleanup();
    const png = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    toast(I18N.copiedImg);
  } catch (e) {
    toast(`${I18N.errCopy}: ${e && e.message ? e.message : e}`);
  }
}

function imageOnCaretLine() {
  const text = editor.value, pos = editor.selectionStart;
  const start = text.lastIndexOf('\n', pos - 1) + 1;
  let end = text.indexOf('\n', pos);
  if (end < 0) end = text.length;
  const m = /!\[[^\]]*\]\(([^)\s]+)\)/.exec(text.slice(start, end));
  return m ? resolveAsset(m[1]) : null;
}

// Ctrl+C with nothing selected copies the picked image (reading mode) or the image on the caret line (editor).
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.code !== 'KeyC') return;
  let path = null;
  if (body.classList.contains('reading')) {
    const picked = $('reader').querySelector('img.picked');
    if (picked && window.getSelection().toString() === '') path = picked.dataset.path;
  } else if (inEditor(e.target) && editor.selectionStart === editor.selectionEnd) {
    path = pickedImage || imageOnCaretLine();
  }
  if (path) { e.preventDefault(); copyImage(path); }
}, true);

const imageEntries = (path) => [
  [I18N.copyImg, () => copyImage(path)],
  [I18N.showFolder, () => invoke('reveal', { path })],
];

window.addEventListener('contextmenu', (e) => {
  const item = e.target.closest && e.target.closest('.item');
  if (item) {
    e.preventDefault();
    const name = item.dataset.name;
    showCtx(e.clientX, e.clientY, [
      [I18N.ctxSelect, () => { if (!selecting) enterSelect(); selected.add(name); lastPicked = name; paintSelection(); }],
      [I18N.ctxDelete, async () => { if (await confirmBox(deleteTitle(1), I18N.confirmText, I18N.delete)) deleteNames([name]); }, true],
      [I18N.showFolder, () => invoke('reveal', { path: name })],
    ]);
    return;
  }
  if (e.target.tagName === 'IMG' && e.target.dataset.path) {
    e.preventDefault();
    showCtx(e.clientX, e.clientY, imageEntries(e.target.dataset.path));
    return;
  }
  if (inEditor(e.target)) {
    // Right click on a line with an image link offers image actions; elsewhere the normal menu stays.
    const path = imageOnCaretLine();
    if (path) {
      e.preventDefault();
      showCtx(e.clientX, e.clientY, imageEntries(path));
    }
  }
}, true);

function clearPick() {
  if (!pickedImage) return;
  pickedImage = null;
  for (const i of editorEl.querySelectorAll('.cm-img.picked')) i.classList.remove('picked');
}
editorEl.addEventListener('mousedown', (e) => { if (e.target.tagName !== 'IMG') clearPick(); }, true);
editor.addEventListener('keydown', (e) => {
  if (!pickedImage || (e.key !== 'Backspace' && e.key !== 'Delete')) return;
  // Remove the picked image link from the note.
  e.preventDefault();
  const text = editor.value, re = /!\[[^\]]*\]\(([^)\s]+)\)\n?/g;
  for (let m; (m = re.exec(text));) {
    if (resolveAsset(m[1]) === pickedImage) { editor.replace(m.index, m.index + m[0].length, ''); break; }
  }
  clearPick();
});
editor.addEventListener('keydown', (e) => { if (!((e.ctrlKey || e.metaKey) && e.code === 'KeyC') && !e.ctrlKey && e.key.length > 0 && e.key !== 'Control') clearPick(); });

/* ---------- images and rich paste ---------- */

const IMG_TYPE = /^image\/(png|jpeg|gif|webp|bmp|svg\+xml|avif)$/;
const RICH_HTML = /<(h[1-6]|ul|ol|li|pre|table|blockquote|strong|b|em|i|a|code|img)[\s>]/i;
let plainPaste = false;
let turndown = null;

const atLineStart = () => editor.selectionStart === 0 || editor.value[editor.selectionStart - 1] === '\n';

function insertAtCaret(text, block = false) {
  editor.focus();
  // Block content (images, lists, code) starts on its own line.
  if (block && !atLineStart()) text = '\n' + (text.includes('\n\n') ? '\n' : '') + text;
  editor.insertText(text);
}

async function addImages(files) {
  if (!cur) return;
  for (const f of files) {
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const rel = await invoke('save_image', bytes, {
        headers: { 'x-note': encodeURIComponent(cur), 'x-name': encodeURIComponent(/^image\.\w+$/i.test(f.name || '') ? '' : f.name || ''), 'x-type': f.type },
      });
      // Never split an existing line: images go on their own line after the current one.
      const text = editor.value, pos = editor.selectionStart;
      const start = text.lastIndexOf('\n', pos - 1) + 1;
      let end = text.indexOf('\n', pos);
      if (end < 0) end = text.length;
      if (text.slice(start, end).trim() !== '') editor.setSelectionRange(end, end);
      insertAtCaret(`![](${rel})\n`, true);
    } catch (e) {
      toast(`${I18N.errImg}: ${e}`);
    }
  }
}

async function htmlToMarkdown(html) {
  await Promise.all([loadScript('vendor/turndown.js'), loadScript('vendor/turndown-plugin-gfm.js')]);
  if (!turndown) {
    turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-', emDelimiter: '*', hr: '---' });
    turndown.use(turndownPluginGfm.gfm);
    turndown.remove(['style', 'script', 'button', 'svg', 'nav']);
    // Pictures that point at local or temporary files cannot be shown later.
    turndown.addRule('localImage', { filter: (n) => n.nodeName === 'IMG' && !/^(https?:|data:)/i.test(n.getAttribute('src') || ''), replacement: () => '' });
    turndown.addRule('codeInPre', {
      filter: (n) => n.nodeName === 'PRE' && n.querySelector('code'),
      replacement: (_c, n) => {
        const code = n.querySelector('code');
        const lang = ((code.className || '').match(/language-([\w+#-]+)/) || [])[1] || '';
        return '\n\n```' + lang + '\n' + code.textContent.replace(/\n$/, '') + '\n```\n\n';
      },
    });
  }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const md = turndown.turndown(doc.body).replace(/\n{3,}/g, '\n\n').trim() + '\n';
  // Turndown pads list markers with extra spaces; tighten them outside code fences.
  return md.split(/(```[\s\S]*?```)/).map((part, i) => (i % 2 ? part : part.replace(/^(\s*)-\s{2,}/gm, '$1- ').replace(/^(\s*\d+\.)\s{2,}/gm, '$1 '))).join('');
}

editor.addEventListener('keydown', (e) => { plainPaste = (e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyV'; });
editor.addEventListener('paste', async (e) => {
  const cd = e.clipboardData;
  if (!cd) return;
  const images = [...cd.files].filter((f) => IMG_TYPE.test(f.type));
  // Office apps put a picture of the selection next to the text; text wins when there is any.
  if (images.length && !cd.getData('text/plain').trim()) { e.preventDefault(); addImages(images); return; }
  const wasPlain = plainPaste;
  plainPaste = false;
  if (wasPlain || info.state.mdPaste === false) return;
  const html = cd.getData('text/html');
  // Office HTML is full of layout noise; its plain text is cleaner.
  if (!html || !RICH_HTML.test(html) || /urn:schemas-microsoft-com:office|ProgId/i.test(html)) return;
  e.preventDefault();
  const plain = cd.getData('text/plain');
  try {
    const md = await htmlToMarkdown(html);
    insertAtCaret(md, md.trim().includes('\n'));
  } catch {
    insertAtCaret(plain);
  }
});
editor.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.items || [])].some((i) => i.kind === 'file')) e.preventDefault(); });
editor.addEventListener('drop', (e) => {
  const images = [...(e.dataTransfer?.files || [])].filter((f) => IMG_TYPE.test(f.type));
  if (!images.length) return;
  e.preventDefault();
  addImages(images);
});

// Everything is shown by default except the reading mode button.
const isHidden = (k) => { const h = (info.state.hide || {})[k]; return h === undefined ? k === 'mode' : !!h; };
const HEADER_ITEMS = { gear: 'sShGear', toggle: 'sShToggle', title: 'sShTitle', mode: 'sShMode', pin: 'sShPin', new: 'sShNew' };

function applyHeader() {
  for (const k of Object.keys(HEADER_ITEMS)) body.classList.toggle('h-' + k, isHidden(k));
  // With nothing left in the header the whole bar goes away and the note uses the full height.
  body.classList.toggle('bare', Object.keys(HEADER_ITEMS).every(isHidden) && !info.state.showChars);
}

for (const [k, id] of Object.entries(HEADER_ITEMS)) {
  $(id).addEventListener('change', (e) => {
    setState({ hide: { ...(info.state.hide || {}), [k]: !e.target.checked } });
    applyHeader();
    if (k === 'gear' && !e.target.checked) toast(`${I18N.a_settings}: ${pretty(keys.settings)}`);
  });
}

const HELP = {
  ru: [['# Заголовок', 'Заголовок. Больше решёток, меньше текст: ## и ###'], ['**жирный**', 'Жирный текст'], ['*курсив*', 'Курсив'], ['~~зачёркнутый~~', 'Зачёркнутый текст'], ['`код`', 'Код в строке'], ['```', 'Блок кода: три знака до и после'], ['- пункт', 'Список. Пробел после знака ставится сам, Tab делает вложенный пункт'], ['1. пункт', 'Нумерованный список'], ['- [ ] дело', 'Задача, галочка ставится кликом'], ['> цитата', 'Цитата'], ['| а | б |', 'Таблица: рисуется как таблица, клик по ячейке открывает её для правки'], ['---', 'Волнистый разделитель на отдельной строке'], ['[текст](адрес)', 'Ссылка, открывается через Ctrl + клик'], ['Ctrl+V', 'Картинка из буфера появляется в заметке']],
  en: [['# Title', 'Heading. More hashes, smaller text: ## and ###'], ['**bold**', 'Bold text'], ['*italic*', 'Italic'], ['~~struck~~', 'Strikethrough'], ['`code`', 'Inline code'], ['```', 'Code block: three marks before and after'], ['- item', 'List. The space after the mark is added for you, Tab makes a nested item'], ['1. item', 'Numbered list'], ['- [ ] task', 'Task, click the box to tick it'], ['> quote', 'Quote'], ['| a | b |', 'Table: drawn as a table, click a cell to edit its source'], ['---', 'Wavy divider on its own line'], ['[text](url)', 'Link, opens with Ctrl + click'], ['Ctrl+V', 'An image from the clipboard appears in the note']],
};
function renderHelp() {
  $('helpIntro').textContent = I18N.helpIntro;
  $('helpOutro').textContent = I18N.helpOutro;
  const box = $('helpRows');
  box.textContent = '';
  for (const [typed, what] of HELP[LANG] || HELP.en) {
    const row = document.createElement('div');
    row.className = 'hrow';
    const k = document.createElement('code');
    k.textContent = typed;
    const t = document.createElement('span');
    t.textContent = what;
    row.append(k, t);
    box.appendChild(row);
  }
}

function showTab(name) {
  for (const b of document.querySelectorAll('#tabs button')) b.classList.toggle('on', b.dataset.tab === name);
  for (const p of document.querySelectorAll('.pane')) p.classList.toggle('on', p.dataset.pane === name);
}
showTab('general');

/* ---------- image cleanup (settings) ---------- */

const fmtBytes = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(n < 10485760 ? 1 : 0)} MB`);
let imgStats = null;

async function refreshImageStats() {
  try { imgStats = await invoke('image_stats'); } catch { imgStats = null; }
  const s = imgStats;
  if (!s || !s.count) { $('imgText').textContent = I18N.imgNone; $('imgClean').disabled = true; $('imgClean').textContent = I18N.imgClean; return; }
  const unused = LANG === 'ru' ? `не используется: ${s.unused_count} (${fmtBytes(s.unused_bytes)})` : `unused: ${s.unused_count} (${fmtBytes(s.unused_bytes)})`;
  $('imgText').textContent = `${s.count} · ${fmtBytes(s.bytes)} · ${unused}`;
  $('imgClean').disabled = s.unused_count === 0;
  $('imgClean').textContent = s.unused_count ? I18N.imgClean : I18N.imgClean0;
}

$('imgClean').addEventListener('click', async () => {
  if (!imgStats || !imgStats.unused_count) return;
  if (!(await confirmBox(I18N.cleanTitle, `${imgStats.unused_count} · ${fmtBytes(imgStats.unused_bytes)}. ${I18N.confirmText}`, I18N.delete))) return;
  try { toast(`${I18N.cleaned} ${await invoke('clean_images')}`); } catch (e) { toast(`${I18N.errDel}: ${e}`); }
  refreshImageStats();
});
$('sBullet').addEventListener('change', (e) => setState({ autoBullet: e.target.checked }));
$('sMd').addEventListener('change', (e) => setState({ mdPaste: e.target.checked }));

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
  editor.refresh();
}

function setFont(px) {
  px = Math.max(11, Math.min(36, Math.round(px)));
  setState({ fontSize: px });
  applyFont();
  $('sSize').value = px;
}

/* ---------- find in note ---------- */

const q = $('q');
let findOpen = false, matches = [], mi = -1;

function renderHighlights() {
  const n = q.value.length;
  editor.setHighlights(findOpen && n ? matches.map((p) => [p, p + n]) : [], mi);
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
  if (mi >= 0) editor.reveal(matches[mi]);
}

function stepFind(dir) {
  if (!matches.length) return;
  mi = (mi + dir + matches.length) % matches.length;
  $('count').textContent = `${mi + 1} / ${matches.length}`;
  renderHighlights();
  revealCurrent();
}

function openFind() {
  if (body.classList.contains('reading')) setReading(false);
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
  if (focusEditor) editor.focus();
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

// Bold, italic and strikethrough work on the selection in the editor (not in reading mode or the search box).
function formatWith(mark) {
  if (body.classList.contains('reading') || !inEditor(document.activeElement)) return;
  editor.wrap(mark);
}

const ACTION_FN = {
  newNote: () => newNote(),
  toggleList: () => setSidebar(!sideOpen()),
  find: () => openFind(),
  findAll: () => setSidebar(true, true),
  // The list runs from the newest note to the oldest: Ctrl+Tab goes to a newer note, Ctrl+Shift+Tab to an older one.
  nextNote: () => switchStep(-1),
  prevNote: () => switchStep(1),
  pin: () => setPinned(!info.state.pinned),
  read: () => setReading(!body.classList.contains('reading')),
  settings: () => openSettings(),
  bold: () => formatWith('**'),
  italic: () => formatWith('*'),
  strike: () => formatWith('~~'),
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

  if (combo === 'Ctrl+KeyS') { e.preventDefault(); flush(); }
  else if (combo === 'Ctrl+Equal' || combo === 'Ctrl+NumpadAdd' || combo === 'Ctrl+Shift+Equal') { e.preventDefault(); setFont(fontSize() + 1); }
  else if (combo === 'Ctrl+Minus' || combo === 'Ctrl+NumpadSubtract') { e.preventDefault(); setFont(fontSize() - 1); }
  else if (combo === 'Ctrl+Digit0') { e.preventDefault(); setFont(16); }
  else if (e.key === 'Escape' && findOpen) closeFind();
  else if (e.key === 'Escape' && selecting) exitSelect();
  else if (e.key === 'Delete' && selecting && e.target !== search) { e.preventDefault(); deleteSelected(); }
  else if (e.key === 'Escape' && sideOpen() && e.target !== search) setSidebar(false);
  // Browser shortcuts that make no sense in a notepad.
  else if (e.code === 'F12') { e.preventDefault(); toggleDiag(); }
  else if (['F3', 'F5', 'F7'].includes(e.code)) e.preventDefault();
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
  paintSort();
  $('sChars').checked = !!info.state.showChars;
  $('sSel').checked = info.state.showSel !== false;
  for (const [k, id] of Object.entries(HEADER_ITEMS)) $(id).checked = !isHidden(k);
  $('sSize').value = fontSize();
  $('fontBtn').textContent = info.state.fontFamily || I18N.sFontPh;
  $('fontPanel').classList.remove('open');
  $('sAuto').checked = info.state.autoUpdate !== false;
  $('sMd').checked = info.state.mdPaste !== false;
  $('sBullet').checked = info.state.autoBullet !== false;
  refreshImageStats();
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
    info.dir = await invoke('set_notes_dir', { path: picked, moveExisting: true });
    $('sPath').textContent = info.dir;
    // The open note may have moved: reopen the most recent one.
    cur = null;
    const all = await fetchNotes('');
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
$('sSel').addEventListener('change', (e) => { setState({ showSel: e.target.checked }); if (!e.target.checked) $('selcount').classList.remove('on'); });
$('sChars').addEventListener('change', (e) => { setState({ showChars: e.target.checked }); updateChars(); applyHeader(); });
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
    if (!manual && upd.available && !confirmOpen && !settingsOpen) {
      const yes = await confirmBox(`${I18N.newVer} ${upd.latest}`, I18N.updAsk, I18N.install, { cancel: I18N.later, danger: false });
      if (yes) installUpdate();
    }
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
for (const b of document.querySelectorAll('#sortSeg button')) {
  b.addEventListener('click', () => {
    setState({ sortBy: b.dataset.sort });
    paintSort();
    refreshList();
  });
}
function paintSort() {
  for (const b of document.querySelectorAll('#sortSeg button')) b.classList.toggle('on', b.dataset.sort === (byModified() ? 'modified' : 'created'));
}
$('pin').addEventListener('click', () => setPinned(!info.state.pinned));

let searchTimer = null;
search.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(refreshList, 120); });
search.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { search.value = ''; refreshList(); editor.focus(); }
  else if (e.key === 'Enter' && items[0]) openNote(items[0].name);
});

window.addEventListener('contextmenu', (e) => {
  if (!inEditor(e.target) && e.target !== search && !(e.target instanceof HTMLInputElement) && !e.target.closest('#reader')) e.preventDefault();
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
  renderHelp();
  $('sSortLbl').textContent = I18N.sSort;
  document.querySelector('#sortSeg [data-sort=created]').textContent = I18N.sortCreated;
  document.querySelector('#sortSeg [data-sort=modified]').textContent = I18N.sortModified;
  $('sText').textContent = I18N.sText;
  for (const b of document.querySelectorAll('#tabs button')) {
    b.textContent = I18N['t' + b.dataset.tab[0].toUpperCase() + b.dataset.tab.slice(1)];
    b.addEventListener('click', () => showTab(b.dataset.tab));
  }
  $('sFolder').textContent = I18N.sFolder;
  $('sChange').textContent = I18N.sChange;
  $('sOpen').textContent = I18N.sOpen;
  $('sView').textContent = I18N.sView;
  $('sCharsLbl').textContent = I18N.sChars;
  $('sSelLbl').textContent = I18N.sSel;
  $('sHeader').textContent = I18N.sHeader;
  for (const [k, id] of Object.entries(HEADER_ITEMS)) $(id + 'Lbl').textContent = I18N[id];
  $('sSizeLbl').textContent = I18N.sSize;
  $('sFontLbl').textContent = I18N.sFont;
  $('fontFilter').placeholder = I18N.sFontFind;
  $('sUpd').textContent = I18N.sUpd;
  $('sImg').textContent = I18N.sImg;
  $('sMdLbl').textContent = I18N.sMd;
  $('sBulletLbl').textContent = I18N.sBullet;
  $('mode').title = I18N.readOn;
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
  for (const [k, v] of Object.entries(info.state.pos || {})) positions.set(k, v);
  applyFont();
  applyTheme(info.state.theme || 'auto', false);
  updateChars();
  if (info.state.reading) { body.classList.add('reading'); $('mode').classList.add('on'); $('mode').title = I18N.readOff; }
  applyHeader();
  if (info.state.pinned) setPinned(true); else $('pin').title = I18N.pin;
  if (info.state.sidebar) { body.classList.add('side'); refreshList(); }
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.remove('no-anim')));

  const last = info.state.lastNote;
  if (last && (await invoke('note_exists', { name: last }).catch(() => false))) await openNote(last);
  else await openNote(await invoke('create_note'));
  invoke('ready');
  // Images no longer used by any note go to the Recycle Bin a few seconds after start.
  setTimeout(() => invoke('clean_images').catch(() => {}), 6000);
  if (info.state.autoUpdate !== false) setTimeout(() => checkUpdate(false), 4000);
}

start();

// The page itself never scrolls; only the note does. Undo any programmatic scroll of the window.
window.addEventListener('scroll', () => { document.scrollingElement.scrollTop = 0; document.scrollingElement.scrollLeft = 0; }, true);
