# Plan: Blender engine for `./make-short`

## Objective
Add `--engine blender` to `./make-short`: the same story JSON, voice, captions and sound
effects, but every shot is rendered in Blender (Eevee) with real lighting and an animated
character. The three.js engine stays the default for quick previews.

## Steps
1. Install Blender (`brew install --cask blender`).
   Verify: `Blender --version` prints a version.
2. Character: the CC0 RobotExpressive model (Tomás Laulhé), downloaded once to
   `~/.cache/story-shorts/models/` and checked against its SHA-256.
   Verify: a unit test shows a wrong checksum is refused.
3. `scripts/blender_plan.py` (pure Python): timeline → per-frame camera (same presets,
   punch-in and shake as `CameraRig.tsx`), world scroll, action → animation clip, props.
   Verify: `tests/test_blender_plan.py`.
4. `scripts/blender_scene.py` (runs inside Blender): builds the sets, props and character,
   keys the camera, renders JPEG frames with Eevee.
   Verify: smoke render of a 3-beat plan, then inspect the frames.
5. `make_short.py` / `story_short.py`: `--engine` and `--samples`; Blender frames → `scene.mp4`;
   Remotion lays captions, title, flashes, narration and SFX over it (`background` prop).
   Verify: `tsc --noEmit`, lint, the full unit suite, and an end-to-end render of `examples/comeback.json`.
6. README section.

## Assumptions
- 3d style only (stick style stays three.js).
- Eevee on the M1 GPU (Metal); there is no Blender in the cloud `make-video` sandbox (no GPU).
- Custom characters (`STORY_SHORTS_CHARACTER`) must use the animation names in `ACTION_CLIPS`.

## Results (2026-12-31)
1. Blender 5.3.1 installed via Homebrew.
2. Character cached; SHA-256 `047f5e5f…f319`; checksum-refusal test passes.
3. 8 new tests in `tests/test_blender_plan.py`; full suite 49/49 OK.
4. Smoke render (3 beats, 72 frames, 8 samples): about 0.6 s per frame at 1080×1920.
   Two bugs found and fixed:
   - NLA strips overlapping (now one track per beat);
   - the stage floor 0.3 m too high.
5. End-to-end `comeback.json`:
   - `the-comeback.mp4`, 1080×1920 h264 + aac, 19.5 s;
   - **13 min 2 s at 16 samples** (24 min 26 s at 32 samples);
   - frames checked by eye: sets, character, captions and title all correct.
   - Bug fixed along the way: the fall pose leaked into the next beat (hold now ends at the beat end).
   - `tsc --noEmit`, `ruff check` and `ruff format --check` are all clean.
6. README section added.

Not verified: `--engine blender` with an ElevenLabs voice (no key), a Claude-written story
(no API credentials), a custom `STORY_SHORTS_CHARACTER`, landscape/square formats.

## Update (2026-12-31): Ricks Clips style 3D character (user: "characters are not in 3D, refer the RicksClips video")
Finding: the Ricks Clips kit's own characters are 2D SVG cards in a 3D world. The user chose a real 3D
character in that style (sets to be upgraded later, separately).
- Robot (RobotExpressive download, checksum, `STORY_SHORTS_CHARACTER`) removed.
- `blender_plan.py`: `pose_at` (a port of `poses.ts`), `face_at` (an expression per action, blinks,
  lip-sync on the caption word timings), and per-frame `pose` + `face` in the plan.
- `blender_scene.py`: a procedural character with these parts:
  - a white egg head with an inverted-hull ink outline;
  - oval eyes with glints, brows that tilt and raise, and 6 mouths (smile, grin + teeth, o, frown, flat, talk);
  - a hair cap, a shirt in `palette.kit`, and ink limbs with hands and shoes;
  - pivots keyed every frame.
Verify:
- Tests: 51/51 OK, including pose-port values, lip-sync, blinks and every action having a pose and face.
- `ruff` and `tsc` are clean.
- A half-size test render was checked by eye. It found two bugs, both fixed: the teeth showing
  on every mouth, and the sleeves looking like shoulder pads.
- End-to-end `comeback.json`: 1080×1920, 19.3 s, h264 + aac, **13 min 16 s**; frames checked by eye.
Not verified: the ElevenLabs voice with Blender; landscape/square formats.
