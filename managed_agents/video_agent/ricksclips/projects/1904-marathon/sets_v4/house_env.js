// House-Style v4 Shared Environment & Prop Helpers (`projects/1904-marathon/sets_v4/house_env.js`)
// Enforces MASTER_STYLE_PLAYBOOK.md & GLOBAL_LOOK_PRESET.json:
//   - Layered feathered sunlit sky dome (NO flat opaque oval clouds, NO hard white sun disc!)
//   - Soft radial-gradient Contact AO decals under every prop, wheel, bottle, well, crate, tree, and foot
//   - Soft feathered dust & radiator steam plumes (NO blocky icosahedrons or snowman stacks!)
//   - Fine PBR cinder track derived from real gravelly_sand (NO procedural dots!)
//   - Hero stone-and-timber water well (rafter tails, fascia trim, pebbles, lifted stone fill, AO skirt)
//   - Beveled 1904 touring car (clearcoat paint, brushed brass metal_plate trim, wheel AO decals)
import { bevelBoxGeo, addGrassTufts } from '../sets_v2/materials_v2.js';
import { loadPBRSet, applyPolyHavenHDRI } from '../sets_v3/pbr_assets.js';

export { loadPBRSet, applyPolyHavenHDRI, bevelBoxGeo, addGrassTufts };

export const B2T = p => [p[0], p[2], -p[1]];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cloneTexRepeat(src, rx, ry) {
  const out = {};
  for (const [k, v] of Object.entries(src)) {
    if (v && v.isTexture) {
      const c = v.clone();
      c.repeat.set(rx, ry);
      c.needsUpdate = true;
      out[k] = c;
    }
  }
  return out;
}

let cachedAoTex = null;
function getAoTex(THREE) {
  if (cachedAoTex) return cachedAoTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
  gr.addColorStop(0.0, 'rgba(22,14,16,0.92)');
  gr.addColorStop(0.45, 'rgba(26,18,20,0.48)');
  gr.addColorStop(0.80, 'rgba(28,20,22,0.12)');
  gr.addColorStop(1.0, 'rgba(28,20,22,0.0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  cachedAoTex = new THREE.CanvasTexture(c);
  return cachedAoTex;
}

export function addContactAO(THREE, scene, posB, rx, ry, opacity = 0.30, yaw = 0) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, ry * 2),
    new THREE.MeshBasicMaterial({ map: getAoTex(THREE), transparent: true, opacity, depthWrite: false })
  );
  m.rotation.order = 'YXZ';
  m.rotation.set(-Math.PI / 2, yaw, 0);
  m.position.set(posB[0], posB[2] + 0.008, -posB[1]);
  scene.add(m);
  return m;
}

export function addContactAOLocal(THREE, group, lx, ly, lz, rx, rz, opacity = 0.30) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: getAoTex(THREE), transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(lx, ly, lz);
  group.add(m);
  return m;
}

let cachedPuffTex = null;
function getSoftPuffTex(THREE) {
  if (cachedPuffTex) return cachedPuffTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  // Organic soft feathered multi-lobe puff (zero hard edges!)
  const lobes = [
    [128, 134, 92, 0.36], [96, 126, 68, 0.30], [162, 128, 66, 0.28],
    [126, 102, 62, 0.32], [110, 152, 56, 0.20], [148, 150, 52, 0.18],
  ];
  for (const [x, y, r, a] of lobes) {
    const gr = g.createRadialGradient(x, y, r * 0.08, x, y, r);
    gr.addColorStop(0.0, `rgba(255,250,242,${a})`);
    gr.addColorStop(0.45, `rgba(242,232,216,${a * 0.65})`);
    gr.addColorStop(0.80, `rgba(218,204,182,${a * 0.20})`);
    gr.addColorStop(1.0, 'rgba(210,196,174,0.0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
  cachedPuffTex = new THREE.CanvasTexture(c);
  cachedPuffTex.colorSpace = THREE.SRGBColorSpace;
  return cachedPuffTex;
}

export function addSoftDustPlume(THREE, scene, puffs, tintHex = '#e6cfb0') {
  const tex = getSoftPuffTex(THREE);
  for (const [x, y, z, sx, sy, op = 0.34, rot = 0] of puffs) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sy),
      new THREE.MeshBasicMaterial({ map: tex, color: tintHex, transparent: true, opacity: op, depthWrite: false, fog: true })
    );
    m.position.set(x, z, -y);
    m.rotation.z = rot;
    scene.add(m);
  }
}

export function addSoftSteamPlume(THREE, group, originLocal = [1.1, 1.55, 0], seed = 7) {
  const rng = mulberry32(seed);
  const tex = getSoftPuffTex(THREE);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const sc = 0.52 + t * 0.92;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: i < 3 ? '#f4ede2' : '#fcf8f0',
      transparent: true,
      opacity: Math.max(0.08, 0.52 * (1 - t * 0.68)),
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(sc * 1.1, sc * 0.85), mat);
    p.position.set(
      originLocal[0] + (rng() - 0.5) * 0.24 - t * 0.42,
      originLocal[1] + t * 1.48,
      originLocal[2] + (rng() - 0.5) * 0.20
    );
    p.rotation.z = rng() * Math.PI * 2;
    group.add(p);
  }
}

// Layered feathered sunlit sky dome — matches lonely_road_afternoon_puresky_1k.hdr, zero flat oval billboards!
export function addHitQualitySky(THREE, scene, {
  mood = 'afternoon',
  seed = 17,
} = {}) {
  const rng = mulberry32(seed);
  const pal = mood === 'golden_dusk'
    ? { top: '#4a5574', upper: '#7e7688', mid: '#c89b78', hor: '#f5cfa0', haze: '#e8bd8a', sunCol: '255,232,188', sunU: 0.42, sunV: 0.56, cLit: '255,240,214', cShade: '164,132,124' }
    : mood === 'orchard'
    ? { top: '#3f73a8', upper: '#6e9ac4', mid: '#aac6de', hor: '#ede0c6', haze: '#dfd5b8', sunCol: '255,244,214', sunU: 0.36, sunV: 0.44, cLit: '255,252,244', cShade: '166,174,186' }
    : { top: '#3d70a6', upper: '#6d98c2', mid: '#a8c3dc', hor: '#eddfc4', haze: '#dfcbad', sunCol: '255,242,210', sunU: 0.38, sunV: 0.45, cLit: '255,252,244', cShade: '164,170,182' };

  const W = 2048, H = 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');

  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0.00, pal.top);
  gr.addColorStop(0.24, pal.upper);
  gr.addColorStop(0.42, pal.mid);
  gr.addColorStop(0.51, pal.hor);
  gr.addColorStop(0.62, pal.haze);
  gr.addColorStop(1.00, pal.haze);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);

  // Soft wide atmospheric sunlit glow (NO hard white circle disc!)
  const sx = pal.sunU * W, sy = (0.34 + (pal.sunV - 0.5) * 0.25) * H;
  const sunGlow = g.createRadialGradient(sx, sy, 4, sx, sy, 290);
  sunGlow.addColorStop(0.00, `rgba(${pal.sunCol},0.85)`);
  sunGlow.addColorStop(0.14, `rgba(${pal.sunCol},0.48)`);
  sunGlow.addColorStop(0.45, `rgba(${pal.sunCol},0.16)`);
  sunGlow.addColorStop(1.00, `rgba(${pal.sunCol},0.0)`);
  g.fillStyle = sunGlow; g.fillRect(0, 0, W, H);

  // Subtle high-altitude horizontal cirrus streaks
  for (let i = 0; i < 24; i++) {
    const cx = rng() * W, cy = (0.14 + rng() * 0.28) * H;
    const rw = 90 + rng() * 240, rh = 7 + rng() * 14;
    const sg = g.createRadialGradient(cx, cy, 4, cx, cy, rw);
    sg.addColorStop(0, `rgba(${pal.cLit},0.22)`);
    sg.addColorStop(0.6, `rgba(${pal.cLit},0.08)`);
    sg.addColorStop(1, `rgba(${pal.cLit},0.0)`);
    g.save(); g.translate(cx, cy); g.scale(1, rh / rw);
    g.fillStyle = sg; g.beginPath(); g.arc(0, 0, rw, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // Layered soft cumulus cloud banks lowered to v = 0.39..0.46 (clearly visible in 9:16 framing!)
  const bankCount = 12;
  for (let b = 0; b < bankCount; b++) {
    const bx = ((b + 0.32 + (rng() - 0.5) * 0.45) / bankCount) * W;
    const by = (0.39 + rng() * 0.07) * H;
    const scale = 0.78 + rng() * 0.90;
    const puffs = 7 + Math.floor(rng() * 5);

    // Warm-grey flat soft underside pass
    for (let p = 0; p < puffs; p++) {
      const px = bx + (p - puffs / 2) * 34 * scale + (rng() - 0.5) * 20;
      const py = by + 13 * scale + (rng() - 0.5) * 10;
      const r = (38 + rng() * 34) * scale;
      const cg = g.createRadialGradient(px, py, r * 0.1, px, py, r);
      cg.addColorStop(0, `rgba(${pal.cShade},0.58)`);
      cg.addColorStop(0.65, `rgba(${pal.cShade},0.28)`);
      cg.addColorStop(1, `rgba(${pal.cShade},0.0)`);
      g.save(); g.translate(px, py); g.scale(1.38, 0.56);
      g.fillStyle = cg; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.restore();
    }
    // Sunlit soft cream upper billowing pass
    for (let p = 0; p < puffs; p++) {
      const px = bx + (p - puffs / 2) * 32 * scale + (rng() - 0.5) * 16;
      const hump = Math.sin((p / Math.max(1, puffs - 1)) * Math.PI);
      const py = by - hump * 30 * scale + (rng() - 0.5) * 10;
      const r = (36 + hump * 34 + rng() * 20) * scale;
      const cg = g.createRadialGradient(px - r * 0.18, py - r * 0.18, r * 0.08, px, py, r);
      cg.addColorStop(0, `rgba(${pal.cLit},0.94)`);
      cg.addColorStop(0.55, `rgba(${pal.cLit},0.52)`);
      cg.addColorStop(1, `rgba(${pal.cLit},0.0)`);
      g.save(); g.translate(px, py); g.scale(1.22, 0.78);
      g.fillStyle = cg; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }

  // Soft horizon atmospheric wash so far clouds & hills melt gently
  const haz = g.createLinearGradient(0, H * 0.44, 0, H * 0.54);
  haz.addColorStop(0, 'rgba(232,216,192,0.0)');
  haz.addColorStop(1, 'rgba(232,216,192,0.55)');
  g.fillStyle = haz; g.fillRect(0, H * 0.44, W, H * 0.12);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(140, 48, 28),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  dome.rotation.y = Math.PI * 0.65; // put sun glow behind front-left sky!
  scene.add(dome);
  scene.background = new THREE.Color(pal.haze);
  return tex;
}

// Fine PBR terracotta cinder track using real gravelly_sand normal/rough/diffuse (ZERO procedural dots!)
export function makeFineCinderTrackMat(THREE, gravellySet, repeat = [5, 10]) {
  const cloned = cloneTexRepeat(gravellySet, repeat[0], repeat[1]);
  return new THREE.MeshStandardMaterial({
    ...cloned,
    color: new THREE.Color('#c88d6b'), // warm desaturated terracotta cinder
    roughness: 0.94,
    normalScale: new THREE.Vector2(0.75, 0.75),
    envMapIntensity: 0.24,
  });
}

export function buildClusteredTreeV4(THREE, scene, pos, s, barkSet, { apples = false, seed = 101 } = {}) {
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(barkSet, 1.4, 2.2),
    color: new THREE.Color('#d2c5b6'),
    roughness: 0.94,
    normalScale: new THREE.Vector2(1.15, 1.15),
    envMapIntensity: 0.34,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * s, 0.35 * s, 2.9 * s, 12), trunkMat);
  trunk.position.set(0, 1.45 * s, 0);
  trunk.rotation.z = (rng() - 0.5) * 0.12;
  trunk.castShadow = true; trunk.receiveShadow = true; g.add(trunk);

  // Subtle flaring roots into the ground + AO skirt
  addContactAOLocal(THREE, g, 0, 0.015, 0, 0.92 * s, 0.92 * s, 0.34);

  for (let i = 0; i < 3; i++) {
    const ang = i * 2.1 + rng() * 0.4;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.16 * s, 1.42 * s, 8), trunkMat);
    br.position.set(Math.cos(ang) * 0.46 * s, 2.6 * s, Math.sin(ang) * 0.46 * s);
    br.rotation.set(Math.sin(ang) * 0.62, 0, -Math.cos(ang) * 0.62);
    br.castShadow = true; g.add(br);
  }

  const leafPalette = ['#4b6637', '#5a753f', '#6b8549', '#779053'];
  const leafMats = leafPalette.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.90, envMapIntensity: 0.25 }));
  const appleMat = new THREE.MeshStandardMaterial({ color: '#a83c30', roughness: 0.48, envMapIntensity: 0.35 });
  // Helper builds irregular multi-lobe tufted geometry so canopies never read as uniform icosahedrons
  const makeLeafTuftGeo = (r, tSeed) => {
    const geo = new THREE.IcosahedronGeometry(r, 1);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const vx = pos.getX(k), vy = pos.getY(k), vz = pos.getZ(k);
      const n = 0.80 + 0.36 * Math.sin(vx * 4.3 + tSeed) * Math.cos(vz * 3.9 - tSeed * 0.7) + 0.14 * Math.sin(vy * 5.2 + tSeed * 1.3);
      pos.setXYZ(k, vx * n, vy * (n * 0.86), vz * n);
    }
    geo.computeVertexNormals();
    return geo;
  };
  for (let i = 0; i < 20; i++) {
    const tier = i < 12 ? 0 : (i < 17 ? 1 : 2);
    const a = (i / (tier === 0 ? 12 : tier === 1 ? 5 : 3)) * Math.PI * 2 + rng() * 0.45 + tier * 0.6;
    const rad = (tier === 0 ? 0.65 + rng() * 1.08 : tier === 1 ? 0.40 + rng() * 0.72 : 0.18 + rng() * 0.36) * s;
    const h = (tier === 0 ? 2.55 + rng() * 0.95 : tier === 1 ? 3.35 + rng() * 0.75 : 4.05 + rng() * 0.50) * s;
    const tuftR = (tier === 0 ? 0.54 : tier === 1 ? 0.48 : 0.40) * (0.85 + rng() * 0.35) * s;
    const puff = new THREE.Mesh(makeLeafTuftGeo(tuftR, seed * 0.1 + i * 1.7), leafMats[(i + tier) % leafMats.length]);
    puff.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad);
    puff.scale.set(1.05 + rng() * 0.32, 0.72 + rng() * 0.24, 0.88 + rng() * 0.28);
    puff.rotation.set((rng() - 0.5) * 0.45, rng() * Math.PI * 2, (rng() - 0.5) * 0.35);
    puff.castShadow = true; puff.receiveShadow = true; g.add(puff);
    if (tier === 0 && i % 2 === 0) {
      // Small outer leaf sprig breaking outer silhouette edge
      const sprig = new THREE.Mesh(makeLeafTuftGeo(tuftR * 0.52, seed * 0.2 + i * 3.1), leafMats[(i + 2) % leafMats.length]);
      sprig.position.set(Math.cos(a + 0.18) * (rad + tuftR * 0.72), h + (rng() - 0.4) * 0.32 * s, Math.sin(a + 0.18) * (rad + tuftR * 0.72));
      sprig.scale.set(1.25, 0.65, 0.9);
      sprig.castShadow = true; g.add(sprig);
    }
    if (apples && i % 3 === 0) {
      const ap = new THREE.Mesh(new THREE.SphereGeometry(0.085 * s, 10, 8), appleMat);
      ap.position.set(Math.cos(a) * (rad + 0.42 * s), h - 0.28 * s, Math.sin(a) * (rad + 0.42 * s));
      g.add(ap);
    }
  }
  g.position.set(pos[0], pos[2], -pos[1]);
  scene.add(g);
  return g;
}

// Layered irregular ridge hills + distant treeline silhouette card strip (replaces uniform SphereGeometry hills!)
export function addLayeredRidgeHills(THREE, scene, {
  layers = [
    { y: 58, width: 170, height: 8.5, baseZ: -0.9, col: '#848d65', seed: 11, treeline: true },
    { y: 80, width: 220, height: 12.5, baseZ: -1.2, col: '#9aa081', seed: 29, treeline: false },
  ],
} = {}) {
  const makeTreelineTex = (colHex, tSeed) => {
    const rng = mulberry32(tSeed);
    const W = 1024, H = 192;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = colHex;
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 14) {
      const wave = 0.56 + 0.22 * Math.sin(x * 0.017 + tSeed) + 0.14 * Math.sin(x * 0.052 + tSeed * 2.1);
      const canopyBump = (rng() - 0.25) * 0.26;
      const py = H * Math.max(0.14, Math.min(0.86, 1.0 - (wave + canopyBump)));
      g.lineTo(x, py);
    }
    g.lineTo(W, H); g.closePath(); g.fill();
    // Subtle sunlit top crown rim so distant treeline reads softly layered
    const rim = g.createLinearGradient(0, 0, 0, H);
    rim.addColorStop(0.0, 'rgba(246,238,214,0.22)');
    rim.addColorStop(0.45, 'rgba(246,238,214,0.0)');
    rim.addColorStop(1.0, 'rgba(42,48,32,0.18)');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = rim; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    return tex;
  };

  for (const L of layers) {
    const segs = 48;
    const shape = new THREE.Shape();
    shape.moveTo(-L.width / 2, 0);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = -L.width / 2 + t * L.width;
      const edgeFade = Math.sin(t * Math.PI);
      const h = (
        0.52 +
        0.26 * Math.sin(t * Math.PI * 3.1 + L.seed) +
        0.15 * Math.sin(t * Math.PI * 7.3 + L.seed * 1.9) +
        0.09 * Math.cos(t * Math.PI * 13.7 + L.seed * 0.7)
      ) * L.height * (0.35 + 0.65 * edgeFade);
      shape.lineTo(x, Math.max(0.2, h));
    }
    shape.lineTo(L.width / 2, 0);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(L.col), roughness: 0.96, envMapIntensity: 0.18 });
    const ridge = new THREE.Mesh(geo, mat);
    ridge.position.set(0, L.baseZ, -L.y);
    scene.add(ridge);

    if (L.treeline) {
      const tCard = new THREE.Mesh(
        new THREE.PlaneGeometry(L.width * 0.92, L.height * 0.48),
        new THREE.MeshBasicMaterial({ map: makeTreelineTex('#657249', L.seed + 7), transparent: true, opacity: 0.88, depthWrite: false, fog: true })
      );
      tCard.position.set(0, L.baseZ + L.height * 0.24, -(L.y - 4.5));
      scene.add(tCard);
    }
  }
}

// Upgraded hero stone-and-timber water well landmark (rafter tails, fascia trim, pebbles, lifted fill, AO skirt!)
export function buildWaterWellV4(THREE, scene, pos, yaw, { stoneSet, woodSet, metalSet }) {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(stoneSet, 2.8, 1.3),
    color: new THREE.Color('#eae2d5'),
    emissive: new THREE.Color('#3a332a'),
    emissiveIntensity: 0.14, // lifted ambient fill so cobbles read richly even in shade!
    roughness: 0.90,
    normalScale: new THREE.Vector2(1.25, 1.25),
    envMapIntensity: 0.38,
  });
  const copingMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(stoneSet, 3.2, 0.5),
    color: new THREE.Color('#ece4d6'),
    roughness: 0.84,
    normalScale: new THREE.Vector2(0.85, 0.85),
    envMapIntensity: 0.40,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 1.5, 1.0),
    color: new THREE.Color('#efd9bf'),
    roughness: 0.84,
    normalScale: new THREE.Vector2(0.9, 0.9),
    envMapIntensity: 0.38,
  });
  const roofWoodMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 2.4, 1.5),
    color: new THREE.Color('#e2b192'),
    roughness: 0.86,
    normalScale: new THREE.Vector2(0.95, 0.95),
    envMapIntensity: 0.36,
  });
  // Use roughnessMap + normalMap ONLY on well iron & bucket brass bail (skip dark metal_plate diffuse multiply!)
  const wellMetalRn = cloneTexRepeat(metalSet, 1.5, 1.5);
  const ironMat = new THREE.MeshStandardMaterial({
    roughnessMap: wellMetalRn.roughnessMap,
    normalMap: wellMetalRn.normalMap,
    normalScale: new THREE.Vector2(0.40, 0.40),
    color: new THREE.Color('#6f6c78'),
    metalness: 0.56,
    roughness: 0.42,
    emissive: new THREE.Color('#18171c'),
    emissiveIntensity: 0.08,
    envMapIntensity: 0.45,
  });
  const wellBrassRn = cloneTexRepeat(metalSet, 1.2, 1.2);
  const brassMat = new THREE.MeshStandardMaterial({
    roughnessMap: wellBrassRn.roughnessMap,
    normalMap: wellBrassRn.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    color: new THREE.Color('#f0c654'),
    metalness: 0.44,
    roughness: 0.30,
    emissive: new THREE.Color('#4a3204'),
    emissiveIntensity: 0.14,
    envMapIntensity: 0.45,
  });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#bda476', roughness: 0.94, envMapIntensity: 0.25 });

  // Ground dark AO skirt + beveled stone apron ring + scattered cobble pebbles
  addContactAOLocal(THREE, g, 0, 0.012, 0, 1.58, 1.58, 0.36);
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.28, 0.085, 24), copingMat);
  apron.position.y = 0.042; apron.receiveShadow = true; g.add(apron);
  const rng = mulberry32(411);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rng() * 0.25;
    const rad = 1.24 + rng() * 0.42;
    const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05 + rng() * 0.045, 0), copingMat);
    peb.scale.set(1.25, 0.55, 1.0);
    peb.position.set(Math.cos(a) * rad, 0.025, Math.sin(a) * rad);
    peb.castShadow = true; peb.receiveShadow = true; g.add(peb);
  }

  // Masonry stone shaft + beveled stone rim coping blocks
  const wallOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.88, 0.92, 26), stoneMat);
  wallOuter.position.y = 0.48; wallOuter.castShadow = true; wallOuter.receiveShadow = true; g.add(wallOuter);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.118, 12, 28), copingMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.95; rim.castShadow = true; rim.receiveShadow = true; g.add(rim);

  // Subtle radial water mirror inside rim
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 24),
    new THREE.MeshPhysicalMaterial({ color: '#3b626e', roughness: 0.12, metalness: 0.06, clearcoat: 1.0, envMapIntensity: 0.45 })
  );
  water.rotation.x = -Math.PI / 2; water.position.y = 0.915; g.add(water);

  // Twin timber posts + knee braces + top tie beam
  for (const dx of [-0.80, 0.80]) {
    const post = new THREE.Mesh(bevelBoxGeo(THREE, 0.145, 1.66, 0.145, 0.02, 1), woodMat);
    post.position.set(dx, 1.68, 0); post.castShadow = true; g.add(post);
    const brace = new THREE.Mesh(bevelBoxGeo(THREE, 0.09, 0.48, 0.09, 0.015, 1), woodMat);
    brace.position.set(dx * 0.78, 2.28, 0);
    brace.rotation.z = dx > 0 ? 0.78 : -0.78;
    brace.castShadow = true; g.add(brace);
  }
  const ridgeBeam = new THREE.Mesh(bevelBoxGeo(THREE, 2.26, 0.13, 0.13, 0.02, 1), woodMat);
  ridgeBeam.position.set(0, 2.98, 0); ridgeBeam.castShadow = true; g.add(ridgeBeam);

  // Peaked timber gable roof + protruding rafter tails + fascia trim boards
  for (const s of [-1, 1]) {
    const slab = new THREE.Mesh(bevelBoxGeo(THREE, 2.34, 0.085, 1.12, 0.018, 1), roofWoodMat);
    slab.position.set(0, 2.74, s * 0.43); slab.rotation.x = s * 0.56;
    slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
    // Fascia eave trim board along roof edge
    const fascia = new THREE.Mesh(bevelBoxGeo(THREE, 2.36, 0.11, 0.045, 0.008, 1), woodMat);
    fascia.position.set(0, 2.45, s * 0.90); fascia.rotation.x = s * 0.56; fascia.castShadow = true; g.add(fascia);
    // Visible rafter tails sticking out underneath eaves
    for (let rx = -0.92; rx <= 0.93; rx += 0.46) {
      const rafter = new THREE.Mesh(bevelBoxGeo(THREE, 0.065, 0.075, 0.24, 0.01, 1), woodMat);
      rafter.position.set(rx, 2.42, s * 0.86); rafter.rotation.x = s * 0.56; g.add(rafter);
    }
  }
  const gCap = new THREE.Mesh(bevelBoxGeo(THREE, 2.38, 0.11, 0.14, 0.02, 1), ironMat);
  gCap.position.set(0, 3.04, 0); g.add(gCap);

  // Windlass roller + coiled hemp rope + forged iron crank
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.56, 14), woodMat);
  roller.rotation.z = Math.PI / 2; roller.position.set(0, 1.78, 0); roller.castShadow = true; g.add(roller);
  for (let i = -3; i <= 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.018, 8, 16), ropeMat);
    coil.rotation.y = Math.PI / 2; coil.position.set(i * 0.042, 1.78, 0); g.add(coil);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.98, 10), ironMat);
  axle.rotation.z = Math.PI / 2; axle.position.set(0.10, 1.78, 0); g.add(axle);
  const crankArm = new THREE.Mesh(bevelBoxGeo(THREE, 0.04, 0.34, 0.04, 0.008, 1), ironMat);
  crankArm.position.set(1.06, 1.64, 0.02); g.add(crankArm);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.20, 10), woodMat);
  grip.rotation.z = Math.PI / 2; grip.position.set(1.16, 1.50, 0.02); g.add(grip);

  // Hanging rope + metal-hooped wooden water bucket perched over rim
  const vRope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 8), ropeMat);
  vRope.position.set(0.02, 1.48, 0.14); g.add(vRope);
  const makeBucket = () => {
    const b = new THREE.Group();
    const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.132, 0.31, 16), woodMat);
    bBody.castShadow = true; b.add(bBody);
    for (const hy of [-0.08, 0.09]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.152 + hy * 0.09, 0.013, 6, 18), ironMat);
      hoop.rotation.x = Math.PI / 2; hoop.position.y = hy; b.add(hoop);
    }
    const bail = new THREE.Mesh(new THREE.TorusGeometry(0.166, 0.012, 6, 18, Math.PI), brassMat);
    bail.position.y = 0.13; b.add(bail);
    return b;
  };
  const bucket = makeBucket(); bucket.position.set(0.02, 1.15, 0.14); g.add(bucket);

  // Grounded spare bucket with tiny base AO sitting beside apron
  const spare = makeBucket(); spare.position.set(1.16, 0.20, 0.62); g.add(spare);
  addContactAOLocal(THREE, g, 1.16, 0.02, 0.62, 0.24, 0.24, 0.32);

  g.position.set(pos[0], pos[2], -pos[1]);
  g.rotation.y = yaw;
  scene.add(g);
  return g;
}

// Upgraded beveled 1904 touring car (clearcoat satin paint, brushed brass trim, wheel AO decals, soft steam!)
export function buildTouringCarV4(THREE, scene, pos, yaw, bodyCol, { metalSet, woodSet }, { steam = false, hoodOpen = false } = {}) {
  const g = new THREE.Group();
  const bodyM = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(bodyCol),
    roughness: 0.28,
    metalness: 0.18,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.45,
  });
  const darkM = new THREE.MeshStandardMaterial({ color: '#2c2930', roughness: 0.64, envMapIntensity: 0.32 });
  // Use roughnessMap + normalMap from metal_plate WITHOUT dark grey diffuse multiply so brass gleams warm gold!
  const brassM = new THREE.MeshStandardMaterial({
    roughnessMap: cloneTexRepeat(metalSet, 1.5, 1.5).roughnessMap,
    normalMap: cloneTexRepeat(metalSet, 1.5, 1.5).normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: new THREE.Color('#f0c654'),
    metalness: 0.42,
    roughness: 0.32,
    emissive: new THREE.Color('#4a3204'),
    emissiveIntensity: 0.14,
    envMapIntensity: 0.45,
  });
  const spokeM = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 1, 1),
    color: new THREE.Color('#b68456'),
    roughness: 0.78,
  });
  const leatherM = new THREE.MeshStandardMaterial({ color: '#613c26', roughness: 0.76 });

  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, z, -y); mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
  };
  // Ground chassis AO under the car
  addContactAOLocal(THREE, g, 0, 0.014, 0, 1.95, 1.05, 0.38);

  put(bevelBoxGeo(THREE, 3.42, 0.16, 1.38, 0.03, 2), darkM, 0, 0, 0.56);
  for (const sy of [-0.82, 0.82]) put(bevelBoxGeo(THREE, 1.78, 0.06, 0.26, 0.02, 2), darkM, -0.05, sy, 0.48);
  put(bevelBoxGeo(THREE, 1.24, 0.60, 0.90, 0.08, 3), bodyM, 0.96, 0, 0.96);
  put(bevelBoxGeo(THREE, 0.12, 0.68, 0.94, 0.035, 2), brassM, 1.57, 0, 0.96);
  for (let i = -3; i <= 3; i++) put(new THREE.BoxGeometry(0.03, 0.52, 0.03), darkM, 1.635, i * 0.10, 0.96);
  put(new THREE.CylinderGeometry(0.055, 0.065, 0.11, 14), brassM, 1.57, 0, 1.36);
  for (const sy of [-0.52, 0.52]) {
    put(new THREE.CylinderGeometry(0.14, 0.12, 0.20, 16), brassM, 1.64, sy, 0.94, 0, 0, Math.PI / 2);
    put(new THREE.CircleGeometry(0.125, 16), new THREE.MeshBasicMaterial({ color: '#fdf0c4' }), 1.746, sy, 0.94, 0, Math.PI / 2, 0);
  }
  put(bevelBoxGeo(THREE, 1.92, 0.54, 1.36, 0.07, 3), bodyM, -0.62, 0, 0.89);
  put(bevelBoxGeo(THREE, 0.56, 0.46, 1.22, 0.08, 2), leatherM, -0.10, 0, 1.05);
  put(bevelBoxGeo(THREE, 0.24, 0.72, 1.22, 0.08, 2), leatherM, -0.35, 0, 1.20);
  put(bevelBoxGeo(THREE, 0.58, 0.48, 1.24, 0.08, 2), leatherM, -1.16, 0, 1.05);
  put(bevelBoxGeo(THREE, 0.26, 0.80, 1.24, 0.08, 2), leatherM, -1.46, 0, 1.29);
  put(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 10), brassM, 0.24, -0.32, 1.25, 0, 0, 0.45);
  put(new THREE.TorusGeometry(0.19, 0.026, 10, 20), darkM, 0.10, -0.32, 1.54, 0, Math.PI / 2, 0);
  put(new THREE.BoxGeometry(0.04, 0.04, 1.28), brassM, 0.35, 0, 1.62, Math.PI / 2, 0, 0);

  for (const wx of [-1.22, 1.22]) for (const wy of [-0.74, 0.74]) {
    put(new THREE.TorusGeometry(0.42, 0.068, 12, 26), darkM, wx, wy, 0.48);
    put(new THREE.CylinderGeometry(0.095, 0.095, 0.13, 14), brassM, wx, wy, 0.48, Math.PI / 2, 0, 0);
    for (let k = 0; k < 6; k++) put(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 6), spokeM, wx, wy, 0.48, 0, 0, k * Math.PI / 3);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.075, 8, 18, Math.PI * 0.78), darkM);
    arch.scale.set(1, 1, 2.2); arch.position.set(wx, 0.48, -wy); arch.rotation.z = Math.PI * 0.11;
    arch.castShadow = true; g.add(arch);
    addContactAOLocal(THREE, g, wx, 0.018, -wy, 0.36, 0.18, 0.36);
  }
  if (hoodOpen) {
    put(bevelBoxGeo(THREE, 0.72, 0.045, 0.84, 0.015, 2), bodyM, 1.05, 0, 1.50, 0, 0, 0.56);
  }
  if (steam) {
    addSoftSteamPlume(THREE, g, [1.14, 1.54, 0], 19);
  }
  g.position.set(pos[0], pos[2], -pos[1]);
  g.rotation.y = yaw;
  scene.add(g);
  return g;
}
