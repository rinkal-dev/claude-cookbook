// Gate 1 Poly Haven Look Test Set: KF4 Francis Field Stadium (Hicks & Trainer)
// Wires CC0 Poly Haven maps: mixed_brick_wall, weathered_brown_planks, leafy_grass, metal_plate.
// Restraint: envMapIntensity capped <= 0.45, clearcoat glass bottles, aid crate shifted right so Trainer reads cleanly!
import { bevelBoxGeo, makeCinderTrackTextures, makeSkullLabelTex, addCumulusSky } from '../sets_v2/materials_v2.js';
import { loadPBRSet } from './pbr_assets.js';

function cloneTexRepeat(src, rx, ry) {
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

export async function build(THREE, scene) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const [brickSet, woodSet, grassSet, metalSet] = await Promise.all([
    loadPBRSet(THREE, 'brick_wall__mixed_brick_wall', 'mixed_brick_wall', { repeat: [2.6, 1.3] }),
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [2.2, 1.0] }),
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [18, 14] }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.5, 1.5], hasMetal: true }),
  ]);

  const M = (col, r = 0.8, m = 0.0) => new THREE.MeshStandardMaterial({
    color: new THREE.Color(col), roughness: r, metalness: m, envMapIntensity: 0.35,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(metalSet, 1.4, 1.4),
    color: new THREE.Color('#e2bd55'),
    metalness: 0.65,
    roughness: 0.28,
    envMapIntensity: 0.45,
  });
  const add = (mesh, name, role, cast = true) => {
    mesh.name = name; mesh.userData.role = role; mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh;
  };
  const bBox = (name, role, w, d, h, at, mat, o = {}) => {
    const mesh = new THREE.Mesh(bevelBoxGeo(THREE, w, h, d, o.r ?? 0.025, 2), mat);
    mesh.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rz) mesh.rotation.y = o.rz;
    return add(mesh, name, role, o.cast ?? true);
  };
  const cyl = (name, role, r, h, at, mat, o = {}) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 20), mat);
    mesh.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.ry) mesh.rotation.z = o.ry;
    return add(mesh, name, role, o.cast ?? true);
  };

  addCumulusSky(THREE, scene, { top: '#5882ae', mid: '#9bb5ce', hor: '#eddbc0', haze: '#dfd0b4', cloudY: 22, cloudDist: 56, seed: 29 });
  scene.fog = new THREE.Fog('#e4cda9', 24, 88);

  const trackMats = makeCinderTrackTextures(THREE);
  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 48),
    new THREE.MeshStandardMaterial({ ...trackMats, color: new THREE.Color('#e6d7c4'), roughness: 0.94, envMapIntensity: 0.24 })
  );
  track.rotation.x = -Math.PI / 2; track.position.copy(B2T([0, 4, 0])); track.receiveShadow = true; scene.add(track);

  // Real leafy_grass meadow infield behind the track border
  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 120),
    new THREE.MeshStandardMaterial({ ...grassSet, color: new THREE.Color('#c2c89d'), roughness: 0.96, envMapIntensity: 0.25 })
  );
  turf.rotation.x = -Math.PI / 2; turf.position.copy(B2T([0, 22, -0.02])); turf.receiveShadow = true; scene.add(turf);

  // Crisp finish chalk stripe
  bBox('finish_chalk', 'stone', 12, 0.24, 0.016, [0, 0.2, 0], M('#f2ece0', 0.92), { cast: false, r: 0.005 });

  // Finish gantry posts + brushed brass caps + taut finish tape + bunting
  const whiteWood = M('#ece4d4', 0.72);
  for (const sx of [-2.85, 2.85]) {
    cyl('finish_post', 'wood', 0.09, 3.25, [sx, 0.55, 0], whiteWood);
    cyl('finish_cap', 'metal', 0.13, 0.14, [sx, 0.55, 3.21], brassMat);
  }
  bBox('finish_tape', 'cloth', 5.7, 0.03, 0.10, [0, 0.55, 1.05], new THREE.MeshBasicMaterial({ color: '#fbf8f0' }), { cast: false, r: 0.005 });
  bBox('gantry_beam', 'wood', 6.0, 0.16, 0.18, [0, 0.55, 3.12], new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 4, 0.4), color: '#a88468', roughness: 0.84, envMapIntensity: 0.34 }), { r: 0.02 });
  const bCols = ['#9c3f38', '#e8e0cf', '#3d587c'];
  for (let i = -6; i <= 6; i++) {
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 3), M(bCols[(i + 6) % 3], 0.88));
    tri.rotation.x = Math.PI; tri.position.copy(B2T([i * 0.44, 0.55, 2.93])); scene.add(tri);
  }

  // Real weathered_brown_planks tiered wooden bleachers + calmer crowd silhouettes
  const bleacherMatA = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 6, 0.8), color: new THREE.Color('#dec0a0'), roughness: 0.86, normalScale: new THREE.Vector2(0.85, 0.85), envMapIntensity: 0.30 });
  const bleacherMatB = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 6, 0.8), color: new THREE.Color('#cca988'), roughness: 0.88, normalScale: new THREE.Vector2(0.85, 0.85), envMapIntensity: 0.30 });
  for (let row = 0; row < 5; row++) {
    bBox(`bleacher_${row}`, 'wood', 18, 0.85, 0.42, [0, 9.2 + row * 0.88, row * 0.45], row % 2 ? bleacherMatA : bleacherMatB, { r: 0.02 });
    const sCols = ['#5e6d7d', '#8e5c4e', '#d6cab4', '#505e49', '#6e5c6b', '#b89a6a'];
    for (let x = -7.5; x <= 7.5; x += 1.05) {
      if ((Math.abs(Math.round(x * 3 + row * 5)) % 4) === 0) continue;
      bBox('spec_body', 'cloth', 0.38, 0.28, 0.52, [x + (row % 2) * 0.35, 9.15 + row * 0.88, row * 0.45 + 0.42], M(sCols[(Math.round(x + 10) + row) % sCols.length], 0.90), { cast: false, r: 0.05 });
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), M('#e8dfd2', 0.88));
      hd.position.copy(B2T([x + (row % 2) * 0.35, 9.15 + row * 0.88, row * 0.45 + 1.08])); scene.add(hd);
    }
  }

  // Real mixed_brick_wall 1904 Olympic pavilion with beveled stone cornice & dark arches
  const brickMat = new THREE.MeshStandardMaterial({
    ...brickSet,
    color: new THREE.Color('#d2c0b2'),
    roughness: 0.90,
    normalScale: new THREE.Vector2(1.05, 1.05),
    envMapIntensity: 0.32,
  });
  bBox('pavilion', 'brick', 9.6, 4.5, 4.4, [-2.2, 16.5, 0], brickMat, { r: 0.04 });
  bBox('pavilion_trim', 'stone', 9.95, 4.85, 0.40, [-2.2, 16.5, 4.22], M('#dfd3b9', 0.84), { r: 0.04 });
  for (const ax of [-4.9, -2.2, 0.5]) {
    bBox('pav_arch', 'glass', 1.6, 0.26, 2.5, [ax, 14.22, 0.4], M('#3d3338', 0.55), { cast: false, r: 0.06 });
  }
  cyl('flagpole', 'metal', 0.045, 3.6, [-2.2, 15.8, 4.4], brassMat);
  const flag = new THREE.Mesh(bevelBoxGeo(THREE, 1.1, 0.62, 0.04, 0.01, 1), M('#9e3e38', 0.88));
  flag.position.copy(B2T([-1.65, 15.8, 7.6])); scene.add(flag);

  // Foreground RIGHT aid table/crate (shifted clear of Trainer's body & legs!)
  const crateGroup = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 1.6, 1.2),
    color: new THREE.Color('#eed3b2'),
    roughness: 0.80,
    normalScale: new THREE.Vector2(0.9, 0.9),
    envMapIntensity: 0.36,
  });
  const crateTopMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 1.8, 1.0),
    color: new THREE.Color('#f5dfc2'),
    roughness: 0.72,
    normalScale: new THREE.Vector2(0.75, 0.75),
    envMapIntensity: 0.38,
  });
  const cPut = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, z, -y); mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true; crateGroup.add(mesh); return mesh;
  };
  cPut(bevelBoxGeo(THREE, 0.96, 0.66, 0.64, 0.03, 2), crateMat, 0, 0, 0.33);
  cPut(bevelBoxGeo(THREE, 1.06, 0.07, 0.72, 0.02, 2), crateTopMat, 0, 0, 0.69);
  // Brushed brass corner bands on the aid crate for period hardware detail
  for (const sx of [-0.47, 0.47]) for (const sy of [-0.31, 0.31]) {
    cPut(new THREE.BoxGeometry(0.055, 0.65, 0.055), brassMat, sx, sy, 0.33);
  }
  // Brass serving tray + 3 raw eggs
  cPut(new THREE.CylinderGeometry(0.165, 0.145, 0.03, 22), brassMat, -0.27, -0.06, 0.74);
  const dishM = M('#efe8d8', 0.48);
  cPut(new THREE.CylinderGeometry(0.13, 0.115, 0.032, 20), dishM, -0.27, -0.06, 0.76);
  for (const [ex, ey] of [[-0.31, -0.09], [-0.23, -0.06], [-0.27, -0.01]]) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), new THREE.MeshPhysicalMaterial({ color: '#f6e7ca', roughness: 0.28, clearcoat: 0.35, envMapIntensity: 0.40 }));
    egg.scale.set(0.84, 1.24, 0.84); egg.position.set(ex, 0.825, -ey); egg.castShadow = true; crateGroup.add(egg);
  }
  // Clearcoat glass amber brandy bottle (reflects afternoon HDRI softly!)
  const brandyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#9c4c18'),
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.92,
    envMapIntensity: 0.45,
    emissive: new THREE.Color('#2d1100'),
    emissiveIntensity: 0.08,
  });
  const brPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0.075, 0.20), new THREE.Vector2(0.033, 0.26), new THREE.Vector2(0.033, 0.38), new THREE.Vector2(0.042, 0.39)];
  cPut(new THREE.LatheGeometry(brPts, 28), brandyMat, 0.01, 0.05, 0.725);
  cPut(new THREE.CylinderGeometry(0.030, 0.025, 0.048, 16), M('#a87e4c', 0.88), 0.01, 0.05, 1.135);
  // Clearcoat glass green skull-labeled strychnine bottle
  const strychMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3ca248'),
    roughness: 0.10,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.95,
    envMapIntensity: 0.45,
    emissive: new THREE.Color('#0a280c'),
    emissiveIntensity: 0.08,
  });
  const stPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.098, 0), new THREE.Vector2(0.098, 0.22), new THREE.Vector2(0.042, 0.29), new THREE.Vector2(0.042, 0.39), new THREE.Vector2(0.050, 0.40)];
  cPut(new THREE.LatheGeometry(stPts, 28), strychMat, 0.28, -0.05, 0.725);
  cPut(new THREE.CylinderGeometry(0.038, 0.033, 0.056, 16), M('#9c7045', 0.88), 0.28, -0.05, 1.145);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.132, 0.132), new THREE.MeshBasicMaterial({ map: makeSkullLabelTex(THREE) }));
  lbl.position.set(0.28, 0.86, 0.152); crateGroup.add(lbl);

  // Brass foil neck ring highlight on both bottles
  cPut(new THREE.CylinderGeometry(0.036, 0.036, 0.038, 18), brassMat, 0.01, 0.05, 1.08);
  cPut(new THREE.CylinderGeometry(0.045, 0.045, 0.042, 18), brassMat, 0.28, -0.05, 1.09);

  // Positioned clearly on the RIGHT side so Trainer stands unobstructed!
  crateGroup.position.copy(B2T([1.06, -0.42, 0]));
  crateGroup.rotation.y = -0.22;
  scene.add(crateGroup);

  // Foreground LEFT: vintage tripod camera box with brass lens bezel
  for (const ang of [0, 2.1, 4.2]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 1.38, 8), M('#5a3b24', 0.85));
    leg.position.copy(B2T([-2.12 + Math.cos(ang) * 0.28, -0.45 + Math.sin(ang) * 0.28, 0.62]));
    leg.rotation.set(Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28); scene.add(leg);
  }
  bBox('cam_box', 'wood', 0.34, 0.42, 0.30, [-2.12, -0.45, 1.24], M('#3c271b', 0.72), { r: 0.025 });
  cyl('cam_lens', 'metal', 0.08, 0.12, [-1.94, -0.45, 1.39], brassMat, { ry: Math.PI / 2 });

  const key = new THREE.DirectionalLight('#ffe8c4', 2.30);
  key.position.set(-7, 10, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#c4dcf2', '#ad845a', 1.34));
}
