import React from "react";
import { Composition } from "remotion";
import { Story } from "./Story";
import type { Timeline } from "./types";
import sample from "./sample-timeline.json";

export const Root: React.FC = () => (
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
);
