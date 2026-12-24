// Dev helper: renders the UI in Chromium with a mocked Tauri backend and checks key behaviours.
const { chromium } = require('playwright');
const path = require('path');
const os = require('os');

const mock = () => {
  const now = Date.now(), H = 3600e3;
  const notes = {
    '2026-12-24 16-08-51.txt': ['комментарии\n\nграфики хитмап в презентациях там неправильно ты отмечаешь цветом шрифта текста, не надо черным текст делать если темно синяя ячейка (слайды 9 18 25 26 27)', now - 0.2 * H],
    '2026-12-24 14-14-57.txt': ['const rows = data.filter(r => r.ok);\nconsole.log(rows.length);', now - 2 * H],
    '2026-12-24 12-00-00.txt': [Array.from({ length: 70 }, (_, i) => `строка ${i + 1} lorem ipsum`).join('\n') + '\n' + 'x'.repeat(61000), now - 5 * H],
    '2026-12-23 18-45-38.txt': ['купить молоко, хлеб, кофе', now - 20 * H],
    '2026-12-22 17-44-26.txt': ['план на неделю\n- отчёт\n- созвон с командой', now - 60 * H],
  };
  const calls = (window.__calls = []);
  window.__TAURI__ = {
    event: { listen: async () => {} },
    dialog: { open: async () => 'D:\\Notes' },
    core: { invoke: async (cmd, a = {}) => {
      calls.push([cmd, a]);
      switch (cmd) {
        case 'set_pinned': return null;
        case 'init': return { state: { sidebar: true, lastNote: '2026-12-24 16-08-51.txt' }, version: '1.0.1', dir: 'C:\\Users\\me\\Documents\\Drafter' };
        case 'set_state': case 'ready': case 'drop_if_empty': case 'open_folder': return null;
        case 'list_fonts': return ['Arial', 'Cambria', 'Consolas', 'Georgia', 'Segoe UI', 'Times New Roman', 'Verdana'];
        case 'check_update': return { current: '1.0.1', latest: '1.0.2', available: true, url: 'https://github.com/pavrostiva/drafter/releases/download/v1.0.2/Drafter-Setup-1.0.2.exe' };
        case 'install_update': return null;
        case 'set_notes_dir': return a.path;
        case 'note_created': return now;
        case 'note_exists': return a.name in notes;
        case 'read_note': return notes[a.name]?.[0] ?? '';
        case 'create_note': return '2026-12-24 17-00-00.txt';
        case 'save_note': notes[a.name] = [a.text, Date.now()]; return null;
        case 'trash_note': delete notes[a.name]; return null;
        case 'list_notes': return Object.entries(notes).filter(([, [t]]) => !a.query || t.toLowerCase().includes(a.query.toLowerCase()))
          .map(([name, [t, m]]) => ({ name, preview: t.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 4).join(' ').slice(0, 160), mtime: m, created: +new Date(name.slice(0, 10) + 'T' + name.slice(11, 19).replace(/-/g, ':')) }))
          .sort((x, y) => y.created - x.created);
      }
    } },
  };
};

(async () => {
  const b = await chromium.launch();
  for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 980, height: 620 }, colorScheme: scheme, locale: 'ru-RU' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await p.addInitScript(mock);
    await p.goto('file://' + path.resolve('ui/index.html'));
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(os.tmpdir(), `drafter-ui-${scheme}.png`) });
    if (scheme === 'light') {
      // Ctrl+T on the Russian layout: key is "е", physical code is KeyT.
      await p.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'е', code: 'KeyT', ctrlKey: true, bubbles: true, cancelable: true })));
      await p.waitForTimeout(200);
      console.log('ru Ctrl+T new note:', (await p.evaluate(() => window.__calls.filter((c) => c[0] === 'create_note').length)) > 1);
      await p.keyboard.type('hello');
      await p.waitForTimeout(500);
      console.log('saved:', JSON.stringify(await p.evaluate(() => window.__calls.filter((c) => c[0] === 'save_note'))));
      console.log('no "saved" label:', (await p.locator('#saved').count()) === 0);
      // character count
      await p.click('#gear');
      await p.waitForTimeout(300);
      await p.click('label.line:has(#sChars)');
      await p.screenshot({ path: path.join(os.tmpdir(), 'drafter-settings.png') });
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
      await p.click('[data-name="2026-12-24 12-00-00.txt"]');
      await p.waitForTimeout(300);
      console.log('chars:', await p.textContent('#chars'), '| title:', await p.textContent('#title'));
      // rebind "new note" to Ctrl+Alt+N via the recorder
      await p.click('#gear');
      await p.click('.krow:first-child .kbtn');
      await p.keyboard.press('Control+Alt+KeyN');
      console.log('rebound:', await p.textContent('.krow:first-child .kbtn'));
      await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
      // settings in a short window: everything must stay reachable
      await p.setViewportSize({ width: 460, height: 420 });
      await p.click('#gear');
      await p.waitForTimeout(300);
      await p.click('#fontBtn');
      await p.waitForTimeout(500);
      await p.click('.fopt:has-text("Georgia")');
      await p.waitForTimeout(300);
      console.log('font applied:', await p.evaluate(() => getComputedStyle(document.getElementById('editor')).fontFamily.slice(0, 20)));
      await p.click('#updBtn');
      await p.waitForTimeout(400);
      console.log('update text:', await p.textContent('#updText'), '| button:', await p.textContent('#updBtn'), '| gear dot:', await p.evaluate(() => document.getElementById('gear').classList.contains('dot')));
      await p.evaluate(() => document.querySelector('.card-body').scrollTo(0, 9999));
      await p.waitForTimeout(200);
      const r = await p.evaluate(() => { const c = document.querySelector('.card').getBoundingClientRect(); return [Math.round(c.top), Math.round(c.bottom), innerHeight]; });
      console.log('card top/bottom/viewport:', r.join(' / '));
      await p.screenshot({ path: path.join(os.tmpdir(), 'drafter-settings-small.png') });
      await p.keyboard.press('Escape');
      await p.setViewportSize({ width: 300, height: 520 });
      await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(os.tmpdir(), 'drafter-narrow.png') });
    }
    await ctx.close();
  }
  await b.close();
})();
