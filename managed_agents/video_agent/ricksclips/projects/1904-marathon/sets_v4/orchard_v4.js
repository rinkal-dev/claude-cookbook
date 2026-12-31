// House-Style v4 Set: Orchard Roadside (`11_carvajal_orchard_wide.png` & `12_carvajal_scissors_closeup.png`)
// Wires leafy_grass, bark_brown_02, weathered_brown_planks, metal_plate, gravelly_sand shoulder,
// contact AO decals under crate/apples/scraps/trees, AND exports `buildScissors(THREE, metalSet)` so
// `gate1_v3_page.html` can attach the scissors directly to Judge Boater's hand (ZERO floating scissors!).
import {
  bevelBoxGeo, loadPBRSet, cloneTexRepeat, addContactAO, addHitQualitySky,
  buildClusteredTreeV4, addGrassTufts, addLayeredRidgeHills,
} from './house_env.js';

export function buildScissorsMesh(THREE, metalSet) {
  const sg = new THREE.Group();
  const rn = cloneTexRepeat(metalSet, 1, 1);
  const bladeM = new THREE.MeshStandardMaterial({
    roughnessMap: rn.roughnessMap, normalMap: rn.normalMap, normalScale: new THREE.Vector2(0.25, 0.25),
    color: '#e8eff5', metalness: 0.42, roughness: 0.22, emissive: '#3a424a', emissiveIntensity: 0.18, envMapIntensity: 0.45,
  });
  const handleM = new THREE.MeshPhysicalMaterial({ color: '#c83a30', roughness: 0.28, clearcoat: 0.65, envMapIntensity: 0.42 });
  // Blades extend cleanly along +X from pivot; handles sit on -X right inside Judge's fist!
  for (const s of [-1, 1]) {
    const blade = new THREE.Mesh(bevelBoxGeo(THREE, 0.46, 0.062, 0.022, 0.008, 2), bladeM);
    blade.position.set(0.21, 0, 0); blade.rotation.z = s * 0.30; sg.add(blade);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.020, 10, 20), handleM);
    ring.position.set(-0.10, s * 0.088, 0); sg.add(ring);
  }
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.052, 12), new THREE.MeshStandardMaterial({ color: '#2b2830', metalness: 0.45, roughness: 0.38 }));
  pivot.rotation.x = Math.PI / 2; sg.add(pivot);
  return sg;
}

export async function build(THREE, scene, mode = 'wide') {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const [grassSet, dirtSet, barkSet, woodSet, metalSet] = await Promise.all([
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [22, 22] }),
    loadPBRSet(THREE, 'dirt_road__gravelly_sand', 'gravelly_sand', { repeat: [1.8, 18] }),
    loadPBRSet(THREE, 'tree_bark__bark_brown_02', 'bark_brown_02', { repeat: [1.4, 2.2] }),
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [1.8, 1.0] }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.2, 1.2], hasMetal: true }),
  ]);

  addHitQualitySky(THREE, scene, { mood: 'orchard', seed: 41 });
  scene.fog = new THREE.Fog('#dfd6b8', 22, 86);

  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ ...grassSet, color: new THREE.Color('#c2ca9a'), roughness: 0.96, envMapIntensity: 0.25 })
  );
  grass.rotation.x = -Math.PI / 2; grass.position.copy(B2T([0, 20, 0])); grass.receiveShadow = true; scene.add(grass);
  const dirt = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 140),
    new THREE.MeshStandardMaterial({ ...dirtSet, color: '#e2d0b4', roughness: 0.94, envMapIntensity: 0.24 })
  );
  dirt.rotation.x = -Math.PI / 2; dirt.rotation.z = -0.14; dirt.position.copy(B2T([-4.8, 18, 0.015])); dirt.receiveShadow = true; scene.add(dirt);

  const fenceMat = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 1, 1), color: '#c0a284', roughness: 0.90, envMapIntensity: 0.28 });
  for (let x = -12; x <= 14; x += 3.6) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.2, 8), fenceMat);
    p.position.copy(B2T([x, 8.2, 0.6])); p.castShadow = true; scene.add(p);
    addContactAO(THREE, scene, [x, 8.2, 0], 0.18, 0.18, 0.28);
    for (const rz of [0.42, 0.88]) {
      const r = new THREE.Mesh(bevelBoxGeo(THREE, 3.65, 0.09, 0.08, 0.015, 1), fenceMat);
      r.position.copy(B2T([x + 1.8, 8.2, rz])); scene.add(r);
    }
  }

  // Layered irregular orchard ridge hills + distant treeline silhouette card strip (no uniform spheres!)
  addLayeredRidgeHills(THREE, scene, {
    layers: [
      { y: 48, width: 155, height: 8.2, baseZ: -0.8, col: '#7d925c', seed: 23, treeline: true },
      { y: 68, width: 195, height: 11.4, baseZ: -1.1, col: '#95a076', seed: 47, treeline: false },
    ],
  });

  // Bark-textured clustered apple trees
  buildClusteredTreeV4(THREE, scene, [2.45, 3.2, 0], 1.22, barkSet, { apples: true, seed: 201 });
  buildClusteredTreeV4(THREE, scene, [-4.8, 10.5, 0], 1.30, barkSet, { apples: false, seed: 209 });
  buildClusteredTreeV4(THREE, scene, [6.6, 11.8, 0], 1.22, barkSet, { apples: true, seed: 215 });

  addGrassTufts(THREE, scene, [
    [-1.4, -0.4, 1.0], [-0.9, -0.9, 0.9], [0.0, -0.8, 1.1],
    [1.45, -0.4, 1.0], [1.65, 0.4, 1.2], [-1.7, 1.2, 1.1], [2.0, 2.2, 1.2],
  ], '#617f42', 88);

  // Beveled weathered-plank slatted apple crate + base AO + scattered red/green apples
  const crateMat = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 1.8, 1.1), color: '#e6caa8', roughness: 0.82, envMapIntensity: 0.34 });
  const crateX = mode === 'wide' ? 1.12 : 1.04;
  const crateY = mode === 'wide' ? -0.18 : -0.35;
  const crate = new THREE.Mesh(bevelBoxGeo(THREE, 0.72, 0.42, 0.54, 0.025, 2), crateMat);
  crate.position.copy(B2T([crateX, crateY, 0.21])); crate.rotation.y = -0.32; crate.castShadow = true; crate.receiveShadow = true; scene.add(crate);
  addContactAO(THREE, scene, [crateX, crateY, 0.0], 0.56, 0.44, 0.38, -0.32);

  const badCols = ['#849440', '#6d702d', '#9c6236', '#ae4032', '#687e38'];
  const apples = [
    [crateX - 0.44, crateY - 0.42], [crateX - 0.22, crateY - 0.50], [crateX - 0.02, crateY - 0.38],
    [crateX + 0.16, crateY - 0.52], [crateX - 0.62, crateY - 0.32], [crateX + 0.30, crateY - 0.24],
    [crateX - 0.02, crateY + 0.02], [crateX - 0.18, crateY + 0.04], [crateX + 0.15, crateY + 0.04],
  ];
  apples.forEach(([x, y], i) => {
    const z = i >= 6 ? 0.50 : 0.085;
    const ap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), new THREE.MeshPhysicalMaterial({ color: badCols[i % badCols.length], roughness: 0.40, clearcoat: 0.35, envMapIntensity: 0.38 }));
    ap.scale.set(1.04, 0.92, 1.04); ap.position.copy(B2T([x, y, z])); ap.castShadow = true; scene.add(ap);
    if (i < 6) addContactAO(THREE, scene, [x, y, 0.0], 0.12, 0.12, 0.36);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 6), new THREE.MeshStandardMaterial({ color: '#4a321e', roughness: 0.9 }));
    stem.position.copy(B2T([x, y, z + 0.088])); stem.rotation.z = 0.25; scene.add(stem);
  });

  // Soft flat grounded trouser-cuff cloth scraps + AO decals (ONLY on scissors beat!)
  if (mode === 'scissors') {
    const clothMat = new THREE.MeshStandardMaterial({ color: '#9c927d', roughness: 0.94, side: THREE.DoubleSide });
    const makeScrap = (x, y, w, h, rot, fold) => {
      const shape = new THREE.Shape();
      shape.moveTo(-w / 2, -h / 2);
      shape.quadraticCurveTo(0, -h / 2 - 0.025, w / 2, -h / 2 + 0.015);
      shape.lineTo(w / 2 - 0.02, h / 2);
      shape.quadraticCurveTo(0, h / 2 + 0.02, -w / 2 + 0.01, h / 2 - 0.015);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelSegments: 1 });
      geo.center();
      const m = new THREE.Mesh(geo, clothMat);
      m.rotation.set(-Math.PI / 2 + fold, rot, 0.05);
      m.position.copy(B2T([x, y, 0.018]));
      m.castShadow = true; m.receiveShadow = true; scene.add(m);
      addContactAO(THREE, scene, [x, y, 0.0], w * 0.65, h * 0.65, 0.30, rot);
    };
    makeScrap(-0.56, -0.34, 0.28, 0.16, 0.28, 0.05);
    makeScrap(-0.28, -0.52, 0.25, 0.14, -0.52, -0.04);
    makeScrap(-0.78, -0.22, 0.22, 0.14, 1.05, 0.04);
  }

  // Lighting (look_override.json): raking dappled orchard key + controlled grass bounce + tuned shadow biases
  const key = new THREE.DirectionalLight('#ffebc2', 2.55);
  key.position.set(-8.2, 7.8, 5.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00045; key.shadow.normalBias = 0.025;
  key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#b6daf4', '#4e6a36', 0.74));

  // Return metalSet so page.html can attach the 3D scissors DIRECTLY to Judge Boater's hand!
  return { metalSet };
}
