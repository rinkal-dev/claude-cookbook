// Isolated 2-frame Poly Haven + Sandbox v1 Look Test Renderer (KF2 + KF4 ONLY)
// Saves into `projects/1904-marathon/renders/gate1_polyhaven_test/`.
// Leaves ALL prior renders, sets/, sets_v2/, cast/, and locked libraries strictly untouched.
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
const OUT_DIR = path.join(EP, 'renders', 'gate1_polyhaven_test');

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(KIT, 'node_modules', 'playwright'));

const CACHE = path.join(os.tmpdir(), 'marathon1904_polyhaven_test_' + process.pid);
fs.rmSync(CACHE, { recursive: true, force: true });
fs.mkdirSync(path.join(CACHE, 'sheets'), { recursive: true });
for (const n of fs.readdirSync(LOCKED_PUPPETS).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(LOCKED_PUPPETS, n), path.join(CACHE, n));
}
for (const n of fs.readdirSync(EP_SHEETS).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(EP_SHEETS, n), path.join(CACHE, 'sheets', n));
}

const W = 720, H = 1280;
const HDRI = '/ep/assets/look_light/hdris/lonely_road_afternoon_puresky_1k.hdr';

const SHOTS = [
  {
    file: 'kf2_dust_14_finishers.png',
    setModule: '/ep/sets_v3/dust_road_v3.js',
    hdriUrl: HDRI,
    hdriStrength: 0.42,
    cam: { pos: [-0.75, -6.95, 2.76], aim: [-0.20, 4.10, 0.96], lens: 24 },
    cards: [
      // EXACTLY 14 staggering marathon finishers heading COHESIVELY FORWARD down the dusty course (unified Sandbox v1 crowd grammar!)
      { who: 'hicks',    pos: [-0.35, 0.20, 0], h: 1.70, view: '34', dir: 1, pose: 'flinch', face: 'hicks_grit' },
      { who: 'runner_b', pos: [1.38,  0.75, 0], h: 1.70, view: '34', dir: 1, pose: 'walk0',  face: 'run_panting_tilt' },
      { who: 'runner_a', pos: [-1.28, 1.55, 0], h: 1.66, view: '34', dir: 1, pose: 'walk1',  face: 'run_stoic_grit' },
      { who: 'runner_c', pos: [0.42,  2.15, 0], h: 1.66, view: '34', dir: 1, pose: 'crouch', face: 'run_dust_cough' },
      { who: 'runner_d', pos: [2.15,  2.55, 0], h: 1.72, view: '34', dir: 1, pose: 'walk1',  face: 'run_sun_squint' },
      { who: 'carvajal', pos: [-0.68, 3.55, 0], h: 1.64, view: '34', dir: 1, pose: 'walk0',  face: 'carvajal_startled' },
      { who: 'runner_b', pos: [1.22,  3.95, 0], h: 1.68, view: '34', dir: 1, pose: 'walk1',  face: 'run_strained_push' },
      { who: 'runner_a', pos: [-1.52, 5.15, 0], h: 1.66, view: '34', dir: 1, pose: 'crouch', face: 'run_drained_sigh' },
      { who: 'runner_d', pos: [-0.02, 5.35, 0], h: 1.70, view: '34', dir: 1, pose: 'walk0',  face: 'run_heavy_daze' },
      { who: 'runner_c', pos: [1.80,  5.65, 0], h: 1.66, view: '34', dir: 1, pose: 'crouch', face: 'run_weary_glance' },
      { who: 'runner_a', pos: [-0.98, 6.75, 0], h: 1.66, view: '34', dir: 1, pose: 'walk1',  face: 'run_sun_squint' },
      { who: 'runner_b', pos: [0.78,  7.05, 0], h: 1.68, view: '34', dir: 1, pose: 'walk0',  face: 'run_panting_tilt' },
      { who: 'runner_d', pos: [2.28,  7.35, 0], h: 1.68, view: '34', dir: 1, pose: 'crouch', face: 'run_dust_cough' },
      { who: 'runner_c', pos: [-0.18, 8.20, 0], h: 1.66, view: '34', dir: 1, pose: 'walk1',  face: 'run_stoic_grit' },
      // 3 foreground collapsed runners flattened cleanly along road (lieYaw 86-88, clear of well & frame edges!)
      { who: 'runner_a', pos: [-0.15, -2.15, 0], h: 1.64, view: 'side', pose: 'lie_back',  dir: 1,  face: 'run_collapsed_beat', lieYaw: 88 },
      { who: 'runner_d', pos: [0.58,  -1.15, 0], h: 1.62, view: 'side', pose: 'lie_front', dir: -1, face: 'run_drained_sigh',   lieYaw: -87 },
      { who: 'runner_b', pos: [2.10,   1.85, 0], h: 1.68, view: 'side', pose: 'lie_front', dir: -1, face: 'run_collapsed_beat', lieYaw: -86 },
    ],
  },
  {
    file: 'kf4_hicks_strychnine.png',
    setModule: '/ep/sets_v3/stadium_hicks_v3.js',
    hdriUrl: HDRI,
    hdriStrength: 0.42,
    // Cleaner framing so Trainer + full banker outfit/legs stand unobstructed beside the angled aid crate!
    cam: { pos: [-0.08, -4.62, 1.62], aim: [0.16, 0.42, 1.18], lens: 25 },
    cards: [
      { who: 'hicks',   pos: [-0.94, 0.44, 0], h: 1.74, view: 'front', pose: 'flinch',   dir: 1,  face: 'hicks_buffering', scale: 1.8 },
      { who: 'trainer', pos: [-0.02, 0.46, 0], h: 1.74, view: '34',    pose: 'hold_out', dir: -1, face: 'trainer_sly',     scale: 1.8 },
    ],
  },
];

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.hdr': 'application/octet-stream', '.bin': 'application/octet-stream',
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
  await page.goto(`${BASE}/ep/gate1_polyhaven_page.html`);
  await page.waitForFunction(() => window.__polyReady === true, { timeout: 25000 });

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
