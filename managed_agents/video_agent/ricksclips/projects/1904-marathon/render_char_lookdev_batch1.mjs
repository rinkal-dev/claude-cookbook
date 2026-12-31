// FAST PNG-only Batch 1 Character Look-Dev Renderer (ZERO video clips, ZERO MP4s, ZERO edits to locked files!)
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const EP = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(EP, '..', '..');
const KIT = path.join(WORKSPACE, 'RicksClips_V1.1_1_skill', 'RicksClips_Skill_V1.1', 'templates', 'threejs_film');
const OUT_DIR = path.join(EP, 'renders', 'char_lookdev_batch1_pngs');
fs.mkdirSync(OUT_DIR, { recursive: true });

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(KIT, 'node_modules', 'playwright'));

const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/char_lookdev_batch1_page.html') {
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return fs.createReadStream(path.join(EP, 'char_lookdev_batch1_page.html')).pipe(r);
  }
  r.writeHead(404); r.end('not found');
});
const port = await new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server.address().port)));

let browser;
try {
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', e => console.log('[page error]', e.message));
  await page.goto(`http://127.0.0.1:${port}/char_lookdev_batch1_page.html`);
  await page.waitForFunction(() => window.__batch1Ready === true, { timeout: 15000 });

  for (const [id, fn] of [
    ['runner9', 'batch1_01_runner9_well.png'],
    ['gambler', 'batch1_02_gambler.png'],
    ['archetype_c', 'batch1_03_archetype_c.png'],
  ]) {
    await page.evaluate(cid => window.renderChar(cid), id);
    const out = path.join(OUT_DIR, fn);
    await page.screenshot({ path: out, timeout: 30000 });
    console.log('saved', fn, `(${fs.statSync(out).size} bytes)`);
  }
} finally {
  if (browser) await browser.close();
  server.close();
}
