const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const svg = fs.readFileSync('src-tauri/icons/icon.svg', 'utf8');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 512, height: 512 } });
  const sizes = [16, 24, 32, 48, 64, 128, 256, 512]; const pngs = {};
  for (const s of sizes) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width=${s} height=${s}></body>`);
    pngs[s] = await p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: s, height: s } });
  }
  await b.close();
  fs.writeFileSync('src-tauri/icons/icon.png', pngs[512]);
  fs.writeFileSync('src-tauri/icons/128x128.png', pngs[128]);
  fs.writeFileSync('src-tauri/icons/128x128@2x.png', pngs[256]);
  fs.writeFileSync('src-tauri/icons/32x32.png', pngs[32]);
  const ico = [16, 24, 32, 48, 64, 128, 256];
  const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4);
  let off = 6 + 16 * ico.length; const dirs = [], data = [];
  for (const s of ico) { const d = Buffer.alloc(16); d[0] = s % 256; d[1] = s % 256; d.writeUInt16LE(1, 4); d.writeUInt16LE(32, 6); d.writeUInt32LE(pngs[s].length, 8); d.writeUInt32LE(off, 12); off += pngs[s].length; dirs.push(d); data.push(pngs[s]); }
  fs.writeFileSync('src-tauri/icons/icon.ico', Buffer.concat([head, ...dirs, ...data]));
})();
