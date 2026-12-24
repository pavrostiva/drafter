// Dev helper: renders the UI in Chromium with a mocked Tauri backend.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 980, height: 620 }, colorScheme: scheme, locale: 'ru-RU' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await p.addInitScript(() => {
      const now = Date.now(), H = 3600e3;
      const notes = {
        '2026-12-24 16-08-51.txt': ['комментарии\n\nграфики хитмап в презентациях там неправильно ты отмечаешь цветом шрифта текста, не надо черным текст делать если темно синяя ячейка (слайды 9 18 25 26 27)', now - 0.2 * H],
        '2026-12-24 14-14-57.txt': ['const rows = data.filter(r => r.ok);\nconsole.log(rows.length);', now - 2 * H],
        '2026-12-24 12-00-00.txt': [Array.from({length: 60}, (_, i) => `строка ${i + 1} lorem ipsum` + (i % 20 === 7 ? ' хитмап' : '')).join('\n'), now - 5 * H],
        '2026-12-23 18-45-38.txt': ['купить молоко, хлеб, кофе', now - 20 * H],
        '2026-12-22 17-44-26.txt': ['план на неделю\n- отчёт\n- созвон с командой', now - 60 * H],
        '2026-11-19 22-19-09.txt': ['идея для приложения: блокнот без кнопки сохранить', now - 35 * 24 * H],
      };
      const calls = [];
      window.__calls = calls;
      let handlers = {};
      window.__TAURI__ = {
        event: { listen: async (n, f) => { handlers[n] = f; } },
        core: { invoke: async (cmd, a = {}) => {
          calls.push([cmd, a]);
          switch (cmd) {
            case 'init': return { state: { sidebar: true, lastNote: '2026-12-24 16-08-51.txt' }, version: '1.0.0', dir: 'C:\\Users\\me\\Documents\\Drafter' };
            case 'set_state': case 'ready': case 'drop_if_empty': case 'open_folder': return null;
            case 'note_exists': return a.name in notes;
            case 'read_note': return notes[a.name]?.[0] ?? '';
            case 'create_note': return '2026-12-24 17-00-00.txt';
            case 'save_note': notes[a.name] = [a.text, Date.now()]; return null;
            case 'trash_note': delete notes[a.name]; return null;
            case 'list_notes': return Object.entries(notes).filter(([n, [t]]) => !a.query || t.toLowerCase().includes(a.query.toLowerCase()))
              .map(([name, [t, m]]) => ({ name, preview: t.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 4).join(' ').slice(0, 160), mtime: m, created: m }))
              .sort((x, y) => y.mtime - x.mtime);
          }
        } },
      };
    });
    await p.goto('file://' + path.resolve('ui/index.html'));
    await p.waitForTimeout(500);
    await p.screenshot({ path: require('os').tmpdir() + `/drafter-ui-${scheme}.png` });
    if (scheme === 'light') {
      await p.click('[data-name="2026-12-24 12-00-00.txt"]');
      await p.waitForTimeout(300);
      await p.keyboard.press('Control+f');
      await p.keyboard.type('хитмап');
      await p.waitForTimeout(500);
      console.log('count:', await p.textContent('#count'), 'marks:', await p.locator('#hl mark').count());
      await p.keyboard.press('Enter');
      await p.waitForTimeout(600);
      console.log('after next:', await p.textContent('#count'), 'scrollTop:', await p.evaluate(() => document.getElementById('editor').scrollTop));
      await p.screenshot({ path: require('os').tmpdir() + '/drafter-find.png' });
      await p.click('#scopeAll');
      await p.waitForTimeout(400);
      console.log('all-notes search value:', await p.inputValue('#search'), 'items:', await p.locator('.item').count(), 'find closed:', !(await p.evaluate(() => document.getElementById('find').classList.contains('open'))));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(100);
      // behaviour checks
      await p.keyboard.press('Control+t');
      await p.waitForTimeout(200);
      await p.keyboard.type('новая заметка');
      await p.waitForTimeout(600);
      const calls = await p.evaluate(() => window.__calls.filter(c => c[0] === 'save_note'));
      console.log('saves:', JSON.stringify(calls));
      await p.keyboard.press('Control+o');
      console.log('sidebar hidden:', await p.evaluate(() => !document.body.classList.contains('side')));
    }
    await ctx.close();
  }
  await b.close();
})();
