// Story props placed around the character. Each one gets a small motion so nothing is frozen.
import React from "react";
import type { Prop } from "./types";
import { Solid, Vec3, box, cone, cyl, sphere } from "./Solid";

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
  }
};

// `skip`: spots already taken by characters standing beside the main one.
export const Props: React.FC<{
  items: Prop[];
  t: number;
  stick: boolean;
  accent: string;
  skip?: number;
}> = ({ items, t, stick, accent, skip = 0 }) => (
  <>
    {items.slice(0, SLOTS.length - skip).map((kind, i) => (
      <group key={`${kind}-${i}`} position={SLOTS[i + skip]}>
        <One kind={kind} t={t} stick={stick} accent={accent} />
      </group>
    ))}
  </>
);
