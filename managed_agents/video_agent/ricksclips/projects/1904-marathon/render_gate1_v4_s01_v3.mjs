// Gate 1 v4 — S01 v3 Opposite-Side Desk-Only Cold Open Renderer (`_v3` outputs in `renders/gate1_v4_fixes/`)
// Zero edits to read-only folders, prior renders/, or v1/v2 S01 test files!
import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const EP = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(EP, '..', '..');
const KIT = path.join(WORKSPACE, 'RicksClips_V1.1_1_skill', 'RicksClips_Skill_V1.1', 'templates', 'threejs_film');
const OUT_DIR = path.join(EP, 'renders', 'gate1_v4_fixes');
const FRAME_DIR = path.join(os.tmpdir(), 's01_v4v3_frames_' + process.pid);

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(KIT, 'node_modules', 'playwright'));

fs.rmSync(FRAME_DIR, { recursive: true, force: true });
fs.mkdirSync(FRAME_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.hdr': 'application/octet-stream', '.bin': 'application/octet-stream',
};
const ROOTS = { kit: KIT, ep: EP };

const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/favicon.ico') { r.writeHead(204); return r.end(); }
  const m = /^\/(kit|ep)\/(.*)$/.exec(u);
  const f = m && path.normalize(path.join(ROOTS[m[1]], m[2]));
  if (!f || !f.startsWith(ROOTS[m[1]]) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    r.writeHead(404); return r.end('not found');
  }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(r);
});

const port = await new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server.address().port)));
const BASE = `http://127.0.0.1:${port}`;
const W = 720, H = 1280, N_FRAMES = 75; // 2.50s @ 30fps (brief oil-lamp open -> drift -> live signing!)

let browser;
try {
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') console.log('[page]', m.text()); });
  page.on('pageerror', e => console.log('[page error]', e.message));
  await page.goto(`${BASE}/ep/gate1_v4_s01_v3_page.html`);
  await page.waitForFunction(() => window.__s01v3Ready === true, { timeout: 30000 });
  await page.evaluate(() => window.initS01V3());

  for (let i = 0; i < N_FRAMES; i++) {
    const t = i / (N_FRAMES - 1);
    await page.evaluate(tv => window.renderS01V3At(tv), t);
    const fPath = path.join(FRAME_DIR, `f${String(i).padStart(4, '0')}.png`);
    await page.screenshot({ path: fPath });
    if (i === 8)  fs.copyFileSync(fPath, path.join(OUT_DIR, 's01_01_lamp_open_v3.png'));
    if (i === 52) fs.copyFileSync(fPath, path.join(OUT_DIR, 's01_02_mid_signing_v3.png'));
    if (i === 74) fs.copyFileSync(fPath, path.join(OUT_DIR, 's01_03_signed_focus_v3.png'));
  }
  const mp4Out = path.join(OUT_DIR, 's01_test_clip_v3.mp4');
  execSync(`ffmpeg -y -framerate 30 -i "${path.join(FRAME_DIR, 'f%04d.png')}" -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart "${mp4Out}"`, { stdio: 'inherit' });
  for (const fn of ['s01_01_lamp_open_v3.png', 's01_02_mid_signing_v3.png', 's01_03_signed_focus_v3.png', 's01_test_clip_v3.mp4']) {
    const fp = path.join(OUT_DIR, fn);
    console.log('saved', fn, `(${fs.statSync(fp).size} bytes)`);
  }
} finally {
  if (browser) await browser.close();
  server.close();
  fs.rmSync(FRAME_DIR, { recursive: true, force: true });
}