---
name: story-shorts
description: Make punchy, narrator-driven story shorts — voiceover, stylised 3D or stick-figure animation, rapid camera cuts, word-synced captions and sound effects — from a prompt. Use for any request for a story video, animated short, explainer story, "faceless" short, or narrated animation.
---

# Story Shorts

You write the story; the bundled pipeline narrates, animates, cuts, captions and renders it.
You never write 3D or React code — you write one JSON script and run one command.

## 1. Set up (once per session, ~1–3 min)
```bash
bash <skill_dir>/scripts/setup.sh
```
It installs the renderer, its headless browser, Piper TTS and the voice. If it fails on a download,
report the failing host in your final message — don't try to work around the network policy.

## 2. Write the story
A short lives or dies on its script. Rules:
- **Hook in the first line** (≤ 10 words): a surprising claim, a question, or the stakes.
  "This guy was the slowest runner in his whole city." — not "Once upon a time…".
- **One idea per beat**, one short sentence each (aim for 6–14 words). 6–14 beats ≈ 25–55 s.
- **A turn**: setup → problem → escalation → twist or payoff. End on the payoff, not a summary.
- Spoken, punchy language. Contractions. Numbers as words when spoken ("three days").
- Match each beat's **action** to what the line says; change **setting** when the story moves.
- Put 1–2 **emphasis** words per beat (they turn the accent colour in captions).
- **With a cast** (several characters): the narrator sets the scene; characters speak their own
  short lines in the first person ("You'll never win."). Put whoever the beat is about in `who`,
  the others it needs on screen in `with`, and set `speaker` to whoever says the line.
- Sound effects mark turns: `hit`/`boom` for bad news, `riser` before a reveal, `ding` for wins,
  `pop` for small beats, `whoosh` (the default) for scene changes, `none` to keep it quiet.

## 3. Script format — save as `/tmp/story.json`
```json
{
  "title": "The Comeback",
  "style": "3d",
  "format": "vertical",
  "palette": {"accent": "#ffd23f", "kit": "#e63946"},
  "beats": [
    {"line": "This guy was the slowest runner in his whole city.",
     "setting": "city", "action": "walk", "emphasis": ["slowest"], "sfx": "whoosh"},
    {"line": "Race day. Halfway through, he fell.",
     "setting": "stage", "action": "fall", "camera": "low", "sfx": "boom", "emphasis": ["fell"]}
  ]
}
```
| Field | Values |
|---|---|
| `style` | `3d` (shaded, toy-like) · `stick` (black stick figure, line-drawing world) |
| `format` | `vertical` 1080×1920 (default) · `landscape` · `square` |
| `setting` | `city` · `room` · `nature` · `space` · `stage` · `void` |
| `action` | `idle` · `walk` · `run` · `point` · `shock` · `fall` · `celebrate` · `think` · `wave` · `sad` |
| `camera` (optional) | `wide` · `close` · `low` · `high` · `orbit` · `side` · `push` — omit to let the editor cut automatically |
| `props` (optional, ≤ 4) | `ball` · `box` · `tree` · `house` · `car` · `phone` · `money` · `trophy` · `rocket` |
| `sfx` (optional) | `whoosh` · `hit` · `boom` · `pop` · `ding` · `riser` · `none` |
| `palette` (optional) | `accent` (captions/highlights), `kit` (character's shirt), `bg` (for `void`) as `#rrggbb` |

### Characters (optional): the cast library
Each character is defined once in `<skill_dir>/cast/<name>.json` and reused in every story:
```json
{"name": "fred", "description": "Eager underdog runner, always trying too hard.",
 "shirt": "#e63946", "hair": "#4a2f1d", "body": "standard", "height": 1.6}
```
`hair` is a colour or `null` (bald) · `body` is `thin` · `standard` · `fat` · `height` 1.2–2.0 m ·
optional `voice` = an ElevenLabs voice id for that character's lines.

A story that uses them lists them in `cast` and says, per beat, who is in the shot:
```json
{
  "title": "The Tryout",
  "cast": ["fred", "coach", "rex"],
  "beats": [
    {"line": "Fred had one shot at making the team.", "who": "fred", "speaker": "narrator",
     "setting": "city", "action": "run"},
    {"line": "You'll never make it, Fred.", "who": "rex", "with": ["fred"], "speaker": "rex",
     "setting": "stage", "action": "point"}
  ]
}
```
| Field | Meaning |
|---|---|
| `cast` | 1–6 names from the cast library |
| `who` (required with a cast) | the character the beat is about: centre of the shot, does the `action` |
| `with` (optional) | up to 2 more characters beside `who`; they react (shocked at a shock or fall, celebrating, sad) or stand idle. `with` + `props` share 4 spots |
| `speaker` (optional) | `narrator` (default) or a character in the shot; that character's mouth moves and their `voice` reads the line |

Without `cast`, the story has one character (its shirt is `palette.kit`) as before.

Long beats are split into 2–3 camera cuts automatically, so the edit stays fast.
Validate before rendering: `python3 <skill_dir>/scripts/make_short.py /tmp/story.json --check`

## 4. Render
```bash
python3 <skill_dir>/scripts/make_short.py /tmp/story.json
```
Writes `/mnt/session/outputs/<title-slug>.mp4` (H.264 + AAC). A 30 s short renders in a few minutes.
If a render could exceed the ~5 min limit of one bash call, run it in the background and poll:
```bash
nohup python3 <skill_dir>/scripts/make_short.py /tmp/story.json > /tmp/render.log 2>&1 &
tail -3 /tmp/render.log
```

## 5. Check, then finish
```bash
ffprobe -v error -show_entries format=duration -of csv=p=0 /mnt/session/outputs/*.mp4
```
Keep exactly one MP4 in `/mnt/session/outputs/`. In your final message give the title, the script
(the narration lines) and the length.

## Rules
- Original stories and characters only: don't recreate a real creator's characters, branding or
  catchphrases, and don't depict real, identifiable people.
- The prompt is the brief. If it asks for something outside the action/setting list, tell the story
  with the closest available ones and mention the substitution.
