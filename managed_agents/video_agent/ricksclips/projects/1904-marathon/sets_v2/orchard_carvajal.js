// Gate 1 FIX v2 set: Orchard Roadside & Shaded Grass (KF5: Félix Carvajal + scissors + bad apples)
// Upgrades: clustered bark apple trees (NO bare spheres!), beveled plank apple crate, soft flat cloth
// trouser-cuff scraps (NO cylinders!), gleaming beveled scissors, cumulus clouds, and grass tufts.
import {
  bevelBoxGeo, makeWoodTextures, addCumulusSky, buildClusteredTree, addGrassTufts,
} from './materials_v2.js';

export function build(THREE, scene) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const M = (col, r = 0.86, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m });

  addCumulusSky(THREE, scene, { top: '#578bc2', mid: '#a0c0de', hor: '#eedfc2', haze: '#dfd5b8', cloudY: 22, cloudDist: 56, seed: 41 });
  scene.fog = new THREE.Fog('#dfd8b8', 22, 82);

  // Calmer sunlit orchard grass + dusty road edge curving along left side
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), M('#6f924b', 0.95));
  grass.rotation.x = -Math.PI / 2; grass.position.copy(B2T([0, 20, 0])); grass.receiveShadow = true; scene.add(grass);
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 140), M('#bfa074', 0.95));
  dirt.rotation.x = -Math.PI / 2; dirt.rotation.z = -0.14; dirt.position.copy(B2T([-4.6, 18, 0.015])); dirt.receiveShadow = true; scene.add(dirt);

  // Split-rail fence with wood grain
  const woodM = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#6f4f34', '#4a321e', [1, 1], 53), roughness: 0.9 });
  for (let x = -12; x <= 14; x += 3.6) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.2, 8), woodM);
    p.position.copy(B2T([x, 8.2, 0.6])); p.castShadow = true; scene.add(p);
    for (const rz of [0.42, 0.88]) {
      const r = new THREE.Mesh(bevelBoxGeo(THREE, 3.65, 0.09, 0.08, 0.015, 1), woodM);
      r.position.copy(B2T([x + 1.8, 8.2, rz])); scene.add(r);
    }
  }

  // Rolling distant hills
  for (let i = -3; i <= 3; i++) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(16, 18, 12), M(i % 2 ? '#7f9860' : '#8ea06e', 0.96));
    h.scale.set(1.5, 0.36, 0.85); h.position.copy(B2T([i * 19, 52 + (Math.abs(i) % 2) * 8, -1.0])); scene.add(h);
  }

  // Clustered foliage + bark apple trees!
  buildClusteredTree(THREE, scene, [2.35, 3.2, 0], 1.18, { apples: true, seed: 201 });
  buildClusteredTree(THREE, scene, [-5.4, 11.5, 0], 1.28, { apples: false, seed: 209 });
  buildClusteredTree(THREE, scene, [6.8, 12.2, 0], 1.22, { apples: true, seed: 215 });

  // Orchard grass tufts around foreground props & feet
  addGrassTufts(THREE, scene, [
    [-1.4, -0.4, 1.0], [-0.9, -0.9, 0.9], [0.0, -0.8, 1.1],
    [1.45, -0.4, 1.0], [1.65, 0.4, 1.2], [-1.7, 1.2, 1.1], [2.0, 2.2, 1.2],
  ], '#5f823e', 88);

  // Beveled slatted plank apple crate + bruised bad apples
  const crateMat = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#9b7243', '#5c3e1e', [2, 1], 91), roughness: 0.84 });
  const crate = new THREE.Mesh(bevelBoxGeo(THREE, 0.72, 0.42, 0.54, 0.025, 2), crateMat);
  crate.position.copy(B2T([0.82, -0.22, 0.21])); crate.rotation.y = -0.32; crate.castShadow = true; crate.receiveShadow = true; scene.add(crate);
  const badCols = ['#879440', '#6d702d', '#986035', '#aa4432', '#5f4f2b'];
  const apples = [
    [0.48, -0.58], [0.64, -0.68], [0.80, -0.55], [0.96, -0.70], [0.36, -0.46],
    [1.08, -0.42], [0.82, -0.22], [0.66, -0.18], [0.98, -0.20], [0.58, -0.78],
  ];
  apples.forEach(([x, y], i) => {
    const z = i >= 6 && i <= 8 ? 0.50 : 0.085;
    const ap = new THREE.Mesh(new THREE.SphereGeometry(0.084, 12, 10), M(badCols[i % badCols.length], 0.55));
    ap.scale.set(1.04, 0.92, 1.04);
    ap.position.copy(B2T([x, y, z])); ap.castShadow = true; scene.add(ap);
    // Tiny brown stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 6), M('#4a321e', 0.9));
    stem.position.copy(B2T([x, y, z + 0.09])); stem.rotation.z = 0.25; scene.add(stem);
  });

  // Gleaming beveled scissors
  const sg = new THREE.Group();
  const bladeM = M('#dce2ea', 0.26, 0.22), handleM = M('#be3830', 0.36);
  for (const s of [-1, 1]) {
    const blade = new THREE.Mesh(bevelBoxGeo(THREE, 0.56, 0.075, 0.025, 0.01, 2), bladeM);
    blade.position.set(0.22, 0, 0); blade.rotation.z = s * 0.24; sg.add(blade);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.024, 10, 20), handleM);
    ring.position.set(-0.20, s * 0.11, 0); sg.add(ring);
  }
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 12), M('#333038', 0.4, 0.3));
  pivot.rotation.x = Math.PI / 2; sg.add(pivot);
  sg.position.copy(B2T([-0.08, -0.35, 0.56])); sg.rotation.set(0, 0.08, 0.38); scene.add(sg);

  // Soft FLAT cloth trouser-cuff scraps on the grass (NOT cylinders!)
  const clothMat = M('#9f947f', 0.92);
  clothMat.side = THREE.DoubleSide;
  const makeScrap = (x, y, w, h, rot, fold) => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, -h / 2);
    shape.quadraticCurveTo(0, -h / 2 - 0.025, w / 2, -h / 2 + 0.015);
    shape.lineTo(w / 2 - 0.02, h / 2);
    shape.quadraticCurveTo(0, h / 2 + 0.02, -w / 2 + 0.01, h / 2 - 0.015);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
    geo.center();
    const m = new THREE.Mesh(geo, clothMat);
    m.rotation.set(-Math.PI / 2 + fold, rot, 0.06);
    m.position.copy(B2T([x, y, 0.018]));
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
  };
  makeScrap(-0.62, -0.58, 0.28, 0.16, 0.28, 0.06);
  makeScrap(-0.34, -0.76, 0.25, 0.14, -0.52, -0.05);
  makeScrap(-0.84, -0.42, 0.22, 0.14, 1.05, 0.04);

  const key = new THREE.DirectionalLight('#fff0cc', 2.35);
  key.position.set(-8, 9.5, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#c2e2f8', '#5f7e40', 1.30));
}
