// Procedural pose library. Angles in radians; the character faces +Z.
// Limb groups hang along -Y: rotation.x < 0 swings a limb forward (+Z),
// rotation.z > 0 swings it toward +X (the character's left).
import type { Action } from "./types";

export interface Pose {
  rootY: number; // vertical offset of the whole body (jumps, bobs)
  rootPitch: number; // whole-body tilt about the feet (falls)
  lean: number; // torso lean forward (+) / back (-)
  headPitch: number; // nod down (+) / up (-)
  headYaw: number;
  armL: [number, number, number]; // [swing x, out z, elbow]
  armR: [number, number, number];
  legL: [number, number]; // [thigh swing, knee bend]
  legR: [number, number];
  speed: number; // world scroll speed (m/s) for walk/run
}

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

const base = (): Pose => ({
  rootY: 0,
  rootPitch: 0,
  lean: 0,
  headPitch: 0,
  headYaw: 0,
  armL: [0, 0.12, -0.15],
  armR: [0, -0.12, -0.15],
  legL: [0, 0],
  legR: [0, 0],
  speed: 0,
});

function gait(t: number, hz: number, stride: number, armSwing: number, lean: number): Pose {
  const p = base();
  const ph = t * Math.PI * 2 * hz;
  const s = Math.sin(ph);
  p.legL = [-stride * s, Math.max(0, Math.sin(ph + Math.PI / 2)) * stride * 1.3];
  p.legR = [stride * s, Math.max(0, Math.sin(ph - Math.PI / 2)) * stride * 1.3];
  p.armL = [armSwing * s, 0.12, -0.5 - armSwing * 0.8];
  p.armR = [-armSwing * s, -0.12, -0.5 - armSwing * 0.8];
  p.rootY = Math.abs(Math.cos(ph)) * 0.05 * stride;
  p.lean = lean;
  p.headPitch = -lean * 0.5;
  return p;
}

export function poseAt(action: Action, t: number): Pose {
  const p = base();
  switch (action) {
    case "idle":
      p.rootY = Math.sin(t * 2.2) * 0.008;
      p.lean = Math.sin(t * 1.1) * 0.03;
      p.headYaw = Math.sin(t * 0.7) * 0.15;
      return p;
    case "walk":
      return { ...gait(t, 0.9, 0.45, 0.4, 0.05), speed: 1.4 };
    case "run":
      return { ...gait(t, 1.5, 0.85, 0.9, 0.22), speed: 5 };
    case "point": {
      const up = ease(t / 0.25);
      p.armR = [-1.55 * up, -0.1, -0.1];
      p.lean = 0.06 * up;
      p.headPitch = -0.05;
      p.rootY = Math.sin(t * 6) * 0.01;
      return p;
    }
    case "shock": {
      const k = ease(t / 0.18);
      const shake = Math.sin(t * 40) * 0.03 * Math.max(0, 1 - t);
      p.armL = [-0.4 * k, 2.1 * k, -0.9 * k];
      p.armR = [-0.4 * k, -2.1 * k, -0.9 * k];
      p.lean = -0.18 * k + shake;
      p.headPitch = -0.25 * k;
      p.rootY = Math.sin(Math.min(t, 0.3) / 0.3 * Math.PI) * 0.12;
      return p;
    }
    case "fall": {
      const k = ease(t / 0.7);
      p.rootPitch = -1.45 * k;
      p.armL = [-1.2 * k, 1.4 * k + Math.sin(t * 18) * 0.3 * (1 - k), -0.4];
      p.armR = [-1.2 * k, -1.4 * k - Math.sin(t * 18) * 0.3 * (1 - k), -0.4];
      p.legL = [-0.5 * k, 0.6 * k];
      p.legR = [-0.2 * k, 0.3 * k];
      p.headPitch = 0.3 * k;
      return p;
    }
    case "celebrate": {
      const j = Math.abs(Math.sin(t * Math.PI * 1.8));
      p.rootY = j * 0.28;
      p.armL = [-0.2, 2.6 + Math.sin(t * 9) * 0.2, -0.2];
      p.armR = [-0.2, -2.6 - Math.sin(t * 9) * 0.2, -0.2];
      p.legL = [-0.3 * j, 0.7 * j];
      p.legR = [-0.3 * j, 0.7 * j];
      p.headPitch = -0.2;
      return p;
    }
    case "think":
      p.armR = [-1.9, -0.35, -2.2];
      p.armL = [-0.6, 0.3, -1.6];
      p.headPitch = -0.12;
      p.headYaw = 0.25 + Math.sin(t * 1.5) * 0.08;
      p.lean = Math.sin(t * 1.2) * 0.03;
      return p;
    case "wave":
      p.armR = [-0.2, -2.5, -0.6 + Math.sin(t * 10) * 0.5];
      p.headYaw = -0.1;
      p.rootY = Math.sin(t * 5) * 0.01;
      return p;
    case "sad":
      p.lean = 0.25;
      p.headPitch = 0.55;
      p.armL = [0.1, 0.05, -0.05];
      p.armR = [0.1, -0.05, -0.05];
      p.rootY = -0.03 + Math.sin(t * 1.3) * 0.006;
      return p;
  }
}
