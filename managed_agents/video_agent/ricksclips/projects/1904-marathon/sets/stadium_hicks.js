// 1904-marathon reusable set: Francis Field Stadium Finish Line (KF4: Thomas Hicks buffering + eggs, brandy, strychnine)
export function build(THREE, scene) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const M = (col, r = 0.8, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m });
  const add = (mesh, name, role, cast = true) => {
    mesh.name = name; mesh.userData.role = role; mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh;
  };
  const box = (name, role, w, d, h, at, col, o = {}) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || M(col, o.rough ?? 0.82, o.metal ?? 0));
    mesh.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rz) mesh.rotation.y = o.rz;
    if (o.rx) mesh.rotation.x = o.rx;
    if (o.rotZ) mesh.rotation.z = o.rotZ;
    return add(mesh, name, role, o.cast ?? true);
  };
  const cyl = (name, role, r, h, at, col, o = {}) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 18), o.mat || M(col, o.rough ?? 0.72, o.metal ?? 0));
    mesh.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rx) mesh.rotation.x = o.rx;
    if (o.ry) mesh.rotation.z = o.ry;
    return add(mesh, name, role, o.cast ?? true);
  };

  // Bright warm afternoon sky + slight haze
  const skyTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#3f7cc4'); gr.addColorStop(0.55, '#92b9e0'); gr.addColorStop(0.85, '#f2d9ad'); gr.addColorStop(1, '#e8bc80');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  scene.background = skyTex;
  scene.fog = new THREE.Fog('#e7c79a', 22, 85);

  // Cinder track ground + white chalk lanes + green infield
  const trackTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#b4744f'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = i % 2 ? 'rgba(90,50,30,0.12)' : 'rgba(235,190,140,0.12)';
      g.fillRect((i * 73) % 512, (i * 41) % 512, 10 + (i % 14), 4);
    }
    g.fillStyle = '#f7f1e3';
    for (let x = 64; x <= 448; x += 96) g.fillRect(x, 0, 8, 512);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 6); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const track = new THREE.Mesh(new THREE.PlaneGeometry(24, 48), new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.94 }));
  track.rotation.x = -Math.PI / 2; track.position.copy(B2T([0, 4, 0])); track.receiveShadow = true; scene.add(track);
  const turf = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), M('#6f9648', 0.94));
  turf.rotation.x = -Math.PI / 2; turf.position.copy(B2T([0, 22, -0.02])); turf.receiveShadow = true; scene.add(turf);

  // White finish line chalk stripe across track
  box('finish_chalk', 'stone', 12, 0.24, 0.015, [0, 0.2, 0], '#f8f2e4', { cast: false });

  // Finish gantry posts + taut white finish tape (across chest height behind/beside Hicks & Trainer)
  for (const sx of [-2.45, 2.45]) {
    cyl('finish_post', 'wood', 0.09, 3.2, [sx, 0.55, 0], '#f3ede0');
    cyl('finish_cap', 'metal', 0.13, 0.14, [sx, 0.55, 3.16], '#c9962e', { rough: 0.3, metal: 0.8 });
  }
  box('finish_tape', 'cloth', 4.9, 0.03, 0.10, [0, 0.55, 1.05], '#ffffff', { mat: new THREE.MeshBasicMaterial({ color: '#fffdf7' }), cast: false });

  // Overhead ribbon bunting & red-white-blue Olympic pennant triangles
  box('gantry_beam', 'wood', 5.2, 0.14, 0.16, [0, 0.55, 3.05], '#3d2a1c');
  const bCols = ['#b82c26', '#f4efe2', '#284a82'];
  for (let i = -5; i <= 5; i++) {
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 3), M(bCols[(i + 6) % 3]));
    tri.rotation.x = Math.PI;
    tri.position.copy(B2T([i * 0.44, 0.55, 2.86]));
    scene.add(tri);
  }

  // Tiered wooden bleachers & colourful spectator dots behind
  for (let row = 0; row < 5; row++) {
    box(`bleacher_${row}`, 'wood', 18, 0.85, 0.42, [0, 9.2 + row * 0.88, row * 0.45], row % 2 ? '#8f6942' : '#7d5b38');
    // Subtle spectator blocks so the crowd reads full & lively without stealing focus from Hicks
    const sCols = ['#5c6f82', '#9c5a4a', '#e3d8be', '#4a5a42', '#70586e', '#c9a66b'];
    for (let x = -7.5; x <= 7.5; x += 1.05) {
      if ((Math.abs(Math.round(x * 3 + row * 5)) % 4) === 0) continue;
      box('spec_body', 'cloth', 0.38, 0.28, 0.52, [x + (row % 2) * 0.35, 9.15 + row * 0.88, row * 0.45 + 0.42], sCols[(Math.round(x + 10) + row) % sCols.length], { cast: false });
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), M('#f0e8dc'));
      hd.position.copy(B2T([x + (row % 2) * 0.35, 9.15 + row * 0.88, row * 0.45 + 1.08])); scene.add(hd);
    }
  }

  // Brick 1904 Olympic pavilion behind left-center bleachers
  box('pavilion', 'brick', 9.5, 4.5, 4.4, [-2.5, 16.5, 0], '#a54a3a');
  box('pavilion_trim', 'stone', 9.8, 4.8, 0.38, [-2.5, 16.5, 4.2], '#e6d9be');
  for (const ax of [-5.2, -2.5, 0.2]) {
    box('pav_arch', 'glass', 1.6, 0.25, 2.5, [ax, 14.22, 0.4], '#3d3035', { cast: false });
  }
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.04), M('#b82c26'));
  cyl('flagpole', 'metal', 0.05, 3.6, [-2.5, 15.8, 4.4], '#dfd8c8');
  flag.position.copy(B2T([-1.95, 15.8, 7.6])); scene.add(flag);

  // Foreground right: wooden trainer's crate shifted IN so all 3 props (eggs, brandy, skull strychnine) read cleanly!
  box('aid_crate', 'wood', 0.92, 0.60, 0.66, [0.76, -0.58, 0], '#8b5e34');
  box('aid_crate_top', 'wood', 1.0, 0.68, 0.06, [0.76, -0.58, 0.66], '#a87442');
  // 3 raw eggs in a tiny dish
  cyl('egg_dish', 'stone', 0.13, 0.04, [0.49, -0.64, 0.72], '#ece4d4');
  for (const [ex, ey] of [[0.45, -0.66], [0.53, -0.63], [0.49, -0.58]]) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), M('#f8e8cc', 0.35));
    egg.scale.set(0.85, 1.25, 0.85); egg.position.copy(B2T([ex, ey, 0.79])); egg.castShadow = true; scene.add(egg);
  }
  // Amber brandy bottle
  cyl('brandy_bot', 'glass', 0.075, 0.24, [0.74, -0.54, 0.72], '#a85116', { rough: 0.20 });
  cyl('brandy_neck', 'glass', 0.032, 0.13, [0.74, -0.54, 0.96], '#a85116', { rough: 0.20 });
  cyl('brandy_cork', 'wood', 0.028, 0.04, [0.74, -0.54, 1.09], '#b88950');
  // Green skull-labeled STRYCHNINE (rat poison) bottle — fully inside frame!
  cyl('strych_bot', 'glass', 0.095, 0.27, [1.02, -0.64, 0.72], '#44b848', { rough: 0.18 });
  cyl('strych_neck', 'glass', 0.038, 0.10, [1.02, -0.64, 0.99], '#44b848', { rough: 0.18 });
  cyl('strych_cork', 'wood', 0.034, 0.055, [1.02, -0.64, 1.09], '#9c6e42');
  const skTex = (() => {
    const c = document.createElement('canvas'); c.width = 160; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#fbf5e5'; g.fillRect(0, 0, 160, 160); g.strokeStyle = '#231218'; g.lineWidth = 8; g.strokeRect(6, 6, 148, 148);
    g.strokeStyle = '#231218'; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.moveTo(42, 42); g.lineTo(118, 122); g.moveTo(118, 42); g.lineTo(42, 122); g.stroke();
    g.fillStyle = '#231218'; g.beginPath(); g.arc(80, 68, 30, 0, Math.PI * 2); g.fill();
    g.fillRect(62, 86, 36, 20);
    g.fillStyle = '#fbf5e5'; g.beginPath(); g.arc(68, 66, 9, 0, Math.PI * 2); g.arc(92, 66, 9, 0, Math.PI * 2); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: skTex }));
  lbl.position.copy(B2T([1.02, -0.742, 0.86])); scene.add(lbl);

  // Foreground left: vintage box camera on wooden tripod (photo op nod)
  for (const ang of [0, 2.1, 4.2]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 1.38, 6), M('#5a3922'));
    leg.position.copy(B2T([-1.85 + Math.cos(ang) * 0.28, -0.45 + Math.sin(ang) * 0.28, 0.62]));
    leg.rotation.set(Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28);
    scene.add(leg);
  }
  box('cam_box', 'wood', 0.34, 0.42, 0.30, [-1.85, -0.45, 1.24], '#3c2519');
  cyl('cam_lens', 'metal', 0.08, 0.12, [-1.68, -0.45, 1.39], '#d9ab3e', { ry: Math.PI / 2, rough: 0.2, metal: 0.85 });

  // Lighting
  const key = new THREE.DirectionalLight('#ffecd0', 2.45);
  key.position.set(-7, 10, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#c4def5', '#a5794d', 1.25));
}
