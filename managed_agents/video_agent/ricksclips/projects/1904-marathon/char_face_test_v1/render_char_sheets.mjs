// ISOLATED SANDBOX CHARACTER SHEET RENDERER
// Writes PNGs ONLY into `projects/1904-marathon/char_face_test_v1/`.
// Copies locked puppet package + marathon cast sheet into os.tmpdir() (read-only originals untouched!) and removes temp cache on exit.
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath, pathToFileURL } from 'url';
import { createRequire } from 'module';
import { makeSandboxKit } from './sandbox_faces.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EP = path.resolve(HERE, '..');
const WORKSPACE = path.resolve(EP, '..', '..');
const KIT = path.join(WORKSPACE, 'RicksClips_V1.1_1_skill', 'RicksClips_Skill_V1.1', 'templates', 'threejs_film');
const LOCKED_PUPPETS = path.join(WORKSPACE, 'RicksClips_V1.1_1_skill', 'RicksClips_Skill_V1.1', 'templates', 'vector2d_characters', 'code');
const EP_SHEETS = path.join(EP, 'cast', 'sheets');

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(KIT, 'node_modules', 'playwright'));

const CACHE = path.join(os.tmpdir(), 'marathon1904_char_face_test_' + process.pid);
fs.rmSync(CACHE, { recursive: true, force: true });
fs.mkdirSync(path.join(CACHE, 'sheets'), { recursive: true });

try {
  for (const n of fs.readdirSync(LOCKED_PUPPETS).filter(f => f.endsWith('.mjs'))) {
    fs.copyFileSync(path.join(LOCKED_PUPPETS, n), path.join(CACHE, n));
  }
  for (const n of fs.readdirSync(EP_SHEETS).filter(f => f.endsWith('.mjs'))) {
    fs.copyFileSync(path.join(EP_SHEETS, n), path.join(CACHE, 'sheets', n));
  }

  const imp = rel => import(pathToFileURL(path.join(CACHE, rel)).href);
  const [char2d, memes, hairLib, headWear, faceGear, castkit, epSheet] = await Promise.all([
    imp('char2d.mjs'),
    imp('memes.mjs'),
    imp('hair_lib.mjs'),
    imp('head_wear.mjs'),
    imp('face_gear.mjs'),
    imp('castkit.mjs'),
    imp('sheets/marathon.mjs'),
  ]);

  const baseCastMap = Object.fromEntries(epSheet.CAST.map(c => [c.name, c]));
  const { buildSandboxSpecs, renderPortraitSvg } = makeSandboxKit({ char2d, memes, hairLib, headWear, faceGear, castkit });
  const sb = buildSandboxSpecs(baseCastMap);

  const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CHROME_PATH) ? CHROME_PATH : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1120 }, deviceScaleFactor: 1 });

  const CSS = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      background: #efe9de;
      color: #2a1a1f;
      padding: 28px 34px;
    }
    .hdr { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 3px solid #2a1a1f; padding-bottom: 10px; margin-bottom: 20px; }
    .hdr h1 { font-size: 28px; font-weight: 800; letter-spacing: -0.3px; }
    .hdr .sub { font-size: 14px; font-weight: 600; color: #64534d; }
    .sec-title { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.2px; color: #6b5850; margin: 14px 0 8px; }
    .row { display: grid; gap: 16px; }
    .card {
      background: #f9f6f0;
      border: 2.5px solid #2a1a1f;
      border-radius: 12px;
      padding: 10px 8px 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      box-shadow: 0 4px 0 rgba(42,26,31,0.09);
    }
    .card.before { background: #f2e8e6; border-color: #7b4846; }
    .card.after { background: #f1f6f1; border-color: #365d43; }
    .card.base { background: #f5f2eb; border-color: #2a1a1f; }
    .card svg { display: block; max-width: 100%; height: auto; }
    .lbl { font-size: 15px; font-weight: 800; margin-top: 6px; text-align: center; }
    .tag { font-size: 12px; font-weight: 600; color: #695851; margin-top: 2px; text-align: center; }
    .badge {
      display: inline-block; font-size: 11px; font-weight: 800; letter-spacing: 0.8px;
      padding: 3px 9px; border-radius: 99px; text-transform: uppercase; margin-bottom: 6px;
    }
    .b-old { background: #8c3836; color: #fff; }
    .b-new { background: #2f6b46; color: #fff; }
    .b-base { background: #2a1a1f; color: #f6efe3; }
    .note { margin-top: 16px; font-size: 13px; color: #53443f; background: #e6dfd2; border-radius: 8px; padding: 9px 14px; border-left: 4px solid #2a1a1f; }
  `;

  async function saveSheet(file, w, h, html) {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`, { waitUntil: 'load' });
    await page.screenshot({ path: path.join(HERE, file), fullPage: true });
    console.log('saved:', file, `${w}px wide (fullPage)`);
  }

  const card = (svg, lbl, tag = '', cls = '', badge = '') =>
    `<div class="card ${cls}">${badge}${svg}<div class="lbl">${lbl}</div>${tag ? `<div class="tag">${tag}</div>` : ''}</div>`;

  // Helper for standard hero turnaround + 4 expression sheets
  async function heroSheet({ file, title, sub, spec, turnFace, useSandboxTurn, exprs, note, badge = '' }) {
    const turn = [
      card(renderPortraitSvg(spec, { faceKey: turnFace, view: 'front', dir: 1, W: 245, H: 380, useSandboxFace: useSandboxTurn, frame: 'full' }), 'Front', 'full silhouette', 'base', badge),
      card(renderPortraitSvg(spec, { faceKey: turnFace, view: '34', dir: 1, W: 245, H: 380, useSandboxFace: useSandboxTurn, frame: 'full' }), '3/4 View', 'facing right', 'base', badge),
      card(renderPortraitSvg(spec, { faceKey: turnFace, view: 'side', dir: 1, W: 245, H: 380, useSandboxFace: useSandboxTurn, frame: 'full' }), 'Side Profile', 'head-to-body check', 'base', badge),
    ].join('');

    const expRow = exprs.map(e =>
      card(renderPortraitSvg(spec, { faceKey: e.face, view: e.view || 'front', dir: e.dir || 1, W: 290, H: 320, useSandboxFace: e.sandbox !== false, frame: 'head' }), e.label, e.tag, e.cls || 'after')
    ).join('');

    const html = `
      <div class="hdr"><h1>${title}</h1><div class="sub">${sub}</div></div>
      <div class="sec-title">Turnaround (Full Body Proportions &amp; Hat Clearance)</div>
      <div class="row" style="grid-template-columns: repeat(3, 1fr);">${turn}</div>
      <div class="sec-title">Expression Variants (Head Space, Clean Textless)</div>
      <div class="row" style="grid-template-columns: repeat(4, 1fr);">${expRow}</div>
      <div class="note">${note}</div>`;
    await saveSheet(file, 1520, 960, html);
  }

  // 1. ORGANIZER (BASELINE — kept intact from KF1 / KF6)
  await heroSheet({
    file: '01_organizer_baseline.png',
    title: '01 — Olympic Organizer (Baseline Lock Check)',
    sub: 'victorianGent · stovepipe · baldTufts · walrus · monocle',
    spec: sb.organizer,
    turnFace: 'k:smug',
    useSandboxTurn: false,
    badge: '<span class="badge b-base">Locked Baseline</span>',
    exprs: [
      { face: 'k:smug', label: 'KF1 Smug', tag: 'locked library k:smug', sandbox: false, cls: 'base' },
      { face: 'deadInside', label: 'KF6 Dead Inside', tag: 'locked library deadInside', sandbox: false, cls: 'base' },
      { face: 'org_unimpressed', label: 'Mildly Unimpressed', tag: 'clean executive beat', cls: 'after' },
      { face: 'org_brow_up', label: 'Skeptical Brow-Up', tag: 'subtle eyebrow push', cls: 'after' },
    ],
    note: 'Baseline preserved faithfully from Gate 1 KF1/KF6 (flat white head, stovepipe + red band + monocle + walrus). Zero regression; optional two extra calm office beats added for Gate 2 dialogue.',
  });

  // 2. FRED LORZ
  await heroSheet({
    file: '02_fred_lorz.png',
    title: '02 — Fred Lorz (Bib #11)',
    sub: 'm_lorz · standard · sidePart · pencil stache',
    spec: sb.lorz,
    turnFace: 'lorz_parade_grin',
    useSandboxTurn: true,
    exprs: [
      { face: 'lorz_parade_grin', label: 'Parade Grin', tag: 'open arched eyes · D-mouth', view: '34' },
      { face: 'lorz_cheeky_smirk', label: 'Cheeky Smirk', tag: 'half-lid confidence', view: '34' },
      { face: 'lorz_playful_wink', label: 'Playful Wink', tag: 'car-wave charm', view: 'front' },
      { face: 'lorz_caught_sheepish', label: 'Caught / Sheepish', tag: 'tight teeth box · sweat drop', view: '34' },
    ],
    note: 'Replaced squished "><" k:laugh grin with clean Hit-grammar arched eyes (from Tree Hates You) + compact D-mouth. Raised pencil stache slightly so grinning lips never collide with the moustache. Added subtle cool-grey inner rim shadow.',
  });

  // 3. THOMAS HICKS
  await heroSheet({
    file: '03_thomas_hicks.png',
    title: '03 — Thomas Hicks (Bib #20)',
    sub: 'm_hicks · thin · slickBack · stubble',
    spec: sb.hicks,
    turnFace: 'hicks_buffering',
    useSandboxTurn: true,
    exprs: [
      { face: 'hicks_buffering', label: 'Buffering Stare', tag: 'tiny pupils · flat lid & mouth' },
      { face: 'hicks_glazed', label: 'Glazed Haze', tag: 'drooping lids · panting O', view: '34' },
      { face: 'hicks_grit', label: 'Gritted Exhaustion', tag: 'WWI Tree teeth box · sweat' },
      { face: 'hicks_dizzy_soft', label: 'Wiped Out / Dizzy', tag: 'restrained spiral (no bump/tongue)' },
    ],
    note: 'Replaced goofy slapstick "ko" (X+spiral+pink tongue+head bump+stars) with grounded comedic exhaustion: deadpan buffering stare, heavy-lid haze, WWI-Tree gritted teeth box, and clean soft dizzy.',
  });

  // 4. TRAINER
  await heroSheet({
    file: '04_trainer_banker.png',
    title: '04 — Hicks\'s Trainer (Locked banker)',
    sub: 'banker (white sleeves, red braces, navy tie) · bowler (raised brimY -64) · handlebar · roundGlasses',
    spec: sb.trainer,
    turnFace: 'trainer_calm',
    useSandboxTurn: true,
    exprs: [
      { face: 'trainer_calm', label: 'Calm Confident', tag: 'clear lenses · clean brim gap', view: '34' },
      { face: 'trainer_sly', label: 'Sly Push', tag: 'wink reads through glasses', view: '34' },
      { face: 'trainer_focus', label: 'Clinical Focus', tag: 'mixing eggs/strychnine', view: 'front' },
      { face: 'trainer_concerned', label: 'Mildly Concerned', tag: 'subtle sweat · wavy mouth', view: '34' },
    ],
    note: 'Fixed the Gate 1 bowler brim collision: raised bowler brimY from -48 → -64 and centered sleek roundGlasses at y=-9 (r=20) so brows, eyes, and lenses stay 100% unobstructed with handlebar stache cleanly above mouth.',
  });

  // 5. FÉLIX CARVAJAL
  await heroSheet({
    file: '05_felix_carvajal.png',
    title: '05 — Félix Carvajal',
    sub: 'grandad · thin · curlyCrop · kepi (raised brimY -66) · chevron stache',
    spec: sb.carvajal,
    turnFace: 'carvajal_shock_wide',
    useSandboxTurn: true,
    exprs: [
      { face: 'carvajal_shock_wide', label: 'Clean Shock (Wide)', tag: 'Railroads-style wide eyes · small O' },
      { face: 'carvajal_bounded_jawdrop', label: 'Bounded Jawdrop', tag: 'stays strictly inside chin!' },
      { face: 'carvajal_startled', label: 'Startled Scramble', tag: 'looking down at scissors', view: '34' },
      { face: 'carvajal_cheerful', label: 'Cheerful Shrug', tag: 'nap & 4th-place charm', view: '34' },
    ],
    note: 'Fixed both Gate 1 Carvajal bugs: (1) kepi raised to brimY -66 with tucked peak so brows & wide eyes never clip under the hat; (2) jawdrop stays strictly INSIDE the egg chin (zero detached chin hanging over chest!).',
  });

  // 6. SAMPLE MARATHON RUNNERS (3 runners × 3 cohesive fatigue beats)
  const runnerCols = [
    {
      spec: sb.runner_a, name: 'Runner A (Bib #4 · Thin · Buzz)',
      items: [
        { face: 'run_stoic_grit', label: 'Stoic Grit', tag: 'squint + tight teeth box', view: 'front' },
        { face: 'run_sun_squint', label: 'Sun Squint', tag: 'heavy lids · heat frown', view: '34' },
        { face: 'run_drained_sigh', label: 'Drained Sigh', tag: 'closed lids · exhale puff', view: 'front' },
      ],
    },
    {
      spec: sb.runner_b, name: 'Runner B (Bib #7 · Standard · Curly)',
      items: [
        { face: 'run_panting_tilt', label: 'Panting Tilt', tag: 'open breath · head tilt', view: '34' },
        { face: 'run_heavy_daze', label: 'Heavy-Lid Daze', tag: 'pale rim · drooped lids', view: 'front' },
        { face: 'run_strained_push', label: 'Strained Push', tag: 'grit teeth · twin sweat', view: '34' },
      ],
    },
    {
      spec: sb.runner_c, name: 'Runner C (Bib #14 · Thin · Side Part)',
      items: [
        { face: 'run_dust_cough', label: 'Dust Cough', tag: 'shut eyes · dust wisps', view: 'front' },
        { face: 'run_weary_glance', label: 'Weary Side-Glance', tag: 'tired dots · wavy sigh', view: '34' },
        { face: 'run_collapsed_beat', label: 'Collapsed / Beat', tag: 'peaceful KO (no X/bump)', view: 'front' },
      ],
    },
  ];
  const rHtml = `
    <div class="hdr"><h1>06 — Sample Marathon Runners (Unified Crowd Grammar)</h1><div class="sub">3 runners × 3 fatigue beats · consistent white egg head + ink weight</div></div>
    <div class="row" style="grid-template-columns: repeat(3, 1fr); gap: 20px;">
      ${runnerCols.map(col => `
        <div style="display:flex; flex-direction:column; gap: 12px;">
          <div class="sec-title" style="margin:0; padding-left:4px;">${col.name}</div>
          ${col.items.map(it =>
            card(renderPortraitSvg(col.spec, { faceKey: it.face, view: it.view, dir: 1, W: 280, H: 268, useSandboxFace: true, frame: 'bust' }), it.label, it.tag, 'after')
          ).join('')}
        </div>`).join('')}
    </div>
    <div class="note">Borrowed directly from HIT: Mann Gulch &amp; HIT: Railroads crowd consistency: dropped green puffed-cheek "sick", tomato-red "strain", waterfall "wail", and slapstick "ko" stickers in favor of one cohesive white/soft-pale fatigued cast family.</div>`;
  await saveSheet('06_runners_sample.png', 1520, 1140, rHtml);

  // 7. SIDE-BY-SIDE BEFORE vs AFTER LINEUP (Organizer stays unchanged as baseline!)
  const pairs = [
    { title: 'Organizer', noteB: 'k:smug (baseline)', noteA: 'k:smug (kept)', specB: baseCastMap.organizer, faceB: 'k:smug', sbB: false, specA: sb.organizer, faceA: 'k:smug', sbA: false, base: true },
    { title: 'Fred Lorz', noteB: 'k:laugh (>< squish)', noteA: 'parade grin', specB: baseCastMap.lorz, faceB: 'k:laugh', sbB: false, specA: sb.lorz, faceA: 'lorz_parade_grin', sbA: true, view: '34' },
    { title: 'Thomas Hicks', noteB: 'ko (bump + tongue)', noteA: 'buffering stare', specB: baseCastMap.hicks, faceB: 'ko', sbB: false, specA: sb.hicks, faceA: 'hicks_buffering', sbA: true },
    { title: 'Trainer', noteB: 'k:slyWink (brim hit)', noteA: 'raised bowler + calm', specB: baseCastMap.trainer, faceB: 'k:slyWink', sbB: false, specA: sb.trainer, faceA: 'trainer_calm', sbA: true, view: '34' },
    { title: 'Carvajal', noteB: 'jawdrop (chest drop)', noteA: 'raised kepi + bounded', specB: baseCastMap.carvajal, faceB: 'jawdrop', sbB: false, specA: sb.carvajal, faceA: 'carvajal_bounded_jawdrop', sbA: true },
    { title: 'Runner #4', noteB: 'tired (snot bubble)', noteA: 'stoic grit', specB: baseCastMap.runner_a, faceB: 'tired', sbB: false, specA: sb.runner_a, faceA: 'run_stoic_grit', sbA: true },
    { title: 'Runner #7', noteB: 'sick (green cheeks)', noteA: 'panting tilt', specB: baseCastMap.runner_b, faceB: 'sick', sbB: false, specA: sb.runner_b, faceA: 'run_panting_tilt', sbA: true, view: '34' },
    { title: 'Runner #14', noteB: 'strain (red head)', noteA: 'dust cough', specB: baseCastMap.runner_c, faceB: 'strain', sbB: false, specA: sb.runner_c, faceA: 'run_dust_cough', sbA: true },
  ];

  const topRow = pairs.map(p =>
    card(renderPortraitSvg(p.specB, { faceKey: p.faceB, view: p.view || 'front', dir: 1, W: 195, H: 255, useSandboxFace: p.sbB, frame: 'bust' }), p.title, p.noteB, p.base ? 'base' : 'before', p.base ? '<span class="badge b-base">Baseline</span>' : '<span class="badge b-old">Gate 1</span>')
  ).join('');
  const botRow = pairs.map(p =>
    card(renderPortraitSvg(p.specA, { faceKey: p.faceA, view: p.view || 'front', dir: 1, W: 195, H: 255, useSandboxFace: p.sbA, frame: 'bust' }), p.title, p.noteA, p.base ? 'base' : 'after', p.base ? '<span class="badge b-base">Unchanged</span>' : '<span class="badge b-new">Sandbox v1</span>')
  ).join('');

  const cHtml = `
    <div class="hdr"><h1>07 — Lineup Comparison: Gate 1 Locked Library vs. Sandbox Reference Grammar</h1><div class="sub">1904 Olympic Marathon · isolated char_face_test_v1/</div></div>
    <div class="sec-title">Top Row — Current Gate 1 Faces (Locked Library, Unchanged on Disk)</div>
    <div class="row" style="grid-template-columns: repeat(8, 1fr); gap: 10px;">${topRow}</div>
    <div class="sec-title" style="margin-top: 22px;">Bottom Row — Sandbox v1 Faces (Reference Hit Grammar · Organizer Preserved as Baseline)</div>
    <div class="row" style="grid-template-columns: repeat(8, 1fr); gap: 10px;">${botRow}</div>
    <div class="note">Notice the shift from mismatched meme stickers (green sick, red strain, dangling jawdrop, snot bubble, squished &gt;&lt;, X-tongue KO, brim-clipped glasses) to ONE unified, readable, Rick-hit-grammar cast with clean brim clearance and crisp ink hierarchy.</div>`;
  await saveSheet('07_lineup_before_after.png', 1860, 930, cHtml);

  await browser.close();
} finally {
  fs.rmSync(CACHE, { recursive: true, force: true });
}
