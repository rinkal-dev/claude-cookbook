# RicksClips cards, documentary mode and story.txt import: implementation plan

> For agentic workers: implement task by task (superpowers:executing-plans). Checkbox steps.
> The user forbids commits: every "commit" step is replaced by "leave uncommitted".

**Goal:** `make-short` renders long documentary stories (like `story.txt`) with the real RicksClips
characters (consistent, expressive, blinking, lip-synced), a cinematic ElevenLabs narrator with exact
written pauses, calm cinematic cameras, mood lighting and reusable scenes; the Blender engine keeps
working.

**Architecture:** Python builds the timeline as today, plus per-actor face/mouth/blink/pose "state
runs". A new Node script draws each unique state as an SVG card with the RicksClips kit (read only).
Remotion shows cards as textured billboards in the three.js sets. `"mode": "documentary"` switches
cuts, camera, sound, lighting and captions to a calm style; `"mode": "short"` (default) is unchanged.

**Tech stack:** Python 3.9+ stdlib (renderer), Node 18 ESM (cards), Remotion 4 + three 0.170,
ElevenLabs HTTP API, ffmpeg.

**Spec:** `docs/specs/2027-01-02-ricksclips-cards-design.md`

## Global constraints
- `make_short.py` stays Python 3.9-compatible (`from __future__ import annotations`).
- Never edit or format anything under `ricksclips/`; the kit path is one setting
  (`RICKSCLIPS_TEMPLATES`, default `video_agent/ricksclips/RicksClips_V1.1_1_skill/RicksClips_Skill_V1.1/templates`).
- Existing short-mode stories, tests and the Blender engine behave as before.
- Pauses: audible gap = written pause, tolerance 1 frame; no written pause = 0.3 s (documentary).
- Limits: up to 60 beats, 600 words, 22 words per line.
- No ElevenLabs spend without the user's OK (tests mock the API).
- Never read `.env`; never commit.

## Review focus
1. A cast `puppet` that does not exist in the kit → clear error at `--check`, not a crash in Node.
2. RicksClips folder missing (cloud sandbox) → stories without `puppet` cast still render; with → clear message.
3. story.txt variants: curly quotes, `–`/`-` ranges, a pause with no note, text outside quotes → parsed or reported, never silently dropped.
4. ElevenLabs model rejecting timestamps or tags → falls back to estimated timing, still renders.
5. A `--engine blender` render of a documentary script (new settings/props) → falls back to known sets/props instead of crashing.

---

### Task 1: story.txt importer
**Files:** Create `skills/story-shorts/scripts/story_import.py`; Test `tests/test_story_import.py`.
**Produces:** `parse_story(text: str) -> dict` → `{"title", "mode": "documentary", "sections": [{"label", "mood"}], "beats": [{"line", "pause_after", "delivery", "section"}]}`; CLI `python story_import.py story.txt [--out file.json]`.
- [ ] Tests: on `story.txt` → title "The Spy Device That Had No Battery", 22 beats, 177 words, beat 1 line starts "Imagine a microphone", beat 1 `pause_after` 0.8, beat 3 ("Without wires.") 0.8 with delivery containing "Lower your voice"; sum of pauses 6.2; section moods in order; curly quotes and `-`/`–` accepted; an unquoted sentence line is reported as an error.
- [ ] Implement: section header `[a–b sec | mood]`, pause `[Pause: x sec | note]` (note merges into the NEXT line's delivery), quoted lines; delivery = section mood + notes.
- [ ] Tests pass.

### Task 2: script format, cast and validation
**Files:** Modify `scripts/make_short.py` (constants, `validate`, `cast_problems`, `look_problems`, `beat_actors`); Create `cast/ambassador.json`, `cast/schoolkid.json`, `cast/scout.json`, `cast/technician.json`; Test `tests/test_documentary.py`.
**Produces:** `MODES = ("short", "documentary")`; `SETTINGS += ("office", "lab")`; `PROPS += ("seal", "transmitter", "bug", "waves")`; `CAMERAS += ("insert", "reveal")`; beat fields `pause_after: float 0-5`, `delivery: str`, `faces: {name: face}`, `mood: str`; cast fields `puppet: "cast:<name>"` or `build: {...}` (castkit spec). `MAX_BEATS, MAX_WORDS = 60, 600`. Actor dicts gain `face` (explicit or default) and `puppet` info via cast.
- [ ] Tests: 60 beats/600 words valid, 61/601 invalid; bad `pause_after`, unknown face key type, unknown mode rejected; cast with `puppet` needs no `shirt`; existing examples still valid.
- [ ] Implement; tests pass.

### Task 3: voice — timestamps, delivery, trimming, exact pauses
**Files:** Modify `scripts/make_short.py` (`narrate_elevenlabs`, new `trim_silence`, `letters_to_visemes`, `word_times_from_alignment`); Test `tests/test_voice_timing.py`.
**Produces:** `narrate_elevenlabs(text, key, out_wav, voice_id=None, delivery=None) -> tuple[float, list | None]` (duration, alignment `[(char, start_s, end_s)]` or None); `trim_silence(wav: Path) -> float`; `visemes(alignment, fps) -> list[tuple[int, int, str]]` (frame runs of kit visemes `rest, MBP, AI, E, O, U, FV, L, WQ, CDGK`).
- [ ] Tests (mock urlopen): request goes to `/with-timestamps`, body `model_id` = `ELEVENLABS_MODEL` env or `eleven_v3`, delivery becomes a leading audio tag for v3 and is dropped for other models; an HTTP 400 on timestamps retries the plain endpoint and returns alignment None; `visemes("Thing")` yields CDGK/AI/… runs ≥2 frames; `trim_silence` cuts a WAV with 0.4 s leading silence to its voiced part.
- [ ] Implement; `narrate` (Piper) also trims; tests pass.

### Task 4: documentary timeline
**Files:** Modify `scripts/make_short.py` (`build_timeline`, new `actor_states`); Test `tests/test_documentary.py`.
**Produces:** in documentary mode: beat frames = round((speech + pause_after or 0.3) * FPS), audio starts at beat start; one cut per beat unless camera repeats within the same setting (then the shot continues); sfx only when the beat sets `sfx`; `timeline["mode"]`, `beat["mood"]`; each actor gets `states: [[from, to, key]]` and timeline `cards: {key: {who, face, mouth, blink, pose}}`. Short mode output unchanged except added `cards`/`states`.
- [ ] Tests: pause 0.8 s after a 2.0 s line → next beat starts at frame 84; speaker mouth runs follow alignment; non-speakers blink (closed 3 frames every ~3.2 s, staggered per actor); explicit `faces` wins over action default; short-mode timeline of `examples/comeback.json` equals the old one for beats/cuts.
- [ ] Implement; tests pass.

### Task 5: card renderer (Node)
**Files:** Create `skills/story-shorts/scripts/cards.mjs`; Modify `make_short.py` (`render_cards(timeline, run_dir) -> None`, `kit_dir()`); Test `tests/test_cards.py` (skips when Node or the kit is missing).
**Produces:** `node cards.mjs <cards.json> <out_dir>` writes `<key>.svg` at 1600×3000 px (viewBox unchanged) per state; `node cards.mjs --list` prints cast names as JSON. Uses `puppets.mjs` `initPuppets`/`svgFor` exactly like `film.js` (sheets 01-15, castkit, grips, memes3). `build` specs are passed as a cast entry with a generated spec.
- [ ] Tests: cards for ambassador/technician in `k:standard`, `k:surprised`, `jawdrop`, viseme `O`, blink closed are written and differ; unknown puppet → non-zero exit with the name.
- [ ] Implement; `--check` validates puppets via `--list`; tests pass.

### Task 6: Remotion — cards, documentary camera, lighting, subtitles, scenes
**Files:** Create `remotion/src/Card.tsx`, `remotion/src/Subtitles.tsx`; Modify `Story.tsx`, `CameraRig.tsx`, `World.tsx` (office, lab, mood lights), `Props.tsx` (seal, transmitter, bug, waves), `types.ts`, `sample-timeline.json`.
- Card: plane sized from the actor height, feet on the floor, yaw toward camera, soft contact shadow, texture per frame from `states` (delayRender until loaded, cached).
- Documentary camera: slow eased moves per beat (push-in, lateral dolly, crane, insert on the first prop, reveal from dark), no punch-in or shake, gentle cross-fade at cuts instead of the white flash.
- Lighting by `mood`: mysterious (low key, cool), curious (neutral), suspense (hard side light, darker), wonder (warm glow); fog; vignette and light grain.
- Subtitles: one sentence at a time, small serif-free white text with soft shadow, no pop; `--no-captions` hides all captions.
- [ ] `npx tsc --noEmit` clean; stills reviewed by eye.

### Task 7: wiring, preview and stills, Blender kept
**Files:** Modify `make_short.py` (`main`: `--preview N` renders the first N beats, `--stills` writes a cast sheet PNG, `--no-captions`), `story_short.py` (`--story story.txt`, passes flags), `blender_plan.py` (map `office`/`lab` → `room`, unknown props skipped, card cast gets a default look); Create `examples/the-thing.json`; Tests in `tests/test_documentary.py`, `tests/test_blender_plan.py`.
- [ ] Tests: `build_plan` on the-thing timeline works; `--preview 3` trims beats; story_short `--story` path builds a script from story.txt + visuals file.
- [ ] Full suite, ruff, tsc green.

### Task 8: deliverables for approval
- [x] Cast stills: each character in its key faces (PNG contact sheet).
- [x] Short preview: the opening section (beats 1-9) rendered in documentary mode (Piper voice unless the user approves the ElevenLabs audition).
- [x] Update `SKILL.md`, `README.md`, this plan's results.

## Results
Verified 2027-01-02:
- `.venv/bin/python -m unittest discover -s tests` → Ran 117 tests, OK (after the final review's 3 fixes).
- `uvx ruff check .` → All checks passed; `uvx ruff format --check .` → 34 files already formatted (ricksclips/ untouched: `git status --short ricksclips` empty).
- `npx tsc --noEmit` (remotion) → clean. `make_short.py` / `story_import.py` parse as Python 3.9.
- `make_short.py examples/the-thing.json --check` → Script OK (kit validation via Node).
- `--stills` → cast sheet (4 characters × 10 faces) + 10 beat stills; inspected by eye.
- `--preview 9 --voice piper` → 28.9 s 1080×1920 H.264 + AAC; frames inspected.
- `./make-short --story story.txt --preview 3 --voice piper` → 8.5 s MP4.
- Bug found by the stills: cards were invisible (textures arrived after the frame was captured); fixed by loading each cut's cards before the 3D canvas mounts.

Final review (fresh reviewer): 0 critical, 3 important — all fixed test-first (unknown build form/size/accessory now fails `--check`; estimated mouth stops when speech ends, not after the pause; a spoken line before the first section is an error). Minors deferred (see ledger list in the report).

Not verified: ElevenLabs (v3 + with-timestamps) against the real API (no paid call made; mocked in tests); lip-sync timing by ear; a Blender render of a documentary script (only `build_plan` is tested); Windows.
