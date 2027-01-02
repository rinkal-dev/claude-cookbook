// Documentary subtitles: the whole sentence, calm white type on a soft shadow, fading in and out.
import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Beat } from "./types";

export const Subtitles: React.FC<{ beat: Beat; portrait: boolean }> = ({ beat, portrait }) => {
  const frame = useCurrentFrame(); // relative to the beat
  const { width } = useVideoConfig();
  const words = beat.chunks.flat();
  if (!words.length) return null;
  const start = words[0].from;
  const end = Math.min(beat.duration, words[words.length - 1].to);
  const opacity = interpolate(frame, [start - 4, start + 4, end - 3, end + 5], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const size = Math.round(width * (portrait ? 0.046 : 0.03));
  return (
    <div
      style={{
        position: "absolute",
        left: "8%",
        right: "8%",
        bottom: portrait ? "13%" : "8%",
        textAlign: "center",
        opacity,
        color: "#f4f1ea",
        fontFamily: "'Helvetica Neue', Helvetica, Arial, 'DejaVu Sans', sans-serif",
        fontWeight: 500,
        fontSize: size,
        lineHeight: 1.3,
        letterSpacing: "0.01em",
        textShadow: "0 2px 6px rgba(0,0,0,0.85), 0 0 18px rgba(0,0,0,0.6)",
      }}
    >
      {beat.line}
    </div>
  );
};
