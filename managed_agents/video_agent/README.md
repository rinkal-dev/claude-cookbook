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

## Natural voice with ElevenLabs

Without a key, `./make-short` narrates with the local Piper voice, which works offline but sounds
robotic. With an ElevenLabs key it uses ElevenLabs automatically. Put the key in **one** place:

```bash
echo "sk_your_elevenlabs_key" > ~/.elevenlabs_api_key && chmod 600 ~/.elevenlabs_api_key
# or: ELEVENLABS_API_KEY=... in video_agent/.env
```

That one key is read by `./make-short` and by the RicksClips kit (`tools/fish_tts.py`) when
`crew_worker.py` runs its tools on this machine. Options:

```bash
./make-short "a cat who runs a bakery" --voice elevenlabs   # fail if no key, never fall back
./make-short --script story.json --voice piper              # force the offline voice
ELEVENLABS_VOICE_ID=<voice id> ./make-short "..."           # pick a voice from your ElevenLabs library
```

The default voice is `JBFqnCBsd6RMkjVDRZzb` and the model is `eleven_v3`, which follows a beat's
`delivery` direction and returns per-letter timing for lip-sync; set `ELEVENLABS_MODEL` to use
another. If ElevenLabs rejects the timing request, the plain request is used (no lip-sync timing). ElevenLabs bills per character of narration.

## Real 3D with Blender (`--engine blender`)

```bash
./make-short "a robot who trains for a marathon" --engine blender            # ~minutes, not seconds
./make-short --script story.json --engine blender --samples 16               # faster, slightly noisier
```

The same story, voice, captions and sound effects, but every shot is rendered in Blender (Eevee):
real lighting and shadows, built city/nature/room/space/stage sets, and a 3D cartoon character in
the Ricks Clips style: a big white head with an ink outline, oval eyes, brows and a mouth that
change with each action (smile, grin, shock, frown), lip-sync on the narration, blinks, and thin
ink limbs posed by the same pose library as the three.js engine. The shirt uses `palette.kit`.
Use the default three.js engine to check a story quickly, then render the final with Blender.
Needs Blender (`brew install --cask blender`, or set `BLENDER=/path/to/blender`); 3d style only.

## Many characters: the cast library (`--cast`)

```bash
./make-short "fred tries out for the team" --cast fred,coach,rex     # Claude writes with these
./make-short --script skills/story-shorts/examples/tryout.json        # a hand-written cast story
```

Each character lives once in `skills/story-shorts/cast/<name>.json`: shirt and hair colour (or
`null` for bald), body `thin`/`standard`/`fat`, height, a one-line description Claude writes from,
and an optional ElevenLabs `voice` id. Add a character by adding a file. A story lists its `cast`;
each beat says `who` it is about, `with` (up to two more on screen, who react) and `speaker`
(`narrator` or a character in the shot; only the speaker lip-syncs, in their own voice).
Starter cast: fred, maya, coach, rex. Without a cast a story has its one character, as before.
Character voices need ElevenLabs; the offline Piper voice is the same for everyone.

## Writing a story by hand (`--script`)

Copy an example, edit it, check it, render it. `--script` makes no API call.

```bash
cp skills/story-shorts/examples/tryout.json my-story.json
.venv/bin/python skills/story-shorts/scripts/make_short.py my-story.json --check   # "Script OK" or the problems
./make-short --script my-story.json                          # fast preview
./make-short --script my-story.json --engine blender         # final render
```

```json
{
  "title": "The Tryout", "style": "3d", "format": "vertical",
  "palette": {"accent": "#ffd23f", "kit": "#e63946"},
  "cast": ["fred", "coach", "rex"],
  "beats": [
    {"line": "Fred had one shot at making the team.", "who": "fred", "speaker": "narrator",
     "setting": "city", "action": "run", "emphasis": ["one"], "sfx": "whoosh"},
    {"line": "You'll never make it, Fred.", "who": "rex", "with": ["fred"], "speaker": "rex",
     "setting": "stage", "action": "point", "camera": "close", "sfx": "hit"}
  ]
}
```

3-24 beats, at most 22 words per `line` and 220 words in all (~75 s).

| Field | Values |
|---|---|
| `title` | required |
| `style` | `3d` (default), `stick` |
| `format` | `vertical` (default), `landscape`, `square` |
| `palette` | optional `bg`, `accent`, `kit` as `#rrggbb` |
| `cast` | optional, up to 6 names from `skills/story-shorts/cast/`; leave out for one character (`examples/comeback.json`) |
| beat `line` | the words spoken (required) |
| beat `who` / `with` / `speaker` | main character / up to 2 more on screen / `narrator` or a character in the shot (with a `cast`) |
| beat `setting` | `city`, `room`, `nature`, `space`, `stage`, `void` |
| beat `action` | `idle`, `walk`, `run`, `point`, `shock`, `fall`, `celebrate`, `think`, `wave`, `sad` |
| beat `camera` | optional (auto if left out): `wide`, `close`, `low`, `high`, `orbit`, `side`, `push` |
| beat `props` | up to 4, fewer with `with`: `ball`, `box`, `tree`, `house`, `car`, `phone`, `money`, `trophy`, `rocket` |
| beat `sfx` | `whoosh`, `hit`, `pop`, `ding`, `riser`, `boom`, `none` |
| beat `emphasis` | words of the line to highlight in the captions |

## Documentary stories from a voiceover text (`--story`)

A longer narrated story, written as a voiceover text like [`story.txt`](story.txt): a title,
sections such as `[0–5 sec | Mysterious opening]`, each spoken line in quotes, and pauses such as
`[Pause: 0.8 sec | Lower your voice]`.

```bash
./make-short --story story.txt --stills output/stills   # Claude directs; cast sheet + stills to check
./make-short --script output/the-spy-device-that-had-no-battery.json --preview 6   # same choices, 6 lines
./make-short --script output/the-spy-device-that-had-no-battery.json               # the whole story
```

Claude reads the story and directs it: it picks the characters (reusing ones from the cast library
first, then the closest of the kit's 140 characters by role, or building one from kit parts), and
for every line the set, camera, action, props, mood and faces. The spoken lines, pauses and delivery
notes are kept exactly as written. New characters are saved to `skills/story-shorts/cast/`, so the
next story can reuse them, and the script is saved as `output/<title>.json`: edit it and re-render
with `--script` to change anything. Each run costs one Claude call (Opus 5.5, about $0.10-0.25 for
a story like `story.txt`) and needs Anthropic credentials (`ant auth login` or `ANTHROPIC_API_KEY`).
Because each run asks Claude again, the choices differ from run to run: render the saved JSON
with `--script` to keep them.

Real people are kept generic: the kit's "Famous figures" sheet (Einstein, Lincoln, ...) is never
offered, and `--check` rejects it, so a story about a real person shows a character by role
(a scientist, a president). `--no-direct` skips Claude and puts every line on a plain set.

A hand-directed example with the same story is
[`skills/story-shorts/examples/the-thing.json`](skills/story-shorts/examples/the-thing.json).

The RicksClips characters are drawn by the kit in `ricksclips/` (set `RICKSCLIPS_TEMPLATES` if it
lives elsewhere). `--no-captions` leaves out subtitles.

**Documentary stories render in real 3D by default** (`--engine auto` picks Blender when it is
installed; `--engine three` gives the fast flat-card preview):
- every RicksClips character becomes a solid 3D figure: its head and body are built from the kit's
  own front drawing, with the front drawing on the front and the back drawing on the back, so all
  kit faces, outfits, hats and beards work; faces, blinks and lip-sync change every frame; arms and
  legs are 3D and act (the speaker gestures, listeners turn to the speaker);
- built `office` and `lab` sets, 3D `seal`, `transmitter`, `bug` and `waves`, mood lighting;
- long moving shots instead of one still per line: a shot runs on while the setting and the people
  on screen stay the same (up to 12 s), the camera moves slowly through the whole shot, and only a
  new shot gets a dip from black.
Rendering takes about 0.5-1 s per frame at 1080x1920 on an M1 (a 79 s story: roughly 30-45 min), so
try `--preview 4` first. Headless Chrome (installed by setup.sh with the renderer) draws the
character textures.

## Windows (PowerShell)

`./make-short` is a bash script, so on Windows call `story_short.py` directly (same options).
On a Mac, PowerShell (`pwsh`) runs `./make-short` as is.

One-time setup (needs Python 3.10+, Node 18+ and ffmpeg on PATH, e.g.
`winget install Python.Python.3.12 OpenJS.NodeJS.LTS Gyan.FFmpeg`):

```powershell
cd C:\path\to\claude-cookbooks\managed_agents\video_agent
py -3.12 -m venv .venv
.venv\Scripts\pip install -r requirements.txt

$voices = "$HOME\.cache\story-shorts\voices"
New-Item -ItemType Directory -Force $voices | Out-Null
$url = "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/en/en_US/amy/medium"
foreach ($ext in "onnx", "onnx.json") {
  Invoke-WebRequest "$url/en_US-amy-medium.$ext`?download=true" -OutFile "$voices\en_US-amy-medium.$ext"
}

Push-Location skills\story-shorts\remotion
npm ci
npx remotion browser ensure
Pop-Location
```

Check and render a story:

```powershell
.venv\Scripts\python skills\story-shorts\scripts\make_short.py my-story.json --check
.venv\Scripts\python story_short.py --script my-story.json                  # -> output\<title>.mp4
$env:BLENDER = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"  # your install path
.venv\Scripts\python story_short.py --script my-story.json --engine blender --samples 8
```

`$env:ELEVENLABS_API_KEY = "..."` turns on ElevenLabs for that window; `ant auth login` (or
`$env:ANTHROPIC_API_KEY`) lets Claude write the story. Line continuation in PowerShell is a
backtick, not `\`. (The Windows steps have not been tested on a Windows machine yet.)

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
