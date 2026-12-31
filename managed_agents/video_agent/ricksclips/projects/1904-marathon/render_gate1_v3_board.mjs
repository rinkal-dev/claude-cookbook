// Gate 1 v3 Full 15-Frame Storyboard Renderer -> `projects/1904-marathon/renders/gate1_v3_full_board/`
// Mounts REAL locked `motion_styles` (read-only temp copy), Sandbox v1 faces, Poly Haven HDRI/PBR,
// layered sunlit sky dome, directional ground shadows, and feathered contact AO decals across ALL 15 stills!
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
const LOCKED_MOTION = path.join(WORKSPACE, 'RicksClips_V1.1_1_skill', 'RicksClips_Skill_V1.1', 'templates', 'motion_styles');
const EP_SHEETS = path.join(EP, 'cast', 'sheets');
const OUT_DIR = path.join(EP, 'renders', 'gate1_v3_full_board');

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(KIT, 'node_modules', 'playwright'));

const CACHE = path.join(os.tmpdir(), 'marathon1904_v3_board_' + process.pid);
const CACHE_PUPPETS = path.join(CACHE, 'puppets');
const CACHE_MOTION = path.join(CACHE, 'motion');
fs.rmSync(CACHE, { recursive: true, force: true });
fs.mkdirSync(path.join(CACHE_PUPPETS, 'sheets'), { recursive: true });
fs.mkdirSync(path.join(CACHE_MOTION, 'moves'), { recursive: true });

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

const W = 720, H = 1280;
const HDRI = '/ep/assets/look_light/hdris/lonely_road_afternoon_puresky_1k.hdr';

const SHOTS = [
  // 1. Opening desk (Organizer locked baseline kept flat white #ffffff!)
  {
    file: '01_desk_opening.png',
    setModule: '/ep/sets_v4/desk_v4.js',
    mode: 'opening',
    hdriUrl: HDRI, hdriStrength: 0.40,
    cardTint: '#ffffff',
    cam: { pos: [0.16, -2.65, 2.08], aim: [0.0, 0.30, 1.32], lens: 26 },
    cards: [
      { who: 'organizer', pos: [0.0, 1.15, 0.0], h: 1.98, view: 'front', pose: 'hands_hips', dir: 1, face: 'k:smug', scale: 1.8, castShadow: false },
    ],
  },
  // 2. Stadium wide start (Francis Field establishing shot)
  {
    file: '02_stadium_wide_start.png',
    setModule: '/ep/sets_v4/stadium_v4.js',
    mode: 'start_wide',
    hdriUrl: HDRI, hdriStrength: 0.42,
    cardTint: '#fffaf2',
    cam: { pos: [0.4, -7.8, 3.25], aim: [0.0, 3.6, 1.15], lens: 24 },
    cards: [
      { who: 'hicks',    pos: [-2.4, 0.2, 0], h: 1.70, view: 'front', pose: 'm:idle/C', mt: 0.2, dir: 1,  face: 'run_stoic_grit' },
      { who: 'lorz',     pos: [-1.1, 0.1, 0], h: 1.72, view: '34',    pose: 'hands_hips',       dir: 1,  face: 'lorz_cheeky_smirk' },
      { who: 'runner_a', pos: [0.2,  0.2, 0], h: 1.66, view: 'front', pose: 'crouch',           dir: 1,  face: 'run_sun_squint' },
      { who: 'runner_b', pos: [1.4,  0.1, 0], h: 1.70, view: 'front', pose: 'm:idle/B', mt: 0.4, dir: -1, face: 'run_strained_push' },
      { who: 'runner_c', pos: [2.6,  0.2, 0], h: 1.66, view: '34',    pose: 'crouch',           dir: -1, face: 'run_stoic_grit' },
      { who: 'carvajal', pos: [-3.4, 0.3, 0], h: 1.64, view: '34',    pose: 'shrug',            dir: 1,  face: 'carvajal_cheerful' },
      // Second starting row
      { who: 'runner_d', pos: [-1.8, 1.6, 0], h: 1.70, view: 'front', pose: 'crouch',           dir: 1,  face: 'run_weary_glance' },
      { who: 'runner_a', pos: [-0.4, 1.7, 0], h: 1.66, view: 'front', pose: 'm:idle/A', mt: 0.6, dir: 1,  face: 'run_stoic_grit' },
      { who: 'runner_c', pos: [0.9,  1.6, 0], h: 1.66, view: '34',    pose: 'crouch',           dir: -1, face: 'run_sun_squint' },
      { who: 'runner_b', pos: [2.2,  1.8, 0], h: 1.68, view: 'front', pose: 'm:idle/C', mt: 0.1, dir: -1, face: 'run_heavy_daze' },
      // Official on left flank clearly inside frame raising starting signal
      { who: 'judge_boater', pos: [-2.18, -1.10, 0], h: 1.80, view: '34', pose: 'point_up', dir: 1, face: 'k:smug' },
    ],
  },
  // 3. Starting line tension (tighter mid-shot, clear forward direction, zero left-edge clipping!)
  {
    file: '03_starting_line_tension.png',
    setModule: '/ep/sets_v4/stadium_v4.js',
    mode: 'start_tight',
    hdriUrl: HDRI, hdriStrength: 0.42,
    cardTint: '#fffaf2',
    cam: { pos: [-0.22, -5.25, 1.62], aim: [0.02, 0.35, 1.08], lens: 25 },
    cards: [
      { who: 'judge_boater', pos: [-1.22, -0.50, 0], h: 1.78, view: '34', dir: 1, pose: 'point_up',   face: 'k:smug' },
      { who: 'lorz',         pos: [-0.42,  0.35, 0], h: 1.72, view: '34', dir: 1, pose: 'hands_hips', face: 'lorz_cheeky_smirk' },
      { who: 'hicks',        pos: [0.46,   0.38, 0], h: 1.70, view: '34', dir: 1, pose: 'hands_hips', face: 'hicks_grit' },
      { who: 'carvajal',     pos: [1.34,   0.46, 0], h: 1.64, view: '34', dir: 1, pose: 'shrug',      face: 'carvajal_startled' },
      { who: 'runner_a',     pos: [-0.06,  1.65, 0], h: 1.66, view: '34', dir: 1, pose: 'stand',      face: 'run_stoic_grit' },
      { who: 'runner_b',     pos: [0.94,   1.70, 0], h: 1.68, view: '34', dir: 1, pose: 'stand',      face: 'run_sun_squint' },
    ],
  },
  // 4. Road wide aerial (entire winding marathon course geography!)
  {
    file: '04_road_wide_aerial.png',
    setModule: '/ep/sets_v4/road_v4.js',
    mode: 'road_aerial',
    hdriUrl: HDRI, hdriStrength: 0.42,
    cardTint: '#fffaf2',
    cam: { pos: [-6.5, -14.0, 14.5], aim: [2.0, 26.0, 0.0], lens: 24 },
    cards: [
      { who: 'hicks',    pos: [0.4,  2.0,  0], h: 1.75, view: '34', pose: 'm:run_front/A', mt: 0.04, dir: 1, face: 'run_stoic_grit' },
      { who: 'runner_b', pos: [3.2,  8.5,  0], h: 1.75, view: '34', pose: 'm:run_front/A', mt: 0.11, dir: 1, face: 'run_panting_tilt' },
      { who: 'runner_a', pos: [6.8,  16.0, 0], h: 1.75, view: '34', pose: 'm:run_front/C', mt: 0.07, dir: 1, face: 'run_sun_squint' },
      { who: 'runner_c', pos: [9.0,  25.0, 0], h: 1.75, view: '34', pose: 'm:run_front/A', mt: 0.15, dir: 1, face: 'run_dust_cough' },
      { who: 'carvajal', pos: [6.6,  35.0, 0], h: 1.75, view: '34', pose: 'm:run_front/A', mt: 0.02, dir: 1, face: 'run_strained_push' },
      { who: 'runner_d', pos: [-0.8, 44.0, 0], h: 1.75, view: '34', pose: 'm:run_front/C', mt: 0.09, dir: 1, face: 'run_heavy_daze' },
      { who: 'runner_b', pos: [-7.0, 52.0, 0], h: 1.75, view: '34', pose: 'm:run_front/A', mt: 0.14, dir: 1, face: 'run_drained_sigh' },
    ],
  },
  // 5. Dust pack running — REAL M.motion mid-stride run_front/A + run_front/C + run/A! (NO water well!)
  {
    file: '05_dust_pack_running.png',
    setModule: '/ep/sets_v4/road_v4.js',
    mode: 'dust_pack',
    hdriUrl: HDRI, hdriStrength: 0.42,
    cardTint: '#fff8ec',
    cam: { pos: [-0.25, -6.20, 2.35], aim: [0.05, 4.2, 0.92], lens: 24 },
    cards: [
      // 14 finishers across 4 staggered depth lanes, live mid-stride M.motion phases!
      { who: 'hicks',    pos: [-0.85, 0.35, 0], h: 1.72, pose: 'm:run_front/C', mt: 0.05, dir: 1, face: 'hicks_grit', aoScale: 0.85 },
      { who: 'runner_b', pos: [1.18,  0.85, 0], h: 1.70, pose: 'm:run_front/A', mt: 0.13, dir: 1, face: 'run_panting_tilt', aoScale: 0.82 },
      { who: 'runner_a', pos: [-2.05, 1.95, 0], h: 1.66, pose: 'm:run_front/A', mt: 0.08, dir: 1, face: 'run_stoic_grit' },
      { who: 'runner_c', pos: [0.18,  2.35, 0], h: 1.66, pose: 'm:run_front/C', mt: 0.02, dir: 1, face: 'run_dust_cough' },
      { who: 'runner_d', pos: [2.15,  2.85, 0], h: 1.70, pose: 'm:run_front/A', mt: 0.16, dir: 1, face: 'run_sun_squint' },
      { who: 'carvajal', pos: [-1.15, 3.85, 0], h: 1.65, pose: 'm:run_front/A', mt: 0.04, dir: 1, face: 'carvajal_startled' },
      { who: 'runner_b', pos: [0.95,  4.25, 0], h: 1.68, pose: 'm:run_front/C', mt: 0.09, dir: 1, face: 'run_strained_push' },
      { who: 'runner_a', pos: [-2.35, 5.45, 0], h: 1.66, pose: 'm:run_front/A', mt: 0.11, dir: 1, face: 'run_drained_sigh' },
      { who: 'runner_d', pos: [-0.28, 5.85, 0], h: 1.70, pose: 'm:run_front/A', mt: 0.03, dir: 1, face: 'run_heavy_daze' },
      { who: 'runner_c', pos: [1.85,  6.15, 0], h: 1.66, pose: 'm:run_front/C', mt: 0.06, dir: 1, face: 'run_weary_glance' },
      { who: 'runner_a', pos: [-1.35, 7.25, 0], h: 1.66, pose: 'm:run_front/A', mt: 0.14, dir: 1, face: 'run_sun_squint' },
      { who: 'runner_b', pos: [0.68,  7.55, 0], h: 1.68, pose: 'm:run_front/A', mt: 0.01, dir: 1, face: 'run_panting_tilt' },
      { who: 'runner_d', pos: [2.42,  7.85, 0], h: 1.68, pose: 'm:run_front/C', mt: 0.10, dir: 1, face: 'run_dust_cough' },
      { who: 'runner_c', pos: [-0.35, 8.75, 0], h: 1.66, pose: 'm:run_front/A', mt: 0.07, dir: 1, face: 'run_stoic_grit' },
    ],
  },
  // 6. Collapse beat pinned to "less than half the field actually made it to the finish" (f0627-f0699)
  {
    file: '06_collapse_14_finishers.png',
    setModule: '/ep/sets_v4/road_v4.js',
    mode: 'collapse',
    hdriUrl: HDRI, hdriStrength: 0.42,
    cardTint: '#fff8ec',
    cam: { pos: [0.0, -6.45, 2.55], aim: [0.05, 3.6, 0.72], lens: 24 },
    cards: [
      // Foreground settled dropouts unclipped head-to-toe (m:act_lie/B clipped sides on CARD.W=800!)
      { who: 'runner_a', pos: [-0.25, -1.95, 0], h: 1.64, view: 'side', pose: 'lie_back',  dir: 1,  face: 'run_collapsed_beat', lieYaw: 88 },
      { who: 'runner_d', pos: [0.58,  -1.05, 0], h: 1.62, view: 'side', pose: 'lie_front', dir: -1, face: 'run_drained_sigh',   lieYaw: -87 },
      { who: 'runner_b', pos: [2.15,   1.85, 0], h: 1.66, view: 'side', pose: 'lie_front', dir: -1, face: 'run_collapsed_beat', lieYaw: -86 },
      // Straggling exhausted runners behind them (live mid-stride M.motion!)
      { who: 'hicks',    pos: [-0.92, 1.35, 0], h: 1.70, pose: 'm:run_front/C', mt: 0.06, dir: 1, face: 'hicks_glazed' },
      { who: 'runner_c', pos: [0.65,  1.95, 0], h: 1.66, pose: 'm:run_front/A', mt: 0.12, dir: 1, face: 'run_dust_cough' },
      { who: 'runner_b', pos: [-1.88, 3.15, 0], h: 1.68, pose: 'm:walk/C',      mt: 0.15, dir: 1, face: 'run_heavy_daze' },
      { who: 'carvajal', pos: [-0.22, 3.45, 0], h: 1.64, pose: 'm:run_front/A', mt: 0.04, dir: 1, face: 'run_sun_squint' },
      { who: 'runner_a', pos: [1.55,  3.85, 0], h: 1.66, pose: 'm:run_front/C', mt: 0.09, dir: 1, face: 'run_panting_tilt' },
      { who: 'runner_d', pos: [-1.25, 5.15, 0], h: 1.70, pose: 'm:run_front/A', mt: 0.01, dir: 1, face: 'run_strained_push' },
      { who: 'runner_c', pos: [0.55,  5.45, 0], h: 1.66, pose: 'm:run_front/A', mt: 0.10, dir: 1, face: 'run_weary_glance' },
      { who: 'runner_b', pos: [2.02,  5.95, 0], h: 1.68, pose: 'm:run_front/C', mt: 0.05, dir: 1, face: 'run_drained_sigh' },
      { who: 'runner_a', pos: [-0.55, 6.85, 0], h: 1.66, pose: 'm:run_front/A', mt: 0.14, dir: 1, face: 'run_stoic_grit' },
    ],
  },
  // 7. Dedicated hero close/medium of upgraded stone-and-timber water well landmark
  {
    file: '07_water_well_hero.png',
    setModule: '/ep/sets_v4/road_v4.js',
    mode: 'well_hero',
    hdriUrl: HDRI, hdriStrength: 0.44,
    cardTint: '#fffaf2',
    cam: { pos: [1.15, -2.55, 1.88], aim: [-0.45, 2.25, 1.28], lens: 28 },
    cards: [],
  },
  // 8. Story beat at the water well: exhausted runner reaching/leaning by well bucket!
  {
    file: '08_well_runner_beat.png',
    setModule: '/ep/sets_v4/road_v4.js',
    mode: 'well_runner',
    hdriUrl: HDRI, hdriStrength: 0.43,
    cardTint: '#fff9ef',
    cam: { pos: [1.45, -2.85, 1.82], aim: [-0.15, 2.15, 1.18], lens: 27 },
    cards: [
      { who: 'runner_b', pos: [1.02, 1.88, 0], h: 1.72, view: '34', dir: -1, pose: 'hold_out', face: 'run_panting_tilt', scale: 1.8 },
    ],
  },
  // 9. Lorz car wide/medium (beveled clearcoat red touring car + soft layered steam plume!)
  {
    file: '09_lorz_car_wide.png',
    setModule: '/ep/sets_v4/road_v4.js',
    mode: 'lorz_wide',
    hdriUrl: HDRI, hdriStrength: 0.44,
    cardTint: '#fffaf0',
    cam: { pos: [-1.45, -3.65, 2.02], aim: [0.35, 3.25, 1.44], lens: 24 },
    cards: [
      { who: 'lorz', pos: [-0.76, 3.12, 0.88], h: 1.72, view: '34', dir: 1, pose: 'cheer', face: 'lorz_parade_grin', scale: 1.75, castShadow: false },
    ],
  },
  // 10. Lorz car tighter beat rolling past MILE 9 signpost
  {
    file: '10_lorz_car_closeup.png',
    setModule: '/ep/sets_v4/road_v4.js',
    mode: 'lorz_cu',
    hdriUrl: HDRI, hdriStrength: 0.44,
    cardTint: '#fffaf0',
    cam: { pos: [-1.05, -2.25, 2.08], aim: [0.22, 3.25, 1.54], lens: 26 },
    cards: [
      { who: 'lorz', pos: [-0.76, 3.12, 0.88], h: 1.72, view: '34', dir: 1, pose: 'point_up', face: 'lorz_playful_wink', scale: 1.85, castShadow: false },
    ],
  },
  // 11. Carvajal orchard wide (bark apple trees, leafy grass, scattered apples, crate, official)
  {
    file: '11_carvajal_orchard_wide.png',
    setModule: '/ep/sets_v4/orchard_v4.js',
    mode: 'wide',
    hdriUrl: HDRI, hdriStrength: 0.42,
    cardTint: '#fcfbf0',
    cam: { pos: [0.15, -5.25, 1.98], aim: [0.22, 1.25, 1.25], lens: 24 },
    cards: [
      { who: 'carvajal',     pos: [-0.85, 0.48, 0], h: 1.66, view: '34', dir: 1,  pose: 'shrug',      face: 'carvajal_cheerful', scale: 1.75 },
      { who: 'judge_boater', pos: [0.65,  0.65, 0], h: 1.78, view: '34', dir: -1, pose: 'hands_hips', face: 'k:smug',            scale: 1.75 },
    ],
  },
  // 12. Carvajal scissors close-up (raised kepi + bounded jawdrop + grounded cloth scraps + HAND-LOCKED scissors!)
  {
    file: '12_carvajal_scissors_closeup.png',
    setModule: '/ep/sets_v4/orchard_v4.js',
    mode: 'scissors',
    hdriUrl: HDRI, hdriStrength: 0.42,
    cardTint: '#fcfbf0',
    cam: { pos: [0.10, -3.55, 1.44], aim: [0.06, 0.45, 1.04], lens: 27 },
    attachScissors: { who: 'judge_boater', hand: 'R', scale: 1.05, angle: -0.52 },
    cards: [
      { who: 'carvajal',     pos: [-0.62, 0.42, 0], h: 1.68, view: '34', dir: 1,  pose: 'flinch',    face: 'carvajal_bounded_jawdrop', scale: 1.85 },
      { who: 'judge_boater', pos: [0.56,  0.48, 0], h: 1.78, view: '34', dir: -1, pose: 'point_out', face: 'k:smug',                   scale: 1.85 },
    ],
  },
  // 13. Dedicated close-up prop shot of raw eggs + brandy + skull strychnine mixture!
  {
    file: '13_hicks_strychnine_mix_cu.png',
    setModule: '/ep/sets_v4/stadium_v4.js',
    mode: 'mix_cu',
    hdriUrl: HDRI, hdriStrength: 0.45,
    cardTint: '#fffaf2',
    cam: { pos: [-0.14, -1.68, 1.38], aim: [0.02, 0.04, 0.88], lens: 32 },
    cards: [
      { who: 'trainer', pos: [-0.30, 0.72, 0], h: 1.74, view: 'front', dir: 1, pose: 'hold_out', face: 'trainer_focus', scale: 1.85, castShadow: false },
    ],
  },
  // 14. Hicks & Trainer medium at Francis Field (clear crate separation, fine PBR track!)
  {
    file: '14_hicks_trainer_stadium.png',
    setModule: '/ep/sets_v4/stadium_v4.js',
    mode: 'finish',
    hdriUrl: HDRI, hdriStrength: 0.42,
    cardTint: '#fffaf2',
    cam: { pos: [-0.08, -4.62, 1.62], aim: [0.16, 0.42, 1.18], lens: 25 },
    cards: [
      { who: 'hicks',   pos: [-0.94, 0.44, 0], h: 1.74, view: 'front', pose: 'flinch',   dir: 1,  face: 'hicks_buffering', scale: 1.8 },
      { who: 'trainer', pos: [-0.02, 0.46, 0], h: 1.74, view: '34',    pose: 'hold_out', dir: -1, face: 'trainer_sly',     scale: 1.8 },
    ],
  },
  // 15. Dusk payoff desk (Organizer locked baseline kept flat white #ffffff!)
  {
    file: '15_desk_payoff_dusk.png',
    setModule: '/ep/sets_v4/desk_v4.js',
    mode: 'ending',
    hdriUrl: HDRI, hdriStrength: 0.44,
    cardTint: '#ffffff',
    cam: { pos: [-0.14, -2.55, 2.04], aim: [0.0, 0.25, 1.28], lens: 26 },
    cards: [
      { who: 'organizer', pos: [0.0, 1.18, 0.0], h: 1.96, view: 'front', pose: 'hands_hips', dir: 1, face: 'deadInside', scale: 1.8, castShadow: false },
    ],
  },
];

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.hdr': 'application/octet-stream', '.bin': 'application/octet-stream',
};
const ROOTS = { kit: KIT, ep: EP, puppets: CACHE_PUPPETS, motion: CACHE_MOTION };

const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/favicon.ico') { r.writeHead(204); return r.end(); }
  // Resolve ../vector2d_characters/code/* imports from staged motion_styles/rig.mjs cleanly!
  const vm = /^\/vector2d_characters\/code\/(.*)$/.exec(u);
  const m = vm ? ['match', 'puppets', vm[1]] : /^\/(kit|ep|puppets|motion)\/(.*)$/.exec(u);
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
  await page.goto(`${BASE}/ep/gate1_v3_page.html`);
  await page.waitForFunction(() => window.__v3Ready === true, { timeout: 30000 });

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
