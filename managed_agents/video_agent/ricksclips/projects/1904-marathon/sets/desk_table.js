// 1904-marathon reusable set: Official Signing Desk (KF1) & Olympic Record Books Desk (KF6)
export function build(THREE, scene, mode = 'opening') {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const M = (col, rough = 0.72, metal = 0.0, em = null, emI = 0) => new THREE.MeshStandardMaterial({
    color: new THREE.Color(col), roughness: rough, metalness: metal,
    ...(em ? { emissive: new THREE.Color(em), emissiveIntensity: emI } : {}),
  });
  const add = (m, name, role, cast = true) => {
    m.name = name; m.userData.role = role; m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
  };
  const box = (name, role, w, d, h, at, col, o = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || M(col, o.rough ?? 0.72, o.metal ?? 0));
    m.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rz) m.rotation.y = o.rz;
    if (o.rx) m.rotation.x = o.rx;
    if (o.rotZ) m.rotation.z = o.rotZ;
    return add(m, name, role, o.cast ?? true);
  };
  const cyl = (name, role, r, h, at, col, o = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 24), o.mat || M(col, o.rough ?? 0.65, o.metal ?? 0));
    m.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.z = o.ry;
    return add(m, name, role, o.cast ?? true);
  };

  // Floor
  const floorTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#6f4b30'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      g.fillStyle = y % 128 ? '#68452c' : '#7a5438'; g.fillRect(0, y, 512, 62);
      g.fillStyle = '#482d1a'; g.fillRect(0, y + 62, 512, 2);
      for (let x = ((y / 64) % 2) * 128; x < 512; x += 256) g.fillRect(x, y, 2, 64);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 }));
  fl.rotation.x = -Math.PI / 2; fl.position.copy(B2T([0, 1.5, 0])); fl.receiveShadow = true; scene.add(fl);

  // Back wall + wood wainscoting
  const wallCol = mode === 'ending' ? '#cfb892' : '#e2d4b8';
  box('back_wall', 'plaster', 16, 0.25, 6.2, [0, 3.2, 0], wallCol, { cast: false });
  box('wainscot', 'wood', 16, 0.30, 1.45, [0, 3.16, 0], '#5d3b24', { cast: false });
  box('wainscot_rail', 'wood', 16, 0.36, 0.08, [0, 3.14, 1.45], '#7a5032', { cast: false });
  box('side_wall_l', 'plaster', 0.25, 10, 6.2, [-6.5, -1, 0], wallCol, { cast: false });
  box('side_wall_r', 'plaster', 0.25, 10, 6.2, [6.5, -1, 0], wallCol, { cast: false });

  // Tall sunlit window behind desk
  const winGlowCol = mode === 'ending' ? '#ffdfa0' : '#fff4d4';
  box('win_sky', 'glass', 2.4, 0.08, 3.2, [0, 3.04, 1.4], winGlowCol, { mat: new THREE.MeshBasicMaterial({ color: winGlowCol }), cast: false });
  for (const x of [-1.25, 1.25]) box('win_frame_v', 'wood', 0.14, 0.22, 3.35, [x, 3.02, 1.32], '#3f2718');
  for (const z of [1.32, 2.55, 3.7, 4.62]) box('win_frame_h', 'wood', 2.64, 0.22, 0.12, [0, 3.02, z], '#3f2718');
  box('win_mul_v', 'wood', 0.07, 0.16, 3.2, [0, 3.02, 1.4], '#3f2718');

  // Heavy mahogany desk (top at z = 0.86)
  box('desk_top', 'wood', 2.85, 1.28, 0.09, [0, 0.35, 0.77], '#5c341d', { rough: 0.45 });
  box('desk_trim', 'wood', 2.92, 1.34, 0.04, [0, 0.35, 0.80], '#3e2112', { rough: 0.42 });
  box('desk_front', 'wood', 2.6, 1.08, 0.77, [0, 0.35, 0], '#4a2916');
  for (const x of [-0.82, 0, 0.82]) {
    box('desk_panel', 'wood', 0.68, 0.04, 0.56, [x, -0.21, 0.11], '#693c22');
    cyl('desk_knob', 'metal', 0.032, 0.05, [x, -0.24, 0.46], '#e8b93c', { rx: Math.PI / 2, rough: 0.3, metal: 0.2 });
  }
  box('blotter', 'cloth', 1.85, 0.82, 0.015, [0, 0.22, 0.86], mode === 'ending' ? '#6d1d22' : '#264d36', { rough: 0.88 });

  // Open ledger book tilted slightly toward the lens so pages read clearly
  const makeLedgerTex = (ending) => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 420; const g = c.getContext('2d');
    g.fillStyle = '#f8efd8'; g.fillRect(0, 0, 640, 420);
    g.fillStyle = '#d9c8a2'; g.fillRect(312, 0, 16, 420);
    g.fillStyle = '#8b6f47'; g.fillRect(319, 0, 2, 420);
    g.strokeStyle = '#c8b896'; g.lineWidth = 2;
    for (let y = 76; y < 380; y += 30) {
      g.beginPath(); g.moveTo(36, y); g.lineTo(292, y); g.stroke();
      g.beginPath(); g.moveTo(348, y); g.lineTo(604, y); g.stroke();
    }
    if (ending) {
      g.strokeStyle = '#c99622'; g.lineWidth = 8; g.beginPath(); g.arc(164, 200, 74, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#231618'; g.font = 'bold 54px Georgia, serif'; g.textAlign = 'center';
      g.fillText('1904', 164, 194);
      g.font = 'bold 34px Georgia, serif'; g.fillStyle = '#992228'; g.fillText('GOLD', 164, 238);
      g.fillStyle = '#231618'; g.font = 'bold 42px Georgia, serif';
      g.fillText('T. HICKS', 476, 175);
      g.font = 'bold 50px Georgia, serif'; g.fillStyle = '#992228';
      g.fillText('3:28:53', 476, 248);
      g.fillStyle = '#e5b22e'; g.beginPath(); g.arc(522, 336, 30, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#8a5d10'; g.lineWidth = 5; g.stroke();
    } else {
      g.strokeStyle = '#c22f26'; g.lineWidth = 9;
      g.beginPath(); g.arc(475, 250, 72, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#c22f26'; g.lineWidth = 3.5;
      g.beginPath(); g.arc(475, 250, 60, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#c22f26'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center';
      g.save(); g.translate(475, 250); g.rotate(-0.16); g.fillText('OK!', 0, 13); g.restore();
      g.fillStyle = '#2a1a1f'; g.font = 'bold 50px Georgia, serif'; g.textAlign = 'center';
      g.fillText('1904', 164, 185);
      g.font = 'bold 28px sans-serif'; g.fillText('ST. LOUIS', 164, 232);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const bkG = new THREE.Group();
  const bkScale = mode === 'ending' ? 1.12 : 1.02;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.94 * bkScale, 0.045, 0.62 * bkScale), M('#4b1c20', 0.78));
  bkG.add(cover);
  const pages = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86 * bkScale, 0.56 * bkScale),
    new THREE.MeshBasicMaterial({ map: makeLedgerTex(mode === 'ending') })
  );
  pages.rotation.x = -Math.PI / 2;
  pages.position.y = 0.025;
  bkG.add(pages);
  bkG.position.copy(B2T([mode === 'ending' ? -0.10 : 0.0, 0.14, 0.96]));
  bkG.rotation.x = 0.24; // gentle tilt toward camera so ledger reads crisp!
  bkG.rotation.y = mode === 'ending' ? 0.04 : -0.04;
  scene.add(bkG);

  // Brass banker's lamp on left edge (bright gold brass without dark envMap)
  const brassM = M('#e3b43c', 0.30, 0.20, '#3a2600', 0.12);
  cyl('lamp_base', 'metal', 0.14, 0.04, [-1.02, 0.45, 0.86], '#e3b43c', { mat: brassM });
  cyl('lamp_stem', 'metal', 0.024, 0.44, [-1.02, 0.45, 0.90], '#e3b43c', { mat: brassM });
  box('lamp_shade', 'glass', 0.34, 0.20, 0.12, [-1.02, 0.38, 1.30], '#2ea365', { rough: 0.35 });

  // Reusable skull label texture
  const makeSkullTex = () => {
    const c = document.createElement('canvas'); c.width = 160; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#fbf5e5'; g.fillRect(0, 0, 160, 160); g.strokeStyle = '#231218'; g.lineWidth = 8; g.strokeRect(6, 6, 148, 148);
    g.strokeStyle = '#231218'; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.moveTo(42, 42); g.lineTo(118, 122); g.moveTo(118, 42); g.lineTo(42, 122); g.stroke();
    g.fillStyle = '#231218'; g.beginPath(); g.arc(80, 68, 30, 0, Math.PI * 2); g.fill();
    g.fillRect(62, 86, 36, 20);
    g.fillStyle = '#fbf5e5'; g.beginPath(); g.arc(68, 66, 9, 0, Math.PI * 2); g.arc(92, 66, 9, 0, Math.PI * 2); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const skullTex = makeSkullTex();

  if (mode === 'opening') {
    // 1) Lone tin water cup (bright blue water top!)
    cyl('water_cup', 'metal', 0.082, 0.18, [-0.82, -0.05, 0.86], '#c3d1dc', { rough: 0.30, metal: 0.18 });
    cyl('water_top', 'water', 0.072, 0.01, [-0.82, -0.05, 1.035], '#4cb4eb', { mat: new THREE.MeshBasicMaterial({ color: '#4cb4eb' }) });
    // 2) Toy vintage red car with brass radiator & windshield
    const carG = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.19), M('#cf342b', 0.35));
    cb.position.set(0, 0.08, 0); carG.add(cb);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.15), M('#cf342b', 0.35));
    ch.position.set(0.11, 0.14, 0); carG.add(ch);
    const cr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.16), brassM);
    cr.position.set(0.19, 0.14, 0); carG.add(cr);
    for (const dx of [-0.12, 0.12]) for (const dz of [-0.105, 0.105]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.032, 14), M('#261d1f', 0.7));
      w.rotation.x = Math.PI / 2; w.position.set(dx, 0.058, dz); carG.add(w);
    }
    carG.position.copy(B2T([-0.42, -0.18, 0.86]));
    carG.rotation.y = 0.25;
    scene.add(carG);
    // 3) Green skull-labeled RAT POISON bottle
    cyl('poison_bottle', 'glass', 0.09, 0.26, [0.80, -0.08, 0.86], '#49b54b', { rough: 0.24 });
    cyl('poison_neck', 'glass', 0.038, 0.09, [0.80, -0.08, 1.12], '#49b54b', { rough: 0.24 });
    cyl('poison_cork', 'wood', 0.035, 0.06, [0.80, -0.08, 1.21], '#a67545');
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: skullTex }));
    lbl.position.copy(B2T([0.80, -0.175, 0.99])); scene.add(lbl);
    // Red rubber stamp
    cyl('stamp_base', 'wood', 0.055, 0.05, [0.47, -0.12, 0.86], '#7a3b20');
    cyl('stamp_handle', 'wood', 0.034, 0.14, [0.47, -0.12, 0.91], '#c9332b');
  } else {
    // Ending KF6: gleaming GOLD medal propped right of ledger (never blocking text!) + trophy + skull poison callback left
    const goldTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
      const gr = g.createRadialGradient(96, 86, 16, 128, 128, 128);
      gr.addColorStop(0, '#fff29c'); gr.addColorStop(0.5, '#f2be35'); gr.addColorStop(1, '#b87d12');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#99650b'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 102, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#fff5b8'; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 88, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#5c3600'; g.font = 'bold 54px Georgia, serif'; g.textAlign = 'center'; g.fillText('1904', 128, 124);
      g.font = 'bold 34px Georgia, serif'; g.fillText('GOLD', 128, 170);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const goldEdgeM = M('#f0bc30', 0.28, 0.15, '#593b00', 0.18);
    // Crimson ribbon V-drape under the medal on the right
    box('medal_ribbon_l', 'cloth', 0.10, 0.34, 0.02, [0.57, -0.15, 0.87], '#c4242a', { rz: 0.28 });
    box('medal_ribbon_r', 'cloth', 0.10, 0.34, 0.02, [0.73, -0.15, 0.87], '#c4242a', { rz: -0.28 });
    const medalG = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 32), goldEdgeM);
    disc.rotation.x = Math.PI / 2;
    medalG.add(disc);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.185, 32), new THREE.MeshBasicMaterial({ map: goldTex }));
    face.position.z = 0.022;
    medalG.add(face);
    medalG.position.copy(B2T([0.65, -0.12, 1.09]));
    medalG.rotation.set(-0.22, -0.18, 0);
    scene.add(medalG);

    // Bright gold trophy cup on back-right corner
    cyl('trophy_base', 'wood', 0.11, 0.08, [0.96, 0.28, 0.86], '#3a2216');
    cyl('trophy_stem', 'metal', 0.032, 0.16, [0.96, 0.28, 0.94], '#f0bc30', { mat: goldEdgeM });
    cyl('trophy_cup', 'metal', 0.13, 0.25, [0.96, 0.28, 1.10], '#f0bc30', { r2: 0.17, mat: goldEdgeM });

    // Skull poison bottle callback on left edge (fully inside frame!)
    cyl('poison_callback', 'glass', 0.075, 0.22, [-0.82, -0.06, 0.86], '#49b54b', { rough: 0.24 });
    cyl('poison_cb_neck', 'glass', 0.032, 0.08, [-0.82, -0.06, 1.08], '#49b54b', { rough: 0.24 });
    cyl('poison_cb_cork', 'wood', 0.028, 0.05, [-0.82, -0.06, 1.16], '#a67545');
    const lbl2 = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.105), new THREE.MeshBasicMaterial({ map: skullTex }));
    lbl2.position.copy(B2T([-0.82, -0.14, 0.97])); scene.add(lbl2);
  }

  // Lighting (draft/base Gate 1)
  const key = new THREE.DirectionalLight(mode === 'ending' ? '#ffd898' : '#fff2d6', 2.4);
  key.position.set(-3.5, 6.5, 4.8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -6; key.shadow.camera.right = 6; key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
  scene.add(key);
  scene.add(new THREE.HemisphereLight(mode === 'ending' ? '#ecd0a6' : '#fff6e2', '#5f4634', 1.25));
  scene.background = new THREE.Color(mode === 'ending' ? '#6b4d37' : '#bfa783');
}
