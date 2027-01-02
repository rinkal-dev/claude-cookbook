// Camera presets, relative to the character at the origin. Every cut starts with a quick
// punch-in, then drifts, with a little handheld wobble, so no shot is static.
import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Camera, Mode } from "./types";

type Shot = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };

function shotFor(camera: Camera, t: number, portrait: boolean): Shot {
  const far = portrait ? 1.12 : 1; // portrait frames are narrow: pull back a bit
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  switch (camera) {
    case "wide":
      return { pos: v(0.6 + t * 0.15, 1.7, 6.5 * far), target: v(0, 1.1, 0), fov: 40 };
    case "close":
      return { pos: v(0.35, 1.62, 2.1 * far - t * 0.08), target: v(0, 1.5, 0), fov: 35 };
    case "low":
      return { pos: v(1.1, 0.35, 3.1 * far), target: v(0, 1.3, 0), fov: 45 };
    case "high":
      return { pos: v(0.5, 5.5, 4.8 * far), target: v(0, 0.8, 0), fov: 40 };
    case "orbit": {
      const a = 0.6 + t * 0.55;
      const r = 4.2 * far;
      return { pos: v(Math.sin(a) * r, 1.6, Math.cos(a) * r), target: v(0, 1.1, 0), fov: 40 };
    }
    case "side":
      return { pos: v(4.2 * far, 1.3, 0.6 - t * 0.1), target: v(0, 1.1, 0), fov: 38 };
    case "push":
      return { pos: v(0, 1.5, (5.5 - Math.min(t, 2) * 1.2) * far), target: v(0, 1.35, 0), fov: 38 };
    case "insert":
      return { pos: v(0.1, 1.6, 1.5 * far), target: v(0, 1.55, 0), fov: 32 };
    case "reveal":
      return { pos: v(0, 1.5, (1.6 + Math.min(t, 2) * 1.5) * far), target: v(0, 1.35, 0), fov: 38 };
  }
}

// Documentary: slow, eased camera moves that can run across several beats (t = seconds since
// the shot began). No punch-in and no shake, only a faint breathing drift.
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
function docShotFor(camera: Camera, t: number, portrait: boolean): Shot {
  const far = portrait ? 1.15 : 1;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const u = ease(t / 9); // most moves settle over ~9 s
  switch (camera) {
    case "wide": // slow lateral dolly
      return { pos: v(-1.4 + 2.2 * u, 1.75, 7.4 * far), target: v(-0.3 + 0.6 * u, 1.15, 0), fov: 38 };
    case "push": // slow push-in
      return { pos: v(0.2, 1.55, (6.4 - 2.8 * u) * far), target: v(0, 1.35, 0), fov: 34 };
    case "close": // medium close-up, easing in
      return { pos: v(0.35 - 0.2 * u, 1.6, (2.7 - 0.4 * u) * far), target: v(0, 1.48, 0), fov: 32 };
    case "low": // low hero angle, rising a little
      return { pos: v(1.1, 0.45 + 0.35 * u, 3.8 * far), target: v(0, 1.35, 0), fov: 42 };
    case "high": // crane down
      return { pos: v(0.6, 6.2 - 2.0 * u, (5.6 - 0.6 * u) * far), target: v(0, 0.9, 0), fov: 38 };
    case "side": { // tracking arc
      const a = 1.05 - 0.45 * u;
      return { pos: v(Math.sin(a) * 4.2 * far, 1.4, Math.cos(a) * 4.2 * far), target: v(0, 1.2, 0), fov: 36 };
    }
    case "orbit": {
      const a = 0.5 + t * 0.07;
      return { pos: v(Math.sin(a) * 4.6 * far, 1.6, Math.cos(a) * 4.6 * far), target: v(0, 1.2, 0), fov: 38 };
    }
    case "insert": // close on the prop in the middle of the shot (a carving on its stand)
      return { pos: v(0.12 - 0.08 * u, 1.6, (1.55 - 0.35 * u) * far), target: v(0, 1.58, 0), fov: 30 };
    case "reveal": // pull back from a detail to the whole scene
      return { pos: v(0, 1.55, (1.4 + 4.6 * u) * far), target: v(0, 1.4, 0), fov: 36 };
  }
}

export const CameraRig: React.FC<{
  camera: Camera;
  frame: number;
  fps: number;
  portrait: boolean;
  grounded: boolean; // character is lying down: frame the floor, not standing height
  mode?: Mode;
  shotFrame?: number; // frames since the shot began (documentary shots can span beats)
}> = ({ camera, frame, fps, portrait, grounded, mode = "short", shotFrame = frame }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    if (mode === "documentary") {
      const t = shotFrame / fps;
      const s = docShotFor(camera, t, portrait);
      if (portrait && camera !== "insert") s.target.y -= 0.15;
      const drift = new THREE.Vector3(Math.sin(t * 0.9) * 0.006, Math.sin(t * 0.7) * 0.004, 0);
      cam.position.copy(s.pos).add(drift);
      cam.fov = s.fov;
      cam.near = 0.05;
      cam.far = 300;
      cam.updateProjectionMatrix();
      cam.lookAt(s.target);
      return;
    }
    const t = frame / fps;
    const s = shotFor(camera, t, portrait);
    // Portrait: aim below the character so it sits in the upper half, leaving room for captions.
    if (grounded) {
      s.target.set(0, 0.25, -0.6);
      s.pos.y = Math.min(s.pos.y, 1.6);
    } else if (portrait) {
      s.target.y -= camera === "close" ? 0.12 : camera === "side" ? 0.3 : 0.5;
    }
    const punch = Math.max(0, 1 - frame / 6); // first ~6 frames: zoom from wider
    const shake = new THREE.Vector3(
      Math.sin(t * 7.3) * 0.012 + Math.sin(t * 13.1) * 0.006,
      Math.sin(t * 9.7) * 0.01,
      0,
    );
    cam.position.copy(s.pos).add(shake);
    cam.fov = s.fov * (1 + 0.18 * punch * punch);
    cam.near = 0.05;
    cam.far = 300;
    cam.updateProjectionMatrix();
    cam.lookAt(s.target);
  }, [cam, camera, frame, fps, portrait, grounded, mode, shotFrame]);
  return null;
};
