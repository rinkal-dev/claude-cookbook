// S01-Matched High-Contrast Look-Dev Stadium Set (`projects/1904-marathon/sets_v4/stadium_1904_v4.js`)
// 100% isolated — leaves stadium_1904_v3.js, stadium_1904_v2.js, stadium_v4.js, house_env.js, and ALL read-only files untouched!
// Upgrades matching locked S01 (`s01_test_clip_v4d.png`) contrast, richness & tactile PBR detail:
//   - Deep raking golden-hour key (3.45) vs lowered cool hemi fill (0.46) + pulled-back atmospheric fog (36..128)
//   - Rich warm terracotta brick (`mixed_brick_wall`), weathered mahogany/chestnut timber (`weathered_brown_planks`), crisp limestone (`rock_wall_13`)
//   - Bottle-level glossy window glass (`roughness: 0.05`, `clearcoat: 1.0`, `envMapIntensity: 1.65`) catching real HDR sky reflections + subtle diagonal sun glint
//   - Crisp anisotropy + higher PBR tiling/normal bump on gravelly_sand track, wood planks, bark & brick
//   - Sharper 512px woven duck-canvas banner normal/crease relief echoing S01's tactile parchment
//   - Sharper 512px multi-tone sunlit-top / deep-shaded-bottom foliage cards (zero blurry blobs!)
//   - Brightened/blended trackside pebbles on far-right rail edge (no dark shadow blotches!)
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
function cloneTagged(src, rx, ry, aniso = 16) {
  const out = cloneTexRepeat(src, rx, ry);
  for (const k of Object.keys(out)) {
    out[k].anisotropy = aniso;
    if (src[k]?.userData?.sourcePath) out[k].userData.sourcePath = src[k].userData.sourcePath;
  }
  return out;
}

// Grade HDR sky buffer mildly for deeper clearer Missouri azure zenith + glowing golden horizon (no neon!)
function gradeHDRSkyData(data, satBoost = 1.24, contrastPow = 1.08, gain = 0.68) {
  const out = new Float32Array(data.length);
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i], g = data[i + 1], b = data[i + 2];
    const lum = Math.max(1e-5, 0.2126 * r + 0.7152 * g + 0.0722 * b);
    r = lum + (r - lum) * satBoost;
    g = lum + (g - lum) * satBoost;
    b = lum + (b - lum) * satBoost;
    out[i + 0] = Math.max(0, Math.pow(Math.max(0, r * gain), contrastPow));
    out[i + 1] = Math.max(0, Math.pow(Math.max(0, g * gain), contrastPow));
    out[i + 2] = Math.max(0, Math.pow(Math.max(0, b * gain), contrastPow));
    out[i + 3] = 1.0;
  }
  return out;
}

async function bindLocalHDRSkyAndEnv(renderer, scene, url, envIntensity = 0.45) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HDR fetch failed (${resp.status}): ${url}`);
  const hdr = parseRGBE(await resp.arrayBuffer());
  // Bright, clear warm-blue afternoon sky (removed heavy dark teal-blue crush!)
  const graded = gradeHDRSkyData(hdr.data, 1.06, 0.96, 1.02);

  const skyTex = new THREE.DataTexture(graded, hdr.width, hdr.height, THREE.RGBAFormat, THREE.FloatType);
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

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(145, 48, 28),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: true })
  );
  skyDome.name = 'local_hdr_sky_dome';
  skyDome.rotation.y = Math.PI * 0.72;
  scene.add(skyDome);

  // Thin warm golden afternoon horizon glow matching bright sunlit sky
  const veilC = document.createElement('canvas'); veilC.width = 512; veilC.height = 128;
  const vg = veilC.getContext('2d');
  const gr = vg.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0.0, 'rgba(255,238,202,0.0)');
  gr.addColorStop(0.68, 'rgba(255,232,190,0.18)');
  gr.addColorStop(1.0, 'rgba(248,220,176,0.42)');
  vg.fillStyle = gr; vg.fillRect(0, 0, 512, 128);
  const veilTex = new THREE.CanvasTexture(veilC); veilTex.colorSpace = THREE.SRGBColorSpace;
  const horizonBand = new THREE.Mesh(
    new THREE.CylinderGeometry(122, 122, 18, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: veilTex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  horizonBand.position.y = 6.2;
  scene.add(horizonBand);

  // Subtle natural warm golden sun-glow atmospheric halo camera-left above trees (NO flat hard disc!)
  const sunC = document.createElement('canvas'); sunC.width = sunC.height = 256;
  const sg = sunC.getContext('2d');
  const sgr = sg.createRadialGradient(128, 128, 4, 128, 128, 126);
  sgr.addColorStop(0.00, 'rgba(255,244,208,0.52)');
  sgr.addColorStop(0.28, 'rgba(255,228,170,0.24)');
  sgr.addColorStop(0.65, 'rgba(255,212,146,0.08)');
  sgr.addColorStop(1.00, 'rgba(255,204,132,0.0)');
  sg.fillStyle = sgr; sg.fillRect(0, 0, 256, 256);
  const sunHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 54),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sunC), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  sunHalo.position.set(-28, 22, -48);
  sunHalo.lookAt(0, 2, 0);
  scene.add(sunHalo);

  return { hdrPath: skyTex.userData.sourcePath };
}

// High-contrast scuff/grit/footprint alpha overlay letting real gravelly_sand shine sharply
function makeTrackWearAlphaTex(seed = 71) {
  const rng = mulberry32(seed);
  const W = 1024, H = 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);

  const eL = g.createLinearGradient(0, 0, 175, 0);
  eL.addColorStop(0, 'rgba(66,46,28,0.62)'); eL.addColorStop(1, 'rgba(66,46,28,0.0)');
  g.fillStyle = eL; g.fillRect(0, 0, 175, H);
  const eR = g.createLinearGradient(W, 0, W - 175, 0);
  eR.addColorStop(0, 'rgba(66,46,28,0.62)'); eR.addColorStop(1, 'rgba(66,46,28,0.0)');
  g.fillStyle = eR; g.fillRect(W - 175, 0, 175, H);

  for (let i = 0; i < 48; i++) {
    const x = 180 + rng() * (W - 360), y = rng() * H;
    const r = 45 + rng() * 95;
    const gr = g.createRadialGradient(x, y, 6, x, y, r);
    gr.addColorStop(0, rng() > 0.45 ? 'rgba(232,202,158,0.22)' : 'rgba(68,46,28,0.22)');
    gr.addColorStop(1, 'rgba(120,90,60,0.0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // Crisp micro-pebble grit speckles softened slightly so shadow area stays clean & airy
  for (let i = 0; i < 3000; i++) {
    const x = rng() * W, y = rng() * H;
    g.fillStyle = rng() > 0.5 ? 'rgba(64,46,28,0.18)' : 'rgba(242,222,188,0.13)';
    g.fillRect(x, y, 1.5 + rng() * 2.0, 1.5 + rng() * 2.0);
  }
  for (let i = 0; i < 280; i++) {
    const x = 150 + rng() * (W - 300), y = rng() * H;
    g.save(); g.translate(x, y); g.rotate((rng() - 0.5) * 0.40);
    g.fillStyle = 'rgba(52,36,22,0.26)';
    g.beginPath(); g.ellipse(0, 0, 4.0 + rng() * 2.4, 9.5 + rng() * 4.5, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 3.0); tex.anisotropy = 16;
  return tex;
}

// 512px tactile woven duck-canvas normal & roughness relief maps (echoing S01's tactile paper!)
function makeCanvasWeaveMaps512() {
  const S = 512;
  const nc = document.createElement('canvas'); nc.width = nc.height = S; const ng = nc.getContext('2d');
  ng.fillStyle = 'rgb(128,128,255)'; ng.fillRect(0, 0, S, S);
  const rc = document.createElement('canvas'); rc.width = rc.height = S; const rg = rc.getContext('2d');
  rg.fillStyle = 'rgb(228,228,228)'; rg.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 4) {
    for (let x = 0; x < S; x += 4) {
      const over = ((x / 4 + y / 4) % 2) === 0;
      ng.fillStyle = over ? 'rgb(164,128,240)' : 'rgb(92,128,240)';
      ng.fillRect(x, y, 4, 2);
      ng.fillStyle = over ? 'rgb(128,162,240)' : 'rgb(128,94,240)';
      ng.fillRect(x, y + 2, 2, 2);
      rg.fillStyle = over ? 'rgb(200,200,200)' : 'rgb(248,248,248)';
      rg.fillRect(x, y, 3, 3);
    }
  }
  const nTex = new THREE.CanvasTexture(nc); nTex.wrapS = nTex.wrapT = THREE.RepeatWrapping; nTex.repeat.set(8, 1.6); nTex.anisotropy = 16;
  const rTex = new THREE.CanvasTexture(rc); rTex.wrapS = rTex.wrapT = THREE.RepeatWrapping; rTex.repeat.set(8, 1.6); rTex.anisotropy = 16;
  return { normalMap: nTex, roughnessMap: rTex };
}

function makeWeatheredBannerTex() {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 224;
  const g = c.getContext('2d');
  // Warm sun-washed unbleached duck canvas (softer, NOT crisp digital white!)
  g.fillStyle = '#e5d3b2'; g.fillRect(0, 0, 1600, 224);

  // Diagonal tension creases radiating from the 4 corner grommets + vertical drape folds
  for (let x = 0; x < 1600; x += 16) {
    const sh = Math.sin(x * 0.042) * 0.095 + Math.cos(x * 0.015) * 0.055;
    g.fillStyle = sh > 0 ? `rgba(252,242,216,${sh})` : `rgba(74,52,28,${-sh})`;
    g.fillRect(x, 0, 16, 224);
  }
  for (const [cx, cy, dx, dy] of [[40, 22, 1, 1], [1560, 22, -1, 1], [40, 202, 1, -1], [1560, 202, -1, -1]]) {
    for (let k = 0; k < 5; k++) {
      g.strokeStyle = `rgba(72,50,28,${0.09 - k * 0.013})`;
      g.lineWidth = 7 + k * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.quadraticCurveTo(cx + dx * (160 + k * 42), cy + dy * (32 + k * 14), cx + dx * (290 + k * 58), cy + dy * (68 + k * 18));
      g.stroke();
    }
  }
  const hemShade = g.createLinearGradient(0, 0, 0, 224);
  hemShade.addColorStop(0.0, 'rgba(72,50,28,0.32)');
  hemShade.addColorStop(0.16, 'rgba(72,50,28,0.0)');
  hemShade.addColorStop(0.82, 'rgba(72,50,28,0.0)');
  hemShade.addColorStop(1.0, 'rgba(66,44,24,0.36)');
  g.fillStyle = hemShade; g.fillRect(0, 0, 1600, 224);

  // Stitched heavy canvas hems
  g.strokeStyle = 'rgba(92,68,42,0.52)'; g.lineWidth = 2.6; g.setLineDash([8, 6]);
  g.beginPath(); g.moveTo(16, 18); g.lineTo(1584, 18); g.moveTo(16, 206); g.lineTo(1584, 206); g.stroke();
  g.setLineDash([]);

  // Sun-faded oxblood & slate-blue painted borders (softened into cloth!)
  g.strokeStyle = 'rgba(138,56,46,0.78)'; g.lineWidth = 8.0; g.strokeRect(24, 26, 1552, 172);
  g.strokeStyle = 'rgba(54,74,102,0.68)'; g.lineWidth = 3.5; g.strokeRect(38, 38, 1524, 148);

  // Corner brass grommets matching 3D braided rope ties!
  for (const gx of [46, 410, 800, 1190, 1554]) {
    for (const gy of [13, 211]) {
      g.fillStyle = '#312319'; g.beginPath(); g.arc(gx, gy, 7.0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#c89b44'; g.lineWidth = 3.4; g.stroke();
    }
  }

  // Sun-softened charcoal-sepia ink (NOT harsh digital #000000!)
  g.fillStyle = 'rgba(54,40,30,0.86)'; g.textAlign = 'center';
  g.font = '900 60px Cinzel, Fraunces, Georgia, serif';
  g.fillText('1904 OLYMPIC MARATHON', 800, 120);
  g.fillStyle = 'rgba(128,50,40,0.82)';
  g.font = '700 27px Fraunces, Georgia, serif';
  g.fillText('FRANCIS FIELD  ·  ST. LOUIS  ·  AUG. 30', 800, 168);

  // Canvas weave & sun-fade overlay ON TOP of lettering so ink lives INSIDE the weathered cloth!
  const rng = mulberry32(911);
  for (let i = 0; i < 4200; i++) {
    const x = rng() * 1600, y = rng() * 224;
    g.fillStyle = rng() > 0.5 ? 'rgba(232,216,184,0.16)' : 'rgba(90,68,44,0.09)';
    g.fillRect(x, y, 5 + rng() * 9, 1.6);
  }
  const sunWash = g.createLinearGradient(0, 0, 1600, 224);
  sunWash.addColorStop(0.0, 'rgba(255,238,200,0.16)');
  sunWash.addColorStop(0.55, 'rgba(255,238,200,0.04)');
  sunWash.addColorStop(1.0, 'rgba(84,62,38,0.12)');
  g.fillStyle = sunWash; g.fillRect(0, 0, 1600, 224);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}

// Botanical oak/elm twig-and-leaf-spray RGBA alpha cutout texture (inspired by reference photos 1, 3, 4 — NO cartoon ink rings, NO solid blobs!)
function makeBotanicalLeafSprayTex(variant = 0) {
  const rng = mulberry32(variant === 0 ? 4111 : 7333);
  const S = 512;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);

  // Subtle tapered dark twig skeleton inside each spray
  const tipAnchors = [];
  const drawTwig = (x, y, ang, len, w, depth) => {
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    const cx = (x + x2) * 0.5 + (rng() - 0.5) * len * 0.22;
    const cy = (y + y2) * 0.5 + (rng() - 0.5) * len * 0.16;
    g.strokeStyle = depth > 1 ? '#3a2c1f' : '#4a3827';
    g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
    tipAnchors.push([x2, y2, ang, depth]);
    if (depth === 0) return;
    const kids = depth === 2 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const spread = (k - (kids - 1) * 0.5) * (0.58 + rng() * 0.34) + (rng() - 0.5) * 0.22;
      drawTwig(x2, y2, ang + spread, len * (0.64 + rng() * 0.20), w * 0.62, depth - 1);
    }
  };
  drawTwig(256, 472, -Math.PI * 0.5 + (variant ? 0.12 : -0.10), 118, 8.5, 2);
  drawTwig(256, 412, -Math.PI * 0.5 + (variant ? -0.92 : 0.88), 92, 5.5, 1);

  // Draw pointed/slightly lobed botanical oak/elm leaf silhouette
  const drawLeaf = (x, y, ang, len, wid, r, gr, b, a = 1) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = `rgba(${r},${gr},${b},${a})`;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.25, -wid * 0.82, len * 0.52, -wid * 0.58);
    g.quadraticCurveTo(len * 0.72, -wid * 0.76, len, 0);
    g.quadraticCurveTo(len * 0.72,  wid * 0.76, len * 0.52,  wid * 0.58);
    g.quadraticCurveTo(len * 0.25,  wid * 0.82, 0, 0);
    g.closePath(); g.fill();
    // Subtle lighter midrib vein on sunlit outer leaves
    if (gr > 118 && len > 28) {
      g.strokeStyle = `rgba(${Math.min(255, r + 32)},${Math.min(255, gr + 30)},${Math.min(255, b + 16)},0.42)`;
      g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.84, 0); g.stroke();
    }
    g.restore();
  };

  // Pass 1: deeper shaded interior forest-olive leaves around twig joints (creates real depth!)
  for (const [ax, ay, ang, depth] of tipAnchors) {
    const n = depth === 0 ? 18 : 11;
    for (let i = 0; i < n; i++) {
      const dist = rng() * (depth === 0 ? 64 : 46);
      const a = rng() * Math.PI * 2;
      const lx = ax + Math.cos(a) * dist;
      const ly = ay + Math.sin(a) * dist;
      if (lx < 28 || lx > S - 28 || ly < 28 || ly > S - 28) continue;
      const len = 24 + rng() * 20, wid = 10 + rng() * 8;
      const shade = 0.72 + rng() * 0.28;
      drawLeaf(lx, ly, ang + (rng() - 0.5) * 2.4, len, wid,
        Math.round(54 * shade), Math.round(78 * shade), Math.round(36 * shade), 0.98);
    }
  }
  // Pass 2: ragged feathery outer late-summer oak mid-greens & sunlit golden-olive tips (leaves natural sky gaps!)
  for (const [ax, ay, ang, depth] of tipAnchors) {
    const n = depth === 0 ? 22 : 10;
    for (let i = 0; i < n; i++) {
      const dist = 6 + rng() * (depth === 0 ? 74 : 48);
      const a = rng() * Math.PI * 2;
      const lx = ax + Math.cos(a) * dist;
      const ly = ay + Math.sin(a) * dist;
      if (lx < 20 || lx > S - 20 || ly < 20 || ly > S - 20) continue;
      const sunBias = Math.max(0, Math.min(1, (1 - ly / S) * 0.72 + (1 - lx / S) * 0.28));
      const len = 20 + rng() * 19, wid = 8.5 + rng() * 7.5;
      const rr = Math.min(240, Math.round(76 + sunBias * 72 + (rng() - 0.5) * 24));
      const gg = Math.min(245, Math.round(104 + sunBias * 64 + (rng() - 0.5) * 24));
      const bb = Math.min(180, Math.round(42 + sunBias * 34 + (rng() - 0.5) * 16));
      drawLeaf(lx, ly, a + (rng() - 0.5) * 0.9, len, wid, rr, gg, bb, 0.99);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Build branching dark-bark skeleton + collect outer tip anchor points for instanced alpha-cutout leaf sprays
function buildBranchingTreeSkeleton(scene, pos, s, barkMat, seed = 201) {
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  const crownPivot = new THREE.Group(); // holds subtle wind-swaying outer twigs & leaf cards

  // Thick gnarled curved flared trunk (base -> mid -> main fork)
  const h0 = 1.9 * s;
  const trunkBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * s, 0.50 * s, h0, 10), barkMat);
  trunkBase.position.set(0, h0 * 0.48, 0);
  trunkBase.rotation.z = (rng() - 0.5) * 0.14;
  trunkBase.castShadow = true; trunkBase.receiveShadow = true; g.add(trunkBase);
  addContactAOLocal(THREE, g, 0, 0.015, 0, 1.35 * s, 1.35 * s, 0.44);

  const forkX = -Math.sin(trunkBase.rotation.z) * h0 * 0.48;
  const forkY = h0 * 0.90;
  const trunkMid = new THREE.Mesh(new THREE.CylinderGeometry(0.20 * s, 0.29 * s, 1.55 * s, 9), barkMat);
  trunkMid.position.set(forkX + (rng() - 0.5) * 0.14 * s, forkY + 0.62 * s, 0);
  trunkMid.rotation.z = (rng() - 0.5) * 0.18;
  trunkMid.castShadow = true; g.add(trunkMid);

  const upVec = new THREE.Vector3(0, 1, 0);
  const addLimb = (parent, pA, pB, rA, rB) => {
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, len, 6), barkMat);
    m.position.copy(pA).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(upVec, dir.clone().normalize());
    m.castShadow = true; parent.add(m);
  };

  const tips = [];
  const origin = new THREE.Vector3(forkX, forkY + 0.35 * s, 0);
  const highOrigin = new THREE.Vector3(trunkMid.position.x, forkY + 1.25 * s, 0);

  // 6 wide-spreading primary boughs (oak/elm sprawl inspired by ref photos 1 & 3!)
  const nPrim = 6;
  for (let i = 0; i < nPrim; i++) {
    const az = (i / nPrim) * Math.PI * 2 + (rng() - 0.5) * 0.38;
    const isUpper = i % 2 === 1;
    const startP = isUpper ? highOrigin.clone() : origin.clone();
    const elev = isUpper ? (0.62 + rng() * 0.38) : (0.28 + rng() * 0.36);
    const len = (isUpper ? (1.85 + rng() * 0.65) : (2.15 + rng() * 0.72)) * s;
    const endP = new THREE.Vector3(
      startP.x + Math.cos(az) * Math.cos(elev) * len,
      startP.y + Math.sin(elev) * len,
      startP.z + Math.sin(az) * Math.cos(elev) * len
    );
    addLimb(g, startP, endP, 0.14 * s, 0.068 * s);
    // Mid-bough fork peeking inside crown
    const midP = new THREE.Vector3().lerpVectors(startP, endP, 0.58);

    // 2–3 secondary limbs per primary bough fanning outward with open sky gaps
    const nSec = 3;
    for (let j = 0; j < nSec; j++) {
      const base = j === 0 ? midP : endP;
      const sAz = az + (j - 1) * (0.58 + rng() * 0.34) + (rng() - 0.5) * 0.25;
      const sElev = elev + (j === 2 ? 0.35 : -0.05) + (rng() - 0.5) * 0.28;
      const sLen = (1.15 + rng() * 0.68) * s;
      const sEnd = new THREE.Vector3(
        base.x + Math.cos(sAz) * Math.cos(sElev) * sLen,
        base.y + Math.sin(sElev) * sLen,
        base.z + Math.sin(sAz) * Math.cos(sElev) * sLen
      );
      addLimb(g, base, sEnd, 0.068 * s, 0.032 * s);
      tips.push({ p: sEnd.clone(), isTop: sEnd.y > (forkY + 2.35 * s), dir: new THREE.Vector3().subVectors(sEnd, base).normalize() });

      // 2 thinner tertiary twigs radiating from each secondary limb tip
      for (let t = 0; t < 2; t++) {
        const tAz = sAz + (t === 0 ? -0.52 : 0.52) + (rng() - 0.5) * 0.30;
        const tElev = sElev + (t === 0 ? 0.22 : -0.08) + (rng() - 0.5) * 0.28;
        const tLen = (0.62 + rng() * 0.42) * s;
        const tEnd = new THREE.Vector3(
          sEnd.x + Math.cos(tAz) * Math.cos(tElev) * tLen,
          sEnd.y + Math.sin(tElev) * tLen,
          sEnd.z + Math.sin(tAz) * Math.cos(tElev) * tLen
        );
        addLimb(g, sEnd, tEnd, 0.028 * s, 0.012 * s);
        tips.push({ p: tEnd.clone(), isTop: tEnd.y > (forkY + 2.55 * s), dir: new THREE.Vector3().subVectors(tEnd, sEnd).normalize() });
      }
    }
  }

  // Tall central leader crown fork so silhouette isn't flat-topped (ref photo 1!)
  const leadEnd = new THREE.Vector3(highOrigin.x + (rng() - 0.5) * 0.45 * s, highOrigin.y + 1.95 * s, (rng() - 0.5) * 0.45 * s);
  addLimb(g, highOrigin, leadEnd, 0.13 * s, 0.048 * s);
  for (let k = 0; k < 5; k++) {
    const kAz = (k / 5) * Math.PI * 2 + rng() * 0.4;
    const kEnd = new THREE.Vector3(leadEnd.x + Math.cos(kAz) * 0.95 * s, leadEnd.y + (0.25 + rng() * 0.65) * s, leadEnd.z + Math.sin(kAz) * 0.95 * s);
    addLimb(g, leadEnd, kEnd, 0.045 * s, 0.016 * s);
    tips.push({ p: kEnd, isTop: true, dir: new THREE.Vector3().subVectors(kEnd, leadEnd).normalize() });
  }

  g.add(crownPivot);
  g.position.copy(B2T(pos));
  scene.add(g);
  return { g, tips, scale: s, seed };
}

function buildBranchingTreesForest(scene, treeDefs, barkSet) {
  const barkMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(barkSet, 1.8, 3.2),
    color: new THREE.Color('#8e6f52'), roughness: 0.90, normalScale: new THREE.Vector2(1.65, 1.65), envMapIntensity: 0.18,
  });

  const sprayTexA = makeBotanicalLeafSprayTex(0);
  const sprayTexB = makeBotanicalLeafSprayTex(1);
  // Subtle atmospheric blending so canopies recede softly behind the pavilion!
  const sprayMatA = new THREE.MeshStandardMaterial({
    map: sprayTexA, alphaTest: 0.46, side: THREE.DoubleSide, roughness: 0.88, envMapIntensity: 0.18,
  });
  const sprayMatB = new THREE.MeshStandardMaterial({
    map: sprayTexB, alphaTest: 0.46, side: THREE.DoubleSide, roughness: 0.88, envMapIntensity: 0.18,
  });
  const cardGeo = new THREE.PlaneGeometry(1, 1);

  const treeSway = [];
  for (const [tx, ty, ts, sd] of treeDefs) {
    const tr = buildBranchingTreeSkeleton(scene, [tx, ty, 0], ts, barkMat, sd);
    const rng = mulberry32(sd * 13 + 7);
    // Count instanced sprays strictly around outer branch tips (~3 crossed cards per tip = airy ragged silhouette + real sky gaps!)
    const cardsA = [], cardsB = [];
    const tmpM = new THREE.Matrix4();
    const tmpQ = new THREE.Quaternion();
    const tmpE = new THREE.Euler();
    const tmpPos = new THREE.Vector3();
    const tmpScl = new THREE.Vector3();
    const shadeCol = new THREE.Color('#708458');
    const midCol = new THREE.Color('#a4b672');
    const litCol = new THREE.Color('#cfd88c');
    const hazeCol = new THREE.Color('#d2ccb0');

    // Approximate crown center in local tree space for swaying pivot
    const pivotPos = new THREE.Vector3(0, 3.8 * ts, 0);
    const canopyGroup = new THREE.Group();
    canopyGroup.position.copy(pivotPos);

    for (const tip of tr.tips) {
      const nCards = tip.isTop ? 3 : 2;
      for (let c = 0; c < nCards; c++) {
        // Leave random slight pocket gaps so sky gleams between boughs!
        if (!tip.isTop && c === 1 && rng() < 0.24) continue;
        const sz = (0.98 + rng() * 0.56) * tr.scale;
        tmpPos.set(
          tip.p.x - pivotPos.x + (rng() - 0.5) * 0.62 * tr.scale,
          tip.p.y - pivotPos.y + (rng() - 0.42) * 0.46 * tr.scale,
          tip.p.z - pivotPos.z + (rng() - 0.5) * 0.62 * tr.scale
        );
        // Crossed multi-angled sprays so canopy has true 3D volume from every camera angle!
        tmpE.set((rng() - 0.5) * 1.15, (c * Math.PI * 0.36) + rng() * Math.PI, (rng() - 0.5) * 0.85);
        tmpQ.setFromEuler(tmpE);
        tmpScl.set(sz * (0.95 + rng() * 0.22), sz * (0.92 + rng() * 0.20), 1);
        tmpM.compose(tmpPos, tmpQ, tmpScl);

        // Per-instance sunlit top/left vs deep forest underside + subtle atmospheric sky-haze blend
        const col = new THREE.Color();
        const sunAmt = Math.max(0, Math.min(1, (tip.isTop ? 0.62 : 0.26) + (-tip.p.x / (3.4 * tr.scale)) * 0.24 + rng() * 0.20));
        if (sunAmt < 0.45) col.copy(shadeCol).lerp(midCol, sunAmt / 0.45);
        else col.copy(midCol).lerp(litCol, (sunAmt - 0.45) / 0.55);
        col.lerp(hazeCol, 0.14);

        const rec = { m: tmpM.clone(), c: col };
        if ((c + Math.floor(rng() * 2)) % 2 === 0) cardsA.push(rec); else cardsB.push(rec);
      }
    }

    const mkInst = (list, mat) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(cardGeo, mat, list.length);
      im.castShadow = true; im.receiveShadow = true;
      list.forEach((rec, idx) => { im.setMatrixAt(idx, rec.m); im.setColorAt(idx, rec.c); });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      canopyGroup.add(im);
    };
    mkInst(cardsA, sprayMatA);
    mkInst(cardsB, sprayMatB);
    tr.g.add(canopyGroup);
    treeSway.push({ grp: canopyGroup, phase: rng() * Math.PI * 2, amp: 0.014 + rng() * 0.010 });
  }
  return treeSway;
}

function makeSpecFaceTex(variant = 0, stache = false) {
  const S = 128; const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  g.clearRect(0, 0, S, S); g.strokeStyle = '#1d1714'; g.fillStyle = '#1d1714'; g.lineCap = 'round';
  const ls = variant % 3 === 0 ? 4.5 : (variant % 3 === 1 ? -3.5 : 1.0); const ey = 54;
  g.beginPath(); g.ellipse(45 + ls, ey, 5.2, 6.4, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(81 + ls, ey, 5.2, 6.4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f8f0e2';
  g.beginPath(); g.arc(43.5 + ls, ey - 2.2, 1.8, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(79.5 + ls, ey - 2.2, 1.8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1d1714'; g.lineWidth = 4.6;
  const bo = variant % 2 === 0 ? -3 : 0;
  g.beginPath(); g.moveTo(33, 37 + bo); g.quadraticCurveTo(45, 31 + bo, 56, 37); g.stroke();
  g.beginPath(); g.moveTo(71, 37); g.quadraticCurveTo(82, 31 + bo, 94, 37 + bo); g.stroke();
  if (stache) {
    g.fillStyle = '#4a3526';
    g.beginPath(); g.ellipse(54, 73, 14, 5.8, -0.18, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(74, 73, 14, 5.8, 0.18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1d1714';
  }
  g.lineWidth = 4.2;
  if (variant % 4 === 0) {
    g.beginPath(); g.ellipse(64, 88, 12, 9, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c4525c'; g.beginPath(); g.ellipse(64, 92, 7, 3.8, 0, 0, Math.PI * 2); g.fill();
  } else {
    g.beginPath(); g.moveTo(47, 81); g.quadraticCurveTo(64, 96, 81, 80); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSpectatorKitV4() {
  const matCache = new Map();
  const hazeMix = new THREE.Color('#cfc0a6');
  // Restore crisp varied Edwardian wardrobe (only 8% warm kiss so crowd isn't washed beige, yet stays slightly softer than heroes!)
  const softenCol = (hex, amt = 0.08) => '#' + new THREE.Color(hex).lerp(hazeMix, amt).getHexString();
  const M = (col, r = 0.88, soften = 0.08) => {
    const sc = soften > 0 ? softenCol(col, soften) : col;
    const k = `${sc}_${r}`;
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: new THREE.Color(sc), roughness: r, envMapIntensity: 0.24 }));
    return matCache.get(k);
  };
  const faceMats = [0, 1, 2, 3].map(v => [false, true].map(st => new THREE.MeshBasicMaterial({
    map: makeSpecFaceTex(v, st), transparent: true, opacity: 0.90, depthWrite: false, alphaTest: 0.05,
  })));
  // Crisper dark-sepia ink rim matching cast language (stronger than washed 0.74 haze, softer than jet-black hero outlines!)
  const outlineMat = new THREE.MeshBasicMaterial({ color: '#2e241f', side: THREE.BackSide });
  const handTexMat = M('#e6d2b6', 0.85, 0.06);
  const darkPants = M('#312b28', 0.88, 0.06);
  const maroonBand = M('#8a2b26', 0.84, 0.06);
  const navyBand = M('#24406a', 0.84, 0.06);
  const goldBand = M('#c69538', 0.84, 0.06);

  const headGeo = new THREE.SphereGeometry(0.152, 12, 10); headGeo.scale(1.06, 0.96, 0.96);
  const headRimGeo = new THREE.SphereGeometry(0.164, 12, 10); headRimGeo.scale(1.07, 0.98, 0.97);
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
  const sideHairGeo = new THREE.SphereGeometry(0.135, 9, 7); sideHairGeo.scale(1.12, 0.65, 0.92);
  const pompGeo = new THREE.SphereGeometry(0.125, 9, 7); pompGeo.scale(0.95, 0.55, 1.15);
  const hankyGeo = new THREE.PlaneGeometry(0.19, 0.16);
  const hankyMat = new THREE.MeshBasicMaterial({ color: '#f2e8d4', side: THREE.DoubleSide });

  // Clearly distinct muted Edwardian colors: navy, charcoal, burgundy, forest/olive, cream, tan, brown!
  const MEN_COATS = ['#284266', '#363438', '#7e3236', '#3a5738', '#ece0c8', '#b68d5e', '#664532', '#44525e', '#4c5c3e'];
  const WOMEN_DRESSES = ['#7e3438', '#3e5975', '#4c6848', '#ece0c8', '#b58d5c', '#68496a', '#6d4834', '#9a5248'];
  const SKINS = ['#efd9bc', '#e5cca9', '#dcbe95', '#ead5b4', '#d1af84'];
  const STRAW_COLS = ['#e6cc86', '#d8bc72', '#ebd498'];
  const DARK_HATS = ['#2c282b', '#44362c', '#2b3b4c', '#544030'];
  // 5 clearly varied hair colors: black, dark brown, auburn, grey, blonde!
  const HAIR_COLS = ['#221e1d', '#442f20', '#7e3e24', '#8e8a84', '#c6a468'];

  function spawn(rng, opts = {}) {
    const isWoman = rng() < 0.40; const g = new THREE.Group(); const scale = 0.92 + rng() * 0.16;
    const coatCol = isWoman ? WOMEN_DRESSES[Math.floor(rng() * WOMEN_DRESSES.length)] : MEN_COATS[Math.floor(rng() * MEN_COATS.length)];
    const coatMat = M(coatCol, 0.88); const shirtMat = M('#ede2cc', 0.86, 0.05);
    const skinMat = M(SKINS[Math.floor(rng() * SKINS.length)], 0.84, 0.05);
    const hairMat = M(HAIR_COLS[Math.floor(rng() * HAIR_COLS.length)], 0.90, 0.04);

    const torso = new THREE.Mesh(isWoman ? dressTorsoGeo : menTorsoGeo, coatMat);
    torso.position.y = 0.29; torso.castShadow = !opts.far; torso.receiveShadow = true; g.add(torso);
    const shldr = new THREE.Mesh(shoulderGeo, coatMat); shldr.position.y = 0.56; shldr.scale.set(isWoman ? 0.86 : 1.0, 1.0, 1.0); g.add(shldr);
    const collar = new THREE.Mesh(collarGeo, shirtMat); collar.position.y = 0.61; g.add(collar);
    const head = new THREE.Mesh(headGeo, skinMat); head.position.y = 0.77; if (!opts.far) head.castShadow = true; g.add(head);
    if (opts.detailed) {
      const rim = new THREE.Mesh(headRimGeo, outlineMat); rim.position.y = 0.77; g.add(rim);
      const fMat = faceMats[Math.floor(rng() * 4)][!isWoman && rng() > 0.44 ? 1 : 0];
      const fPlane = new THREE.Mesh(faceDecalGeo, fMat); fPlane.position.set(0, 0.768, 0.148); g.add(fPlane);
    }

    // ~50% distinct period hats vs ~50% bareheaded with varied sculpted hair shapes & 5 colors!
    const hatRoll = rng();
    const wearHat = hatRoll < 0.50;
    const hr = rng();
    const wavingHat = !isWoman && !opts.far && wearHat && hr < 0.42 && rng() < 0.22;
    if (!isWoman) {
      if (wearHat && !wavingHat) {
        if (hr < 0.38) {
          const straw = M(STRAW_COLS[Math.floor(rng() * STRAW_COLS.length)], 0.86, 0.05);
          const brim = new THREE.Mesh(boaterBrimGeo, straw); brim.position.y = 0.865; g.add(brim);
          const crown = new THREE.Mesh(boaterCrownGeo, straw); crown.position.y = 0.916; g.add(crown);
          const band = new THREE.Mesh(boaterBandGeo, hr < 0.16 ? maroonBand : (hr < 0.28 ? navyBand : goldBand)); band.position.y = 0.888; g.add(band);
        } else if (hr < 0.70) {
          const dm = M(DARK_HATS[Math.floor(rng() * DARK_HATS.length)], 0.86, 0.05);
          const brim = new THREE.Mesh(bowlerBrimGeo, dm); brim.position.y = 0.858; g.add(brim);
          const cr = new THREE.Mesh(bowlerCrownGeo, dm); cr.position.y = 0.858; cr.scale.set(1.0, 1.05, 1.0); g.add(cr);
        } else {
          const cm = M(DARK_HATS[Math.floor(rng() * DARK_HATS.length)], 0.90, 0.05);
          const cap = new THREE.Mesh(flatCapGeo, cm); cap.position.set(0, 0.888, 0.03); cap.rotation.x = 0.14; g.add(cap);
        }
      } else {
        // Bareheaded men: 4 varied hair shapes!
        const hs = rng();
        if (hs < 0.32) {
          // Side-part crop
          const hcap = new THREE.Mesh(bowlerCrownGeo, hairMat); hcap.position.y = 0.802; hcap.scale.set(1.06, 0.90, 1.04); g.add(hcap);
        } else if (hs < 0.62) {
          // Swept pompadour / wave crown
          const hcap = new THREE.Mesh(bowlerCrownGeo, hairMat); hcap.position.y = 0.805; hcap.scale.set(1.06, 0.88, 1.04); g.add(hcap);
          const puff = new THREE.Mesh(pompGeo, hairMat); puff.position.set(0, 0.905, 0.075); puff.rotation.x = -0.25; g.add(puff);
        } else if (hs < 0.84) {
          // Close-cropped short cap
          const hcap = new THREE.Mesh(bowlerCrownGeo, hairMat); hcap.position.y = 0.818; hcap.scale.set(1.02, 0.72, 1.00); g.add(hcap);
        } else {
          // Distinguished balding tufts on sides
          for (const sx of [-0.115, 0.115]) {
            const tuft = new THREE.Mesh(bunGeo, hairMat); tuft.scale.set(0.65, 0.72, 0.95); tuft.position.set(sx, 0.79, -0.02); g.add(tuft);
          }
        }
      }
    } else {
      if (wearHat) {
        // Sun hats / wide-brimmed picture hats with colorful ribbons!
        const hatMat = M(['#e5d1a2', '#7a5248', '#485d4e', '#cbb28a', '#4d5d72'][Math.floor(rng() * 5)], 0.86, 0.05);
        const brim = new THREE.Mesh(picHatBrimGeo, hatMat); brim.position.y = 0.868; brim.rotation.z = (rng() - 0.5) * 0.12; g.add(brim);
        const cr = new THREE.Mesh(picHatCrownGeo, hatMat); cr.position.y = 0.878; g.add(cr);
        const ribCol = ['#9c3430', '#2c4870', '#c89638', '#ece0c6'][Math.floor(rng() * 4)];
        const trim = new THREE.Mesh(new THREE.SphereGeometry(0.056, 7, 6), M(ribCol, 0.86, 0.04));
        trim.position.set(0.11, 0.898, 0.08); g.add(trim);
        const ribbon = new THREE.Mesh(boaterBandGeo, M(ribCol, 0.86, 0.04));
        ribbon.scale.set(0.95, 0.85, 0.95); ribbon.position.y = 0.882; g.add(ribbon);
      } else {
        // Bareheaded women: varied Gibson crown / low bun / side-wave shapes!
        const hcap = new THREE.Mesh(bowlerCrownGeo, hairMat); hcap.position.y = 0.805; hcap.scale.set(1.10, 0.98, 1.08); g.add(hcap);
        const wh = rng();
        if (wh < 0.45) {
          const bun = new THREE.Mesh(bunGeo, hairMat); bun.position.set(0, 0.77, -0.15); g.add(bun);
        } else if (wh < 0.78) {
          const topBun = new THREE.Mesh(bunGeo, hairMat); topBun.scale.setScalar(0.92); topBun.position.set(0, 0.925, -0.06); g.add(topBun);
        } else {
          const wave = new THREE.Mesh(sideHairGeo, hairMat); wave.position.set(0, 0.84, 0.02); g.add(wave);
        }
      }
    }

    const poseRoll = rng(); const animArms = [];
    for (const side of [-1, 1]) {
      const shoulderPiv = new THREE.Group(); shoulderPiv.position.set(side * 0.218, 0.54, 0.01);
      const uArm = new THREE.Mesh(sleeveUpperGeo, coatMat); uArm.position.y = -0.13; shoulderPiv.add(uArm);
      const lArm = new THREE.Mesh(sleeveLowerGeo, coatMat); lArm.position.set(0, -0.34, 0.05); lArm.rotation.x = -0.45; shoulderPiv.add(lArm);
      const hand = new THREE.Mesh(handGeo, handTexMat); hand.position.set(0, -0.46, 0.11); shoulderPiv.add(hand);

      const wavingThis = (wavingHat && side === 1) || (poseRoll < 0.46 && side === 1) || (poseRoll < 0.20 && side === -1);
      if (opts.leanRail && !wavingThis) {
        shoulderPiv.rotation.set(-0.92, 0, side * 0.18);
      } else if (wavingThis) {
        shoulderPiv.rotation.set(-2.38 + (rng() - 0.5) * 0.32, 0, side * (0.28 + rng() * 0.24));
        if (wavingHat && side === 1) {
          const straw = M(STRAW_COLS[Math.floor(rng() * STRAW_COLS.length)], 0.86);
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
    loadPBRSet(THREE, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall', { repeat: [5.2, 2.4], aniso: 16 }),
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [7.5, 1.0], aniso: 16 }),
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [26, 24], aniso: 16 }),
    loadPBRSet(THREE, 'dirt_road__gravelly_sand', 'gravelly_sand', { repeat: [4.6, 22.0], aniso: 16 }),
    loadPBRSet(THREE, 'stone_cobble__rock_wall_13', 'rock_wall_13', { repeat: [3.2, 1.2], aniso: 16 }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.5, 1.5], hasMetal: true, aniso: 16 }),
    loadPBRSet(THREE, 'tree_bark__bark_brown_02', 'bark_brown_02', { repeat: [1.8, 3.2], aniso: 16 }),
  ]);

  const brickSet = tagPBRSet(brickSetRaw, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall');
  const woodSet = tagPBRSet(woodSetRaw, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks');
  const grassSet = tagPBRSet(grassSetRaw, 'grass_meadow__leafy_grass', 'leafy_grass');
  const dirtSet = tagPBRSet(dirtSetRaw, 'dirt_road__gravelly_sand', 'gravelly_sand');
  const stoneSet = tagPBRSet(stoneSetRaw, 'stone_cobble__rock_wall_13', 'rock_wall_13');
  const metalSet = tagPBRSet(metalSetRaw, 'metal_brass__metal_plate', 'metal_plate', true);
  const barkSet = tagPBRSet(barkSetRaw, 'tree_bark__bark_brown_02', 'bark_brown_02');

  const hdrInfo = await bindLocalHDRSkyAndEnv(renderer, scene, '/ep/assets/look_light/hdris/lonely_road_afternoon_puresky_1k.hdr', 0.45);
  // Airy warm-gold distant fog (keeps pavilion/crowd/trees razor-crisp with sunlit depth!)
  scene.fog = new THREE.Fog('#e6d6ba', 44, 142);

  const M = (col, r = 0.84, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m, envMapIntensity: 0.20 });
  // Crisp metallic glint on bolts, iron collars & gleaming brass finials (roughnessMap+normalMap ONLY, no dark diffuse multiply!)
  const ironRn = cloneTagged(metalSet, 1.4, 1.4);
  const ironMat = new THREE.MeshStandardMaterial({
    roughnessMap: ironRn.roughnessMap, normalMap: ironRn.normalMap, normalScale: new THREE.Vector2(0.24, 0.24),
    color: new THREE.Color('#787d86'), metalness: 0.84, roughness: 0.24, envMapIntensity: 1.45,
  });
  const brassRn = cloneTagged(metalSet, 1.2, 1.2);
  const brassMat = new THREE.MeshStandardMaterial({
    roughnessMap: brassRn.roughnessMap, normalMap: brassRn.normalMap, normalScale: new THREE.Vector2(0.14, 0.14),
    color: new THREE.Color('#f4c24a'), metalness: 0.88, roughness: 0.18, emissive: '#3e2604', emissiveIntensity: 0.12, envMapIntensity: 1.65,
  });

  const add = (mesh, name, cast = true) => { mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh; };
  const bBox = (name, w, d, h, at, mat, o = {}) => {
    const mesh = new THREE.Mesh(bevelBoxGeo(THREE, w, h, d, o.r ?? 0.02, 1), mat);
    mesh.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rz) mesh.rotation.y = o.rz; if (o.rx) mesh.rotation.x = o.rx;
    return add(mesh, name, o.cast ?? true);
  };

  // Sharp, tactile sun-baked 1904 earth track (higher tiling, sharper bump, warm ochre richness matching S01!)
  const trackMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(dirtSet, 4.6, 22.0),
    color: new THREE.Color('#caa57c'),
    roughness: 0.86,
    metalness: 0.0,
    normalScale: new THREE.Vector2(1.85, 1.85),
    envMapIntensity: 0.16,
  });
  const track = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 52), trackMat);
  track.name = 'track_gravelly_sand_pbr'; track.rotation.x = -Math.PI / 2; track.position.copy(B2T([0, 8, 0])); track.receiveShadow = true; scene.add(track);

  const trackWear = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 52),
    new THREE.MeshBasicMaterial({ map: makeTrackWearAlphaTex(71), transparent: true, opacity: 0.74, depthWrite: false })
  );
  trackWear.rotation.x = -Math.PI / 2; trackWear.position.copy(B2T([0, 8, 0.006])); scene.add(trackWear);

  const chalkC = document.createElement('canvas'); chalkC.width = 512; chalkC.height = 64;
  const cg = chalkC.getContext('2d'); const rngCh = mulberry32(808);
  for (let i = 0; i < 650; i++) {
    cg.fillStyle = `rgba(248,240,224,${0.16 + rngCh() * 0.32})`;
    cg.beginPath(); cg.ellipse(rngCh() * 512, 16 + rngCh() * 32, 4 + rngCh() * 14, 2 + rngCh() * 6, 0, 0, Math.PI * 2); cg.fill();
  }
  const chalk = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 0.22), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(chalkC), transparent: true, opacity: 0.82, depthWrite: false }));
  chalk.rotation.x = -Math.PI / 2; chalk.position.copy(B2T([0, 0.02, 0.012])); scene.add(chalk);

  // Richer late-summer turf
  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 140),
    new THREE.MeshStandardMaterial({ ...grassSet, color: new THREE.Color('#96ab64'), roughness: 0.90, normalScale: new THREE.Vector2(1.35, 1.35), envMapIntensity: 0.16 })
  );
  turf.name = 'turf_leafy_grass_pbr'; turf.rotation.x = -Math.PI / 2; turf.position.copy(B2T([0, 26, -0.02])); turf.receiveShadow = true; scene.add(turf);

  // Cleaned-up, naturally embedded trackside pebbles (brightened & low-profile so right rail shadow edge stays clean!)
  const rngE = mulberry32(551);
  const pebMat = new THREE.MeshStandardMaterial({ ...cloneTagged(stoneSet, 0.6, 0.6), color: '#d4be9e', roughness: 0.92, envMapIntensity: 0.18 });
  const tuftMat = M('#6c7f42', 0.90);
  for (const side of [-1, 1]) {
    for (let y = -5; y <= 20; y += 0.90) {
      if (rngE() > 0.36) {
        const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.032 + rngE() * 0.030, 0), pebMat);
        peb.scale.set(1.25, 0.34, 1.0);
        peb.position.copy(B2T([side * (3.30 + rngE() * 0.44), y + (rngE() - 0.5) * 0.4, 0.010]));
        peb.castShadow = false; peb.receiveShadow = true; scene.add(peb);
      }
      if (rngE() > 0.34) {
        for (let k = 0; k < 3; k++) {
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.19 + rngE() * 0.15, 4), tuftMat);
          blade.position.copy(B2T([side * (3.62 + rngE() * 0.24), y + (rngE() - 0.5) * 0.5, 0.08]));
          blade.rotation.set((rngE() - 0.5) * 0.4, 0, (rngE() - 0.5) * 0.5); scene.add(blade);
        }
      }
    }
  }

  // Deep weathered mahogany/chestnut timber echoing S01's desk planks!
  const timberPost = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 2.0, 2.6),
    color: new THREE.Color('#9c6e4b'), roughness: 0.72, normalScale: new THREE.Vector2(1.75, 1.75), envMapIntensity: 0.28,
  });
  const timberRail = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 8.2, 0.65),
    color: new THREE.Color('#b08059'), roughness: 0.70, normalScale: new THREE.Vector2(1.65, 1.65), envMapIntensity: 0.28,
  });
  const timberBleachA = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 8.0, 1.25),
    color: new THREE.Color('#966846'), roughness: 0.74, normalScale: new THREE.Vector2(1.60, 1.60), envMapIntensity: 0.24,
  });
  const timberBleachB = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 8.0, 1.25),
    color: new THREE.Color('#7a5235'), roughness: 0.78, normalScale: new THREE.Vector2(1.60, 1.60), envMapIntensity: 0.22,
  });
  const stoneTrimMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(stoneSet, 3.2, 1.2),
    color: new THREE.Color('#e0d2b6'), roughness: 0.80, normalScale: new THREE.Vector2(1.65, 1.65), envMapIntensity: 0.26,
  });

  const crowdKit = buildSpectatorKitV4();
  const rngC = mulberry32(1904);
  const crowdAnim = [];

  // 4 distinct weathered timber variants + dusty earth banking along fence bases (kills copy-paste floaty look!)
  const fenceWoodVars = [
    timberPost,
    timberRail,
    new THREE.MeshStandardMaterial({ ...cloneTagged(woodSet, 2.2, 2.4), color: '#a88464', roughness: 0.78, normalScale: new THREE.Vector2(1.55, 1.55), envMapIntensity: 0.22 }),
    new THREE.MeshStandardMaterial({ ...cloneTagged(woodSet, 1.9, 2.2), color: '#8a6c52', roughness: 0.84, normalScale: new THREE.Vector2(1.65, 1.65), envMapIntensity: 0.20 }),
  ];
  const dirtBermMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(dirtSet, 1.4, 14.0), color: new THREE.Color('#a4825e'), roughness: 0.94, normalScale: new THREE.Vector2(1.25, 1.25), envMapIntensity: 0.14,
  });

  for (const side of [-1, 1]) {
    const railX = side * 3.82;
    // Deeper grounded contact AO + subtle dusty earth drift banking kickboards physically into the track!
    addContactAO(THREE, scene, [railX, 7.5, 0], 0.56, 14.2, 0.62);
    const berm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 27.6, 8), dirtBermMat);
    berm.rotation.x = Math.PI / 2; berm.scale.set(1.0, 1.0, 0.48);
    berm.position.copy(B2T([railX - side * 0.06, 8.0, 0.015]));
    berm.receiveShadow = true; scene.add(berm);

    for (let y = -5.5; y <= 21.5; y += 2.25) {
      const px = railX + (rngC() - 0.5) * 0.048;
      const pH = 1.15 + (rngC() - 0.5) * 0.07;
      const pMat = fenceWoodVars[Math.floor(rngC() * fenceWoodVars.length)];
      const post = bBox(`fence_post_${side}`, 0.14, 0.14, pH, [px, y, 0], pMat, { r: 0.018 });
      post.rotation.z = (rngC() - 0.5) * 0.05;
      bBox(`fence_cap_${side}`, 0.175, 0.175, 0.05, [px, y, pH - 0.01], fenceWoodVars[(Math.floor(rngC() * 2) + 1)], { r: 0.012 });
      for (const bz of [0.56, 0.99]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.028, 8), ironMat);
        bolt.rotation.z = Math.PI / 2; bolt.position.copy(B2T([px - side * 0.075, y, bz])); scene.add(bolt);
      }
      addContactAO(THREE, scene, [px, y, 0], 0.24, 0.24, 0.66);
    }
    // Segmented weathered planks with subtle individual tone & slight offset variation (less copy-paste!)
    for (let y0 = -5.6; y0 < 21.4; y0 += 4.5) {
      const segLen = 4.58;
      const yc = y0 + segLen * 0.5;
      const vTop = fenceWoodVars[Math.floor(rngC() * 3)];
      const vMid = fenceWoodVars[Math.floor(rngC() * fenceWoodVars.length)];
      const vKick = fenceWoodVars[2 + Math.floor(rngC() * 2)];
      bBox(`fence_top_${side}`, 0.088, segLen, 0.118, [railX - side * 0.03 + (rngC() - 0.5) * 0.018, yc, 0.94 + (rngC() - 0.5) * 0.018], vTop, { r: 0.014 });
      bBox(`fence_mid_${side}`, 0.078, segLen, 0.098, [railX - side * 0.03 + (rngC() - 0.5) * 0.018, yc, 0.51 + (rngC() - 0.5) * 0.016], vMid, { r: 0.014 });
      bBox(`fence_kick_${side}`, 0.07, segLen, 0.18, [railX - side * 0.02, yc, 0.0], vKick, { r: 0.010 });
    }

    for (let row = 0; row < 2; row++) {
      const standX = side * (4.24 + row * 0.50);
      for (let y = -4.2; y <= 19.6; y += 0.56 + (rngC() - 0.5) * 0.10) {
        if (rngC() < 0.05) continue;
        const { g, animArms } = crowdKit.spawn(rngC, { standing: true, leanRail: row === 0, detailed: y > -4.0 && y < 12.8, far: y > 13.8 });
        g.position.copy(B2T([standX + (rngC() - 0.5) * 0.08, y + (row % 2) * 0.24 + (rngC() - 0.5) * 0.08, 0.42]));
        g.rotation.y = side === -1 ? Math.PI * 0.52 + (rngC() - 0.5) * 0.46 : -Math.PI * 0.52 + (rngC() - 0.5) * 0.46;
        scene.add(g);
        crowdAnim.push({ g, baseY: g.position.y, phase: rngC() * Math.PI * 2, animArms, cheerAmp: 0.034 + rngC() * 0.038 });
      }
    }

    const bStartX = side * 5.20; const bLen = 28.0; const bCenterY = 8.4;
    addContactAO(THREE, scene, [side * 7.6, bCenterY, 0], 3.2, 14.5, 0.44);
    bBox(`bl_apron_${side}`, 0.12, bLen, 1.05, [bStartX - side * 0.34, bCenterY, 0], timberBleachB, { r: 0.015 });
    for (let y = -5.2; y <= 21.8; y += 3.8) {
      for (let tier = 0; tier < 7; tier += 2) bBox(`bl_post_${side}`, 0.15, 0.15, 0.70 + tier * 0.44, [side * (5.22 + tier * 0.72), y, 0], timberPost, { r: 0.01 });
      const brace = new THREE.Mesh(bevelBoxGeo(THREE, 4.6, 0.11, 0.08, 0.01, 1), timberBleachB);
      brace.position.copy(B2T([side * 7.3, y, 1.65])); brace.rotation.z = side * 0.48; scene.add(brace);
    }
    for (let tier = 0; tier < 7; tier++) {
      const tx = side * (5.26 + tier * 0.74); const tz = 0.68 + tier * 0.46;
      bBox(`bl_plank_${side}_${tier}`, 0.72, bLen, 0.12, [tx, bCenterY, tz], tier % 2 ? timberBleachA : timberBleachB, { r: 0.015 });
      bBox(`bl_riser_${side}_${tier}`, 0.08, bLen, 0.34, [tx - side * 0.34, bCenterY, tz - 0.32], timberBleachB, { cast: false, r: 0.01 });
      for (let y = -4.2; y <= 20.6; y += 0.62 + (rngC() - 0.5) * 0.12) {
        if (rngC() < 0.08) continue;
        const { g, animArms } = crowdKit.spawn(rngC, { standing: false, leanRail: false, detailed: tier <= 3 && y < 14.0, far: tier >= 5 || y > 15.5 });
        g.position.copy(B2T([tx + (rngC() - 0.5) * 0.10, y + (tier % 2) * 0.25, tz + 0.12]));
        g.rotation.y = side === -1 ? Math.PI * 0.50 + (rngC() - 0.5) * 0.48 : -Math.PI * 0.50 + (rngC() - 0.5) * 0.48;
        scene.add(g);
        crowdAnim.push({ g, baseY: g.position.y, phase: rngC() * Math.PI * 2, animArms, cheerAmp: 0.028 + rngC() * 0.036 });
      }
    }
  }

  // Rear balustrade fence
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

  // Rich warm terracotta brick Francis Field pavilion + bottle-gloss specular windows!
  const brickMat = new THREE.MeshStandardMaterial({
    ...brickSet, color: new THREE.Color('#cc7e62'), roughness: 0.78, normalScale: new THREE.Vector2(1.85, 1.85), envMapIntensity: 0.22,
  });
  const sashMat = M('#f0e4cc', 0.68);
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#4d525c'), roughness: 0.68, metalness: 0.12, envMapIntensity: 0.38 });
  bBox('pav_plinth', 12.2, 5.0, 0.76, [-1.5, 25.4, 0], stoneTrimMat, { r: 0.03 });
  bBox('pavilion', 11.6, 4.5, 4.1, [-1.5, 25.4, 0.74], brickMat, { r: 0.03 });
  bBox('pav_cornice_a', 12.0, 4.9, 0.18, [-1.5, 25.4, 4.66], stoneTrimMat, { r: 0.02 });
  bBox('pav_cornice_b', 12.4, 5.3, 0.22, [-1.5, 25.4, 4.82], stoneTrimMat, { r: 0.025 });
  for (const px of [-7.0, -3.3, 0.3, 4.0]) bBox('pav_pilaster', 0.42, 0.24, 3.92, [px, 23.16, 0.76], stoneTrimMat, { cast: false, r: 0.02 });

  // Bottle-level reflective glazing with crisp diagonal sky/sun reflection sheen!
  const glintC = document.createElement('canvas'); glintC.width = 256; glintC.height = 256; const gg = glintC.getContext('2d');
  const skyG = gg.createLinearGradient(0, 0, 0, 256);
  skyG.addColorStop(0.0, '#3a628c'); skyG.addColorStop(0.45, '#1d3247'); skyG.addColorStop(1.0, '#121d26');
  gg.fillStyle = skyG; gg.fillRect(0, 0, 256, 256);
  gg.save(); gg.translate(128, 128); gg.rotate(-0.55);
  const sw1 = gg.createLinearGradient(-45, 0, 45, 0);
  sw1.addColorStop(0, 'rgba(255,244,218,0.0)'); sw1.addColorStop(0.45, 'rgba(255,246,220,0.42)'); sw1.addColorStop(0.55, 'rgba(255,246,220,0.18)'); sw1.addColorStop(1, 'rgba(255,244,218,0.0)');
  gg.fillStyle = sw1; gg.fillRect(-45, -220, 90, 440);
  gg.fillStyle = 'rgba(255,250,235,0.22)'; gg.fillRect(58, -220, 22, 440);
  gg.restore();
  const glassTex = new THREE.CanvasTexture(glintC); glassTex.colorSpace = THREE.SRGBColorSpace;
  const winGlassMat = new THREE.MeshPhysicalMaterial({
    map: glassTex, color: new THREE.Color('#dfefff'),
    roughness: 0.05, metalness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.03,
    reflectivity: 1.0, envMapIntensity: 1.65,
  });

  for (const ax of [-5.15, -1.5, 2.15]) {
    bBox('pav_lintel', 2.08, 0.26, 0.24, [ax, 23.14, 4.06], stoneTrimMat, { cast: false, r: 0.02 });
    bBox('pav_keystone', 0.34, 0.30, 0.34, [ax, 23.12, 4.04], stoneTrimMat, { cast: false, r: 0.02 });
    bBox('pav_sill', 2.04, 0.28, 0.16, [ax, 23.12, 1.54], stoneTrimMat, { cast: false, r: 0.02 });
    bBox('pav_frame', 1.84, 0.20, 2.38, [ax, 23.16, 1.68], sashMat, { cast: false, r: 0.02 });
    bBox('pav_glass', 1.54, 0.24, 2.08, [ax, 23.14, 1.82], winGlassMat, { cast: false, r: 0.01 });
    for (const mx of [-0.26, 0.26]) bBox('pav_mull_v', 0.055, 0.26, 2.10, [ax + mx, 23.12, 1.82], sashMat, { cast: false, r: 0.005 });
    for (const mz of [2.50, 3.20]) bBox('pav_mull_h', 1.58, 0.26, 0.055, [ax, 23.12, mz], sashMat, { cast: false, r: 0.005 });
  }
  const roofGeo = new THREE.ConeGeometry(7.2, 2.05, 4); roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, slateRoofMat);
  roof.scale.set(1.26, 1.0, 0.62); roof.position.copy(B2T([-1.5, 25.4, 5.95]));
  roof.castShadow = true; roof.receiveShadow = true; scene.add(roof);
  for (let rx = -7.2; rx <= 4.3; rx += 0.95) bBox('pav_rafter', 0.08, 0.34, 0.10, [rx, 22.85, 4.90], timberBleachB, { cast: false, r: 0.01 });

  // Livelier period crimson & deep colonial navy flags + gleaming brass orbs
  const flagMeshes = [];
  for (const [fx, fCol] of [[-5.8, '#a62c25'], [2.8, '#284572']]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 3.8, 8), timberRail);
    pole.position.copy(B2T([fx, 24.4, 6.7])); scene.add(pole);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), brassMat);
    orb.position.copy(B2T([fx, 24.4, 8.65])); scene.add(orb);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.58, 6, 2), M(fCol, 0.84));
    fl.position.copy(B2T([fx + 0.53, 24.4, 8.15])); fl.material.side = THREE.DoubleSide;
    scene.add(fl); flagMeshes.push(fl);
  }

  // Sturdy grounded gantry timber posts + stone plinths + iron collars + gleaming brass finials
  const banY = 9.0; const banX = 4.02;
  for (const sx of [-banX, banX]) {
    addContactAO(THREE, scene, [sx, banY, 0], 0.46, 0.46, 0.56);
    bBox('ban_plinth_base', 0.54, 0.54, 0.42, [sx, banY, 0], stoneTrimMat, { r: 0.03 });
    bBox('ban_plinth_cap', 0.44, 0.44, 0.14, [sx, banY, 0.40], stoneTrimMat, { r: 0.02 });
    bBox('ban_post', 0.22, 0.22, 4.72, [sx, banY, 0.50], timberPost, { r: 0.02 });
    const strut = new THREE.Mesh(bevelBoxGeo(THREE, 0.12, 1.55, 0.12, 0.015, 1), timberBleachB);
    strut.position.copy(B2T([sx, banY + 0.55, 1.02])); strut.rotation.x = 0.68; strut.castShadow = true; scene.add(strut);
    bBox('ban_strut_pad', 0.24, 0.24, 0.12, [sx, banY + 1.08, 0], stoneTrimMat, { r: 0.015 });
    for (const bz of [3.55, 4.65]) {
      bBox('ban_iron_collar', 0.255, 0.255, 0.09, [sx, banY, bz], ironMat, { r: 0.008 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), ironMat);
      ring.position.copy(B2T([sx - Math.sign(sx) * 0.15, banY, bz + 0.04])); ring.rotation.y = Math.PI / 2; scene.add(ring);
    }
    bBox('ban_cap', 0.30, 0.30, 0.09, [sx, banY, 5.18], ironMat, { r: 0.015 });
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), brassMat);
    fin.position.copy(B2T([sx, banY, 5.34])); scene.add(fin);
  }
  // Thick braided hemp rope collar wraps gripping BOTH gantry posts -> taut lashings straight into banner grommets!
  const ropeMat = M('#b59664', 0.94);
  for (const sx of [-1, 1]) {
    for (const bz of [3.55, 4.65]) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 8, 16), ropeMat);
      wrap.rotation.x = Math.PI / 2;
      wrap.position.copy(B2T([sx * banX, banY, bz + 0.03]));
      scene.add(wrap);
      const wrap2 = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 16), ropeMat);
      wrap2.rotation.x = Math.PI / 2 + 0.08;
      wrap2.position.copy(B2T([sx * banX, banY, bz + 0.08]));
      scene.add(wrap2);
    }
    const topRope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), ropeMat);
    topRope.position.copy(B2T([sx * 3.68, banY, 4.66])); topRope.rotation.z = sx * 1.48; scene.add(topRope);
    const botRope = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.60, 8), ropeMat);
    botRope.position.copy(B2T([sx * 3.68, banY, 3.62])); botRope.rotation.z = -sx * 1.44; scene.add(botRope);
  }
  // Heavy weathered duck-canvas banner: finer 40x12 mesh, deeper catenary sag & live wind ripples!
  const banGeo = new THREE.PlaneGeometry(6.88, 1.00, 40, 12);
  const banBasePos = Float32Array.from(banGeo.attributes.position.array);
  const bPos = banGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i), vy = bPos.getY(i); const u = vx / 3.44;
    const sag = (1 - u * u) * 0.29;
    const cornerPinch = (vy > 0 ? 1 : -1) * Math.pow(Math.abs(u), 2.5) * 0.04;
    bPos.setY(i, vy - sag + cornerPinch);
    bPos.setZ(i, Math.sin(vx * 1.65) * 0.055 + Math.cos(vy * 3.8 + vx * 0.9) * 0.022);
  }
  banGeo.computeVertexNormals();
  const weave = makeCanvasWeaveMaps512();
  const bannerMesh = new THREE.Mesh(banGeo, new THREE.MeshStandardMaterial({
    map: makeWeatheredBannerTex(), normalMap: weave.normalMap, normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: weave.roughnessMap, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.14,
  }));
  bannerMesh.name = 'banner_woven_canvas'; bannerMesh.position.copy(B2T([0, banY, 4.24])); bannerMesh.castShadow = true; scene.add(bannerMesh);
  bannerMesh.userData.basePos = banBasePos;

  // Livelier faded red, colonial blue, antique gold & cream bunting
  const bCols = ['#a62e26', '#ede1c6', '#2a4876', '#c99636'];
  const triMeshes = [];
  for (let i = -8; i <= 8; i++) {
    const u = i / 8;
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.29, 3), M(bCols[(i + 16) % 4], 0.84));
    tri.rotation.x = Math.PI; tri.position.copy(B2T([i * 0.44, banY, 3.46 - (1 - u * u) * 0.14]));
    scene.add(tri); triMeshes.push(tri);
  }

  const treeSway = buildBranchingTreesForest(scene, [
    [-12.2, 16.5, 1.50, 701], [-9.8, 24.5, 1.68, 709], [-14.8, 23.0, 1.56, 719],
    [11.8, 17.5, 1.48, 727], [8.8, 24.8, 1.60, 733], [14.2, 23.5, 1.64, 743],
    [-4.2, 27.8, 1.44, 751], [4.6, 27.4, 1.50, 757],
  ], barkSet);

  const poleMat = new THREE.MeshStandardMaterial({ ...cloneTagged(woodSet, 0.8, 2.0), color: '#7c5c44', roughness: 0.86, envMapIntensity: 0.20 });
  const wireMat = new THREE.LineBasicMaterial({ color: '#3b3430', transparent: true, opacity: 0.48 });
  const poleXs = [-16.5, -6.5, 6.2, 16.2];
  for (const px of poleXs) {
    const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.10, 7.6, 7), poleMat); uPole.position.copy(B2T([px, 29.8, 3.8])); scene.add(uPole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), poleMat); arm.position.copy(B2T([px, 29.8, 7.05])); scene.add(arm);
  }
  for (let i = 0; i < poleXs.length - 1; i++) {
    for (const off of [-0.42, 0.42]) {
      const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(B2T([poleXs[i] + (poleXs[i + 1] - poleXs[i]) * t, 29.8, 7.08 - Math.sin(t * Math.PI) * 0.34 + off * 0.02])); }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }
  }

  for (const L of [
    { y: 44, w: 155, h: 4.5, baseZ: -0.2, col: '#74845a', seed: 14 },
    { y: 60, w: 195, h: 6.4, baseZ: -0.4, col: '#909a7e', seed: 33 },
    { y: 78, w: 235, h: 8.4, baseZ: -0.6, col: '#a8b09d', seed: 61 },
  ]) {
    const segs = 48; const shape = new THREE.Shape(); shape.moveTo(-L.w / 2, 0);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; shape.lineTo(-L.w / 2 + t * L.w, Math.max(0.4, (0.58 + 0.20 * Math.sin(t * Math.PI * 3.4 + L.seed) + 0.12 * Math.cos(t * Math.PI * 7.8 + L.seed)) * L.h));
    }
    shape.lineTo(L.w / 2, 0); shape.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: L.col, roughness: 0.94, envMapIntensity: 0.12 }));
    m.position.set(0, L.baseZ, -L.y); scene.add(m);
  }

  // Bright, lively golden afternoon key + open airy sky/earth hemisphere bounce + warm sun rim!
  const key = new THREE.DirectionalLight('#ffe1ab', 3.85);
  key.position.set(-11.5, 6.8, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00045;
  key.shadow.normalBias = 0.025;
  key.shadow.camera.left = -16; key.shadow.camera.right = 16;
  key.shadow.camera.top = 18; key.shadow.camera.bottom = -12;
  key.shadow.camera.far = 48;
  scene.add(key);

  const hemi = new THREE.HemisphereLight('#bddaf6', '#b08a62', 0.96);
  scene.add(hemi);

  // Warm golden sun-glow rim catching runners' shoulders, gantry posts, tree tops & wooden rails
  const rim = new THREE.DirectionalLight('#ffe0a4', 0.78);
  rim.position.set(10.5, 4.4, -7.2);
  scene.add(rim);

  return { crowdAnim, bannerMesh, flagMeshes, triMeshes, treeSway, hdrPath: hdrInfo.hdrPath };
}
