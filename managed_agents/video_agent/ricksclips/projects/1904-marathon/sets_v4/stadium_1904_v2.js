// Isolated Historical 1904 Francis Field Stadium Set (`projects/1904-marathon/sets_v4/stadium_1904_v2.js`)
// Built for S02 Part 2A — 100% non-destructive (leaves stadium_v4.js, house_env.js, and all read-only assets untouched!).
// Visual upgrades:
//   - Pale sun-baked 1904 dusty dirt/compacted cinder track (muted tan/grey-brown, footprints, gravel breakup — ZERO white lane stripes!)
//   - Dark-stained weathered timber bleachers + rough timber spectator rails on BOTH sides with visible structural bracing
//   - Massive dense cheering 1904 crowd (~400 multi-part stylized 3D-integrated spectators, ZERO peg/block people!)
//   - Organic forked bark trees with layered feathery leaf-cluster canopy cards (ZERO faceted blob icosahedrons!)
//   - Tall weathered perimeter fence, distant utility poles + sagging wires, low multi-band Missouri ridges (ZERO pyramid hill!)
//   - Modest sagging weathered-cream 1904 canvas banner on rope ties (Cinzel/Fraunces, NEVER a giant sterile billboard!)
//   - Muted historical film/photograph palette, raking sun, tuned shadow bias (-0.00045 / 0.025), warm dust haze
import {
  bevelBoxGeo, loadPBRSet, cloneTexRepeat, addContactAO, addContactAOLocal,
  addHitQualitySky, mulberry32,
} from './house_env.js';

const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
let THREE;

function makeDustyTrackTex(baseImg, seed = 41) {
  const rng = mulberry32(seed);
  const W = 1024, H = 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');

  // Pale sun-baked compacted cinder/earth base
  g.fillStyle = '#c4b49a';
  g.fillRect(0, 0, W, H);

  if (baseImg && baseImg.image) {
    g.save();
    g.globalAlpha = 0.28;
    // Tile gently desaturated gravelly_sand detail
    g.filter = 'saturate(0.32) brightness(1.08) contrast(0.92)';
    const pat = g.createPattern(baseImg.image, 'repeat');
    if (pat) { g.fillStyle = pat; g.fillRect(0, 0, W, H); }
    g.restore();
  }

  // Broad irregular dusty patches & worn center stride corridor
  for (let i = 0; i < 65; i++) {
    const x = rng() * W, y = rng() * H;
    const rx = 50 + rng() * 140, ry = 70 + rng() * 190;
    const light = rng() > 0.45;
    const gr = g.createRadialGradient(x, y, 8, x, y, Math.max(rx, ry));
    gr.addColorStop(0, light ? 'rgba(218,206,184,0.22)' : 'rgba(148,132,108,0.18)');
    gr.addColorStop(1, 'rgba(196,180,154,0.0)');
    g.save(); g.translate(x, y); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // Soft darker track edge wear blending into grass shoulders
  const edgeL = g.createLinearGradient(0, 0, 140, 0);
  edgeL.addColorStop(0, 'rgba(128,118,90,0.48)'); edgeL.addColorStop(1, 'rgba(128,118,90,0.0)');
  g.fillStyle = edgeL; g.fillRect(0, 0, 140, H);
  const edgeR = g.createLinearGradient(W, 0, W - 140, 0);
  edgeR.addColorStop(0, 'rgba(128,118,90,0.48)'); edgeR.addColorStop(1, 'rgba(128,118,90,0.0)');
  g.fillStyle = edgeR; g.fillRect(W - 140, 0, 140, H);

  // Fine loose cinder pebbles & tiny shoe scuff / footprint marks (center lane)
  for (let i = 0; i < 4200; i++) {
    const x = rng() * W, y = rng() * H;
    const r = 0.7 + rng() * 2.1;
    g.fillStyle = rng() > 0.5 ? 'rgba(116,102,84,0.28)' : 'rgba(232,222,202,0.26)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 190; i++) {
    const x = 180 + rng() * (W - 360), y = rng() * H;
    g.save(); g.translate(x, y); g.rotate((rng() - 0.5) * 0.35);
    g.fillStyle = 'rgba(122,106,86,0.16)';
    g.beginPath(); g.ellipse(0, 0, 4.5 + rng() * 2.5, 9 + rng() * 4, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3.2);
  tex.anisotropy = 4;
  return tex;
}

// Organic feathered painted leaf-cluster card texture (NO faceted spheres or icosahedrons!)
let cachedLeafTex = null;
function makeLeafClusterTex() {
  if (cachedLeafTex) return cachedLeafTex;
  const rng = mulberry32(317);
  const S = 256;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  for (let i = 0; i < 95; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = Math.pow(rng(), 0.62) * 92;
    const x = S / 2 + Math.cos(ang) * dist;
    const y = S / 2 + Math.sin(ang) * dist * 0.86;
    const rx = 12 + rng() * 18, ry = 8 + rng() * 13;
    const rot = rng() * Math.PI;
    const lum = 188 + Math.round((1 - dist / 100) * 42 + (rng() - 0.5) * 32);
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = `rgb(${lum},${Math.min(255, lum + 8)},${Math.max(120, lum - 26)})`;
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
    // Subtle dark ink-sketch edge on selected outer leaves so trees match the cast visual grammar
    if (dist > 44 && rng() > 0.62) {
      g.strokeStyle = 'rgba(38,44,30,0.42)';
      g.lineWidth = 2.0;
      g.stroke();
    }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedLeafTex = tex;
  return tex;
}

function buildOrganicTree1904(scene, pos, s, barkSet, seed = 201) {
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(barkSet, 1.3, 2.5),
    color: new THREE.Color('#8e7e6c'),
    roughness: 0.94,
    normalScale: new THREE.Vector2(1.1, 1.1),
    envMapIntensity: 0.24,
  });

  // Tapered main trunk with gentle curve + flared root base
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.36 * s, 3.2 * s, 10), trunkMat);
  trunk.position.set(0, 1.58 * s, 0);
  trunk.rotation.z = (rng() - 0.5) * 0.11;
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);
  addContactAOLocal(THREE, g, 0, 0.015, 0, 1.1 * s, 1.1 * s, 0.32);

  // Forked boughs reaching into canopy
  const branchTips = [];
  const nBr = 5;
  for (let i = 0; i < nBr; i++) {
    const a = (i / nBr) * Math.PI * 2 + (rng() - 0.5) * 0.5;
    const len = (1.35 + rng() * 0.75) * s;
    const tilt = 0.45 + rng() * 0.42;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.12 * s, len, 7), trunkMat);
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
  branchTips.push([0, 4.1 * s, 0], [0.4 * s, 3.6 * s, -0.3 * s], [-0.45 * s, 3.4 * s, 0.35 * s]);

  // Layered muted olive/sage/late-summer canopy cards (soft organic silhouette, catches warm sun!)
  const leafTex = makeLeafClusterTex();
  const cols = ['#4d5b3e', '#5c6a49', '#6e7a55', '#7e8660', '#445238'];
  const mats = cols.map(col => new THREE.MeshStandardMaterial({
    map: leafTex, color: new THREE.Color(col),
    alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.92, envMapIntensity: 0.22,
  }));

  for (const [bx, by, bz] of branchTips) {
    const cardsHere = 4 + Math.floor(rng() * 2);
    for (let k = 0; k < cardsHere; k++) {
      const sz = (1.65 + rng() * 1.15) * s;
      const card = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * (0.82 + rng() * 0.24)), mats[(k + Math.floor(rng() * 5)) % mats.length]);
      card.position.set(bx + (rng() - 0.5) * 1.05 * s, by + (rng() - 0.35) * 0.92 * s, bz + (rng() - 0.5) * 1.05 * s);
      card.rotation.set((rng() - 0.5) * 0.72, rng() * Math.PI, (rng() - 0.5) * 0.55);
      card.castShadow = true; card.receiveShadow = true;
      g.add(card);
    }
  }
  g.position.copy(B2T(pos));
  scene.add(g);
  return g;
}

// Modest weathered, sagging muted-cream 1904 canvas banner on dark timber rope poles
function makeWeatheredBannerTex() {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 176;
  const g = c.getContext('2d');
  // Muted unbleached aged canvas
  g.fillStyle = '#ddd0b7'; g.fillRect(0, 0, 1400, 176);

  // Subtle vertical cloth creases & dust gradient toward bottom edge
  for (let x = 0; x < 1400; x += 26) {
    const sh = Math.sin(x * 0.045) * 0.045 + Math.cos(x * 0.017) * 0.03;
    g.fillStyle = sh > 0 ? `rgba(252,246,232,${sh})` : `rgba(82,66,46,${-sh})`;
    g.fillRect(x, 0, 26, 176);
  }
  const dust = g.createLinearGradient(0, 0, 0, 176);
  dust.addColorStop(0.0, 'rgba(92,76,56,0.16)');
  dust.addColorStop(0.2, 'rgba(92,76,56,0.0)');
  dust.addColorStop(0.75, 'rgba(92,76,56,0.0)');
  dust.addColorStop(1.0, 'rgba(84,68,48,0.22)');
  g.fillStyle = dust; g.fillRect(0, 0, 1400, 176);

  // Muted period borders
  g.strokeStyle = 'rgba(116,52,44,0.78)'; g.lineWidth = 7; g.strokeRect(10, 10, 1380, 156);
  g.strokeStyle = 'rgba(54,64,76,0.62)'; g.lineWidth = 3; g.strokeRect(22, 22, 1356, 132);

  g.fillStyle = '#2d241e'; g.textAlign = 'center';
  g.font = '900 54px Cinzel, Fraunces, Georgia, serif';
  g.fillText('1904 OLYMPIC MARATHON', 700, 96);
  g.fillStyle = 'rgba(110,50,42,0.88)';
  g.font = '700 24px Fraunces, Georgia, serif';
  g.fillText('FRANCIS FIELD  ·  ST. LOUIS  ·  AUG. 30', 700, 138);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Low-poly-free smooth stylized face patch texture for foreground Edwardian spectators (matches cast ink aesthetic!)
function makeSpecFaceTex(variant = 0, stache = false) {
  const S = 128;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  g.strokeStyle = '#231f1e'; g.fillStyle = '#231f1e'; g.lineCap = 'round';
  // Soft inked eyes
  const ey = 54;
  g.beginPath(); g.ellipse(46, ey, 4.6, 5.6, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(82, ey, 4.6, 5.6, 0, 0, Math.PI * 2); g.fill();
  // Calm happy / cheering brows
  g.lineWidth = 4.2;
  const bOff = variant % 3 === 0 ? -3 : 0;
  g.beginPath(); g.moveTo(35, 38 + bOff); g.quadraticCurveTo(46, 33 + bOff, 56, 38); g.stroke();
  g.beginPath(); g.moveTo(72, 38); g.quadraticCurveTo(82, 33 + bOff, 93, 38 + bOff); g.stroke();
  // Optional Edwardian moustache
  if (stache) {
    g.fillStyle = '#4e3e33';
    g.beginPath(); g.ellipse(54, 72, 13, 5.2, -0.18, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(74, 72, 13, 5.2, 0.18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#231f1e';
  }
  // Mouth (gentle cheer / warm grin / open oh)
  g.lineWidth = 4.0;
  if (variant % 4 === 0) {
    g.beginPath(); g.ellipse(64, 86, 11, 8, 0, 0, Math.PI * 2); g.fill();
  } else {
    g.beginPath(); g.moveTo(49, 80); g.quadraticCurveTo(64, 94, 79, 80); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Multi-part stylized 3D-integrated Edwardian spectator builder (ZERO flat boxes/pegs/cylinders!)
function buildSpectatorKit() {
  const matCache = new Map();
  const M = (col, r = 0.90) => {
    const k = `${col}_${r}`;
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, envMapIntensity: 0.22 }));
    return matCache.get(k);
  };
  const faceMats = [0, 1, 2, 3].map(v => [false, true].map(st => new THREE.MeshBasicMaterial({
    map: makeSpecFaceTex(v, st), transparent: true, depthWrite: false, alphaTest: 0.05,
  })));
  const handTexMat = M('#d6c6b2', 0.88);
  const inkMat = M('#2b2624', 0.85);
  const woodBand = M('#5f2f2b', 0.88);
  const navyBand = M('#2c3a4c', 0.88);

  // Shared smooth organic geometries (egg heads, rounded tapered coat/dress torsos, curved shoulders, hat brims!)
  const headGeo = new THREE.SphereGeometry(0.148, 12, 10);
  headGeo.scale(1.06, 0.95, 0.96);
  const faceDecalGeo = new THREE.PlaneGeometry(0.24, 0.24);
  const menTorsoGeo = new THREE.CylinderGeometry(0.165, 0.215, 0.56, 10);
  const shoulderGeo = new THREE.SphereGeometry(0.175, 10, 7);
  shoulderGeo.scale(1.25, 0.55, 0.82);
  const dressTorsoGeo = new THREE.CylinderGeometry(0.145, 0.265, 0.62, 10);
  const sleeveUpperGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.30, 7);
  const sleeveLowerGeo = new THREE.CylinderGeometry(0.042, 0.036, 0.26, 7);
  const handGeo = new THREE.SphereGeometry(0.048, 7, 6);
  const collarGeo = new THREE.CylinderGeometry(0.088, 0.112, 0.06, 10);

  // Hat geometries
  const boaterBrimGeo = new THREE.CylinderGeometry(0.235, 0.238, 0.022, 14);
  const boaterCrownGeo = new THREE.CylinderGeometry(0.132, 0.138, 0.095, 12);
  const boaterBandGeo = new THREE.CylinderGeometry(0.141, 0.141, 0.028, 12);
  const bowlerCrownGeo = new THREE.SphereGeometry(0.145, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const bowlerBrimGeo = new THREE.CylinderGeometry(0.205, 0.212, 0.024, 14);
  const flatCapGeo = new THREE.SphereGeometry(0.155, 10, 7);
  flatCapGeo.scale(1.06, 0.38, 1.24);
  const picHatBrimGeo = new THREE.CylinderGeometry(0.29, 0.31, 0.024, 14);
  const picHatCrownGeo = new THREE.SphereGeometry(0.125, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const bunGeo = new THREE.SphereGeometry(0.105, 8, 6);
  const hankyGeo = new THREE.PlaneGeometry(0.18, 0.16);
  const hankyMat = new THREE.MeshBasicMaterial({ color: '#e5ddd0', side: THREE.DoubleSide });

  const MEN_COATS = ['#3d3a3d', '#444c54', '#584b40', '#484e43', '#52494d', '#6e655b', '#9e9584', '#5d544a'];
  const WOMEN_DRESSES = ['#6d5454', '#6d7569', '#776c79', '#8a7e6e', '#58626e', '#928078', '#b8ae9c'];
  const SKINS = ['#dfd3c0', '#d5c7b2', '#cbb79f', '#d9cdba', '#bea890'];
  const STRAW_COLS = ['#c8b78f', '#bfae86', '#cbbba0'];
  const DARK_HATS = ['#343033', '#3d3632', '#394048', '#4d4138'];
  const HAIR_COLS = ['#3c2e24', '#584333', '#2e2724', '#6c5848', '#83766c'];

  function spawn(rng, opts = {}) {
    const isWoman = rng() < 0.38;
    const g = new THREE.Group();
    const scale = 0.92 + rng() * 0.16;
    const coatCol = isWoman
      ? WOMEN_DRESSES[Math.floor(rng() * WOMEN_DRESSES.length)]
      : MEN_COATS[Math.floor(rng() * MEN_COATS.length)];
    const coatMat = M(coatCol, 0.93);
    const shirtMat = M('#d4ccb8', 0.90);
    const skinMat = M(SKINS[Math.floor(rng() * SKINS.length)], 0.88);
    const hairMat = M(HAIR_COLS[Math.floor(rng() * HAIR_COLS.length)], 0.94);

    // Torso + rounded shoulders + collar/lapel shirt triangle
    const torso = new THREE.Mesh(isWoman ? dressTorsoGeo : menTorsoGeo, coatMat);
    torso.position.y = 0.29;
    torso.castShadow = !opts.far; torso.receiveShadow = true;
    g.add(torso);
    const shldr = new THREE.Mesh(shoulderGeo, coatMat);
    shldr.position.y = 0.56; shldr.scale.set(isWoman ? 0.86 : 1.0, 1.0, 1.0);
    g.add(shldr);
    const collar = new THREE.Mesh(collarGeo, shirtMat);
    collar.position.y = 0.61; g.add(collar);

    // Head (warm desaturated egg-oval matching cast family!)
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 0.77;
    if (!opts.far) head.castShadow = true;
    g.add(head);

    // Crisp subtle inked face on foreground & mid-row spectators (faces local +Z toward track!)
    if (opts.detailed) {
      const fMat = faceMats[Math.floor(rng() * 4)][!isWoman && rng() > 0.42 ? 1 : 0];
      const fPlane = new THREE.Mesh(faceDecalGeo, fMat);
      fPlane.position.set(0, 0.765, 0.146);
      g.add(fPlane);
    }

    // Period 1904 hats / hair silhouettes
    const hr = rng();
    if (!isWoman) {
      if (hr < 0.36) {
        // Edwardian straw boater
        const straw = M(STRAW_COLS[Math.floor(rng() * STRAW_COLS.length)], 0.92);
        const brim = new THREE.Mesh(boaterBrimGeo, straw); brim.position.y = 0.865; g.add(brim);
        const crown = new THREE.Mesh(boaterCrownGeo, straw); crown.position.y = 0.915; g.add(crown);
        const band = new THREE.Mesh(boaterBandGeo, rng() > 0.45 ? woodBand : navyBand); band.position.y = 0.886; g.add(band);
      } else if (hr < 0.62) {
        // Rounded bowler hat
        const dm = M(DARK_HATS[Math.floor(rng() * DARK_HATS.length)], 0.90);
        const brim = new THREE.Mesh(bowlerBrimGeo, dm); brim.position.y = 0.855; g.add(brim);
        const cr = new THREE.Mesh(bowlerCrownGeo, dm); cr.position.y = 0.855; cr.scale.set(1.0, 1.05, 1.0); g.add(cr);
      } else if (hr < 0.88) {
        // Flat newsboy cap
        const cm = M(DARK_HATS[Math.floor(rng() * DARK_HATS.length)], 0.94);
        const cap = new THREE.Mesh(flatCapGeo, cm); cap.position.set(0, 0.885, 0.03); cap.rotation.x = 0.14; g.add(cap);
      } else {
        // Hair crown cap
        const hcap = new THREE.Mesh(bowlerCrownGeo, hairMat); hcap.position.y = 0.80; hcap.scale.set(1.04, 0.88, 1.02); g.add(hcap);
      }
    } else {
      if (hr < 0.68) {
        // Wide-brimmed Edwardian picture hat
        const hatMat = M(['#c8bba2', '#6a5955', '#555e59', '#b8a995'][Math.floor(rng() * 4)], 0.92);
        const brim = new THREE.Mesh(picHatBrimGeo, hatMat); brim.position.y = 0.865; brim.rotation.z = (rng() - 0.5) * 0.12; g.add(brim);
        const cr = new THREE.Mesh(picHatCrownGeo, hatMat); cr.position.y = 0.875; g.add(cr);
        const trim = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), M(rng() > 0.5 ? '#966564' : '#ded6c6', 0.92));
        trim.position.set(0.11, 0.895, 0.08); g.add(trim);
      } else {
        // Gibson upswept hair + low bun
        const hcap = new THREE.Mesh(bowlerCrownGeo, hairMat); hcap.position.y = 0.80; hcap.scale.set(1.08, 0.95, 1.08); g.add(hcap);
        const bun = new THREE.Mesh(bunGeo, hairMat); bun.position.set(0, 0.78, -0.14); g.add(bun);
      }
    }

    // Articulated upper/lower arms — leaning on rail OR waving cheerfully / waving handkerchief!
    const poseRoll = rng();
    const animArms = [];
    for (const side of [-1, 1]) {
      const shoulderPiv = new THREE.Group();
      shoulderPiv.position.set(side * 0.215, 0.54, 0.01);
      const uArm = new THREE.Mesh(sleeveUpperGeo, coatMat);
      uArm.position.y = -0.13; shoulderPiv.add(uArm);
      const lArm = new THREE.Mesh(sleeveLowerGeo, opts.far ? coatMat : coatMat);
      lArm.position.set(0, -0.34, 0.05); lArm.rotation.x = -0.45; shoulderPiv.add(lArm);
      const hand = new THREE.Mesh(handGeo, handTexMat);
      hand.position.set(0, -0.46, 0.11); shoulderPiv.add(hand);

      const wavingThis = (poseRoll < 0.42 && side === 1) || (poseRoll < 0.16 && side === -1);
      if (opts.leanRail && !wavingThis) {
        shoulderPiv.rotation.set(-0.92, 0, side * 0.18);
      } else if (wavingThis) {
        shoulderPiv.rotation.set(-2.35 + (rng() - 0.5) * 0.35, 0, side * (0.28 + rng() * 0.22));
        if (rng() < 0.24 && !opts.far) {
          const hk = new THREE.Mesh(hankyGeo, hankyMat);
          hk.position.set(side * 0.03, -0.52, 0.14); hk.rotation.z = rng() * 0.6;
          shoulderPiv.add(hk);
        }
        animArms.push({ piv: shoulderPiv, baseRz: shoulderPiv.rotation.z, side, phase: rng() * Math.PI * 2, spd: 3.6 + rng() * 2.2 });
      } else {
        shoulderPiv.rotation.set(-0.22, 0, side * 0.16);
      }
      g.add(shoulderPiv);
    }

    // Subtle lower skirt/coat edge below torso for grounded rail-side spectators
    if (opts.standing) {
      const legGeo = isWoman
        ? new THREE.CylinderGeometry(0.24, 0.29, 0.52, 10)
        : new THREE.CylinderGeometry(0.16, 0.18, 0.50, 9);
      const lower = new THREE.Mesh(legGeo, isWoman ? coatMat : inkMat);
      lower.position.y = -0.22;
      g.add(lower);
    }

    g.scale.setScalar(scale);
    return { g, animArms };
  }

  return { spawn };
}

export async function build(threeLib, scene) {
  THREE = threeLib;
  const [brickSet, woodSet, grassSet, dirtSet, barkSet] = await Promise.all([
    loadPBRSet(THREE, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall', { repeat: [3.0, 1.3] }),
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [4.5, 0.8] }),
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [20, 18] }),
    loadPBRSet(THREE, 'dirt_road__gravelly_sand', 'gravelly_sand', { repeat: [4, 8] }),
    loadPBRSet(THREE, 'tree_bark__bark_brown_02', 'bark_brown_02', { repeat: [1.3, 2.2] }),
  ]);

  const M = (col, r = 0.88, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m, envMapIntensity: 0.24 });
  const add = (mesh, name, cast = true) => { mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh; };
  const bBox = (name, w, d, h, at, mat, o = {}) => {
    const mesh = new THREE.Mesh(bevelBoxGeo(THREE, w, h, d, o.r ?? 0.02, 1), mat);
    mesh.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rz) mesh.rotation.y = o.rz;
    if (o.rx) mesh.rotation.x = o.rx;
    return add(mesh, name, o.cast ?? true);
  };

  // Muted historical afternoon sky + dust haze (clouds lowered slightly lower so they show richly in 9:16 top frame!)
  const skyTex = addHitQualitySky(THREE, scene, { mood: 'afternoon', seed: 53 });
  // Lower cumulus horizon slightly downward visually via dome tilt/rotation so clouds kiss above trees & pavilion!
  scene.traverse(obj => {
    if (obj.isMesh && obj.material && obj.material.map === skyTex && obj.geometry && obj.geometry.type === 'SphereGeometry') {
      obj.rotation.y = Math.PI * 0.12;
      obj.position.y = -18;
    }
  });
  scene.fog = new THREE.Fog('#d8cbb6', 18, 70);

  // Pale sun-baked 1904 dusty earth/compacted cinder track (ZERO painted lane stripes!)
  const trackTex = makeDustyTrackTex(dirtSet.map, 71);
  const trackMat = new THREE.MeshStandardMaterial({
    map: trackTex,
    normalMap: dirtSet.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: dirtSet.roughnessMap,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.16,
  });
  const track = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 52), trackMat);
  track.rotation.x = -Math.PI / 2;
  track.position.copy(B2T([0, 8, 0]));
  track.receiveShadow = true;
  scene.add(track);

  // Faint hand-dusted chalk start line beneath front row ONLY
  const chalkC = document.createElement('canvas'); chalkC.width = 512; chalkC.height = 64;
  const cg = chalkC.getContext('2d');
  const rngCh = mulberry32(808);
  for (let i = 0; i < 650; i++) {
    const cx = rngCh() * 512, cy = 14 + rngCh() * 36;
    cg.fillStyle = `rgba(232,226,214,${0.12 + rngCh() * 0.28})`;
    cg.beginPath(); cg.ellipse(cx, cy, 4 + rngCh() * 14, 2 + rngCh() * 7, 0, 0, Math.PI * 2); cg.fill();
  }
  const chalk = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 0.24),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(chalkC), transparent: true, opacity: 0.72, depthWrite: false })
  );
  chalk.rotation.x = -Math.PI / 2;
  chalk.position.copy(B2T([0, 0.02, 0.012]));
  scene.add(chalk);

  // Dry muted late-summer grass infield & perimeter ground
  const turfMat = new THREE.MeshStandardMaterial({
    ...grassSet,
    color: new THREE.Color('#9fa07a'),
    roughness: 0.96,
    envMapIntensity: 0.18,
  });
  const turf = new THREE.Mesh(new THREE.PlaneGeometry(180, 140), turfMat);
  turf.rotation.x = -Math.PI / 2;
  turf.position.copy(B2T([0, 26, -0.02]));
  turf.receiveShadow = true;
  scene.add(turf);

  // Subtle shoulder dust pebbles & dry grass clumps along both closer rail edges
  const rngE = mulberry32(551);
  const pebMat = M('#9f927a', 0.94);
  const tuftMat = M('#7d7c58', 0.95);
  for (const side of [-1, 1]) {
    for (let y = -5; y <= 20; y += 0.85) {
      if (rngE() > 0.35) {
        const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.035 + rngE() * 0.04, 0), pebMat);
        peb.scale.set(1.3, 0.45, 1.0);
        peb.position.copy(B2T([side * (3.25 + rngE() * 0.50), y + (rngE() - 0.5) * 0.4, 0.016]));
        scene.add(peb);
      }
      if (rngE() > 0.42) {
        for (let k = 0; k < 3; k++) {
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16 + rngE() * 0.14, 4), tuftMat);
          blade.position.copy(B2T([side * (3.62 + rngE() * 0.25), y + (rngE() - 0.5) * 0.5, 0.08]));
          blade.rotation.set((rngE() - 0.5) * 0.4, 0, (rngE() - 0.5) * 0.5);
          scene.add(blade);
        }
      }
    }
  }

  // Dark-stained weathered timber materials for rough spectator fences, bleachers & bracing
  const timberDark = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 4.5, 0.6),
    color: new THREE.Color('#6a5443'),
    roughness: 0.92,
    normalScale: new THREE.Vector2(0.85, 0.85),
    envMapIntensity: 0.22,
  });
  const timberMid = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 4.0, 0.7),
    color: new THREE.Color('#7f6652'),
    roughness: 0.90,
    normalScale: new THREE.Vector2(0.8, 0.8),
    envMapIntensity: 0.22,
  });
  const timberBrace = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 1.5, 2.2),
    color: new THREE.Color('#574537'),
    roughness: 0.94,
    envMapIntensity: 0.20,
  });

  // Left & Right rough timber spectator fences + 7-row sloped bleachers with visible structural bracing!
  const crowdKit = buildSpectatorKit();
  const rngC = mulberry32(1904);
  const crowdAnim = [];

  for (const side of [-1, 1]) {
    const railX = side * 3.82;
    // Rough timber trackside spectator rail fence framing BOTH sides tightly around the packed runners!
    addContactAO(THREE, scene, [railX, 7.5, 0], 0.36, 14.0, 0.34);
    for (let y = -5.5; y <= 21.5; y += 2.25) {
      bBox(`fence_post_${side}`, 0.13, 0.13, 1.14, [railX + (rngC() - 0.5) * 0.03, y, 0], timberBrace, { r: 0.015 });
    }
    bBox(`fence_top_${side}`, 0.09, 27.4, 0.085, [railX, 8.0, 1.04], timberMid, { r: 0.012 });
    bBox(`fence_mid_${side}`, 0.075, 27.4, 0.07, [railX, 8.0, 0.58], timberDark, { r: 0.012 });

    // Front-row standing crowd packed shoulder-to-shoulder behind both rails!
    for (let row = 0; row < 2; row++) {
      const standX = side * (4.24 + row * 0.50);
      for (let y = -4.2; y <= 19.6; y += 0.56 + (rngC() - 0.5) * 0.10) {
        if (rngC() < 0.06) continue; // rare organic tiny gap
        const { g, animArms } = crowdKit.spawn(rngC, {
          standing: true,
          leanRail: row === 0,
          detailed: y > -4.0 && y < 11.5,
          far: y > 13.0,
        });
        const py = y + (row % 2) * 0.24 + (rngC() - 0.5) * 0.08;
        g.position.copy(B2T([standX + (rngC() - 0.5) * 0.08, py, 0.42]));
        // Face slightly inward and down-track toward the runners!
        g.rotation.y = side === -1 ? Math.PI * 0.52 + (rngC() - 0.5) * 0.34 : -Math.PI * 0.52 + (rngC() - 0.5) * 0.34;
        scene.add(g);
        crowdAnim.push({ g, baseY: g.position.y, phase: rngC() * Math.PI * 2, animArms, cheerAmp: 0.032 + rngC() * 0.036 });
      }
    }

    // 7-tier sloped weathered timber bleachers with visible cross-bracing & posts!
    const bStartX = side * 5.20;
    const bLen = 28.0;
    const bCenterY = 8.4;
    addContactAO(THREE, scene, [side * 7.6, bCenterY, 0], 3.2, 14.5, 0.34);

    // Front modesty apron + structural support columns & diagonal bracing visible at bleacher ends
    bBox(`bl_apron_${side}`, 0.12, bLen, 1.05, [bStartX - side * 0.34, bCenterY, 0], timberBrace, { r: 0.015 });
    for (let y = -5.2; y <= 21.8; y += 3.8) {
      for (let tier = 0; tier < 7; tier += 2) {
        const tx = side * (5.22 + tier * 0.72);
        const tz = 0.70 + tier * 0.44;
        bBox(`bl_post_${side}`, 0.15, 0.15, tz, [tx, y, 0], timberBrace, { r: 0.01 });
      }
      // Diagonal X-brace on end bays for unmistakable historic timber construction
      const brace = new THREE.Mesh(bevelBoxGeo(THREE, 4.6, 0.11, 0.08, 0.01, 1), timberBrace);
      brace.position.copy(B2T([side * 7.3, y, 1.65]));
      brace.rotation.z = side * 0.48;
      scene.add(brace);
    }

    for (let tier = 0; tier < 7; tier++) {
      const tx = side * (5.26 + tier * 0.74);
      const tz = 0.68 + tier * 0.46;
      bBox(`bl_plank_${side}_${tier}`, 0.72, bLen, 0.12, [tx, bCenterY, tz], tier % 2 ? timberMid : timberDark, { r: 0.015 });
      bBox(`bl_riser_${side}_${tier}`, 0.08, bLen, 0.34, [tx - side * 0.34, bCenterY, tz - 0.32], timberBrace, { cast: false, r: 0.01 });

      // Dense packed spectators on every bleacher row!
      const spacing = 0.62;
      for (let y = -4.2; y <= 20.6; y += spacing + (rngC() - 0.5) * 0.12) {
        if (rngC() < 0.09) continue;
        const { g, animArms } = crowdKit.spawn(rngC, {
          standing: false,
          leanRail: false,
          detailed: tier <= 2 && y < 10.5,
          far: tier >= 4 || y > 13.5,
        });
        g.position.copy(B2T([tx + (rngC() - 0.5) * 0.10, y + (tier % 2) * 0.25, tz + 0.12]));
        g.rotation.y = side === -1 ? Math.PI * 0.50 + (rngC() - 0.5) * 0.42 : -Math.PI * 0.50 + (rngC() - 0.5) * 0.42;
        scene.add(g);
        crowdAnim.push({ g, baseY: g.position.y, phase: rngC() * Math.PI * 2, animArms, cheerAmp: 0.025 + rngC() * 0.032 });
      }
    }
  }

  // Modest weathered wooden perimeter fence enclosing rear grounds (low enough to show historic brick arches!)
  for (let x = -28; x <= 28; x += 2.6) {
    bBox('perim_post', 0.15, 0.15, 1.85, [x, 22.8, 0], timberBrace, { r: 0.015 });
  }
  bBox('perim_wall', 58, 0.14, 1.72, [0, 22.9, 0], new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 18, 1.0), color: '#645243', roughness: 0.94, envMapIntensity: 0.18,
  }), { r: 0.01 });
  bBox('perim_cap', 58.2, 0.22, 0.12, [0, 22.9, 1.74], timberBrace, { r: 0.015 });

  // Modest muted historic brick pavilion tucked behind rear fence (never dominates frame!)
  const brickMat = new THREE.MeshStandardMaterial({
    ...brickSet, color: new THREE.Color('#a48d7e'), roughness: 0.92,
    normalScale: new THREE.Vector2(0.85, 0.85), envMapIntensity: 0.24,
  });
  const trimStone = M('#bdb098', 0.88);
  bBox('pavilion', 11.4, 4.4, 4.6, [-1.5, 25.4, 0], brickMat, { r: 0.04 });
  bBox('pav_cornice', 11.9, 4.8, 0.26, [-1.5, 25.4, 4.45], trimStone, { r: 0.02 });
  for (const ax of [-4.8, -1.5, 1.8]) {
    bBox('pav_frame', 1.78, 0.22, 2.3, [ax, 23.16, 1.6], trimStone, { cast: false, r: 0.04 });
    bBox('pav_win', 1.44, 0.28, 2.0, [ax, 23.14, 1.72], M('#353034', 0.60), { cast: false, r: 0.03 });
  }

  // Flagpoles flanking rear pavilion (small period flags fluttering subtly)
  const flagMeshes = [];
  for (const [fx, fCol] of [[-5.6, '#87443d'], [2.6, '#43556d']]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 4.0, 8), timberBrace);
    pole.position.copy(B2T([fx, 24.4, 6.1])); scene.add(pole);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.56, 6, 2), M(fCol, 0.90));
    fl.position.copy(B2T([fx + 0.50, 24.4, 7.65])); fl.material.side = THREE.DoubleSide;
    scene.add(fl);
    flagMeshes.push(fl);
  }

  // Modest weathered, sagging muted-cream canvas banner on dark timber poles (closer span so both poles stay visible!)
  const banY = 9.2;
  const banX = 4.05;
  for (const sx of [-banX, banX]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 5.1, 10), timberBrace);
    pole.position.copy(B2T([sx, banY, 2.55])); pole.castShadow = true; scene.add(pole);
    addContactAO(THREE, scene, [sx, banY, 0], 0.25, 0.25, 0.34);
  }
  const ropeMat = M('#9f8e70', 0.95);
  for (const sx of [-1, 1]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), ropeMat);
    rope.position.copy(B2T([sx * 3.74, banY, 4.54]));
    rope.rotation.z = sx * 0.95;
    scene.add(rope);
  }
  const banGeo = new THREE.PlaneGeometry(6.9, 0.92, 28, 6);
  const bPos = banGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i), vy = bPos.getY(i);
    const u = vx / 3.45; // -1..1
    const sag = (1 - u * u) * 0.22;
    const ripple = Math.sin(vx * 1.55) * 0.032 + Math.cos(vy * 3.0) * 0.014;
    bPos.setY(i, vy - sag);
    bPos.setZ(i, ripple);
  }
  banGeo.computeVertexNormals();
  const bannerTex = makeWeatheredBannerTex();
  const bannerMesh = new THREE.Mesh(banGeo, new THREE.MeshStandardMaterial({
    map: bannerTex, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.16,
  }));
  bannerMesh.position.copy(B2T([0, banY, 4.18]));
  bannerMesh.castShadow = true;
  scene.add(bannerMesh);

  // Subtle distant bunting rope behind banner poles
  const bCols = ['#854840', '#d0c6b2', '#44556a'];
  const triMeshes = [];
  for (let i = -8; i <= 8; i++) {
    const u = i / 8;
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 3), M(bCols[(i + 12) % 3], 0.92));
    tri.rotation.x = Math.PI;
    tri.position.copy(B2T([i * 0.50, banY, 3.44 - (1 - u * u) * 0.16]));
    scene.add(tri);
    triMeshes.push(tri);
  }

  // Organic layered foliage canopy trees framing perimeter cleanly (ZERO faceted blob spheres!)
  const treeDefs = [
    [-12.2, 16.5, 1.45, 701], [-9.8, 24.5, 1.62, 709], [-14.8, 23.0, 1.50, 719],
    [11.8, 17.5, 1.42, 727], [8.8, 24.8, 1.55, 733], [14.2, 23.5, 1.60, 743],
    [-4.2, 27.6, 1.38, 751], [4.5, 27.2, 1.44, 757],
  ];
  for (const [tx, ty, ts, sd] of treeDefs) buildOrganicTree1904(scene, [tx, ty, 0], ts, barkSet, sd);

  // Subtle distant wooden utility poles & sagging wires (1904 World's Fair St. Louis edge!)
  const poleMat = M('#574b40', 0.95);
  const wireMat = new THREE.LineBasicMaterial({ color: '#45413e', transparent: true, opacity: 0.42 });
  const poleXs = [-16.5, -6.5, 6.2, 16.2];
  for (const px of poleXs) {
    const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.10, 7.6, 7), poleMat);
    uPole.position.copy(B2T([px, 29.5, 3.8])); scene.add(uPole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), poleMat);
    arm.position.copy(B2T([px, 29.5, 7.05])); scene.add(arm);
  }
  for (let i = 0; i < poleXs.length - 1; i++) {
    for (const off of [-0.42, 0.42]) {
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        pts.push(B2T([poleXs[i] + (poleXs[i + 1] - poleXs[i]) * t, 29.5, 7.08 - Math.sin(t * Math.PI) * 0.34 + off * 0.02]));
      }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }
  }

  // Low, broad, subtle layered Missouri horizon ridges (ZERO triangular pyramid hill!)
  const ridgeLayers = [
    { y: 44, w: 150, h: 4.4, baseZ: -0.2, col: '#848a70', seed: 14 },
    { y: 60, w: 190, h: 6.2, baseZ: -0.4, col: '#9b9f8c', seed: 33 },
    { y: 78, w: 230, h: 8.2, baseZ: -0.6, col: '#b2b5a6', seed: 61 },
  ];
  for (const L of ridgeLayers) {
    const segs = 48;
    const shape = new THREE.Shape();
    shape.moveTo(-L.w / 2, 0);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = -L.w / 2 + t * L.w;
      const h = (0.58 + 0.20 * Math.sin(t * Math.PI * 3.4 + L.seed) + 0.12 * Math.cos(t * Math.PI * 7.8 + L.seed)) * L.h;
      shape.lineTo(x, Math.max(0.4, h));
    }
    shape.lineTo(L.w / 2, 0); shape.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: L.col, roughness: 0.98, envMapIntensity: 0.10 }));
    m.position.set(0, L.baseZ, -L.y);
    scene.add(m);
  }

  // Warm muted raking directional sunlight casting crisp elongated shadows rightward across earth track
  const key = new THREE.DirectionalLight('#ffe0b4', 2.48);
  key.position.set(-11.5, 6.2, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00045;
  key.shadow.normalBias = 0.025;
  key.shadow.camera.left = -16; key.shadow.camera.right = 16;
  key.shadow.camera.top = 18; key.shadow.camera.bottom = -12;
  key.shadow.camera.far = 48;
  scene.add(key);

  const hemi = new THREE.HemisphereLight('#b7cbe0', '#7e6a54', 0.78);
  scene.add(hemi);

  const rim = new THREE.DirectionalLight('#e8d9be', 0.36);
  rim.position.set(9.0, 4.5, -8.0);
  scene.add(rim);

  return { crowdAnim, bannerMesh, flagMeshes, triMeshes };
}
