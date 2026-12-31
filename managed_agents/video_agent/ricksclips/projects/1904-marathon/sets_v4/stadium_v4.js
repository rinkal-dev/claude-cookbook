// House-Style v4 Set: Francis Field Stadium (`02_stadium_wide_start`, `03_starting_line_tension`,
// `13_hicks_strychnine_mix_cu`, `14_hicks_trainer_stadium`).
// Fine PBR terracotta cinder track (from gravelly_sand — ZERO procedural dots!), mixed_brick_wall pavilion with
// recessed trim/cornice, weathered_brown_planks bleachers & aid crate, softly desaturated crowd, clearcoat bottles,
// mixing cup/spoon prop close-up, and tight contact AO rings under every bottle, plate, crate, and post!
import { makeSkullLabelTex } from '../sets_v2/materials_v2.js';
import {
  bevelBoxGeo, loadPBRSet, cloneTexRepeat, addContactAO, addContactAOLocal,
  addHitQualitySky, makeFineCinderTrackMat, mulberry32,
  buildClusteredTreeV4, addLayeredRidgeHills,
} from './house_env.js';

export async function build(THREE, scene, mode = 'finish', opts = {}) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const [brickSet, woodSet, grassSet, dirtSet, metalSet, barkSet] = await Promise.all([
    loadPBRSet(THREE, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall', { repeat: [2.6, 1.3] }),
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [2.2, 1.0] }),
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [20, 16] }),
    loadPBRSet(THREE, 'dirt_road__gravelly_sand', 'gravelly_sand', { repeat: [5, 10] }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.5, 1.5], hasMetal: true }),
    loadPBRSet(THREE, 'tree_bark__bark_brown_02', 'bark_brown_02', { repeat: [1.4, 2.2] }),
  ]);
  const olympicAerial = mode === 'olympic_aerial';
  const wideView = mode === 'start_wide' || olympicAerial;

  const M = (col, r = 0.85, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m, envMapIntensity: 0.30 });
  const metalRn = cloneTexRepeat(metalSet, 1.4, 1.4);
  const brassMat = new THREE.MeshStandardMaterial({
    roughnessMap: metalRn.roughnessMap, normalMap: metalRn.normalMap, normalScale: new THREE.Vector2(0.32, 0.32),
    color: new THREE.Color('#f0c654'), metalness: 0.40, roughness: 0.30, emissive: '#4a3204', emissiveIntensity: 0.12, envMapIntensity: 0.45,
  });
  const add = (mesh, name, cast = true) => { mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh; };
  const bBox = (name, w, d, h, at, mat, o = {}) => {
    const mesh = new THREE.Mesh(bevelBoxGeo(THREE, w, h, d, o.r ?? 0.025, 2), mat);
    mesh.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rz) mesh.rotation.y = o.rz;
    return add(mesh, name, o.cast ?? true);
  };
  const cyl = (name, r, h, at, mat, o = {}) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 20), mat);
    mesh.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.ry) mesh.rotation.z = o.ry;
    return add(mesh, name, o.cast ?? true);
  };

  addHitQualitySky(THREE, scene, { mood: 'afternoon', seed: 29 });
  scene.fog = new THREE.Fog('#e3cda9', 26, 96);

  // Fine PBR cinder track (ZERO procedural dots!) + crisp chalk lane lines
  const track = new THREE.Mesh(new THREE.PlaneGeometry(24, 48), makeFineCinderTrackMat(THREE, dirtSet, [5.5, 11]));
  track.rotation.x = -Math.PI / 2; track.position.copy(B2T([0, 4, 0])); track.receiveShadow = true; scene.add(track);
  const laneMat = new THREE.MeshBasicMaterial({ color: '#f2ece0', transparent: true, opacity: 0.85, depthWrite: false });
  for (let lx = -4.5; lx <= 4.5; lx += 1.5) {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 36), laneMat);
    lane.rotation.x = -Math.PI / 2; lane.position.copy(B2T([lx, 4, 0.01])); scene.add(lane);
  }
  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 120),
    new THREE.MeshStandardMaterial({ ...grassSet, color: new THREE.Color('#c2c89d'), roughness: 0.96, envMapIntensity: 0.24 })
  );
  turf.rotation.x = -Math.PI / 2; turf.position.copy(B2T([0, 22, -0.02])); turf.receiveShadow = true; scene.add(turf);

  // Start / finish chalk stripe
  bBox('chalk_line', 12, 0.22, 0.016, [0, 0.2, 0], M('#f2ece0', 0.92), { cast: false, r: 0.005 });

  // Gantry posts + contact AO + brushed brass finials + bunting (+ diegetic Cinzel banner on olympic_aerial!)
  const whiteWood = M('#ece4d4', 0.72);
  const span = wideView ? 3.8 : 2.9;
  for (const sx of [-span, span]) {
    cyl('finish_post', 0.09, 3.28, [sx, 0.55, 0], whiteWood);
    cyl('finish_cap', 0.13, 0.14, [sx, 0.55, 3.24], brassMat);
    addContactAO(THREE, scene, [sx, 0.55, 0], 0.22, 0.22, 0.36);
  }
  bBox('gantry_beam', span * 2 + 0.32, 0.16, 0.18, [0, 0.55, 3.14], new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 4, 0.4), color: '#a88468', roughness: 0.84, envMapIntensity: 0.34 }), { r: 0.02 });
  const bCols = ['#9c3f38', '#e8e0cf', '#3d587c'];
  const nTri = Math.floor(span * 2 / 0.44);
  const triMeshes = [];
  for (let i = -Math.floor(nTri / 2); i <= Math.floor(nTri / 2); i++) {
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 3), M(bCols[(i + 12) % 3], 0.88));
    tri.rotation.x = Math.PI; tri.position.copy(B2T([i * 0.44, 0.55, 2.95])); scene.add(tri);
    triMeshes.push(tri);
  }
  if (olympicAerial && opts.bannerTex) {
    const banGeo = new THREE.PlaneGeometry(5.6, 0.72, 16, 2);
    const ban = new THREE.Mesh(banGeo, new THREE.MeshStandardMaterial({ map: opts.bannerTex, roughness: 0.88, side: THREE.DoubleSide, envMapIntensity: 0.20 }));
    ban.position.copy(B2T([0, 0.44, 3.62]));
    ban.castShadow = true;
    scene.add(ban);
  }
  if (mode === 'finish') {
    bBox('finish_tape', span * 2, 0.03, 0.10, [0, 0.55, 1.05], new THREE.MeshBasicMaterial({ color: '#fbf8f0' }), { cast: false, r: 0.005 });
  }

  // Tiered weathered_brown_planks bleachers + SOFTLY DESATURATED quieted cheering spectators (never distract behind heroes!)
  const bleacherMatA = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 6, 0.8), color: '#dec0a0', roughness: 0.86, envMapIntensity: 0.28 });
  const bleacherMatB = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 6, 0.8), color: '#cca988', roughness: 0.88, envMapIntensity: 0.28 });
  addContactAO(THREE, scene, [0, 9.0, 0], 9.8, 0.9, 0.32);
  const specCols = ['#7c838a', '#9c837c', '#bfb8aa', '#767f74', '#867e85', '#a69884'];
  const rng = mulberry32(99);
  const crowdGroups = [];
  for (let row = 0; row < 5; row++) {
    bBox(`bleacher_${row}`, 18, 0.85, 0.42, [0, 9.2 + row * 0.88, row * 0.45], row % 2 ? bleacherMatA : bleacherMatB, { r: 0.02 });
    const density = wideView ? 0.90 : 0.72;
    for (let x = -7.6; x <= 7.6; x += 0.95) {
      if (rng() > density) continue;
      const sx = x + (row % 2) * 0.3;
      const sy = 9.15 + row * 0.88;
      const sz = row * 0.45 + 0.42;
      const bCol = specCols[(Math.round(x + 12) + row) % specCols.length];
      const spG = new THREE.Group();
      const body = new THREE.Mesh(bevelBoxGeo(THREE, 0.36, 0.48, 0.24, 0.06, 2), M(bCol, 0.92));
      body.position.y = 0.24; spG.add(body);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), M('#dad2c6', 0.92));
      hd.position.y = 0.62; spG.add(hd);
      if (wideView && rng() > 0.56) {
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.025, 10), M('#c9b892', 0.92));
        brim.position.y = 0.72; spG.add(brim);
      }
      spG.position.copy(B2T([sx, sy, sz]));
      scene.add(spG);
      crowdGroups.push({ g: spG, baseY: spG.position.y, phase: sx * 0.7 + row * 1.1 });
    }
  }

  // Mixed brick pavilion with recessed arched windows, pilasters & stepped limestone cornice!
  const brickMat = new THREE.MeshStandardMaterial({
    ...brickSet, color: new THREE.Color('#d2c0b2'), roughness: 0.90,
    normalScale: new THREE.Vector2(1.05, 1.05), envMapIntensity: 0.32,
  });
  const trimStone = M('#e2d6be', 0.84);
  bBox('pavilion', 10.6, 4.6, 4.5, [-2.0, 16.5, 0], brickMat, { r: 0.04 });
  addContactAO(THREE, scene, [-2.0, 14.2, 0], 5.8, 0.8, 0.34);
  bBox('pav_base', 10.9, 4.9, 0.36, [-2.0, 16.5, 0], trimStone, { r: 0.03 });
  bBox('pav_cornice_a', 10.95, 4.95, 0.22, [-2.0, 16.5, 4.26], trimStone, { r: 0.03 });
  bBox('pav_cornice_b', 11.2, 5.2, 0.20, [-2.0, 16.5, 4.46], trimStone, { r: 0.03 });
  // Pilasters dividing bays
  for (const px of [-6.9, -3.6, -0.4, 2.9]) {
    bBox('pav_pilaster', 0.38, 0.22, 4.1, [px, 14.16, 0.34], trimStone, { cast: false, r: 0.025 });
  }
  for (const ax of [-5.25, -2.0, 1.25]) {
    // Stone reveal frame + recessed dark arch glass
    bBox('pav_frame', 1.88, 0.20, 2.66, [ax, 14.18, 0.36], trimStone, { cast: false, r: 0.06 });
    bBox('pav_arch', 1.56, 0.26, 2.38, [ax, 14.20, 0.42], new THREE.MeshPhysicalMaterial({ color: '#393238', roughness: 0.22, clearcoat: 0.7, envMapIntensity: 0.45 }), { cast: false, r: 0.06 });
  }
  cyl('flagpole', 0.048, 3.8, [-2.0, 15.8, 4.66], brassMat);
  const flag = new THREE.Mesh(bevelBoxGeo(THREE, 1.15, 0.64, 0.04, 0.01, 1), M('#9e3e38', 0.88));
  flag.position.copy(B2T([-1.42, 15.8, 8.0])); scene.add(flag);

  // Layered Missouri ridge hills + distant treeline + clustered bark trees framing Olympic grounds on olympic_aerial!
  if (olympicAerial) {
    addLayeredRidgeHills(THREE, scene, {
      layers: [
        { y: 46, width: 140, height: 8.6, baseZ: -0.6, col: '#848f68', seed: 19, treeline: true },
        { y: 68, width: 185, height: 12.2, baseZ: -1.0, col: '#9ca285', seed: 41, treeline: false },
      ],
    });
    const treeList = [[-11.8, 13.5, 1.25, 501], [-9.2, 17.8, 1.15, 507], [7.8, 14.5, 1.32, 513], [11.2, 18.2, 1.18, 521]];
    for (const [tx, ty, ts, sd] of treeList) buildClusteredTreeV4(THREE, scene, [tx, ty, 0], ts, barkSet, { seed: sd });
    // Secondary flagpole flanking right pavilion corner
    cyl('flagpole_r', 0.044, 3.4, [3.4, 15.8, 4.46], brassMat);
    const flagR = new THREE.Mesh(bevelBoxGeo(THREE, 0.98, 0.56, 0.04, 0.01, 1), M('#3d587c', 0.88));
    flagR.position.copy(B2T([3.88, 15.8, 7.4])); scene.add(flagR);
  }

  // Aid crate with raw eggs, clearcoat brandy, skull strychnine & mixing cup (for finish & mix_cu!)
  if (mode === 'finish' || mode === 'mix_cu') {
    const crateGroup = new THREE.Group();
    const crateMat = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 1.6, 1.2), color: '#eed3b2', roughness: 0.80, normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 0.36 });
    const crateTopMat = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 1.8, 1.0), color: '#f5dfc2', roughness: 0.72, normalScale: new THREE.Vector2(0.75, 0.75), envMapIntensity: 0.38 });
    const cPut = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, z, -y); mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = true; mesh.receiveShadow = true; crateGroup.add(mesh); return mesh;
    };
    addContactAOLocal(THREE, crateGroup, 0, 0.012, 0, 0.76, 0.56, 0.40);
    cPut(bevelBoxGeo(THREE, 0.96, 0.66, 0.64, 0.03, 2), crateMat, 0, 0, 0.33);
    cPut(bevelBoxGeo(THREE, 1.06, 0.07, 0.72, 0.02, 2), crateTopMat, 0, 0, 0.69);
    for (const sx of [-0.47, 0.47]) for (const sy of [-0.31, 0.31]) {
      cPut(new THREE.BoxGeometry(0.055, 0.65, 0.055), brassMat, sx, sy, 0.33);
    }

    // Brass tray + saucer + raw eggs + tight contact AO rings!
    addContactAOLocal(THREE, crateGroup, -0.27, 0.728, 0.06, 0.19, 0.19, 0.46);
    cPut(new THREE.CylinderGeometry(0.165, 0.145, 0.03, 22), brassMat, -0.27, -0.06, 0.74);
    cPut(new THREE.CylinderGeometry(0.13, 0.115, 0.032, 20), M('#efe8d8', 0.48), -0.27, -0.06, 0.76);
    for (const [ex, ey] of [[-0.31, -0.09], [-0.23, -0.06], [-0.27, -0.01]]) {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), new THREE.MeshPhysicalMaterial({ color: '#f6e7ca', roughness: 0.26, clearcoat: 0.45, envMapIntensity: 0.42 }));
      egg.scale.set(0.84, 1.24, 0.84); egg.position.set(ex, 0.825, -ey); egg.castShadow = true; crateGroup.add(egg);
    }

    // Mixing tin cup + brass spoon shifted clearly left of BRANDY label so every label reads 100%!
    const cupX = mode === 'mix_cu' ? -0.10 : -0.02;
    const cupZ = mode === 'mix_cu' ? 0.17 : 0.14;
    addContactAOLocal(THREE, crateGroup, cupX, 0.728, cupZ, 0.095, 0.095, 0.48);
    const mixCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.058, 0.115, 20),
      new THREE.MeshStandardMaterial({ roughnessMap: metalRn.roughnessMap, normalMap: metalRn.normalMap, normalScale: new THREE.Vector2(0.3, 0.3), color: '#d8e4ec', metalness: 0.36, roughness: 0.26, emissive: '#222c34', emissiveIntensity: 0.12, envMapIntensity: 0.45 })
    );
    mixCup.position.set(cupX, 0.782, cupZ); mixCup.castShadow = true; crateGroup.add(mixCup);
    const mixLiq = new THREE.Mesh(new THREE.CircleGeometry(0.062, 18), new THREE.MeshPhysicalMaterial({ color: '#e4b94c', roughness: 0.14, clearcoat: 1.0, envMapIntensity: 0.45 }));
    mixLiq.rotation.x = -Math.PI / 2; mixLiq.position.set(cupX, 0.838, cupZ); crateGroup.add(mixLiq);
    const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), brassMat);
    spoon.position.set(cupX + 0.025, 0.895, cupZ); spoon.rotation.z = -0.35; crateGroup.add(spoon);

    // Clearcoat glass amber brandy bottle + tight AO ring
    addContactAOLocal(THREE, crateGroup, 0.04, 0.728, -0.05, 0.11, 0.11, 0.48);
    const brandyMat = new THREE.MeshPhysicalMaterial({ color: '#9c4c18', roughness: 0.12, metalness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.06, reflectivity: 0.92, emissive: '#2d1100', emissiveIntensity: 0.08, envMapIntensity: 0.45 });
    const brPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0.075, 0.20), new THREE.Vector2(0.033, 0.26), new THREE.Vector2(0.033, 0.38), new THREE.Vector2(0.042, 0.39)];
    cPut(new THREE.LatheGeometry(brPts, 28), brandyMat, 0.04, 0.05, 0.725);
    cPut(new THREE.CylinderGeometry(0.030, 0.025, 0.048, 16), M('#a87e4c', 0.88), 0.04, 0.05, 1.135);
    cPut(new THREE.CylinderGeometry(0.036, 0.036, 0.038, 18), brassMat, 0.04, 0.05, 1.08);
    // Amber bottle paper label
    const bLblC = document.createElement('canvas'); bLblC.width = 160; bLblC.height = 100; const bg = bLblC.getContext('2d');
    bg.fillStyle = '#f2e2c2'; bg.fillRect(0, 0, 160, 100); bg.strokeStyle = '#5c3114'; bg.lineWidth = 6; bg.strokeRect(4, 4, 152, 92);
    bg.fillStyle = '#421f0a'; bg.font = 'bold 26px Georgia, serif'; bg.textAlign = 'center'; bg.fillText('BRANDY', 80, 58);
    const bLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.068), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bLblC) }));
    bLbl.position.set(0.04, 0.84, 0.027); crateGroup.add(bLbl);

    // Clearcoat glass green skull strychnine bottle + tight AO ring
    addContactAOLocal(THREE, crateGroup, 0.30, 0.728, 0.05, 0.13, 0.13, 0.48);
    const strychMat = new THREE.MeshPhysicalMaterial({ color: '#3ca248', roughness: 0.10, metalness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.05, reflectivity: 0.95, emissive: '#0a280c', emissiveIntensity: 0.08, envMapIntensity: 0.45 });
    const stPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.098, 0), new THREE.Vector2(0.098, 0.22), new THREE.Vector2(0.042, 0.29), new THREE.Vector2(0.042, 0.39), new THREE.Vector2(0.050, 0.40)];
    cPut(new THREE.LatheGeometry(stPts, 28), strychMat, 0.30, -0.05, 0.725);
    cPut(new THREE.CylinderGeometry(0.038, 0.033, 0.056, 16), M('#9c7045', 0.88), 0.30, -0.05, 1.145);
    cPut(new THREE.CylinderGeometry(0.045, 0.045, 0.042, 18), brassMat, 0.30, -0.05, 1.09);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.132, 0.132), new THREE.MeshBasicMaterial({ map: makeSkullLabelTex(THREE) }));
    lbl.position.set(0.30, 0.86, 0.152); crateGroup.add(lbl);

    crateGroup.position.copy(B2T(mode === 'mix_cu' ? [0.0, 0.0, 0] : [1.06, -0.42, 0]));
    crateGroup.rotation.y = mode === 'mix_cu' ? -0.10 : -0.22;
    scene.add(crateGroup);
  }

  // Vintage tripod camera on left foreground for finish
  if (mode === 'finish') {
    for (const ang of [0, 2.1, 4.2]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 1.38, 8), M('#5a3b24', 0.85));
      leg.position.copy(B2T([-2.12 + Math.cos(ang) * 0.28, -0.45 + Math.sin(ang) * 0.28, 0.62]));
      leg.rotation.set(Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28); scene.add(leg);
    }
    bBox('cam_box', 0.34, 0.42, 0.30, [-2.12, -0.45, 1.24], M('#3c271b', 0.72), { r: 0.025 });
    cyl('cam_lens', 0.08, 0.12, [-1.94, -0.45, 1.39], brassMat, { ry: Math.PI / 2 });
  }

  // Lighting (look_override.json): raking directional key + controlled bounce fill + tuned shadow biases
  const key = new THREE.DirectionalLight('#ffe4bc', 2.60);
  key.position.set(-8.5, 8.6, 5.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00045; key.shadow.normalBias = 0.025;
  key.shadow.camera.left = -14; key.shadow.camera.right = 14; key.shadow.camera.top = 14; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#bdd5ee', '#8d6746', 0.80));
  return { flag, triMeshes, crowdGroups };
}
