// Polished Single-Beat 1904 Francis Field Stadium Set (`projects/1904-marathon/sets_v4/stadium_1904_v3.js`)
// 100% isolated — leaves stadium_v4.js, stadium_1904_v2.js, house_env.js, and ALL read-only assets untouched!
// Upgrades:
//   - Direct local HDRI binding: `lonely_road_afternoon_puresky_1k.hdr` -> BOTH `scene.environment` (PMREM <=0.45) AND visible sky dome
//   - Direct CC0 PBR binding (zero flat paint hiding diffuse maps!): gravelly_sand track, weathered_brown_planks fences/bleachers/gantry,
//     rock_wall_13 plinths/lintels, mixed_brick_wall pavilion, leafy_grass turf, bark_brown_02 trees, metal_plate (rough+normal ONLY)
//   - Subtle period color lift (warm afternoon sun, lifted weathered timber, richer muted Edwardian palette — zero neon!)
//   - Finished rear brick grandstand pavilion (stone plinth, pilasters, multi-pane mullioned windows w/ frames & sills, hipped slate roof + rafter tails)
//   - Sturdy timber gantry posts on stone plinths w/ knee braces, brass finials, iron brackets, grommets & braided ropes holding woven duck-canvas banner
//   - Fast lightweight character-family crowd (ink-rimmed rounded egg heads, cast-family faces, waving straw hats/hankies, leaning, neighbor turns)
import { bevelBoxGeo, loadPBRSet, cloneTexRepeat, addContactAO, addContactAOLocal, mulberry32 } from './house_env.js';
import { parseRGBE } from '../sets_v3/pbr_assets.js';

const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
let THREE;

function tagPBRSet(set, folder, prefix, hasMetal = false) {
  const base = `projects/1904-marathon/assets/look_light/textures/${folder}/${prefix}`;
  if (set.map) set.map.userData.sourcePath = `${base}_diffuse_1k.jpg`;
  if (set.roughnessMap) set.roughnessMap.userData.sourcePath = `${base}_rough_1k.jpg`;
  if (set.normalMap) set.normalMap.userData.sourcePath = `${base}_nor_gl_1k.jpg`;
  if (hasMetal && set.metalnessMap) set.metalnessMap.userData.sourcePath = `${base}_metal_1k.jpg`;
  return set;
}

// Keep cloned textures tagged so the post-render audit proves exact sampled files!
function cloneTagged(src, rx, ry) {
  const out = cloneTexRepeat(src, rx, ry);
  for (const k of Object.keys(out)) {
    if (src[k]?.userData?.sourcePath) out[k].userData.sourcePath = src[k].userData.sourcePath;
  }
  return out;
}

// Directly bind `lonely_road_afternoon_puresky_1k.hdr` to BOTH PMREM environment AND visible sky dome!
async function bindLocalHDRSkyAndEnv(renderer, scene, url, envIntensity = 0.44, skyGain = 0.62) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HDR fetch failed (${resp.status}): ${url}`);
  const buf = await resp.arrayBuffer();
  const hdr = parseRGBE(buf);

  const skyTex = new THREE.DataTexture(hdr.data, hdr.width, hdr.height, THREE.RGBAFormat, THREE.FloatType);
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.colorSpace = THREE.LinearSRGBColorSpace;
  skyTex.minFilter = THREE.LinearFilter;
  skyTex.magFilter = THREE.LinearFilter;
  skyTex.flipY = false;
  skyTex.needsUpdate = true;
  skyTex.userData.sourcePath = 'projects/1904-marathon/assets/look_light/hdris/lonely_road_afternoon_puresky_1k.hdr';

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromEquirectangular(skyTex);
  rt.texture.userData.sourcePath = skyTex.userData.sourcePath;
  scene.environment = rt.texture;
  scene.environmentIntensity = Math.min(0.45, envIntensity);
  pmrem.dispose();

  // Visible HDR sky dome (tone-mapped softly, rotated so warm afternoon sun sits camera-left matching key light!)
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(145, 48, 28),
    new THREE.MeshBasicMaterial({
      map: skyTex,
      color: new THREE.Color(skyGain * 1.03, skyGain * 1.00, skyGain * 0.96),
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: true,
    })
  );
  skyDome.name = 'local_hdr_sky_dome';
  skyDome.rotation.y = Math.PI * 0.72;
  scene.add(skyDome);

  // Subtle horizon atmospheric veil so distant Missouri ridges melt into HDR sky without washing blue zenith
  const veilC = document.createElement('canvas'); veilC.width = 512; veilC.height = 128;
  const vg = veilC.getContext('2d');
  const gr = vg.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0.0, 'rgba(232,216,188,0.0)');
  gr.addColorStop(0.55, 'rgba(232,216,188,0.22)');
  gr.addColorStop(1.0, 'rgba(222,202,168,0.58)');
  vg.fillStyle = gr; vg.fillRect(0, 0, 512, 128);
  const veilTex = new THREE.CanvasTexture(veilC);
  veilTex.colorSpace = THREE.SRGBColorSpace;
  const horizonBand = new THREE.Mesh(
    new THREE.CylinderGeometry(122, 122, 22, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: veilTex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  horizonBand.position.y = 8.5;
  scene.add(horizonBand);

  return { hdrPath: skyTex.userData.sourcePath, skyDome };
}

// Transparent alpha-only track scuff/edge-wear/footprint overlay so REAL gravelly_sand PBR shines through 100%!
function makeTrackWearAlphaTex(seed = 71) {
  const rng = mulberry32(seed);
  const W = 1024, H = 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);

  // Soft darker dusty wear along side edges blending into meadow turf
  const eL = g.createLinearGradient(0, 0, 165, 0);
  eL.addColorStop(0, 'rgba(92,80,58,0.52)'); eL.addColorStop(1, 'rgba(92,80,58,0.0)');
  g.fillStyle = eL; g.fillRect(0, 0, 165, H);
  const eR = g.createLinearGradient(W, 0, W - 165, 0);
  eR.addColorStop(0, 'rgba(92,80,58,0.52)'); eR.addColorStop(1, 'rgba(92,80,58,0.0)');
  g.fillStyle = eR; g.fillRect(W - 165, 0, 165, H);

  // Subtle dusty center stride corridor (lighter dry tamped powder)
  for (let i = 0; i < 42; i++) {
    const x = 220 + rng() * (W - 440), y = rng() * H;
    const r = 65 + rng() * 110;
    const gr = g.createRadialGradient(x, y, 8, x, y, r);
    gr.addColorStop(0, rng() > 0.42 ? 'rgba(222,202,168,0.20)' : 'rgba(96,78,56,0.16)');
    gr.addColorStop(1, 'rgba(160,140,110,0.0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }

  // Scattered footprint scuff impressions + tiny cinder grit contrast
  for (let i = 0; i < 240; i++) {
    const x = 140 + rng() * (W - 280), y = rng() * H;
    g.save(); g.translate(x, y); g.rotate((rng() - 0.5) * 0.40);
    g.fillStyle = 'rgba(72,58,42,0.20)';
    g.beginPath(); g.ellipse(0, 0, 4.2 + rng() * 2.5, 9.5 + rng() * 4.5, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3.0);
  tex.anisotropy = 4;
  return tex;
}

// Woven duck-canvas normal & roughness relief maps for the weathered 1904 marathon banner
function makeCanvasWeaveMaps() {
  const S = 256;
  const nc = document.createElement('canvas'); nc.width = nc.height = S;
  const ng = nc.getContext('2d');
  ng.fillStyle = 'rgb(128,128,255)'; ng.fillRect(0, 0, S, S);
  const rc = document.createElement('canvas'); rc.width = rc.height = S;
  const rg = rc.getContext('2d');
  rg.fillStyle = 'rgb(232,232,232)'; rg.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 4) {
    for (let x = 0; x < S; x += 4) {
      const over = ((x / 4 + y / 4) % 2) === 0;
      ng.fillStyle = over ? 'rgb(144,128,248)' : 'rgb(112,128,248)';
      ng.fillRect(x, y, 4, 2);
      ng.fillStyle = over ? 'rgb(128,144,248)' : 'rgb(128,112,248)';
      ng.fillRect(x, y + 2, 2, 2);
      rg.fillStyle = over ? 'rgb(218,218,218)' : 'rgb(245,245,245)';
      rg.fillRect(x, y, 3, 3);
    }
  }
  const nTex = new THREE.CanvasTexture(nc);
  nTex.wrapS = nTex.wrapT = THREE.RepeatWrapping; nTex.repeat.set(10, 1.8);
  const rTex = new THREE.CanvasTexture(rc);
  rTex.wrapS = rTex.wrapT = THREE.RepeatWrapping; rTex.repeat.set(10, 1.8);
  return { normalMap: nTex, roughnessMap: rTex };
}

function makeWeatheredBannerTex() {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 192;
  const g = c.getContext('2d');
  // Rich warm unbleached duck canvas
  g.fillStyle = '#e6d7ba'; g.fillRect(0, 0, 1400, 192);

  // Subtle fabric fold shadows & natural aged mottling
  for (let x = 0; x < 1400; x += 22) {
    const sh = Math.sin(x * 0.048) * 0.055 + Math.cos(x * 0.019) * 0.035;
    g.fillStyle = sh > 0 ? `rgba(255,248,232,${sh})` : `rgba(88,66,42,${-sh})`;
    g.fillRect(x, 0, 22, 192);
  }
  const hemShade = g.createLinearGradient(0, 0, 0, 192);
  hemShade.addColorStop(0.0, 'rgba(92,68,42,0.22)');
  hemShade.addColorStop(0.14, 'rgba(92,68,42,0.0)');
  hemShade.addColorStop(0.84, 'rgba(92,68,42,0.0)');
  hemShade.addColorStop(1.0, 'rgba(84,60,36,0.26)');
  g.fillStyle = hemShade; g.fillRect(0, 0, 1400, 192);

  // Stitched canvas top/bottom hems
  g.strokeStyle = 'rgba(110,84,56,0.45)'; g.lineWidth = 2; g.setLineDash([7, 5]);
  g.beginPath(); g.moveTo(14, 15); g.lineTo(1386, 15); g.moveTo(14, 177); g.lineTo(1386, 177); g.stroke();
  g.setLineDash([]);

  // Muted period oxblood & slate double border
  g.strokeStyle = 'rgba(124,48,40,0.86)'; g.lineWidth = 7; g.strokeRect(20, 22, 1360, 148);
  g.strokeStyle = 'rgba(50,64,84,0.70)'; g.lineWidth = 3; g.strokeRect(32, 32, 1336, 128);

  // Subtle brass grommets along top & bottom hem edges
  for (const gx of [46, 360, 700, 1040, 1354]) {
    for (const gy of [10, 182]) {
      g.fillStyle = '#3b2e22'; g.beginPath(); g.arc(gx, gy, 5.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#c89e48'; g.lineWidth = 3.0; g.stroke();
    }
  }

  g.fillStyle = '#2b2019'; g.textAlign = 'center';
  g.font = '900 54px Cinzel, Fraunces, Georgia, serif';
  g.fillText('1904 OLYMPIC MARATHON', 700, 102);
  g.fillStyle = 'rgba(122,46,38,0.92)';
  g.font = '700 24px Fraunces, Georgia, serif';
  g.fillText('FRANCIS FIELD  ·  ST. LOUIS  ·  AUG. 30', 700, 144);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Richer sunlit late-summer leaf-cluster card texture (organic, NOT muddy grey!)
let cachedLeafTex = null;
function makeLeafClusterTex() {
  if (cachedLeafTex) return cachedLeafTex;
  const rng = mulberry32(317);
  const S = 256;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  for (let i = 0; i < 110; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = Math.pow(rng(), 0.60) * 94;
    const x = S / 2 + Math.cos(ang) * dist;
    const y = S / 2 + Math.sin(ang) * dist * 0.86;
    const rx = 12 + rng() * 17, ry = 8 + rng() * 13;
    // Directional top-left sunlit highlight across cluster
    const sunBias = Math.max(0, 1 - Math.hypot(x - 84, y - 76) / 185);
    const lum = 186 + Math.round(sunBias * 64 + (rng() - 0.5) * 28);
    g.save(); g.translate(x, y); g.rotate(rng() * Math.PI);
    g.fillStyle = `rgb(${Math.min(255, lum + 6)},${Math.min(255, lum + 16)},${Math.max(115, lum - 30)})`;
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
    if (dist > 48 && rng() > 0.66) {
      g.strokeStyle = 'rgba(34,46,24,0.38)';
      g.lineWidth = 1.8; g.stroke();
    }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedLeafTex = tex;
  return tex;
}

function buildOrganicTreeV3(scene, pos, s, barkSet, seed = 201) {
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(barkSet, 1.4, 2.6),
    color: new THREE.Color('#c6ab8e'), // lifted warm bark so grain catches raking afternoon sun!
    roughness: 0.92,
    normalScale: new THREE.Vector2(1.25, 1.25),
    envMapIntensity: 0.30,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.37 * s, 3.3 * s, 10), trunkMat);
  trunk.position.set(0, 1.62 * s, 0);
  trunk.rotation.z = (rng() - 0.5) * 0.11;
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);
  addContactAOLocal(THREE, g, 0, 0.015, 0, 1.15 * s, 1.15 * s, 0.36);

  const branchTips = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + (rng() - 0.5) * 0.5;
    const len = (1.4 + rng() * 0.72) * s;
    const tilt = 0.44 + rng() * 0.40;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.125 * s, len, 7), trunkMat);
    const baseH = (2.15 + rng() * 0.75) * s;
    br.position.set(Math.cos(a) * Math.sin(tilt) * len * 0.45, baseH + Math.cos(tilt) * len * 0.45, Math.sin(a) * Math.sin(tilt) * len * 0.45);
    br.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    br.castShadow = true; g.add(br);
    branchTips.push([
      Math.cos(a) * Math.sin(tilt) * len * 0.85,
      baseH + Math.cos(tilt) * len * 0.82,
      Math.sin(a) * Math.sin(tilt) * len * 0.85,
    ]);
  }
  branchTips.push([0, 4.15 * s, 0], [0.42 * s, 3.65 * s, -0.3 * s], [-0.45 * s, 3.45 * s, 0.32 * s]);

  const leafTex = makeLeafClusterTex();
  // Lifted warm late-summer greens (still natural & restrained — never neon!)
  const cols = ['#55743e', '#678649', '#799554', '#8aa15d', '#496336'];
  const mats = cols.map(col => new THREE.MeshStandardMaterial({
    map: leafTex, color: new THREE.Color(col),
    alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.88, envMapIntensity: 0.28,
  }));

  for (const [bx, by, bz] of branchTips) {
    const cardsHere = 4 + Math.floor(rng() * 2);
    for (let k = 0; k < cardsHere; k++) {
      const sz = (1.68 + rng() * 1.12) * s;
      const card = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * (0.84 + rng() * 0.22)), mats[(k + Math.floor(rng() * 5)) % mats.length]);
      card.position.set(bx + (rng() - 0.5) * 1.02 * s, by + (rng() - 0.34) * 0.90 * s, bz + (rng() - 0.5) * 1.02 * s);
      card.rotation.set((rng() - 0.5) * 0.72, rng() * Math.PI, (rng() - 0.5) * 0.52);
      card.castShadow = true; card.receiveShadow = true;
      g.add(card);
    }
  }
  g.position.copy(B2T(pos));
  scene.add(g);
  return g;
}

// Crisp cast-family inked spectator face texture (eyes, brows, warm grins, cheers, moustaches)
function makeSpecFaceTex(variant = 0, stache = false) {
  const S = 128;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  g.strokeStyle = '#1f1b19'; g.fillStyle = '#1f1b19'; g.lineCap = 'round';
  const lookShift = variant % 3 === 0 ? 4.5 : (variant % 3 === 1 ? -3.5 : 1.0);
  const ey = 54;
  g.beginPath(); g.ellipse(45 + lookShift, ey, 5.2, 6.4, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(81 + lookShift, ey, 5.2, 6.4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f5eee2';
  g.beginPath(); g.arc(43.5 + lookShift, ey - 2.2, 1.8, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(79.5 + lookShift, ey - 2.2, 1.8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1f1b19';
  g.lineWidth = 4.6;
  const bOff = variant % 2 === 0 ? -3 : 0;
  g.beginPath(); g.moveTo(33, 37 + bOff); g.quadraticCurveTo(45, 31 + bOff, 56, 37); g.stroke();
  g.beginPath(); g.moveTo(71, 37); g.quadraticCurveTo(82, 31 + bOff, 94, 37 + bOff); g.stroke();
  if (stache) {
    g.fillStyle = '#4c3a2d';
    g.beginPath(); g.ellipse(54, 73, 14, 5.8, -0.18, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(74, 73, 14, 5.8, 0.18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1f1b19';
  }
  g.lineWidth = 4.2;
  if (variant % 4 === 0) {
    g.beginPath(); g.ellipse(64, 88, 12, 9, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c45b68'; g.beginPath(); g.ellipse(64, 92, 7, 3.8, 0, 0, Math.PI * 2); g.fill();
  } else {
    g.beginPath(); g.moveTo(47, 81); g.quadraticCurveTo(64, 96, 81, 80); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Fast lightweight multi-part character-family 1904 crowd (ink-rimmed egg heads, varied hats, waving straw hats & hankies!)
function buildSpectatorKitV3() {
  const matCache = new Map();
  const M = (col, r = 0.88) => {
    const k = `${col}_${r}`;
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, envMapIntensity: 0.28 }));
    return matCache.get(k);
  };
  const faceMats = [0, 1, 2, 3].map(v => [false, true].map(st => new THREE.MeshBasicMaterial({
    map: makeSpecFaceTex(v, st), transparent: true, depthWrite: false, alphaTest: 0.05,
  })));
  const outlineMat = new THREE.MeshBasicMaterial({ color: '#241e1b', side: THREE.BackSide });
  const handTexMat = M('#e2d0ba', 0.86);
  const darkPants = M('#38322f', 0.90);
  const maroonBand = M('#7c2d29', 0.86);
  const navyBand = M('#2d4360', 0.86);

  const headGeo = new THREE.SphereGeometry(0.152, 12, 10); headGeo.scale(1.06, 0.96, 0.96);
  const headRimGeo = new THREE.SphereGeometry(0.163, 12, 10); headRimGeo.scale(1.07, 0.98, 0.97);
  const faceDecalGeo = new THREE.PlaneGeometry(0.25, 0.25);
  const menTorsoGeo = new THREE.CylinderGeometry(0.168, 0.218, 0.56, 10);
  const shoulderGeo = new THREE.SphereGeometry(0.178, 10, 7); shoulderGeo.scale(1.26, 0.56, 0.82);
  const dressTorsoGeo = new THREE.CylinderGeometry(0.148, 0.270, 0.62, 10);
  const sleeveUpperGeo = new THREE.CylinderGeometry(0.053, 0.045, 0.30, 7);
  const sleeveLowerGeo = new THREE.CylinderGeometry(0.043, 0.036, 0.26, 7);
  const handGeo = new THREE.SphereGeometry(0.050, 7, 6);
  const collarGeo = new THREE.CylinderGeometry(0.090, 0.114, 0.06, 10);
  const boaterBrimGeo = new THREE.CylinderGeometry(0.24, 0.242, 0.024, 14);
  const boaterCrownGeo = new THREE.CylinderGeometry(0.134, 0.140, 0.098, 12);
  const boaterBandGeo = new THREE.CylinderGeometry(0.143, 0.143, 0.030, 12);
  const bowlerCrownGeo = new THREE.SphereGeometry(0.148, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const bowlerBrimGeo = new THREE.CylinderGeometry(0.210, 0.216, 0.024, 14);
  const flatCapGeo = new THREE.SphereGeometry(0.158, 10, 7); flatCapGeo.scale(1.06, 0.38, 1.25);
  const picHatBrimGeo = new THREE.CylinderGeometry(0.30, 0.32, 0.025, 14);
  const picHatCrownGeo = new THREE.SphereGeometry(0.128, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const bunGeo = new THREE.SphereGeometry(0.108, 8, 6);
  const hankyGeo = new THREE.PlaneGeometry(0.19, 0.16);
  const hankyMat = new THREE.MeshBasicMaterial({ color: '#ece4d4', side: THREE.DoubleSide });

  // Slightly richer muted Edwardian palette (lifts dead grey mush while staying 100% historically grounded!)
  const MEN_COATS = ['#474348', '#3c4e63', '#6b5344', '#495a46', '#5e494d', '#846f5c', '#c6b89e', '#585148', '#68443f'];
  const WOMEN_DRESSES = ['#7f4f50', '#607664', '#756680', '#9f886b', '#4d6175', '#a88178', '#d2c7b2'];
  const SKINS = ['#ebd8be', '#e2ccad', '#d9bf9b', '#e7d5b8', '#ceb08a'];
  const STRAW_COLS = ['#dec78f', '#d2b97e', '#e2cfa0'];
  const DARK_HATS = ['#3a3538', '#483e36', '#384654', '#56473a'];
  const HAIR_COLS = ['#3f2e22', '#604531', '#2d2420', '#775a42', '#8e7d6e'];

  function spawn(rng, opts = {}) {
    const isWoman = rng() < 0.40;
    const g = new THREE.Group();
    const scale = 0.92 + rng() * 0.16;
    const coatCol = isWoman ? WOMEN_DRESSES[Math.floor(rng() * WOMEN_DRESSES.length)] : MEN_COATS[Math.floor(rng() * MEN_COATS.length)];
    const coatMat = M(coatCol, 0.90);
    const shirtMat = M('#e2d9c6', 0.88);
    const skinMat = M(SKINS[Math.floor(rng() * SKINS.length)], 0.85);
    const hairMat = M(HAIR_COLS[Math.floor(rng() * HAIR_COLS.length)], 0.92);

    const torso = new THREE.Mesh(isWoman ? dressTorsoGeo : menTorsoGeo, coatMat);
    torso.position.y = 0.29; torso.castShadow = !opts.far; torso.receiveShadow = true; g.add(torso);
    const shldr = new THREE.Mesh(shoulderGeo, coatMat);
    shldr.position.y = 0.56; shldr.scale.set(isWoman ? 0.86 : 1.0, 1.0, 1.0); g.add(shldr);
    const collar = new THREE.Mesh(collarGeo, shirtMat); collar.position.y = 0.61; g.add(collar);

    // Character-family rounded egg head + thin dark ink rim hull (kills peg/blob look instantly!)
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 0.77; if (!opts.far) head.castShadow = true; g.add(head);
    if (opts.detailed) {
      const rim = new THREE.Mesh(headRimGeo, outlineMat);
      rim.position.y = 0.77; g.add(rim);
      const fMat = faceMats[Math.floor(rng() * 4)][!isWoman && rng() > 0.44 ? 1 : 0];
      const fPlane = new THREE.Mesh(faceDecalGeo, fMat);
      fPlane.position.set(0, 0.768, 0.148); g.add(fPlane);
    }

    const hr = rng();
    const wavingHat = !isWoman && !opts.far && hr < 0.36 && rng() < 0.22;
    if (!isWoman) {
      if (hr < 0.38 && !wavingHat) {
        const straw = M(STRAW_COLS[Math.floor(rng() * STRAW_COLS.length)], 0.88);
        const brim = new THREE.Mesh(boaterBrimGeo, straw); brim.position.y = 0.865; g.add(brim);
        const crown = new THREE.Mesh(boaterCrownGeo, straw); crown.position.y = 0.916; g.add(crown);
        const band = new THREE.Mesh(boaterBandGeo, rng() > 0.45 ? maroonBand : navyBand); band.position.y = 0.888; g.add(band);
      } else if (hr < 0.64 && !wavingHat) {
        const dm = M(DARK_HATS[Math.floor(rng() * DARK_HATS.length)], 0.88);
        const brim = new THREE.Mesh(bowlerBrimGeo, dm); brim.position.y = 0.858; g.add(brim);
        const cr = new THREE.Mesh(bowlerCrownGeo, dm); cr.position.y = 0.858; cr.scale.set(1.0, 1.05, 1.0); g.add(cr);
      } else if (hr < 0.88 && !wavingHat) {
        const cm = M(DARK_HATS[Math.floor(rng() * DARK_HATS.length)], 0.92);
        const cap = new THREE.Mesh(flatCapGeo, cm); cap.position.set(0, 0.888, 0.03); cap.rotation.x = 0.14; g.add(cap);
      } else {
        const hcap = new THREE.Mesh(bowlerCrownGeo, hairMat); hcap.position.y = 0.80; hcap.scale.set(1.05, 0.88, 1.03); g.add(hcap);
      }
    } else {
      if (hr < 0.68) {
        const hatMat = M(['#d6c49e', '#7c5a56', '#55655b', '#c6b092', '#646e7c'][Math.floor(rng() * 5)], 0.88);
        const brim = new THREE.Mesh(picHatBrimGeo, hatMat); brim.position.y = 0.868; brim.rotation.z = (rng() - 0.5) * 0.12; g.add(brim);
        const cr = new THREE.Mesh(picHatCrownGeo, hatMat); cr.position.y = 0.878; g.add(cr);
        const trim = new THREE.Mesh(new THREE.SphereGeometry(0.056, 7, 6), M(rng() > 0.45 ? '#a85a58' : '#e6dcc6', 0.88));
        trim.position.set(0.11, 0.898, 0.08); g.add(trim);
      } else {
        const hcap = new THREE.Mesh(bowlerCrownGeo, hairMat); hcap.position.y = 0.80; hcap.scale.set(1.08, 0.95, 1.08); g.add(hcap);
        const bun = new THREE.Mesh(bunGeo, hairMat); bun.position.set(0, 0.78, -0.14); g.add(bun);
      }
    }

    const poseRoll = rng();
    const animArms = [];
    for (const side of [-1, 1]) {
      const shoulderPiv = new THREE.Group();
      shoulderPiv.position.set(side * 0.218, 0.54, 0.01);
      const uArm = new THREE.Mesh(sleeveUpperGeo, coatMat); uArm.position.y = -0.13; shoulderPiv.add(uArm);
      const lArm = new THREE.Mesh(sleeveLowerGeo, coatMat); lArm.position.set(0, -0.34, 0.05); lArm.rotation.x = -0.45; shoulderPiv.add(lArm);
      const hand = new THREE.Mesh(handGeo, handTexMat); hand.position.set(0, -0.46, 0.11); shoulderPiv.add(hand);

      const wavingThis = (wavingHat && side === 1) || (poseRoll < 0.46 && side === 1) || (poseRoll < 0.20 && side === -1);
      if (opts.leanRail && !wavingThis) {
        shoulderPiv.rotation.set(-0.92, 0, side * 0.18);
      } else if (wavingThis) {
        shoulderPiv.rotation.set(-2.38 + (rng() - 0.5) * 0.32, 0, side * (0.28 + rng() * 0.24));
        if (wavingHat && side === 1) {
          const straw = M(STRAW_COLS[Math.floor(rng() * STRAW_COLS.length)], 0.88);
          const wBrim = new THREE.Mesh(boaterBrimGeo, straw); wBrim.scale.setScalar(0.86); wBrim.position.set(0, -0.52, 0.16); wBrim.rotation.x = 1.25; shoulderPiv.add(wBrim);
          const wCr = new THREE.Mesh(boaterCrownGeo, straw); wCr.scale.setScalar(0.86); wCr.position.set(0, -0.52, 0.20); wCr.rotation.x = 1.25; shoulderPiv.add(wCr);
        } else if (rng() < 0.26 && !opts.far) {
          const hk = new THREE.Mesh(hankyGeo, hankyMat); hk.position.set(side * 0.03, -0.52, 0.14); hk.rotation.z = rng() * 0.6; shoulderPiv.add(hk);
        }
        animArms.push({ piv: shoulderPiv, baseRz: shoulderPiv.rotation.z, phase: rng() * Math.PI * 2, spd: 3.8 + rng() * 2.4 });
      } else {
        shoulderPiv.rotation.set(-0.22, 0, side * 0.16);
      }
      g.add(shoulderPiv);
    }

    if (opts.standing) {
      const lower = new THREE.Mesh(
        isWoman ? new THREE.CylinderGeometry(0.245, 0.295, 0.54, 10) : new THREE.CylinderGeometry(0.165, 0.185, 0.52, 9),
        isWoman ? coatMat : darkPants
      );
      lower.position.y = -0.22; g.add(lower);
    }
    g.scale.setScalar(scale);
    return { g, animArms };
  }
  return { spawn };
}

export async function build(threeLib, scene, renderer) {
  THREE = threeLib;
  const [brickSetRaw, woodSetRaw, grassSetRaw, dirtSetRaw, stoneSetRaw, metalSetRaw, barkSetRaw] = await Promise.all([
    loadPBRSet(THREE, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall', { repeat: [3.2, 1.5] }),
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [4.0, 0.7] }),
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [22, 20] }),
    loadPBRSet(THREE, 'dirt_road__gravelly_sand', 'gravelly_sand', { repeat: [3.0, 15.0] }),
    loadPBRSet(THREE, 'stone_cobble__rock_wall_13', 'rock_wall_13', { repeat: [2.2, 0.8] }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.5, 1.5], hasMetal: true }),
    loadPBRSet(THREE, 'tree_bark__bark_brown_02', 'bark_brown_02', { repeat: [1.4, 2.6] }),
  ]);

  const brickSet = tagPBRSet(brickSetRaw, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall');
  const woodSet = tagPBRSet(woodSetRaw, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks');
  const grassSet = tagPBRSet(grassSetRaw, 'grass_meadow__leafy_grass', 'leafy_grass');
  const dirtSet = tagPBRSet(dirtSetRaw, 'dirt_road__gravelly_sand', 'gravelly_sand');
  const stoneSet = tagPBRSet(stoneSetRaw, 'stone_cobble__rock_wall_13', 'rock_wall_13');
  const metalSet = tagPBRSet(metalSetRaw, 'metal_brass__metal_plate', 'metal_plate', true);
  const barkSet = tagPBRSet(barkSetRaw, 'tree_bark__bark_brown_02', 'bark_brown_02');

  // Bind local HDRI directly to BOTH scene.environment AND visible sky dome!
  const hdrInfo = await bindLocalHDRSkyAndEnv(
    renderer, scene,
    '/ep/assets/look_light/hdris/lonely_road_afternoon_puresky_1k.hdr',
    0.44, // environment cap <= 0.45
    0.66  // visible sky dome balanced softly for ACESFilmicToneMapping
  );
  scene.fog = new THREE.Fog('#decba8', 22, 82);

  const M = (col, r = 0.88, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m, envMapIntensity: 0.28 });
  // Bright brass & forged iron — roughnessMap + normalMap ONLY (NO dark metal_plate_diffuse multiply!)
  const ironRn = cloneTagged(metalSet, 1.4, 1.4);
  const ironMat = new THREE.MeshStandardMaterial({
    roughnessMap: ironRn.roughnessMap, normalMap: ironRn.normalMap, normalScale: new THREE.Vector2(0.28, 0.28),
    color: new THREE.Color('#5a5658'), metalness: 0.56, roughness: 0.44, envMapIntensity: 0.45,
  });
  const brassRn = cloneTagged(metalSet, 1.2, 1.2);
  const brassMat = new THREE.MeshStandardMaterial({
    roughnessMap: brassRn.roughnessMap, normalMap: brassRn.normalMap, normalScale: new THREE.Vector2(0.18, 0.18),
    color: new THREE.Color('#dfb34c'), metalness: 0.48, roughness: 0.30, emissive: '#3e2904', emissiveIntensity: 0.10, envMapIntensity: 0.45,
  });

  const add = (mesh, name, cast = true) => { mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh; };
  const bBox = (name, w, d, h, at, mat, o = {}) => {
    const mesh = new THREE.Mesh(bevelBoxGeo(THREE, w, h, d, o.r ?? 0.02, 1), mat);
    mesh.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rz) mesh.rotation.y = o.rz;
    if (o.rx) mesh.rotation.x = o.rx;
    return add(mesh, name, o.cast ?? true);
  };

  // Real dusty 1904 earth/cinder track using DIRECT gravelly_sand PBR maps (ZERO flat paint covering diffuse!)
  const trackMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(dirtSet, 3.0, 14.5),
    color: new THREE.Color('#d8c4a6'), // gentle warm Missouri sun-baked earth lift
    roughness: 0.96,
    metalness: 0.0,
    normalScale: new THREE.Vector2(0.95, 0.95),
    envMapIntensity: 0.22,
  });
  const track = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 52), trackMat);
  track.name = 'track_gravelly_sand_pbr';
  track.rotation.x = -Math.PI / 2; track.position.copy(B2T([0, 8, 0])); track.receiveShadow = true; scene.add(track);

  // Alpha-only scuff/footprint/edge-wear overlay letting 100% of real PBR grit shine through!
  const trackWear = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 52),
    new THREE.MeshBasicMaterial({ map: makeTrackWearAlphaTex(71), transparent: true, opacity: 0.85, depthWrite: false })
  );
  trackWear.rotation.x = -Math.PI / 2; trackWear.position.copy(B2T([0, 8, 0.006])); scene.add(trackWear);

  // Faint hand-dusted chalk start line
  const chalkC = document.createElement('canvas'); chalkC.width = 512; chalkC.height = 64;
  const cg = chalkC.getContext('2d'); const rngCh = mulberry32(808);
  for (let i = 0; i < 650; i++) {
    cg.fillStyle = `rgba(242,236,222,${0.14 + rngCh() * 0.30})`;
    cg.beginPath(); cg.ellipse(rngCh() * 512, 16 + rngCh() * 32, 4 + rngCh() * 14, 2 + rngCh() * 6, 0, 0, Math.PI * 2); cg.fill();
  }
  const chalk = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 0.22),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(chalkC), transparent: true, opacity: 0.78, depthWrite: false })
  );
  chalk.rotation.x = -Math.PI / 2; chalk.position.copy(B2T([0, 0.02, 0.012])); scene.add(chalk);

  // Warm sun-baked summer grass infield & perimeter using leafy_grass PBR directly
  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 140),
    new THREE.MeshStandardMaterial({ ...grassSet, color: new THREE.Color('#bcc08b'), roughness: 0.96, normalScale: new THREE.Vector2(0.85, 0.85), envMapIntensity: 0.22 })
  );
  turf.name = 'turf_leafy_grass_pbr';
  turf.rotation.x = -Math.PI / 2; turf.position.copy(B2T([0, 26, -0.02])); turf.receiveShadow = true; scene.add(turf);

  // Shoulder gravel pebbles & dry grass blades along timber rail bases
  const rngE = mulberry32(551);
  const pebMat = new THREE.MeshStandardMaterial({ ...cloneTagged(stoneSet, 0.6, 0.6), color: '#c4b59c', roughness: 0.94, envMapIntensity: 0.24 });
  const tuftMat = M('#808454', 0.94);
  for (const side of [-1, 1]) {
    for (let y = -5; y <= 20; y += 0.80) {
      if (rngE() > 0.30) {
        const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.036 + rngE() * 0.042, 0), pebMat);
        peb.scale.set(1.3, 0.48, 1.0);
        peb.position.copy(B2T([side * (3.28 + rngE() * 0.48), y + (rngE() - 0.5) * 0.4, 0.016]));
        peb.castShadow = true; scene.add(peb);
      }
      if (rngE() > 0.35) {
        for (let k = 0; k < 3; k++) {
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18 + rngE() * 0.16, 4), tuftMat);
          blade.position.copy(B2T([side * (3.62 + rngE() * 0.25), y + (rngE() - 0.5) * 0.5, 0.08]));
          blade.rotation.set((rngE() - 0.5) * 0.4, 0, (rngE() - 0.5) * 0.5);
          scene.add(blade);
        }
      }
    }
  }

  // Lifted warm weathered timber materials (showing real weathered_brown_planks grain — NEVER crushed black!)
  const timberPost = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 1.2, 1.8),
    color: new THREE.Color('#c2a586'), roughness: 0.88, normalScale: new THREE.Vector2(1.05, 1.05), envMapIntensity: 0.30,
  });
  const timberRail = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 6.2, 0.45),
    color: new THREE.Color('#ceb394'), roughness: 0.86, normalScale: new THREE.Vector2(1.0, 1.0), envMapIntensity: 0.30,
  });
  const timberBleachA = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 5.0, 0.8),
    color: new THREE.Color('#b99c7f'), roughness: 0.88, normalScale: new THREE.Vector2(0.95, 0.95), envMapIntensity: 0.28,
  });
  const timberBleachB = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 5.0, 0.8),
    color: new THREE.Color('#a4886d'), roughness: 0.90, normalScale: new THREE.Vector2(0.95, 0.95), envMapIntensity: 0.28,
  });
  const stoneTrimMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(stoneSet, 2.2, 0.8),
    color: new THREE.Color('#ded3be'), roughness: 0.88, normalScale: new THREE.Vector2(1.05, 1.05), envMapIntensity: 0.32,
  });

  // Left & Right realistic weathered timber fences + braced bleachers + fast lightweight character-family crowd!
  const crowdKit = buildSpectatorKitV3();
  const rngC = mulberry32(1904);
  const crowdAnim = [];

  for (const side of [-1, 1]) {
    const railX = side * 3.82;
    addContactAO(THREE, scene, [railX, 7.5, 0], 0.42, 14.0, 0.34);

    // Chamfered weathered timber posts with caps, iron bolt heads & subtle organic jitter!
    for (let y = -5.5; y <= 21.5; y += 2.25) {
      const px = railX + (rngC() - 0.5) * 0.035;
      const tilt = (rngC() - 0.5) * 0.035;
      const post = bBox(`fence_post_${side}`, 0.14, 0.14, 1.15, [px, y, 0], timberPost, { r: 0.018 });
      post.rotation.z = tilt;
      bBox(`fence_cap_${side}`, 0.175, 0.175, 0.05, [px, y, 1.14], timberRail, { r: 0.012 });
      // Iron carriage bolt heads fastening horizontal rails
      for (const bz of [0.56, 0.99]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.025, 8), ironMat);
        bolt.rotation.z = Math.PI / 2;
        bolt.position.copy(B2T([px - side * 0.075, y, bz]));
        scene.add(bolt);
      }
      addContactAO(THREE, scene, [px, y, 0], 0.16, 0.16, 0.38);
    }
    bBox(`fence_top_${side}`, 0.085, 27.4, 0.115, [railX - side * 0.03, 8.0, 0.94], timberRail, { r: 0.014 });
    bBox(`fence_mid_${side}`, 0.075, 27.4, 0.095, [railX - side * 0.03, 8.0, 0.51], timberBleachA, { r: 0.014 });
    // Low kickboard timber rail anchoring fence cleanly to dust earth!
    bBox(`fence_kick_${side}`, 0.06, 27.4, 0.16, [railX - side * 0.02, 8.0, 0.03], timberBleachB, { r: 0.010 });

    // Dense 2-row standing rail crowd (leaning, waving straw hats & hankies, reacting!)
    for (let row = 0; row < 2; row++) {
      const standX = side * (4.24 + row * 0.50);
      for (let y = -4.2; y <= 19.6; y += 0.56 + (rngC() - 0.5) * 0.10) {
        if (rngC() < 0.05) continue;
        const { g, animArms } = crowdKit.spawn(rngC, {
          standing: true, leanRail: row === 0,
          detailed: y > -4.0 && y < 12.8, far: y > 13.8,
        });
        g.position.copy(B2T([standX + (rngC() - 0.5) * 0.08, y + (row % 2) * 0.24 + (rngC() - 0.5) * 0.08, 0.42]));
        g.rotation.y = side === -1 ? Math.PI * 0.52 + (rngC() - 0.5) * 0.46 : -Math.PI * 0.52 + (rngC() - 0.5) * 0.46;
        scene.add(g);
        crowdAnim.push({ g, baseY: g.position.y, phase: rngC() * Math.PI * 2, animArms, cheerAmp: 0.034 + rngC() * 0.038 });
      }
    }

    // 7-tier sloped weathered timber bleachers with visible cross-bracing!
    const bStartX = side * 5.20;
    const bLen = 28.0; const bCenterY = 8.4;
    addContactAO(THREE, scene, [side * 7.6, bCenterY, 0], 3.2, 14.5, 0.34);
    bBox(`bl_apron_${side}`, 0.12, bLen, 1.05, [bStartX - side * 0.34, bCenterY, 0], timberBleachB, { r: 0.015 });
    for (let y = -5.2; y <= 21.8; y += 3.8) {
      for (let tier = 0; tier < 7; tier += 2) {
        bBox(`bl_post_${side}`, 0.15, 0.15, 0.70 + tier * 0.44, [side * (5.22 + tier * 0.72), y, 0], timberPost, { r: 0.01 });
      }
      const brace = new THREE.Mesh(bevelBoxGeo(THREE, 4.6, 0.11, 0.08, 0.01, 1), timberBleachB);
      brace.position.copy(B2T([side * 7.3, y, 1.65])); brace.rotation.z = side * 0.48; scene.add(brace);
    }
    for (let tier = 0; tier < 7; tier++) {
      const tx = side * (5.26 + tier * 0.74);
      const tz = 0.68 + tier * 0.46;
      bBox(`bl_plank_${side}_${tier}`, 0.72, bLen, 0.12, [tx, bCenterY, tz], tier % 2 ? timberBleachA : timberBleachB, { r: 0.015 });
      bBox(`bl_riser_${side}_${tier}`, 0.08, bLen, 0.34, [tx - side * 0.34, bCenterY, tz - 0.32], timberBleachB, { cast: false, r: 0.01 });
      for (let y = -4.2; y <= 20.6; y += 0.62 + (rngC() - 0.5) * 0.12) {
        if (rngC() < 0.08) continue;
        const { g, animArms } = crowdKit.spawn(rngC, {
          standing: false, leanRail: false,
          detailed: tier <= 2 && y < 11.8, far: tier >= 4 || y > 14.5,
        });
        g.position.copy(B2T([tx + (rngC() - 0.5) * 0.10, y + (tier % 2) * 0.25, tz + 0.12]));
        g.rotation.y = side === -1 ? Math.PI * 0.50 + (rngC() - 0.5) * 0.48 : -Math.PI * 0.50 + (rngC() - 0.5) * 0.48;
        scene.add(g);
        crowdAnim.push({ g, baseY: g.position.y, phase: rngC() * Math.PI * 2, animArms, cheerAmp: 0.028 + rngC() * 0.036 });
      }
    }
  }

  // Finished rear wooden balustrade fence w/ capped piers (replaces rough blank dark plank wall!)
  bBox('rear_plinth', 58, 0.34, 0.48, [0, 22.8, 0], stoneTrimMat, { r: 0.02 });
  bBox('rear_rail_top', 58, 0.18, 0.10, [0, 22.8, 1.56], timberRail, { r: 0.012 });
  bBox('rear_rail_bot', 58, 0.16, 0.08, [0, 22.8, 0.54], timberBleachA, { r: 0.010 });
  for (let x = -22; x <= 22; x += 4.0) {
    bBox('rear_pier', 0.38, 0.38, 1.62, [x, 22.8, 0], stoneTrimMat, { r: 0.02 });
    bBox('rear_pier_cap', 0.48, 0.48, 0.10, [x, 22.8, 1.60], stoneTrimMat, { r: 0.018 });
  }
  for (let x = -20; x <= 20; x += 0.44) {
    if (Math.abs((x + 22) % 4) < 0.25) continue;
    bBox('rear_picket', 0.085, 0.06, 0.98, [x, 22.8, 0.58], timberBleachA, { cast: false, r: 0.008 });
  }

  // Finished 1904 Francis Field brick pavilion (stone plinth, pilasters, multi-pane mullioned windows, hipped slate roof + rafter tails!)
  const brickMat = new THREE.MeshStandardMaterial({
    ...brickSet, color: new THREE.Color('#d2b49e'), roughness: 0.88,
    normalScale: new THREE.Vector2(1.05, 1.05), envMapIntensity: 0.30,
  });
  const sashMat = M('#ede5d2', 0.78);
  const slateRoofMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5a5a60'), roughness: 0.84, metalness: 0.08, envMapIntensity: 0.34,
  });
  bBox('pav_plinth', 12.2, 5.0, 0.76, [-1.5, 25.4, 0], stoneTrimMat, { r: 0.03 });
  bBox('pavilion', 11.6, 4.5, 4.1, [-1.5, 25.4, 0.74], brickMat, { r: 0.03 });
  bBox('pav_cornice_a', 12.0, 4.9, 0.18, [-1.5, 25.4, 4.66], stoneTrimMat, { r: 0.02 });
  bBox('pav_cornice_b', 12.4, 5.3, 0.22, [-1.5, 25.4, 4.82], stoneTrimMat, { r: 0.025 });
  // Pilasters dividing pavilion bays
  for (const px of [-7.0, -3.3, 0.3, 4.0]) {
    bBox('pav_pilaster', 0.42, 0.24, 3.92, [px, 23.16, 0.76], stoneTrimMat, { cast: false, r: 0.02 });
  }
  // Multi-pane arched/mullioned windows with cream wood sashes, sills & stone lintels!
  for (const ax of [-5.15, -1.5, 2.15]) {
    bBox('pav_lintel', 2.08, 0.26, 0.24, [ax, 23.14, 4.06], stoneTrimMat, { cast: false, r: 0.02 });
    bBox('pav_keystone', 0.34, 0.30, 0.34, [ax, 23.12, 4.04], stoneTrimMat, { cast: false, r: 0.02 });
    bBox('pav_sill', 2.04, 0.28, 0.16, [ax, 23.12, 1.54], stoneTrimMat, { cast: false, r: 0.02 });
    bBox('pav_frame', 1.84, 0.20, 2.38, [ax, 23.16, 1.68], sashMat, { cast: false, r: 0.02 });
    bBox('pav_glass', 1.54, 0.24, 2.08, [ax, 23.14, 1.82], new THREE.MeshPhysicalMaterial({ color: '#2b313a', roughness: 0.16, clearcoat: 0.85, envMapIntensity: 0.45 }), { cast: false, r: 0.01 });
    // Mullions (2 vertical + 2 horizontal bars)
    for (const mx of [-0.26, 0.26]) bBox('pav_mull_v', 0.055, 0.26, 2.10, [ax + mx, 23.12, 1.82], sashMat, { cast: false, r: 0.005 });
    for (const mz of [2.50, 3.20]) bBox('pav_mull_h', 1.58, 0.26, 0.055, [ax, 23.12, mz], sashMat, { cast: false, r: 0.005 });
  }
  // Hipped pitched slate roof + overhanging eave fascia + visible rafter tails!
  const roofGeo = new THREE.ConeGeometry(7.2, 2.05, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, slateRoofMat);
  roof.scale.set(1.26, 1.0, 0.62);
  roof.position.copy(B2T([-1.5, 25.4, 5.95]));
  roof.castShadow = true; roof.receiveShadow = true; scene.add(roof);
  for (let rx = -7.2; rx <= 4.3; rx += 0.95) {
    bBox('pav_rafter', 0.08, 0.34, 0.10, [rx, 22.85, 4.90], timberBleachB, { cast: false, r: 0.01 });
  }

  // Flagpoles flanking finished pavilion roof with gleaming brass finial orbs
  const flagMeshes = [];
  for (const [fx, fCol] of [[-5.8, '#8d3b34'], [2.8, '#384e6b']]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 3.8, 8), timberRail);
    pole.position.copy(B2T([fx, 24.4, 6.7])); scene.add(pole);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), brassMat);
    orb.position.copy(B2T([fx, 24.4, 8.65])); scene.add(orb);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.58, 6, 2), M(fCol, 0.88));
    fl.position.copy(B2T([fx + 0.53, 24.4, 8.15])); fl.material.side = THREE.DoubleSide;
    scene.add(fl); flagMeshes.push(fl);
  }

  // Sturdy grounded timber gantry posts + stone plinths + knee braces + iron brackets + grommets/ropes holding woven canvas banner!
  const banY = 9.0; const banX = 4.02;
  for (const sx of [-banX, banX]) {
    addContactAO(THREE, scene, [sx, banY, 0], 0.44, 0.44, 0.42);
    // Stone plinth base grounded cleanly on track shoulder
    bBox('ban_plinth_base', 0.54, 0.54, 0.42, [sx, banY, 0], stoneTrimMat, { r: 0.03 });
    bBox('ban_plinth_cap', 0.44, 0.44, 0.14, [sx, banY, 0.40], stoneTrimMat, { r: 0.02 });
    // Square chamfered timber upright post + rear diagonal strut for rock-solid grounding
    bBox('ban_post', 0.22, 0.22, 4.72, [sx, banY, 0.50], timberPost, { r: 0.02 });
    const strut = new THREE.Mesh(bevelBoxGeo(THREE, 0.12, 1.55, 0.12, 0.015, 1), timberBleachB);
    strut.position.copy(B2T([sx, banY + 0.55, 1.02])); strut.rotation.x = 0.68; strut.castShadow = true; scene.add(strut);
    bBox('ban_strut_pad', 0.24, 0.24, 0.12, [sx, banY + 1.08, 0], stoneTrimMat, { r: 0.015 });
    // Forged iron strap bracket collars + brass finial cap
    for (const bz of [3.55, 4.65]) {
      bBox('ban_iron_collar', 0.255, 0.255, 0.09, [sx, banY, bz], ironMat, { r: 0.008 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), ironMat);
      ring.position.copy(B2T([sx - Math.sign(sx) * 0.15, banY, bz + 0.04]));
      ring.rotation.y = Math.PI / 2; scene.add(ring);
    }
    bBox('ban_cap', 0.30, 0.30, 0.09, [sx, banY, 5.18], ironMat, { r: 0.015 });
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), brassMat);
    fin.position.copy(B2T([sx, banY, 5.34])); scene.add(fin);
  }
  // Braided hemp guy-ropes anchoring top & bottom corners directly into iron rings!
  const ropeMat = M('#b59f76', 0.94);
  for (const sx of [-1, 1]) {
    const topRope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 7), ropeMat);
    topRope.position.copy(B2T([sx * 3.66, banY, 4.63])); topRope.rotation.z = sx * 1.32; scene.add(topRope);
    const botRope = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.52, 7), ropeMat);
    botRope.position.copy(B2T([sx * 3.66, banY, 3.66])); botRope.rotation.z = -sx * 1.38; scene.add(botRope);
  }
  // Heavy woven duck-canvas banner with realistic catenary sag + fabric weave normal/roughness relief
  const banGeo = new THREE.PlaneGeometry(6.85, 0.98, 28, 6);
  const bPos = banGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i), vy = bPos.getY(i);
    const u = vx / 3.425;
    bPos.setY(i, vy - (1 - u * u) * 0.21);
    bPos.setZ(i, Math.sin(vx * 1.52) * 0.035 + Math.cos(vy * 3.0) * 0.016);
  }
  banGeo.computeVertexNormals();
  const weave = makeCanvasWeaveMaps();
  const bannerMesh = new THREE.Mesh(banGeo, new THREE.MeshStandardMaterial({
    map: makeWeatheredBannerTex(),
    normalMap: weave.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: weave.roughnessMap,
    roughness: 0.94,
    side: THREE.DoubleSide,
    envMapIntensity: 0.22,
  }));
  bannerMesh.name = 'banner_woven_canvas';
  bannerMesh.position.copy(B2T([0, banY, 4.22]));
  bannerMesh.castShadow = true; scene.add(bannerMesh);

  // Bunting rope hanging gracefully beneath banner
  const bCols = ['#943f37', '#e0d4be', '#3c5474'];
  const triMeshes = [];
  for (let i = -8; i <= 8; i++) {
    const u = i / 8;
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 3), M(bCols[(i + 12) % 3], 0.90));
    tri.rotation.x = Math.PI;
    tri.position.copy(B2T([i * 0.44, banY, 3.46 - (1 - u * u) * 0.14]));
    scene.add(tri); triMeshes.push(tri);
  }

  // Richer organic forked bark trees framing perimeter cleanly
  const treeDefs = [
    [-12.2, 16.5, 1.48, 701], [-9.8, 24.5, 1.66, 709], [-14.8, 23.0, 1.54, 719],
    [11.8, 17.5, 1.45, 727], [8.8, 24.8, 1.58, 733], [14.2, 23.5, 1.62, 743],
    [-4.2, 27.8, 1.42, 751], [4.6, 27.4, 1.48, 757],
  ];
  for (const [tx, ty, ts, sd] of treeDefs) buildOrganicTreeV3(scene, [tx, ty, 0], ts, barkSet, sd);

  // Subtle distant utility poles + sagging wires
  const poleMat = new THREE.MeshStandardMaterial({ ...cloneTagged(woodSet, 0.8, 2.0), color: '#8f7760', roughness: 0.94, envMapIntensity: 0.20 });
  const wireMat = new THREE.LineBasicMaterial({ color: '#45403c', transparent: true, opacity: 0.44 });
  const poleXs = [-16.5, -6.5, 6.2, 16.2];
  for (const px of poleXs) {
    const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.10, 7.6, 7), poleMat);
    uPole.position.copy(B2T([px, 29.8, 3.8])); scene.add(uPole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), poleMat);
    arm.position.copy(B2T([px, 29.8, 7.05])); scene.add(arm);
  }
  for (let i = 0; i < poleXs.length - 1; i++) {
    for (const off of [-0.42, 0.42]) {
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        pts.push(B2T([poleXs[i] + (poleXs[i + 1] - poleXs[i]) * t, 29.8, 7.08 - Math.sin(t * Math.PI) * 0.34 + off * 0.02]));
      }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }
  }

  // Low broad layered Missouri horizon ridges receding softly into HDR afternoon haze
  for (const L of [
    { y: 44, w: 155, h: 4.5, baseZ: -0.2, col: '#84906e', seed: 14 },
    { y: 60, w: 195, h: 6.4, baseZ: -0.4, col: '#9da38d', seed: 33 },
    { y: 78, w: 235, h: 8.4, baseZ: -0.6, col: '#b4b8aa', seed: 61 },
  ]) {
    const segs = 48; const shape = new THREE.Shape(); shape.moveTo(-L.w / 2, 0);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      shape.lineTo(-L.w / 2 + t * L.w, Math.max(0.4, (0.58 + 0.20 * Math.sin(t * Math.PI * 3.4 + L.seed) + 0.12 * Math.cos(t * Math.PI * 7.8 + L.seed)) * L.h));
    }
    shape.lineTo(L.w / 2, 0); shape.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: L.col, roughness: 0.96, envMapIntensity: 0.16 }));
    m.position.set(0, L.baseZ, -L.y); scene.add(m);
  }

  // Warm golden-afternoon raking directional key + cool azure sky bounce (shadow bias -0.00045 / normalBias 0.025)
  const key = new THREE.DirectionalLight('#ffdfb0', 2.72);
  key.position.set(-11.5, 6.8, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00045;
  key.shadow.normalBias = 0.025;
  key.shadow.camera.left = -16; key.shadow.camera.right = 16;
  key.shadow.camera.top = 18; key.shadow.camera.bottom = -12;
  key.shadow.camera.far = 48;
  scene.add(key);

  const hemi = new THREE.HemisphereLight('#a8c8e8', '#8f7455', 0.94);
  scene.add(hemi);

  const rim = new THREE.DirectionalLight('#f0d8b2', 0.42);
  rim.position.set(9.0, 4.8, -7.5);
  scene.add(rim);

  return { crowdAnim, bannerMesh, flagMeshes, triMeshes, hdrPath: hdrInfo.hdrPath };
}
