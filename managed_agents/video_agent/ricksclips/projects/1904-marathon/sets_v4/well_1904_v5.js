// S01b v5 — Surgical Masonry & Character Integration Pass (`projects/1904-marathon/sets_v4/well_1904_v5.js`)
// Preserves ALL locked v4 elements verbatim: continuous full-yard grass meadow (including under Runner #9's boots),
// soft wispy feathered grass blades, branching oak/elm canopies, wooden fence, misty horizon/sky,
// wooden roof/posts/windlass/crank/bucket/rope, bright afternoon lighting (exposure 1.12, envIntensity 0.45).
// Fixes ONLY:
//   - Replaces stretched/blotchy cobblestone-wallpaper cylinder wrap w/ 5 staggered courses of real beveled 3D
//     dressed sandstone blocks (InstancedMesh running bond) over a recessed mortar drum + refined capstones & plinths!
// Standing env standard: dense continuous grass meadow + gnarled bark branching trees w/ non-streaky leaf sprays.
// 100% local CC0/HDR assets ONLY — v1..v4, locked S01, locked S02, and all read-only assets untouched!
import { bevelBoxGeo, loadPBRSet, cloneTexRepeat, addContactAOLocal, mulberry32 } from './house_env.js';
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

function gradeHDRSkyData(data, satBoost = 1.04, contrastPow = 0.96, gain = 1.04) {
  const out = new Float32Array(data.length);
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i], g = data[i + 1], b = data[i + 2];
    const lum = Math.max(1e-5, 0.2126 * r + 0.7152 * g + 0.0722 * b);
    r = lum + (r - lum) * satBoost; g = lum + (g - lum) * satBoost; b = lum + (b - lum) * satBoost;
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
  const graded = gradeHDRSkyData(hdr.data, 1.04, 0.96, 1.04);

  const skyTex = new THREE.DataTexture(graded, hdr.width, hdr.height, THREE.RGBAFormat, THREE.FloatType);
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.colorSpace = THREE.LinearSRGBColorSpace;
  skyTex.minFilter = THREE.LinearFilter; skyTex.magFilter = THREE.LinearFilter;
  skyTex.flipY = false; skyTex.needsUpdate = true;
  skyTex.userData.sourcePath = 'projects/1904-marathon/assets/look_light/hdris/lonely_road_afternoon_puresky_1k.hdr';

  const pmrem = new THREE.PMREMGenerator(renderer); pmrem.compileEquirectangularShader();
  const rt = pmrem.fromEquirectangular(skyTex);
  rt.texture.userData.sourcePath = skyTex.userData.sourcePath;
  scene.environment = rt.texture; scene.environmentIntensity = Math.min(0.45, envIntensity);
  pmrem.dispose();

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(145, 48, 28),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: true })
  );
  skyDome.rotation.y = Math.PI * 0.72; scene.add(skyDome);

  const veilC = document.createElement('canvas'); veilC.width = 512; veilC.height = 160; const vg = veilC.getContext('2d');
  const gr = vg.createLinearGradient(0, 0, 0, 160);
  gr.addColorStop(0.0, 'rgba(244,240,222,0.0)');
  gr.addColorStop(0.55, 'rgba(246,240,218,0.28)');
  gr.addColorStop(0.86, 'rgba(244,236,210,0.62)');
  gr.addColorStop(1.0, 'rgba(232,228,198,0.82)');
  vg.fillStyle = gr; vg.fillRect(0, 0, 512, 160);
  const hb = new THREE.Mesh(
    new THREE.CylinderGeometry(118, 118, 26, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(veilC), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  hb.position.y = 8.2; scene.add(hb);

  const sunC = document.createElement('canvas'); sunC.width = sunC.height = 256; const sg = sunC.getContext('2d');
  const sgr = sg.createRadialGradient(128, 128, 4, 128, 128, 126);
  sgr.addColorStop(0.00, 'rgba(255,246,214,0.50)'); sgr.addColorStop(0.30, 'rgba(255,232,178,0.22)');
  sgr.addColorStop(0.68, 'rgba(255,218,154,0.08)'); sgr.addColorStop(1.00, 'rgba(255,208,140,0.0)');
  sg.fillStyle = sgr; sg.fillRect(0, 0, 256, 256);
  const sunHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 58),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sunC), transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  sunHalo.position.set(-28, 22, -48); sunHalo.lookAt(0, 2, 0); scene.add(sunHalo);
  return { hdrPath: skyTex.userData.sourcePath };
}

// Clean dressed limestone/sandstone micro-grain texture (ZERO stretched cobble cow-spots!)
// Gently layers 14% softened CC0 rock_wall_13 mineral grain under subtle fine sandstone speckles & striations
function makeDressedStoneGrainTex(stoneDiffuseImg) {
  const rng = mulberry32(6041);
  const S = 512; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#ddd2be'; g.fillRect(0, 0, S, S);

  if (stoneDiffuseImg) {
    g.save(); g.globalAlpha = 0.14; g.filter = 'blur(3px)';
    g.drawImage(stoneDiffuseImg, 0, 0, S, S); g.restore();
  }
  // Soft subtle horizontal sedimentary bedding variation
  for (let y = 0; y < S; y += 6) {
    const shade = rng() > 0.5 ? 'rgba(130,116,96,0.045)' : 'rgba(246,238,220,0.05)';
    g.fillStyle = shade; g.fillRect(0, y, S, 4 + rng() * 6);
  }
  // Fine limestone pores & warm mineral fleck grain
  for (let i = 0; i < 6500; i++) {
    const x = rng() * S, y = rng() * S, r = 0.6 + rng() * 2.1;
    const t = rng();
    g.fillStyle = t < 0.35 ? 'rgba(116,102,84,0.14)' : t < 0.72 ? 'rgba(162,146,124,0.12)' : 'rgba(248,240,224,0.16)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // Faint edge weathering vignette so each bevel block looks naturally weathered
  const vg = g.createRadialGradient(S * 0.5, S * 0.5, S * 0.18, S * 0.5, S * 0.5, S * 0.72);
  vg.addColorStop(0, 'rgba(255,248,236,0.0)'); vg.addColorStop(1, 'rgba(122,108,88,0.18)');
  g.fillStyle = vg; g.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 16;
  tex.userData.sourcePath = 'projects/1904-marathon/assets/look_light/textures/stone_cobble__rock_wall_13/rock_wall_13_diffuse_1k.jpg';
  return tex;
}

// Subtle clean sandy-lime mortar grain texture (recessed seams behind dressed stone courses)
function makeMortarBedTex() {
  const rng = mulberry32(6079);
  const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#c2b6a0'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 3200; i++) {
    const x = rng() * S, y = rng() * S;
    g.fillStyle = rng() > 0.5 ? 'rgba(92,84,70,0.18)' : 'rgba(232,224,206,0.18)';
    g.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(8, 2);
  return tex;
}

function makeSeamlessMeadowTurfTex(grassDiffuseImg) {
  const rng = mulberry32(4417);
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#537e26'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 80; i++) {
    const x = rng() * S, y = rng() * S, r = 100 + rng() * 210;
    const warm = rng() > 0.46;
    const rg = g.createRadialGradient(x, y, 10, x, y, r);
    rg.addColorStop(0, warm ? 'rgba(112,150,48,0.08)' : 'rgba(50,84,26,0.09)');
    rg.addColorStop(1, 'rgba(83,126,38,0.0)');
    g.fillStyle = rg;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill();
    }
  }
  if (grassDiffuseImg) {
    g.save(); g.globalAlpha = 0.16; g.globalCompositeOperation = 'soft-light';
    g.drawImage(grassDiffuseImg, 0, 0, S, S); g.restore();
  }
  const pal = ['#3f661d', '#497222', '#527e26', '#5d8b2c', '#689831', '#74a637', '#82b33d', '#446b20'];
  g.lineCap = 'round';
  for (let i = 0; i < 26000; i++) {
    const x = rng() * S, y = rng() * S;
    const len = 6 + rng() * 14;
    const ang = -Math.PI * 0.5 + (rng() - 0.5) * 1.4;
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    g.strokeStyle = pal[i % pal.length];
    g.globalAlpha = 0.30 + rng() * 0.34;
    g.lineWidth = 0.9 + rng() * 1.3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    if (x < 22 || x > S - 22 || y < 22 || y > S - 22) {
      for (const ox of [x < 22 ? S : x > S - 22 ? -S : 0]) {
        for (const oy of [y < 22 ? S : y > S - 22 ? -S : 0]) {
          if (ox === 0 && oy === 0) continue;
          g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x2 + ox, y2 + oy); g.stroke();
        }
      }
    }
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.anisotropy = 16;
  tex.userData.sourcePath = 'projects/1904-marathon/assets/look_light/textures/grass_meadow__leafy_grass/leafy_grass_diffuse_1k.jpg';
  return tex;
}

function makeMacroSunDappleTex() {
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  const rng = mulberry32(9912);
  for (let i = 0; i < 18; i++) {
    const x = rng() * S, y = rng() * S, r = 130 + rng() * 240;
    const warm = i % 3 !== 0;
    const rg = g.createRadialGradient(x, y, 20, x, y, r);
    rg.addColorStop(0, warm ? 'rgba(182,216,96,0.16)' : 'rgba(54,84,30,0.16)');
    rg.addColorStop(1, 'rgba(110,150,55,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const rgBack = g.createLinearGradient(0, 0, 0, S * 0.44);
  rgBack.addColorStop(0, 'rgba(56,88,34,0.22)'); rgBack.addColorStop(1, 'rgba(56,88,34,0)');
  g.fillStyle = rgBack; g.fillRect(0, 0, S, S * 0.44);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSoftTreelineTex(layer = 0) {
  const rng = mulberry32(layer === 0 ? 7319 : 7517);
  const W = 2048, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.save();
  g.filter = layer === 0 ? 'blur(11px)' : 'blur(16px)';
  const baseGrad = g.createLinearGradient(0, H * 0.56, 0, H);
  if (layer === 0) {
    baseGrad.addColorStop(0.0, 'rgba(112,146,82,0.72)');
    baseGrad.addColorStop(0.55, 'rgba(114,148,88,0.88)');
    baseGrad.addColorStop(1.0, 'rgba(136,162,108,0.92)');
  } else {
    baseGrad.addColorStop(0.0, 'rgba(176,196,164,0.58)');
    baseGrad.addColorStop(0.65, 'rgba(196,210,184,0.72)');
    baseGrad.addColorStop(1.0, 'rgba(216,224,204,0.80)');
  }
  g.fillStyle = baseGrad;
  g.beginPath(); g.moveTo(-30, H + 20);
  for (let x = -30; x <= W + 30; x += 36) {
    const t = x / W;
    const h = H * (layer === 0 ? 0.80 : 0.76)
      + Math.sin(t * Math.PI * 6.2 + layer * 1.9) * 32
      + Math.cos(t * Math.PI * 13.7 + layer * 2.4) * 18
      + Math.sin(t * Math.PI * 23.0) * 10;
    g.lineTo(x, h);
  }
  g.lineTo(W + 30, H + 20); g.closePath(); g.fill();
  const nTrees = layer === 0 ? 48 : 62;
  for (let i = 0; i < nTrees; i++) {
    const tx = (i / (nTrees - 1)) * (W + 160) - 80 + (rng() - 0.5) * 42;
    const crownW = (layer === 0 ? 78 : 66) + rng() * (layer === 0 ? 72 : 58);
    const crownH = (layer === 0 ? 185 : 165) + rng() * (layer === 0 ? 165 : 130);
    const baseY = H * (layer === 0 ? 0.86 : 0.82) + (rng() - 0.5) * 24;
    if (rng() < (layer === 0 ? 0.14 : 0.10)) continue;
    const nLobes = 5 + Math.floor(rng() * 4);
    for (let l = 0; l < nLobes; l++) {
      const lx = tx + (rng() - 0.5) * crownW * 0.88;
      const ly = baseY - crownH * (0.24 + rng() * 0.58);
      const rx = crownW * (0.34 + rng() * 0.28);
      const ry = crownH * (0.22 + rng() * 0.20);
      const topness = 1 - Math.max(0, Math.min(1, ly / baseY));
      if (layer === 0) {
        const rr = Math.round(92 + topness * 46 + (rng() - 0.5) * 14);
        const gg = Math.round(126 + topness * 44 + (rng() - 0.5) * 14);
        const bb = Math.round(78 + topness * 34 + (rng() - 0.5) * 12);
        g.fillStyle = `rgba(${rr},${gg},${bb},0.72)`;
      } else {
        const rr = Math.round(166 + topness * 32 + (rng() - 0.5) * 10);
        const gg = Math.round(186 + topness * 28 + (rng() - 0.5) * 10);
        const bb = Math.round(164 + topness * 28 + (rng() - 0.5) * 10);
        g.fillStyle = `rgba(${rr},${gg},${bb},0.62)`;
      }
      g.beginPath(); g.ellipse(lx, ly, rx, ry, (rng() - 0.5) * 0.30, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
  const mist = g.createLinearGradient(0, H * 0.30, 0, H);
  mist.addColorStop(0.0, 'rgba(238,242,232,0.0)');
  mist.addColorStop(0.65, layer === 0 ? 'rgba(226,232,216,0.28)' : 'rgba(232,238,228,0.42)');
  mist.addColorStop(1.0, layer === 0 ? 'rgba(218,226,204,0.48)' : 'rgba(236,240,228,0.60)');
  g.fillStyle = mist; g.fillRect(0, H * 0.30, W, H * 0.70);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addSoftDistantTreeline(scene) {
  const farMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(86, 5.6),
    new THREE.MeshBasicMaterial({ map: makeSoftTreelineTex(1), transparent: true, fog: false, depthWrite: false })
  );
  farMesh.position.set(0, 2.25, -36); scene.add(farMesh);

  const midMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 4.2),
    new THREE.MeshBasicMaterial({ map: makeSoftTreelineTex(0), transparent: true, fog: true, depthWrite: false })
  );
  midMesh.position.set(0, 1.55, -18.5); scene.add(midMesh);

  const hmC = document.createElement('canvas'); hmC.width = 256; hmC.height = 128; const hg = hmC.getContext('2d');
  const hgr = hg.createLinearGradient(0, 0, 0, 128);
  hgr.addColorStop(0.0, 'rgba(234,238,222,0.0)');
  hgr.addColorStop(0.42, 'rgba(234,238,222,0.34)');
  hgr.addColorStop(0.75, 'rgba(232,236,216,0.46)');
  hgr.addColorStop(1.0, 'rgba(214,224,186,0.0)');
  hg.fillStyle = hgr; hg.fillRect(0, 0, 256, 128);
  const horizonMist = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 2.8),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hmC), transparent: true, fog: false, depthWrite: false })
  );
  horizonMist.position.set(0, 1.05, -13.5); scene.add(horizonMist);
}

// Standing standard branching oak/elm trees & leaf-spray canopies (LOCKED from S01b v4)
function makeRichLeafClusterTex(variant = 0) {
  const rng = mulberry32(variant === 0 ? 5211 : 8429);
  const S = 512; const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  const tips = [];
  const drawTwig = (x, y, ang, len, w, depth) => {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    g.strokeStyle = depth > 1 ? '#4e3f30' : '#5e4c3a'; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) * 0.5 + (rng() - 0.5) * len * 0.18, (y + y2) * 0.5, x2, y2); g.stroke();
    tips.push([x2, y2, ang, depth]);
    if (depth === 0) return;
    const kids = depth === 2 ? 3 : 2;
    for (let k = 0; k < kids; k++) drawTwig(x2, y2, ang + (k - (kids - 1) * 0.5) * (0.54 + rng() * 0.30), len * (0.65 + rng() * 0.18), w * 0.60, depth - 1);
  };
  drawTwig(256, 466, -Math.PI * 0.5 + (variant ? 0.10 : -0.09), 116, 9, 2);
  drawTwig(256, 410, -Math.PI * 0.5 + (variant ? -0.88 : 0.86), 94, 6, 1);

  const drawShadedLeaf = (x, y, ang, len, wid, r0, g0, b0, r1, g1, b1) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    const lg = g.createLinearGradient(0, 0, len, 0);
    lg.addColorStop(0.0, `rgb(${r0},${g0},${b0})`); lg.addColorStop(1.0, `rgb(${r1},${g1},${b1})`);
    g.fillStyle = lg;
    g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.28, -wid * 0.90, len * 0.60, -wid * 0.58);
    g.quadraticCurveTo(len * 0.82, -wid * 0.36, len, 0);
    g.quadraticCurveTo(len * 0.82, wid * 0.36, len * 0.60, wid * 0.58);
    g.quadraticCurveTo(len * 0.28, wid * 0.90, 0, 0);
    g.closePath(); g.fill();
    g.strokeStyle = `rgba(${Math.max(24, r0 - 14)},${Math.max(36, g0 - 14)},${Math.max(16, b0 - 8)},0.28)`;
    g.lineWidth = 1.2; g.stroke();
    g.strokeStyle = `rgba(${Math.min(255, r1 + 22)},${Math.min(255, g1 + 22)},${Math.min(205, b1 + 14)},0.34)`;
    g.lineWidth = 1.3; g.beginPath(); g.moveTo(3, 0); g.lineTo(len * 0.84, 0); g.stroke();
    g.restore();
  };

  for (const [ax, ay, ang, depth] of tips) {
    const n = depth === 0 ? 30 : 20;
    for (let i = 0; i < n; i++) {
      const dist = rng() * (depth === 0 ? 78 : 56); const a = rng() * Math.PI * 2;
      const lx = ax + Math.cos(a) * dist, ly = ay + Math.sin(a) * dist;
      if (lx < 32 || lx > S - 32 || ly < 32 || ly > S - 32) continue;
      const sh = 0.78 + rng() * 0.22;
      drawShadedLeaf(lx, ly, ang + (rng() - 0.5) * 2.5, 28 + rng() * 24, 13 + rng() * 10,
        Math.round(52 * sh), Math.round(78 * sh), Math.round(34 * sh),
        Math.round(78 * sh), Math.round(112 * sh), Math.round(46 * sh));
    }
  }
  for (const [ax, ay, ang, depth] of tips) {
    const n = depth === 0 ? 34 : 18;
    for (let i = 0; i < n; i++) {
      const dist = 8 + rng() * (depth === 0 ? 86 : 58); const a = rng() * Math.PI * 2;
      const lx = ax + Math.cos(a) * dist, ly = ay + Math.sin(a) * dist;
      if (lx < 22 || lx > S - 22 || ly < 22 || ly > S - 22) continue;
      const sun = Math.max(0, Math.min(1, (1 - ly / S) * 0.70 + (1 - lx / S) * 0.30));
      const r0 = Math.round(68 + sun * 44 + (rng() - 0.5) * 14);
      const g0 = Math.round(102 + sun * 44 + (rng() - 0.5) * 14);
      const b0 = Math.round(40 + sun * 22 + (rng() - 0.5) * 10);
      const r1 = Math.min(245, Math.round(106 + sun * 64 + (rng() - 0.5) * 16));
      const g1 = Math.min(250, Math.round(142 + sun * 58 + (rng() - 0.5) * 16));
      const b1 = Math.min(198, Math.round(56 + sun * 30 + (rng() - 0.5) * 12));
      drawShadedLeaf(lx, ly, a + (rng() - 0.5) * 0.85, 24 + rng() * 22, 11 + rng() * 9, r0, g0, b0, r1, g1, b1);
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function buildLushBranchingTrees(scene, treeDefs, barkSet) {
  const barkMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(barkSet, 1.8, 3.2), color: new THREE.Color('#a0856d'), roughness: 0.92,
    normalScale: new THREE.Vector2(0.68, 0.68), envMapIntensity: 0.14,
  });
  const sprayMatA = new THREE.MeshStandardMaterial({ map: makeRichLeafClusterTex(0), alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.90, envMapIntensity: 0.14 });
  const sprayMatB = new THREE.MeshStandardMaterial({ map: makeRichLeafClusterTex(1), alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.90, envMapIntensity: 0.14 });
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  const upVec = new THREE.Vector3(0, 1, 0);
  const treeSway = [];

  for (const [tx, ty, ts, sd] of treeDefs) {
    const rng = mulberry32(sd);
    const g = new THREE.Group();
    const h0 = 1.9 * ts;
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * ts, 0.52 * ts, h0, 10), barkMat);
    tb.position.set(0, h0 * 0.48, 0); tb.rotation.z = (rng() - 0.5) * 0.14; tb.castShadow = true; tb.receiveShadow = true; g.add(tb);
    addContactAOLocal(THREE, g, 0, 0.015, 0, 1.60 * ts, 1.60 * ts, 0.40);
    const forkX = -Math.sin(tb.rotation.z) * h0 * 0.48, forkY = h0 * 0.90;
    const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.20 * ts, 0.29 * ts, 1.55 * ts, 9), barkMat);
    tm.position.set(forkX + (rng() - 0.5) * 0.14 * ts, forkY + 0.62 * ts, 0); tm.rotation.z = (rng() - 0.5) * 0.18; tm.castShadow = true; g.add(tm);

    const addLimb = (pA, pB, rA, rB) => {
      const dir = new THREE.Vector3().subVectors(pB, pA);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, dir.length(), 6), barkMat);
      m.position.copy(pA).addScaledVector(dir, 0.5); m.quaternion.setFromUnitVectors(upVec, dir.clone().normalize()); m.castShadow = true; g.add(m);
    };
    const tips = []; const origin = new THREE.Vector3(forkX, forkY + 0.35 * ts, 0); const highOrigin = new THREE.Vector3(tm.position.x, forkY + 1.25 * ts, 0);
    for (let i = 0; i < 6; i++) {
      const az = (i / 6) * Math.PI * 2 + (rng() - 0.5) * 0.38; const isU = i % 2 === 1;
      const startP = isU ? highOrigin.clone() : origin.clone();
      const elev = isU ? (0.62 + rng() * 0.38) : (0.28 + rng() * 0.36);
      const len = (isU ? (1.85 + rng() * 0.65) : (2.15 + rng() * 0.72)) * ts;
      const endP = new THREE.Vector3(startP.x + Math.cos(az) * Math.cos(elev) * len, startP.y + Math.sin(elev) * len, startP.z + Math.sin(az) * Math.cos(elev) * len);
      addLimb(startP, endP, 0.14 * ts, 0.068 * ts);
      const midP = new THREE.Vector3().lerpVectors(startP, endP, 0.58);
      for (let j = 0; j < 3; j++) {
        const base = j === 0 ? midP : endP; const sAz = az + (j - 1) * (0.58 + rng() * 0.34);
        const sElev = elev + (j === 2 ? 0.35 : -0.05) + (rng() - 0.5) * 0.25; const sLen = (1.15 + rng() * 0.68) * ts;
        const sEnd = new THREE.Vector3(base.x + Math.cos(sAz) * Math.cos(sElev) * sLen, base.y + Math.sin(sElev) * sLen, base.z + Math.sin(sAz) * Math.cos(sElev) * sLen);
        addLimb(base, sEnd, 0.068 * ts, 0.032 * ts); tips.push({ p: sEnd.clone(), isTop: sEnd.y > (forkY + 2.35 * ts) });
        for (let t = 0; t < 2; t++) {
          const tAz = sAz + (t === 0 ? -0.52 : 0.52); const tElev = sElev + (t === 0 ? 0.22 : -0.08); const tLen = (0.62 + rng() * 0.42) * ts;
          const tEnd = new THREE.Vector3(sEnd.x + Math.cos(tAz) * Math.cos(tElev) * tLen, sEnd.y + Math.sin(tElev) * tLen, sEnd.z + Math.sin(tAz) * Math.cos(tElev) * tLen);
          addLimb(sEnd, tEnd, 0.028 * ts, 0.012 * ts); tips.push({ p: tEnd.clone(), isTop: tEnd.y > (forkY + 2.55 * ts) });
        }
      }
    }
    const leadEnd = new THREE.Vector3(highOrigin.x + (rng() - 0.5) * 0.45 * ts, highOrigin.y + 1.95 * ts, (rng() - 0.5) * 0.45 * ts);
    addLimb(highOrigin, leadEnd, 0.13 * ts, 0.048 * ts);
    for (let k = 0; k < 5; k++) {
      const kAz = (k / 5) * Math.PI * 2 + rng() * 0.4;
      const kEnd = new THREE.Vector3(leadEnd.x + Math.cos(kAz) * 0.95 * ts, leadEnd.y + (0.25 + rng() * 0.65) * ts, leadEnd.z + Math.sin(kAz) * 0.95 * ts);
      addLimb(leadEnd, kEnd, 0.045 * ts, 0.016 * ts); tips.push({ p: kEnd, isTop: true });
    }

    const pivotPos = new THREE.Vector3(0, 3.8 * ts, 0);
    const canopyGrp = new THREE.Group(); canopyGrp.position.copy(pivotPos);
    const cardsA = [], cardsB = [];
    const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3();
    const shadeC = new THREE.Color('#748d5a'), midC = new THREE.Color('#a4be6c'), litC = new THREE.Color('#d2e08c'), hazeC = new THREE.Color('#dedcc4');
    const aerialBlend = ty > 10 ? 0.28 : 0.18;

    for (const tip of tips) {
      const nCards = tip.isTop ? 5 : 4;
      for (let c = 0; c < nCards; c++) {
        if (!tip.isTop && c === 3 && rng() < 0.22) continue;
        const sz = (1.18 + rng() * 0.62) * ts;
        tmpP.set(
          tip.p.x - pivotPos.x + (rng() - 0.5) * 0.85 * ts,
          tip.p.y - pivotPos.y + (rng() - 0.40) * 0.60 * ts,
          tip.p.z - pivotPos.z + (rng() - 0.5) * 0.85 * ts
        );
        tmpE.set((rng() - 0.5) * 0.55, (rng() - 0.5) * 1.05, (rng() - 0.5) * 0.70);
        tmpQ.setFromEuler(tmpE); tmpS.set(sz * (0.94 + rng() * 0.22), sz * (0.92 + rng() * 0.22), 1); tmpM.compose(tmpP, tmpQ, tmpS);
        const col = new THREE.Color(); const sA = Math.max(0, Math.min(1, (tip.isTop ? 0.66 : 0.24) + (-tip.p.x / (3.4 * ts)) * 0.24 + rng() * 0.22));
        if (sA < 0.44) col.copy(shadeC).lerp(midC, sA / 0.44); else col.copy(midC).lerp(litC, (sA - 0.44) / 0.56);
        col.lerp(hazeC, aerialBlend);
        const rec = { m: tmpM.clone(), c: col };
        if ((c + Math.floor(rng() * 2)) % 2 === 0) cardsA.push(rec); else cardsB.push(rec);
      }
    }
    for (const [list, mat] of [[cardsA, sprayMatA], [cardsB, sprayMatB]]) {
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(cardGeo, mat, list.length);
      im.castShadow = true; im.receiveShadow = true;
      list.forEach((rec, idx) => { im.setMatrixAt(idx, rec.m); im.setColorAt(idx, rec.c); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      canopyGrp.add(im);
    }
    g.add(canopyGrp); g.position.copy(B2T([tx, ty, 0])); scene.add(g);
    treeSway.push({ grp: canopyGrp, phase: rng() * Math.PI * 2, amp: 0.015 + rng() * 0.010 });
  }
  return treeSway;
}

// Standing standard continuous soft meadow blades (LOCKED from S01b v4)
function makeSoftWispyBladeTex(variant = 0) {
  const rng = mulberry32(variant === 0 ? 3109 : 4723);
  const S = 256; const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  const pal = variant === 0
    ? [['#497321', '#709c34'], ['#517c26', '#80ac3c'], ['#5b862b', '#8db844']]
    : [['#4d7823', '#78a538'], ['#58842a', '#86b240'], ['#446d1e', '#6a9630']];
  for (let i = 0; i < 46; i++) {
    const x0 = 18 + rng() * 220;
    const h = 85 + rng() * 145;
    const bend = (rng() - 0.5) * 28;
    const [c0, c1] = pal[i % pal.length];
    const lg = g.createLinearGradient(x0, S, x0 + bend, S - h);
    lg.addColorStop(0.0, 'rgba(72,110,32,0.0)');
    lg.addColorStop(0.18, c0);
    lg.addColorStop(0.70, c1);
    lg.addColorStop(1.0, 'rgba(136,180,64,0.0)');
    g.strokeStyle = lg;
    g.lineWidth = 2.0 + rng() * 2.2;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, S); g.quadraticCurveTo(x0 + bend * 0.45, S - h * 0.56, x0 + bend, S - h); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function addSeamlessSoftBlades(scene, wx, wz, runnerX, runnerZ) {
  const rng = mulberry32(19044);
  const matA = new THREE.MeshStandardMaterial({
    map: makeSoftWispyBladeTex(0), transparent: true, opacity: 0.72, depthWrite: false,
    side: THREE.DoubleSide, roughness: 0.94, envMapIntensity: 0.14,
  });
  const matB = new THREE.MeshStandardMaterial({
    map: makeSoftWispyBladeTex(1), transparent: true, opacity: 0.68, depthWrite: false,
    side: THREE.DoubleSide, roughness: 0.94, envMapIntensity: 0.14,
  });
  const cardGeo = new THREE.PlaneGeometry(0.78, 0.24); cardGeo.translate(0, 0.10, 0);
  const listA = [], listB = [];
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const cWarm = new THREE.Color('#c8d898'), cMid = new THREE.Color('#aec47c'), cCool = new THREE.Color('#8ea862');
  const isInsideWell = (x, z) => Math.hypot(x - wx, z - wz) < 0.89;

  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2 + (rng() - 0.5) * 0.18;
    const rad = 0.89 + rng() * 0.56;
    const x = wx + Math.cos(a) * rad, z = wz + Math.sin(a) * rad;
    tmpP.set(x, -0.01, z);
    tmpE.set((rng() - 0.5) * 0.10, (rng() - 0.5) * 0.65, (rng() - 0.5) * 0.08);
    tmpQ.setFromEuler(tmpE); tmpS.set(0.95 + rng() * 0.55, 0.65 + rng() * 0.55, 1); tmpM.compose(tmpP, tmpQ, tmpS);
    const col = new THREE.Color().copy(cCool).lerp(cMid, 0.35 + rng() * 0.55);
    (i % 2 === 0 ? listA : listB).push({ m: tmpM.clone(), c: col });
  }
  for (let i = 0; i < 1350; i++) {
    const x = -5.2 + rng() * 10.4;
    const z = -4.2 + Math.pow(rng(), 0.72) * 9.2;
    if (isInsideWell(x, z)) continue;
    const dBoot = Math.hypot(x - runnerX, z - runnerZ);
    const bootScale = dBoot < 0.45 ? 0.52 : (dBoot < 0.85 ? 0.52 + ((dBoot - 0.45) / 0.40) * 0.48 : 1.0);
    const nearLens = z > 1.8 ? 0.78 : (z < -0.5 ? 0.46 : 0.62);
    const hSc = (0.48 + rng() * 0.34) * bootScale * nearLens;
    const wSc = 1.05 + rng() * 0.75;
    tmpP.set(x, -0.012, z);
    tmpE.set((rng() - 0.5) * 0.08, (rng() - 0.5) * 0.50, (rng() - 0.5) * 0.06);
    tmpQ.setFromEuler(tmpE); tmpS.set(wSc, hSc, 1); tmpM.compose(tmpP, tmpQ, tmpS);
    const sunT = Math.max(0, Math.min(1, 0.35 + rng() * 0.55));
    const col = new THREE.Color().copy(sunT < 0.5 ? cCool : cMid).lerp(cWarm, sunT * 0.48);
    (i % 2 === 0 ? listA : listB).push({ m: tmpM.clone(), c: col });
  }
  for (const [list, mat] of [[listA, matA], [listB, matB]]) {
    const im = new THREE.InstancedMesh(cardGeo, mat, list.length);
    im.receiveShadow = true;
    list.forEach((rec, idx) => { im.setMatrixAt(idx, rec.m); im.setColorAt(idx, rec.c); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
  }
  return { tuftInstances: listA.length + listB.length };
}

function loadImg(url) {
  return new Promise((resolve) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function build(threeLib, scene, renderer) {
  THREE = threeLib;
  const [woodSetRaw, stoneSetRaw, brickSetRaw, grassSetRaw, dirtSetRaw, metalSetRaw, barkSetRaw, grassImg, stoneImg] = await Promise.all([
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [2.2, 1.4], aniso: 16 }),
    loadPBRSet(THREE, 'stone_cobble__rock_wall_13', 'rock_wall_13', { repeat: [0.65, 0.45], aniso: 16 }),
    loadPBRSet(THREE, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall', { repeat: [6.0, 1.4], aniso: 16 }),
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [36, 36], aniso: 16 }),
    loadPBRSet(THREE, 'dirt_road__gravelly_sand', 'gravelly_sand', { repeat: [5.5, 5.5], aniso: 16 }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.5, 1.5], hasMetal: true, aniso: 16 }),
    loadPBRSet(THREE, 'tree_bark__bark_brown_02', 'bark_brown_02', { repeat: [1.8, 3.2], aniso: 16 }),
    loadImg('/ep/assets/look_light/textures/grass_meadow__leafy_grass/leafy_grass_diffuse_1k.jpg'),
    loadImg('/ep/assets/look_light/textures/stone_cobble__rock_wall_13/rock_wall_13_diffuse_1k.jpg'),
  ]);

  const woodSet = tagPBRSet(woodSetRaw, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks');
  const stoneSet = tagPBRSet(stoneSetRaw, 'stone_cobble__rock_wall_13', 'rock_wall_13');
  const brickSet = tagPBRSet(brickSetRaw, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall');
  const grassSet = tagPBRSet(grassSetRaw, 'grass_meadow__leafy_grass', 'leafy_grass');
  const dirtSet = tagPBRSet(dirtSetRaw, 'dirt_road__gravelly_sand', 'gravelly_sand');
  const metalSet = tagPBRSet(metalSetRaw, 'metal_brass__metal_plate', 'metal_plate', true);
  const barkSet = tagPBRSet(barkSetRaw, 'tree_bark__bark_brown_02', 'bark_brown_02');

  const hdrInfo = await bindLocalHDRSkyAndEnv(renderer, scene, '/ep/assets/look_light/hdris/lonely_road_afternoon_puresky_1k.hdr', 0.45);
  scene.fog = new THREE.Fog('#e4e6d8', 18, 58);

  const ironRn = cloneTagged(metalSet, 1.4, 1.4);
  const ironMat = new THREE.MeshStandardMaterial({
    roughnessMap: ironRn.roughnessMap, normalMap: ironRn.normalMap, normalScale: new THREE.Vector2(0.14, 0.14),
    color: new THREE.Color('#74706e'), metalness: 0.44, roughness: 0.62, envMapIntensity: 0.36,
  });

  // Seamless velvety continuous sunlit meadow floor (LOCKED from v4)
  const turfMap = makeSeamlessMeadowTurfTex(grassImg);
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 160),
    new THREE.MeshStandardMaterial({
      map: turfMap,
      normalMap: grassSet.normalMap, normalScale: new THREE.Vector2(0.24, 0.24),
      roughnessMap: grassSet.roughnessMap, roughness: 0.94,
      color: new THREE.Color('#cad8a4'), envMapIntensity: 0.14,
    })
  );
  meadow.rotation.x = -Math.PI / 2; meadow.position.set(0, -0.015, -24); meadow.receiveShadow = true; scene.add(meadow);

  const dappleOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 36),
    new THREE.MeshBasicMaterial({ map: makeMacroSunDappleTex(), transparent: true, opacity: 0.38, depthWrite: false })
  );
  dappleOverlay.rotation.x = -Math.PI / 2; dappleOverlay.position.set(0, -0.008, -2); scene.add(dappleOverlay);

  const roadAlphaC = document.createElement('canvas'); roadAlphaC.width = 64; roadAlphaC.height = 256; const rag = roadAlphaC.getContext('2d');
  const rgr = rag.createLinearGradient(0, 0, 0, 256);
  rgr.addColorStop(0.0, 'rgba(255,255,255,0)'); rgr.addColorStop(0.18, 'rgba(255,255,255,0.72)');
  rgr.addColorStop(0.82, 'rgba(255,255,255,0.78)'); rgr.addColorStop(1.0, 'rgba(255,255,255,0)');
  rag.fillStyle = rgr; rag.fillRect(0, 0, 64, 256);
  const roadStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 5.2),
    new THREE.MeshStandardMaterial({
      ...cloneTagged(dirtSet, 16.0, 2.2),
      alphaMap: new THREE.CanvasTexture(roadAlphaC), transparent: true,
      color: new THREE.Color('#c6aa84'), roughness: 0.94, normalScale: new THREE.Vector2(0.52, 0.52), envMapIntensity: 0.14,
    })
  );
  roadStrip.rotation.x = -Math.PI / 2; roadStrip.position.set(0, -0.003, -6.9); roadStrip.rotation.z = 0.02; roadStrip.receiveShadow = true; scene.add(roadStrip);

  const fWood = new THREE.MeshStandardMaterial({ ...cloneTagged(woodSet, 4.0, 0.6), color: '#b69474', roughness: 0.88, normalScale: new THREE.Vector2(0.58, 0.58), envMapIntensity: 0.16 });
  for (let x = -18; x <= 18; x += 2.6) {
    const p = new THREE.Mesh(bevelBoxGeo(THREE, 0.14, 1.05, 0.14, 0.015, 1), fWood);
    p.position.set(x, 0.52, -4.4); p.castShadow = true; scene.add(p);
    addContactAOLocal(THREE, scene, x, 0.008, -4.4, 0.45, 0.35, 0.30);
  }
  for (const ry of [0.46, 0.86]) {
    const r = new THREE.Mesh(bevelBoxGeo(THREE, 38, 0.09, 0.07, 0.01, 1), fWood);
    r.position.set(0, ry, -4.4); r.castShadow = true; scene.add(r);
  }

  // ==================== HERO 1904 WATER WELL — REAL 3D DRESSED STONE COURSES! ====================
  const wx = 0.22, wz = 0.0;
  const wellG = new THREE.Group(); wellG.position.set(wx, 0, wz);

  const dressedGrainTex = makeDressedStoneGrainTex(stoneImg);
  const stoneRn = cloneTagged(stoneSet, 0.55, 0.35);
  const dressedStoneMat = new THREE.MeshStandardMaterial({
    map: dressedGrainTex,
    normalMap: stoneRn.normalMap, normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: stoneRn.roughnessMap, roughness: 0.90,
    color: new THREE.Color('#ffffff'), // tinted subtly per block via instanceColor!
    emissive: new THREE.Color('#3b3226'), emissiveIntensity: 0.08, envMapIntensity: 0.15,
  });
  const capstoneMat = new THREE.MeshStandardMaterial({
    map: dressedGrainTex,
    normalMap: stoneRn.normalMap, normalScale: new THREE.Vector2(0.34, 0.34),
    roughnessMap: stoneRn.roughnessMap, roughness: 0.88,
    color: new THREE.Color('#ebe0cc'),
    emissive: new THREE.Color('#3e3529'), emissiveIntensity: 0.08, envMapIntensity: 0.16,
  });

  const postWoodMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 1.4, 2.2),
    color: new THREE.Color('#c8a280'), roughness: 0.86, normalScale: new THREE.Vector2(0.68, 0.68),
    emissive: new THREE.Color('#34261c'), emissiveIntensity: 0.07, envMapIntensity: 0.18,
  });
  const shingleWoodMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 2.8, 1.8),
    color: new THREE.Color('#be9674'), roughness: 0.88, normalScale: new THREE.Vector2(0.62, 0.62),
    emissive: new THREE.Color('#30241a'), emissiveIntensity: 0.07, envMapIntensity: 0.16,
  });
  const bucketWoodMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(woodSet, 2.4, 1.2),
    color: new THREE.Color('#cca682'), roughness: 0.84, normalScale: new THREE.Vector2(0.60, 0.60),
    emissive: new THREE.Color('#34261c'), emissiveIntensity: 0.06, envMapIntensity: 0.18,
  });

  // Grounded deep soft contact AO skirt where masonry meets continuous meadow grass!
  addContactAOLocal(THREE, wellG, 0, 0.010, 0, 2.22, 1.94, 0.74);
  addContactAOLocal(THREE, wellG, 0, 0.013, 0, 1.40, 1.30, 0.58);

  // Inner damp well shaft core + recessed sandy-lime mortar drum behind the 3D stone courses
  const innerCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.66, 0.90, 28, 1, true),
    new THREE.MeshStandardMaterial({
      ...cloneTagged(brickSet, 6.2, 1.6), color: '#6e6456', roughness: 0.94,
      normalScale: new THREE.Vector2(0.42, 0.42), side: THREE.BackSide, envMapIntensity: 0.10,
    })
  );
  innerCore.position.y = 0.45; wellG.add(innerCore);

  const mortarDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.878, 0.886, 0.89, 32, 1, true),
    new THREE.MeshStandardMaterial({
      map: makeMortarBedTex(),
      normalMap: cloneTagged(brickSet, 7.0, 2.0).normalMap, normalScale: new THREE.Vector2(0.28, 0.28),
      color: '#cec3ae', roughness: 0.96, envMapIntensity: 0.12,
    })
  );
  mortarDrum.position.y = 0.445; mortarDrum.receiveShadow = true; wellG.add(mortarDrum);

  // 5 staggered running-bond courses of real beveled 3D dressed sandstone blocks (NO wallpaper stretch!)
  const stonePalette = [
    new THREE.Color('#e6d7be'), new THREE.Color('#dccab0'), new THREE.Color('#d2bf9f'),
    new THREE.Color('#ebdcca'), new THREE.Color('#cab698'), new THREE.Color('#dcd0bc'),
    new THREE.Color('#d8c4a6'), new THREE.Color('#e2d2b8'),
  ];
  const blockGeo = bevelBoxGeo(THREE, 0.284, 0.160, 0.145, 0.022, 2);
  const rngS = mulberry32(19049);
  const stones = [];
  const nPerCourse = 18;
  for (let row = 0; row < 5; row++) {
    const cy = 0.082 + row * 0.174;
    const halfOff = (row % 2 === 1) ? (Math.PI / nPerCourse) : 0;
    for (let i = 0; i < nPerCourse; i++) {
      const a = (i / nPerCourse) * Math.PI * 2 + halfOff + (rngS() - 0.5) * 0.018;
      const rad = 0.848 + (rngS() - 0.5) * 0.016;
      const m = new THREE.Matrix4();
      const pos = new THREE.Vector3(Math.cos(a) * rad, cy + (rngS() - 0.5) * 0.008, Math.sin(a) * rad);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rngS() - 0.5) * 0.025, -a + Math.PI / 2, (rngS() - 0.5) * 0.025));
      const sc = new THREE.Vector3(0.95 + rngS() * 0.11, 0.96 + rngS() * 0.08, 0.94 + rngS() * 0.18);
      m.compose(pos, q, sc);
      // Slight warm bottom-to-top weather gradient (cooler/damper base near grass, sun-warmed upper courses)
      const col = stonePalette[Math.floor(rngS() * stonePalette.length)].clone();
      const dampShade = row === 0 ? 0.84 : (row === 1 ? 0.92 : 1.0);
      col.multiplyScalar(dampShade);
      stones.push({ m, c: col });
    }
  }
  const stoneIM = new THREE.InstancedMesh(blockGeo, dressedStoneMat, stones.length);
  stoneIM.castShadow = true; stoneIM.receiveShadow = true;
  stones.forEach((s, idx) => { stoneIM.setMatrixAt(idx, s.m); stoneIM.setColorAt(idx, s.c); });
  stoneIM.instanceMatrix.needsUpdate = true; if (stoneIM.instanceColor) stoneIM.instanceColor.needsUpdate = true;
  wellG.add(stoneIM);

  // Subtle top lip mortar bed directly beneath coping stones
  const lipRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.90, 32),
    new THREE.MeshStandardMaterial({ color: '#c4b8a2', roughness: 0.94, envMapIntensity: 0.12 })
  );
  lipRing.rotation.x = -Math.PI / 2; lipRing.position.y = 0.875; wellG.add(lipRing);

  // Refined 18-block circular coping rim (subtle per-block warmth variation, flush onto Course 5!)
  const rngR = mulberry32(309);
  const capGeo = bevelBoxGeo(THREE, 0.294, 0.132, 0.305, 0.028, 2);
  const capIM = new THREE.InstancedMesh(capGeo, dressedStoneMat, 18);
  capIM.castShadow = true; capIM.receiveShadow = true;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const pos = new THREE.Vector3(Math.cos(a) * 0.785, 0.935 + (rngR() - 0.5) * 0.008, Math.sin(a) * 0.785);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, (rngR() - 0.5) * 0.015));
    const sc = new THREE.Vector3(0.98 + rngR() * 0.06, 0.97 + rngR() * 0.06, 1.0);
    const m = new THREE.Matrix4().compose(pos, q, sc);
    const col = stonePalette[(i * 3 + Math.floor(rngR() * 3)) % stonePalette.length].clone().multiplyScalar(1.03);
    capIM.setMatrixAt(i, m); capIM.setColorAt(i, col);
  }
  capIM.instanceMatrix.needsUpdate = true; if (capIM.instanceColor) capIM.instanceColor.needsUpdate = true;
  wellG.add(capIM);

  const waterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 24),
    new THREE.MeshPhysicalMaterial({ color: '#2b5260', roughness: 0.20, clearcoat: 0.55, reflectivity: 0.65, envMapIntensity: 0.62 })
  );
  waterDisc.rotation.x = -Math.PI / 2; waterDisc.position.y = 0.34; wellG.add(waterDisc);

  for (const sx of [-0.94, 0.94]) {
    const plinth = new THREE.Mesh(bevelBoxGeo(THREE, 0.42, 0.18, 0.42, 0.03, 2), capstoneMat);
    plinth.position.set(sx, 0.09, 0); plinth.castShadow = true; plinth.receiveShadow = true; wellG.add(plinth);
    const post = new THREE.Mesh(bevelBoxGeo(THREE, 0.175, 2.24, 0.175, 0.022, 1), postWoodMat);
    post.position.set(sx, 1.24, 0); post.castShadow = true; post.receiveShadow = true; wellG.add(post);
    const collar = new THREE.Mesh(bevelBoxGeo(THREE, 0.20, 0.09, 0.20, 0.008, 1), ironMat);
    collar.position.set(sx, 1.88, 0); wellG.add(collar);
    const brace = new THREE.Mesh(bevelBoxGeo(THREE, 0.095, 0.56, 0.095, 0.015, 1), postWoodMat);
    brace.position.set(sx * 0.80, 2.16, 0); brace.rotation.z = sx > 0 ? 0.78 : -0.78; brace.castShadow = true; wellG.add(brace);
  }

  const roofY = 2.66;
  const ridge = new THREE.Mesh(bevelBoxGeo(THREE, 2.62, 0.14, 0.15, 0.02, 1), postWoodMat);
  ridge.position.set(0, roofY + 0.34, 0); ridge.castShadow = true; wellG.add(ridge);
  for (const s of [-1, 1]) {
    const deck = new THREE.Mesh(bevelBoxGeo(THREE, 2.52, 0.06, 1.22, 0.012, 1), shingleWoodMat);
    deck.position.set(0, roofY + 0.01, s * 0.48); deck.rotation.x = s * 0.58; deck.castShadow = true; deck.receiveShadow = true; wellG.add(deck);
    for (let tier = 0; tier < 4; tier++) {
      const f = tier / 3;
      const sh = new THREE.Mesh(bevelBoxGeo(THREE, 2.58, 0.055, 0.34, 0.010, 1), tier % 2 ? postWoodMat : shingleWoodMat);
      sh.position.set(0, roofY + 0.25 - f * 0.52, s * (0.20 + f * 0.72)); sh.rotation.x = s * 0.54; sh.castShadow = true; sh.receiveShadow = true; wellG.add(sh);
    }
    for (let rx = -1.04; rx <= 1.05; rx += 0.52) {
      const raft = new THREE.Mesh(bevelBoxGeo(THREE, 0.075, 0.08, 0.28, 0.01, 1), postWoodMat);
      raft.position.set(rx, roofY - 0.30, s * 0.92); raft.rotation.x = s * 0.58; wellG.add(raft);
    }
    for (let lx = -0.82; lx <= 0.83; lx += 0.41) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 14, Math.PI), postWoodMat);
      ring.position.set(lx, roofY + 0.39, 0); wellG.add(ring);
    }
  }

  const ropeMatRich = new THREE.MeshStandardMaterial({ color: '#d8be8c', roughness: 0.92, envMapIntensity: 0.16 });
  const rollerPivot = new THREE.Group(); rollerPivot.position.set(0, 1.88, 0);
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 1.72, 16), postWoodMat);
  roller.rotation.z = Math.PI / 2; roller.castShadow = true; rollerPivot.add(roller);
  for (let i = -5; i <= 5; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.020, 8, 18), ropeMatRich);
    coil.rotation.y = Math.PI / 2; coil.position.x = i * 0.042; rollerPivot.add(coil);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.28, 10), ironMat);
  axle.rotation.z = Math.PI / 2; axle.position.x = 0.08; rollerPivot.add(axle);
  const crankArm = new THREE.Mesh(bevelBoxGeo(THREE, 0.042, 0.34, 0.042, 0.008, 1), ironMat);
  crankArm.position.set(1.18, -0.15, 0); rollerPivot.add(crankArm);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.20, 10), postWoodMat);
  grip.rotation.z = Math.PI / 2; grip.position.set(1.28, -0.30, 0); rollerPivot.add(grip);
  wellG.add(rollerPivot);

  const pulley = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.020, 8, 16), ironMat);
  pulley.position.set(-0.34, 1.78, 0.12); wellG.add(pulley);
  const pulHanger = new THREE.Mesh(bevelBoxGeo(THREE, 0.035, 0.22, 0.035, 0.006, 1), ironMat);
  pulHanger.position.set(-0.34, 1.88, 0.12); wellG.add(pulHanger);

  const bucketG = new THREE.Group();
  const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.140, 0.36, 16), bucketWoodMat);
  bBody.castShadow = true; bBody.receiveShadow = true; bucketG.add(bBody);
  for (const [hy, hr] of [[-0.10, 0.156], [0.09, 0.178]]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(hr, 0.015, 8, 22), ironMat);
    hoop.rotation.x = Math.PI / 2; hoop.position.y = hy; bucketG.add(hoop);
  }
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.013, 8, 22, Math.PI), ironMat);
  bail.position.y = 0.155; bucketG.add(bail);
  const bWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.165, 18),
    new THREE.MeshPhysicalMaterial({ color: '#467d90', roughness: 0.18, clearcoat: 0.55, reflectivity: 0.70, envMapIntensity: 0.65 })
  );
  bWater.rotation.x = -Math.PI / 2; bWater.position.y = 0.155; bucketG.add(bWater);
  bucketG.position.set(-0.02, 0.56, 0.12);
  wellG.add(bucketG);

  const dropGeo = new THREE.SphereGeometry(0.015, 7, 6);
  const dropMat = new THREE.MeshPhysicalMaterial({ color: '#cdebf6', roughness: 0.14, clearcoat: 0.65, transparent: true, opacity: 0.76, envMapIntensity: 0.70 });
  const droplets = [];
  for (let i = 0; i < 8; i++) {
    const d = new THREE.Mesh(dropGeo, dropMat); d.scale.set(0.85, 1.45, 0.85); wellG.add(d);
    droplets.push({ m: d, ox: Math.sin(i * 2.7) * 0.11, oz: 0.12 + Math.cos(i * 1.9) * 0.09, ph: i / 8 });
  }
  scene.add(wellG);

  const grassInfo = addSeamlessSoftBlades(scene, wx, wz, -1.12, 0.14);

  const makeRopeSeg = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), ropeMatRich); m.castShadow = true; scene.add(m); return m; };
  const ropeVertical = makeRopeSeg();
  const ropePullUpper = makeRopeSeg();
  const ropePullTail = makeRopeSeg();

  const treeSway = buildLushBranchingTrees(scene, [
    [-4.8, 7.6, 1.44, 801],
    [0.8, 10.6, 1.62, 809],
    [5.8, 8.2, 1.48, 819],
    [-8.6, 12.2, 1.56, 827],
    [9.4, 13.0, 1.52, 839],
  ], barkSet);

  addSoftDistantTreeline(scene);

  const key = new THREE.DirectionalLight('#ffe4b6', 3.68);
  key.position.set(-10.5, 7.2, 4.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00045; key.shadow.normalBias = 0.025;
  key.shadow.camera.left = -10; key.shadow.camera.right = 10; key.shadow.camera.top = 10; key.shadow.camera.bottom = -8;
  scene.add(key);

  const hemi = new THREE.HemisphereLight('#c8e2f8', '#b8be86', 1.04); scene.add(hemi);
  const rim = new THREE.DirectionalLight('#ffe4b4', 0.62); rim.position.set(9.0, 4.6, -6.5); scene.add(rim);
  const grassBounce = new THREE.DirectionalLight('#d0dc9c', 0.44); grassBounce.position.set(-2.5, -4.0, 5.5); scene.add(grassBounce);

  return {
    wellG, wx, wz, rollerPivot, bucketG, droplets,
    ropeVertical, ropePullUpper, ropePullTail,
    pulleyWorld: new THREE.Vector3(wx - 0.34, 1.78, wz + 0.12),
    rollerWorld: new THREE.Vector3(wx - 0.02, 1.88, wz + 0.12),
    treeSway, tuftInstances: grassInfo.tuftInstances, stoneBlocks: stones.length + 18, hdrPath: hdrInfo.hdrPath,
  };
}
