// 1904-marathon reusable set: Orchard Roadside & Shaded Grass (KF5: Félix Carvajal pants chopped with scissors + bad apples)
export function build(THREE, scene) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const M = (col, r = 0.86, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m });

  // Soft warm afternoon sky
  const skyTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#4a8dd4'); gr.addColorStop(0.5, '#a4cbe8'); gr.addColorStop(0.85, '#f2e0b6'); gr.addColorStop(1, '#e6c588');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  scene.background = skyTex;
  scene.fog = new THREE.Fog('#e0d8b8', 20, 80);

  // Lush orchard grass + dusty road edge curving along left side
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), M('#6d9c44', 0.94));
  grass.rotation.x = -Math.PI / 2; grass.position.copy(B2T([0, 20, 0])); grass.receiveShadow = true; scene.add(grass);
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 140), M('#c89c66', 0.95));
  dirt.rotation.x = -Math.PI / 2; dirt.rotation.z = -0.14; dirt.position.copy(B2T([-4.6, 18, 0.015])); dirt.receiveShadow = true; scene.add(dirt);

  // Split-rail fence behind orchard edge
  const woodM = M('#6e4a2d', 0.9);
  for (let x = -12; x <= 14; x += 3.6) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.2, 8), woodM);
    p.position.copy(B2T([x, 8.2, 0.6])); p.castShadow = true; scene.add(p);
    for (const rz of [0.42, 0.88]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.09, 0.08), woodM);
      r.position.copy(B2T([x + 1.8, 8.2, rz])); scene.add(r);
    }
  }

  // Rolling hills behind orchard
  for (let i = -3; i <= 3; i++) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(16, 16, 12), M(i % 2 ? '#7ea056' : '#8ea864', 0.95));
    h.scale.set(1.5, 0.36, 0.85);
    h.position.copy(B2T([i * 19, 52 + (Math.abs(i) % 2) * 8, -1.0]));
    scene.add(h);
  }

  // Hero crooked apple tree framing top-right & side trees
  const makeAppleTree = (tx, ty, s = 1.0) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * s, 0.42 * s, 2.7 * s, 10), M('#5f3d24', 0.92));
    trunk.position.copy(B2T([tx, ty, 1.35 * s])); trunk.rotation.z = 0.08; trunk.castShadow = true; scene.add(trunk);
    const canopyCols = ['#4f8530', '#5f9838', '#74aa46'];
    const blobs = [[0, 0, 3.2, 1.85], [-1.3, 0.3, 2.7, 1.35], [1.25, -0.2, 2.85, 1.45], [0.2, -0.5, 3.9, 1.3]];
    blobs.forEach(([dx, dy, dz, r], i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r * s, 12, 10), M(canopyCols[i % 3], 0.9));
      b.position.copy(B2T([tx + dx * s, ty + dy * s, dz * s])); b.castShadow = true; scene.add(b);
    });
    // Apples hanging in the canopy
    const apM = M('#d43628', 0.42);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const ap = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 10, 8), apM);
      ap.position.copy(B2T([tx + Math.cos(a) * 1.4 * s, ty - 1.2 * s, (2.4 + (i % 3) * 0.45) * s]));
      scene.add(ap);
    }
  };
  makeAppleTree(2.3, 3.0, 1.15);
  makeAppleTree(-5.5, 11.5, 1.3);
  makeAppleTree(6.8, 12.2, 1.25);

  // Foreground pile of BAD apples (shifted IN so every apple sits cleanly inside frame!)
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.54), M('#9c6e3b', 0.88));
  crate.position.copy(B2T([0.82, -0.22, 0.21])); crate.rotation.y = -0.32; crate.castShadow = true; scene.add(crate);
  const badCols = ['#8c9c38', '#6e7226', '#9e5d2c', '#b53a28', '#5c4b22'];
  const apples = [
    [0.48, -0.58], [0.64, -0.68], [0.80, -0.55], [0.96, -0.70], [0.36, -0.46],
    [1.08, -0.42], [0.82, -0.22], [0.66, -0.18], [0.98, -0.20], [0.58, -0.78],
  ];
  apples.forEach(([x, y], i) => {
    const z = i >= 6 && i <= 8 ? 0.50 : 0.085;
    const ap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), M(badCols[i % badCols.length], 0.55));
    ap.position.copy(B2T([x, y, z])); ap.castShadow = true; scene.add(ap);
  });

  // Bright gleaming steel SCISSORS (low metalness so they never reflect dark without envMap!)
  const sg = new THREE.Group();
  const bladeM = M('#e4e9f0', 0.28, 0.12), handleM = M('#cc302a', 0.38);
  for (const s of [-1, 1]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.025), bladeM);
    blade.position.set(0.22, 0, 0); blade.rotation.z = s * 0.24; sg.add(blade);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.024, 8, 16), handleM);
    ring.position.set(-0.20, s * 0.11, 0); sg.add(ring);
  }
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10), M('#2a2a30', 0.4, 0.2));
  pivot.rotation.x = Math.PI / 2; sg.add(pivot);
  sg.position.copy(B2T([-0.08, -0.35, 0.56]));
  sg.rotation.set(0, 0.08, 0.38);
  scene.add(sg);

  // Soft fallen light-khaki trouser cuff scraps on the grass
  const stripM = M('#b2a38a', 0.92);
  for (const [sx, sy, rot] of [[-0.58, -0.58, 0.3], [-0.30, -0.74, -0.5], [-0.78, -0.45, 1.0]]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.24, 10), stripM);
    st.rotation.z = Math.PI / 2;
    st.position.copy(B2T([sx, sy, 0.07])); st.rotation.y = rot; scene.add(st);
  }

  // Lighting
  const key = new THREE.DirectionalLight('#ffefd0', 2.4);
  key.position.set(-8, 9.5, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#c4e3fa', '#5c7c3e', 1.25));
}
