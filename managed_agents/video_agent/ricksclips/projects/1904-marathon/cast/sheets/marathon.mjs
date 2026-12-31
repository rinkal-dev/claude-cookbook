// CAST SHEET for `projects/1904-marathon/` (1904 St. Louis Olympic Marathon).
// Built strictly from the locked `templates/vector2d_characters/code/` library — zero edits to locked files!
// Gate 0 LOCKED choices:
//   - Organizer / Official hat: `stovepipe`
//   - Hicks's Trainer outfit: `banker` (white sleeves, red braces, navy tie)
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
import { O, SKIN, WHITE } from '../outfit_lib.mjs';

export const TITLE = '1904 Olympic Marathon Cast';

// Custom race-bib runner recipes built purely from locked outfit_lib parts (no edits to locked package)
const makeRunner = (key, bib, aCol, bCol, cCol = WHITE) =>
  O(key, `1904 Runner #${bib}`, 'Sport', 'm', [aCol, bCol, cCol], [
    ['tank', SKIN],
    ['raceBib', bib],
    ['sideStripes', 'b', 2],
    ['belt', 'b', 'none', 0.84],
  ]);

makeRunner('m_lorz', '11', '#2f55a8', WHITE, '#e8eef8');     // Fred Lorz: cobalt/white singlet, bib 11
makeRunner('m_hicks', '20', '#f3efe6', '#8a1f24', '#8a1f24'); // Thomas Hicks: cream/maroon singlet, bib 20
makeRunner('m_run_a', '4', '#8b9399', '#3f4954', WHITE);
makeRunner('m_run_b', '7', '#b56e52', '#f0e7d6', WHITE);
makeRunner('m_run_c', '14', '#5c7258', '#ece5d4', WHITE);
makeRunner('m_run_d', '28', '#7d6982', '#efe9dc', WHITE);

const base = spec => ({ form: 'standard', face: 'standard', views: true, sideFarArm: true, faceShadow: false, ...spec });

export const CAST = [
  // 1. Organizer / Official (James E. Sullivan type) — LOCKED hat: stovepipe
  withFace(
    wear(base({ name: 'organizer', label: 'Olympic Organizer', size: 'fat', outfit: 'victorianGent' }), 'baldTufts', {
      col: '#5a504c',
      hat: 'stovepipe',
      hatCol: '#242026',
      bandCol: '#8a1f24',
    }),
    { stache: 'walrus', acc: ['monocle'], col: '#5a504c' }
  ),

  // 2. Fred Lorz (the car cheater)
  withFace(
    wear(base({ name: 'lorz', label: 'Fred Lorz', size: 'standard', outfit: 'm_lorz' }), 'sidePart', {
      col: '#4a2f1e',
    }),
    { stache: 'pencil', col: '#4a2f1e' }
  ),

  // 3. Thomas Hicks (gold medalist on rat poison)
  withFace(
    wear(base({ name: 'hicks', label: 'Thomas Hicks', size: 'thin', outfit: 'm_hicks' }), 'slickBack', {
      col: '#3b2920',
    }),
    { beard: 'stubble', col: '#3b2920' }
  ),

  // 4. Hicks's Trainer / Handler — LOCKED outfit: banker (white sleeves, red braces, navy tie)
  withFace(
    wear(base({ name: 'trainer', label: "Hicks's Trainer", size: 'standard', outfit: 'banker' }), 'sidePart', {
      col: '#4b3628',
      hat: 'bowler',
      hatCol: '#2c262c',
      bandCol: '#6d1d22',
    }),
    { stache: 'handlebar', acc: ['roundGlasses'], col: '#4b3628' }
  ),

  // 5. Félix Carvajal (Cuban postman)
  withFace(
    wear(base({ name: 'carvajal', label: 'Félix Carvajal', size: 'thin', outfit: 'grandad' }), 'curlyCrop', {
      col: '#2d2320',
      hat: 'kepi',
      hatCol: '#32486b',
      bandCol: '#e0b040',
    }),
    { stache: 'chevron', col: '#2d2320' }
  ),

  // 6. Judge / Tailor (for Carvajal scissors beat & photo-op officials)
  withFace(
    wear(base({ name: 'judge_boater', label: 'Judge (Boater)', size: 'fat', outfit: 'groom' }), 'sidePart', {
      col: '#6b5e54',
      hat: 'boater',
      hatCol: '#ecd088',
      bandCol: '#8a1f24',
    }),
    { stache: 'imperial', col: '#6b5e54' }
  ),

  // 7. Extra runners (for 14-finishers collapse shot)
  wear(base({ name: 'runner_a', label: 'Runner A', size: 'thin', outfit: 'm_run_a' }), 'buzz', { col: '#3a2c24' }),
  wear(base({ name: 'runner_b', label: 'Runner B', size: 'standard', outfit: 'm_run_b' }), 'curlyCrop', { col: '#5c3c28' }),
  wear(base({ name: 'runner_c', label: 'Runner C', size: 'thin', outfit: 'm_run_c' }), 'sidePart', { col: '#2b2422' }),
  wear(base({ name: 'runner_d', label: 'Runner D', size: 'standard', outfit: 'm_run_d' }), 'cowlick', { col: '#6b4a2e' }),
];
