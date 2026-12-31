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
