// Shared 1904 open touring car builder + Dust Road set (KF2: 14-finishers collapse & KF3: Fred Lorz Mile 9)
export function buildVintageCar(THREE, scene, pos, yaw = 0, bodyCol = '#b82e28', smoke = false) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const g = new THREE.Group();
  const M = (col, r = 0.55, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m });
  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, z, -y);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh); return mesh;
  };
  const bodyM = M(bodyCol, 0.36, 0.14), darkM = M('#28242b', 0.68), brassM = M('#ebbc3e', 0.30, 0.20), leatherM = M('#5e351f', 0.78);
  // Chassis & running boards
  put(new THREE.BoxGeometry(3.4, 0.14, 1.38), darkM, 0, 0, 0.56);
  for (const sy of [-0.82, 0.82]) put(new THREE.BoxGeometry(1.75, 0.05, 0.26), darkM, -0.05, sy, 0.48);
  // Engine hood + brass radiator + headlamps
  put(new THREE.BoxGeometry(1.25, 0.62, 0.92), bodyM, 0.95, 0, 0.96);
  put(new THREE.BoxGeometry(0.10, 0.72, 0.96), brassM, 1.58, 0, 0.96);
  put(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12), brassM, 1.58, 0, 1.38);
  for (const sy of [-0.52, 0.52]) {
    put(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 14), brassM, 1.65, sy, 0.94, 0, 0, Math.PI / 2);
    put(new THREE.CircleGeometry(0.12, 14), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), 1.745, sy, 0.94, 0, Math.PI / 2, 0);
  }
  // Open passenger tub + tufted seats
  put(new THREE.BoxGeometry(1.9, 0.52, 1.34), bodyM, -0.62, 0, 0.88);
  put(new THREE.BoxGeometry(0.55, 0.48, 1.24), leatherM, -0.1, 0, 1.04);
  put(new THREE.BoxGeometry(0.20, 0.72, 1.24), leatherM, -0.35, 0, 1.20);
  put(new THREE.BoxGeometry(0.58, 0.50, 1.26), leatherM, -1.15, 0, 1.04);
  put(new THREE.BoxGeometry(0.22, 0.80, 1.26), leatherM, -1.46, 0, 1.28);
  // Steering column & wheel
  put(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), brassM, 0.25, -0.32, 1.25, 0, 0, 0.45);
  put(new THREE.TorusGeometry(0.19, 0.028, 8, 18), darkM, 0.10, -0.32, 1.54, 0, Math.PI / 2, 0);
  // Brass windshield frame
  put(new THREE.BoxGeometry(0.04, 0.04, 1.28), brassM, 0.35, 0, 1.62, Math.PI / 2, 0, 0);
  // 4 big spoked wheels
  for (const wx of [-1.22, 1.22]) for (const wy of [-0.74, 0.74]) {
    put(new THREE.TorusGeometry(0.42, 0.065, 10, 22), darkM, wx, wy, 0.48, 0, 0, 0);
    put(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 12), brassM, wx, wy, 0.48, Math.PI / 2, 0, 0);
    for (let k = 0; k < 6; k++) put(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 6), M('#8b5a2b'), wx, wy, 0.48, 0, 0, k * Math.PI / 3);
  }
  for (const wy of [-0.78, 0.78]) for (const wx of [-1.22, 1.22]) put(new THREE.BoxGeometry(0.95, 0.06, 0.28), darkM, wx, wy, 0.96);

  if (smoke) {
    // Opaque layered cartoon steam puffs rising cleanly above engine hood
    const smM = M('#f0eee9', 0.95);
    const smD = M('#d6d2cc', 0.95);
    const puffs = [
      [1.12, 0, 1.58, 0.24, smD], [1.22, 0.08, 1.88, 0.32, smM],
      [1.04, -0.06, 2.22, 0.36, smM], [1.28, 0.08, 2.60, 0.30, smD],
      [1.02, 0.05, 2.94, 0.22, smM],
    ];
    for (const [px, py, pz, r, mat] of puffs) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
      sp.position.set(px, pz, -py); g.add(sp);
    }
    put(new THREE.BoxGeometry(0.75, 0.04, 0.86), bodyM, 1.05, 0, 1.52, 0, 0, 0.58);
  }
  g.position.copy(B2T(pos));
  g.rotation.y = yaw;
  scene.add(g);
  return g;
}

export function buildRoadBase(THREE, scene, mileLabel = null) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const toon = (col, rough = 0.88) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: rough });
  const skyTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0.0, '#4b86c9'); gr.addColorStop(0.45, '#9ec0df'); gr.addColorStop(0.76, '#f2d9a8'); gr.addColorStop(1.0, '#dfa96d');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  scene.background = skyTex;
  scene.fog = new THREE.Fog('#e4c28f', 26, 98);

  const sun = new THREE.Mesh(new THREE.CircleGeometry(4.0, 24), new THREE.MeshBasicMaterial({ color: '#fff8db' }));
  sun.position.copy(B2T([-14, 60, 26])); scene.add(sun);

  const grass = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), toon('#9ca25c', 0.95));
  grass.rotation.x = -Math.PI / 2; grass.position.copy(B2T([0, 40, -0.02])); grass.receiveShadow = true; scene.add(grass);

  // Smooth high-res ochre dirt road (anisotropic, zero blocky pixelation!)
  const roadTex = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#c89b66'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = i % 3 ? 'rgba(130,86,44,0.10)' : 'rgba(240,210,160,0.11)';
      g.beginPath(); g.ellipse((i * 197) % 1024, (i * 113) % 1024, 42 + (i % 60), 10 + (i % 14), 0, 0, Math.PI * 2); g.fill();
    }
    // Soft wheel ruts
    g.fillStyle = 'rgba(105,68,36,0.16)'; g.fillRect(210, 0, 88, 1024); g.fillRect(726, 0, 88, 1024);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 10);
    t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 220), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.96 }));
  road.rotation.x = -Math.PI / 2; road.position.copy(B2T([0, 40, 0])); road.receiveShadow = true; scene.add(road);

  const hillCols = ['#8f9360', '#9f9f6f', '#b2aa7c'];
  for (let i = -3; i <= 3; i++) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(14 + (Math.abs(i) % 3) * 4, 18, 12), toon(hillCols[(i + 3) % 3], 0.95));
    h.scale.set(1.6, 0.42, 0.9);
    h.position.copy(B2T([i * 18, 66 + (Math.abs(i) % 2) * 8, -1.2]));
    scene.add(h);
  }

  const woodM = toon('#6e4a2d', 0.9);
  for (const sx of [-5.8, 5.8]) {
    for (let y = -4; y <= 48; y += 4.2) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 8), woodM);
      post.position.copy(B2T([sx, y, 0.62])); post.castShadow = true; scene.add(post);
      for (const rz of [0.42, 0.88]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 4.25), woodM);
        rail.position.copy(B2T([sx, y + 2.1, rz])); scene.add(rail);
      }
    }
  }
  for (let y = 4; y <= 44; y += 16) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 6.2, 8), woodM);
    pole.position.copy(B2T([7.1, y, 3.1])); pole.castShadow = true; scene.add(pole);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.11, 0.11), woodM);
    bar.position.copy(B2T([7.1, y, 5.7])); scene.add(bar);
  }

  const leafM = toon('#5b7e3c', 0.9), leafL = toon('#729448', 0.9);
  for (const [tx, ty, s] of [[-11, 16, 1.2], [11.5, 22, 1.1], [-14, 34, 1.4], [12.5, 38, 1.3], [-9.5, 44, 1.0]]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.36 * s, 3.2 * s, 8), woodM);
    tr.position.copy(B2T([tx, ty, 1.6 * s])); tr.castShadow = true; scene.add(tr);
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.9 * s, 12, 10), leafM);
    c1.position.copy(B2T([tx, ty, 3.8 * s])); c1.castShadow = true; scene.add(c1);
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.4 * s, 12, 10), leafL);
    c2.position.copy(B2T([tx + 0.8 * s, ty - 0.5 * s, 4.4 * s])); scene.add(c2);
  }

  if (mileLabel) {
    const sx = mileLabel === 'MILE 9' ? 2.45 : 3.25;
    const sy = mileLabel === 'MILE 9' ? 4.35 : 4.25;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 0.14), toon('#dfd5be', 0.85));
    post.position.copy(B2T([sx, sy + 0.12, 0.82])); post.castShadow = true; scene.add(post); // post sits cleanly BEHIND signboard
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#f2e8d0'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#3c2b1e'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118);
    g.fillStyle = '#231218'; g.font = 'bold 56px Georgia, serif'; g.textAlign = 'center'; g.fillText(mileLabel, 128, 82);
    const signTex = new THREE.CanvasTexture(c); signTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.50, 0.08), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.copy(B2T([sx, sy, 1.56])); scene.add(sign);
  }

  const key = new THREE.DirectionalLight('#ffe4b0', 2.65);
  key.position.set(-9, 11, 6);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -16; key.shadow.camera.right = 16; key.shadow.camera.top = 20; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#c8dff5', '#b98b55', 1.2));
}

export function build(THREE, scene, mode = 'collapse') {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  buildRoadBase(THREE, scene, mode === 'mile9' ? 'MILE 9' : 'MILE 12');

  if (mode === 'collapse') {
    // Official lead dust car clearly visible peeking through dust plume
    buildVintageCar(THREE, scene, [0.25, 11.4, 0], 0.25, '#2d3b4e', false);
    const dustM = new THREE.MeshBasicMaterial({ color: '#dec092', transparent: true, opacity: 0.42 });
    const dustClouds = [
      [-1.0, 9.6, 0.78, 1.25], [1.2, 10.0, 0.95, 1.4], [0.1, 8.8, 1.2, 1.45],
      [-2.1, 9.2, 0.65, 1.1], [2.2, 9.1, 0.85, 1.2], [-0.4, 11.2, 1.75, 1.4],
    ];
    for (const [x, y, z, r] of dustClouds) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), dustM);
      m.scale.set(1.25, 0.68, 1.0); m.position.copy(B2T([x, y, z])); scene.add(m);
    }
    const wm = new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 0.9 });
    const st = new THREE.MeshStandardMaterial({ color: '#8f897f', roughness: 0.92 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.82, 14), st);
    base.position.copy(B2T([-4.6, 10.5, 0.41])); base.castShadow = true; scene.add(base);
    for (const dx of [-0.62, 0.62]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.5, 0.11), wm);
      p.position.copy(B2T([-4.6 + dx, 10.5, 1.45])); scene.add(p);
    }
    const rf = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.7, 4), new THREE.MeshStandardMaterial({ color: '#6b3526', roughness: 0.88 }));
    rf.rotation.y = Math.PI / 4; rf.position.copy(B2T([-4.6, 10.5, 2.48])); scene.add(rf);
  } else {
    buildVintageCar(THREE, scene, [-0.15, 3.25, 0], 0.14, '#b82e28', true);
  }
}
