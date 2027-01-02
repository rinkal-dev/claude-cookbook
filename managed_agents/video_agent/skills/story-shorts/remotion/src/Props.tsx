// Story props placed around the character. Each one gets a small motion so nothing is frozen.
import React from "react";
import type { Prop } from "./types";
import * as THREE from "three";
import { Solid, Vec3, box, cone, cyl, sphere } from "./Solid";

const WOOD = "#a0703e";
const WOOD_DARK = "#6e4527";
const SEAL_Y = 1.6; // the carving hangs at eye height; "insert" shots frame it there

const SLOTS: Vec3[] = [
  [1.25, 0, 0.35],
  [-1.25, 0, 0.35],
  [2.2, 0, -1.2],
  [-2.2, 0, -1.2],
];

const One: React.FC<{ kind: Prop; t: number; stick: boolean; accent: string }> = ({
  kind,
  t,
  stick,
  accent,
}) => {
  const s = { stick };
  switch (kind) {
    case "ball":
      return (
        <Solid
          geometry={sphere(0.22)}
          color={accent}
          {...s}
          position={[0, 0.22 + Math.abs(Math.sin(t * 4)) * 0.5, 0]}
        />
      );
    case "box":
      return <Solid geometry={box(0.6, 0.6, 0.6)} color="#b88a5a" {...s} position={[0, 0.3, 0]} />;
    case "tree":
      return (
        <group>
          <Solid geometry={cyl(0.1, 0.14, 0.9)} color="#7b5236" {...s} position={[0, 0.45, 0]} />
          <Solid geometry={cone(0.7, 1.8, 10)} color="#3f9a4d" {...s} position={[0, 1.7, 0]} />
        </group>
      );
    case "house":
      return (
        <group scale={[0.8, 0.8, 0.8]}>
          <Solid geometry={box(1.6, 1.2, 1.4)} color="#f0d9b5" {...s} position={[0, 0.6, 0]} />
          <Solid
            geometry={cone(1.3, 0.9, 4)}
            color="#c0504d"
            {...s}
            position={[0, 1.65, 0]}
            rotation={[0, Math.PI / 4, 0]}
          />
        </group>
      );
    case "car":
      return (
        <group rotation={[0, Math.PI / 2, 0]} scale={[0.8, 0.8, 0.8]}>
          <Solid geometry={box(1.8, 0.45, 0.9)} color={accent} {...s} position={[0, 0.4, 0]} />
          <Solid geometry={box(1, 0.4, 0.8)} color="#dfe8f0" {...s} position={[-0.1, 0.8, 0]} />
          {[-0.6, 0.6].map((x) =>
            [-0.45, 0.45].map((z) => (
              <Solid
                key={`${x}${z}`}
                geometry={cyl(0.2, 0.2, 0.15)}
                color="#222"
                {...s}
                position={[x, 0.2, z]}
                rotation={[Math.PI / 2, 0, 0]}
              />
            )),
          )}
        </group>
      );
    case "phone":
      return (
        <Solid
          geometry={box(0.35, 0.7, 0.05)}
          color="#1e1e24"
          emissive={stick ? undefined : "#5ab0ff"}
          {...s}
          position={[0, 1.1 + Math.sin(t * 2) * 0.05, 0]}
          rotation={[0, Math.sin(t) * 0.4, 0]}
        />
      );
    case "money":
      return (
        <group rotation={[0, t * 0.6, 0]}>
          {[0, 1, 2, 3].map((i) => (
            <Solid
              key={i}
              geometry={box(0.6, 0.12, 0.3)}
              color="#5fae5a"
              {...s}
              position={[0, 0.06 + i * 0.13, 0]}
            />
          ))}
        </group>
      );
    case "trophy":
      return (
        <group rotation={[0, t * 0.8, 0]}>
          <Solid geometry={cyl(0.25, 0.3, 0.15)} color="#6b4f2a" {...s} position={[0, 0.08, 0]} />
          <Solid geometry={cyl(0.05, 0.05, 0.35)} color="#e3b341" {...s} position={[0, 0.33, 0]} />
          <Solid geometry={cyl(0.3, 0.12, 0.4)} color="#e3b341" {...s} position={[0, 0.7, 0]} />
        </group>
      );
    case "rocket":
      return (
        <group position={[0, 0.1 + Math.sin(t * 2.2) * 0.06, 0]}>
          <Solid geometry={cyl(0.22, 0.22, 1.2)} color="#eeeeee" {...s} position={[0, 0.8, 0]} />
          <Solid geometry={cone(0.22, 0.45)} color={accent} {...s} position={[0, 1.62, 0]} />
          {!stick && (
            <Solid
              geometry={cone(0.18, 0.5)}
              color="#ff8a00"
              emissive="#ff6a00"
              stick={false}
              position={[0, -0.05, 0]}
              rotation={[Math.PI, 0, 0]}
            />
          )}
        </group>
      );
    case "seal": // the carved Great Seal: a round wooden plaque with an eagle in relief
      return (
        <group position={[0, SEAL_Y, 0]}>
          {!stick && <Solid geometry={cyl(0.03, 0.05, SEAL_Y)} color={WOOD_DARK} stick={false} position={[0, -SEAL_Y / 2, -0.06]} />}
          <Solid geometry={cyl(0.42, 0.42, 0.06, 40)} color={WOOD} {...s} rotation={[Math.PI / 2, 0, 0]} />
          <Solid geometry={cyl(0.36, 0.36, 0.07, 40)} color="#b98450" {...s} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.005]} />
          {/* eagle: body, head, spread wings, shield */}
          <Solid geometry={cone(0.08, 0.3, 10)} color={WOOD_DARK} {...s} position={[0, -0.02, 0.05]} rotation={[Math.PI, 0, 0]} />
          <Solid geometry={sphere(0.05, 12)} color={WOOD_DARK} {...s} position={[0, 0.17, 0.05]} />
          {[-1, 1].map((side) => (
            <Solid key={side} geometry={box(0.24, 0.07, 0.03)} color={WOOD_DARK} {...s} position={[side * 0.14, 0.08, 0.05]} rotation={[0, 0, side * 0.45]} />
          ))}
          <Solid geometry={box(0.11, 0.13, 0.03)} color="#8a5a31" {...s} position={[0, -0.02, 0.075]} />
        </group>
      );
    case "transmitter": // a radio transmitter on a stand, its lamp blinking
      return (
        <group>
          <Solid geometry={box(0.5, 0.8, 0.4)} color="#3a3f47" {...s} position={[0, 0.4, 0]} />
          <Solid geometry={box(0.7, 0.42, 0.38)} color="#4d5a4a" {...s} position={[0, 1.01, 0]} />
          {[-0.18, 0, 0.18].map((x) => (
            <Solid key={x} geometry={cyl(0.045, 0.045, 0.03)} color="#d9d2c0" {...s} position={[x, 1.0, 0.2]} rotation={[Math.PI / 2, 0, 0]} />
          ))}
          <Solid geometry={cyl(0.012, 0.012, 1.0)} color="#c9ccd6" {...s} position={[0.25, 1.7, 0]} />
          <Solid geometry={sphere(0.035)} color="#ff3b2f" emissive={Math.floor(t * 2) % 2 ? "#ff3b2f" : undefined} {...s} position={[-0.25, 1.15, 0.15]} />
        </group>
      );
    case "bug": // the passive listening device: a small metal cylinder with an antenna
      return (
        <group position={[0, 1.45, 0]} rotation={[0.3, t * 0.5, 0.2]}>
          <Solid geometry={cyl(0.07, 0.07, 0.18, 24)} color="#c9ccd6" {...s} />
          <Solid geometry={cyl(0.071, 0.071, 0.02, 24)} color="#8a8f98" {...s} position={[0, 0.09, 0]} />
          <Solid geometry={cyl(0.006, 0.006, 0.34)} color="#e0e3ea" {...s} position={[0, -0.26, 0]} />
        </group>
      );
    case "waves": // radio waves: rings spreading out from the carving and fading
      return stick ? null : <Waves t={t} />;
  }
};

const Waves: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, SEAL_Y, 0.05]}>
    {[0, 1, 2, 3].map((i) => {
      const u = (t * 0.45 + i / 4) % 1; // 0 -> 1 as a ring grows
      return (
        <mesh key={i} scale={[0.4 + u * 2.6, 0.4 + u * 2.6, 1]}>
          <torusGeometry args={[0.5, 0.012, 8, 96]} />
          <meshBasicMaterial color="#7fe3ff" transparent opacity={(1 - u) * 0.85} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      );
    })}
  </group>
);

// `skip`: spots already taken by characters standing beside the main one.
export const Props: React.FC<{
  items: Prop[];
  t: number;
  stick: boolean;
  accent: string;
  skip?: number;
}> = ({ items, t, stick, accent, skip = 0 }) => {
  // skip < 0: nobody is in the shot, so the first prop takes the middle (where "insert" looks).
  const slots: Vec3[] = skip < 0 ? [[0, 0, 0], ...SLOTS] : SLOTS.slice(skip);
  // Waves spread from the carving: they share its spot; every other prop takes the next free one.
  const placed: (Vec3 | undefined)[] = [];
  let slot = 0;
  items.forEach((kind, i) => {
    if (kind !== "waves") placed[i] = slots[slot++];
  });
  const seal = placed[items.indexOf("seal")];
  return (
    <>
      {items.map((kind, i) => {
        const at = kind === "waves" ? (seal ?? slots[slot]) : placed[i];
        if (!at) return null;
        return (
          <group key={`${kind}-${i}`} position={at}>
            <One kind={kind} t={t} stick={stick} accent={accent} />
          </group>
        );
      })}
    </>
  );
};
