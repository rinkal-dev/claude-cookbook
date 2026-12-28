// Punchy captions: two or three words at a time, the spoken word lit in the accent colour,
// each chunk popping in on its first word.
import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Beat } from "./types";

export const Captions: React.FC<{ beat: Beat; accent: string; portrait: boolean }> = ({
  beat,
  accent,
  portrait,
}) => {
  const frame = useCurrentFrame(); // relative to the beat
  const { fps, width } = useVideoConfig();
  const chunk =
    beat.chunks.find((c) => frame >= c[0].from && frame < c[c.length - 1].to) ??
    [...beat.chunks].reverse().find((c) => frame >= c[0].from);
  if (!chunk) return null;
  const pop = spring({ frame: frame - chunk[0].from, fps, config: { damping: 12, stiffness: 220 } });
  const size = Math.round(width * (portrait ? 0.085 : 0.055));
  return (
    <div
      style={{
        position: "absolute",
        left: "6%",
        right: "6%",
        top: portrait ? "62%" : "70%",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: `0 ${size * 0.28}px`,
        transform: `scale(${0.7 + 0.3 * pop})`,
        fontFamily: "Anton, Impact, 'Arial Black', 'DejaVu Sans', sans-serif",
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.08,
        textTransform: "uppercase",
        letterSpacing: "0.01em",
        textAlign: "center",
      }}
    >
      {chunk.map((w, i) => {
        const active = frame >= w.from && frame < w.to;
        return (
          <span
            key={i}
            style={{
              color: active || w.emphasis ? accent : "#ffffff",
              WebkitTextStroke: `${Math.round(size * 0.12)}px #000`,
              paintOrder: "stroke fill",
              textShadow: "0 6px 0 rgba(0,0,0,0.35)",
              display: "inline-block",
              transform: active ? "translateY(-4%) scale(1.06)" : "none",
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
