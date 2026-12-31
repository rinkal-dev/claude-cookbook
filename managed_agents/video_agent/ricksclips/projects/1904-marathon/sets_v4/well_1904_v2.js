// S01b v2 — Reference-Matched Roadside Water Well Set (`projects/1904-marathon/sets_v4/well_1904_v2.js`)
// Visual/terrain/foliage standards studied directly from local reference contact sheets:
//   - The_Instinct_That_Makes_You_Crash: lush full canopy volume + sunlit olive/lime outer glow over deep forest shade
//   - The_Match_That_Saved_Him_From_the_Mann_Gulch_Fire: continuous dense instanced grass carpeting ENTIRE yard + narrow worn dirt boot-path
//   - This_Tree_Hates_You: crisp richly shaded individual leaf clusters with volume gradients & gentle sky gaps
// 100% local CC0/HDR assets ONLY — leaves v1 well_1904_v1.js, locked S01, locked S02, and all read-only assets untouched!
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

function gradeHDRSkyData(data, satBoost = 1.06, contrastPow = 0.96, gain = 1.02) {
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
  const graded = gradeHDRSkyData(hdr.data, 1.06, 0.96, 1.02);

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

  const veilC = document.createElement('canvas'); veilC.width = 512; veilC.height = 128; const vg = veilC.getContext('2d');
  const gr = vg.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0.0, 'rgba(255,238,202,0.0)'); gr.addColorStop(0.68, 'rgba(255,232,190,0.18)'); gr.addColorStop(1.0, 'rgba(248,220,176,0.42)');
  vg.fillStyle = gr; vg.fillRect(0, 0, 512, 128);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(122, 122, 18, 40, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(veilC), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  hb.position.y = 6.2; scene.add(hb);

  const sunC = document.createElement('canvas'); sunC.width = sunC.height = 256; const sg = sunC.getContext('2d');
  const sgr = sg.createRadialGradient(128, 128, 4, 128, 128, 126);
  sgr.addColorStop(0.00, 'rgba(255,244,208,0.52)'); sgr.addColorStop(0.28, 'rgba(255,228,170,0.22)'); sgr.addColorStop(0.65, 'rgba(255,212,146,0.08)'); sgr.addColorStop(1.00, 'rgba(255,204,132,0.0)');
  sg.fillStyle = sgr; sg.fillRect(0, 0, 256, 256);
  const sunHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 54),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sunC), transparent: true, opacity: 0.50, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  sunHalo.position.set(-28, 22, -48); sunHalo.lookAt(0, 2, 0); scene.add(sunHalo);
  return { hdrPath: skyTex.userData.sourcePath };
}

// Richer, fuller botanical leaf-cluster texture (inspired by This_Tree_Hates_You & Instinct_That_Makes_You_Crash!)
// Crisp individually shaded leaves w/ volume gradients, midribs, deep forest core -> sunlit golden-olive outer tips!
function makeRichLeafClusterTex(variant = 0) {
  const rng = mulberry32(variant === 0 ? 5211 : 8429);
  const S = 512; const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);

  const tips = [];
  const drawTwig = (x, y, ang, len, w, depth) => {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    g.strokeStyle = depth > 1 ? '#382a1c' : '#4a3826'; g.lineWidth = w; g.lineCap = 'round';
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
    lg.addColorStop(0.0, `rgb(${r0},${g0},${b0})`);
    lg.addColorStop(1.0, `rgb(${r1},${g1},${b1})`);
    g.fillStyle = lg;
    g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.28, -wid * 0.90, len * 0.60, -wid * 0.58);
    g.quadraticCurveTo(len * 0.82, -wid * 0.36, len, 0);
    g.quadraticCurveTo(len * 0.82, wid * 0.36, len * 0.60, wid * 0.58);
    g.quadraticCurveTo(len * 0.28, wid * 0.90, 0, 0);
    g.closePath(); g.fill();
    // Crisp soft edge shading + painted midrib vein (This_Tree_Hates_You detail without black cartoon ink!)
    g.strokeStyle = `rgba(${Math.max(12, r0 - 24)},${Math.max(18, g0 - 26)},${Math.max(8, b0 - 14)},0.44)`;
    g.lineWidth = 1.4; g.stroke();
    g.strokeStyle = `rgba(${Math.min(255, r1 + 28)},${Math.min(255, g1 + 28)},${Math.min(200, b1 + 18)},0.48)`;
    g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(3, 0); g.lineTo(len * 0.84, 0); g.stroke();
    g.restore();
  };

  // Pass 1: rich deep-forest inner leaf layer (lush opaque volume!)
  for (const [ax, ay, ang, depth] of tips) {
    const n = depth === 0 ? 30 : 20;
    for (let i = 0; i < n; i++) {
      const dist = rng() * (depth === 0 ? 78 : 56); const a = rng() * Math.PI * 2;
      const lx = ax + Math.cos(a) * dist, ly = ay + Math.sin(a) * dist;
      if (lx < 32 || lx > S - 32 || ly < 32 || ly > S - 32) continue;
      const sh = 0.72 + rng() * 0.28;
      drawShadedLeaf(lx, ly, ang + (rng() - 0.5) * 2.5, 28 + rng() * 24, 13 + rng() * 10,
        Math.round(34 * sh), Math.round(58 * sh), Math.round(24 * sh),
        Math.round(62 * sh), Math.round(92 * sh), Math.round(36 * sh));
    }
  }
  // Pass 2: vibrant late-summer olive & sunlit lime-gold outer leaves (Instinct + This_Tree_Hates_You lush pop!)
  for (const [ax, ay, ang, depth] of tips) {
    const n = depth === 0 ? 34 : 18;
    for (let i = 0; i < n; i++) {
      const dist = 8 + rng() * (depth === 0 ? 86 : 58); const a = rng() * Math.PI * 2;
      const lx = ax + Math.cos(a) * dist, ly = ay + Math.sin(a) * dist;
      if (lx < 22 || lx > S - 22 || ly < 22 || ly > S - 22) continue;
      const sun = Math.max(0, Math.min(1, (1 - ly / S) * 0.70 + (1 - lx / S) * 0.30));
      const r0 = Math.round(56 + sun * 46 + (rng() - 0.5) * 18);
      const g0 = Math.round(88 + sun * 46 + (rng() - 0.5) * 18);
      const b0 = Math.round(32 + sun * 22 + (rng() - 0.5) * 10);
      const r1 = Math.min(245, Math.round(96 + sun * 72 + (rng() - 0.5) * 20));
      const g1 = Math.min(250, Math.round(132 + sun * 64 + (rng() - 0.5) * 20));
      const b1 = Math.min(190, Math.round(46 + sun * 34 + (rng() - 0.5) * 14));
      drawShadedLeaf(lx, ly, a + (rng() - 0.5) * 0.85, 24 + rng() * 22, 11 + rng() * 9, r0, g0, b0, r1, g1, b1);
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// Fuller lush trees (~2.5x spray volume than S02, still with visible gnarled bark trunks & natural sky gaps!)
function buildLushBranchingTrees(scene, treeDefs, barkSet) {
  const barkMat = new THREE.MeshStandardMaterial({
    ...cloneTagged(barkSet, 1.8, 3.2), color: new THREE.Color('#927256'), roughness: 0.88, normalScale: new THREE.Vector2(1.65, 1.65), envMapIntensity: 0.20,
  });
  const sprayMatA = new THREE.MeshStandardMaterial({ map: makeRichLeafClusterTex(0), alphaTest: 0.44, side: THREE.DoubleSide, roughness: 0.84, envMapIntensity: 0.22 });
  const sprayMatB = new THREE.MeshStandardMaterial({ map: makeRichLeafClusterTex(1), alphaTest: 0.44, side: THREE.DoubleSide, roughness: 0.84, envMapIntensity: 0.22 });
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  const upVec = new THREE.Vector3(0, 1, 0);
  const treeSway = [];

  for (const [tx, ty, ts, sd] of treeDefs) {
    const rng = mulberry32(sd);
    const g = new THREE.Group();
    const h0 = 1.9 * ts;
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * ts, 0.52 * ts, h0, 10), barkMat);
    tb.position.set(0, h0 * 0.48, 0); tb.rotation.z = (rng() - 0.5) * 0.14; tb.castShadow = true; tb.receiveShadow = true; g.add(tb);
    addContactAOLocal(THREE, g, 0, 0.015, 0, 1.45 * ts, 1.45 * ts, 0.44);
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
    const shadeC = new THREE.Color('#647c4e'), midC = new THREE.Color('#9cb464'), litC = new THREE.Color('#d2dc84'), hazeC = new THREE.Color('#d4ceb2');

    // Dense 5-6 crossed multi-angled sprays per tip -> lush Instinct/This_Tree_Hates_You crown volume + sky pockets!
    for (const tip of tips) {
      const nCards = tip.isTop ? 5 : 4;
      for (let c = 0; c < nCards; c++) {
        if (!tip.isTop && c === 3 && rng() < 0.22) continue; // subtle deliberate sky gaps!
        const sz = (1.18 + rng() * 0.62) * ts;
        tmpP.set(
          tip.p.x - pivotPos.x + (rng() - 0.5) * 0.85 * ts,
          tip.p.y - pivotPos.y + (rng() - 0.40) * 0.60 * ts,
          tip.p.z - pivotPos.z + (rng() - 0.5) * 0.85 * ts
        );
        tmpE.set((rng() - 0.5) * 1.10, c * Math.PI * 0.28 + rng() * Math.PI, (rng() - 0.5) * 0.80);
        tmpQ.setFromEuler(tmpE); tmpS.set(sz * (0.94 + rng() * 0.22), sz * (0.92 + rng() * 0.22), 1); tmpM.compose(tmpP, tmpQ, tmpS);
        const col = new THREE.Color(); const sA = Math.max(0, Math.min(1, (tip.isTop ? 0.66 : 0.24) + (-tip.p.x / (3.4 * ts)) * 0.24 + rng() * 0.22));
        if (sA < 0.44) col.copy(shadeC).lerp(midC, sA / 0.44); else col.copy(midC).lerp(litC, (sA - 0.44) / 0.56);
        col.lerp(hazeC, 0.08);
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

// Crisp lush wild-grass tuft textures (Mann Gulch & Instinct continuous grassy yard!)
function makeMeadowGrassTuftTex(variant = 0) {
  const rng = mulberry32(variant === 0 ? 1103 : 2297);
  const S = 256; const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  const pal = variant === 0
    ? [['#3f5920', '#6d8e38'], ['#4b6a27', '#84a242'], ['#58762e', '#99ae4c']]
    : [['#466024', '#7a963d'], ['#59732e', '#a4ae4f'], ['#3c541f', '#658434']];
  for (let i = 0; i < 18; i++) {
    const x0 = 40 + rng() * 176;
    const h = 115 + rng() * 130;
    const bend = (rng() - 0.5) * 95;
    const [c0, c1] = pal[i % pal.length];
    const lg = g.createLinearGradient(x0, S, x0 + bend, S - h);
    lg.addColorStop(0.0, c0); lg.addColorStop(1.0, c1);
    g.fillStyle = lg;
    const bw = 6 + rng() * 6;
    g.beginPath();
    g.moveTo(x0 - bw * 0.5, S);
    g.quadraticCurveTo(x0 + bend * 0.35 - bw * 0.35, S - h * 0.58, x0 + bend, S - h);
    g.quadraticCurveTo(x0 + bend * 0.35 + bw * 0.35, S - h * 0.58, x0 + bw * 0.5, S);
    g.closePath(); g.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// Continuous dense InstancedMesh grass meadow carpeting the ENTIRE visible yard (only narrow worn dirt boot-path!)
function addContinuousGrassMeadow(scene, wx, wz, runnerX, runnerZ) {
  const rng = mulberry32(19042);
  const matA = new THREE.MeshStandardMaterial({ map: makeMeadowGrassTuftTex(0), alphaTest: 0.34, side: THREE.DoubleSide, roughness: 0.90, envMapIntensity: 0.18 });
  const matB = new THREE.MeshStandardMaterial({ map: makeMeadowGrassTuftTex(1), alphaTest: 0.34, side: THREE.DoubleSide, roughness: 0.90, envMapIntensity: 0.18 });
  const cardGeo = new THREE.PlaneGeometry(0.56, 0.36); cardGeo.translate(0, 0.15, 0);

  const listA = [], listB = [];
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const cWarm = new THREE.Color('#c2ca7c'), cMid = new THREE.Color('#8ca854'), cCool = new THREE.Color('#6a8842');

  const isInsideWell = (x, z) => Math.hypot(x - wx, z - wz) < 0.89;
  const isNearBootPath = (x, z) => {
    // Narrow worn dirt patch under runner's boots tapering subtly left/forward!
    const dBoot = Math.hypot((x - (runnerX - 0.18)) * 0.85, (z - (runnerZ + 0.10)) * 1.15);
    if (dBoot < 0.56) return true;
    // Slight winding footpath trailing toward road behind runner
    const pathX = runnerX - 0.15 + Math.sin(z * 0.35) * 0.35;
    return z < runnerZ && z > -4.2 && Math.abs(x - pathX) < 0.44;
  };

  // Ring 1: Dense lush tall tufts hugging right up against stone well rim & plinths!
  for (let i = 0; i < 95; i++) {
    const a = (i / 95) * Math.PI * 2 + (rng() - 0.5) * 0.2;
    const rad = 0.92 + rng() * 0.50;
    const x = wx + Math.cos(a) * rad, z = wz + Math.sin(a) * rad;
    if (x < runnerX + 0.30 && Math.abs(z - runnerZ) < 0.48) continue;
    for (let k = 0; k < 2; k++) {
      tmpP.set(x, 0, z);
      tmpE.set((rng() - 0.5) * 0.18, a + k * 1.25 + (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.15);
      tmpQ.setFromEuler(tmpE); tmpS.set(0.85 + rng() * 0.45, 0.85 + rng() * 0.65, 1); tmpM.compose(tmpP, tmpQ, tmpS);
      const col = new THREE.Color().copy(cCool).lerp(cMid, 0.35 + rng() * 0.55);
      ((i + k) % 2 === 0 ? listA : listB).push({ m: tmpM.clone(), c: col });
    }
  }

  // Ring 2: Continuous dense full-yard meadow carpet covering foreground, sides & midground to road fence!
  for (let i = 0; i < 1650; i++) {
    const x = -8.5 + rng() * 17.0;
    const z = -4.2 + Math.pow(rng(), 0.72) * 9.0; // denser in foreground!
    if (isInsideWell(x, z) || isNearBootPath(x, z)) continue;
    // Slight feather edge where grass meets worn boot patch
    const nearEdge = Math.hypot(x - runnerX, z - runnerZ) < 0.92;
    const hSc = nearEdge ? (0.42 + rng() * 0.34) : (0.62 + rng() * 0.72);
    const wSc = 0.80 + rng() * 0.90;
    tmpP.set(x, -0.01, z);
    tmpE.set((rng() - 0.5) * 0.18, rng() * Math.PI, (rng() - 0.5) * 0.14);
    tmpQ.setFromEuler(tmpE); tmpS.set(wSc, hSc, 1); tmpM.compose(tmpP, tmpQ, tmpS);
    const sunT = Math.max(0, Math.min(1, 0.3 + rng() * 0.7 - Math.max(0, (wx - x) * 0.04)));
    const col = new THREE.Color().copy(sunT < 0.5 ? cCool : cMid).lerp(cWarm, sunT * 0.55);
    (i % 2 === 0 ? listA : listB).push({ m: tmpM.clone(), c: col });
  }

  const grassSway = [];
  for (const [list, mat] of [[listA, matA], [listB, matB]]) {
    const im = new THREE.InstancedMesh(cardGeo, mat, list.length);
    im.receiveShadow = true;
    list.forEach((rec, idx) => { im.setMatrixAt(idx, rec.m); im.setColorAt(idx, rec.c); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
    grassSway.push(im);
  }
  return { tuftInstances: listA.length + listB.length, grassSway };
}

export async function build(threeLib, scene, renderer) {
  THREE = threeLib;
  const [woodSetRaw, stoneSetRaw, brickSetRaw, grassSetRaw, dirtSetRaw, metalSetRaw, barkSetRaw] = await Promise.all([
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [2.2, 1.4], aniso: 16 }),
    loadPBRSet(THREE, 'stone_cobble__rock_wall_13', 'rock_wall_13', { repeat: [3.2, 1.2], aniso: 16 }),
    loadPBRSet(THREE, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall', { repeat: [2.4, 1.1], aniso: 16 }),
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [22, 22], aniso: 16 }),
    loadPBRSet(THREE, 'dirt_road__gravelly_sand', 'gravelly_sand', { repeat: [5.5, 5.5], aniso: 16 }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.5, 1.5], hasMetal: true, aniso: 16 }),
    loadPBRSet(THREE, 'tree_bark__bark_brown_02', 'bark_brown_02', { repeat: [1.8, 3.2], aniso: 16 }),
  ]);

  const woodSet = tagPBRSet(woodSetRaw, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks');
  const stoneSet = tagPBRSet(stoneSetRaw, 'stone_cobble__rock_wall_13', 'rock_wall_13');
  const brickSet = tagPBRSet(brickSetRaw, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall');
  const grassSet = tagPBRSet(grassSetRaw, 'grass_meadow__leafy_grass', 'leafy_grass');
  const dirtSet = tagPBRSet(dirtSetRaw, 'dirt_road__gravelly_sand', 'gravelly_sand');
  const metalSet = tagPBRSet(metalSetRaw, 'metal_brass__metal_plate', 'metal_plate', true);
  const barkSet = tagPBRSet(barkSetRaw, 'tree_bark__bark_brown_02', 'bark_brown_02');

  const hdrInfo = await bindLocalHDRSkyAndEnv(renderer, scene, '/ep/assets/look_light/hdris/lonely_road_afternoon_puresky_1k.hdr', 0.45);
  scene.fog = new THREE.Fog('#e6d6ba', 36, 128);

  const ironRn = cloneTagged(metalSet, 1.4, 1.4);
  const ironMat = new THREE.MeshStandardMaterial({
    roughnessMap: ironRn.roughnessMap, normalMap: ironRn.normalMap, normalScale: new THREE.Vector2(0.32, 0.32),
    color: new THREE.Color('#5a5a60'), metalness: 0.78, roughness: 0.34, envMapIntensity: 1.15,
  });

  // Full continuous lush sunlit meadow floor! (NO giant bare dirt circle around the well!)
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 140),
    new THREE.MeshStandardMaterial({ ...grassSet, color: new THREE.Color('#8ea958'), roughness: 0.92, normalScale: new THREE.Vector2(1.4, 1.4), envMapIntensity: 0.16 })
  );
  meadow.rotation.x = -Math.PI / 2; meadow.position.set(0, -0.015, -18); meadow.receiveShadow = true; scene.add(meadow);

  // Subtle narrow worn dirt boot-patch ONLY where runner plants feet (Mann Gulch winding trail feel!)
  const pathC = document.createElement('canvas'); pathC.width = pathC.height = 512; const pg = pathC.getContext('2d');
  pg.clearRect(0, 0, 512, 512);
  const pgr = pg.createRadialGradient(256, 300, 18, 256, 300, 195);
  pgr.addColorStop(0.0, 'rgba(255,255,255,0.88)'); pgr.addColorStop(0.55, 'rgba(255,255,255,0.45)'); pgr.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  pg.fillStyle = pgr; pg.fillRect(0, 0, 512, 512);
  const wornPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.8),
    new THREE.MeshStandardMaterial({
      ...cloneTagged(dirtSet, 1.8, 2.4),
      alphaMap: new THREE.CanvasTexture(pathC), transparent: true,
      color: new THREE.Color('#c8a87e'), roughness: 0.92, normalScale: new THREE.Vector2(1.4, 1.4), envMapIntensity: 0.16,
    })
  );
  wornPatch.rotation.x = -Math.PI / 2; wornPatch.position.set(-1.26, 0.002, -0.25); wornPatch.receiveShadow = true; scene.add(wornPatch);

  // Background marathon dirt road curving behind the fence
  const roadStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 5.4),
    new THREE.MeshStandardMaterial({ ...cloneTagged(dirtSet, 16.0, 2.2), color: new THREE.Color('#cca77e'), roughness: 0.90, normalScale: new THREE.Vector2(1.5, 1.5), envMapIntensity: 0.16 })
  );
  roadStrip.rotation.x = -Math.PI / 2; roadStrip.position.set(0, -0.005, -7.2); roadStrip.rotation.z = 0.03; roadStrip.receiveShadow = true; scene.add(roadStrip);

  const fWood = new THREE.MeshStandardMaterial({ ...cloneTagged(woodSet, 4.0, 0.6), color: '#ab825c', roughness: 0.80, normalScale: new THREE.Vector2(1.45, 1.45), envMapIntensity: 0.24 });
  for (let x = -18; x <= 18; x += 2.6) {
    const p = new THREE.Mesh(bevelBoxGeo(THREE, 0.14, 1.05, 0.14, 0.015, 1), fWood);
    p.position.set(x, 0.52, -4.4); p.castShadow = true; scene.add(p);
  }
  for (const ry of [0.46, 0.86]) {
    const r = new THREE.Mesh(bevelBoxGeo(THREE, 38, 0.09, 0.07, 0.01, 1), fWood);
    r.position.set(0, ry, -4.4); r.castShadow = true; scene.add(r);
  }

  // ==================== HERO 1904 STONE-AND-TIMBER WATER WELL ====================
  const wx = 0.22, wz = 0.0;
  const wellG = new THREE.Group(); wellG.position.set(wx, 0, wz);

  const stoneMat = new THREE.MeshStandardMaterial({ ...cloneTagged(stoneSet, 3.6, 1.3), color: new THREE.Color('#eee1c8'), roughness: 0.84, normalScale: new THREE.Vector2(1.55, 1.55), envMapIntensity: 0.28 });
  const mortarCapMat = new THREE.MeshStandardMaterial({ ...cloneTagged(stoneSet, 1.2, 0.8), color: new THREE.Color('#f2e7d0'), roughness: 0.80, normalScale: new THREE.Vector2(1.10, 1.10), envMapIntensity: 0.28 });
  const postWoodMat = new THREE.MeshStandardMaterial({ ...cloneTagged(woodSet, 1.4, 2.2), color: new THREE.Color('#c08e64'), roughness: 0.74, normalScale: new THREE.Vector2(1.65, 1.65), envMapIntensity: 0.28 });
  const shingleWoodMat = new THREE.MeshStandardMaterial({ ...cloneTagged(woodSet, 2.8, 1.8), color: new THREE.Color('#b07c54'), roughness: 0.76, normalScale: new THREE.Vector2(1.55, 1.55), envMapIntensity: 0.26 });
  const bucketWoodMat = new THREE.MeshStandardMaterial({ ...cloneTagged(woodSet, 2.4, 1.2), color: new THREE.Color('#c89668'), roughness: 0.72, normalScale: new THREE.Vector2(1.45, 1.45), envMapIntensity: 0.28 });

  addContactAOLocal(THREE, wellG, 0, 0.012, 0, 1.65, 1.45, 0.56);
  const shaft = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.68, 0.0), new THREE.Vector2(0.92, 0.0), new THREE.Vector2(0.90, 0.90),
    new THREE.Vector2(0.66, 0.90), new THREE.Vector2(0.66, 0.14),
  ], 28), stoneMat);
  shaft.castShadow = true; shaft.receiveShadow = true; wellG.add(shaft);

  const brickBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.908, 0.916, 0.14, 28, 1, true),
    new THREE.MeshStandardMaterial({ ...brickSet, color: '#cb8366', roughness: 0.84, normalScale: new THREE.Vector2(1.45, 1.45), envMapIntensity: 0.22 })
  );
  brickBand.position.y = 0.20; brickBand.receiveShadow = true; wellG.add(brickBand);

  const rngR = mulberry32(309);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const blk = new THREE.Mesh(bevelBoxGeo(THREE, 0.29, 0.125, 0.30, 0.032, 2), mortarCapMat);
    blk.position.set(Math.cos(a) * 0.785, 0.935 + (rngR() - 0.5) * 0.012, Math.sin(a) * 0.785);
    blk.rotation.y = -a + Math.PI / 2; blk.castShadow = true; blk.receiveShadow = true; wellG.add(blk);
  }
  const waterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 24),
    new THREE.MeshPhysicalMaterial({ color: '#1c404e', roughness: 0.08, clearcoat: 1.0, reflectivity: 0.98, envMapIntensity: 1.35 })
  );
  waterDisc.rotation.x = -Math.PI / 2; waterDisc.position.y = 0.34; wellG.add(waterDisc);

  for (const sx of [-0.94, 0.94]) {
    const plinth = new THREE.Mesh(bevelBoxGeo(THREE, 0.42, 0.18, 0.42, 0.03, 2), mortarCapMat);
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

  const ropeMatRich = new THREE.MeshStandardMaterial({ color: '#d4b47a', roughness: 0.90, envMapIntensity: 0.22 });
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

  // UPRIGHT, LEVEL wooden stave bucket with dark iron bands & clearcoat water!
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
    new THREE.MeshPhysicalMaterial({ color: '#3b7b92', roughness: 0.06, clearcoat: 1.0, reflectivity: 1.0, envMapIntensity: 1.45 })
  );
  bWater.rotation.x = -Math.PI / 2; bWater.position.y = 0.155; bucketG.add(bWater);
  bucketG.position.set(-0.02, 0.56, 0.12);
  wellG.add(bucketG);

  const dropGeo = new THREE.SphereGeometry(0.016, 7, 6);
  const dropMat = new THREE.MeshPhysicalMaterial({ color: '#bfe8f8', roughness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.88, envMapIntensity: 1.4 });
  const droplets = [];
  for (let i = 0; i < 8; i++) {
    const d = new THREE.Mesh(dropGeo, dropMat); d.scale.set(0.85, 1.45, 0.85); wellG.add(d);
    droplets.push({ m: d, ox: Math.sin(i * 2.7) * 0.11, oz: 0.12 + Math.cos(i * 1.9) * 0.09, ph: i / 8 });
  }
  scene.add(wellG);

  // Full continuous lush instanced grass meadow carpeting the ENTIRE yard!
  const grassInfo = addContinuousGrassMeadow(scene, wx, wz, -1.12, 0.14);

  // Thick braided hemp rope segments (UNIT radius so scale.x/z = real world radius!)
  const makeRopeSeg = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), ropeMatRich); m.castShadow = true; scene.add(m); return m; };
  const ropeVertical = makeRopeSeg();
  const ropePullUpper = makeRopeSeg();
  const ropePullTail = makeRopeSeg();

  // Lush reference-matched branching oak/elm trees!
  const treeSway = buildLushBranchingTrees(scene, [
    [-4.8, 7.6, 1.44, 801],
    [0.8, 10.6, 1.62, 809],
    [5.8, 8.2, 1.48, 819],
    [-8.6, 12.2, 1.56, 827],
    [9.4, 13.0, 1.52, 839],
  ], barkSet);

  for (const L of [
    { y: 38, w: 140, h: 4.2, baseZ: -0.2, col: '#78885c', seed: 14 },
    { y: 56, w: 185, h: 6.0, baseZ: -0.4, col: '#929e80', seed: 33 },
  ]) {
    const segs = 48; const shape = new THREE.Shape(); shape.moveTo(-L.w / 2, 0);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; shape.lineTo(-L.w / 2 + t * L.w, Math.max(0.4, (0.58 + 0.20 * Math.sin(t * Math.PI * 3.4 + L.seed) + 0.12 * Math.cos(t * Math.PI * 7.8 + L.seed)) * L.h));
    }
    shape.lineTo(L.w / 2, 0); shape.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: L.col, roughness: 0.94, envMapIntensity: 0.12 }));
    m.position.set(0, L.baseZ, -L.y); scene.add(m);
  }

  const key = new THREE.DirectionalLight('#ffe1ab', 3.85);
  key.position.set(-10.5, 7.2, 4.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00045; key.shadow.normalBias = 0.025;
  key.shadow.camera.left = -10; key.shadow.camera.right = 10; key.shadow.camera.top = 10; key.shadow.camera.bottom = -8;
  scene.add(key);

  const hemi = new THREE.HemisphereLight('#bddaf6', '#b08a62', 0.96); scene.add(hemi);
  const rim = new THREE.DirectionalLight('#ffe0a4', 0.78); rim.position.set(9.0, 4.6, -6.5); scene.add(rim);

  return {
    wellG, wx, wz, rollerPivot, bucketG, droplets,
    ropeVertical, ropePullUpper, ropePullTail,
    pulleyWorld: new THREE.Vector3(wx - 0.34, 1.78, wz + 0.12),
    rollerWorld: new THREE.Vector3(wx - 0.02, 1.88, wz + 0.12),
    treeSway, tuftInstances: grassInfo.tuftInstances, hdrPath: hdrInfo.hdrPath,
  };
}

