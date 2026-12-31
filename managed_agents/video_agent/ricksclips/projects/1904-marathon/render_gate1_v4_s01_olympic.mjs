// Gate 1 v4 — S01_olympic Exact Audio-Synced Renderer (`01.10-02.74s` | f0033-f0082 = 49 frames @ 30fps!)
// Outputs into `projects/1904-marathon/renders/gate1_v4_s01_olympic/`
// Zero edits to read-only folders, SHARED_ASSET_INDEX.json, prior renders/, or S01 v4d!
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
const LOCKED_PUPPETS = path.join(WORKSPACE, 'RicksClips_V1.1_1_skill', 'RicksClips_Skill_V1.1', 'templates', 'vector2d_characters', 'code');
const LOCKED_MOTION = path.join(WORKSPACE, 'RicksClips_V1.1_1_skill', 'RicksClips_Skill_V1.1', 'templates', 'motion_styles');
const EP_SHEETS = path.join(EP, 'cast', 'sheets');
const MASTER_WAV = path.join(EP, 'marathon_1904_master_v1.wav');
const OUT_DIR = path.join(EP, 'renders', 'gate1_v4_s01_olympic');
const FRAME_DIR = path.join(os.tmpdir(), 's01_olympic_frames_' + process.pid);

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(KIT, 'node_modules', 'playwright'));

const CACHE = path.join(os.tmpdir(), 'marathon1904_oly_' + process.pid);
const CACHE_PUPPETS = path.join(CACHE, 'puppets');
const CACHE_MOTION = path.join(CACHE, 'motion');
fs.rmSync(CACHE, { recursive: true, force: true });
fs.rmSync(FRAME_DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(CACHE_PUPPETS, 'sheets'), { recursive: true });
fs.mkdirSync(path.join(CACHE_MOTION, 'moves'), { recursive: true });
fs.mkdirSync(FRAME_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

for (const n of fs.readdirSync(LOCKED_PUPPETS).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(LOCKED_PUPPETS, n), path.join(CACHE_PUPPETS, n));
}
for (const n of fs.readdirSync(EP_SHEETS).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(EP_SHEETS, n), path.join(CACHE_PUPPETS, 'sheets', n));
}
for (const n of fs.readdirSync(LOCKED_MOTION).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(LOCKED_MOTION, n), path.join(CACHE_MOTION, n));
}
for (const n of fs.readdirSync(path.join(LOCKED_MOTION, 'moves')).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(LOCKED_MOTION, 'moves', n), path.join(CACHE_MOTION, 'moves', n));
}

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.hdr': 'application/octet-stream', '.bin': 'application/octet-stream',
  '.ttf': 'font/ttf',
};
const ROOTS = { kit: KIT, ep: EP, puppets: CACHE_PUPPETS, motion: CACHE_MOTION };

const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/favicon.ico') { r.writeHead(204); return r.end(); }
  const vm = /^\/vector2d_characters\/code\/(.*)$/.exec(u);
  const m = vm ? ['match', 'puppets', vm[1]] : /^\/(kit|ep|puppets|motion)\/(.*)$/.exec(u);
  const f = m && path.normalize(path.join(ROOTS[m[1]], m[2]));
  if (!f || !f.startsWith(ROOTS[m[1]]) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    r.writeHead(404); return r.end('not found');
  }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(r);
});

const port = await new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server.address().port)));
const BASE = `http://127.0.0.1:${port}`;
const W = 720, H = 1280, N_FRAMES = 49; // EXACT S01_olympic f0033-f0082 = 49 frames (1.633s @ 30fps!)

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
  await page.goto(`${BASE}/ep/gate1_v4_s01_olympic_page.html`);
  await page.waitForFunction(() => window.__olyReady === true, { timeout: 30000 });
  const initRes = await page.evaluate(() => window.initOlympic());
  console.log('init:', JSON.stringify(initRes));

  for (let i = 0; i < N_FRAMES; i++) {
    const t = i / (N_FRAMES - 1);
    await page.evaluate(tv => window.renderOlympicAt(tv), t);
    const fPath = path.join(FRAME_DIR, `f${String(i).padStart(4, '0')}.png`);
    await page.screenshot({ path: fPath });
    if (i === 0)  fs.copyFileSync(fPath, path.join(OUT_DIR, 's01_olympic_01_open.png'));
    if (i === 24) fs.copyFileSync(fPath, path.join(OUT_DIR, 's01_olympic_02_mid.png'));
    if (i === 48) fs.copyFileSync(fPath, path.join(OUT_DIR, 's01_olympic_03_end.png'));
  }
  const mp4Out = path.join(OUT_DIR, 's01_olympic_clip.mp4');
  // Mux exact read-only 1.10-2.7333s slice of marathon_1904_master_v1.wav ("on an Olympic marathon with")
  execSync(`ffmpeg -y -framerate 30 -i "${path.join(FRAME_DIR, 'f%04d.png')}" -ss 1.10 -t 1.633333 -i "${MASTER_WAV}" -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k -shortest -movflags +faststart "${mp4Out}"`, { stdio: 'inherit' });
  for (const fn of ['s01_olympic_01_open.png', 's01_olympic_02_mid.png', 's01_olympic_03_end.png', 's01_olympic_clip.mp4']) {
    const fp = path.join(OUT_DIR, fn);
    console.log('saved', fn, `(${fs.statSync(fp).size} bytes)`);
  }
} finally {
  if (browser) await browser.close();
  server.close();
  fs.rmSync(CACHE, { recursive: true, force: true });
  fs.rmSync(FRAME_DIR, { recursive: true, force: true });
}