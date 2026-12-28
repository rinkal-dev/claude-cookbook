// One scene object: a shaded mesh in "3d" style, a black line drawing in "stick" style.
import React, { useMemo } from "react";
import * as THREE from "three";

export type Vec3 = [number, number, number];

export const Solid: React.FC<{
  geometry: () => THREE.BufferGeometry;
  deps?: unknown[];
  color: string;
  stick: boolean;
  position?: Vec3;
  rotation?: Vec3;
  scale?: Vec3;
  emissive?: string;
}> = ({ geometry, deps = [], color, stick, position, rotation, scale, emissive }) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geom = useMemo(geometry, deps);
  if (stick) {
    // Hidden-line drawing: a paper-white solid hides the edges behind it.
    return (
      <group position={position} rotation={rotation} scale={scale}>
        <mesh geometry={geom}>
          <meshBasicMaterial
            color="#f7f5ef"
            toneMapped={false}
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        </mesh>
        <lineSegments>
          <edgesGeometry args={[geom, 25]} />
          <lineBasicMaterial color="#111111" toneMapped={false} />
        </lineSegments>
      </group>
    );
  }
  return (
    <mesh
      geometry={geom}
      position={position}
      rotation={rotation}
      scale={scale}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        roughness={0.7}
        emissive={emissive ?? "#000000"}
        emissiveIntensity={emissive ? 1.2 : 0}
      />
    </mesh>
  );
};

// Deterministic pseudo-random numbers, so every render of a frame is identical.
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const box = (w: number, h: number, d: number) => () => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt: number, rb: number, h: number, seg = 16) => () =>
  new THREE.CylinderGeometry(rt, rb, h, seg);
export const sphere = (r: number, seg = 18) => () => new THREE.SphereGeometry(r, seg, seg * 0.75);
export const cone = (r: number, h: number, seg = 12) => () => new THREE.ConeGeometry(r, h, seg);
