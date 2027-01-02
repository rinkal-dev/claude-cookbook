# Design: RicksClips characters, cinematic voice and long documentary stories in `make-short`

Date: 2027-01-02. Status: draft, waiting for approval.

## Intent and why

The user makes many story videos. The current `make-short` output is "not up to the mark":
the Piper voice is robotic, stories are capped short, and the characters (a procedural egg-head)
are not good enough. The user wants the RicksClips look: the kit's 2D vector characters, with
emotions that land on surprises and twists, and a deep, natural, cinematic narrator.

First story to ship: `story.txt`, "The Spy Device That Had No Battery" (22 spoken lines, 177 words,
6.2 s of written pauses, a mood per section; labelled "about 65 s").

Because there will be many stories, the chosen approach keeps one command per story
(approach B below), reusing the RicksClips character code rather than the RicksClips
6-gate film pipeline.

## Goals

1. Characters are the RicksClips vector2d characters, drawn by the kit's own code, with faces that
   change with the story (surprise, suspicion, fear, wonder), blinks, and lip-sync when a
   character speaks.
2. Voice: ElevenLabs, a deep cinematic narrator chosen by the user from samples, delivery per line
   following the story's directions, exact written pauses as real silence.
3. Long stories: documentary narrations of at least 65 s (limits raised, see below).
4. `story.txt`-style voiceover scripts (section headers with mood, `[Pause: x sec]` markers,
   quoted lines) can be turned into a renderable story.
5. One command renders a story, as today.

## Non-goals

- The RicksClips 6-gate workflow (approach C) is not rebuilt here.
- No per-film hand-built sets; sets and props are a shared library that grows.
- No changes to the RicksClips package (`ricksclips/`): read only, never reformatted.
- The Blender engine keeps its current procedural character in this phase (cards in Blender are a
  later step).
- No new voice providers besides ElevenLabs (Piper stays as the offline fallback).

## Anti-goals (a failure even if it technically works)

- An overacted, advertisement or newsreader voice; the user asked for subtle, believable emotion.
- Written pauses shortened or skipped.
- A character whose look changes between shots or stories.
- Faces that stay blank on the reveal lines ("The Thing", "Without a battery").
- Edits inside the locked RicksClips character package.

## Constraints

- Python renderer stays Python 3.9-compatible (`make_short.py`); Remotion (three.js) renders.
- ElevenLabs is billed per character: get the user's OK before the voice audition and before
  the first full narration (about 600 and about 1,500 characters).
- Claude-written steps need Anthropic credentials, which this machine does not have yet.
- Never commit; never read `.env` (the key is loaded by the program, not by us).
- Proven in a spike today: a plain Node script can import `threejs_film/puppets.mjs` with the
  character package and draw SVG cards for `cast:<name>` characters with any face
  (`jawdrop`, `sus`, `starstruck`, `terrified`, ...) and viseme mouths (`O`, ...). 142 of the 150
  cast load by unique name.
- Known limits of the kit (from its README): cast characters are drawn in the front view only;
  there is no leg walk cycle; a blink on a meme face keeps the meme face.

## Approaches considered

- **A. Cut characters out of the reference pictures.** Fast, but only 13 characters, frozen faces, no
  lip-sync. Rejected: does not fix "character not good enough".
- **B. Draw the cards with the RicksClips code inside `make-short` (chosen).** Same characters and
  faces as RicksClips, one command per story, scales to many stories. Gap vs C: shared sets,
  automatic camera.
- **C. The RicksClips film pipeline itself.** Closest per-film quality, but hours and six approvals
  per film. The user accepted B, with C kept for flagship films if B is not good enough.

## Design

### 1. Cast entries point at RicksClips characters
`skills/story-shorts/cast/<name>.json` gains a RicksClips character, either a cast-sheet name or a
build from kit parts:

```json
{"name": "ambassador", "description": "US ambassador in Moscow, 1945",
 "puppet": "cast:mechanic"}
{"name": "ambassador", "description": "...",
 "build": {"outfit": "threePiece", "hair": "<hair_lib key>", "size": "standard"}}
```

`build` is passed to `castkit.buildChar` (outfit, outfitPal, hair, size, face gear and hat keys from
the kit's libraries). The existing `shirt/hair/body/height` fields stay for the Blender engine.
Cast for this story (the user accepted the idea; exact picks are the builder's, shown to the user
as stills before the full render): the ambassador (a built suit character; `business` is a stock
trader shouting "SELL!!", so not him), the Soviet schoolchildren (`backpack`, `scout`), the security
technician (`mechanic` or `scientist`). The narrator is off screen.

### 2. Card renderer (Node, new)
A script in the skill, e.g. `scripts/cards.mjs`, takes the timeline and writes one SVG per unique
character state (view, face, mouth, blink, pose), using `puppets.mjs` `svgFor` / `stateKey` with the
package injected as `film.js` does. The RicksClips folder path is one setting (env var, default
`video_agent/ricksclips/.../templates`). Remotion shows each state as a textured card standing on
the set floor, turned to the camera about the vertical axis (RicksClips does the same).

### 3. Faces, poses and lip-sync per frame
- Each beat gets an optional per-character `face` (a kit face name). Without it, a mapping from the
  beat's action and mood picks one, e.g. shock → `jawdrop`, suspense → `sus`, wonder → `starstruck`,
  fear → `terrified`, calm → the character's own face.
- The speaker's mouth cycles kit visemes during each word's timing (as the current lip-sync does);
  the narrator moves no mouth.
- Blinks every few seconds on the standard face.
- Actions map to kit poses (point → `point_out`, celebrate → `cheer`, think → `finger_up`,
  shock → `flinch`, ...). Walk and run slide and bob the card (no leg cycle in the kit).

### 4. Voice
- ElevenLabs with an expressive model; each line carries a short delivery note derived from its
  section mood (quiet and mysterious, curious, suspenseful, fascinated, slow with wonder), kept
  subtle per the user's directions.
- Written pauses are inserted as exact silence after the line, never left to the voice model.
- Voice choice: a paid audition of the same two lines in three deep narrator voices from the
  user's ElevenLabs library; the user picks; the voice id is saved as the story or default voice.
- Model, tag style and stability settings are chosen by the builder from that audition.

### 5. Story format and limits
- Beat fields added: `pause_after` (seconds of silence after the line), `delivery` (voice note),
  per-character `face`.
- Limits raised to about 180 s: up to 60 beats and 600 words (line limit stays 22 words).
- `story.txt` import: a deterministic parser reads section headers (time range, mood), quoted lines
  and `[Pause: x sec | note]` markers into beats with `line`, `pause_after`, `delivery`. Visual
  fields (setting, action, who, props, faces) are then filled by Claude when credentials exist, or
  by hand. For this first story the visual fields are written by hand.

### 6. New library pieces for this story
A wood-carved Great Seal eagle prop, radio-wave rings coming from it, an office setting, and a
hidden-device reveal shot. They join the shared library for later stories.

## What the user decided

- Approach B; C is acceptable later for flagship films.
- Use the RicksClips characters (the kit, not the reference pictures).
- ElevenLabs key is in `.env`; deep, natural, cinematic voice with these delivery directions (pasted by
  the user, verbatim):
  - Start quietly and mysteriously. Build curiosity with a conversational tone. Slow down before
    important revelations. Use natural pauses after short dramatic sentences. Sound genuinely
    fascinated when explaining the technology. Become more suspenseful during the discovery.
    Deliver the final lines slowly, with a sense of wonder.
  - Do not sound like a newsreader, advertisement or robotic AI voice. Do not overact. Keep the
    emotions subtle, believable and intelligent. Preserve all written pauses and dramatic emphasis.

## Calls made during the builder check (the user can overrule)

- **Section time ranges are labels, not targets.** The parser keeps each section's mood; the video
  runs as long as the chosen voice needs (likely 70-85 s). The final check reports each section's
  actual length next to its label.
- **Pause meaning.** `[Pause: 0.8 sec]` = the audible gap between the two lines is 0.8 s: the silence
  at the start and end of each voice clip is trimmed, then exactly the written pause is added.
  Lines with no written pause get a short natural gap (0.3 s). Check tolerance: one frame (33 ms).
- **Claude filling visuals for imported scripts is deferred.** This phase builds the parser and
  writes the visuals of this story by hand; the Claude step (and whether its "no real, identifiable
  people" rule is relaxed for true stories) waits until credentials exist, as a separate decision.
  Real people in a story appear only as generic kit characters, never as likenesses.

## Left to the builder

- Exact cast picks and kit part keys (shown to the user as stills).
- Face and pose mapping tables, blink timing, card size and lighting.
- ElevenLabs model and settings, within the audition the user approves.
- Whether SVG cards load directly as textures in Remotion or are rasterized first.
- Remotion structure and tests.

## Verification

- Unit tests: story.txt parser (lines, pauses, moods), limits, cast entries with `puppet`/`build`,
  face mapping, pause insertion in the narration timing.
- Card renderer: cards for every cast member, face and viseme render without warnings.
- Stills of the cast in their key faces shown to the user before the full render.
- Voice audition approved by the user, then a full render of `story.txt`, watched frame by frame
  at the reveals ("Without a battery", "The Thing") and checked for exact pause lengths.
