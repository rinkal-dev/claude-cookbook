// The whole short: one 3D shot per cut, narration per beat, a sound effect on each cut,
// captions, a flash on every cut and a vignette.
import React from "react";
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import type { Cut, Timeline } from "./types";
import { CameraRig } from "./CameraRig";
import { Captions } from "./Captions";
import { Figure, speedFor } from "./Figure";
import { Props } from "./Props";
import { World } from "./World";

// With a pre-rendered background (Blender), each cut only adds its flash.
const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ backgroundColor: "#fff", opacity: Math.max(0, 1 - frame / 4) * 0.35 }} />;
};

const Shot: React.FC<{ tl: Timeline; cut: Cut }> = ({ tl, cut }) => {
  const frame = useCurrentFrame(); // relative to the cut
  const { width, height, fps } = useVideoConfig();
  const beat = tl.beats[cut.beat];
  const t = (cut.from + frame - beat.from) / fps; // time since the beat (and its action) began
  const stick = tl.style === "stick";
  const flash = Math.max(0, 1 - frame / 4);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 40 }}>
        <CameraRig
          camera={cut.camera}
          frame={frame}
          fps={fps}
          portrait={height > width}
          grounded={beat.action === "fall" && t > 0.5}
        />
        <World
          setting={beat.setting}
          scroll={speedFor(beat.action) * t}
          stick={stick}
          bg={tl.palette.bg}
          accent={tl.palette.accent}
        />
        {beat.actors.map((a) => {
          const look = tl.cast[a.name];
          const width = look.body === "thin" ? 0.85 : look.body === "fat" ? 1.25 : 1;
          const size = look.height / 1.6;
          return (
            <group
              key={a.name}
              position={[a.pos[0], a.pos[1], a.pos[2]]}
              rotation={[0, a.yaw, 0]}
              scale={[size * width, size, size * width]}
            >
              <Figure action={a.action} t={t} style={tl.style} kit={look.shirt} hair={look.hair} />
            </group>
          );
        })}
        <Props
          items={beat.props}
          t={t}
          stick={stick}
          accent={tl.palette.accent}
          skip={beat.actors.length - 1}
        />
      </ThreeCanvas>
      <AbsoluteFill style={{ backgroundColor: "#fff", opacity: flash * 0.35 }} />
    </AbsoluteFill>
  );
};

export const Story: React.FC<Timeline> = (tl) => {
  const portrait = tl.height > tl.width;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {tl.background && <OffthreadVideo src={staticFile(tl.background)} muted />}
      {tl.cuts.map((cut, i) => (
        <Sequence key={`cut-${i}`} from={cut.from} durationInFrames={cut.duration}>
          {tl.background ? <Flash /> : <Shot tl={tl} cut={cut} />}
          {cut.sfx && <Audio src={staticFile(cut.sfx)} volume={0.55} />}
        </Sequence>
      ))}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)",
        }}
      />
      {tl.beats.map((beat, i) => (
        <Sequence key={`beat-${i}`} from={beat.from} durationInFrames={beat.duration}>
          {beat.audio && <Audio src={staticFile(beat.audio)} />}
          <Captions beat={beat} accent={tl.palette.accent} portrait={portrait} />
        </Sequence>
      ))}
      {tl.title && (
        <Sequence durationInFrames={tl.beats[0]?.duration ?? 60}>
          <TitlePill title={tl.title} accent={tl.palette.accent} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

const TitlePill: React.FC<{ title: string; accent: string }> = ({ title, accent }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const y = Math.min(1, frame / 6);
  return (
    <div
      style={{
        position: "absolute",
        top: "7%",
        width: "100%",
        display: "flex",
        justifyContent: "center",
        transform: `translateY(${(1 - y) * -40}px)`,
        opacity: y,
      }}
    >
      <div
        style={{
          background: accent,
          color: "#111",
          fontFamily: "Anton, Impact, 'Arial Black', 'DejaVu Sans', sans-serif",
          fontWeight: 900,
          fontSize: Math.round(width * 0.045),
          padding: "0.25em 0.7em",
          borderRadius: 999,
          textTransform: "uppercase",
          boxShadow: "0 8px 0 rgba(0,0,0,0.35)",
        }}
      >
        {title}
      </div>
    </div>
  );
};
