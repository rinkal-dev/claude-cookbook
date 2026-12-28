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
