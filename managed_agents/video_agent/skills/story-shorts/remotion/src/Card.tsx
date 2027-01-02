// A RicksClips character: its drawn card (SVG from scripts/cards.mjs) on a plane standing on the
// floor, turned to the camera about the vertical axis, casting a real shadow. The card changes
// with the frame (face, mouth, blink, pose). useCardTextures loads a shot's cards before the
// shot's 3D canvas mounts, so no frame is captured without its characters.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

export type Textures = Record<string, THREE.Texture>;

function loadTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) =>
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        resolve(tex);
      },
      undefined,
      () => reject(new Error(`could not load card ${url}`)),
    ),
  );
}

// Every card a shot needs, loaded once; null until ready (the render waits for it).
export function useCardTextures(keys: string[], files: Record<string, string> | undefined) {
  const [textures, setTextures] = useState<Textures | null>(keys.length ? null : {});
  const [handle] = useState(() => (keys.length ? delayRender("RicksClips cards") : null));
  const id = keys.join("|");
  useEffect(() => {
    if (!keys.length || !files) return;
    let live = true;
    const loaded: THREE.Texture[] = [];
    Promise.all(keys.map((k) => loadTexture(staticFile(files[k])).then((t) => [k, t] as const)))
      .then((pairs) => {
        pairs.forEach(([, t]) => loaded.push(t));
        if (live) setTextures(Object.fromEntries(pairs));
      })
      .catch((err) => cancelRender(err));
    return () => {
      live = false;
      loaded.forEach((t) => t.dispose()); // free GPU memory when the shot ends
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, files]);
  useEffect(() => {
    // after the commit that mounted the 3D canvas (which holds its own render until drawn)
    if (textures && handle !== null) continueRender(handle);
  }, [textures, handle]);
  return textures;
}

export const Card: React.FC<{
  states: [number, number, string][];
  textures: Textures;
  frame: number; // relative to the beat
  heightM: number; // the character's height in metres
  px: number; // the character's height in card px
  card: { W: number; H: number; GY: number };
  position: [number, number, number];
}> = ({ states, textures, frame, heightM, px, card, position }) => {
  const group = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    const g = group.current;
    if (!g) return;
    const wp = new THREE.Vector3();
    g.getWorldPosition(wp);
    g.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z); // face the lens
  });
  const key = (states.find((s) => frame >= s[0] && frame < s[1]) ?? states[states.length - 1])[2];
  const tex = textures[key];
  const k = heightM / px; // metres per card px
  const depth = useMemo(
    () =>
      tex
        ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 })
        : undefined,
    [tex],
  );
  if (!tex) return null;
  return (
    <group position={position}>
      <group ref={group}>
        <mesh position={[0, (card.GY - card.H / 2) * k, 0]} castShadow customDepthMaterial={depth}>
          <planeGeometry args={[card.W * k, card.H * k]} />
          <meshLambertMaterial
            map={tex}
            emissiveMap={tex}
            emissive="#ffffff"
            emissiveIntensity={0.6}
            transparent
            alphaTest={0.05}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
      {/* soft contact shadow under the feet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <circleGeometry args={[0.32, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
      </mesh>
    </group>
  );
};
