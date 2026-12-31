// Shared Gate 1 Fix helpers: beveled geometry, procedural grain/bump textures, cumulus skies,
// clustered foliage trees with bark, grass tufts, and restrained satin materials.
// Palette & contrast calibrated to projects/references/LOOK_PRESET_TEMPLATE.json (Hit sat ~0.43, p1 >= 0.07).

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bevelBoxGeo(THREE, w, h, d, radius = 0.03, segs = 2) {
  const r = Math.min(radius, w * 0.22, h * 0.22, d * 0.22);
  const hw = w / 2 - r, hh = h / 2 - r;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh - r);
  s.lineTo(hw, -hh - r);
  s.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  s.lineTo(hw + r, hh);
  s.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  s.lineTo(-hw, hh + r);
  s.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  s.lineTo(-hw - r, -hh);
  s.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.004, d - r * 2),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: segs,
    curveSegments: segs + 2,
  });
  geo.center();
  return geo;
}

export function makeWoodTextures(THREE, base = '#6f4b30', dark = '#4c301c', repeat = [2, 2], seed = 11) {
  const rng = mulberry32(seed);
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas'); bc.width = bc.height = 512;
  const bg = bc.getContext('2d');

  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#808080'; bg.fillRect(0, 0, 512, 512);

  // Subtle plank bands
  const planks = 4, ph = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    g.fillStyle = p % 2 ? 'rgba(255,235,205,0.06)' : 'rgba(30,15,5,0.07)';
    g.fillRect(0, y0, 512, ph);
    // Fine horizontal wood fibers
    for (let i = 0; i < 42; i++) {
      const y = y0 + rng() * ph;
      g.strokeStyle = i % 3 === 0 ? 'rgba(255,235,200,0.06)' : 'rgba(40,22,10,0.12)';
      g.lineWidth = 1 + rng() * 2.2;
      g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(170, y + (rng() - 0.5) * 6, 340, y + (rng() - 0.5) * 6, 512, y);
      g.stroke();
      bg.strokeStyle = i % 2 ? 'rgba(180,180,180,0.3)' : 'rgba(70,70,70,0.35)';
      bg.lineWidth = 1.5;
      bg.beginPath(); bg.moveTo(0, y); bg.lineTo(512, y); bg.stroke();
    }
    // Plank seam
    g.fillStyle = dark; g.fillRect(0, y0 + ph - 3, 512, 3);
    bg.fillStyle = '#202020'; bg.fillRect(0, y0 + ph - 4, 512, 4);
    // Subtle vertical joint
    const jx = Math.floor(((p * 173 + 90) % 420) + 45);
    g.fillStyle = dark; g.fillRect(jx, y0, 2, ph);
    bg.fillStyle = '#282828'; bg.fillRect(jx, y0, 3, ph);
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(bc);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 4;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: bump, bumpScale: 0.022 };
}

export function makePlasterTex(THREE, base = '#d9ccb2', repeat = [2, 2], seed = 23) {
  const rng = mulberry32(seed);
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,248,232,0.045)' : 'rgba(95,78,56,0.045)';
    g.beginPath(); g.ellipse(rng() * 512, rng() * 512, 24 + rng() * 56, 14 + rng() * 34, rng() * Math.PI, 0, Math.PI * 2); g.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function makeBrickTextures(THREE, repeat = [3, 2]) {
  const rng = mulberry32(31);
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas'); bc.width = bc.height = 512;
  const bg = bc.getContext('2d');
  g.fillStyle = '#c8bca6'; g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#383838'; bg.fillRect(0, 0, 512, 512);
  const rows = 12, cols = 6, rh = 512 / rows, cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw / 2);
    for (let k = -1; k <= cols; k++) {
      const shade = 0.88 + rng() * 0.24;
      const rr = Math.round(156 * shade), gg = Math.round(80 * shade), bb = Math.round(62 * shade);
      g.fillStyle = `rgb(${rr},${gg},${bb})`;
      g.fillRect(k * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
      bg.fillStyle = '#c8c8c8';
      bg.fillRect(k * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(bc);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: bump, bumpScale: 0.03 };
}

export function makeBarkTextures(THREE, repeat = [1, 2]) {
  const rng = mulberry32(47);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas'); bc.width = bc.height = 256;
  const bg = bc.getContext('2d');
  g.fillStyle = '#62452f'; g.fillRect(0, 0, 256, 256);
  bg.fillStyle = '#707070'; bg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const x = rng() * 256, w = 3 + rng() * 9;
    g.fillStyle = i % 3 === 0 ? '#78583e' : '#4a3220';
    g.fillRect(x, 0, w, 256);
    bg.fillStyle = i % 2 ? '#b8b8b8' : '#303030';
    bg.fillRect(x, 0, w * 0.7, 256);
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(bc);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: bump, bumpScale: 0.045 };
}

export function makeDirtRoadTextures(THREE) {
  const rng = mulberry32(71);
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas'); bc.width = bc.height = 1024;
  const bg = bc.getContext('2d');
  g.fillStyle = '#bfa074'; g.fillRect(0, 0, 1024, 1024); // calmer ochre (Hit sat ~0.43)
  bg.fillStyle = '#808080'; bg.fillRect(0, 0, 1024, 1024);

  // Soft patches
  for (let i = 0; i < 320; i++) {
    const x = rng() * 1024, y = rng() * 1024;
    g.fillStyle = i % 2 ? 'rgba(130,96,58,0.10)' : 'rgba(232,212,174,0.11)';
    g.beginPath(); g.ellipse(x, y, 36 + rng() * 75, 16 + rng() * 28, 0, 0, Math.PI * 2); g.fill();
  }
  // Soft shaded wheel ruts
  for (const rx of [255, 768]) {
    const gr = g.createLinearGradient(rx - 80, 0, rx + 80, 0);
    gr.addColorStop(0, 'rgba(92,66,38,0)'); gr.addColorStop(0.5, 'rgba(92,66,38,0.22)'); gr.addColorStop(1, 'rgba(92,66,38,0)');
    g.fillStyle = gr; g.fillRect(rx - 80, 0, 160, 1024);
  }
  // Fine pebbles & dust grain
  for (let i = 0; i < 1800; i++) {
    const x = rng() * 1024, y = rng() * 1024, r = 1.2 + rng() * 3.8;
    g.fillStyle = i % 3 === 0 ? 'rgba(238,220,185,0.28)' : 'rgba(95,72,44,0.28)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    bg.fillStyle = i % 2 ? 'rgba(220,220,220,0.45)' : 'rgba(40,40,40,0.45)';
    bg.beginPath(); bg.arc(x, y, r * 1.1, 0, Math.PI * 2); bg.fill();
  }
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(bc);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 10);
    t.anisotropy = 4;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: bump, bumpScale: 0.035 };
}

export function makeCinderTrackTextures(THREE) {
  const rng = mulberry32(83);
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas'); bc.width = bc.height = 1024;
  const bg = bc.getContext('2d');
  g.fillStyle = '#a8785a'; g.fillRect(0, 0, 1024, 1024); // restrained terracotta cinder
  bg.fillStyle = '#808080'; bg.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2400; i++) {
    const x = rng() * 1024, y = rng() * 1024, r = 1 + rng() * 3.0;
    g.fillStyle = i % 2 ? 'rgba(72,44,30,0.22)' : 'rgba(224,196,168,0.18)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    bg.fillStyle = i % 2 ? 'rgba(210,210,210,0.4)' : 'rgba(55,55,55,0.4)';
    bg.beginPath(); bg.arc(x, y, r, 0, Math.PI * 2); bg.fill();
  }
  // Crisp chalk lane lines
  g.fillStyle = 'rgba(246,240,226,0.88)';
  for (let x = 128; x <= 896; x += 192) g.fillRect(x - 6, 0, 12, 1024);
  const map = new THREE.CanvasTexture(c);
  const bump = new THREE.CanvasTexture(bc);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 6);
    t.anisotropy = 4;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: bump, bumpScale: 0.026 };
}

export function makeSkullLabelTex(THREE) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#faf3e2'; g.fillRect(0, 0, 160, 160);
  g.strokeStyle = '#231218'; g.lineWidth = 8; g.strokeRect(6, 6, 148, 148);
  g.strokeStyle = '#231218'; g.lineWidth = 10; g.lineCap = 'round';
  g.beginPath(); g.moveTo(42, 42); g.lineTo(118, 122); g.moveTo(118, 42); g.lineTo(42, 122); g.stroke();
  g.fillStyle = '#231218'; g.beginPath(); g.arc(80, 68, 30, 0, Math.PI * 2); g.fill();
  g.fillRect(62, 86, 36, 20);
  g.fillStyle = '#faf3e2'; g.beginPath(); g.arc(68, 66, 9, 0, Math.PI * 2); g.arc(92, 66, 9, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function addCumulusSky(THREE, scene, { top = '#5a8dc4', mid = '#a4c0db', hor = '#f0dec0', haze = '#dec9a4', cloudY = 26, cloudDist = 58, seed = 9 } = {}) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const skyTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0.0, top); gr.addColorStop(0.45, mid); gr.addColorStop(0.76, hor); gr.addColorStop(1.0, haze);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  scene.background = skyTex;

  // Soft layered cumulus cloud banks painted cleanly (no harsh grey balls!)
  const rng = mulberry32(seed);
  const cloudCanvas = document.createElement('canvas'); cloudCanvas.width = 512; cloudCanvas.height = 200;
  const cg = cloudCanvas.getContext('2d');
  const puffs = [[110, 128, 60], [180, 96, 76], [268, 86, 86], [352, 108, 68], [412, 134, 48], [220, 138, 64], [312, 138, 58]];
  // Warm underside tint then bright cream tops
  cg.fillStyle = 'rgba(220,210,198,0.88)';
  for (const [x, y, r] of puffs) { cg.beginPath(); cg.arc(x, y + 10, r, 0, Math.PI * 2); cg.fill(); }
  cg.fillStyle = 'rgba(255,250,240,0.92)';
  for (const [x, y, r] of puffs) { cg.beginPath(); cg.arc(x - 4, y - 4, r * 0.92, 0, Math.PI * 2); cg.fill(); }
  const cloudTex = new THREE.CanvasTexture(cloudCanvas); cloudTex.colorSpace = THREE.SRGBColorSpace;
  const cm = new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.85, fog: false, depthWrite: false });
  const spots = [[-22, cloudDist, cloudY + 4, 24], [14, cloudDist + 8, cloudY + 8, 28], [2, cloudDist - 6, cloudY - 5, 22], [-34, cloudDist + 12, cloudY - 4, 20], [32, cloudDist + 4, cloudY - 2, 22]];
  for (const [cx, cy, cz, sc] of spots) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(sc * 1.15, sc * 0.44), cm);
    plane.position.copy(B2T([cx + (rng() - 0.5) * 4, cy, cz]));
    scene.add(plane);
  }
}

export function buildClusteredTree(THREE, scene, pos, s = 1.0, { apples = false, seed = 101 } = {}) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  const bark = makeBarkTextures(THREE, [1, 2]);
  const trunkMat = new THREE.MeshStandardMaterial({ ...bark, roughness: 0.92 });

  // Tapered main trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.20 * s, 0.36 * s, 2.8 * s, 10), trunkMat);
  trunk.position.set(0, 1.4 * s, 0);
  trunk.rotation.z = (rng() - 0.5) * 0.14;
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);

  // 3 visible branch forks
  for (let i = 0; i < 3; i++) {
    const ang = i * 2.1 + rng() * 0.4;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.16 * s, 1.35 * s, 7), trunkMat);
    br.position.set(Math.cos(ang) * 0.48 * s, 2.55 * s, Math.sin(ang) * 0.48 * s);
    br.rotation.set(Math.sin(ang) * 0.65, 0, -Math.cos(ang) * 0.65);
    br.castShadow = true; g.add(br);
  }

  // Clustered multi-tone foliage puffs (NO bare smooth single sphere!)
  const leafPalette = ['#4b6d33', '#5a7e3a', '#6d9146', '#7b9f52'];
  const leafMats = leafPalette.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }));
  const clusterCount = 16;
  for (let i = 0; i < clusterCount; i++) {
    const a = (i / clusterCount) * Math.PI * 2 + rng() * 0.35;
    const rad = (0.45 + rng() * 1.15) * s;
    const h = (2.6 + rng() * 1.75) * s;
    const puffR = (0.58 + rng() * 0.48) * s;
    const geo = new THREE.IcosahedronGeometry(puffR, 1);
    const mat = leafMats[h > 3.6 * s ? 3 : h > 3.1 * s ? 2 : i % 2];
    const m = new THREE.Mesh(geo, mat);
    m.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad);
    m.scale.set(1.12, 0.84 + rng() * 0.25, 1.05);
    m.rotation.set(rng() * 0.4, rng() * 3, rng() * 0.4);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  }
  // Top crown cap puffs
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry((0.72 + rng() * 0.22) * s, 1), leafMats[3]);
    m.position.set((rng() - 0.5) * 0.8 * s, (4.35 + rng() * 0.3) * s, (rng() - 0.5) * 0.8 * s);
    m.scale.set(1.1, 0.82, 1.1); m.castShadow = true; g.add(m);
  }

  if (apples) {
    const apM = new THREE.MeshStandardMaterial({ color: '#b83c2a', roughness: 0.40 });
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2;
      const ap = new THREE.Mesh(new THREE.SphereGeometry(0.095 * s, 10, 8), apM);
      ap.position.set(Math.cos(a) * 1.38 * s, (2.55 + (i % 3) * 0.42) * s, 1.15 * s + Math.sin(a) * 0.4 * s);
      g.add(ap);
    }
  }
  g.position.copy(B2T(pos));
  scene.add(g);
  return g;
}

export function addGrassTufts(THREE, scene, spots, col = '#6d8a3f', seed = 55) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const rng = mulberry32(seed);
  const gm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, side: THREE.DoubleSide });
  const geo = new THREE.ConeGeometry(0.045, 0.28, 4);
  geo.translate(0, 0.14, 0);
  for (const [x, y, sc = 1] of spots) {
    for (let k = 0; k < 5; k++) {
      const blade = new THREE.Mesh(geo, gm);
      blade.position.copy(B2T([x + (rng() - 0.5) * 0.24 * sc, y + (rng() - 0.5) * 0.24 * sc, 0]));
      blade.scale.setScalar((0.75 + rng() * 0.55) * sc);
      blade.rotation.set((rng() - 0.5) * 0.45, rng() * Math.PI, (rng() - 0.5) * 0.45);
      scene.add(blade);
    }
  }
}
