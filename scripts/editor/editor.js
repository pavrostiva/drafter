// Live-preview Markdown editor. The document stays plain Markdown; marks are
// only hidden visually on lines the caret is not on.
import { EditorSelection, EditorState, Prec, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, WidgetType, keymap } from '@codemirror/view';
import { history, historyKeymap, indentLess, indentMore, insertTab, standardKeymap } from '@codemirror/commands';
import { indentUnit, syntaxTree } from '@codemirror/language';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';

const hide = Decoration.replace({});

// Replaces the indent and marker of a list item ("  - ", "1. ") with a fixed-width label.
class ListWidget extends WidgetType {
  constructor(label, indent, width) { super(); this.label = label; this.indent = indent; this.width = width; }
  eq(o) { return o.label === this.label && o.indent === this.indent && o.width === this.width; }
  toDOM() {
    const s = document.createElement('span');
    s.className = 'cm-bullet';
    s.textContent = this.label;
    s.style.marginLeft = this.indent + 'em';
    s.style.width = this.width + 'em';
    return s;
  }
}

class RuleWidget extends WidgetType {
  eq() { return true; }
  ignoreEvent() { return false; }
  toDOM() {
    const s = document.createElement('span');
    s.className = 'cm-hr';
    return s;
  }
}

class CheckWidget extends WidgetType {
  constructor(checked) { super(); this.checked = checked; }
  eq(o) { return o.checked === this.checked; }
  toDOM(view) {
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'cm-task';
    box.checked = this.checked;
    box.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const pos = view.posAtDOM(box);
      const cur = view.state.sliceDoc(pos, pos + 3);
      if (!/^\[[ xX]\]$/.test(cur)) return;
      view.dispatch({ changes: { from: pos + 1, to: pos + 2, insert: this.checked ? ' ' : 'x' } });
    });
    return box;
  }
  ignoreEvent() { return true; }
}

class ImageWidget extends WidgetType {
  constructor(url, path, opts, block) { super(); this.url = url; this.path = path; this.opts = opts; this.block = block; }
  eq(o) { return o.url === this.url && o.path === this.path && o.block === this.block; }
  get estimatedHeight() { return this.block ? 260 : -1; }
  ignoreEvent(e) { return e.type === 'mousedown' || e.type === 'dblclick'; }
  toDOM(view) {
    const img = document.createElement('img');
    img.className = 'cm-img';
    img.src = this.url;
    img.dataset.path = this.path;
    img.draggable = false;
    img.addEventListener('load', () => view.requestMeasure());
    if (this.opts.picked && this.opts.picked() === this.path) img.classList.add('picked');
    img.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      view.focus();
      if (this.opts.pick) this.opts.pick(this.path, img);
    });
    if (!this.block) return img;
    const wrap = document.createElement('div');
    wrap.className = 'cm-imgblock';
    wrap.append(img);
    return wrap;
  }
}

function imageInfo(state, node, opts) {
  let url = null;
  for (let c = node.node.firstChild; c; c = c.nextSibling) if (c.name === 'URL') { url = c; break; }
  const src = url && state.sliceDoc(url.from, url.to).replace(/^<|>$/g, '');
  return src && opts.resolveImage ? opts.resolveImage(src) : null;
}

// An image that fills a whole line is a block, so the caret never sits next to a tall inline picture.
function blockImages(opts) {
  const compute = (state) => {
    const out = [];
    syntaxTree(state).iterate({
      enter: (node) => {
        if (node.name !== 'Image') return;
        const l = state.doc.lineAt(node.from);
        if (node.from === l.from && node.to === l.to) {
          const img = imageInfo(state, node, opts);
          if (img) out.push(Decoration.replace({ widget: new ImageWidget(img.url, img.path, opts, true), block: true }).range(l.from, l.to));
        }
        return false;
      },
    });
    return Decoration.set(out, true);
  };
  return StateField.define({
    create: (state) => compute(state),
    update: (value, tr) => (tr.docChanged || syntaxTree(tr.startState) !== syntaxTree(tr.state) ? compute(tr.state) : value),
    provide: (f) => [EditorView.decorations.from(f), EditorView.atomicRanges.of((view) => view.state.field(f))],
  });
}

// ---- rendered tables ----
// Split a table row into cells with their offsets inside the line (escaped pipes and code spans stay intact).
function splitRow(text) {
  const cells = [];
  let start = 0, inCode = false;
  const push = (end) => { cells.push({ from: start, to: end, text: text.slice(start, end) }); };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\\') { i++; continue; }
    if (c === '`') inCode = !inCode;
    else if (c === '|' && !inCode) { push(i); start = i + 1; }
  }
  push(text.length);
  if (cells.length && !cells[0].text.trim()) cells.shift();
  if (cells.length && !cells[cells.length - 1].text.trim()) cells.pop();
  return cells;
}

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|~~[^~]+~~|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)]+\))/g;
function inlineInto(parent, text) {
  text = text.trim().replace(/\\\|/g, '|');
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) parent.append(text.slice(last, m.index));
    const t = m[0];
    let el;
    if (t.startsWith('**') || t.startsWith('__')) { el = document.createElement('strong'); el.textContent = t.slice(2, -2); }
    else if (t.startsWith('~~')) { el = document.createElement('s'); el.textContent = t.slice(2, -2); }
    else if (t.startsWith('`')) { el = document.createElement('code'); el.textContent = t.slice(1, -1); }
    else if (t.startsWith('[')) { el = document.createElement('span'); el.className = 'cm-link'; el.textContent = t.slice(1, t.indexOf(']')); }
    else { el = document.createElement('em'); el.textContent = t.slice(1, -1); }
    parent.append(el);
    last = m.index + t.length;
  }
  if (last < text.length) parent.append(text.slice(last));
}

class TableWidget extends WidgetType {
  constructor(lines) { super(); this.lines = lines; }
  eq(o) { return o.lines.join('\n') === this.lines.join('\n'); }
  get estimatedHeight() { return this.lines.length * 30; }
  ignoreEvent() { return false; }
  toDOM() {
    const wrap = document.createElement('div');
    wrap.className = 'cm-tablewrap';
    const table = document.createElement('table');
    const align = splitRow(this.lines[1] || '').map((c) => {
      const t = c.text.trim();
      return t.startsWith(':') && t.endsWith(':') ? 'center' : t.endsWith(':') ? 'right' : '';
    });
    this.lines.forEach((text, li) => {
      if (li === 1) return;
      const tr = document.createElement('tr');
      tr.dataset.line = String(li);
      splitRow(text).forEach((cell, ci) => {
        const td = document.createElement(li === 0 ? 'th' : 'td');
        td.dataset.cell = String(ci);
        if (align[ci]) td.style.textAlign = align[ci];
        inlineInto(td, cell.text);
        tr.append(td);
      });
      (li === 0 ? table.createTHead() : (table.tBodies[0] || table.createTBody())).append(tr);
    });
    wrap.append(table);
    // A wide table shrinks to fit the window (down to a limit), then scrolls sideways.
    const fit = () => {
      table.style.zoom = '1';
      const room = wrap.clientWidth, need = table.scrollWidth;
      if (room > 0 && need > room + 1) table.style.zoom = String(Math.max(0.55, room / need));
    };
    requestAnimationFrame(fit);
    new ResizeObserver(fit).observe(wrap);
    return wrap;
  }
}

// A table is drawn as a real table until the caret is placed inside it; then its Markdown source shows for editing.
function blockTables() {
  const compute = (state) => {
    const out = [];
    const sel = state.selection.ranges;
    syntaxTree(state).iterate({
      enter: (node) => {
        if (node.name !== 'Table') return;
        const from = state.doc.lineAt(node.from).from, to = state.doc.lineAt(node.to).to;
        if (sel.some((r) => r.from <= to && r.to >= from)) return false;
        const lines = state.doc.sliceString(from, to).split('\n');
        if (lines.length >= 2) out.push(Decoration.replace({ widget: new TableWidget(lines), block: true }).range(from, to));
        return false;
      },
    });
    return Decoration.set(out, true);
  };
  return StateField.define({
    create: (state) => compute(state),
    update: (value, tr) => (tr.docChanged || tr.selection || syntaxTree(tr.startState) !== syntaxTree(tr.state) ? compute(tr.state) : value),
    provide: (f) => [EditorView.decorations.from(f), EditorView.atomicRanges.of((view) => view.state.field(f))],
  });
}

// Put the caret into the clicked cell of a rendered table.
function enterTable(view, target) {
  const wrap = target.closest('.cm-tablewrap');
  if (!wrap) return false;
  const start = view.state.doc.lineAt(view.posAtDOM(wrap)).number;
  const tr = target.closest('tr');
  const li = tr ? +tr.dataset.line : 0;
  const line = view.state.doc.line(Math.min(start + li, view.state.doc.lines));
  const cellEl = target.closest('td, th');
  const cells = splitRow(line.text);
  const cell = cellEl ? cells[+cellEl.dataset.cell] : null;
  const pos = cell ? line.from + cell.from + (cell.text.length - cell.text.trimStart().length) : line.to;
  view.dispatch({ selection: { anchor: Math.min(pos, line.to) }, userEvent: 'select.pointer', scrollIntoView: true });
  view.focus();
  return true;
}

// Ctrl+Shift+Up / Down extend the selection to the start / end of the current line first, and only then to the next one.
const extendByLine = (forward) => (view) => {
  const { state } = view;
  view.dispatch({
    selection: EditorSelection.create(state.selection.ranges.map((r) => {
      const l = state.doc.lineAt(r.head);
      let to = forward ? l.to : l.from;
      if (to === r.head) {
        const n = forward ? l.number + 1 : l.number - 1;
        if (n >= 1 && n <= state.doc.lines) to = forward ? state.doc.line(n).to : state.doc.line(n).from;
      }
      return EditorSelection.range(r.anchor, to);
    })),
    scrollIntoView: true,
    userEvent: 'select',
  });
  return true;
};

function build(view, opts) {
  const { state } = view;
  const doc = state.doc;
  const sel = view.hasFocus ? state.selection.ranges : [];
  const touches = (from, to) => sel.some((r) => r.from <= to && r.to >= from);
  const lineTouches = (from, to) => touches(doc.lineAt(from).from, doc.lineAt(to).to);
  const out = [];
  const atoms = [];
  const seen = new Set();
  const once = (key) => (seen.has(key) ? false : (seen.add(key), true));
  const mark = (from, to, cls) => { if (from < to) out.push(Decoration.mark({ class: cls }).range(from, to)); };
  const line = (pos, cls, style) => {
    if (!once('l' + cls + pos)) return;
    out.push(Decoration.line({ attributes: style ? { class: cls, style } : { class: cls } }).range(pos));
  };
  const conceal = (from, to) => { if (from < to && once('h' + from + ':' + to)) out.push(hide.range(from, to)); };
  const widget = (from, to, w) => { if (once('w' + from + ':' + to)) out.push(Decoration.replace({ widget: w }).range(from, to)); };
  const spaceAfter = (pos, lineEnd) => (pos < lineEnd && doc.sliceString(pos, pos + 1) === ' ' ? 1 : 0);

  // The trailing spaces of the caret line live in their own plain `white-space: pre` span, so the
  // webview cannot collapse them and drag the caret in front of them.
  if (sel.length) {
    const l = doc.lineAt(sel[0].head);
    const m = /[ \t]+$/.exec(l.text);
    if (m && sel[0].head === l.to) mark(l.to - m[0].length, l.to, 'cm-trail');
  }

  for (const { from, to } of view.visibleRanges) {
    syntaxTree(state).iterate({
      from, to,
      enter: (node) => {
        const name = node.name;
        let m;
        if ((m = /^ATXHeading([1-6])$/.exec(name))) {
          line(doc.lineAt(node.from).from, 'cm-h cm-h' + m[1]);
        } else if (name === 'SetextHeading1' || name === 'SetextHeading2') {
          line(doc.lineAt(node.from).from, 'cm-h cm-h' + name.slice(-1));
        } else if (name === 'HeaderMark' && node.node.parent && /^ATX/.test(node.node.parent.name)) {
          const l = doc.lineAt(node.from);
          if (lineTouches(node.from, node.to)) mark(node.from, node.to, 'cm-fmt');
          else conceal(node.from, node.to + spaceAfter(node.to, l.to));
        } else if (name === 'StrongEmphasis') mark(node.from, node.to, 'cm-strong');
        else if (name === 'Emphasis') mark(node.from, node.to, 'cm-em');
        else if (name === 'Strikethrough') mark(node.from, node.to, 'cm-strike');
        else if (name === 'InlineCode') mark(node.from, node.to, 'cm-icode');
        else if (name === 'EmphasisMark' || name === 'StrikethroughMark' || (name === 'CodeMark' && node.node.parent.name === 'InlineCode')) {
          const p = node.node.parent;
          if (touches(p.from, p.to)) mark(node.from, node.to, 'cm-fmt');
          else conceal(node.from, node.to);
        } else if (name === 'FencedCode') {
          const first = doc.lineAt(node.from).number, last = doc.lineAt(node.to).number;
          const inside = touches(node.from, node.to);
          const closed = last > first && /^\s*(`{3,}|~{3,})\s*$/.test(doc.line(last).text);
          const top = inside ? first : first + 1;
          const bottom = inside || !closed ? last : last - 1;
          for (let n = first; n <= last; n++) {
            const l = doc.line(n);
            if (l.to < from || l.from > to) continue;
            const fence = !inside && (n === first || (closed && n === last));
            let cls = 'cm-cb';
            if (fence) cls += ' cm-cb-fence';
            if (n === top) cls += ' cm-cb-top';
            if (n === bottom) cls += ' cm-cb-bottom';
            line(l.from, cls);
            if (fence) conceal(l.from, l.to);
            else if (inside && (n === first || (closed && n === last))) mark(l.from, l.to, 'cm-fmt');
          }
          return false;
        } else if (name === 'Blockquote') {
          const a = doc.lineAt(node.from).number, b = doc.lineAt(node.to).number;
          for (let n = a; n <= b; n++) { const l = doc.line(n); if (l.to >= from && l.from <= to) line(l.from, 'cm-quote'); }
        } else if (name === 'QuoteMark') {
          const l = doc.lineAt(node.from);
          if (lineTouches(node.from, node.to)) mark(node.from, node.to, 'cm-fmt');
          else conceal(node.from, node.to + spaceAfter(node.to, l.to));
        } else if (name === 'ListMark') {
          const l = doc.lineAt(node.from);
          const list = node.node.parent && node.node.parent.parent;
          const bullet = list && list.name === 'BulletList';
          const task = /^\s\[[ xX]\]/.test(doc.sliceString(node.to, node.to + 4));
          const indent = (node.from - l.from) * 0.5;
          const width = task ? 0 : bullet ? 1.5 : 1.9;
          const hang = indent + (task ? 1.06 : width);
          line(l.from, 'cm-li', `padding-left:${hang}em;text-indent:-${hang}em`);
          const end = node.to + spaceAfter(node.to, l.to);
          // The label stays on the caret line too (no layout jump); raw text shows only for a caret inside the marker.
          const inside = sel.some((r) => r.from > node.from && r.from < end);
          if (task ? !lineTouches(node.from, node.to) : !inside) {
            const label = task ? '' : bullet ? '•' : doc.sliceString(node.from, node.to);
            widget(l.from, end, new ListWidget(label, indent, width));
          } else mark(node.from, node.to, 'cm-fmt');
        } else if (name === 'TaskMarker') {
          const l = doc.lineAt(node.from);
          const checked = /x/i.test(doc.sliceString(node.from, node.to));
          if (checked) mark(Math.min(node.to + 1, l.to), l.to, 'cm-done');
          if (!lineTouches(node.from, node.to)) widget(node.from, node.to + spaceAfter(node.to, l.to), new CheckWidget(checked));
          else mark(node.from, node.to, 'cm-fmt');
        } else if (name === 'HorizontalRule') {
          const l = doc.lineAt(node.from);
          if (lineTouches(node.from, node.to) && state.field(rawAllowed)) mark(node.from, node.to, 'cm-fmt');
          else { line(l.from, 'cm-hrline'); widget(l.from, l.to, new RuleWidget()); }
        } else if (name === 'Link') {
          const marks = [];
          let url = null;
          for (let c = node.node.firstChild; c; c = c.nextSibling) {
            if (c.name === 'LinkMark') marks.push(c);
            else if (c.name === 'URL' && !url) url = c;
          }
          if (url && marks.length >= 2) {
            mark(marks[0].to, marks[1].from, 'cm-link');
            if (touches(node.from, node.to)) { mark(marks[0].from, marks[0].to, 'cm-fmt'); mark(marks[1].from, node.to, 'cm-fmt'); }
            else { conceal(marks[0].from, marks[0].to); conceal(marks[1].from, node.to); }
          }
        } else if (name === 'Autolink') mark(node.from, node.to, 'cm-link');
        else if (name === 'URL' && node.node.parent && node.node.parent.name !== 'Link' && node.node.parent.name !== 'Image' && node.node.parent.name !== 'Autolink' && node.node.parent.name !== 'LinkReference') mark(node.from, node.to, 'cm-link');
        else if (name === 'Image') {
          const img = imageInfo(state, node, opts);
          const l = doc.lineAt(node.from);
          if (img && node.from === l.from && node.to === l.to) { /* drawn as a block by blockImages */ }
          else if (img) { widget(node.from, node.to, new ImageWidget(img.url, img.path, opts, false)); atoms.push(Decoration.mark({}).range(node.from, node.to)); }
          else mark(node.from, node.to, 'cm-fmt');
          return false;
        } else if (name === 'Table') {
          const a = doc.lineAt(node.from).number, b = doc.lineAt(node.to).number;
          for (let n = a; n <= b; n++) { const l = doc.line(n); if (l.to >= from && l.from <= to) line(l.from, n === a ? 'cm-tbl cm-tbl-head' : 'cm-tbl'); }
        }
      },
    });
  }
  return { decos: Decoration.set(out, true), atoms: Decoration.set(atoms, true) };
}

// True while the caret got to its place by mouse or typing; false after keyboard navigation.
// A divider line only turns back into "---" in the first case, so arrowing through notes stays calm.
const showRaw = StateEffect.define();
const rawAllowed = StateField.define({
  create: () => true,
  update(value, tr) {
    if (tr.effects.some((e) => e.is(showRaw))) return true;
    if (tr.docChanged || tr.isUserEvent('select.pointer')) return true;
    if (tr.selection && tr.isUserEvent('select')) return false;
    return value;
  },
});

const preview = (opts) => ViewPlugin.fromClass(class {
  constructor(view) { ({ decos: this.decorations, atoms: this.atoms } = build(view, opts)); }
  update(u) {
    if (u.docChanged || u.viewportChanged || u.selectionSet || u.focusChanged || u.startState.field(rawAllowed) !== u.state.field(rawAllowed) || syntaxTree(u.startState) !== syntaxTree(u.state)) {
      ({ decos: this.decorations, atoms: this.atoms } = build(u.view, opts));
    }
  }
}, { decorations: (v) => v.decorations, provide: (plugin) => EditorView.atomicRanges.of((view) => view.plugin(plugin)?.atoms || Decoration.none) });

const setFind = StateEffect.define();
const findField = StateField.define({
  create: () => Decoration.none,
  update(value, tr) {
    value = value.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setFind)) continue;
      const { ranges, cur } = e.value;
      value = Decoration.set(ranges.map(([a, b], i) => Decoration.mark({ class: i === cur ? 'cm-find cm-find-cur' : 'cm-find' }).range(a, b)), true);
    }
    return value;
  },
  provide: (f) => EditorView.decorations.from(f),
});

function linkAt(state, pos) {
  for (let n = syntaxTree(state).resolveInner(pos, 1); n; n = n.parent) {
    if (n.name === 'Link' || n.name === 'Autolink') {
      for (let c = n.firstChild; c; c = c.nextSibling) if (c.name === 'URL') return state.sliceDoc(c.from, c.to);
      return null;
    }
    if (n.name === 'URL') return state.sliceDoc(n.from, n.to);
  }
  return null;
}

const tab = (view) => {
  const { state } = view;
  if (state.selection.ranges.some((r) => !r.empty)) return indentMore(view);
  if (/^\s*([-*+]|\d+[.)])\s/.test(state.doc.lineAt(state.selection.main.head).text)) return indentMore(view);
  return insertTab(view);
};

export function create(parent, opts = {}) {
  const listeners = {};
  const fire = (type, e) => { for (const f of listeners[type] || []) f(e); return e.defaultPrevented; };

  const extensions = [
    history(),
    markdown({ base: markdownLanguage, extensions: [{ remove: ['SetextHeading'] }] }),
    keymap.of([{ key: 'Mod-Shift-ArrowUp', run: extendByLine(false) }, { key: 'Mod-Shift-ArrowDown', run: extendByLine(true) }, { key: 'Tab', run: tab }, { key: 'Shift-Tab', run: indentLess }, ...standardKeymap, ...historyKeymap]),
    indentUnit.of('    '),
    EditorState.tabSize.of(4),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({ spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off' }),
    // Typing "-", "*" or "+" at the start of an empty line also adds the space of a list marker.
    EditorView.inputHandler.of((view, from, to, text) => {
      if (!opts.autoBullet || !opts.autoBullet() || from !== to || !/^[-*+ ]$/.test(text)) return false;
      const line = view.state.doc.lineAt(from);
      const before = line.text.slice(0, from - line.from);
      if (line.to !== from) return false;
      // The space was already added after the marker, so a typed space is absorbed.
      if (text === ' ') return /^\s*[-*+] $/.test(before);
      if (/^\s*$/.test(before)) {
        view.dispatch({ changes: { from, insert: text + ' ' }, selection: { anchor: from + 2 }, userEvent: 'input.type' });
        return true;
      }
      // A second "*" or "-" right after the added space turns "* " into "**" / "--" again.
      const m = /^(\s*)([-*+]) $/.exec(before);
      if (m && m[2] === text && text !== '+') {
        view.dispatch({ changes: { from: from - 1, to: from, insert: text }, selection: { anchor: from }, userEvent: 'input.type' });
        return true;
      }
      return false;
    }),
    preview(opts),
    blockImages(opts),
    blockTables(),
    findField,
    rawAllowed,
    EditorView.updateListener.of((u) => {
      if (u.docChanged) fire('input', new Event('input'));
      if ((u.selectionSet || u.docChanged) && opts.onSelection) { const r = u.state.selection.main; opts.onSelection(r.to - r.from); }
    }),
    Prec.highest(EditorView.domEventHandlers({
      paste: (e) => fire('paste', e),
      drop: (e) => fire('drop', e),
      dragover: (e) => fire('dragover', e),
      keydown: (e) => { fire('keydown', e); return false; },
      blur: (e) => { fire('blur', e); return false; },
      mousedown: (e, view) => {
        if (e.button === 0 && e.target && e.target.closest && e.target.closest('.cm-tablewrap')) { e.preventDefault(); return enterTable(view, e.target); }
        if (e.button === 0 && e.target && e.target.closest && e.target.closest('.cm-hr')) {
          // A click on the divider puts the caret at the end of its line and shows the dashes for editing.
          const at = view.state.doc.lineAt(view.posAtDOM(e.target)).to;
          view.dispatch({ selection: { anchor: at }, effects: showRaw.of(null), userEvent: 'select.pointer' });
          view.focus();
          e.preventDefault();
          return true;
        }
        if (e.button !== 0 || !(e.ctrlKey || e.metaKey)) return false;
        const pos = view.posAtCoords({ x: e.clientX, y: e.clientY });
        const url = pos == null ? null : linkAt(view.state, pos);
        if (!url || !opts.openUrl) return false;
        e.preventDefault();
        opts.openUrl(url.replace(/^<|>$/g, ''));
        return true;
      },
    })),
  ];

  const make = (text) => EditorState.create({ doc: text, extensions });
  const view = new EditorView({ parent, state: make('') });
  const select = () => view.state.selection.main;

  return {
    view,
    dom: view.dom,
    get value() { return view.state.doc.toString(); },
    // Loading a note replaces the whole state, which also clears the undo history.
    set value(text) { view.setState(make(text)); },
    get length() { return view.state.doc.length; },
    get selectionStart() { return select().from; },
    get selectionEnd() { return select().to; },
    setSelectionRange(a, b) { view.dispatch({ selection: { anchor: a, head: b } }); },
    focus() { view.focus(); },
    toEnd() {
      const n = view.state.doc.length;
      view.dispatch({ selection: { anchor: n }, effects: EditorView.scrollIntoView(n, { y: 'end' }) });
    },
    insertText(text) {
      view.dispatch({ ...view.state.replaceSelection(text), scrollIntoView: true, userEvent: 'input.paste' });
    },
    setHighlights(ranges, cur) { view.dispatch({ effects: setFind.of({ ranges, cur }) }); },
    reveal(pos) { view.dispatch({ effects: EditorView.scrollIntoView(pos, { y: 'center' }) }); },
    replace(from, to, text) { view.dispatch({ changes: { from, to, insert: text } }); },
    refresh() { view.requestMeasure(); },
    // Toggle an inline mark (**, *, ~~) around the selection, or around nothing when the caret is alone.
    wrap(mark) {
      const { state } = view, doc = state.doc, n = mark.length;
      const changes = [];
      const ranges = state.selection.ranges.map((r) => {
        const inner = doc.sliceString(r.from, r.to);
        const before = doc.sliceString(Math.max(0, r.from - n), r.from), after = doc.sliceString(r.to, Math.min(doc.length, r.to + n));
        const lone = (str, side) => mark.length > 1 || (side === 'b' ? doc.sliceString(Math.max(0, r.from - n - 1), r.from - n) !== mark : doc.sliceString(r.to + n, r.to + n + 1) !== mark);
        if (before === mark && after === mark && lone(before, 'b') && lone(after, 'a')) {
          changes.push({ from: r.from - n, to: r.from, insert: '' }, { from: r.to, to: r.to + n, insert: '' });
          return { anchor: r.from - n, head: r.to - n };
        }
        if (inner.length > 2 * n && inner.startsWith(mark) && inner.endsWith(mark) && (mark.length > 1 || !inner.startsWith(mark + mark))) {
          changes.push({ from: r.from, to: r.from + n, insert: '' }, { from: r.to - n, to: r.to, insert: '' });
          return { anchor: r.from, head: r.to - 2 * n };
        }
        changes.push({ from: r.from, insert: mark }, { from: r.to, insert: mark });
        return r.empty ? { anchor: r.from + n } : { anchor: r.from + n, head: r.to + n };
      });
      view.dispatch({ changes, selection: EditorSelection.create(ranges.map((r) => EditorSelection.range(r.anchor, r.head ?? r.anchor))), userEvent: 'input', scrollIntoView: true });
    },
    addEventListener(type, fn, options) {
      if (type === 'wheel') view.dom.addEventListener('wheel', fn, options);
      else if (type === 'scroll') view.scrollDOM.addEventListener('scroll', fn);
      else (listeners[type] ||= []).push(fn);
    },
  };
}
