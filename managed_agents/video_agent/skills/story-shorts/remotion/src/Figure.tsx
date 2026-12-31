// The narrator's character: an articulated, stylised figure driven by poses.ts.
// style "3d" = rounded toy-like body with shading; style "stick" = flat black stick figure.
import React from "react";
import type { Action, Style } from "./types";
import { poseAt } from "./poses";

const SKIN = "#f1c7a1";
const PANTS = "#2b2d42";

interface MatProps {
  color: string;
  stick: boolean;
}

const Mat: React.FC<MatProps> = ({ color, stick }) =>
  stick ? (
    <meshBasicMaterial color="#111111" />
  ) : (
    <meshStandardMaterial color={color} roughness={0.55} metalness={0.05} />
  );

// A limb segment hanging from its group's origin along -Y.
const Limb: React.FC<{ len: number; r: number; color: string; stick: boolean }> = ({
  len,
  r,
  color,
  stick,
}) => (
  <mesh position={[0, -len / 2, 0]} castShadow>
    {stick ? (
      <cylinderGeometry args={[0.028, 0.028, len, 8]} />
    ) : (
      <capsuleGeometry args={[r, Math.max(0.01, len - 2 * r), 6, 14]} />
    )}
    <Mat color={color} stick={stick} />
  </mesh>
);

export const Figure: React.FC<{
  action: Action;
  t: number;
  style: Style;
  kit: string;
  hair?: string | null; // null = bald
}> = ({ action, t, style, kit, hair = "#2b1d14" }) => {
  const stick = style === "stick";
  const p = poseAt(action, t);
  const arm = (side: 1 | -1, a: [number, number, number]) => (
    <group position={[0.21 * side, 0.5, 0]} rotation={[a[0], 0, a[1]]}>
      <Limb len={0.3} r={0.055} color={kit} stick={stick} />
      <group position={[0, -0.3, 0]} rotation={[a[2], 0, 0]}>
        <Limb len={0.28} r={0.048} color={SKIN} stick={stick} />
        {!stick && (
          <mesh position={[0, -0.3, 0]} castShadow>
            <sphereGeometry args={[0.055, 16, 12]} />
            <Mat color={SKIN} stick={stick} />
          </mesh>
        )}
      </group>
    </group>
  );
  const leg = (side: 1 | -1, l: [number, number]) => (
    <group position={[0.1 * side, 0, 0]} rotation={[l[0], 0, 0]}>
      <Limb len={0.46} r={0.075} color={PANTS} stick={stick} />
      <group position={[0, -0.46, 0]} rotation={[l[1], 0, 0]}>
        <Limb len={0.44} r={0.062} color={PANTS} stick={stick} />
        {!stick && (
          <mesh position={[0, -0.46, 0.05]} castShadow>
            <boxGeometry args={[0.11, 0.06, 0.22]} />
            <Mat color="#f8f8f8" stick={stick} />
          </mesh>
        )}
      </group>
    </group>
  );

  return (
    <group rotation={[p.rootPitch, 0, 0]}>
      <group position={[0, 0.94 + p.rootY, 0]}>
        {leg(1, p.legL)}
        {leg(-1, p.legR)}
        <group rotation={[p.lean, 0, 0]}>
          {/* torso */}
          <mesh position={[0, 0.27, 0]} castShadow>
            {stick ? (
              <cylinderGeometry args={[0.03, 0.03, 0.56, 8]} />
            ) : (
              <capsuleGeometry args={[0.17, 0.26, 8, 16]} />
            )}
            <Mat color={kit} stick={stick} />
          </mesh>
          {stick && (
            // shoulder bar so the arms connect
            <mesh position={[0, 0.5, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.028, 0.028, 0.42, 8]} />
              <Mat color="#111" stick />
            </mesh>
          )}
          {arm(1, p.armL)}
          {arm(-1, p.armR)}
          {/* neck */}
          {!stick && (
            <mesh position={[0, 0.6, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.07, 0.12, 12]} />
              <Mat color={SKIN} stick={false} />
            </mesh>
          )}
          {/* head */}
          <group position={[0, 0.58, 0]} rotation={[p.headPitch, p.headYaw, 0]}>
            {!stick && <Face action={action} t={t} hair={hair} />}
            <mesh position={[0, 0.17, 0]} castShadow>
              <sphereGeometry args={[stick ? 0.14 : 0.16, 24, 18]} />
              <Mat color={SKIN} stick={stick} />
            </mesh>
            {[1, -1].map((s) => (
              <mesh key={s} position={[0.055 * s, 0.2, stick ? 0.125 : 0.145]}>
                <sphereGeometry args={[0.022, 10, 8]} />
                <meshBasicMaterial color={stick ? "#ffffff" : "#1b1b1b"} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
};

// Hair, brows and a mouth that change with the action: the face sells the emotion.
const Face: React.FC<{ action: Action; t: number; hair: string | null }> = ({
  action,
  t,
  hair,
}) => {
  const open = action === "shock" || action === "fall" || action === "celebrate";
  const sad = action === "sad";
  const brow = action === "shock" ? 0.035 : sad ? -0.01 : action === "think" ? 0.02 : 0;
  const browTilt = sad ? 0.35 : action === "think" ? -0.2 : 0;
  return (
    <>
      {/* hair cap */}
      {hair && (
        <mesh position={[0, 0.215, -0.012]} scale={[1.04, 0.78, 1.04]} castShadow>
          <sphereGeometry args={[0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={hair} roughness={0.8} />
        </mesh>
      )}
      {[1, -1].map((s) => (
        <mesh
          key={s}
          position={[0.058 * s, 0.245 + brow, 0.142]}
          rotation={[0, 0, browTilt * s]}
        >
          <boxGeometry args={[0.05, 0.012, 0.01]} />
          <meshBasicMaterial color="#2b1d14" />
        </mesh>
      ))}
      {open ? (
        <mesh position={[0, 0.115, 0.148]} scale={[1, 1 + Math.sin(t * 12) * 0.08, 0.5]}>
          <sphereGeometry args={[0.03, 12, 10]} />
          <meshBasicMaterial color="#3a1010" />
        </mesh>
      ) : (
        <mesh position={[0, sad ? 0.1 : 0.115, 0.15]} rotation={[0, 0, sad ? 0 : Math.PI]}>
          <torusGeometry args={[0.035, 0.007, 6, 16, Math.PI]} />
          <meshBasicMaterial color="#3a1010" />
        </mesh>
      )}
    </>
  );
};

export const speedFor = (action: Action) => poseAt(action, 0).speed;
