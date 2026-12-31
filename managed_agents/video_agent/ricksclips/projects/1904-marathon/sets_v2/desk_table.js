// Gate 1 FIX v2 set: Official Signing Desk (KF1) & Olympic Record Books Desk (KF6)
// Upgrades: beveled mahogany desk, beveled green/burgundy banker's lamp, wood plank bump grain,
// aged plaster walls, curved/rounded red toy touring car, beveled brass trophy & satin gold medal.
import { bevelBoxGeo, makeWoodTextures, makePlasterTex, makeSkullLabelTex } from './materials_v2.js';

export function build(THREE, scene, mode = 'opening') {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const M = (col, rough = 0.68, metal = 0.0, em = null, emI = 0) => new THREE.MeshStandardMaterial({
    color: new THREE.Color(col), roughness: rough, metalness: metal,
    ...(em ? { emissive: new THREE.Color(em), emissiveIntensity: emI } : {}),
  });
  const add = (m, name, role, cast = true) => {
    m.name = name; m.userData.role = role; m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
  };
  const bBox = (name, role, w, d, h, at, mat, o = {}) => {
    const m = new THREE.Mesh(bevelBoxGeo(THREE, w, h, d, o.r ?? 0.025, 2), mat);
    m.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rz) m.rotation.y = o.rz;
    if (o.rx) m.rotation.x = o.rx;
    return add(m, name, role, o.cast ?? true);
  };
  const cyl = (name, role, r, h, at, mat, o = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 26), mat);
    m.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.z = o.ry;
    return add(m, name, role, o.cast ?? true);
  };

  // Floor & walls with procedural wood/plaster textures (restrained Hit saturation)
  const floorWood = makeWoodTextures(THREE, '#6f4e34', '#472f1d', [4, 4], 12);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), new THREE.MeshStandardMaterial({ ...floorWood, roughness: 0.72 }));
  fl.rotation.x = -Math.PI / 2; fl.position.copy(B2T([0, 1.5, 0])); fl.receiveShadow = true; scene.add(fl);

  const wallMat = new THREE.MeshStandardMaterial({
    map: makePlasterTex(THREE, mode === 'ending' ? '#c8b494' : '#d8ccb4', [3, 2], 19), roughness: 0.90,
  });
  const wainWood = makeWoodTextures(THREE, '#5e3d26', '#3c2414', [4, 1], 29);
  const wainMat = new THREE.MeshStandardMaterial({ ...wainWood, roughness: 0.74 });
  const oakDarkMat = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#492c19', '#2d1a0d', [2, 1], 37), roughness: 0.56 });
  const mahogMat = new THREE.MeshStandardMaterial({ ...makeWoodTextures(THREE, '#613821', '#3d2112', [2, 1], 41), roughness: 0.48 });

  const bw = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 0.25), wallMat);
  bw.position.copy(B2T([0, 3.2, 3.1])); bw.receiveShadow = true; scene.add(bw);
  bBox('wainscot', 'wood', 16, 0.30, 1.45, [0, 3.16, 0], wainMat, { cast: false, r: 0.02 });
  bBox('wainscot_rail', 'wood', 16, 0.38, 0.10, [0, 3.14, 1.43], oakDarkMat, { cast: false, r: 0.025 });

  // Tall sunlit window behind desk (warm diffused sky glow)
  const winGlowCol = mode === 'ending' ? '#fce0aa' : '#f9efd2';
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 3.2), new THREE.MeshBasicMaterial({ color: winGlowCol }));
  winGlow.position.copy(B2T([0, 3.04, 3.0])); scene.add(winGlow);
  for (const x of [-1.25, 1.25]) bBox('win_frame_v', 'wood', 0.16, 0.24, 3.4, [x, 3.02, 1.32], oakDarkMat, { r: 0.025 });
  for (const z of [1.32, 2.55, 3.70, 4.64]) bBox('win_frame_h', 'wood', 2.68, 0.24, 0.13, [0, 3.02, z], oakDarkMat, { r: 0.025 });
  bBox('win_mul_v', 'wood', 0.08, 0.18, 3.24, [0, 3.02, 1.4], oakDarkMat, { r: 0.015 });

  // Beveled mahogany desk (top at z = 0.86)
  bBox('desk_top', 'wood', 2.90, 1.32, 0.10, [0, 0.35, 0.77], mahogMat, { r: 0.032 });
  bBox('desk_trim', 'wood', 2.98, 1.38, 0.05, [0, 0.35, 0.79], oakDarkMat, { r: 0.02 });
  bBox('desk_front', 'wood', 2.64, 1.10, 0.78, [0, 0.35, 0], oakDarkMat, { r: 0.025 });

  const brassM = M('#dfb246', 0.30, 0.28, '#3a2600', 0.10);
  for (const x of [-0.82, 0, 0.82]) {
    bBox('desk_panel', 'wood', 0.68, 0.05, 0.56, [x, -0.21, 0.11], mahogMat, { r: 0.022 });
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), brassM);
    knob.scale.set(1, 1, 0.7);
    knob.position.copy(B2T([x, -0.25, 0.39]));
    add(knob, 'desk_knob', 'metal');
  }
  bBox('blotter', 'cloth', 1.88, 0.84, 0.02, [0, 0.22, 0.86], M(mode === 'ending' ? '#6c292c' : '#2f543e', 0.88), { r: 0.008 });

  // Open ledger book tilted gently toward the lens
  const makeLedgerTex = (ending) => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 420; const g = c.getContext('2d');
    g.fillStyle = '#f5ecd6'; g.fillRect(0, 0, 640, 420);
    g.fillStyle = '#d6c5a0'; g.fillRect(312, 0, 16, 420);
    g.fillStyle = '#8b6f47'; g.fillRect(319, 0, 2, 420);
    g.strokeStyle = '#c6b692'; g.lineWidth = 2;
    for (let y = 76; y < 380; y += 30) {
      g.beginPath(); g.moveTo(36, y); g.lineTo(292, y); g.stroke();
      g.beginPath(); g.moveTo(348, y); g.lineTo(604, y); g.stroke();
    }
    if (ending) {
      g.strokeStyle = '#c69224'; g.lineWidth = 8; g.beginPath(); g.arc(164, 200, 74, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#231618'; g.font = 'bold 54px Georgia, serif'; g.textAlign = 'center'; g.fillText('1904', 164, 194);
      g.font = 'bold 34px Georgia, serif'; g.fillStyle = '#8e282d'; g.fillText('GOLD', 164, 238);
      g.fillStyle = '#231618'; g.font = 'bold 42px Georgia, serif'; g.fillText('T. HICKS', 476, 175);
      g.font = 'bold 50px Georgia, serif'; g.fillStyle = '#8e282d'; g.fillText('3:28:53', 476, 248);
      g.fillStyle = '#dfb03a'; g.beginPath(); g.arc(522, 336, 30, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#8a5d10'; g.lineWidth = 5; g.stroke();
    } else {
      g.strokeStyle = '#b4352d'; g.lineWidth = 9; g.beginPath(); g.arc(475, 250, 72, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#b4352d'; g.lineWidth = 3.5; g.beginPath(); g.arc(475, 250, 60, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#b4352d'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center';
      g.save(); g.translate(475, 250); g.rotate(-0.16); g.fillText('OK!', 0, 13); g.restore();
      g.fillStyle = '#2a1a1f'; g.font = 'bold 50px Georgia, serif'; g.textAlign = 'center'; g.fillText('1904', 164, 185);
      g.font = 'bold 28px sans-serif'; g.fillText('ST. LOUIS', 164, 232);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const bkG = new THREE.Group();
  const bkScale = mode === 'ending' ? 1.12 : 1.02;
  bkG.add(new THREE.Mesh(bevelBoxGeo(THREE, 0.96 * bkScale, 0.04, 0.64 * bkScale, 0.012, 2), M('#4b2024', 0.78)));
  const pageBlock = new THREE.Mesh(new THREE.BoxGeometry(0.88 * bkScale, 0.024, 0.58 * bkScale), M('#efe3c8', 0.92));
  pageBlock.position.y = 0.028; bkG.add(pageBlock);
  const pages = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86 * bkScale, 0.56 * bkScale),
    new THREE.MeshBasicMaterial({ map: makeLedgerTex(mode === 'ending') })
  );
  pages.rotation.x = -Math.PI / 2; pages.position.y = 0.043; bkG.add(pages);
  bkG.position.copy(B2T([mode === 'ending' ? -0.10 : 0.0, 0.14, 0.94]));
  bkG.rotation.x = 0.24; bkG.rotation.y = mode === 'ending' ? 0.04 : -0.04;
  scene.add(bkG);

  // Classic curved banker's lamp (beveled half-cylinder emerald shade, NOT a box!)
  cyl('lamp_base', 'metal', 0.14, 0.04, [-1.02, 0.44, 0.86], brassM, { r2: 0.11 });
  cyl('lamp_stem', 'metal', 0.022, 0.44, [-1.02, 0.44, 0.90], brassM);
  const shadeGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.34, 20, 1, false, 0, Math.PI);
  const shade = new THREE.Mesh(shadeGeo, M('#2b8a58', 0.28, 0.12, '#0e3620', 0.22));
  shade.rotation.z = Math.PI / 2;
  shade.rotation.y = Math.PI / 2;
  shade.position.copy(B2T([-1.02, 0.38, 1.32]));
  add(shade, 'lamp_shade', 'glass');
  const bulbGlow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff3c4' }));
  bulbGlow.position.copy(B2T([-1.02, 0.38, 1.29])); scene.add(bulbGlow);

  const skullTex = makeSkullLabelTex(THREE);
  const greenGlass = M('#449d48', 0.18, 0.08, '#0c2b0e', 0.08);
  const corkMat = M('#9f7448', 0.88);

  if (mode === 'opening') {
    // 1) Tin water cup with rolled lip
    cyl('water_cup', 'metal', 0.078, 0.18, [-0.82, -0.05, 0.86], M('#bac9d4', 0.28, 0.22), { r2: 0.088 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.009, 10, 24), M('#d2dee6', 0.25, 0.26));
    rim.rotation.x = Math.PI / 2; rim.position.copy(B2T([-0.82, -0.05, 1.04])); scene.add(rim);
    cyl('water_top', 'water', 0.078, 0.01, [-0.82, -0.05, 1.025], new THREE.MeshBasicMaterial({ color: '#58b4e3' }));

    // 2) Beveled toy vintage red touring car (rounded hood, brass grille, spoked wheels)
    const carG = new THREE.Group();
    const tRed = M('#ba3c34', 0.34, 0.18);
    const body = new THREE.Mesh(bevelBoxGeo(THREE, 0.34, 0.11, 0.19, 0.022, 2), tRed); body.position.set(-0.02, 0.095, 0); carG.add(body);
    const hood = new THREE.Mesh(bevelBoxGeo(THREE, 0.16, 0.11, 0.145, 0.028, 2), tRed); hood.position.set(0.11, 0.13, 0); carG.add(hood);
    const grille = new THREE.Mesh(bevelBoxGeo(THREE, 0.028, 0.115, 0.145, 0.01, 2), brassM); grille.position.set(0.19, 0.13, 0); carG.add(grille);
    const seat = new THREE.Mesh(bevelBoxGeo(THREE, 0.10, 0.09, 0.17, 0.02, 2), M('#5e3720', 0.78)); seat.position.set(-0.11, 0.165, 0); carG.add(seat);
    for (const dx of [-0.11, 0.12]) for (const dz of [-0.105, 0.105]) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.013, 8, 18), M('#261e20', 0.72));
      tire.position.set(dx, 0.058, dz); carG.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 10), brassM);
      hub.rotation.x = Math.PI / 2; hub.position.set(dx, 0.058, dz); carG.add(hub);
    }
    carG.position.copy(B2T([-0.46, -0.26, 0.875])); carG.rotation.y = 0.22; scene.add(carG);

    // 3) Green skull-labeled RAT POISON bottle (smooth lathe shoulder!)
    const bPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.09, 0), new THREE.Vector2(0.09, 0.19), new THREE.Vector2(0.042, 0.25), new THREE.Vector2(0.042, 0.34), new THREE.Vector2(0.050, 0.35), new THREE.Vector2(0.036, 0.35)];
    const pb = new THREE.Mesh(new THREE.LatheGeometry(bPts, 28), greenGlass);
    pb.position.copy(B2T([0.80, -0.08, 0.86])); add(pb, 'poison_bottle', 'glass');
    cyl('poison_cork', 'wood', 0.032, 0.055, [0.80, -0.08, 1.21], corkMat, { r2: 0.037 });
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: skullTex }));
    lbl.position.copy(B2T([0.80, -0.172, 0.97])); scene.add(lbl);

    // Red rubber stamp
    cyl('stamp_base', 'wood', 0.056, 0.045, [0.47, -0.12, 0.86], M('#723a22', 0.72));
    cyl('stamp_handle', 'wood', 0.034, 0.12, [0.47, -0.12, 0.905], M('#b8342c', 0.42), { r2: 0.044 });
    const knobS = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), M('#b8342c', 0.40));
    knobS.position.copy(B2T([0.47, -0.12, 1.03])); scene.add(knobS);
  } else {
    // Ending KF6: satin gold medal with beveled rim + lathe trophy + skull poison callback
    const goldTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
      const gr = g.createRadialGradient(96, 86, 16, 128, 128, 128);
      gr.addColorStop(0, '#fff2a6'); gr.addColorStop(0.52, '#f0bc38'); gr.addColorStop(1, '#b57b14');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#99650b'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 102, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#fff5be'; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 88, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#5c3600'; g.font = 'bold 54px Georgia, serif'; g.textAlign = 'center'; g.fillText('1904', 128, 124);
      g.font = 'bold 34px Georgia, serif'; g.fillText('GOLD', 128, 170);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const goldM = M('#f0bc30', 0.30, 0.28, '#593b00', 0.16);
    bBox('medal_ribbon_l', 'cloth', 0.10, 0.34, 0.022, [0.57, -0.15, 0.87], M('#b22d32', 0.82), { rz: 0.28, r: 0.008 });
    bBox('medal_ribbon_r', 'cloth', 0.10, 0.34, 0.022, [0.73, -0.15, 0.87], M('#b22d32', 0.82), { rz: -0.28, r: 0.008 });
    const medalG = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.036, 36), goldM); disc.rotation.x = Math.PI / 2; medalG.add(disc);
    const rimM = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.016, 12, 36), goldM); rimM.position.z = 0.012; medalG.add(rimM);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.18, 36), new THREE.MeshBasicMaterial({ map: goldTex })); face.position.z = 0.021; medalG.add(face);
    medalG.position.copy(B2T([0.65, -0.12, 1.09])); medalG.rotation.set(-0.22, -0.18, 0); scene.add(medalG);

    // Lathe trophy cup with rounded curved handles!
    const tPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.08, 0), new THREE.Vector2(0.03, 0.08), new THREE.Vector2(0.035, 0.14), new THREE.Vector2(0.13, 0.20), new THREE.Vector2(0.16, 0.34), new THREE.Vector2(0.175, 0.37), new THREE.Vector2(0.14, 0.37)];
    const cup = new THREE.Mesh(new THREE.LatheGeometry(tPts, 28), goldM);
    bBox('trophy_base', 'wood', 0.22, 0.22, 0.08, [0.96, 0.28, 0.86], oakDarkMat, { r: 0.015 });
    cup.position.copy(B2T([0.96, 0.28, 0.94])); add(cup, 'trophy_cup', 'metal');
    for (const s of [-1, 1]) {
      const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 8, 18, Math.PI * 1.25), goldM);
      hdl.position.copy(B2T([0.96 + s * 0.15, 0.28, 1.21]));
      hdl.rotation.z = s > 0 ? -Math.PI * 0.62 : Math.PI * 0.38;
      scene.add(hdl);
    }

    // Lathe poison callback bottle on left
    const bPts2 = [new THREE.Vector2(0, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0.075, 0.16), new THREE.Vector2(0.034, 0.22), new THREE.Vector2(0.034, 0.29), new THREE.Vector2(0.042, 0.30)];
    const pb2 = new THREE.Mesh(new THREE.LatheGeometry(bPts2, 24), greenGlass);
    pb2.position.copy(B2T([-0.82, -0.06, 0.86])); add(pb2, 'poison_callback', 'glass');
    cyl('poison_cb_cork', 'wood', 0.028, 0.05, [-0.82, -0.06, 1.16], corkMat, { r2: 0.032 });
    const lbl2 = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.105), new THREE.MeshBasicMaterial({ map: skullTex }));
    lbl2.position.copy(B2T([-0.82, -0.138, 0.95])); scene.add(lbl2);
  }

  // Soft wrap afternoon / golden-dusk lighting
  const key = new THREE.DirectionalLight(mode === 'ending' ? '#ffd18c' : '#fff0d2', mode === 'ending' ? 2.45 : 2.35);
  key.position.set(-3.8, 6.2, 4.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -6; key.shadow.camera.right = 6; key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
  scene.add(key);
  scene.add(new THREE.HemisphereLight(mode === 'ending' ? '#e7c9a0' : '#fff4e0', '#6a4e38', 1.25));
  scene.background = new THREE.Color(mode === 'ending' ? '#73543e' : '#cbb38d');
}
