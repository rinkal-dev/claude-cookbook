// Settings: ground, sky, lights and set dressing. `scroll` (metres) slides the set past a
// walking/running character so the motion reads even though the character stays at the origin.
import React, { useMemo } from "react";
import type { Mode, Mood, Setting } from "./types";
import { Solid, box, cone, cyl, rng, sphere } from "./Solid";

const wrap = (z: number, span: number) => ((((z + span / 2) % span) + span) % span) - span / 2;

const SKY: Record<Setting, string> = {
  city: "#9fd3ff",
  room: "#e9dfcf",
  nature: "#a9ddff",
  space: "#05060f",
  stage: "#0b0b12",
  void: "#20232a",
  office: "#2a1f19",
  lab: "#0e1218",
};
const GROUND: Record<Setting, string> = {
  city: "#8f959c",
  room: "#c79f72",
  nature: "#78c06a",
  space: "#8a8a96",
  stage: "#1b1b24",
  void: "#2a2d35",
  office: "#5b3e2a",
  lab: "#262b33",
};

// Documentary lighting per mood: [ambient colour, ambient, key colour, key, key position,
// rim colour, rim, fog density factor].
type Rig = [string, number, string, number, [number, number, number], string, number, number];
const MOOD_LIGHT: Record<Mood, Rig> = {
  neutral: ["#c9c3b8", 0.9, "#fff1dc", 2.3, [4, 7, 5], "#ffd9a0", 0.7, 1],
  mysterious: ["#6a7aa3", 0.6, "#b4c8ff", 2.0, [-5, 6, 3], "#6fa8ff", 1.4, 1.6],
  curious: ["#cfc6b4", 0.85, "#ffe9c7", 2.3, [3, 7, 5], "#ffcf8a", 0.6, 1],
  suspense: ["#4a4f60", 0.42, "#ffd6a0", 3.0, [6, 3.2, 1.5], "#ff7a4a", 1.0, 1.8],
  wonder: ["#ffe2b0", 1.0, "#ffd39a", 2.6, [3, 8, 4], "#ffc46b", 1.6, 0.8],
};

const DocLights: React.FC<{ mood: Mood }> = ({ mood }) => {
  const [amb, ambI, key, keyI, pos, rim, rimI] = MOOD_LIGHT[mood];
  return (
    <>
      <hemisphereLight args={[amb, "#1a140f", ambI]} />
      <directionalLight
        position={pos}
        color={key}
        intensity={keyI}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-3, 4, -6]} intensity={rimI} color={rim} />
    </>
  );
};

// An embassy office: wood panelling, a tall window, a desk with a green lamp, a flag, shelves.
const Office: React.FC<{ stick: boolean }> = ({ stick }) => (
  <>
    <Solid geometry={box(14, 5, 0.2)} color="#6b4a33" stick={stick} position={[0, 2.5, -3.2]} />
    <Solid geometry={box(14, 1.1, 0.24)} color="#4a3222" stick={stick} position={[0, 0.55, -3.1]} />
    <Solid geometry={box(0.2, 5, 10)} color="#5e412d" stick={stick} position={[-5, 2.5, 1.5]} />
    {/* tall window with a cold night glow */}
    <Solid geometry={box(1.8, 2.6, 0.06)} color="#1d2a40" emissive="#3a5a8c" stick={stick} position={[3.2, 2.6, -3.08]} />
    <Solid geometry={box(0.08, 2.6, 0.1)} color="#3a2618" stick={stick} position={[3.2, 2.6, -3.0]} />
    <Solid geometry={box(1.8, 0.08, 0.1)} color="#3a2618" stick={stick} position={[3.2, 2.6, -3.0]} />
    {/* desk, chair and lamp */}
    <Solid geometry={box(2.4, 0.12, 1.1)} color="#4b2e1c" stick={stick} position={[-2.2, 0.82, -1.6]} />
    <Solid geometry={box(2.2, 0.76, 0.9)} color="#3d2517" stick={stick} position={[-2.2, 0.38, -1.6]} />
    <Solid geometry={box(0.7, 1.2, 0.12)} color="#5a1f22" stick={stick} position={[-2.2, 1.0, -2.4]} />
    <Solid geometry={cyl(0.05, 0.08, 0.35)} color="#b08a3c" stick={stick} position={[-1.4, 1.05, -1.7]} />
    <Solid geometry={cyl(0.08, 0.2, 0.16, 20)} color="#1f5a3a" emissive="#2f7a4f" stick={stick} position={[-1.4, 1.28, -1.7]} />
    {!stick && <pointLight position={[-1.4, 1.2, -1.5]} color="#ffcf8a" intensity={2.2} distance={5} decay={2} />}
    {/* flag on a pole */}
    <Solid geometry={cyl(0.03, 0.03, 2.6)} color="#c9a44c" stick={stick} position={[-4.2, 1.3, -2.4]} />
    <Solid geometry={box(0.9, 0.6, 0.02)} color="#e9e4da" stick={stick} position={[-3.72, 2.25, -2.4]} />
    {[0, 1, 2].map((i) => (
      <Solid key={i} geometry={box(0.9, 0.07, 0.021)} color="#b22234" stick={stick} position={[-3.72, 2.5 - i * 0.18, -2.39]} />
    ))}
    <Solid geometry={box(0.36, 0.3, 0.022)} color="#3c3b6e" stick={stick} position={[-3.99, 2.4, -2.385]} />
    {/* bookshelf */}
    <Solid geometry={box(1.6, 2.4, 0.4)} color="#3b2516" stick={stick} position={[5.2, 1.2, -2.8]} />
    {[0.5, 1.1, 1.7].map((y, i) => (
      <Solid key={i} geometry={box(1.4, 0.32, 0.3)} color={["#7a2e2a", "#2e4a6b", "#6b5a2e"][i]} stick={stick} position={[5.2, y, -2.7]} />
    ))}
  </>
);

// A dark radio lab: equipment racks with glowing green screens and a workbench.
const Lab: React.FC<{ stick: boolean; t: number }> = ({ stick, t }) => (
  <>
    <Solid geometry={box(14, 5, 0.2)} color="#1f252e" stick={stick} position={[0, 2.5, -3.2]} />
    {[-3.6, -2.2, 2.2, 3.6].map((x, i) => (
      <group key={i} position={[x, 0, -2.6]}>
        <Solid geometry={box(1.2, 2.2, 0.7)} color="#39414c" stick={stick} position={[0, 1.1, 0]} />
        {[0.7, 1.3, 1.85].map((y, j) => (
          <Solid
            key={j}
            geometry={box(0.8, 0.32, 0.02)}
            color="#0f2a18"
            emissive={(Math.floor(t * 2 + i + j) % 3 === 0) ? "#5dff8a" : "#2bd65a"}
            stick={stick}
            position={[0, y, 0.36]}
          />
        ))}
      </group>
    ))}
    <Solid geometry={box(3.0, 0.1, 1.0)} color="#4a4f57" stick={stick} position={[0, 0.9, -1.9]} />
    <Solid geometry={box(2.8, 0.85, 0.9)} color="#2e3239" stick={stick} position={[0, 0.43, -1.9]} />
    {!stick && <pointLight position={[0, 2.2, -1.4]} color="#7dffa8" intensity={1.6} distance={6} decay={2} />}
  </>
);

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
  mode?: Mode;
  mood?: Mood;
  t?: number;
}> = ({ setting, scroll, stick, bg, accent, mode = "short", mood = "neutral", t = 0 }) => {
  const sky = stick ? "#f7f5ef" : setting === "void" ? bg : SKY[setting];
  const doc = mode === "documentary" && !stick;
  const fogFar = doc ? 70 / MOOD_LIGHT[mood][7] : 70;
  return (
    <>
      <color attach="background" args={[sky]} />
      {!stick && <fog attach="fog" args={[sky, doc ? 8 : 18, fogFar]} />}
      {stick ? (
        <ambientLight intensity={1} />
      ) : doc ? (
        <DocLights mood={mood} />
      ) : (
        <Lights setting={setting} accent={accent} />
      )}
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
      {setting === "office" && <Office stick={stick} />}
      {setting === "lab" && <Lab stick={stick} t={t} />}
    </>
  );
};
