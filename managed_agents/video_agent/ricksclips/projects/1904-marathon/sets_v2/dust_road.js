// Gate 1 FIX v2 set: Dusty Dirt Road (KF2: 14-finishers collapse & KF3: Fred Lorz Mile 9)
// Upgrades: beveled 1904 touring car (rounded hood/fenders/seats/brass grille), textured dirt road with
// pebble bump, cumulus cloud sky layers, clustered foliage + bark trees, and grass tufts.
import {
  bevelBoxGeo, makeDirtRoadTextures, makeWoodTextures,
  addCumulusSky, buildClusteredTree, addGrassTufts,
} from './materials_v2.js';

export function buildVintageCarV2(THREE, scene, pos, yaw = 0, bodyCol = '#ad3b32', smoke = false) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const g = new THREE.Group();
  const M = (col, r = 0.55, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m });
  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, z, -y); mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
  };
  const bodyM = M(bodyCol, 0.34, 0.22), darkM = M('#2d2930', 0.65), brassM = M('#dfb342', 0.28, 0.26), leatherM = M('#633b24', 0.78);

  // Beveled chassis & running boards
  put(bevelBoxGeo(THREE, 3.42, 0.16, 1.38, 0.03, 2), darkM, 0, 0, 0.56);
  for (const sy of [-0.82, 0.82]) put(bevelBoxGeo(THREE, 1.78, 0.06, 0.26, 0.02, 2), darkM, -0.05, sy, 0.48);

  // Beveled engine hood + brass radiator grille + round headlamps
  put(bevelBoxGeo(THREE, 1.24, 0.60, 0.90, 0.08, 3), bodyM, 0.96, 0, 0.96);
  put(bevelBoxGeo(THREE, 0.12, 0.68, 0.94, 0.035, 2), brassM, 1.57, 0, 0.96);
  // Subtle radiator slats
  for (let i = -3; i <= 3; i++) {
    put(new THREE.BoxGeometry(0.03, 0.52, 0.03), darkM, 1.635, i * 0.10, 0.96);
  }
  put(new THREE.CylinderGeometry(0.055, 0.065, 0.11, 14), brassM, 1.57, 0, 1.36);
  for (const sy of [-0.52, 0.52]) {
    put(new THREE.CylinderGeometry(0.14, 0.12, 0.20, 16), brassM, 1.64, sy, 0.94, 0, 0, Math.PI / 2);
    put(new THREE.CircleGeometry(0.125, 16), new THREE.MeshBasicMaterial({ color: '#fdf0c4' }), 1.746, sy, 0.94, 0, Math.PI / 2, 0);
  }

  // Beveled open coach tub & rounded tufted leather seats
  put(bevelBoxGeo(THREE, 1.92, 0.54, 1.36, 0.07, 3), bodyM, -0.62, 0, 0.89);
  put(bevelBoxGeo(THREE, 0.56, 0.46, 1.22, 0.08, 2), leatherM, -0.10, 0, 1.05);
  put(bevelBoxGeo(THREE, 0.24, 0.72, 1.22, 0.08, 2), leatherM, -0.35, 0, 1.20);
  put(bevelBoxGeo(THREE, 0.58, 0.48, 1.24, 0.08, 2), leatherM, -1.16, 0, 1.05);
  put(bevelBoxGeo(THREE, 0.26, 0.80, 1.24, 0.08, 2), leatherM, -1.46, 0, 1.29);

  // Brass steering column, wheel & horn bulb
  put(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 10), brassM, 0.24, -0.32, 1.25, 0, 0, 0.45);
  put(new THREE.TorusGeometry(0.19, 0.026, 10, 20), darkM, 0.10, -0.32, 1.54, 0, Math.PI / 2, 0);
  put(new THREE.BoxGeometry(0.04, 0.04, 1.28), brassM, 0.35, 0, 1.62, Math.PI / 2, 0, 0);

  // 4 big spoked wheels + curved arch fenders (Torus segments, NOT flat rectangles!)
  for (const wx of [-1.22, 1.22]) for (const wy of [-0.74, 0.74]) {
    put(new THREE.TorusGeometry(0.42, 0.068, 12, 26), darkM, wx, wy, 0.48);
    put(new THREE.CylinderGeometry(0.095, 0.095, 0.13, 14), brassM, wx, wy, 0.48, Math.PI / 2, 0, 0);
    for (let k = 0; k < 6; k++) put(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 6), M('#8b5e34'), wx, wy, 0.48, 0, 0, k * Math.PI / 3);
    // Curved arch fender over each wheel
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.075, 8, 18, Math.PI * 0.78), darkM);
    arch.scale.set(1, 1, 2.2);
    arch.position.set(wx, 0.48, -wy);
    arch.rotation.z = Math.PI * 0.11;
    arch.castShadow = true; g.add(arch);
  }

  if (smoke) {
    // Layered soft steam puffs rising cleanly above popped beveled hood
    const smL = M('#f2eee6', 0.96), smD = M('#d4cec4', 0.96);
    const puffs = [
      [1.12, 0, 1.60, 0.24, smD], [1.24, 0.08, 1.89, 0.31, smL],
      [1.06, -0.05, 2.22, 0.36, smL], [1.28, 0.08, 2.59, 0.29, smD],
      [1.04, 0.04, 2.91, 0.22, smL],
    ];
    for (const [px, py, pz, r, mat] of puffs) {
      const sp = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
      sp.position.set(px, pz, -py); g.add(sp);
    }
    put(bevelBoxGeo(THREE, 0.72, 0.045, 0.84, 0.015, 2), bodyM, 1.05, 0, 1.52, 0, 0, 0.56);
  }
  g.position.copy(B2T(pos)); g.rotation.y = yaw; scene.add(g);
  return g;
}

export function buildRoadBase(THREE, scene, mileLabel = null) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  addCumulusSky(THREE, scene, { top: '#598bc2', mid: '#9ebad7', hor: '#eedcc0', haze: '#ddcaab', cloudY: 22, cloudDist: 56, seed: 17 });
  scene.fog = new THREE.Fog('#e2c9a0', 26, 98);

  const sun = new THREE.Mesh(new THREE.CircleGeometry(3.6, 28), new THREE.MeshBasicMaterial({ color: '#fdf3d4', fog: false }));
  sun.position.copy(B2T([-14, 62, 26])); scene.add(sun);

  const grass = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: '#90985c', roughness: 0.96 }));
  grass.rotation.x = -Math.PI / 2; grass.position.copy(B2T([0, 40, -0.02])); grass.receiveShadow = true; scene.add(grass);

  const roadMats = makeDirtRoadTextures(THREE);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 220), new THREE.MeshStandardMaterial({ ...roadMats, roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2; road.position.copy(B2T([0, 40, 0])); road.receiveShadow = true; scene.add(road);

  // Rolling distant Missouri hills (calm desaturated tones)
  const hillCols = ['#8a8f63', '#999a72', '#a8a27f'];
  for (let i = -3; i <= 3; i++) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(14 + (Math.abs(i) % 3) * 4, 20, 14), new THREE.MeshStandardMaterial({ color: hillCols[(i + 3) % 3], roughness: 0.96 }));
    h.scale.set(1.65, 0.38, 0.9); h.position.copy(B2T([i * 18, 66 + (Math.abs(i) % 2) * 8, -1.2])); scene.add(h);
  }

  // Split-rail fences with plank texture + telegraph poles
  const woodM = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#6f4f34', '#4a321e', [1, 1], 51), roughness: 0.9 });
  for (const sx of [-5.8, 5.8]) {
    for (let y = -4; y <= 48; y += 4.2) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 8), woodM);
      post.position.copy(B2T([sx, y, 0.62])); post.castShadow = true; scene.add(post);
      for (const rz of [0.42, 0.88]) {
        const rail = new THREE.Mesh(bevelBoxGeo(THREE, 0.08, 0.09, 4.25, 0.015, 1), woodM);
        rail.position.copy(B2T([sx, y + 2.1, rz])); scene.add(rail);
      }
    }
  }
  for (let y = 4; y <= 44; y += 16) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.15, 6.2, 8), woodM);
    pole.position.copy(B2T([7.1, y, 3.1])); pole.castShadow = true; scene.add(pole);
    const bar = new THREE.Mesh(bevelBoxGeo(THREE, 1.5, 0.11, 0.11, 0.02, 1), woodM);
    bar.position.copy(B2T([7.1, y, 5.7])); scene.add(bar);
  }

  // Clustered foliage + bark trees (NO bare smooth spheres!)
  const treeSpots = [[-11, 16, 1.2, 101], [11.5, 22, 1.15, 107], [-14, 34, 1.4, 113], [12.5, 38, 1.3, 127], [-9.5, 44, 1.05, 131]];
  for (const [tx, ty, s, sd] of treeSpots) buildClusteredTree(THREE, scene, [tx, ty, 0], s, { seed: sd });

  // Roadside grass tufts for foreground richness
  const tuftSpots = [];
  for (let y = -2; y <= 14; y += 1.6) {
    tuftSpots.push([-4.75, y, 1.0 + (y % 2) * 0.25], [4.75, y + 0.6, 1.0 + (y % 3) * 0.2]);
  }
  addGrassTufts(THREE, scene, tuftSpots, '#6f8743', 64);

  if (mileLabel) {
    const sx = mileLabel === 'MILE 9' ? 2.45 : 3.25;
    const sy = mileLabel === 'MILE 9' ? 4.35 : 4.25;
    const post = new THREE.Mesh(bevelBoxGeo(THREE, 0.14, 1.68, 0.14, 0.025, 1), new THREE.MeshStandardMaterial({ color: '#ddd2ba', roughness: 0.85 }));
    post.position.copy(B2T([sx, sy + 0.13, 0.82])); post.castShadow = true; scene.add(post);
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#f2e8d2'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#3c2b1e'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118);
    g.fillStyle = '#231218'; g.font = 'bold 56px Georgia, serif'; g.textAlign = 'center'; g.fillText(mileLabel, 128, 82);
    const signTex = new THREE.CanvasTexture(c); signTex.colorSpace = THREE.SRGBColorSpace;
    const signBoard = new THREE.Mesh(bevelBoxGeo(THREE, 1.04, 0.52, 0.09, 0.02, 1), new THREE.MeshStandardMaterial({ color: '#dfd2b8', roughness: 0.84 }));
    signBoard.position.copy(B2T([sx, sy, 1.56])); scene.add(signBoard);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.46), new THREE.MeshBasicMaterial({ map: signTex }));
    face.position.copy(B2T([sx, sy - 0.048, 1.56])); scene.add(face);
  }

  const key = new THREE.DirectionalLight('#ffe2aa', 2.55);
  key.position.set(-9, 11, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -16; key.shadow.camera.right = 16; key.shadow.camera.top = 20; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#c6def5', '#c1925c', 1.22));
}

export function build(THREE, scene, mode = 'collapse') {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  buildRoadBase(THREE, scene, mode === 'mile9' ? 'MILE 9' : 'MILE 12');

  if (mode === 'collapse') {
    buildVintageCarV2(THREE, scene, [0.25, 11.4, 0], 0.25, '#344254', false);
    const dustM = new THREE.MeshBasicMaterial({ color: '#ddc298', transparent: true, opacity: 0.40 });
    const dustClouds = [
      [-1.0, 9.6, 0.78, 1.25], [1.2, 10.0, 0.95, 1.4], [0.1, 8.8, 1.2, 1.45],
      [-2.1, 9.2, 0.65, 1.1], [2.2, 9.1, 0.85, 1.2], [-0.4, 11.2, 1.75, 1.4],
    ];
    for (const [x, y, z, r] of dustClouds) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), dustM);
      m.scale.set(1.28, 0.65, 1.0); m.position.copy(B2T([x, y, z])); scene.add(m);
    }
    // Lone wooden water well on left shoulder (beveled roof!)
    const wm = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#725034', '#4a321e', [1, 1], 88), roughness: 0.9 });
    const st = new THREE.MeshStandardMaterial({ color: '#8f8b82', roughness: 0.92 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.82, 16), st);
    base.position.copy(B2T([-4.6, 10.5, 0.41])); base.castShadow = true; scene.add(base);
    for (const dx of [-0.62, 0.62]) {
      const p = new THREE.Mesh(bevelBoxGeo(THREE, 0.11, 1.5, 0.11, 0.02, 1), wm);
      p.position.copy(B2T([-4.6 + dx, 10.5, 1.45])); scene.add(p);
    }
    const rf = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.72, 4), new THREE.MeshStandardMaterial({ color: '#6b3b2d', roughness: 0.88 }));
    rf.rotation.y = Math.PI / 4; rf.position.copy(B2T([-4.6, 10.5, 2.48])); scene.add(rf);
  } else {
    buildVintageCarV2(THREE, scene, [-0.15, 3.25, 0], 0.14, '#ae3b32', true);
  }
}
