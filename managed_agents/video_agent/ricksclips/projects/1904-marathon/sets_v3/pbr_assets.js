// Poly Haven CC0 HDRI + PBR Texture Loader for `sets_v3/` (zero edits to vendor/ or locked files).
// Includes a compact, self-contained Radiance RGBE (.hdr) parser so Three.js r165 works without RGBELoader.

export function parseRGBE(buffer) {
  const bytes = new Uint8Array(buffer);
  let pos = 0;
  const readLine = () => {
    const start = pos;
    while (pos < bytes.length && bytes[pos] !== 0x0a) pos++;
    const s = new TextDecoder().decode(bytes.subarray(start, pos));
    if (pos < bytes.length) pos++;
    return s;
  };

  const magic = readLine();
  if (!magic.startsWith('#?')) throw new Error('Invalid HDR magic: ' + magic);

  let format = '';
  while (pos < bytes.length) {
    const line = readLine();
    if (line === '') break;
    if (line.startsWith('FORMAT=')) format = line.slice(7).trim();
  }
  const dims = readLine().trim().split(/\s+/);
  // Standard "-Y H +X W"
  const hIdx = dims.indexOf('-Y') >= 0 ? dims.indexOf('-Y') : dims.indexOf('+Y');
  const wIdx = dims.indexOf('+X') >= 0 ? dims.indexOf('+X') : dims.indexOf('-X');
  if (hIdx < 0 || wIdx < 0) throw new Error('Unsupported HDR resolution line: ' + dims.join(' '));
  const height = parseInt(dims[hIdx + 1], 10);
  const width = parseInt(dims[wIdx + 1], 10);

  const rgba = new Float32Array(width * height * 4);
  const scanline = new Uint8Array(width * 4);

  for (let y = 0; y < height; y++) {
    const b0 = bytes[pos], b1 = bytes[pos + 1], b2 = bytes[pos + 2], b3 = bytes[pos + 3];
    const lineWidth = (b2 << 8) | b3;
    if (b0 !== 2 || b1 !== 2 || lineWidth !== width || width < 8 || width > 0x7fff) {
      // Uncompressed fallback
      for (let x = 0; x < width; x++) {
        scanline[x] = bytes[pos++];
        scanline[x + width] = bytes[pos++];
        scanline[x + 2 * width] = bytes[pos++];
        scanline[x + 3 * width] = bytes[pos++];
      }
    } else {
      pos += 4;
      for (let ch = 0; ch < 4; ch++) {
        let ptr = ch * width;
        const end = ptr + width;
        while (ptr < end) {
          let count = bytes[pos++];
          if (count > 128) {
            count -= 128;
            const val = bytes[pos++];
            for (let k = 0; k < count; k++) scanline[ptr++] = val;
          } else {
            for (let k = 0; k < count; k++) scanline[ptr++] = bytes[pos++];
          }
        }
      }
    }

    // Store bottom-up for WebGL flipY=true matching equirectangular sky orientation
    const dstY = height - 1 - y;
    for (let x = 0; x < width; x++) {
      const r = scanline[x];
      const g = scanline[x + width];
      const b = scanline[x + 2 * width];
      const e = scanline[x + 3 * width];
      const i = (dstY * width + x) * 4;
      if (e === 0) {
        rgba[i] = rgba[i + 1] = rgba[i + 2] = 0;
      } else {
        const f = Math.pow(2.0, e - 128 - 8);
        // Clamp extreme sun spikes softly so reflections stay smooth and restrained
        rgba[i] = Math.min(18.0, r * f);
        rgba[i + 1] = Math.min(18.0, g * f);
        rgba[i + 2] = Math.min(18.0, b * f);
      }
      rgba[i + 3] = 1.0;
    }
  }
  return { width, height, data: rgba };
}

export async function applyPolyHavenHDRI(THREE, renderer, scene, url, intensity = 0.42) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HDR fetch failed (${resp.status}): ${url}`);
  const buf = await resp.arrayBuffer();
  const hdr = parseRGBE(buf);
  const rawTex = new THREE.DataTexture(hdr.data, hdr.width, hdr.height, THREE.RGBAFormat, THREE.FloatType);
  rawTex.mapping = THREE.EquirectangularReflectionMapping;
  rawTex.colorSpace = THREE.LinearSRGBColorSpace;
  rawTex.minFilter = THREE.LinearFilter;
  rawTex.magFilter = THREE.LinearFilter;
  rawTex.flipY = false;
  rawTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromEquirectangular(rawTex);
  scene.environment = rt.texture;
  scene.environmentIntensity = Math.min(0.45, intensity);
  rawTex.dispose();
  pmrem.dispose();
  return rt.texture;
}

const TEX_BASE = '/ep/assets/look_light/textures';

export async function loadPBRSet(THREE, folder, prefix, { repeat = [1, 1], hasMetal = false, aniso = 4 } = {}) {
  const loader = new THREE.TextureLoader();
  const loadOne = (suffix, srgb = false) => new Promise((resolve, reject) => {
    const url = `${TEX_BASE}/${folder}/${prefix}_${suffix}_1k.jpg`;
    loader.load(url, tex => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat[0], repeat[1]);
      tex.anisotropy = aniso;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      resolve(tex);
    }, undefined, err => reject(new Error(`Failed loading ${url}: ${err}`)));
  });

  const [map, roughnessMap, normalMap, metalnessMap] = await Promise.all([
    loadOne('diffuse', true),
    loadOne('rough', false),
    loadOne('nor_gl', false),
    hasMetal ? loadOne('metal', false) : Promise.resolve(null),
  ]);
  return { map, roughnessMap, normalMap, ...(metalnessMap ? { metalnessMap } : {}) };
}
