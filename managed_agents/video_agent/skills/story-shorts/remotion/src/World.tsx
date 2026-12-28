// Settings: ground, sky, lights and set dressing. `scroll` (metres) slides the set past a
// walking/running character so the motion reads even though the character stays at the origin.
import React, { useMemo } from "react";
import type { Setting } from "./types";
import { Solid, box, cone, cyl, rng, sphere } from "./Solid";

const wrap = (z: number, span: number) => ((((z + span / 2) % span) + span) % span) - span / 2;

const SKY: Record<Setting, string> = {
  city: "#9fd3ff",
  room: "#e9dfcf",
  nature: "#a9ddff",
  space: "#05060f",
  stage: "#0b0b12",
  void: "#20232a",
};
const GROUND: Record<Setting, string> = {
  city: "#8f959c",
  room: "#c79f72",
  nature: "#78c06a",
  space: "#8a8a96",
  stage: "#1b1b24",
  void: "#2a2d35",
};

const Lights: React.FC<{ setting: Setting; accent: string }> = ({ setting, accent }) => {
  const dark = setting === "space" || setting === "stage";
  return (
    <>
      <hemisphereLight args={[dark ? "#9aa4c0" : SKY[setting], GROUND[setting], dark ? 0.75 : 0.9]} />
      <directionalLight
        position={setting === "stage" ? [0, 9, 2] : [5, 9, 6]}
        intensity={dark ? 2.6 : 2.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      {/* coloured rim light from behind: separates the character from the background */}
      <directionalLight position={[-4, 4, -6]} intensity={dark ? 2.2 : 0.9} color={accent} />
    </>
  );
};

const City: React.FC<{ scroll: number; stick: boolean }> = ({ scroll, stick }) => {
  const blocks = useMemo(() => {
    const r = rng(7);
    const out: { x: number; z: number; w: number; h: number; d: number; c: string }[] = [];
    const tones = ["#d9d4cc", "#b9c4cf", "#c9b8a6", "#a7b3a0", "#e2c9a8"];
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? 1 : -1;
      out.push({
        x: side * (4.5 + r() * 2.5),
        z: -48 + i * 4,
        w: 2.5 + r() * 1.5,
        h: 3 + r() * 10,
        d: 2.5 + r() * 1.2,
        c: tones[Math.floor(r() * tones.length)],
      });
    }
    return out;
  }, []);
  return (
    <>
      {blocks.map((b, i) => (
        <Solid
          key={i}
          geometry={box(b.w, b.h, b.d)}
          deps={[b.w, b.h, b.d]}
          color={b.c}
          stick={stick}
          position={[b.x, b.h / 2, wrap(b.z - scroll, 96)]}
        />
      ))}
      {/* road */}
      <Solid geometry={box(5, 0.02, 200)} color="#5b6067" stick={false} position={[0, 0.01, 0]} />
    </>
  );
};

const Room: React.FC<{ stick: boolean; accent: string }> = ({ stick, accent }) => (
  <>
    <Solid geometry={box(14, 6, 0.2)} color="#efe6d6" stick={stick} position={[0, 3, -3]} />
    <Solid geometry={box(0.2, 6, 10)} color="#e4d8c3" stick={stick} position={[-4.5, 3, 2]} />
    <Solid
      geometry={box(2.4, 1.6, 0.05)}
      color="#bfe3ff"
      emissive="#9fd3ff"
      stick={stick}
      position={[1.8, 3, -2.88]}
    />
    <Solid geometry={cyl(0.05, 0.05, 2.2)} color="#333" stick={stick} position={[-2.6, 1.1, -2]} />
    <Solid
      geometry={cone(0.45, 0.5)}
      color={accent}
      emissive={accent}
      stick={stick}
      position={[-2.6, 2.3, -2]}
    />
    <Solid geometry={box(2.2, 0.8, 1)} color="#7a5c43" stick={stick} position={[2.6, 0.4, -2]} />
  </>
);

const Nature: React.FC<{ scroll: number; stick: boolean }> = ({ scroll, stick }) => {
  const trees = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: 30 }, (_, i) => ({
      x: (i % 2 ? 1 : -1) * (2.5 + r() * 9),
      z: -48 + i * 3.2,
      s: 0.8 + r() * 0.9,
    }));
  }, []);
  return (
    <>
      {trees.map((t, i) => {
        const z = wrap(t.z - scroll, 96);
        return (
          <group key={i} position={[t.x, 0, z]} scale={[t.s, t.s, t.s]}>
            <Solid geometry={cyl(0.12, 0.16, 1)} color="#7b5236" stick={stick} position={[0, 0.5, 0]} />
            <Solid geometry={cone(0.9, 2.2, 10)} color="#3f9a4d" stick={stick} position={[0, 2, 0]} />
          </group>
        );
      })}
      <Solid geometry={sphere(14, 24)} color="#6fb35f" stick={stick} position={[-18, -9, -40]} />
      <Solid geometry={sphere(18, 24)} color="#64aa58" stick={stick} position={[20, -12, -46]} />
    </>
  );
};

const Space: React.FC<{ stick: boolean; accent: string }> = ({ stick, accent }) => {
  const stars = useMemo(() => {
    const r = rng(3);
    const arr = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const th = r() * Math.PI * 2;
      const ph = Math.acos(2 * r() - 1);
      arr.set([60 * Math.sin(ph) * Math.cos(th), Math.abs(60 * Math.cos(ph)), 60 * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    return arr;
  }, []);
  return (
    <>
      {!stick && (
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[stars, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#ffffff" size={0.18} sizeAttenuation />
        </points>
      )}
      <Solid geometry={sphere(5, 32)} color={accent} stick={stick} position={[-9, 7, -28]} />
    </>
  );
};

const Stage: React.FC<{ stick: boolean; accent: string }> = ({ stick, accent }) => (
  <>
    <Solid geometry={cyl(3, 3, 0.25, 40)} color="#3a2f4a" stick={stick} position={[0, 0.12, 0]} />
    <spotLight position={[0, 8, 3]} angle={0.5} penumbra={0.7} intensity={22} castShadow />
    <Solid
      geometry={box(16, 0.3, 0.3)}
      color={accent}
      emissive={accent}
      stick={stick}
      position={[0, 6.5, -4]}
    />
  </>
);

export const World: React.FC<{
  setting: Setting;
  scroll: number;
  stick: boolean;
  bg: string;
  accent: string;
}> = ({ setting, scroll, stick, bg, accent }) => {
  const sky = stick ? "#f7f5ef" : setting === "void" ? bg : SKY[setting];
  return (
    <>
      <color attach="background" args={[sky]} />
      {!stick && <fog attach="fog" args={[sky, 18, 70]} />}
      {stick ? <ambientLight intensity={1} /> : <Lights setting={setting} accent={accent} />}
      {/* ground */}
      {stick ? (
        <Solid geometry={box(60, 0.001, 0.001)} color="#111" stick position={[0, 0, 0]} />
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color={GROUND[setting]} roughness={0.95} />
        </mesh>
      )}
      {setting === "city" && <City scroll={scroll} stick={stick} />}
      {setting === "room" && <Room stick={stick} accent={accent} />}
      {setting === "nature" && <Nature scroll={scroll} stick={stick} />}
      {setting === "space" && <Space stick={stick} accent={accent} />}
      {setting === "stage" && <Stage stick={stick} accent={accent} />}
    </>
  );
};
