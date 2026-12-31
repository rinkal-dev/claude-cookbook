// S01b v5 Dressed Stone & Soft Character Blend Renderer (`02.733-03.967s` | f0082-f0119 = 37 frames @ 30fps!)
// Outputs strictly into `projects/1904-marathon/renders/s01b_v5_stone_blend/` (keeps v1..v4 & all read-only assets intact!)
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
const EP_SHEETS = path.join(EP, 'cast', 'sheets');
const MASTER_WAV = path.join(EP, 'marathon_1904_master_v1.wav');
const OUT_DIR = path.join(EP, 'renders', 's01b_v5_stone_blend');
const FRAME_DIR = path.join(os.tmpdir(), 's01b_v5_frames_' + process.pid);

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(KIT, 'node_modules', 'playwright'));

const CACHE = path.join(os.tmpdir(), 'marathon1904_s01b_v5_' + process.pid);
const CACHE_PUPPETS = path.join(CACHE, 'puppets');
fs.rmSync(CACHE, { recursive: true, force: true });
fs.rmSync(FRAME_DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(CACHE_PUPPETS, 'sheets'), { recursive: true });
fs.mkdirSync(FRAME_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

for (const n of fs.readdirSync(LOCKED_PUPPETS).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(LOCKED_PUPPETS, n), path.join(CACHE_PUPPETS, n));
}
for (const n of fs.readdirSync(EP_SHEETS).filter(f => f.endsWith('.mjs'))) {
  fs.copyFileSync(path.join(EP_SHEETS, n), path.join(CACHE_PUPPETS, 'sheets', n));
}

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.hdr': 'application/octet-stream', '.bin': 'application/octet-stream',
  '.ttf': 'font/ttf',
};
const ROOTS = { kit: KIT, ep: EP, puppets: CACHE_PUPPETS };

const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/favicon.ico') { r.writeHead(204); return r.end(); }
  const vm = /^\/vector2d_characters\/code\/(.*)$/.exec(u);
  const m = vm ? ['match', 'puppets', vm[1]] : /^\/(kit|ep|puppets)\/(.*)$/.exec(u);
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
const START_S = 82 / 30;      // 2.733333 s (f0082)
const N_FRAMES = 37;          // f0082-f0119 = 37 frames (1.233333 s @ 30fps!)
const DUR_S = N_FRAMES / 30;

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
  await page.goto(`${BASE}/ep/gate1_v4_s01b_v5_page.html`);
  await page.waitForFunction(() => window.__s01bv5Ready === true, { timeout: 30000 });
  const initRes = await page.evaluate(() => window.initS01bV5());
  fs.writeFileSync(path.join(OUT_DIR, 'active_assets_audit.json'), JSON.stringify(initRes, null, 2));
  console.log('init:', JSON.stringify({
    ok: initRes.ok, envIntensity: initRes.envIntensity,
    grassTuftInstances: initRes.grassTuftInstances,
    stoneBlockCount: initRes.stoneBlockCount,
    activeAssetEntries: initRes.activeAssets.length,
    sfxCues: initRes.gate4_sfx_cues.length,
  }));

  for (let i = 0; i < N_FRAMES; i++) {
    const info = await page.evaluate(fi => window.renderS01bV5At(fi), i);
    const fPath = path.join(FRAME_DIR, `f${String(i).padStart(4, '0')}.png`);
    await page.screenshot({ path: fPath, timeout: 60000 });
    if (i === 0)  fs.copyFileSync(fPath, path.join(OUT_DIR, 's01b_v5_01_start.png'));
    if (i === 18) fs.copyFileSync(fPath, path.join(OUT_DIR, 's01b_v5_02_mid.png'));
    if (i === 36) fs.copyFileSync(fPath, path.join(OUT_DIR, 's01b_v5_03_end.png'));
    if (i === 8 || i === 15 || i === 29) console.log('cue frame', i, `(global f${82 + i} / ${((82 + i) / 30).toFixed(3)}s):`, JSON.stringify(info));
  }

  const mp4Out = path.join(OUT_DIR, 's01b_v5_water_well_clip.mp4');
  execSync(`ffmpeg -y -framerate 30 -i "${path.join(FRAME_DIR, 'f%04d.png')}" -ss ${START_S.toFixed(6)} -t ${DUR_S.toFixed(6)} -i "${MASTER_WAV}" -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k -shortest -movflags +faststart "${mp4Out}"`, { stdio: 'inherit' });
  for (const fn of ['s01b_v5_01_start.png', 's01b_v5_02_mid.png', 's01b_v5_03_end.png', 's01b_v5_water_well_clip.mp4', 'active_assets_audit.json']) {
    const fp = path.join(OUT_DIR, fn);
    console.log('saved', fn, `(${fs.statSync(fp).size} bytes)`);
  }
} finally {
  if (browser) await browser.close();
  server.close();
  fs.rmSync(CACHE, { recursive: true, force: true });
  fs.rmSync(FRAME_DIR, { recursive: true, force: true });
}
