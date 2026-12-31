// Timeline produced by scripts/make_short.py and passed to the Story composition as props.

export type Style = "3d" | "stick";
export type Setting = "city" | "room" | "nature" | "space" | "stage" | "void";
export type Action =
  | "idle"
  | "walk"
  | "run"
  | "point"
  | "shock"
  | "fall"
  | "celebrate"
  | "think"
  | "wave"
  | "sad";
export type Camera = "wide" | "close" | "low" | "high" | "orbit" | "side" | "push";
export type Prop =
  | "ball"
  | "box"
  | "tree"
  | "house"
  | "car"
  | "phone"
  | "money"
  | "trophy"
  | "rocket";

export interface Word {
  text: string;
  from: number; // frame, relative to the beat start
  to: number;
  emphasis: boolean;
}

export interface Beat {
  from: number; // absolute frame
  duration: number; // frames
  line: string;
  setting: Setting;
  action: Action;
  props: Prop[];
  audio: string; // path under public/
  chunks: Word[][]; // caption chunks shown one at a time
}

export interface Cut {
  from: number; // absolute frame
  duration: number;
  beat: number; // index into beats
  camera: Camera;
  sfx: string | null; // path under public/, played at the cut
}

export type Timeline = {
  title: string;
  style: Style;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  palette: { bg: string; accent: string; kit: string };
  beats: Beat[];
  cuts: Cut[];
  background?: string; // path under public/: a pre-rendered 3D video (Blender) instead of three.js
};
