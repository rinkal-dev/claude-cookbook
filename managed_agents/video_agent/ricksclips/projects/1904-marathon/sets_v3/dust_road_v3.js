// Gate 1 Poly Haven Look Test Set: KF2 Dusty Dirt Road (14 Finishers + Upgraded Stone/Timber Water Well)
// Wires CC0 Poly Haven maps: gravelly_sand, leafy_grass, bark_brown_02, rock_wall_13, weathered_brown_planks, metal_plate.
// Restraint: envMapIntensity capped <= 0.45, calm hit-reference saturation (~0.43), soft black floor.
import { bevelBoxGeo, addCumulusSky, addGrassTufts } from '../sets_v2/materials_v2.js';
import { loadPBRSet } from './pbr_assets.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

function buildClusteredTreePBR(THREE, scene, pos, s, barkSet, { seed = 101 } = {}) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(barkSet, 1.4, 2.2),
    color: new THREE.Color('#cfc2b2'),
    roughness: 0.94,
    normalScale: new THREE.Vector2(1.1, 1.1),
    envMapIntensity: 0.35,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.20 * s, 0.36 * s, 2.9 * s, 12), trunkMat);
  trunk.position.set(0, 1.45 * s, 0);
  trunk.rotation.z = (rng() - 0.5) * 0.12;
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);

  for (let i = 0; i < 3; i++) {
    const ang = i * 2.1 + rng() * 0.4;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.16 * s, 1.4 * s, 8), trunkMat);
    br.position.set(Math.cos(ang) * 0.48 * s, 2.6 * s, Math.sin(ang) * 0.48 * s);
    br.rotation.set(Math.sin(ang) * 0.62, 0, -Math.cos(ang) * 0.62);
    br.castShadow = true; g.add(br);
  }

  // Calm dusty-Missouri olive/sage leaf palette (Hit sat ~0.43)
  const leafPalette = ['#4c6737', '#5b763f', '#6c874a', '#789254'];
  const leafMats = leafPalette.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.90, envMapIntensity: 0.25 }));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rng() * 0.35;
    const rad = (0.45 + rng() * 1.15) * s;
    const h = (2.65 + rng() * 1.7) * s;
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry((0.62 + rng() * 0.36) * s, 1), leafMats[i % leafMats.length]);
    puff.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad);
    puff.scale.set(1.12, 0.85, 1.0);
    puff.castShadow = true; puff.receiveShadow = true;
    g.add(puff);
  }
  g.position.copy(B2T(pos));
  scene.add(g);
}

function buildWaterWellLandmark(THREE, scene, pos, yaw, stoneSet, woodSet, metalSet) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(stoneSet, 2.6, 1.2),
    color: new THREE.Color('#d7cfc2'),
    roughness: 0.90,
    normalScale: new THREE.Vector2(1.25, 1.25),
    envMapIntensity: 0.35,
  });
  const copingMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(stoneSet, 3.0, 0.5),
    color: new THREE.Color('#e2dacb'),
    roughness: 0.84,
    normalScale: new THREE.Vector2(0.85, 0.85),
    envMapIntensity: 0.38,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 1.5, 1.0),
    color: new THREE.Color('#ead4ba'),
    roughness: 0.84,
    normalScale: new THREE.Vector2(0.9, 0.9),
    envMapIntensity: 0.38,
  });
  const roofWoodMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 2.2, 1.4),
    color: new THREE.Color('#dba688'),
    roughness: 0.86,
    normalScale: new THREE.Vector2(0.95, 0.95),
    envMapIntensity: 0.36,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(metalSet, 1.5, 1.5),
    color: new THREE.Color('#5c5960'),
    metalness: 0.65,
    roughness: 0.45,
    envMapIntensity: 0.45,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(metalSet, 1.2, 1.2),
    color: new THREE.Color('#dfc068'),
    metalness: 0.60,
    roughness: 0.34,
    envMapIntensity: 0.45,
  });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#b89f72', roughness: 0.94, envMapIntensity: 0.25 });

  // Ground cobble apron ring so the well feels truly planted on the dusty shoulder
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.08, 22), copingMat);
  apron.position.y = 0.04; apron.receiveShadow = true; g.add(apron);

  // Masonry stone well shaft (hollow feel via outer wall + recessed dark water disk)
  const wallOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.88, 0.92, 24), stoneMat);
  wallOuter.position.y = 0.48; wallOuter.castShadow = true; wallOuter.receiveShadow = true; g.add(wallOuter);

  // Beveled stone rim / coping torus
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.115, 12, 28), copingMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.95; rim.castShadow = true; rim.receiveShadow = true; g.add(rim);

  // Deep reflective water plane inside rim
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 24),
    new THREE.MeshPhysicalMaterial({ color: '#3b5c66', roughness: 0.14, metalness: 0.05, clearcoat: 0.9, envMapIntensity: 0.45 })
  );
  water.rotation.x = -Math.PI / 2; water.position.y = 0.91; g.add(water);

  // Twin stout timber upright posts + angled knee braces + lintel beam
  for (const dx of [-0.80, 0.80]) {
    const post = new THREE.Mesh(bevelBoxGeo(THREE, 0.14, 1.65, 0.14, 0.02, 1), woodMat);
    post.position.set(dx, 1.68, 0); post.castShadow = true; g.add(post);
    const brace = new THREE.Mesh(bevelBoxGeo(THREE, 0.09, 0.48, 0.09, 0.015, 1), woodMat);
    brace.position.set(dx * 0.78, 2.28, 0);
    brace.rotation.z = dx > 0 ? 0.78 : -0.78;
    brace.castShadow = true; g.add(brace);
  }
  const ridgeBeam = new THREE.Mesh(bevelBoxGeo(THREE, 2.15, 0.13, 0.13, 0.02, 1), woodMat);
  ridgeBeam.position.set(0, 2.98, 0); ridgeBeam.castShadow = true; g.add(ridgeBeam);

  // Peaked timber gable roof (two plank slabs + trim bargeboards)
  for (const s of [-1, 1]) {
    const slab = new THREE.Mesh(bevelBoxGeo(THREE, 2.25, 0.085, 1.06, 0.018, 1), roofWoodMat);
    slab.position.set(0, 2.74, s * 0.42);
    slab.rotation.x = s * 0.56;
    slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
  }
  // Gable triangle filler caps
  const triGeo = new THREE.ConeGeometry(0.84, 0.52, 4);
  const gCap = new THREE.Mesh(bevelBoxGeo(THREE, 0.12, 0.12, 2.26, 0.02, 1), ironMat);
  gCap.rotation.y = Math.PI / 2; gCap.position.set(0, 3.02, 0); g.add(gCap);

  // Windlass roller + coiled hemp rope + forged iron crank handle
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.56, 14), woodMat);
  roller.rotation.z = Math.PI / 2; roller.position.set(0, 1.78, 0); roller.castShadow = true; g.add(roller);
  // Coiled rope wraps
  for (let i = -3; i <= 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.018, 8, 16), ropeMat);
    coil.rotation.y = Math.PI / 2; coil.position.set(i * 0.042, 1.78, 0); g.add(coil);
  }
  // Forged iron axle + crank arm + wooden grip on right side
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.98, 10), ironMat);
  axle.rotation.z = Math.PI / 2; axle.position.set(0.10, 1.78, 0); g.add(axle);
  const crankArm = new THREE.Mesh(bevelBoxGeo(THREE, 0.04, 0.34, 0.04, 0.008, 1), ironMat);
  crankArm.position.set(1.06, 1.64, 0.02); g.add(crankArm);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.20, 10), woodMat);
  grip.rotation.z = Math.PI / 2; grip.position.set(1.16, 1.50, 0.02); g.add(grip);

  // Vertical hanging rope + readable metal-hooped wooden water bucket perched right at rim edge!
  const vRope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 8), ropeMat);
  vRope.position.set(0.02, 1.48, 0.14); g.add(vRope);
  const bucket = new THREE.Group();
  const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.132, 0.30, 16), woodMat);
  bBody.castShadow = true; bucket.add(bBody);
  for (const hy of [-0.08, 0.09]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.15 + hy * 0.09, 0.012, 6, 18), ironMat);
    hoop.rotation.x = Math.PI / 2; hoop.position.y = hy; bucket.add(hoop);
  }
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.012, 6, 18, Math.PI), brassMat);
  bail.position.y = 0.13; bucket.add(bail);
  bucket.position.set(0.02, 1.15, 0.14);
  g.add(bucket);

  // Tiny grounded puddle splash + second spare wooden bucket at well base for storytelling
  const spare = bucket.clone();
  spare.scale.setScalar(0.95);
  spare.position.set(0.95, 0.22, 0.52);
  g.add(spare);

  g.position.copy(B2T(pos));
  g.rotation.y = yaw;
  scene.add(g);
}

function buildVintageCarV3(THREE, scene, pos, yaw, bodyCol, metalSet, woodSet) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const g = new THREE.Group();
  const bodyM = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyCol),
    roughness: 0.32,
    metalness: 0.22,
    envMapIntensity: 0.45,
  });
  const darkM = new THREE.MeshStandardMaterial({ color: '#2f2c33', roughness: 0.68, envMapIntensity: 0.32 });
  const brassM = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(metalSet, 1.5, 1.5),
    color: new THREE.Color('#e3bc58'),
    metalness: 0.62,
    roughness: 0.30,
    envMapIntensity: 0.45,
  });
  const spokeM = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 1, 1),
    color: new THREE.Color('#a47448'),
    roughness: 0.80,
  });
  const leatherM = new THREE.MeshStandardMaterial({ color: '#613c26', roughness: 0.78 });

  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, z, -y); mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
  };
  put(bevelBoxGeo(THREE, 3.42, 0.16, 1.38, 0.03, 2), darkM, 0, 0, 0.56);
  for (const sy of [-0.82, 0.82]) put(bevelBoxGeo(THREE, 1.78, 0.06, 0.26, 0.02, 2), darkM, -0.05, sy, 0.48);
  put(bevelBoxGeo(THREE, 1.24, 0.60, 0.90, 0.08, 3), bodyM, 0.96, 0, 0.96);
  put(bevelBoxGeo(THREE, 0.12, 0.68, 0.94, 0.035, 2), brassM, 1.57, 0, 0.96);
  for (let i = -3; i <= 3; i++) put(new THREE.BoxGeometry(0.03, 0.52, 0.03), darkM, 1.635, i * 0.10, 0.96);
  for (const sy of [-0.52, 0.52]) {
    put(new THREE.CylinderGeometry(0.14, 0.12, 0.20, 16), brassM, 1.64, sy, 0.94, 0, 0, Math.PI / 2);
    put(new THREE.CircleGeometry(0.125, 16), new THREE.MeshBasicMaterial({ color: '#fdf0c4' }), 1.746, sy, 0.94, 0, Math.PI / 2, 0);
  }
  put(bevelBoxGeo(THREE, 1.92, 0.54, 1.36, 0.07, 3), bodyM, -0.62, 0, 0.89);
  put(bevelBoxGeo(THREE, 0.56, 0.46, 1.22, 0.08, 2), leatherM, -0.10, 0, 1.05);
  put(bevelBoxGeo(THREE, 0.24, 0.72, 1.22, 0.08, 2), leatherM, -0.35, 0, 1.20);
  put(bevelBoxGeo(THREE, 0.58, 0.48, 1.24, 0.08, 2), leatherM, -1.16, 0, 1.05);
  put(bevelBoxGeo(THREE, 0.26, 0.80, 1.24, 0.08, 2), leatherM, -1.46, 0, 1.29);
  put(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 10), brassM, 0.24, -0.32, 1.25, 0, 0, 0.45);
  put(new THREE.TorusGeometry(0.19, 0.026, 10, 20), darkM, 0.10, -0.32, 1.54, 0, Math.PI / 2, 0);
  for (const wx of [-1.22, 1.22]) for (const wy of [-0.74, 0.74]) {
    put(new THREE.TorusGeometry(0.42, 0.068, 12, 26), darkM, wx, wy, 0.48);
    put(new THREE.CylinderGeometry(0.095, 0.095, 0.13, 14), brassM, wx, wy, 0.48, Math.PI / 2, 0, 0);
    for (let k = 0; k < 6; k++) put(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 6), spokeM, wx, wy, 0.48, 0, 0, k * Math.PI / 3);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.075, 8, 18, Math.PI * 0.78), darkM);
    arch.scale.set(1, 1, 2.2); arch.position.set(wx, 0.48, -wy); arch.rotation.z = Math.PI * 0.11;
    arch.castShadow = true; g.add(arch);
  }
  g.position.copy(B2T(pos)); g.rotation.y = yaw; scene.add(g);
}

export async function build(THREE, scene) {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const [dirtSet, grassSet, barkSet, stoneSet, woodSet, metalSet] = await Promise.all([
    loadPBRSet(THREE, 'dirt_road__gravelly_sand', 'gravelly_sand', { repeat: [2.4, 26] }),
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [26, 26] }),
    loadPBRSet(THREE, 'tree_bark__bark_brown_02', 'bark_brown_02', { repeat: [1.4, 2.2] }),
    loadPBRSet(THREE, 'stone_cobble__rock_wall_13', 'rock_wall_13', { repeat: [2.5, 1.2] }),
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [1.5, 1.0] }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.5, 1.5], hasMetal: true }),
  ]);

  // Calmer Hit-reference sky & atmospheric haze (sat ~0.43, lifted blacks)
  addCumulusSky(THREE, scene, { top: '#5d86b0', mid: '#9eb6cb', hor: '#ecdbc0', haze: '#dcc8aa', cloudY: 22, cloudDist: 56, seed: 17 });
  scene.fog = new THREE.Fog('#e0c9a5', 24, 92);

  const sun = new THREE.Mesh(new THREE.CircleGeometry(3.5, 28), new THREE.MeshBasicMaterial({ color: '#fbf1d6', fog: false }));
  sun.position.copy(B2T([-14, 62, 26])); scene.add(sun);

  // Meadow grass shoulders (real leafy_grass PBR, calmed dusty-summer tint)
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ ...grassSet, color: new THREE.Color('#c8c99f'), roughness: 0.96, envMapIntensity: 0.28 })
  );
  grass.rotation.x = -Math.PI / 2; grass.position.copy(B2T([0, 40, -0.02])); grass.receiveShadow = true; scene.add(grass);

  // Dusty gravelly_sand marathon road with gentle wheel ruts
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 220),
    new THREE.MeshStandardMaterial({ ...dirtSet, color: new THREE.Color('#e2d0b4'), roughness: 0.94, normalScale: new THREE.Vector2(0.85, 0.85), envMapIntensity: 0.25 })
  );
  road.rotation.x = -Math.PI / 2; road.position.copy(B2T([0, 40, 0])); road.receiveShadow = true; scene.add(road);

  // Soft wheel-rut darkening overlay guiding the eye forward along the course
  const rutC = document.createElement('canvas'); rutC.width = 512; rutC.height = 512;
  const rg = rutC.getContext('2d');
  for (const rx of [138, 374]) {
    const gr = rg.createLinearGradient(rx - 44, 0, rx + 44, 0);
    gr.addColorStop(0, 'rgba(72,50,28,0)'); gr.addColorStop(0.5, 'rgba(72,50,28,0.22)'); gr.addColorStop(1, 'rgba(72,50,28,0)');
    rg.fillStyle = gr; rg.fillRect(rx - 44, 0, 88, 512);
  }
  const rutTex = new THREE.CanvasTexture(rutC); rutTex.wrapS = rutTex.wrapT = THREE.RepeatWrapping; rutTex.repeat.set(1, 14);
  const ruts = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 220), new THREE.MeshBasicMaterial({ map: rutTex, transparent: true, opacity: 0.65, depthWrite: false }));
  ruts.rotation.x = -Math.PI / 2; ruts.position.copy(B2T([0, 40, 0.006])); scene.add(ruts);

  // Rolling distant Missouri hills (calm desaturated tones)
  const hillCols = ['#8a8f6a', '#999a79', '#a9a285'];
  for (let i = -3; i <= 3; i++) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(14 + (Math.abs(i) % 3) * 4, 20, 14), new THREE.MeshStandardMaterial({ color: hillCols[(i + 3) % 3], roughness: 0.96, envMapIntensity: 0.2 }));
    h.scale.set(1.65, 0.38, 0.9); h.position.copy(B2T([i * 18, 66 + (Math.abs(i) % 2) * 8, -1.2])); scene.add(h);
  }

  // Split-rail fences (weathered_brown_planks PBR) + telegraph poles
  const fenceMat = new THREE.MeshStandardMaterial({
    ...cloneTexRepeat(woodSet, 1.0, 1.0),
    color: new THREE.Color('#b89b7e'),
    roughness: 0.90,
    envMapIntensity: 0.28,
  });
  for (const sx of [-5.8, 5.8]) {
    for (let y = -4; y <= 48; y += 4.2) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 8), fenceMat);
      post.position.copy(B2T([sx, y, 0.62])); post.castShadow = true; scene.add(post);
      for (const rz of [0.42, 0.88]) {
        const rail = new THREE.Mesh(bevelBoxGeo(THREE, 0.08, 0.09, 4.25, 0.015, 1), fenceMat);
        rail.position.copy(B2T([sx, y + 2.1, rz])); scene.add(rail);
      }
    }
  }
  for (let y = 4; y <= 44; y += 16) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.15, 6.2, 8), fenceMat);
    pole.position.copy(B2T([7.1, y, 3.1])); pole.castShadow = true; scene.add(pole);
    const bar = new THREE.Mesh(bevelBoxGeo(THREE, 1.5, 0.11, 0.11, 0.02, 1), fenceMat);
    bar.position.copy(B2T([7.1, y, 5.7])); scene.add(bar);
  }

  // Bark-textured clustered trees framing the road
  const treeSpots = [[-10.5, 15, 1.25, 101], [11.0, 21, 1.15, 107], [-13.5, 33, 1.4, 113], [12.5, 37, 1.3, 127], [-9.2, 43, 1.05, 131]];
  for (const [tx, ty, s, sd] of treeSpots) buildClusteredTreePBR(THREE, scene, [tx, ty, 0], s, barkSet, { seed: sd });

  // Roadside grass tufts framing the dusty edges
  const tuftSpots = [];
  for (let y = -2; y <= 14; y += 1.6) {
    tuftSpots.push([-4.85, y, 1.0 + (y % 2) * 0.25], [4.80, y + 0.6, 1.0 + (y % 3) * 0.2]);
  }
  addGrassTufts(THREE, scene, tuftSpots, '#6f8149', 64);

  // MILE 12 diegetic wooden sign on right shoulder
  const sx = 3.55, sy = 4.6;
  const post = new THREE.Mesh(bevelBoxGeo(THREE, 0.14, 1.68, 0.14, 0.025, 1), new THREE.MeshStandardMaterial({ color: '#d8ccb4', roughness: 0.85 }));
  post.position.copy(B2T([sx, sy + 0.13, 0.82])); post.castShadow = true; scene.add(post);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#efe5cf'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#3c2b1e'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118);
  g.fillStyle = '#231218'; g.font = 'bold 56px Georgia, serif'; g.textAlign = 'center'; g.fillText('MILE 12', 128, 82);
  const signTex = new THREE.CanvasTexture(c); signTex.colorSpace = THREE.SRGBColorSpace;
  const signBoard = new THREE.Mesh(bevelBoxGeo(THREE, 1.04, 0.52, 0.09, 0.02, 1), new THREE.MeshStandardMaterial({ color: '#dad0b8', roughness: 0.84 }));
  signBoard.position.copy(B2T([sx, sy, 1.56])); scene.add(signBoard);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.46), new THREE.MeshBasicMaterial({ map: signTex }));
  face.position.copy(B2T([sx, sy - 0.048, 1.56])); scene.add(face);

  // HERO LANDMARK: Upgraded stone-and-timber water well cleanly framed inside the LEFT road shoulder!
  buildWaterWellLandmark(THREE, scene, [-3.08, 4.35, 0], 0.42, stoneSet, woodSet, metalSet);

  // Officials' touring car kicking up dust further down the road
  buildVintageCarV3(THREE, scene, [0.55, 11.4, 0], 0.22, '#3c4a5c', metalSet, woodSet);

  // Soft swirling dust plumes between car and runners
  const dustM = new THREE.MeshBasicMaterial({ color: '#dbc49f', transparent: true, opacity: 0.38, depthWrite: false });
  const dustClouds = [
    [-0.9, 9.6, 0.78, 1.25], [1.2, 10.0, 0.95, 1.4], [0.2, 8.9, 1.2, 1.45],
    [-2.0, 9.2, 0.65, 1.05], [2.2, 9.1, 0.85, 1.2], [-0.3, 11.2, 1.75, 1.4],
  ];
  for (const [x, y, z, r] of dustClouds) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), dustM);
    m.scale.set(1.28, 0.65, 1.0); m.position.copy(B2T([x, y, z])); scene.add(m);
  }

  // Warm afternoon directional key + balanced sky/ground bounce (soft lifted shadows)
  const key = new THREE.DirectionalLight('#ffdfb0', 2.35);
  key.position.set(-10, 12, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -16; key.shadow.camera.right = 16; key.shadow.camera.top = 20; key.shadow.camera.bottom = -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#c6dcf0', '#b78d60', 1.32));
}
