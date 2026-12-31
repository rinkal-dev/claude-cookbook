# Video Maker — Claude Managed Agent

A Claude Managed Agent (beta `managed-agents-2026-04-01`) that turns a prompt into an MP4. It uses a custom
**`video-maker` Agent Skill** (storyboard JSON → Pillow frames → FFmpeg H.264). You can plug in more skills.

Anthropic hosts the agent loop and the sandbox. You pay for tokens plus session runtime, and session history is
kept until you delete it.

This project lives in the Claude Cookbooks repo under `managed_agents/video_agent/`. The step-by-step API
walkthrough is [`../CMA_generate_videos_with_skills.ipynb`](../CMA_generate_videos_with_skills.ipynb).

## Quick start (end users)

1. Put your API key in `.env` (one time; create a key at platform.claude.com):
   ```bash
   echo "ANTHROPIC_API_KEY=sk-ant-..." > .env
   ```
2. Make a video:
   ```bash
   ./make-video "A 20-second teaser for a coffee subscription app, warm colors"
   ```
   The MP4 is saved in `output/<session_id>/`. Running `./make-video` with no prompt asks you for one.

You don't need to run anything else. On the first run, `make-video`:
- installs the Python dependencies (needs Python 3.10 or newer),
- uploads the skills in `skills/`,
- creates the environment and the agent.

After that, it re-uploads a skill only when its files have changed. Optional: add `--budget-usd 5` to cap
what one run can spend.

## What happens during a run

`./make-video` opens the event stream **before** it sends the `user.message`. It prints `agent.message` text and
`[tool_use]` lines. When `session.status_idle` arrives with a stop reason other than `requires_action`, it
downloads every file from `/mnt/session/outputs/`. If a tool call is paused for approval, it asks you y/N, and
denies it when no terminal is attached.

## Manual steps (optional, for developers)

`python register_skills.py` and `python setup_agent.py` do the same provisioning by hand. Both accept
`--dry-run`.

## Quickest path: `./make-short` (renders on your machine)

Claude writes a fresh story for every prompt; your Mac narrates, animates and renders it (~30-60 s).
No Managed Agents session, no sandbox: one Messages API call per video.

```bash
ant auth login                      # or put ANTHROPIC_API_KEY=sk-ant-... in video_agent/.env
./make-short "a shy kid who becomes a chess champion"
./make-short "a cat that runs a bakery" --seconds 20 --style stick --format landscape
./make-short --script output/tiny-chef.json   # re-render after editing a script (no API call)
```
Needs Node 18+, ffmpeg and Python 3.10+. The first run installs everything else.
Output: `output/<title>.mp4` plus the script `output/<title>.json`.
`./make-video` (below) does the same job in Anthropic's cloud sandbox instead.

## Skills included

| Skill | What it makes |
|---|---|
| `story-shorts` (default for stories) | Narrated story shorts: punchy voiceover (Piper TTS), stylised 3D or stick-figure animation (Remotion + three.js), a new camera angle every ~1.5 s, word-synced captions and sound effects. The agent writes a JSON script and runs `scripts/make_short.py`. Samples: `output/samples/`. |
| `video-maker` | Simple text-card slideshows (Pillow + FFmpeg). |

To try `story-shorts` on your Mac without the agent (needs Node 18+, ffmpeg and `pip install piper-tts`):
```bash
cd skills/story-shorts && bash scripts/setup.sh
python3 scripts/make_short.py examples/comeback.json --out ./comeback.mp4
```

## Adding skills

**Your own skill:** create `skills/<name>/SKILL.md` (YAML frontmatter with `name` and `description`, plus any
scripts). The next `./make-video` run uploads it and attaches it to the agent.

**An Anthropic or existing custom skill:** add an entry to `skills` in `agent_config.json` by hand, then run
`python setup_agent.py` (`./make-video` picks up only skill-folder changes automatically):

```json
"skills": [
  {"type": "custom", "skill_id": "skill_01...", "version": "latest", "source": "skills/video-maker"},
  {"type": "anthropic", "skill_id": "pptx"},
  {"type": "custom", "skill_id": "skill_01OtherTeam...", "version": "3"}
]
```

`source` is local metadata only. `register_skills.py` uses it to decide between a new skill and a new version,
and it is removed before the API call. A session can have at most 500 skills.

## External skill kits with a crew (RicksClips)

For a large skill kit with its own crew of sub-agents (`agents/*.md`), such as RicksClips. The kit,
its character packs and the film projects live in `ricksclips/` (git-ignored, 729 MB); the agents think at
Anthropic and every tool call runs on your Mac, so Blender, three.js, sounds and the character
images work as they are. Paths and ids live in `ricks_config.json`.

```bash
ant auth login                                    # or set ANTHROPIC_API_KEY
# 1. Upload the kit as a private skill (images/media are left out by `skill_exclude`; 10.3 MB)
python register_skills.py --config ricks_config.json \
  --skills-dir ricksclips/RicksClips_V1.1_1_skill/RicksClips_Skill_V1.1
# 2. Self-hosted environment + 16 crew agents + the lead (multiagent, workflows on)
python setup_crew.py                              # --dry-run to preview
# 3. In another terminal, keep the worker running (environment key from the Console)
ANTHROPIC_ENVIRONMENT_KEY=... python crew_worker.py
# 4. Make a film, gate by gate
python crew_film.py start "the 1904 Olympic marathon" --budget-usd 150
python crew_film.py reply "OK"                    # or your notes
```

Every film session needs a budget: crew threads and workflow runs all spend tokens. To turn
workflow runs off, set `"workflows": {"type": "disabled"}` in `setup_crew.lead_payload`.

## Environment & networking

`agent_config.json → environment` defaults to `limited` networking with `allow_package_managers: true`. Only
package registries are reachable. `ffmpeg`, `fonts-dejavu-core` (apt) and `pillow` (pip) are installed into
the sandbox when it starts.

If a skill needs arbitrary downloads (for example Remotion pulling Chromium), you have two options:
- add the hosts to `networking.allowed_hosts`, or
- switch to `{"type": "unrestricted"}`.

`unrestricted` opens all egress from the sandbox, so keep secrets out of it. Changes apply to a **new**
environment: set `environment.id` to `null` and run `setup_agent.py` again.

Other defaults: web search/fetch are disabled on the agent, and async tools are enabled on sessions (they can
add runtime cost; set `async_tools={"type": "disabled"}` in `run_video_agent.py` to turn them off).

## Tests

```bash
python -m unittest discover -s tests     # offline, mocks the API
```

## Files

| File | Purpose |
|---|---|
| `skills/video-maker/` | The Agent Skill: `SKILL.md` and `scripts/render_video.py` |
| `register_skills.py` | `client.skills.create` / `skills.versions.create` → `agent_config.json` |
| `setup_agent.py` | `beta.environments.create` + `beta.agents.create/update` |
| `make-video` | One-command launcher (creates the venv on first use) |
| `run_video_agent.py` | Session runner: set up if needed, stream, log, download the MP4 |
| `agent_config.json` | Agent, environment and skills config (ids are filled in by the scripts) |
