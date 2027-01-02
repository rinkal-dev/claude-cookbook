// A still for approval: every drawn RicksClips character of a story in its key faces.
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";

export type SheetProps = {
  title: string;
  rows: { who: string; cards: { label: string; key: string }[] }[];
  files: Record<string, string>;
  width: number;
  height: number;
};

export const CELL_W = 190;
export const CELL_H = 330;
export const LABEL_W = 170;
export const HEADER_H = 90;

export const CastSheet: React.FC<SheetProps> = ({ title, rows, files }) => (
  <AbsoluteFill style={{ background: "#efe9df", fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
    <div style={{ height: HEADER_H, padding: "24px 28px", fontSize: 38, fontWeight: 700, color: "#2a1a1f" }}>
      {title}: cast
    </div>
    {rows.map((row) => (
      <div key={row.who} style={{ display: "flex", height: CELL_H, alignItems: "flex-end" }}>
        <div style={{ width: LABEL_W, padding: "0 0 40px 28px", fontSize: 26, fontWeight: 700, color: "#2a1a1f" }}>
          {row.who}
        </div>
        {row.cards.map((c) => (
          <div key={c.key} style={{ width: CELL_W, textAlign: "center" }}>
            {/* the top 60 % of the card: head and body, where the faces read */}
            <div style={{ width: CELL_W, height: CELL_H - 44, overflow: "hidden", position: "relative" }}>
              <Img
                src={staticFile(files[c.key])}
                style={{ position: "absolute", width: CELL_W * 1.25, left: -CELL_W * 0.125, top: -CELL_H * 0.2 }}
              />
            </div>
            <div style={{ fontSize: 20, color: "#4a3a3f", height: 44, lineHeight: "44px" }}>{c.label}</div>
          </div>
        ))}
      </div>
    ))}
  </AbsoluteFill>
);
