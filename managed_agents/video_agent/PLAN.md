# PLAN — Video-generating Managed Agent

## Objective
Python project that registers a custom `video-maker` Agent Skill, creates a Managed Agent
(`agent_toolset_20260401` + skills from `agent_config.json`) and a cloud environment able to
install ffmpeg, then runs a session from a CLI prompt and downloads the rendered `.mp4`.

## Steps
1. Inspect installed `anthropic` SDK (2.25.0) signatures.
   Verify: `inspect.signature` on `skills.create`, `beta.agents.create`, `beta.environments.create`,
   `beta.sessions.*`, `beta.files.*`.
2. Skill `skills/video-maker/` (SKILL.md + `scripts/render_video.py`, Pillow + ffmpeg).
   Verify: render a sample storyboard locally, `ffprobe` the MP4.
3. `register_skills.py` (stable `client.skills.create`, new version via `skills.versions.create`),
   merges into `agent_config.json` keeping extra `custom` / `anthropic` entries.
   Verify: `--dry-run` prints the files/payload it would upload; py_compile.
4. `setup_agent.py` (environment + agent create/update from config).
   Verify: `--dry-run` prints payloads; py_compile.
5. `run_video_agent.py` (stream-first, log `agent.message` / `agent.tool_use`, download MP4 on idle).
   Verify: py_compile + `--help`; live run needs credentials.
6. `.env.example`, `requirements.txt`, `README.md`.

## Assumptions
- Networking defaults to `limited` + `allow_package_managers: true` (allowlisted registries), with
  `packages.apt=[ffmpeg]`, `packages.pip=[pillow]`. `unrestricted` is a one-line config switch.
- Web tools disabled (job doesn't need the web). Async tools enabled on sessions.
- Agent writes outputs to `/mnt/session/outputs/`; runner downloads via `beta.files.list(scope_id=session.id)`.
- Model `claude-opus-5-5`.

## Results
1. SDK 2.25.0: `client.skills.create(files=, display_name=)` (stable, no beta), `skills.versions.create(skill_id, files=)`,
   `beta.environments.create(name=, config={type: cloud, networking, packages})`, `beta.agents.create/update(..., skills=)`,
   `beta.sessions.create(agent=, environment_id=, async_tools=, budget=)`, `beta.sessions.events.stream/send/list`,
   `beta.files.list(scope_id=)`, `beta.files.download(id).write_to_file()`. ✅
2. Local render: 6.0 s, h264, 1280x720, yuv420p (ffprobe); frame inspected visually. ✅
3–5. `mypy` clean on all 5 source files; 6/6 offline unittest pass (skill payload naming, version-vs-create,
   extra entries kept, idle gate, unattended deny); dry-runs print expected payloads; runner exits cleanly without setup. ✅
- NOT verified: any live API call (skills upload, environment/agent creation, session run, sandbox package install,
  file download). No credentials used in this session.

## Follow-up: one-command UX (`./make-video "prompt"`)
- `make-video` launcher: picks Python ≥3.10, creates `.venv` on first use, runs the runner.
- Runner `ensure_ready()`: uploads new/changed skills (content hash), creates/updates env + agent only when needed.
- Up-front credential check with a clear message.
- Verify: 7/7 unittest OK (new test: first run sets up, unchanged run is a no-op, edited skill → new version + agent update);
  mypy clean; `./make-video` without credentials exits 1 with the setup message; agent_config.json unchanged.
- NOT verified: live API run (no credentials in this session).

## Follow-up: moved into the Claude Cookbooks repo (2026-12-28)
Objective: use the video agent as its own project inside a local clone of anthropics/claude-cookbooks.
- Copied to `managed_agents/video_agent/` (original `Claude-Help/video-agent/` left untouched).
- Added walkthrough notebook `managed_agents/CMA_generate_videos_with_skills.ipynb` (API calls inline,
  per cookbook convention) and an entry in `managed_agents/README.md`.
- Verify: ruff check + format clean (repo config, line length 100) on the project and notebook; 7/7 unittest OK;
  every notebook code cell ran top-to-bottom against a mocked client (skill upload → env → agent → stream →
  download wrote output/sesn_1/coffee-teaser.mp4).
- NOT done: `registry.yaml` entry (needs the author's GitHub username, must exist in authors.yaml);
  notebook has no saved outputs (cookbook convention wants them; needs a live run with an API key).
- NOT verified: live API run.

## New skill: `story-shorts` (2026-12-28) — replaces the athlete-only 3D design
Objective: narrator-driven story shorts — punchy voiceover, stylised 3D or stick-figure animation,
rapid cuts (new shot every ~1–2 s), word-synced captions, sound effects on cuts — from one prompt.
User opted out of further questions ("create the skill"); screen shape is not important to them.

Calls made (stated to user):
- Remotion + three.js (@remotion/three) instead of Blender: rapid cuts × Blender CPU render = hours.
- Narration: Piper TTS, voice "amy" (local, free; same as foundations-video). Voice downloaded in sandbox.
- SFX synthesized with ffmpeg at run time (no licensing, no binary assets).
- Default 1080x1920 vertical, 30 fps; `format: landscape` optional.

Steps
1. `skills/story-shorts/remotion/` project (Story composition, 3D/stick figure rig, settings, props,
   cameras, captions, SFX). Verify: `tsc --noEmit`; `remotion compositions` lists `Story`.
2. `scripts/make_short.py` (validate → TTS → timeline → SFX → render). Verify: unit tests for
   validation/timeline; local end-to-end render of a sample script; ffprobe + inspect frames.
3. `scripts/setup.sh` + SKILL.md. Verify: shellcheck-free bash -n; SKILL.md frontmatter parses.
4. Project wiring: skip node_modules on upload; env config (apt libs for Chromium, pip piper-tts,
   allowed_hosts for voice + browser download); recreate env when its config changes; system prompt routing.
   Verify: unittest; ruff; dry-run payloads.

Results (story-shorts)
- Step 1: `tsc --noEmit` clean; `remotion compositions` lists `Story` (1080x1920).
- Step 2: 17/17 unittest OK (validation, contiguous beats, cuts tile beats with no repeated angle,
  requested camera honoured, captions inside beats, emphasis, formats). Found + fixed a planner bug
  (requested camera was overridden). End-to-end renders under Python 3.9: comeback.json -> 19.3 s
  1080x1920 h264 yuv420p + AAC (peak -1.2 dB) in ~40 s on M1; stick-rocket.json -> 8.1 s 1920x1080.
  Frames inspected visually (3D + stick; fall framing, stage lighting, stick hidden-line fixed).
  Software WebGL (`--gl=swangle`, the sandbox path) rendered stills correctly.
- Step 3: `bash -n setup.sh` OK; voice URL returns 200 (redirects to *.hf.co).
- Step 4: upload excludes node_modules/public; env recreated when its config changes (tested);
  ruff check + format clean.
- NOT verified: anything in the Managed Agents sandbox (setup.sh there, apt library names, the
  remotion.media / storage.googleapis.com browser download under `limited` networking, render speed on
  sandbox CPUs) and any live API call.

## make-short (local: Claude writes the story, this machine renders)
Steps: story_short.py (structured-output call -> validate -> 1 retry with errors -> render) - Verify: unit tests;
make-short launcher (venv + setup.sh on first run) - Verify: clean-state run; docs - Verify: README.
Results
- 22/22 unittest OK (schema enums match renderer, auto-camera cleanup, request shape incl. json_schema +
  fallbacks, retry with validator errors, refusal exit). ruff check/format clean.
- Clean-state `./make-short --script never-give-up.json`: created .venv, ran setup.sh (fixed a Node
  version-check bug it exposed), rendered 10.9 s video in 31 s.
- No credentials: exits 1 with instructions.
- NOT verified: the live Claude call (no API key / `ant` profile on this machine).
