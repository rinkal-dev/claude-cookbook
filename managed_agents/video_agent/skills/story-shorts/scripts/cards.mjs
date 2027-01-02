#!/usr/bin/env node
// Draw RicksClips character cards (SVG) for a story, with the RicksClips kit's own code.
//
//   node cards.mjs <job.json> <out_dir>   job = { cast: { who: look }, cards: { key: state } }
//                                         writes <out_dir>/<key>.svg and <out_dir>/index.json
//   node cards.mjs --bare <job.json> <out_dir>
//                                         textures for the 3D (Blender) characters: each card's front drawing
//                                         without arms and legs, plus per character its calm front
//                                         (base-<who>.svg) and back (back-<who>.svg); index.json lists them
//   node cards.mjs --list                 prints { cast, faces, forms, sizes, hair, hats, outfits, staches, beards, accessories,
//                                           catalog: [{puppet, label, theme}], real: [names] } as JSON
//
// look.puppet = "cast:<name>" (one of the 150 cast-sheet characters) or "form:<body form>";
// look.build  = { form, size, outfit, outfitPal, hair, hat, hatCol, beard, stache, acc } (kit parts).
// state = { face, mouth, blink, pose }: face "k:<kit face>" or a meme face, mouth a viseme, blink "closed".
// The kit folder (read only, never edited) is RICKSCLIPS_TEMPLATES, default
// video_agent/ricksclips/RicksClips_V1.1_1_skill/RicksClips_Skill_V1.1/templates.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = process.env.RICKSCLIPS_TEMPLATES ||
  path.resolve(HERE, '../../../ricksclips/RicksClips_V1.1_1_skill/RicksClips_Skill_V1.1/templates');
const SCALE = 2; // cards are drawn at 1600 x 3000 px so close-ups stay sharp

const fail = msg => { console.error('cards.mjs: ' + msg); process.exit(1); };
if (!fs.existsSync(path.join(KIT, 'threejs_film/puppets.mjs'))) {
  fail(`RicksClips kit not found at ${KIT} (set RICKSCLIPS_TEMPLATES)`);
}

const C = path.join(KIT, 'vector2d_characters/code');
const imp = p => import(pathToFileURL(p).href);
const [pup, char2d, memes, memes2, memes3, bodies, cast, castkit, grips, hairLib, headWear, faceGear, outfits] =
  await Promise.all([
    path.join(KIT, 'threejs_film/puppets.mjs'), ...['char2d', 'memes', 'memes2', 'memes3', 'bodies', 'cast',
      'castkit', 'grips', 'hair_lib', 'head_wear', 'face_gear', 'outfit_lib'].map(n => path.join(C, n + '.mjs')),
  ].map(imp));

const castIndex = {};
const REAL_SHEETS = ['sheet04']; // "Famous figures": real people, kept generic (never drawn as themselves)
const catalog = [], real = [];    // what a story may pick from (label + theme), and the real people
for (let i = 1; i <= 15; i++) {
  const sheet = 'sheet' + String(i).padStart(2, '0');
  const m = await imp(path.join(C, 'sheets', sheet + '.mjs'));
  const theme = String(m.TITLE || sheet).replace(/^Cast sheet \d+:\s*/, '');
  for (const spec of m.CAST || []) {
    castIndex[sheet + '/' + spec.name] = spec; castIndex[spec.name] ??= spec;
    if (REAL_SHEETS.includes(sheet)) real.push(spec.name, sheet + '/' + spec.name);
    else catalog.push({ puppet: `cast:${sheet}/${spec.name}`, label: spec.label || spec.name, theme });
  }
}

const origWarn = console.warn;
const warnings = [];
console.warn = (...a) => { warnings.push(a.join(' ')); };   // the kit warns on unknown faces and poses
const BARE = process.argv[2] === '--bare';
if (BARE) process.argv.splice(2, 1);
// 3D characters get real arms and legs in Blender: the kit draws only head, hair, hat and body
// (no hand-held props either: they would float without the drawn arms)
const drawer = BARE ? { ...char2d, drawCharacter: S => char2d.drawCharacter({ ...S, arms: null, props: null, noLegs: true }) } : char2d;
pup.initPuppets({ char2d: drawer, memes, memes2, memes3, bodies, cast, castkit, castIndex, grips });

const FACES = [...Object.keys(char2d.FACES).map(k => 'k:' + k), ...Object.keys(memes.MEMES),
  ...Object.keys(memes2.FEMALE), ...Object.keys(memes2.ELDER), ...Object.keys(memes2.BABY),
  ...['TEEN', 'VILLAIN', 'MONSTER'].flatMap(s => Object.keys(memes3[s] || {}))];

const SIZES = [...Object.keys(bodies.SIZES), ...Object.keys(bodies.SIZES_OLD), 'extremeFat'];

if (process.argv[2] === '--list') {
  const outfitKeys = outfits.OUTFITS ? Object.keys(outfits.OUTFITS) : [];
  console.log(JSON.stringify({
    cast: Object.keys(castIndex).sort(), faces: [...new Set(FACES)].sort(),
    forms: Object.keys(bodies.FORMS).sort(), hair: Object.keys(hairLib.HAIR_STYLES).sort(),
    hats: [...new Set([...Object.keys(hairLib.HATS), ...Object.keys(headWear.HATS2)])].sort(),
    outfits: outfitKeys.sort(), staches: Object.keys(faceGear.STACHES), beards: Object.keys(faceGear.BEARDS),
    accessories: Object.keys(faceGear.ACCESSORIES), sizes: SIZES, catalog, real,
  }));
  process.exit(0);
}

// A `build` look becomes a cast spec made from kit parts, registered under a private name.
function entryFor(who, look) {
  if (look.puppet) {
    const name = look.puppet.slice(look.puppet.indexOf(':') + 1);
    if (look.puppet.startsWith('cast:') && !castIndex[name]) fail(`${who}: no RicksClips character "${name}"`);
    if (look.puppet.startsWith('form:') && !bodies.FORMS[name]) fail(`${who}: no RicksClips body form "${name}"`);
    return { puppet: look.puppet };
  }
  const b = look.build || {};
  if (b.form && !bodies.FORMS[b.form]) fail(`${who}: no RicksClips body form "${b.form}"`);
  if (b.size && !SIZES.includes(b.size)) fail(`${who}: no body size "${b.size}"`);
  if (b.acc && !faceGear.ACCESSORIES[b.acc]) fail(`${who}: no face accessory "${b.acc}"`);
  if (b.hair && !hairLib.HAIR_STYLES[b.hair]) fail(`${who}: no hair style "${b.hair}"`);
  if (b.outfit && !outfits.OUTFITS[b.outfit]) fail(`${who}: no outfit "${b.outfit}"`);
  if (b.hat && !hairLib.HATS[b.hat] && !headWear.HATS2[b.hat]) fail(`${who}: no hat "${b.hat}"`);
  let spec = { name: '__' + who, form: b.form || 'standard', size: b.size || 'standard', face: 'standard',
    outfit: b.outfit, outfitPal: b.outfitPal };
  // a hat needs hair under it in the kit; without a hair choice, short side-parted hair
  if (b.hair || b.hat) spec = headWear.wear(spec, b.hair || 'sidePart', { hat: b.hat, hatCol: b.hatCol });
  if (b.beard || b.stache || b.acc) spec = faceGear.withFace(spec, { beard: b.beard, stache: b.stache, acc: b.acc });
  castIndex['__' + who] = spec;
  return { puppet: 'cast:__' + who };
}

const [jobPath, outDir] = process.argv.slice(2);
if (!jobPath || !outDir) fail('usage: node cards.mjs [--bare] <job.json> <out_dir> | --list');
const job = JSON.parse(fs.readFileSync(jobPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const entries = {}, index = { card: { ...pup.CARD, scale: SCALE }, cast: {}, cards: {} };
for (const [who, look] of Object.entries(job.cast || {})) {
  if (!look.puppet && !look.build) continue;
  entries[who] = entryFor(who, look);
  let m;
  try { m = pup.metrics(entries[who]); } catch (err) { fail(`${who}: the kit could not size this character (${err.message})`); }
  index.cast[who] = { px: m.px, ground: pup.CARD.GY };   // metres per card px = height / px
}
for (const [key, st] of Object.entries(job.cards || {})) {
  const entry = entries[st.who];
  if (!entry) fail(`card ${key}: ${st.who} has no RicksClips look`);
  const before = warnings.length;
  let svg;
  try {
    svg = pup.svgFor(entry, { view: 'front', dir: 1, pose: st.pose || 'stand', face: st.face || 'standard',
      mouth: st.mouth || undefined, blink: st.blink || undefined });
  } catch (err) { fail(`${st.who}: the kit could not draw this character (${err.message})`); }
  if (warnings.length > before) fail(`card ${key}: ${warnings.slice(before).join('; ')}`);
  const big = svg.replace(/^<svg([^>]*?) width="(\d+)" height="(\d+)"/,
    (_, a, w, h) => `<svg${a} width="${w * SCALE}" height="${h * SCALE}"`);
  fs.writeFileSync(path.join(outDir, key + '.svg'), big);
  index.cards[key] = key + '.svg';
}
if (BARE) {
  index.base = {}; index.back = {};
  for (const who of Object.keys(entries)) {
    for (const [kind, st] of [['base', { view: 'front', face: 'standard' }], ['back', { view: 'back', face: 'standard' }]]) {
      let svg;
      try { svg = pup.svgFor(entries[who], { dir: 1, pose: 'stand', ...st }); } catch (err) { fail(`${who}: the kit could not draw this character (${err.message})`); }
      const file = `${kind}-${who}.svg`;
      fs.writeFileSync(path.join(outDir, file), svg.replace(/^<svg([^>]*?) width="(\d+)" height="(\d+)"/,
        (_, a, w, h) => `<svg${a} width="${w * SCALE}" height="${h * SCALE}"`));
      index[kind][who] = file;
    }
  }
}
fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index));
console.warn = origWarn;
console.log(`cards: ${Object.keys(index.cards).length} drawn for ${Object.keys(index.cast).length} characters`);
