# Video Maker — Claude Managed Agent

A Claude Managed Agent (beta `managed-agents-2026-04-01`) that turns a prompt into an MP4. It uses a custom
**`video-maker` Agent Skill** (storyboard JSON → Pillow frames → FFmpeg H.264). You can plug in more skills.

Anthropic hosts the agent loop and the sandbox. You pay for tokens plus session runtime, and session history is
kept until you delete it.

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
