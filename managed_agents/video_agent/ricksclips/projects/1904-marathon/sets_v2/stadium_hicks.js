// Gate 1 FIX v2 set: Francis Field Stadium Finish Line (KF4: Thomas Hicks + locked banker Trainer)
// Upgrades: cinder track grain/bump, brick pavilion texture/bump, wood bleachers/crate planks,
// beveled camera/crate edges, cumulus clouds, lathe brandy/strychnine glass bottles.
import {
  bevelBoxGeo, makeCinderTrackTextures, makeBrickTextures, makeWoodTextures,
  makeSkullLabelTex, addCumulusSky,
} from './materials_v2.js';

export function build(THREE, scene) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const M = (col, r = 0.8, m = 0.0, em = null, emI = 0) => new THREE.MeshStandardMaterial({
    color: new THREE.Color(col), roughness: r, metalness: m,
    ...(em ? { emissive: new THREE.Color(em), emissiveIntensity: emI } : {}),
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

  addCumulusSky(THREE, scene, { top: '#5386bf', mid: '#9abbd9', hor: '#eeddc1', haze: '#dfd0b4', cloudY: 22, cloudDist: 56, seed: 29 });
  scene.fog = new THREE.Fog('#e5cea8', 24, 88);

  const trackMats = makeCinderTrackTextures(THREE);
  const track = new THREE.Mesh(new THREE.PlaneGeometry(24, 48), new THREE.MeshStandardMaterial({ ...trackMats, roughness: 0.94 }));
  track.rotation.x = -Math.PI / 2; track.position.copy(B2T([0, 4, 0])); track.receiveShadow = true; scene.add(track);
  const turf = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), M('#6f8f4e', 0.95));
  turf.rotation.x = -Math.PI / 2; turf.position.copy(B2T([0, 22, -0.02])); turf.receiveShadow = true; scene.add(turf);

  // White finish chalk stripe
  bBox('finish_chalk', 'stone', 12, 0.24, 0.016, [0, 0.2, 0], M('#f2ece0', 0.92), { cast: false, r: 0.005 });

  // Finish gantry posts + taut finish tape + bunting
  const whiteWood = M('#ece4d4', 0.72);
  const brassM = M('#dfb342', 0.30, 0.24);
  for (const sx of [-2.5, 2.5]) {
    cyl('finish_post', 'wood', 0.09, 3.2, [sx, 0.55, 0], whiteWood);
    cyl('finish_cap', 'metal', 0.13, 0.14, [sx, 0.55, 3.16], brassM);
  }
  bBox('finish_tape', 'cloth', 5.0, 0.03, 0.10, [0, 0.55, 1.05], new THREE.MeshBasicMaterial({ color: '#fbf8f0' }), { cast: false, r: 0.005 });
  bBox('gantry_beam', 'wood', 5.3, 0.16, 0.18, [0, 0.55, 3.05], M('#4a3222', 0.8), { r: 0.02 });
  const bCols = ['#a83630', '#ede6d6', '#33527d'];
  for (let i = -5; i <= 5; i++) {
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 3), M(bCols[(i + 6) % 3], 0.86));
    tri.rotation.x = Math.PI; tri.position.copy(B2T([i * 0.44, 0.55, 2.86])); scene.add(tri);
  }

  // Plank-textured tiered wooden bleachers & calmer crowd silhouettes
  const bleacherMatA = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#896645', '#583e26', [6, 1], 61), roughness: 0.86 });
  const bleacherMatB = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#7a593a', '#4d3621', [6, 1], 67), roughness: 0.86 });
  for (let row = 0; row < 5; row++) {
    bBox(`bleacher_${row}`, 'wood', 18, 0.85, 0.42, [0, 9.2 + row * 0.88, row * 0.45], row % 2 ? bleacherMatA : bleacherMatB, { r: 0.02 });
    const sCols = ['#5e6d7d', '#8e5c4e', '#d6cab4', '#505e49', '#6e5c6b', '#b89a6a'];
    for (let x = -7.5; x <= 7.5; x += 1.05) {
      if ((Math.abs(Math.round(x * 3 + row * 5)) % 4) === 0) continue;
      bBox('spec_body', 'cloth', 0.38, 0.28, 0.52, [x + (row % 2) * 0.35, 9.15 + row * 0.88, row * 0.45 + 0.42], M(sCols[(Math.round(x + 10) + row) % sCols.length], 0.88), { cast: false, r: 0.05 });
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), M('#e8dfd2', 0.88));
      hd.position.copy(B2T([x + (row % 2) * 0.35, 9.15 + row * 0.88, row * 0.45 + 1.08])); scene.add(hd);
    }
  }

  // Brick 1904 Olympic pavilion with mortar bump & beveled cornice trim
  const brickMat = new THREE.MeshStandardMaterial({ ...makeBrickTextures(THREE, [4, 2]), roughness: 0.90 });
  bBox('pavilion', 'brick', 9.6, 4.5, 4.4, [-2.5, 16.5, 0], brickMat, { r: 0.04 });
  bBox('pavilion_trim', 'stone', 9.9, 4.8, 0.40, [-2.5, 16.5, 4.22], M('#dfd3b9', 0.84), { r: 0.04 });
  for (const ax of [-5.2, -2.5, 0.2]) {
    bBox('pav_arch', 'glass', 1.6, 0.26, 2.5, [ax, 14.22, 0.4], M('#3d3338', 0.6), { cast: false, r: 0.06 });
  }
  cyl('flagpole', 'metal', 0.045, 3.6, [-2.5, 15.8, 4.4], M('#dcd4c4', 0.6));
  const flag = new THREE.Mesh(bevelBoxGeo(THREE, 1.1, 0.62, 0.04, 0.01, 1), M('#a83630', 0.85));
  flag.position.copy(B2T([-1.95, 15.8, 7.6])); scene.add(flag);

  // Foreground right: beveled wood-plank trainer's aid crate with raw eggs, lathe brandy & skull strychnine bottle
  const crateMat = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#8d643c', '#54381e', [2, 1], 73), roughness: 0.80 });
  const crateTopMat = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#a67a4c', '#624226', [2, 1], 79), roughness: 0.72 });
  bBox('aid_crate', 'wood', 0.94, 0.62, 0.66, [0.76, -0.58, 0], crateMat, { r: 0.03 });
  bBox('aid_crate_top', 'wood', 1.04, 0.70, 0.07, [0.76, -0.58, 0.65], crateTopMat, { r: 0.02 });
  // Dish + 3 raw eggs
  cyl('egg_dish', 'stone', 0.135, 0.042, [0.49, -0.64, 0.72], M('#ebe3d2', 0.60), { r2: 0.15 });
  for (const [ex, ey] of [[0.45, -0.66], [0.53, -0.63], [0.49, -0.58]]) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), M('#f5e5c8', 0.35));
    egg.scale.set(0.85, 1.25, 0.85); egg.position.copy(B2T([ex, ey, 0.795])); egg.castShadow = true; scene.add(egg);
  }
  // Lathe amber brandy bottle
  const brPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.072, 0), new THREE.Vector2(0.072, 0.19), new THREE.Vector2(0.032, 0.25), new THREE.Vector2(0.032, 0.36), new THREE.Vector2(0.040, 0.37)];
  const br = new THREE.Mesh(new THREE.LatheGeometry(brPts, 24), M('#9e521e', 0.18, 0.08, '#2b1200', 0.08));
  br.position.copy(B2T([0.74, -0.54, 0.72])); add(br, 'brandy_bot', 'glass');
  cyl('brandy_cork', 'wood', 0.026, 0.045, [0.74, -0.54, 1.09], M('#a87e4c', 0.88), { r2: 0.030 });
  // Lathe green skull-labeled strychnine bottle
  const stPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.095, 0), new THREE.Vector2(0.095, 0.21), new THREE.Vector2(0.040, 0.28), new THREE.Vector2(0.040, 0.37), new THREE.Vector2(0.048, 0.38)];
  const sb = new THREE.Mesh(new THREE.LatheGeometry(stPts, 28), M('#44a848', 0.16, 0.08, '#0c2b0e', 0.10));
  sb.position.copy(B2T([1.02, -0.64, 0.72])); add(sb, 'strych_bot', 'glass');
  cyl('strych_cork', 'wood', 0.034, 0.055, [1.02, -0.64, 1.10], M('#9c7045', 0.88), { r2: 0.038 });
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: makeSkullLabelTex(THREE) }));
  lbl.position.copy(B2T([1.02, -0.740, 0.85])); scene.add(lbl);

  // Foreground left: vintage camera box on tripod
  for (const ang of [0, 2.1, 4.2]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 1.38, 8), M('#5a3b24', 0.85));
    leg.position.copy(B2T([-1.92 + Math.cos(ang) * 0.28, -0.45 + Math.sin(ang) * 0.28, 0.62]));
    leg.rotation.set(Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28); scene.add(leg);
  }
  bBox('cam_box', 'wood', 0.34, 0.42, 0.30, [-1.92, -0.45, 1.24], M('#3c271b', 0.72), { r: 0.025 });
  cyl('cam_lens', 'metal', 0.08, 0.12, [-1.74, -0.45, 1.39], brassM, { ry: Math.PI / 2 });

  const key = new THREE.DirectionalLight('#ffe9c6', 2.40);
  key.position.set(-7, 10, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#c2dcf4', '#a87e54', 1.26));
}
