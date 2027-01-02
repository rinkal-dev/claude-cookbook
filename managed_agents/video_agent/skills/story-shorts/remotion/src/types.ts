// Timeline produced by scripts/make_short.py and passed to the Story composition as props.

export type Style = "3d" | "stick";
export type Setting = "city" | "room" | "nature" | "space" | "stage" | "void" | "office" | "lab";
export type Mode = "short" | "documentary";
export type Mood = "neutral" | "mysterious" | "curious" | "suspense" | "wonder";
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
export type Camera =
  | "wide"
  | "close"
  | "low"
  | "high"
  | "orbit"
  | "side"
  | "push"
  | "insert"
  | "reveal";
export type Prop =
  | "ball"
  | "box"
  | "tree"
  | "house"
  | "car"
  | "phone"
  | "money"
  | "trophy"
  | "rocket"
  | "seal"
  | "transmitter"
  | "bug"
  | "waves";

export interface Word {
  text: string;
  from: number; // frame, relative to the beat start
  to: number;
  emphasis: boolean;
}

// A character in a beat's shot (worked out by make_short.py from who / with / speaker).
export interface Actor {
  name: string; // key into Timeline.cast
  pos: number[]; // [x, y, z] where its feet stand; `who` is at the origin
  yaw: number; // turn about the vertical axis (companions face the middle)
  action: Action;
  talks: boolean; // lip-syncs this beat's line
  face?: string; // RicksClips face set for this beat (`faces` in the script)
  states?: [number, number, string][]; // RicksClips card per frame range: [from, to, card key]
}

// One drawn RicksClips card state (scripts/cards.mjs draws it as SVG).
export interface CardState {
  who: string;
  face: string;
  mouth: string | null;
  blink: string | null;
  pose: string;
}

export interface Look {
  shirt: string;
  hair: string | null; // null = bald
  body: "thin" | "standard" | "fat";
  height: number; // metres
  puppet?: string; // RicksClips character: cast:<name> or form:<name>
  build?: Record<string, unknown>; // RicksClips character from kit parts
}

export interface Beat {
  from: number; // absolute frame
  duration: number; // frames
  line: string;
  setting: Setting;
  action: Action;
  mood: Mood;
  props: Prop[];
  actors: Actor[];
  audio: string; // path under public/
  chunks: Word[][]; // caption chunks shown one at a time
}

export interface Cut {
  from: number; // absolute frame
  duration: number;
  beat: number; // index into beats
  camera: Camera;
  shot_start: number; // absolute frame where this camera move began (a shot can span beats)
  sfx: string | null; // path under public/, played at the cut
}

export type Timeline = {
  title: string;
  style: Style;
  mode: Mode;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  palette: { bg: string; accent: string; kit: string };
  cast: Record<string, Look>;
  beats: Beat[];
  cuts: Cut[];
  cards: Record<string, CardState>;
  card_files?: Record<string, string>; // card key -> SVG path under public/
  card_cast?: Record<string, { px: number; ground: number }>; // character height in card px
  card_size?: { W: number; H: number; CX: number; GY: number; scale: number };
  captions?: boolean; // false = no captions or subtitles burned in
  background?: string; // path under public/: a pre-rendered 3D video (Blender) instead of three.js
};
