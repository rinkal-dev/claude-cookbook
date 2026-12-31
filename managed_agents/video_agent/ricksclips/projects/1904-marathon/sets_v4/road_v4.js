// House-Style v4 Set: Dusty Marathon Road (modes: road_aerial, dust_pack, collapse, well_hero, well_runner, lorz_wide, lorz_cu)
// Uses real CC0 Poly Haven maps: gravelly_sand, leafy_grass, bark_brown_02, rock_wall_13, weathered_brown_planks, metal_plate.
// Zero flat oval clouds, zero blocky icosahedron dust/steam, zero ungrounded props!
import {
  bevelBoxGeo, loadPBRSet, cloneTexRepeat, addContactAO, addHitQualitySky,
  addSoftDustPlume, buildClusteredTreeV4, buildWaterWellV4, buildTouringCarV4,
  addGrassTufts, addLayeredRidgeHills,
} from './house_env.js';

export async function build(THREE, scene, mode = 'dust_pack') {
  const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
  const [dirtSet, grassSet, barkSet, stoneSet, woodSet, metalSet] = await Promise.all([
    loadPBRSet(THREE, 'dirt_road__gravelly_sand', 'gravelly_sand', { repeat: [2.4, 26] }),
    loadPBRSet(THREE, 'grass_meadow__leafy_grass', 'leafy_grass', { repeat: [26, 26] }),
    loadPBRSet(THREE, 'tree_bark__bark_brown_02', 'bark_brown_02', { repeat: [1.4, 2.2] }),
    loadPBRSet(THREE, 'stone_cobble__rock_wall_13', 'rock_wall_13', { repeat: [2.8, 1.3] }),
    loadPBRSet(THREE, 'wood_planks__weathered_brown_planks', 'weathered_brown_planks', { repeat: [1.5, 1.0] }),
    loadPBRSet(THREE, 'metal_brass__metal_plate', 'metal_plate', { repeat: [1.5, 1.5], hasMetal: true }),
  ]);

  addHitQualitySky(THREE, scene, { mood: 'afternoon', seed: mode === 'lorz_wide' ? 43 : 17 });
  scene.fog = new THREE.Fog('#e1cba8', mode === 'road_aerial' ? 32 : 24, mode === 'road_aerial' ? 118 : 92);

  // Meadow grass ground (real leafy_grass PBR)
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260),
    new THREE.MeshStandardMaterial({ ...grassSet, color: new THREE.Color('#c6c89d'), roughness: 0.96, envMapIntensity: 0.26 })
  );
  grass.rotation.x = -Math.PI / 2; grass.position.copy(B2T([0, 44, -0.02])); grass.receiveShadow = true; scene.add(grass);

  // Gravelly sand marathon road (winding curve for aerial shot, straight readable course for close/mid shots)
  const roadMat = new THREE.MeshStandardMaterial({
    ...dirtSet, color: new THREE.Color('#e3d2b6'), roughness: 0.94,
    normalScale: new THREE.Vector2(0.85, 0.85), envMapIntensity: 0.24,
  });
  if (mode === 'road_aerial') {
    const segs = 48, halfW = 4.6;
    const positions = [], uvs = [], indices = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const y = -6 + t * 88;
      const cx = Math.sin(t * Math.PI * 1.45) * 9.5;
      positions.push(cx - halfW, 0.01, -y, cx + halfW, 0.01, -y);
      uvs.push(0, t * 14, 1, t * 14);
      if (i < segs) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const curveRoad = new THREE.Mesh(geo, roadMat);
    curveRoad.receiveShadow = true; scene.add(curveRoad);
  } else {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 220), roadMat);
    road.rotation.x = -Math.PI / 2; road.position.copy(B2T([0, 40, 0])); road.receiveShadow = true; scene.add(road);
    // Subtle wheel-rut darkening overlay guiding the eye forward
    const rutC = document.createElement('canvas'); rutC.width = 512; rutC.height = 512;
    const rg = rutC.getContext('2d');
    for (const rx of [138, 374]) {
      const gr = rg.createLinearGradient(rx - 44, 0, rx + 44, 0);
      gr.addColorStop(0, 'rgba(72,50,28,0)'); gr.addColorStop(0.5, 'rgba(72,50,28,0.22)'); gr.addColorStop(1, 'rgba(72,50,28,0)');
      rg.fillStyle = gr; rg.fillRect(rx - 44, 0, 88, 512);
    }
    const rutTex = new THREE.CanvasTexture(rutC); rutTex.wrapS = rutTex.wrapT = THREE.RepeatWrapping; rutTex.repeat.set(1, 14);
    const ruts = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 220), new THREE.MeshBasicMaterial({ map: rutTex, transparent: true, opacity: 0.62, depthWrite: false }));
    ruts.rotation.x = -Math.PI / 2; ruts.position.copy(B2T([0, 40, 0.006])); scene.add(ruts);
  }

  // Layered irregular Missouri ridge hills + distant treeline silhouette card strip (no uniform spheres!)
  addLayeredRidgeHills(THREE, scene, {
    layers: [
      { y: 64, width: 190, height: 8.8, baseZ: -0.9, col: '#848d65', seed: 13, treeline: true },
      { y: 86, width: 240, height: 13.0, baseZ: -1.2, col: '#a0a285', seed: 37, treeline: false },
    ],
  });

  // Split-rail fences (weathered_brown_planks) + telegraph poles + base AO
  const fenceMat = new THREE.MeshStandardMaterial({ ...cloneTexRepeat(woodSet, 1, 1), color: '#c0a284', roughness: 0.90, envMapIntensity: 0.28 });
  const fenceX = mode === 'road_aerial' ? [-11, 11] : [-5.8, 5.8];
  if (mode !== 'road_aerial') {
    for (const sx of fenceX) {
      for (let y = -4; y <= 48; y += 4.2) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 8), fenceMat);
        post.position.copy(B2T([sx, y, 0.62])); post.castShadow = true; scene.add(post);
        addContactAO(THREE, scene, [sx, y, 0], 0.18, 0.18, 0.28);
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
  } else {
    // Aerial trees lining the winding course
    for (let i = 0; i < 12; i++) {
      const t = (i + 0.4) / 12;
      const y = t * 76;
      const cx = Math.sin(t * Math.PI * 1.45) * 9.5;
      buildClusteredTreeV4(THREE, scene, [cx + (i % 2 ? 7.8 : -7.8), y, 0], 1.25 + (i % 3) * 0.2, barkSet, { seed: 300 + i * 7 });
    }
  }

  if (mode !== 'road_aerial') {
    const treeSpots = [[-10.5, 15, 1.25, 101], [11.0, 21, 1.15, 107], [-13.5, 33, 1.4, 113], [12.5, 37, 1.3, 127], [-9.2, 43, 1.05, 131]];
    for (const [tx, ty, s, sd] of treeSpots) buildClusteredTreeV4(THREE, scene, [tx, ty, 0], s, barkSet, { seed: sd });
    // Denser grass tufts along both sandy road edges
    const tuftSpots = [];
    for (let y = -3; y <= 18; y += 1.2) {
      tuftSpots.push([-4.78, y, 1.0 + (Math.abs(y) % 2) * 0.28], [4.75, y + 0.5, 1.0 + (Math.abs(y) % 3) * 0.22]);
    }
    addGrassTufts(THREE, scene, tuftSpots, '#6f8149', 64);
  }

  const addMileSign = (label, sx, sy) => {
    const post = new THREE.Mesh(bevelBoxGeo(THREE, 0.14, 1.68, 0.14, 0.025, 1), new THREE.MeshStandardMaterial({ color: '#d8ccb4', roughness: 0.85 }));
    post.position.copy(B2T([sx, sy + 0.13, 0.82])); post.castShadow = true; scene.add(post);
    addContactAO(THREE, scene, [sx, sy + 0.13, 0], 0.24, 0.24, 0.34);
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#efe5cf'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#3c2b1e'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118);
    g.fillStyle = '#231218'; g.font = 'bold 56px Georgia, serif'; g.textAlign = 'center'; g.fillText(label, 128, 82);
    const signTex = new THREE.CanvasTexture(c); signTex.colorSpace = THREE.SRGBColorSpace;
    const signBoard = new THREE.Mesh(bevelBoxGeo(THREE, 1.04, 0.52, 0.09, 0.02, 1), new THREE.MeshStandardMaterial({ color: '#dad0b8', roughness: 0.84 }));
    signBoard.position.copy(B2T([sx, sy, 1.56])); scene.add(signBoard);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.46), new THREE.MeshBasicMaterial({ map: signTex }));
    face.position.copy(B2T([sx, sy - 0.048, 1.56])); scene.add(face);
  };

  if (mode === 'dust_pack' || mode === 'collapse') {
    // NO water well crowding the running pack or collapse shots!
    addMileSign('MILE 12', 3.65, 4.8);
    buildTouringCarV4(THREE, scene, [0.45, 11.8, 0], 0.22, '#3c4a5c', { metalSet, woodSet });
    addSoftDustPlume(THREE, scene, [
      [-1.2, 10.2, 0.9, 4.8, 2.5, 0.36, 0.1],
      [1.1, 10.6, 1.0, 5.2, 2.6, 0.38, -0.08],
      [0.0, 9.4, 1.3, 6.2, 3.0, 0.30, 0.04],
      [-2.2, 8.8, 0.7, 3.8, 2.0, 0.28, 0.15],
      [2.1, 8.9, 0.75, 4.0, 2.1, 0.28, -0.14],
    ], '#e5cdb0');
    if (mode === 'collapse') {
      // Very subtle low dirt AO shadows under settled foreground dropouts (zero floating tan discs!)
      for (const [bx, by, ry] of [[-0.25, -2.05, 0.05], [0.55, -1.15, -0.05]]) {
        addContactAO(THREE, scene, [bx, by, 0.0], 0.92, 0.34, 0.24, ry);
      }
    }
  } else if (mode === 'well_hero' || mode === 'well_runner') {
    buildWaterWellV4(THREE, scene, [-0.55, 2.2, 0], 0.42, { stoneSet, woodSet, metalSet });
    // Tiny gravel scatter along well road approach
    addMileSign('MILE 11', 3.4, 5.2);
  } else if (mode === 'lorz_wide' || mode === 'lorz_cu') {
    addMileSign('MILE 9', 2.48, 4.25);
    buildTouringCarV4(THREE, scene, [-0.22, 3.15, 0], 0.15, '#b23b32', { metalSet, woodSet }, { steam: true, hoodOpen: true });
    addSoftDustPlume(THREE, scene, [
      [-1.8, 3.9, 0.45, 3.4, 1.8, 0.26, 0.08],
      [-2.8, 4.4, 0.55, 4.2, 2.1, 0.22, -0.05],
    ], '#e5cdb0');
  }

  // Lighting (look_override.json): raking directional key + controlled bounce fill + tuned shadow biases
  const key = new THREE.DirectionalLight('#ffdfb0', 2.65);
  key.position.set(-10.0, 9.2, 6.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00045; key.shadow.normalBias = 0.025;
  key.shadow.camera.left = mode === 'road_aerial' ? -30 : -16;
  key.shadow.camera.right = mode === 'road_aerial' ? 30 : 16;
  key.shadow.camera.top = mode === 'road_aerial' ? 40 : 20;
  key.shadow.camera.bottom = mode === 'road_aerial' ? -15 : -12;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#b8d2ec', '#8f6a46', 0.78));
}
