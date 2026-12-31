// S02 v2 Part 2A — Re-timed to S01_olympic Audio Slot (`01.10-02.74s` | f0033-f0082 = 49 frames @ 30fps!)
// Outputs into `projects/1904-marathon/renders/s02_v2_part2a_retimed_49f/`
// Leaves prior `s02_v2_part2a/` (39f), `s01_olympic`, locked `S01 v4d`, and ALL read-only folders untouched!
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
const OUT_DIR = path.join(EP, 'renders', 's02_v2_part2a_retimed_49f');
const FRAME_DIR = path.join(os.tmpdir(), 's02_v2_part2a_49f_frames_' + process.pid);

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(KIT, 'node_modules', 'playwright'));

const CACHE = path.join(os.tmpdir(), 'marathon1904_s02_2a_49f_' + process.pid);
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
const W = 720, H = 1280;
const N_FRAMES = 49;            // EXACT S01_olympic: f0033-f0082 = 49 frames @ 30fps!
const DUR_S = N_FRAMES / 30;    // 1.633333 s (01.10 -> 02.7333 s; audio slice 01.10 -> 02.74 s)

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
  await page.goto(`${BASE}/ep/gate1_v4_s02_part2a_49f_page.html`);
  await page.waitForFunction(() => window.__s02Ready === true, { timeout: 30000 });
  const initRes = await page.evaluate(() => window.initS02());
  console.log('init:', JSON.stringify(initRes));

  for (let i = 0; i < N_FRAMES; i++) {
    const t = i / (N_FRAMES - 1);
    await page.evaluate(tv => window.renderS02At(tv), t);
    const fPath = path.join(FRAME_DIR, `f${String(i).padStart(4, '0')}.png`);
    await page.screenshot({ path: fPath, timeout: 60000 });
    if (i === 0)  fs.copyFileSync(fPath, path.join(OUT_DIR, 's02_v2_part2a_49f_01_start.png'));
    if (i === 24) fs.copyFileSync(fPath, path.join(OUT_DIR, 's02_v2_part2a_49f_02_mid_weave.png'));
    if (i === 48) fs.copyFileSync(fPath, path.join(OUT_DIR, 's02_v2_part2a_49f_03_end_handoff.png'));
  }

  const mp4Out = path.join(OUT_DIR, 's02_v2_part2a_49f_clip.mp4');
  // Mux strictly to 01.10-02.733333s (49 frames @ 30fps) of read-only marathon_1904_master_v1.wav ("on an Olympic marathon with")
  execSync(`ffmpeg -y -framerate 30 -i "${path.join(FRAME_DIR, 'f%04d.png')}" -ss 1.10 -t ${DUR_S.toFixed(6)} -i "${MASTER_WAV}" -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k -shortest -movflags +faststart "${mp4Out}"`, { stdio: 'inherit' });
  for (const fn of ['s02_v2_part2a_49f_01_start.png', 's02_v2_part2a_49f_02_mid_weave.png', 's02_v2_part2a_49f_03_end_handoff.png', 's02_v2_part2a_49f_clip.mp4']) {
    const fp = path.join(OUT_DIR, fn);
    console.log('saved', fn, `(${fs.statSync(fp).size} bytes)`);
  }
} finally {
  if (browser) await browser.close();
  server.close();
  fs.rmSync(CACHE, { recursive: true, force: true });
  fs.rmSync(FRAME_DIR, { recursive: true, force: true });
}
