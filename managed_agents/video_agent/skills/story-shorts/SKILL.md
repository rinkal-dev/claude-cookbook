---
name: story-shorts
description: Make narrator-driven story videos — punchy shorts with rapid cuts, or calm documentaries with solid 3D RicksClips characters, long moving shots, mood lighting and subtitles — with voiceover, lip-sync and sound effects, from a prompt or a voiceover text. Use for any request for a story video, animated short, documentary-style explainer, "faceless" short, or narrated animation.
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

**RicksClips characters.** A cast file can point at a RicksClips kit character
instead of a shirt colour: `"puppet": "cast:mechanic"` (any of the kit's 150 cast), or build one from
kit parts: `"build": {"form": "standard", "outfit": "threePiece", "hair": "sidePart", "stache":
"pencil"}` (optional `hat`, `beard`, `outfitPal`). These characters blink, lip-sync to the voice and
change face with the `action`; set a face per beat with `"faces": {"<name>": "jawdrop"}` (kit faces
`k:standard k:open k:smirk k:happy k:angry k:sad k:surprised`, or meme faces such as `sus`,
`terrified`, `starstruck`). `--check` rejects unknown characters, parts and faces by name, and the
kit's "Famous figures" (real people are kept generic: pick a character by role).
With the Blender engine (the default for documentaries) each one is a **solid 3D figure**: head and
body are built from the kit's own front and back drawings, arms and legs are 3D, and the face
(expression, blinks, lip-sync) changes every frame. With `--engine three` they are flat cards.

### Documentary mode (longer, calmer stories)
Add `"mode": "documentary"` for a narrated story of up to 60 beats / 600 words: long, slowly
moving shots, dips from black on new shots, mood lighting, full-sentence subtitles.
Extra beat fields: `pause_after` (0–5 s of silence after the line), `delivery` (a voice direction,
sent to ElevenLabs v3 as a tag), `mood` (`neutral mysterious curious suspense wonder`). A beat may
leave out `who` to show only the set and its props (e.g. an `insert` on a `seal`). Extra settings
`office lab`, cameras `insert reveal`, props `seal transmitter bug waves`. A voiceover text in the
`story.txt` format (title, `[0–5 sec | Mood]` sections, quoted lines, `[Pause: 0.8 sec | note]`)
converts with `python3 <skill_dir>/scripts/story_import.py story.txt --out /tmp/story.json`.

**How a documentary is cut (so it never plays like a slideshow).** A shot runs on across lines
while the `setting`, the characters on screen (`who` + `with`) and — when nobody is on screen — the
first prop stay the same, up to 12 s; then it cuts to another angle. The camera keeps moving
through the whole shot (dolly, push-in, crane, orbit), the speaker gestures and the listeners turn
to them. So direct the edit with *what is shown*, not with `camera`:
- to cut, change the setting, the people or the object; to let a moment breathe, keep them the same;
- `camera` only sets the framing of a new shot (`wide` establishes, `push`/`close` for emotion,
  `insert` on an object, `reveal` pulls back from a detail) — on a continuing line it is ignored;
- vary the subject every 2–4 lines: an object insert, then the person, then the two together;
- put the person who speaks in the shot and set `speaker`, so the lip-sync and gestures show.

In short mode, long beats are split into 2–3 camera cuts automatically, so the edit stays fast.
Validate before rendering: `python3 <skill_dir>/scripts/make_short.py /tmp/story.json --check`

## 4. Render
```bash
python3 <skill_dir>/scripts/make_short.py /tmp/story.json
```
Writes `/mnt/session/outputs/<title-slug>.mp4` (H.264 + AAC). Options: `--preview N` renders only the first N
beats; `--stills DIR` writes a cast sheet and one PNG per beat with characters, no video;
`--no-captions` leaves out captions and subtitles; `--engine auto|three|blender` (auto = Blender for
documentaries when it is installed, else the fast three.js engine with flat cards).
A 30 s short renders in a few minutes with three.js. Blender renders about 0.5–1 s per frame at
1080×1920 (a 60 s documentary ≈ 20–40 min): check the story with `--preview 3` first.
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
- The render log prints `engine: blender` or `engine: three`. If a documentary rendered with
  `three` (no Blender installed, e.g. in the cloud sandbox), say in your final message that the
  characters are flat cards and that the 3D version needs Blender.
