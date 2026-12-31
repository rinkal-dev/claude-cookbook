// Gate 1 static keyframe renderer for `projects/1904-marathon/`
// Renders 6 clean, textless, debug-label-free 9:16 draft-lit stills using the locked vector2d cast + three.js sets.
import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const EP = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(EP, '..', '..');
const KIT = path.join(WORKSPACE, 'RicksClips_V1.1_1_skill', 'RicksClips_Skill_V1.1', 'templates', 'threejs_film');
const LOCKED_PUPPETS = path.join(WORKSPACE, 'RicksClips_V1.1_1_skill', 'RicksClips_Skill_V1.1', 'templates', 'vector2d_characters', 'code');
const EP_SHEETS = path.join(EP, 'cast', 'sheets');
const OUT_DIR = path.join(EP, 'gate1_keyframes');

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(KIT, 'node_modules', 'playwright'));

// Copy locked character package + episode sheet into a temp cache so locked files are NEVER modified
const CACHE = path.join(os.tmpdir(), 'marathon1904_gate1_puppets_' + process.pid);
fs.rmSync(CACHE, { recursive: true, force: true });
fs.mkdirSync(path.join(CACHE, 'sheets'), { recursive: true });
for (const n of fs.readdirSync(LOCKED_PUPPETS).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(LOCKED_PUPPETS, n), path.join(CACHE, n));
}
for (const n of fs.readdirSync(EP_SHEETS).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(EP_SHEETS, n), path.join(CACHE, 'sheets', n));
}

// 6 locked Gate 1 keyframes (draft/base lighting, clean textless 720x1280 9:16 stills)
const W = 720, H = 1280;
const SHOTS = [
  {
    file: 'kf1_opening_hook.png',
    setModule: '/ep/sets/desk_table.js',
    mode: 'opening',
    cam: { pos: [0.16, -2.65, 2.08], aim: [0.0, 0.30, 1.32], lens: 26 },
    cards: [
      { who: 'organizer', pos: [0.0, 1.15, 0.0], h: 1.98, view: 'front', pose: 'hands_hips', dir: 1, face: 'troll', scale: 1.8 },
    ],
  },
  {
    file: 'kf2_dust_14_finishers.png',
    setModule: '/ep/sets/dust_road.js',
    mode: 'collapse',
    cam: { pos: [0.0, -6.2, 2.75], aim: [0.0, 4.4, 0.85], lens: 24 },
    cards: [
      // EXACTLY 14 staggering finishers spaced cleanly across the dusty road
      { who: 'hicks',    pos: [-0.92, 0.4, 0], h: 1.70, view: 'front', pose: 'flinch',     dir: 1,  face: 'deadInside' },
      { who: 'runner_b', pos: [0.95,  0.5, 0], h: 1.70, view: '34',    pose: 'walk0',      dir: -1, face: 'sick' },
      { who: 'runner_a', pos: [-2.02, 1.5, 0], h: 1.66, view: '34',    pose: 'walk1',      dir: 1,  face: 'tired' },
      { who: 'runner_c', pos: [0.0,   1.8, 0], h: 1.66, view: 'front', pose: 'crouch',     dir: 1,  face: 'strain' },
      { who: 'runner_d', pos: [2.05,  1.9, 0], h: 1.72, view: '34',    pose: 'crouch',     dir: -1, face: 'tired' },
      { who: 'carvajal', pos: [-1.08, 3.2, 0], h: 1.64, view: 'front', pose: 'walk0',      dir: 1,  face: 'confused' },
      { who: 'runner_b', pos: [1.18,  3.3, 0], h: 1.68, view: '34',    pose: 'walk1',      dir: -1, face: 'ko' },
      { who: 'runner_a', pos: [-2.35, 4.5, 0], h: 1.66, view: 'front', pose: 'crouch',     dir: 1,  face: 'sick' },
      { who: 'runner_d', pos: [-0.35, 4.8, 0], h: 1.70, view: '34',    pose: 'walk0',      dir: 1,  face: 'tired' },
      { who: 'runner_c', pos: [1.75,  5.0, 0], h: 1.66, view: 'front', pose: 'crouch',     dir: -1, face: 'strain' },
      { who: 'runner_a', pos: [-1.45, 6.2, 0], h: 1.66, view: 'front', pose: 'walk1',      dir: 1,  face: 'tired' },
      { who: 'runner_b', pos: [0.62,  6.5, 0], h: 1.68, view: '34',    pose: 'walk0',      dir: -1, face: 'deadInside' },
      { who: 'runner_d', pos: [2.42,  6.8, 0], h: 1.68, view: 'front', pose: 'crouch',     dir: -1, face: 'sick' },
      { who: 'runner_c', pos: [-0.52, 7.8, 0], h: 1.66, view: 'front', pose: 'walk1',      dir: 1,  face: 'tired' },
      // Collapsed / dropped-out runners pulled clearly inside frame on the foreground road shoulders!
      { who: 'runner_d', pos: [-1.85, -1.35, 0], h: 1.68, view: 'side', pose: 'lie_back',  dir: 1,  face: 'ko',         lieYaw: 18 },
      { who: 'runner_c', pos: [1.78,  -1.15, 0], h: 1.68, view: 'side', pose: 'lie_front', dir: -1, face: 'deadInside', lieYaw: -16 },
      { who: 'runner_a', pos: [-0.15, -1.85, 0], h: 1.66, view: 'side', pose: 'lie_back',  dir: 1,  face: 'sick',       lieYaw: 6 },
      { who: 'runner_b', pos: [2.15,   3.0,  0], h: 1.68, view: 'side', pose: 'lie_front', dir: -1, face: 'ko',         lieYaw: -12 },
    ],
  },
  {
    file: 'kf3_lorz_car.png',
    setModule: '/ep/sets/dust_road.js',
    mode: 'mile9',
    cam: { pos: [-1.15, -3.15, 1.92], aim: [0.42, 3.25, 1.48], lens: 25 },
    cards: [
      { who: 'lorz', pos: [-0.72, 3.12, 0.88], h: 1.72, view: '34', dir: 1, pose: 'cheer', face: 'laugh', scale: 1.7 },
    ],
  },
  {
    file: 'kf4_hicks_strychnine.png',
    setModule: '/ep/sets/stadium_hicks.js',
    mode: 'hicks',
    cam: { pos: [0.22, -4.18, 1.62], aim: [0.16, 0.50, 1.22], lens: 26 },
    cards: [
      { who: 'hicks',   pos: [-0.68, 0.35, 0], h: 1.74, view: 'front', pose: 'flinch',   dir: 1,  face: 'ko',    scale: 1.8 },
      { who: 'trainer', pos: [0.42,  0.40, 0], h: 1.74, view: '34',    pose: 'hold_out', dir: -1, face: 'proud', scale: 1.8 },
    ],
  },
  {
    file: 'kf5_carvajal_orchard.png',
    setModule: '/ep/sets/orchard_carvajal.js',
    mode: 'orchard',
    cam: { pos: [0.18, -3.85, 1.54], aim: [0.12, 0.60, 1.15], lens: 26 },
    cards: [
      { who: 'carvajal',     pos: [-0.68, 0.45, 0], h: 1.68, view: '34', dir: 1,  pose: 'shrug',     face: 'shocked', scale: 1.8 },
      { who: 'judge_boater', pos: [0.56,  0.55, 0], h: 1.76, view: '34', dir: -1, pose: 'point_out', face: 'proud',   scale: 1.8 },
    ],
  },
  {
    file: 'kf6_ending_record_book.png',
    setModule: '/ep/sets/desk_table.js',
    mode: 'ending',
    cam: { pos: [-0.14, -2.55, 2.04], aim: [0.0, 0.25, 1.28], lens: 26 },
    cards: [
      { who: 'organizer', pos: [0.0, 1.18, 0.0], h: 1.96, view: 'front', pose: 'hands_hips', dir: 1, face: 'deadInside', scale: 1.8 },
    ],
  },
];

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
};
const ROOTS = { kit: KIT, ep: EP, puppets: CACHE };

const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const m = /^\/(kit|ep|puppets)\/(.*)$/.exec(u);
  const f = m && path.normalize(path.join(ROOTS[m[1]], m[2]));
  if (!f || !f.startsWith(ROOTS[m[1]]) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    r.writeHead(404); return r.end('not found');
  }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(r);
});

fs.mkdirSync(OUT_DIR, { recursive: true });
const port = await new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server.address().port)));
const BASE = `http://127.0.0.1:${port}`;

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
  await page.goto(`${BASE}/ep/gate1_page.html`);
  await page.waitForFunction(() => window.__gate1Ready === true, { timeout: 20000 });

  for (const s of SHOTS) {
    await page.evaluate(cfg => window.renderShot(cfg), { W, H, ...s });
    const outPath = path.join(OUT_DIR, s.file);
    await page.screenshot({ path: outPath });
    console.log('rendered', s.file, `(${fs.statSync(outPath).size} bytes)`);
  }
} finally {
  if (browser) await browser.close();
  server.close();
  fs.rmSync(CACHE, { recursive: true, force: true });
}
