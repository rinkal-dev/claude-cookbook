# Plan: real 3D RicksClips characters + no more "slideshow" (2027-01-02)

## Objective
Documentary stories (e.g. `examples/the-thing.json`) render in Blender with the kit characters as
solid 3D figures (approved spike: `output/samples/spike-3d-kit-character.mp4`), built office/lab sets
and props, and an edit that flows (long, moving shots) instead of one still card per line.
Update the skill docs and the story director to match.

## Steps
1. **Shots, not slides** (`make_short.build_timeline`, documentary): a new shot only when the scene
   changes (setting or who is on screen) or the shot is longer than 12 s; otherwise the shot goes on
   across beats (same camera, same `shot_start`).
   Verify: new tests in `tests/test_documentary.py`.
2. **Camera keeps moving** (`blender_plan`): documentary moves are timed from `shot_start` over the
   whole shot length (slow push / dolly / orbit / crane), with no punch-in or shake; a shot with nobody
   frames its first prop. Verify: tests — camera continuous across a beat boundary inside a shot.
3. **Characters act** (`blender_plan`): a speaking character gestures while talking; listeners turn
   their heads to the speaker; each actor carries its kit card state per frame.
   Verify: tests.
4. **Kit textures** (`cards.mjs --bare`): the front drawing of every face state without arms and
   legs, plus one back drawing per character; `make_short.rasterize()` turns them into PNGs with
   headless Chrome (Remotion's browser or Google Chrome). Verify: `tests/test_cards.py`.
5. **3D kit character** (`blender_scene.py`): head and body are a lathe of the front silhouette
   (split at the neck: head on the head pivot), front/back drawings projected, ink outline, 3D ink
   arms and legs on the existing pose rig; the face changes per frame through an image sequence.
   Verify: Blender smoke render, frames checked by eye.
6. **Sets and props**: Blender `office` and `lab` sets, `seal`, `transmitter`, `bug`, `waves` props,
   mood lighting. Verify: smoke render.
7. **Wiring**: `--engine auto` (default) = Blender for documentary when Blender is installed; with a
   Blender background Remotion no longer flashes at every cut (documentary: short dip at new shots).
   Verify: tests, `tsc --noEmit`, end-to-end `--preview` render of `the-thing.json`.
8. **Docs**: SKILL.md (3D characters, how shots work, engine, render time), README, director prompt.
   Verify: full test suite, `ruff check`, `ruff format --check`.

## Assumptions (my calls)
- A beat's `camera` in documentary mode is the framing of a *new* shot; it does not force a cut while
  the scene continues. Short mode is unchanged.
- The 3D body shape comes from the calm face drawing; faces that reach outside the head outline
  (rare meme faces) are clipped to it.
- `--engine three` keeps the old flat-card look for fast previews.
- No ElevenLabs or Anthropic API spend; voice = Piper for test renders.

## Results (2027-01-02)
1. ✅ Shot rules: 4 new tests in `test_documentary.py` (shot goes on, new shot on setting/people
   change, new shot when an empty shot shows another prop — found by the camera test, 12 s cap).
2. ✅ Camera: tests — no jump at beat boundaries inside a shot (< 5 cm per frame), > 0.5 m of travel
   per shot, no punch-in. Found and fixed: a fast move squeezed into a short shot (moves now scale
   with shot length, full move at 8 s).
3. ✅ Acting: tests — speaker's arm beats with the words, a listener turns toward the speaker, kit
   actors carry their card key per frame; waves share the seal's spot (test).
4. ✅ `cards.mjs --bare` (no arms, legs or held props; base + back per character) and
   `rasterize()` via headless Chrome: tests in `test_cards.py` (RGBA PNG, browser lookup/error).
5.–6. ✅ Blender smoke render (4 beats, 540x960, 8 samples, 321 frames, ~2 min 15 s): ambassador,
   mechanic, schoolkid and scout as 3D figures; faces change per frame; gestures; office and lab
   sets; props. Found and fixed: wide shots too far (characters small), glossy floor hot-spot.
7. ✅ `--engine auto` (test), Remotion `Flash` only dips on new documentary shots; `tsc --noEmit` clean.
8. ✅ SKILL.md, README, director prompt, `story_short.py --engine auto`.
- Suite: 148 tests OK; `ruff check` clean; `ruff format --check` 38 files formatted.
