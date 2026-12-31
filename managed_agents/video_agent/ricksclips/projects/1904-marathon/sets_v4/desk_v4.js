// House-Style v4 Set: Official Signing Desk (`01_desk_opening.png`) & Payoff Dusk Desk (`15_desk_payoff_dusk.png`)
// Wires weathered_brown_planks, metal_plate brushed gold/brass, clearcoat skull bottle, sunlit window sky dome,
// and tight feathered contact AO rings under every prop, cup, bottle, stamp, toy car wheel, lamp base, and ledger.
import { makePlasterTex, makeSkullLabelTex } from '../sets_v2/materials_v2.js';
import { bevelBoxGeo, loadPBRSet, cloneTexRepeat, addContactAO, addHitQualitySky } from './house_env.js';

export async function build(THREE, scene, mode = 'opening', opts = {}) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const [woodSet, metalSet] = await Promise.all([
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [2.2, 1.2] }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.5, 1.5], hasMetal: true }),
  ]);

  const ending = mode === 'ending';
  const s01Approval = mode === 's01_approval';
  const s01V2 = mode === 's01_approval_v2';
  const s01V3 = mode === 's01_approval_v3';
  const s01V4 = mode === 's01_approval_v4';
  const darkDeskOnly = s01V3 || s01V4;
  const anyS01 = s01Approval || s01V2 || darkDeskOnly;
  const M = (col, r = 0.68, m = 0.0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: r, metalness: m, envMapIntensity: 0.35 });
  // Use roughnessMap + normalMap ONLY on bright brass/gold so metal_plate's dark grey albedo doesn't darken trophy/medal!
  const metalRough = cloneTexRepeat(metalSet, 1.5, 1.5);
  const brassM = new THREE.MeshStandardMaterial({
    roughnessMap: metalRough.roughnessMap,
    normalMap: metalRough.normalMap,
    normalScale: new THREE.Vector2(darkDeskOnly ? 0.03 : 0.35, darkDeskOnly ? 0.03 : 0.35),
    color: new THREE.Color('#ecc050'),
    metalness: darkDeskOnly ? 0.58 : 0.38,
    roughness: darkDeskOnly ? 0.24 : 0.30,
    emissive: new THREE.Color('#5a3d06'),
    emissiveIntensity: ending ? 0.22 : (s01V4 ? 0.08 : 0.12),
    envMapIntensity: 0.45,
  });
  const add = (m, name, cast = true) => { m.name = name; m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
  const bBox = (name, w, d, h, at, mat, o = {}) => {
    const m = new THREE.Mesh(bevelBoxGeo(THREE, w, h, d, o.r ?? 0.025, 2), mat);
    m.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    if (o.rz) m.rotation.y = o.rz;
    return add(m, name, o.cast ?? true);
  };
  const cyl = (name, r, h, at, mat, o = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 26), mat);
    m.position.copy(B2T([at[0], at[1], at[2] + h / 2]));
    return add(m, name, o.cast ?? true);
  };

  // Real sunlit sky dome seen straight through office window (skipped on darkDeskOnly moody desk-only framing!)
  if (darkDeskOnly) {
    scene.background = new THREE.Color('#191311');
    scene.fog = new THREE.Fog('#191311', 3.2, 8.2);
  } else {
    addHitQualitySky(THREE, scene, { mood: ending ? 'golden_dusk' : 'afternoon', seed: ending ? 83 : 19 });
  }

  const floorMat = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 4.5, 4.0), color: '#c4a180', roughness: 0.72, envMapIntensity: 0.30 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.position.copy(B2T([0, 1.5, 0])); fl.receiveShadow = true; scene.add(fl);

  const wallMat = new THREE.MeshStandardMaterial({ map: makePlasterTex(THREE, ending ? '#c9b396' : '#ddd1ba', [3, 2], 19), roughness: 0.90, envMapIntensity: 0.25 });
  const wainMat = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 4.0, 1.0), color: anyS01 ? '#d4b496' : '#ad896a', roughness: 0.76, envMapIntensity: 0.34 });
  const oakDarkMat = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 2.0, 1.0), color: anyS01 ? '#c29c7c' : '#8f6b4e', roughness: 0.56, envMapIntensity: 0.38 });
  const mahogMat = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 2.2, 1.2), color: anyS01 ? '#d9ab8a' : '#b48262', roughness: 0.46, envMapIntensity: 0.42 });

  // Back wall + window (omitted completely on darkDeskOnly so zero window/room backdrop shows!)
  if (!darkDeskOnly) {
    for (const [wx, ww] of [[-4.7, 6.8], [4.7, 6.8]]) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(ww, 6.2, 0.25), wallMat);
      seg.position.copy(B2T([wx, 3.2, 3.1])); seg.receiveShadow = true; scene.add(seg);
    }
    const topSeg = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.56, 0.25), wallMat);
    topSeg.position.copy(B2T([0, 3.2, 5.42])); scene.add(topSeg);
    const botSeg = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.44, 0.25), wallMat);
    botSeg.position.copy(B2T([0, 3.2, 0.72])); scene.add(botSeg);

    bBox('wainscot', 16, 0.30, 1.42, [0, 3.16, 0], wainMat, { cast: false, r: 0.02 });
    bBox('wainscot_rail', 16, 0.38, 0.10, [0, 3.14, 1.40], oakDarkMat, { cast: false, r: 0.025 });

    for (const x of [-1.25, 1.25]) bBox('win_frame_v', 0.16, 0.28, 3.4, [x, 3.10, 1.32], oakDarkMat, { r: 0.025 });
    for (const z of [1.32, 2.55, 3.70, 4.64]) bBox('win_frame_h', 2.68, 0.28, 0.13, [0, 3.10, z], oakDarkMat, { r: 0.025 });
    bBox('win_mul_v', 0.08, 0.18, 3.24, [0, 3.10, 1.40], oakDarkMat, { r: 0.015 });

    const winMist = new THREE.Mesh(
      new THREE.PlaneGeometry(2.42, 3.26),
      new THREE.MeshBasicMaterial({ color: ending ? '#ffd8a2' : '#fff3dc', transparent: true, opacity: ending ? 0.26 : 0.14, depthWrite: false })
    );
    winMist.position.copy(B2T([0, 3.22, 3.0])); scene.add(winMist);
  }

  // Beveled weathered-plank mahogany desk (wider surface on darkDeskOnly for rich desk-only depth!)
  const dW = darkDeskOnly ? 4.00 : 2.94;
  const dD = darkDeskOnly ? 2.50 : 1.34;
  const dCy = darkDeskOnly ? 0.12 : 0.35;
  bBox('desk_top', dW, dD, 0.10, [0, dCy, 0.77], mahogMat, { r: 0.032 });
  bBox('desk_trim', dW + 0.08, dD + 0.06, 0.05, [0, dCy, 0.79], oakDarkMat, { r: 0.02 });
  bBox('desk_front', dW - 0.26, dD - 0.24, 0.78, [0, dCy, 0], oakDarkMat, { r: 0.025 });
  addContactAO(THREE, scene, [0, dCy, 0.0], dW * 0.56, dD * 0.65, 0.34);

  if (!darkDeskOnly) {
    for (const x of [-0.82, 0, 0.82]) {
      bBox('desk_panel', 0.68, 0.05, 0.56, [x, -0.21, 0.11], mahogMat, { r: 0.022 });
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), brassM);
      knob.scale.set(1, 1, 0.7); knob.position.copy(B2T([x, -0.25, 0.39])); add(knob, 'desk_knob');
    }
  }
  bBox('blotter', darkDeskOnly ? 2.15 : 1.88, darkDeskOnly ? 1.48 : 0.84, 0.02, [0, darkDeskOnly ? 0.10 : 0.22, 0.86], M(ending ? '#6e3032' : '#2d4b3a', 0.88), { r: 0.008 });

  // Open ledger book with contact AO underneath
  const makeLedgerTex = (isEnd) => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 420; const g = c.getContext('2d');
    g.fillStyle = '#f5ecd6'; g.fillRect(0, 0, 640, 420);
    g.fillStyle = '#d6c5a0'; g.fillRect(312, 0, 16, 420);
    g.fillStyle = '#8b6f47'; g.fillRect(319, 0, 2, 420);
    g.strokeStyle = '#c6b692'; g.lineWidth = 2;
    for (let y = 76; y < 380; y += 30) {
      g.beginPath(); g.moveTo(36, y); g.lineTo(292, y); g.stroke();
      g.beginPath(); g.moveTo(348, y); g.lineTo(604, y); g.stroke();
    }
    if (isEnd) {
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
  let s01Handles = null;

  if (anyS01) {
    // S01 Cold-Open Upgrade: Curved/arched beveled portrait parchment sheet, vintage wine bottle + askew cork + ring stain,
    // crooked dip pen & cut-glass inkwell, and animated dust motes drifting inside the warm lamp cone!
    const docW = 0.90, docH = 1.14;
    const docAngleY = s01V3 ? Math.PI + 0.14 : (s01V4 ? 0.02 : -0.06);
    const docPos = s01V3 ? [0.02, 0.08, 0.878] : (s01V4 ? [0.0, 0.06, 0.878] : [0.10, 0.14, 0.878]);
    const docG = new THREE.Group();

    // Subtle paper stack thickness beneath (beveled warm cream stock edge)
    const underStack = new THREE.Mesh(
      bevelBoxGeo(THREE, docW + 0.018, 0.018, docH + 0.018, 0.004, 1),
      M('#d8c6a0', 0.90)
    );
    underStack.position.set(0.006, 0.009, 0.004);
    underStack.castShadow = true; underStack.receiveShadow = true;
    docG.add(underStack);
    const secondSheet = new THREE.Mesh(
      bevelBoxGeo(THREE, docW + 0.008, 0.009, docH + 0.008, 0.003, 1),
      M('#e5d5b4', 0.88)
    );
    secondSheet.position.set(-0.008, 0.019, -0.005);
    secondSheet.rotation.y = 0.025;
    secondSheet.castShadow = true; secondSheet.receiveShadow = true;
    docG.add(secondSheet);

    // Fine fibrous paper bump map so raking light reads subtle paper grain (zero flat glowing decal!)
    const makePaperBumpTex = () => {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const g = c.getContext('2d');
      g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
      let s = 1904;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 6500; i++) {
        const v = Math.round(108 + rnd() * 44);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 1.4);
      }
      for (let i = 0; i < 180; i++) {
        g.strokeStyle = `rgba(${rnd() > 0.5 ? 165 : 92},${rnd() > 0.5 ? 165 : 92},${rnd() > 0.5 ? 165 : 92},0.35)`;
        g.lineWidth = 0.8;
        const x = rnd() * 512, y = rnd() * 512;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 18, y + (rnd() - 0.5) * 4); g.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2.0, 2.5);
      return t;
    };

    // Arched/curled top approval sheet with lifted outer corner catching raking lamp rim highlight!
    const pgGeo = new THREE.PlaneGeometry(docW, docH, 32, 24);
    const pgPos = pgGeo.attributes.position;
    for (let i = 0; i < pgPos.count; i++) {
      const px = pgPos.getX(i); // -docW/2 .. +docW/2
      const py = pgPos.getY(i); // -docH/2 (bottom) .. +docH/2 (top)
      const nx = px / (docW / 2); // -1 .. +1
      const ny = py / (docH / 2); // -1 .. +1
      const softBow = Math.cos(nx * Math.PI * 0.48) * 0.014;
      const topCurl = ny > 0.55 ? Math.pow((ny - 0.55) / 0.45, 2) * 0.010 : 0;
      const botRightCurl = (nx > 0.40 && ny < -0.35)
        ? Math.pow((nx - 0.40) / 0.60, 1.8) * Math.pow((-ny - 0.35) / 0.65, 1.6) * 0.024
        : 0;
      pgPos.setZ(i, softBow + topCurl + botRightCurl);
    }
    pgGeo.computeVertexNormals();

    const docMat = new THREE.MeshStandardMaterial({
      map: opts.docTex || null,
      bumpMap: makePaperBumpTex(),
      bumpScale: 0.0028,
      roughness: 0.84,
      metalness: 0.0,
      color: new THREE.Color('#fbf4e4'),
      envMapIntensity: 0.22,
    });
    const docMesh = new THREE.Mesh(pgGeo, docMat);
    docMesh.rotation.x = -Math.PI / 2;
    docMesh.position.y = 0.026;
    docMesh.castShadow = true; docMesh.receiveShadow = true;
    docG.add(docMesh);

    // Subtle curled edge highlight lip along right/left edges so thickness catches lamp key
    for (const sx of [-1, 1]) {
      const lip = new THREE.Mesh(bevelBoxGeo(THREE, 0.008, 0.005, docH * 0.96, 0.002, 1), M('#f4ead2', 0.72));
      lip.position.set(sx * (docW * 0.5 - 0.002), 0.026, 0);
      docG.add(lip);
    }

    docG.position.copy(B2T(docPos));
    docG.rotation.y = docAngleY;
    scene.add(docG);
    addContactAO(THREE, scene, [docPos[0], docPos[1], 0.872], docW * 0.59, docH * 0.56, 0.36, docAngleY);

    // Wine ring stain on blotter & desk wood beside left/lower-left paper margin (wetter glossy ring on darkDeskOnly!)
    const ringC = document.createElement('canvas'); ringC.width = ringC.height = 256;
    const rg = ringC.getContext('2d');
    const drawWineRing = (cx, cy, r, op) => {
      rg.save();
      rg.strokeStyle = `rgba(92,14,24,${op})`;
      rg.lineWidth = darkDeskOnly ? 9 : 7;
      rg.beginPath(); rg.arc(cx, cy, r, 0, Math.PI * 2); rg.stroke();
      rg.strokeStyle = `rgba(128,24,36,${op * 0.65})`;
      rg.lineWidth = darkDeskOnly ? 16 : 14;
      rg.beginPath(); rg.arc(cx + 2, cy - 1, r - 2, 0.3, Math.PI * 1.9); rg.stroke();
      rg.fillStyle = `rgba(104,18,28,${op * (darkDeskOnly ? 0.34 : 0.22)})`;
      rg.beginPath(); rg.arc(cx, cy, r - 4, 0, Math.PI * 2); rg.fill();
      rg.restore();
    };
    drawWineRing(128, 128, 86, darkDeskOnly ? 0.72 : 0.58);
    drawWineRing(156, 152, 26, darkDeskOnly ? 0.52 : 0.38);
    if (darkDeskOnly) {
      rg.fillStyle = 'rgba(18,24,62,0.72)';
      rg.beginPath(); rg.ellipse(198, 92, 16, 10, -0.3, 0, Math.PI * 2); rg.fill();
      rg.beginPath(); rg.arc(222, 114, 5, 0, Math.PI * 2); rg.fill();
    }
    const ringTex = new THREE.CanvasTexture(ringC); ringTex.colorSpace = THREE.SRGBColorSpace;
    const ringMat = darkDeskOnly
      ? new THREE.MeshPhysicalMaterial({ map: ringTex, transparent: true, opacity: 0.94, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.06, depthWrite: false })
      : new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0.90, depthWrite: false });
    const ringMesh = new THREE.Mesh(new THREE.PlaneGeometry(darkDeskOnly ? 0.36 : 0.32, darkDeskOnly ? 0.36 : 0.32), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    const ringPos = opts.ringPos || (s01V3 ? [0.46, 0.28, 0.878] : (s01V4 ? [-0.46, -0.26, 0.878] : [-0.34, -0.22, 0.874]));
    ringMesh.position.copy(B2T(ringPos));
    scene.add(ringMesh);

    // Hero Prop: Period 1904 Dark Glass Wine Bottle (clearcoat physical glass, translucent refraction sheen on s01V4!)
    const wineG = new THREE.Group();
    const wineGlass = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#274225'),
      roughness: s01V4 ? 0.08 : 0.10,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.96,
      transparent: s01V4,
      opacity: s01V4 ? 0.88 : 1.0,
      emissive: new THREE.Color('#0e210e'),
      emissiveIntensity: 0.12,
      envMapIntensity: 0.45,
    });
    const wbPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.088, 0), new THREE.Vector2(0.092, 0.025),
      new THREE.Vector2(0.090, 0.26), new THREE.Vector2(0.072, 0.33), new THREE.Vector2(0.036, 0.39),
      new THREE.Vector2(0.034, 0.51), new THREE.Vector2(0.044, 0.525), new THREE.Vector2(0.044, 0.545),
      new THREE.Vector2(0.030, 0.545),
    ];
    const wbBody = new THREE.Mesh(new THREE.LatheGeometry(wbPts, 36), wineGlass);
    wbBody.castShadow = true; wbBody.receiveShadow = true;
    wineG.add(wbBody);

    // Vintage foil neck wrap (roughness + normal ONLY — no dark metal_plate diffuse multiply!)
    const foilMat = new THREE.MeshStandardMaterial({
      roughnessMap: metalRough.roughnessMap, normalMap: metalRough.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      color: new THREE.Color('#a83a34'), metalness: 0.42, roughness: 0.34,
      emissive: '#300b0a', emissiveIntensity: 0.14, envMapIntensity: 0.45,
    });
    const foil = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.0385, 0.075, 28, 1, true), foilMat);
    foil.position.y = 0.485; wineG.add(foil);

    // Slightly askew natural cork (tilted ~14°!)
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.024, 0.072, 18), M('#b08250', 0.88));
    cork.position.set(0.008, 0.562, 0.004);
    cork.rotation.set(0.14, 0.3, -0.24);
    cork.castShadow = true;
    wineG.add(cork);

    // Liquid meniscus glint & deeper bottle interior sheen for darkDeskOnly
    if (darkDeskOnly) {
      const wineCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.082, 0.23, 28),
        new THREE.MeshStandardMaterial({ color: '#4c101a', roughness: 0.20, emissive: '#2c060c', emissiveIntensity: 0.34 })
      );
      wineCore.position.y = 0.135; wineG.add(wineCore);
      const meniscus = new THREE.Mesh(
        new THREE.TorusGeometry(0.081, 0.0065, 8, 28),
        new THREE.MeshPhysicalMaterial({ color: '#cc4250', roughness: 0.06, clearcoat: 1.0, emissive: '#781d26', emissiveIntensity: 0.52 })
      );
      meniscus.rotation.x = Math.PI / 2; meniscus.position.y = 0.252; wineG.add(meniscus);
    }

    // Slightly crooked vintage wine bottle wrap label (+ subtle foxing wear/dust on darkDeskOnly!)
    const wlC = document.createElement('canvas'); wlC.width = 256; wlC.height = 170;
    const wlg = wlC.getContext('2d');
    wlg.fillStyle = darkDeskOnly ? '#ead9b4' : '#efe2c2'; wlg.fillRect(0, 0, 256, 170);
    wlg.strokeStyle = '#6c2028'; wlg.lineWidth = 6; wlg.strokeRect(8, 8, 240, 154);
    wlg.strokeStyle = '#b48a34'; wlg.lineWidth = 2; wlg.strokeRect(16, 16, 224, 138);
    if (darkDeskOnly) {
      let ws = 1898; const wr = () => { ws = (ws * 1664525 + 1013904223) >>> 0; return ws / 4294967296; };
      for (let i = 0; i < 65; i++) {
        wlg.fillStyle = `rgba(116,86,52,${0.08 + wr() * 0.16})`;
        wlg.beginPath(); wlg.arc(wr() * 256, wr() * 170, 1 + wr() * 3.8, 0, Math.PI * 2); wlg.fill();
      }
      wlg.fillStyle = 'rgba(84,62,40,0.16)';
      wlg.fillRect(0, 0, 256, 16); wlg.fillRect(0, 154, 256, 16);
    }
    wlg.fillStyle = '#4a171c'; wlg.font = 'bold 30px Georgia, serif'; wlg.textAlign = 'center';
    wlg.fillText('BORDEAUX', 128, 68);
    wlg.fillStyle = '#2d1c16'; wlg.font = 'italic 22px Georgia, serif';
    wlg.fillText('Grand Vin · 1898', 128, 108);
    wlg.fillStyle = darkDeskOnly ? 'rgba(98,14,24,0.56)' : 'rgba(110,20,30,0.42)';
    wlg.beginPath(); wlg.arc(204, 128, 28, 0, Math.PI * 2); wlg.fill();
    const wlTex = new THREE.CanvasTexture(wlC); wlTex.colorSpace = THREE.SRGBColorSpace;
    const wLabel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0928, 0.0928, 0.145, 28, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
      new THREE.MeshStandardMaterial({ map: wlTex, roughness: darkDeskOnly ? 0.84 : 0.78, metalness: 0.0, envMapIntensity: 0.25 })
    );
    wLabel.position.y = 0.165; wLabel.rotation.set(0, s01V3 ? Math.PI * 0.78 : (s01V4 ? 0.36 : -0.08), 0.032);
    wineG.add(wLabel);

    const wbPos = opts.bottlePos || (s01V3 ? [0.60, 0.24, 0.86] : (s01V4 ? [-0.62, -0.22, 0.86] : [-0.52, -0.16, 0.86]));
    wineG.position.copy(B2T(wbPos));
    scene.add(wineG);
    addContactAO(THREE, scene, [wbPos[0], wbPos[1], wbPos[2] + 0.002], 0.17, 0.17, 0.56);

    // Cut-glass Inkwell + gleaming Brass Collar + slightly crooked Wooden Dip Pen
    const inkPos = s01V3 ? [-0.62, 0.12, 0.86] : (s01V4 ? [0.66, -0.12, 0.86] : [0.68, -0.04, 0.86]);
    const inkG = new THREE.Group();
    const inkBase = new THREE.Mesh(
      bevelBoxGeo(THREE, 0.135, 0.095, 0.135, 0.02, 2),
      new THREE.MeshPhysicalMaterial({ color: '#1b2038', roughness: 0.09, metalness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04, emissive: '#0c1024', emissiveIntensity: 0.14, envMapIntensity: 0.45 })
    );
    inkBase.position.y = 0.048; inkBase.castShadow = true; inkG.add(inkBase);
    const inkCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.050, 0.032, 20), brassM);
    inkCollar.position.y = 0.108; inkG.add(inkCollar);
    const inkPool = new THREE.Mesh(new THREE.CircleGeometry(0.036, 18), new THREE.MeshPhysicalMaterial({ color: '#10142a', roughness: 0.06, clearcoat: 1.0 }));
    inkPool.rotation.x = -Math.PI / 2; inkPool.position.y = 0.125; inkG.add(inkPool);
    inkG.position.copy(B2T(inkPos)); inkG.rotation.y = 0.28; scene.add(inkG);
    addContactAO(THREE, scene, [inkPos[0], inkPos[1], 0.862], 0.13, 0.13, 0.48);

    // Slightly crooked dip pen resting right across blotter beside bottom-right corner
    const penG = new THREE.Group();
    const penShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, 0.40, 12), M('#4b2420', 0.42));
    penShaft.rotation.z = Math.PI / 2; penShaft.castShadow = true; penG.add(penShaft);
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.011, 0.055, 12), brassM);
    ferrule.rotation.z = Math.PI / 2; ferrule.position.x = -0.20; penG.add(ferrule);
    const nib = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.065, 6), new THREE.MeshStandardMaterial({ roughnessMap: metalRough.roughnessMap, normalMap: metalRough.normalMap, color: '#dce4ec', metalness: 0.45, roughness: 0.22, emissive: '#1e2430', emissiveIntensity: 0.16, envMapIntensity: 0.45 }));
    nib.rotation.z = Math.PI / 2; nib.position.x = -0.255; penG.add(nib);
    penG.position.copy(B2T([0.60, -0.30, 0.882]));
    penG.rotation.set(0.0, 0.56, -0.02);
    scene.add(penG);
    addContactAO(THREE, scene, [0.60, -0.30, 0.872], 0.24, 0.055, 0.36, 0.56);

    // Subtle tiny floating dust motes confined to upper lamp/window air cone (NEVER blocking doc text!)
    const moteCount = 34;
    const mBase = new Float32Array(moteCount * 3);
    const mPos = new Float32Array(moteCount * 3);
    const mPhase = new Float32Array(moteCount);
    let ms = 19041;
    const mrnd = () => { ms = (ms * 1664525 + 1013904223) >>> 0; return ms / 4294967296; };
    for (let i = 0; i < moteCount; i++) {
      mBase[i * 3] = -0.95 + mrnd() * 1.45;
      mBase[i * 3 + 1] = 1.32 + mrnd() * 0.92;
      mBase[i * 3 + 2] = -0.68 + mrnd() * 0.52;
      mPos[i * 3] = mBase[i * 3]; mPos[i * 3 + 1] = mBase[i * 3 + 1]; mPos[i * 3 + 2] = mBase[i * 3 + 2];
      mPhase[i] = mrnd() * Math.PI * 2;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    const mc = document.createElement('canvas'); mc.width = mc.height = 64;
    const mg = mc.getContext('2d');
    const mgr = mg.createRadialGradient(32, 32, 2, 32, 32, 30);
    mgr.addColorStop(0.0, 'rgba(255,244,210,0.85)');
    mgr.addColorStop(0.45, 'rgba(255,228,170,0.30)');
    mgr.addColorStop(1.0, 'rgba(255,220,150,0.0)');
    mg.fillStyle = mgr; mg.fillRect(0, 0, 64, 64);
    const moteMat = new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(mc),
      size: 0.012,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustMotes = new THREE.Points(moteGeo, moteMat);
    scene.add(dustMotes);

    // Live wet-ink signature overlay layer (coplanar curved mesh 0.002m above parchment for s01V2!)
    let sigOverlayMesh = null;
    const evalDocSurfaceWorld = (svgX, svgY, lift = 0.0) => {
      const px = (svgX / 900 - 0.5) * docW;
      const py = (0.5 - svgY / 1140) * docH;
      const nx = px / (docW / 2), ny = py / (docH / 2);
      const softBow = Math.cos(nx * Math.PI * 0.48) * 0.014;
      const topCurl = ny > 0.55 ? Math.pow((ny - 0.55) / 0.45, 2) * 0.010 : 0;
      const botRightCurl = (nx > 0.40 && ny < -0.35)
        ? Math.pow((nx - 0.40) / 0.60, 1.8) * Math.pow((-ny - 0.35) / 0.65, 1.6) * 0.024
        : 0;
      docG.updateMatrixWorld(true);
      const localPt = new THREE.Vector3(px, 0.026 + softBow + topCurl + botRightCurl + lift, -py);
      return localPt.applyMatrix4(docG.matrixWorld);
    };
    if ((s01V2 || darkDeskOnly) && opts.sigTex) {
      const sigMat = darkDeskOnly
        ? new THREE.MeshBasicMaterial({ map: opts.sigTex, transparent: true, depthWrite: false })
        : new THREE.MeshStandardMaterial({ map: opts.sigTex, transparent: true, roughness: 0.28, metalness: 0.05, depthWrite: false });
      sigOverlayMesh = new THREE.Mesh(pgGeo.clone(), sigMat);
      sigOverlayMesh.rotation.x = -Math.PI / 2;
      sigOverlayMesh.position.y = darkDeskOnly ? 0.032 : 0.0285;
      sigOverlayMesh.renderOrder = 5;
      docG.add(sigOverlayMesh);
    }

    s01Handles = { docMat, docMesh, dustMotes, mBase, mPhase, wineG, inkG, penG, sigOverlayMesh, evalDocSurfaceWorld };
    if (s01V2 || darkDeskOnly) {
      penG.visible = false;
    }
  } else {
  const bkScale = ending ? 1.12 : 1.02;
  bkG.add(new THREE.Mesh(bevelBoxGeo(THREE, 0.96 * bkScale, 0.04, 0.64 * bkScale, 0.012, 2), M('#4b2024', 0.78)));
  const pageBlock = new THREE.Mesh(bevelBoxGeo(THREE, 0.88 * bkScale, 0.026, 0.58 * bkScale, 0.005, 1), M('#e8d9b8', 0.90));
  pageBlock.position.y = 0.028; pageBlock.castShadow = true; pageBlock.receiveShadow = true; bkG.add(pageBlock);
  // Gently curled thick double-spread paper sheet with crisp edge highlight (never a razor-flat decal!)
  const pgGeo = new THREE.PlaneGeometry(0.86 * bkScale, 0.56 * bkScale, 28, 4);
  const pgPos = pgGeo.attributes.position;
  for (let i = 0; i < pgPos.count; i++) {
    const px = pgPos.getX(i);
    const nx = Math.abs(px) / (0.43 * bkScale); // 0 at gutter spine, 1 at outer page edge
    const arch = Math.sin(Math.min(1, nx) * Math.PI * 0.92) * 0.020 * bkScale;
    const cornerLift = nx > 0.72 ? Math.pow((nx - 0.72) / 0.28, 2) * 0.008 * bkScale : 0;
    pgPos.setZ(i, arch + cornerLift);
  }
  pgGeo.computeVertexNormals();
  const pgTex = makeLedgerTex(ending);
  const pages = new THREE.Mesh(pgGeo, new THREE.MeshStandardMaterial({ map: pgTex, roughness: 0.86, metalness: 0.0, emissiveMap: pgTex, emissive: '#ffffff', emissiveIntensity: 0.16, envMapIntensity: 0.20 }));
  pages.rotation.x = -Math.PI / 2; pages.position.y = 0.041; pages.receiveShadow = true; bkG.add(pages);
  // Subtle warm paper edge highlight strips along outer left/right sheet lips
  for (const s of [-1, 1]) {
    const edgeLip = new THREE.Mesh(bevelBoxGeo(THREE, 0.012, 0.006, 0.558 * bkScale, 0.002, 1), M('#fbf5e6', 0.74));
    edgeLip.position.set(s * 0.428 * bkScale, 0.050, 0); bkG.add(edgeLip);
  }
  const bkPos = [ending ? -0.10 : 0.0, 0.14, 0.94];
  bkG.position.copy(B2T(bkPos)); bkG.rotation.x = 0.24; bkG.rotation.y = ending ? 0.04 : -0.04; scene.add(bkG);
  addContactAO(THREE, scene, [bkPos[0], bkPos[1], 0.875], 0.56 * bkScale, 0.38 * bkScale, 0.34);
  }

  // Period-accurate lighting fixture: 1904 brass kerosene/oil desk lamp (s01V2, s01V3, s01V4) vs electric banker's lamp (legacy)
  let oilLampHandles = null;
  if (s01V2 || darkDeskOnly) {
    const lx = s01V3 ? 0.56 : (s01V4 ? -0.84 : -0.80);
    const ly = s01V3 ? -0.34 : (s01V4 ? 0.52 : 0.28);
    const oilG = new THREE.Group();
    const basePts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.145, 0), new THREE.Vector2(0.142, 0.025),
      new THREE.Vector2(0.105, 0.055), new THREE.Vector2(0.062, 0.095), new THREE.Vector2(0.048, 0.145),
      new THREE.Vector2(0.118, 0.195), new THREE.Vector2(0.132, 0.245), new THREE.Vector2(0.112, 0.292),
      new THREE.Vector2(0.068, 0.312), new THREE.Vector2(0.072, 0.355), new THREE.Vector2(0.056, 0.365),
    ];
    const oilBody = new THREE.Mesh(new THREE.LatheGeometry(basePts, 32), brassM);
    oilBody.castShadow = true; oilBody.receiveShadow = true; oilG.add(oilBody);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.070, 0.042, 24), brassM);
    collar.position.y = 0.345; oilG.add(collar);
    const wickStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 10), brassM);
    wickStem.rotation.z = Math.PI / 2; wickStem.position.set(0.082, 0.342, 0.0); oilG.add(wickStem);
    const wickKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 16), brassM);
    wickKnob.rotation.z = Math.PI / 2; wickKnob.position.set(0.122, 0.342, 0.0); oilG.add(wickKnob);

    const wick = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.008), M('#302016', 0.96));
    wick.position.y = 0.372; oilG.add(wick);

    const flameG = new THREE.Group();
    const flOuter = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 14, 12),
      new THREE.MeshBasicMaterial({ color: '#ff9a2e', transparent: true, opacity: 0.88 })
    );
    flOuter.scale.set(0.66, 1.95, 0.56); flOuter.position.y = 0.048; flameG.add(flOuter);
    const flCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 12, 10),
      new THREE.MeshBasicMaterial({ color: '#fff6cf' })
    );
    flCore.scale.set(0.60, 1.72, 0.50); flCore.position.y = 0.034; flameG.add(flCore);
    const hc = document.createElement('canvas'); hc.width = hc.height = 128;
    const hg = hc.getContext('2d');
    const hgr = hg.createRadialGradient(64, 64, 4, 64, 64, 60);
    hgr.addColorStop(0.0, s01V4 ? 'rgba(255,214,118,0.48)' : 'rgba(255,222,135,0.75)');
    hgr.addColorStop(0.38, s01V4 ? 'rgba(255,156,58,0.16)' : 'rgba(255,168,68,0.28)');
    hgr.addColorStop(1.0, 'rgba(255,130,30,0.0)');
    hg.fillStyle = hgr; hg.fillRect(0, 0, 128, 128);
    const flHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(hc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const hScale = s01V4 ? 0.24 : 0.46;
    flHalo.scale.set(hScale, hScale, 1); flHalo.position.y = 0.055; flameG.add(flHalo);
    flameG.position.y = 0.376; oilG.add(flameG);

    const chPts = [
      new THREE.Vector2(0.056, 0.352), new THREE.Vector2(0.088, 0.425), new THREE.Vector2(0.082, 0.505),
      new THREE.Vector2(0.050, 0.615), new THREE.Vector2(0.048, 0.725), new THREE.Vector2(0.054, 0.760),
    ];
    const chMat = new THREE.MeshPhysicalMaterial({
      color: s01V4 ? '#fffdf8' : '#fff6e6',
      transparent: true,
      opacity: s01V4 ? 0.14 : 0.32,
      roughness: s01V4 ? 0.04 : 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 0.98,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 0.45,
    });
    const chimney = new THREE.Mesh(new THREE.LatheGeometry(chPts, 36), chMat);
    oilG.add(chimney);
    if (s01V4) {
      // Subtle crisp rim rings on hurricane chimney lip & base waist so clear glass reads sharp (zero milky wash!)
      const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.0028, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffecd0', transparent: true, opacity: 0.42 }));
      lipRing.rotation.x = Math.PI / 2; lipRing.position.y = 0.760; oilG.add(lipRing);
      const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0022, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffdfa8', transparent: true, opacity: 0.24 }));
      waistRing.rotation.x = Math.PI / 2; waistRing.position.y = 0.425; oilG.add(waistRing);
    }

    oilG.position.copy(B2T([lx, ly, 0.86]));
    scene.add(oilG);
    addContactAO(THREE, scene, [lx, ly, 0.862], 0.22, 0.22, s01V4 ? 0.56 : 0.46);
    oilLampHandles = { flameG, flHalo };
  } else {
    // Classic emerald banker's lamp + contact AO ring (legacy opening/ending/s01_approval modes)
    const lx = s01Approval ? -0.78 : -1.02;
    const ly = s01Approval ? 0.56 : 0.44;
    cyl('lamp_base', 0.14, 0.04, [lx, ly, 0.86], brassM, { r2: 0.11 });
    addContactAO(THREE, scene, [lx, ly, 0.862], 0.19, 0.19, 0.40);
    cyl('lamp_stem', 0.022, 0.44, [lx, ly, 0.90], brassM);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.34, 20, 1, false, 0, Math.PI),
      new THREE.MeshPhysicalMaterial({ color: '#2b8a58', roughness: 0.20, clearcoat: 0.8, emissive: '#0e3620', emissiveIntensity: ending ? 0.38 : 0.22, envMapIntensity: 0.45 })
    );
    shade.rotation.z = Math.PI / 2; shade.rotation.y = Math.PI / 2;
    shade.position.copy(B2T([lx, ly - 0.06, 1.32])); add(shade, 'lamp_shade');
    const bulbGlow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff3c4' }));
    bulbGlow.position.copy(B2T([lx, ly - 0.06, 1.29])); scene.add(bulbGlow);
  }

  const skullTex = makeSkullLabelTex(THREE);
  const greenGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3ca448'), roughness: 0.10, metalness: 0.06,
    clearcoat: 1.0, clearcoatRoughness: 0.05, reflectivity: 0.94,
    emissive: new THREE.Color('#0a280c'), emissiveIntensity: 0.08, envMapIntensity: 0.45,
  });
  const corkMat = M('#9f7448', 0.88);

  if (anyS01) {
    // Clean desk — wine bottle, approval doc, inkwell, dip pen & period lamp only
  } else if (!ending) {
    // Bright brushed tin water cup (roughness+normal only, no dark grey diffuse multiply!) + AO ring
    cyl('water_cup', 0.078, 0.18, [-0.82, -0.05, 0.86], new THREE.MeshStandardMaterial({ roughnessMap: metalRough.roughnessMap, normalMap: metalRough.normalMap, normalScale: new THREE.Vector2(0.3, 0.3), color: '#d4e0e8', metalness: 0.36, roughness: 0.28, emissive: '#222c34', emissiveIntensity: 0.12, envMapIntensity: 0.45 }), { r2: 0.088 });
    addContactAO(THREE, scene, [-0.82, -0.05, 0.862], 0.115, 0.115, 0.44);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.009, 10, 24), brassM);
    rim.rotation.x = Math.PI / 2; rim.position.copy(B2T([-0.82, -0.05, 1.04])); scene.add(rim);
    cyl('water_top', 0.078, 0.01, [-0.82, -0.05, 1.025], new THREE.MeshBasicMaterial({ color: '#58b4e3' }));

    // Toy vintage red touring car + contact AO decal
    const carG = new THREE.Group();
    const tRed = new THREE.MeshPhysicalMaterial({ color: '#ba3c34', roughness: 0.28, metalness: 0.18, clearcoat: 0.85, envMapIntensity: 0.45 });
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
    addContactAO(THREE, scene, [-0.46, -0.26, 0.875], 0.25, 0.15, 0.42, 0.22);

    // Clearcoat skull bottle + AO ring
    const bPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.09, 0), new THREE.Vector2(0.09, 0.19), new THREE.Vector2(0.042, 0.25), new THREE.Vector2(0.042, 0.34), new THREE.Vector2(0.050, 0.35), new THREE.Vector2(0.036, 0.35)];
    const pb = new THREE.Mesh(new THREE.LatheGeometry(bPts, 28), greenGlass);
    pb.position.copy(B2T([0.80, -0.08, 0.86])); add(pb, 'poison_bottle');
    addContactAO(THREE, scene, [0.80, -0.08, 0.862], 0.13, 0.13, 0.46);
    cyl('poison_cork', 0.032, 0.055, [0.80, -0.08, 1.21], corkMat, { r2: 0.037 });
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: skullTex }));
    lbl.position.copy(B2T([0.80, -0.172, 0.97])); scene.add(lbl);

    // Red rubber stamp + AO ring
    cyl('stamp_base', 0.056, 0.045, [0.47, -0.12, 0.86], M('#723a22', 0.72));
    addContactAO(THREE, scene, [0.47, -0.12, 0.862], 0.088, 0.088, 0.44);
    cyl('stamp_handle', 0.034, 0.12, [0.47, -0.12, 0.905], M('#b8342c', 0.42), { r2: 0.044 });
    const knobS = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), M('#b8342c', 0.40));
    knobS.position.copy(B2T([0.47, -0.12, 1.03])); scene.add(knobS);
  } else {
    // Dusk payoff: glowing brushed-gold medal + trophy + poison callback + tight AO rings!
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
    bBox('medal_ribbon_l', 0.10, 0.34, 0.022, [0.57, -0.15, 0.87], M('#b22d32', 0.82), { rz: 0.28, r: 0.008 });
    bBox('medal_ribbon_r', 0.10, 0.34, 0.022, [0.73, -0.15, 0.87], M('#b22d32', 0.82), { rz: -0.28, r: 0.008 });
    const medalG = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.036, 36), brassM); disc.rotation.x = Math.PI / 2; medalG.add(disc);
    const rimM = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.016, 12, 36), brassM); rimM.position.z = 0.012; medalG.add(rimM);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.18, 36), new THREE.MeshBasicMaterial({ map: goldTex })); face.position.z = 0.021; medalG.add(face);
    medalG.position.copy(B2T([0.65, -0.12, 1.09])); medalG.rotation.set(-0.22, -0.18, 0); scene.add(medalG);
    addContactAO(THREE, scene, [0.65, -0.12, 0.865], 0.28, 0.20, 0.44);

    const tPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.08, 0), new THREE.Vector2(0.03, 0.08), new THREE.Vector2(0.035, 0.14), new THREE.Vector2(0.13, 0.20), new THREE.Vector2(0.16, 0.34), new THREE.Vector2(0.175, 0.37), new THREE.Vector2(0.14, 0.37)];
    bBox('trophy_base', 0.22, 0.22, 0.08, [0.96, 0.28, 0.86], oakDarkMat, { r: 0.015 });
    addContactAO(THREE, scene, [0.96, 0.28, 0.862], 0.18, 0.18, 0.45);
    const cup = new THREE.Mesh(new THREE.LatheGeometry(tPts, 28), brassM);
    cup.position.copy(B2T([0.96, 0.28, 0.94])); add(cup, 'trophy_cup');
    for (const s of [-1, 1]) {
      const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 8, 18, Math.PI * 1.25), brassM);
      hdl.position.copy(B2T([0.96 + s * 0.15, 0.28, 1.21]));
      hdl.rotation.z = s > 0 ? -Math.PI * 0.62 : Math.PI * 0.38;
      scene.add(hdl);
    }

    const bPts2 = [new THREE.Vector2(0, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0.075, 0.16), new THREE.Vector2(0.034, 0.22), new THREE.Vector2(0.034, 0.29), new THREE.Vector2(0.042, 0.30)];
    const pb2 = new THREE.Mesh(new THREE.LatheGeometry(bPts2, 24), greenGlass);
    pb2.position.copy(B2T([-0.92, -0.14, 0.86])); add(pb2, 'poison_callback');
    addContactAO(THREE, scene, [-0.92, -0.14, 0.862], 0.115, 0.115, 0.46);
    cyl('poison_cork2', 0.028, 0.048, [-0.92, -0.14, 1.16], corkMat, { r2: 0.033 });
    const lbl2 = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ map: skullTex }));
    lbl2.position.copy(B2T([-0.92, -0.217, 0.95])); scene.add(lbl2);
  }

  // Lighting (look_override.json): raking directional key + controlled bounce fill + tuned shadow biases
  const key = new THREE.DirectionalLight(ending ? '#ffc87c' : '#ffecd0', ending ? 2.75 : 2.55);
  key.position.set(ending ? -4.8 : -4.2, ending ? 4.8 : 5.4, ending ? 3.4 : 3.8);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00045; key.shadow.normalBias = 0.025;
  key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 4; key.shadow.camera.bottom = -4;
  scene.add(key);
  scene.add(new THREE.HemisphereLight(ending ? '#d2b698' : '#efe2cb', ending ? '#4e3929' : '#563f2e', ending ? 0.64 : 0.72));
  const lampPt = new THREE.PointLight(ending ? '#ffda90' : ((s01V2 || darkDeskOnly) ? '#ffc86e' : '#ffdc96'), ending ? 1.95 : (darkDeskOnly ? 2.15 : s01V2 ? 1.85 : 1.35), ending ? 4.5 : (darkDeskOnly ? 5.2 : s01V2 ? 4.8 : 4.2));
  lampPt.position.copy(B2T([s01V3 ? 0.56 : (s01V4 ? -0.84 : (s01V2 ? -0.80 : (s01Approval ? -0.78 : -1.02))), s01V3 ? -0.34 : (s01V4 ? 0.52 : (s01V2 ? 0.28 : (s01Approval ? 0.34 : 0.25))), (s01V2 || darkDeskOnly) ? 1.30 : 1.22])); scene.add(lampPt);
  if (anyS01) {
    // Soft warm bounce fill (castShadow: false) lifts crushed dark mahogany/bottle shadow toe without flattening raking key!
    const bounce = new THREE.DirectionalLight('#f0dcc0', darkDeskOnly ? 0.40 : 0.48);
    bounce.position.set(s01V3 ? -3.2 : 3.8, 2.4, s01V3 ? -3.6 : 4.4);
    scene.add(bounce);
    // Subtle dark-toe ambient floor keeping shadows velvety warm instead of pure #000 black
    scene.add(new THREE.AmbientLight('#44362e', darkDeskOnly ? 0.42 : 0.52));
  }
  return { key, lampPt, s01Handles, oilLampHandles };
}
