// The whole short: one 3D shot per cut, narration per beat, a sound effect on each cut,
// captions, a flash on every cut and a vignette.
import React, { useMemo } from "react";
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
import type { Cut, Mood, Timeline } from "./types";
import { CameraRig } from "./CameraRig";
import { Captions } from "./Captions";
import { Card, useCardTextures } from "./Card";
import { Subtitles } from "./Subtitles";
import { Figure, speedFor } from "./Figure";
import { Props } from "./Props";
import { World } from "./World";

// With a pre-rendered background (Blender), each cut only adds its transition, like Shot does:
// short = a white flash on every cut; documentary = a soft dip from black on a new shot only
// (a shot that runs on over several lines gets nothing, so it never looks like a new slide).
const Flash: React.FC<{ doc: boolean; cut: Cut }> = ({ doc, cut }) => {
  const frame = useCurrentFrame();
  if (doc) {
    const dip = cut.shot_start === cut.from && cut.from > 0 ? Math.max(0, 1 - frame / 7) * 0.85 : 0;
    return <AbsoluteFill style={{ backgroundColor: "#000", opacity: dip }} />;
  }
  return <AbsoluteFill style={{ backgroundColor: "#fff", opacity: Math.max(0, 1 - frame / 4) * 0.35 }} />;
};

const Shot: React.FC<{ tl: Timeline; cut: Cut }> = ({ tl, cut }) => {
  const frame = useCurrentFrame(); // relative to the cut
  const { width, height, fps } = useVideoConfig();
  const beat = tl.beats[cut.beat];
  const t = (cut.from + frame - beat.from) / fps; // time since the beat (and its action) began
  const stick = tl.style === "stick";
  const doc = tl.mode === "documentary";
  const beatFrame = cut.from + frame - beat.from;
  // Short: a white flash on every cut. Documentary: a soft dip from black on a new shot only.
  const flash = doc ? 0 : Math.max(0, 1 - frame / 4);
  const dip = doc && cut.shot_start === cut.from && cut.from > 0 ? Math.max(0, 1 - frame / 7) * 0.85 : 0;
  // the cards this cut shows (only frames inside the cut), loaded before the canvas mounts
  const keys = useMemo(() => {
    const lo = cut.from - beat.from;
    const hi = lo + cut.duration;
    const out = new Set<string>();
    for (const a of beat.actors)
      for (const [f0, f1, key] of a.states ?? []) if (f0 < hi && f1 > lo) out.add(key);
    return [...out];
  }, [cut, beat]);
  const textures = useCardTextures(keys, tl.card_files);
  if (!textures) return null;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 40 }}>
        <CameraRig
          camera={cut.camera}
          frame={frame}
          fps={fps}
          portrait={height > width}
          grounded={!doc && beat.action === "fall" && t > 0.5}
          mode={tl.mode}
          shotFrame={cut.from + frame - cut.shot_start}
        />
        <World
          setting={beat.setting}
          scroll={doc ? 0 : speedFor(beat.action) * t}
          stick={stick}
          bg={tl.palette.bg}
          accent={tl.palette.accent}
          mode={tl.mode}
          mood={beat.mood}
          t={t}
        />
        {beat.actors.map((a) => {
          const look = tl.cast[a.name];
          const drawn = tl.card_cast?.[a.name];
          if (a.states && drawn && tl.card_files && tl.card_size) {
            return (
              <Card
                key={a.name}
                states={a.states}
                textures={textures}
                frame={beatFrame}
                heightM={look.height}
                px={drawn.px}
                card={tl.card_size}
                position={[a.pos[0], a.pos[1], a.pos[2]]}
              />
            );
          }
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
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: dip }} />
    </AbsoluteFill>
  );
};

// Documentary colour grade per mood, over the picture.
const GRADE: Record<Mood, string> = {
  neutral: "rgba(0,0,0,0)",
  mysterious: "rgba(30,50,95,0.14)",
  curious: "rgba(255,225,180,0.06)",
  suspense: "rgba(60,20,10,0.12)",
  wonder: "rgba(255,190,110,0.14)",
};

export const Story: React.FC<Timeline> = (tl) => {
  const portrait = tl.height > tl.width;
  const doc = tl.mode === "documentary";
  const captions = tl.captions !== false;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {tl.background && <OffthreadVideo src={staticFile(tl.background)} muted />}
      {tl.cuts.map((cut, i) => (
        <Sequence key={`cut-${i}`} from={cut.from} durationInFrames={cut.duration}>
          {tl.background ? <Flash doc={doc} cut={cut} /> : <Shot tl={tl} cut={cut} />}
          {cut.sfx && <Audio src={staticFile(cut.sfx)} volume={0.55} />}
        </Sequence>
      ))}
      {doc &&
        tl.beats.map((beat, i) => (
          <Sequence key={`grade-${i}`} from={beat.from} durationInFrames={beat.duration}>
            <AbsoluteFill style={{ backgroundColor: GRADE[beat.mood], mixBlendMode: "multiply" }} />
          </Sequence>
        ))}
      <AbsoluteFill
        style={{
          background: doc
            ? "radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(0,0,0,0.5) 100%)"
            : "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)",
        }}
      />
      {tl.beats.map((beat, i) => (
        <Sequence key={`beat-${i}`} from={beat.from} durationInFrames={beat.duration}>
          {beat.audio && <Audio src={staticFile(beat.audio)} />}
          {captions &&
            (doc ? (
              <Subtitles beat={beat} portrait={portrait} />
            ) : (
              <Captions beat={beat} accent={tl.palette.accent} portrait={portrait} />
            ))}
        </Sequence>
      ))}
      {tl.title && (
        <Sequence durationInFrames={doc ? 90 : (tl.beats[0]?.duration ?? 60)}>
          {doc ? <TitleCard title={tl.title} /> : <TitlePill title={tl.title} accent={tl.palette.accent} />}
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

// Documentary title: small, spaced capitals that fade in and out over the first three seconds.
const TitleCard: React.FC<{ title: string }> = ({ title }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const opacity = Math.min(1, frame / 15, (90 - frame) / 20);
  return (
    <div
      style={{
        position: "absolute",
        top: "9%",
        width: "100%",
        textAlign: "center",
        opacity: Math.max(0, opacity),
        color: "#f4f1ea",
        fontFamily: "'Helvetica Neue', Helvetica, Arial, 'DejaVu Sans', sans-serif",
        fontWeight: 300,
        fontSize: Math.round(width * 0.036),
        letterSpacing: "0.22em",
        textTransform: "uppercase",
        textShadow: "0 2px 10px rgba(0,0,0,0.8)",
      }}
    >
      {title}
    </div>
  );
};
