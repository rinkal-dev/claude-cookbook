# Design — `athlete-story-3d` skill (Blender + Remotion hybrid)

Date: 2026-12-28 · Status: SUPERSEDED by the `story-shorts` skill (narrator-driven shorts, Remotion + three.js)

## Intent
The existing `video-maker` skill produces static text cards. They look templated ("AI-generated") and tell no
story. The user wants a **10-second, 3D-animated video that tells one complete athlete story**: setup, struggle,
payoff. It should look crafted, not generated. The end user types one prompt (`./make-video "..."`) and gets an
MP4. A long render is acceptable (10–30+ min).

## Goals
- One prompt produces a **10 s, 3D-animated athlete story** MP4: 1920×1080, H.264, plays everywhere.
- A clear **three-act arc** in 10 s: setup (≈3 s) → struggle/setback (≈3.5 s) → triumph (≈3.5 s).
- Cinematic feel:
  - real 3D lighting and shadows,
  - motivated camera moves,
  - at least one slow-motion beat,
  - editorial cuts,
  - minimal bold on-screen text,
  - a sound bed.
- The agent decides the story details from the prompt (sport, setting, colors, text lines) inside a fixed,
  reliable vocabulary of actions and shots.
- Same end-user flow as today: `./make-video "prompt"`. The skill is auto-registered and attached to the agent.

## Non-goals
- Photoreal humans, faces or lip-sync.
- Stories that aren't about an athlete or sport (the action vocabulary is athlete-specific).
- Narration / text-to-speech (10 s leaves no room; on-screen text carries the words).
- Lengths other than ~10 s. (The spec allows 8–15 s, but it's tuned for 10.)

## Anti-goals (a failure even if it "works")
- Text-on-color slides, or a static camera for the whole video.
- A floating, jittery or limb-detached character. Bad animation reads as "AI-made" more than low detail does.
- A render that silently falls back to a flat or placeholder look without telling the user.
- AI video-generation services.

## Approaches considered
1. **Two engines, user picks per run.** Fast Remotion+three.js preview, or Blender final. Rejected: every scene is
   built twice and the two outputs drift apart in look.
2. **Hybrid (CHOSEN by user).** Blender renders the 3D shots. Remotion edits them into the story: cuts, retiming,
   titles, grade, audio. Each tool does what it's best at. Cost: slow renders and a heavier sandbox (both accepted).
3. Remotion + three.js only. Fast, but a stylised look; the user wanted Blender's lighting.
4. AI video generators. Rejected: produce exactly the look the user wants to avoid.

## Design

### Pipeline (inside the sandbox)
```
prompt ──agent──▶ story.json (validated)
story.json ──▶ blender -b -P scripts/blender/render_shots.py  ──▶ /tmp/shots/<shot_id>/####.png
story.json + shots ──▶ remotion render (scripts/remotion)     ──▶ /mnt/session/outputs/<slug>.mp4
```
The agent only **writes `story.json`** and runs two scripts. It doesn't write 3D or React code: that
reliability is what keeps the output from looking random.

### `story.json` (the contract)
```json
{
  "title": "The Last Lap",
  "sport": "sprint",                 // sprint | marathon | basketball | football | boxing (v1: sprint, marathon)
  "palette": {"kit": "#d7263d", "accent": "#ffd166", "sky": "dusk"},  // sky: dawn | noon | dusk | night
  "fps": 24,
  "shots": [
    {"id": "s1", "act": 1, "duration": 3.0, "action": "run",       "camera": "wide_tracking", "text": "Lane 4."},
    {"id": "s2", "act": 2, "duration": 1.5, "action": "stumble",   "camera": "low_side",      "slowmo": 0.5},
    {"id": "s3", "act": 2, "duration": 2.0, "action": "rise",      "camera": "closeup_push",  "text": "Not today."},
    {"id": "s4", "act": 3, "duration": 2.0, "action": "sprint",    "camera": "front_dolly"},
    {"id": "s5", "act": 3, "duration": 1.5, "action": "celebrate", "camera": "orbit_low",     "text": "THE LAST LAP"}
  ]
}
```
- **Actions (v1):** `idle_ready`, `run`, `sprint`, `stumble`, `fall`, `rise`, `celebrate`, `exhausted_walk`.
- **Cameras (v1):** `wide_tracking`, `low_side`, `closeup_push`, `front_dolly`, `orbit_low`, `overhead`.
- **Validation:** a small validator script rejects unknown values, a total outside 8–15 s, more than 7 shots, or
  text longer than 5 words per shot. The agent fixes the spec and reruns it.
- `slowmo` (0.25–1.0): Blender renders that shot at `fps/slowmo` and Remotion plays it back at `fps`, so slow
  motion stays smooth.

### Blender part (`scripts/blender/`)
- **Character:** a stylised articulated athlete built procedurally. Rounded primitives (capsule limbs, sphere
  joints, head, no face detail) are parented to an armature with real bones. Proportions follow a ~7.5-head
  athletic build. The kit is colored from `palette.kit`, with a matte, slightly subsurface material. Reads as
  "designer toy / sports promo", not a cheap mannequin.
- **Animation:** keyframed procedurally per action. Each action has a hand-tuned pose library:
  - contact / down / passing / up poses for the run cycle,
  - stride length/frequency raised for the sprint,
  - a stumble with forward pitch and a hand plant,
  - a rise from a knee,
  - a celebration with arms up and a chest out.
  Feet are pinned to the ground at contact (foot-lock, so no sliding), and there is overlap/follow-through on the
  arms and head. This is the quality-critical part.
- **Set:** athletics track (oval, lanes, lane numbers), simple instanced stadium stands with crowd cards,
  floodlights, an HDRI-free procedural sky per `sky`, and light volumetric haze for depth.
- **Look:**
  - Cycles CPU, 1920×1080, ~32 samples + OpenImageDenoise,
  - filmic/AgX view transform,
  - motion blur on,
  - depth of field on closeups.
- **Cameras:** each preset is a keyframed rig relative to the athlete (tracking, push-in, orbit) with a subtle
  handheld noise modifier.
- **Output:** PNG sequence per shot. Shots render one at a time and the script logs progress
  (`shot s2 frame 18/72`). The agent runs it in the background and polls, because one bash call is limited to
  ~5 min.

### Remotion part (`scripts/remotion/`)
- One composition reads `story.json` and the shot folders and lays shots out back to back at 24 fps.
- **Editing:**
  - hard cuts, plus one whip/flash transition into act 3,
  - slow-motion shots played back at normal rate,
  - a 2.39:1 letterbox that opens to full frame on the final shot,
  - a slight speed ramp into the sprint.
- **Type:** bold condensed sans (a bundled OFL font file, e.g. Anton or Oswald). Words animate in on the beat,
  and the title card is on the last shot.
- **Grade:** contrast/teal-orange LUT-style CSS filter, film grain overlay, vignette.
- **Audio:** a bundled, license-clear sound bed (heartbeat → crowd swell → impact hit), generated with ffmpeg
  synthesis or included as CC0 files. The impact hits land on the cuts. No music track in v1.
- Renders to `/mnt/session/outputs/<slugified-title>.mp4`, H.264 yuv420p, `+faststart`, AAC.

### Sandbox and environment
- Blender: pinned **Blender 4.2 LTS** Linux tarball from `download.blender.org`, installed by
  `scripts/setup.sh` and cached in `/opt/blender` for the session. Pinned so the Python API is stable; the apt
  version varies by Ubuntu release.
- Remotion: `npm ci` from a bundled `package.json`/lockfile. Pin Remotion to 4.0.522 to match
  `foundations-video`. The Chrome headless shell is downloaded by `npx remotion browser ensure`.
- Networking: stays `limited` + `allow_package_managers`, plus `allowed_hosts` for `download.blender.org` and the
  Chrome-for-testing download host. The builder confirms the exact host.
- `setup.sh` is idempotent and prints versions. The agent runs it first.

### Integration with the existing project
- New skill folder `claude-cookbooks/managed_agents/video_agent/skills/athlete-story-3d/` with `SKILL.md`, `scripts/setup.sh`,
  `scripts/validate_story.py`, `scripts/blender/…`, `scripts/remotion/…` (no `node_modules`), fonts and audio.
- `./make-video` picks it up automatically (new folder → registered → attached). The existing `video-maker`
  skill stays for simple card videos. The agent system prompt is updated so athlete/sport prompts use
  `athlete-story-3d`.
- `agent_config.json` environment gets the extra `allowed_hosts`. Because environment changes only apply to a
  new environment, the runner must recreate it when the networking/packages config changes (today it only
  creates the environment when it's missing).

### Local development
The user's Mac (M1, 8 cores) has no Blender. The builder installs Blender 4.2 locally (download, not Homebrew
cask, to match the version) to iterate on character/animation, and uses `foundations-video`'s Remotion install
pattern. Iterating on animation quality locally is far faster than in the sandbox.

## Decisions (who made them)
- Hybrid Blender + Remotion; long render OK — **user**.
- 10 s, one athlete story, 3D animation — **user**.
- Story written by the agent from the prompt (user said "assume") — **user**.
- No narration/TTS, no music in v1 (sound design only) — **my call**: 10 s is too short for voice, and music
  licensing is a trap.
- New separate skill rather than replacing `video-maker` — **my call**.
- Procedural stylised character (no third-party rigged model) — **my call**: no licensing or asset sourcing; a
  real model can be swapped in later behind the same action names.
- Fixed action/camera vocabulary instead of free-form 3D code by the agent — **my call**: reliability and
  consistent quality.
- Blender 4.2 LTS pinned tarball; Cycles CPU; 1080p24 — **my call**.

## Decisions added after the builder check (my calls)
- **Sport scope v1 = running on a stadium track.** `sport` is `sprint` or `marathon`; marathon stories are told as
  the final stadium lap, so there's only one set. Other sports (boxing, basketball, ...) are removed from the
  schema. For a non-running prompt, the agent recasts it as a running story and says so in its final message.
- **Quality checkpoint first.** Build order starts with a local spike: the character plus a run cycle and a
  stumble, rendered as a short clip on the Mac. The user reviews it before the set, Remotion or sandbox work
  starts. If procedural animation misses the bar, the fallback (a CC0 rigged model or mocap) comes back to the
  user as a decision.

## Left to the builder
Exact pose values and timing curves, the camera rig math, the stadium layout, the font choice among OFL
condensed fonts, how the sound bed is made, and how `setup.sh` caches downloads.

## Render time ceiling (user: "set a ceiling")
- **Ceiling: 45 min of Blender render time per video** (my proposed number; it's a config value, `render_budget_min`).
- **Dollar cap:** `./make-video` sets a session budget of **$10 by default** (my proposed number; `--budget-usd`
  overrides it). The session stops if it's hit.
- **How the ceiling is met:**
  - `render_shots.py` first renders a few probe frames at the full look and measures seconds per frame.
  - It picks the highest quality tier whose estimated total fits the ceiling. Tiers, best first:
    - full: 1080p, 32 samples, volumetric haze, motion blur, depth of field
    - 1080p, 16 samples, faked haze (a mist pass instead of a volume)
    - 720p, 16 samples, upscaled to 1080p in Remotion
    - 720p, 8 samples, no depth of field
  - The chosen tier and its estimate are printed. The agent's final message and the run summary say what was cut
    (no silent fallback).
  - If even the lowest tier won't fit, it renders anyway at the lowest tier and says it ran over the ceiling.

## License
Personal use (user). Remotion's free license covers individuals, so Remotion stays.
