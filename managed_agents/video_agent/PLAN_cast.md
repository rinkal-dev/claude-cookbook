# Plan: cast library + who/with/speaker for `./make-short`

## Objective
Many characters across stories: define each once (look + voice), and let a story say who acts,
who else is on screen, and who speaks each line. Both engines (three.js preview, Blender) show it.

## Steps
1. Cast library `skills/story-shorts/cast/<name>.json` (name, description, shirt, hair or null,
   body thin|standard|fat, height 1.2-2.0 m, optional ElevenLabs `voice`), plus 4 starter
   characters. Loader + validation.
   Verify: unit tests (bad files and bad fields are refused).
2. Script fields: top-level `cast`; per beat `who`, `with` (at most 2), `speaker` (a cast name
   or `narrator`). Validation; scripts without `cast` behave exactly as before.
   Verify: unit tests for every rule, plus the old examples still validate.
3. Timeline: per-beat `actors` (position, turn, action, talks) and the cast looks. Companions
   stand left/right of `who` and react. Props move to the free slots.
   Verify: unit tests.
4. Voices: the speaker's ElevenLabs voice when there is one; narrator = default voice.
   Verify: unit test of the request's voice id (mocked HTTP).
5. Blender: one character per cast member (look, size, body), each keyed per frame; off-screen
   characters are parked out of view; only the speaker lip-syncs.
   Verify: test render checked by eye.
6. three.js preview: companions drawn with their shirt/hair/height.
   Verify: `tsc` + a real preview render.
7. Claude writes with the cast: `./make-short "idea" --cast fred,maya`; schema + prompt get the
   cast. SKILL.md documents it; example script.
   Verify: schema unit test (no API credentials here to run Claude).

## Assumptions (stated to the user)
- With the offline Piper voice, every character uses the same voice.
- Companion reaction rule: shock/fall -> shock, celebrate -> celebrate, sad -> sad, else idle.
- At most 3 characters on screen in a beat (`who` + 2), so shots stay readable.

## Results (2026-12-31)
1. Cast library: `skills/story-shorts/cast/` with fred, maya, coach (bald, fat) and rex.
   The loader reports every bad file at once.
2. Script fields and rules are done; the old examples (`comeback`, `stick-rocket`) still validate.
3. Each beat has `actors`. Companions stand at x=±1.3 and turn toward the middle; reactions
   follow the stated rule; props take the free spots.
4. The speaker's voice id goes into the ElevenLabs request. Piper prints a note that it has one voice.
5. Blender builds one character per cast member (shirt, hair or bald, body width, height scale).
   Characters not in a beat are parked out of view.
   **Bug found in the real render**: a reused loop variable (`name`) parked every character off
   stage, so the video had no one in it. Fixed, then re-checked inside Blender (frame 50: rex
   centre, fred beside him, coach parked) and re-rendered.
6. The three.js preview draws every actor with their own look.
7. `--cast fred,coach,rex`: the schema requires who/with/speaker, the prompt lists the
   descriptions, and SKILL.md + README document it. Example: `examples/tryout.json`.

Verify:
- `.venv/bin/python -m unittest discover -s tests`: 67 tests OK (16 new in `tests/test_cast.py`).
- `ruff check .`, `ruff format --check .` and `tsc --noEmit` are clean.
- `./make-short --script skills/story-shorts/examples/tryout.json`: three.js, 9.2 s, 26 s.
- The same with `--engine blender`: 1080×1920, 9.3 s, h264 + aac, 7 min 23 s.
- Frames from both renders were checked by eye.

Not verified:
- Claude writing a cast story (no API credentials here).
- Character voices through ElevenLabs (no key).
- No unit test for the Blender-side fix, since it needs `bpy`; checked with a Blender script and a render.
