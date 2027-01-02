import React from "react";
import { Composition } from "remotion";
import { Story } from "./Story";
import { CastSheet, type SheetProps } from "./CastSheet";
import type { Timeline } from "./types";
import sample from "./sample-timeline.json";

const SHEET_DEFAULT: SheetProps = { title: "Story", rows: [], files: {}, width: 1200, height: 400 };

export const Root: React.FC = () => (
  <>
    <Composition
      id="Story"
      component={Story}
      defaultProps={sample as Timeline}
      durationInFrames={(sample as Timeline).durationInFrames}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={({ props }) => ({
        durationInFrames: props.durationInFrames,
        fps: props.fps,
        width: props.width,
        height: props.height,
      })}
    />
    <Composition
      id="CastSheet"
      component={CastSheet}
      defaultProps={SHEET_DEFAULT}
      durationInFrames={1}
      fps={30}
      width={1200}
      height={400}
      calculateMetadata={({ props }) => ({ width: props.width, height: props.height })}
    />
  </>
);
