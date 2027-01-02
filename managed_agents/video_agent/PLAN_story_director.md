# Plan: Claude picks characters and scenes for `--story`

## Objective
`./make-short --story any-story.txt` turns a voiceover text into a finished documentary script with no
hand editing: Claude picks the relevant RicksClips characters (reusing the cast library first), the
set, camera, action, props, mood and faces for every line. Real people are kept generic (user decision,
2027-01-02): the kit's "Famous figures" sheet (sheet 04) is never offered and is rejected by `--check`.

## Steps
1. `cards.mjs --list` adds `catalog` (every kit character with label and sheet theme, sheet 04
   left out) and `real` (the sheet 04 names); `kit_problems` rejects a real-person puppet.
   Verify: `test_cards` — catalog has no Einstein, `cast:einstein` fails `--check` with a clear message.
2. `story_director.py`: `director_schema`, `direct_story(client, script, cast_lib, kit)` returning the
   script with visuals plus the new cast looks; one retry with validator errors; spoken lines,
   pauses and delivery notes are never changed by Claude. `save_cast` writes new cast files
   (never overwrites).
   Verify: `tests/test_story_director.py` with a mocked client — merge keeps lines, retry sends the
   errors, wrong beat count is an error, refusal exits, save_cast doesn't overwrite.
3. `story_short.py --story` runs the director (needs Anthropic credentials); `--no-direct` keeps the
   plain sets. Verify: `test_story_short` — director called, `--no-direct` skips it.
4. Docs (README, SKILL.md), full suite, ruff, 3.9 check on `make_short.py`.
   Verify: commands and output in the report.

## Assumptions
- Only kit characters (cards) from the cast library are offered, so a story never mixes drawn cards
  with the old procedural figures.
- Model `claude-opus-5-5`, effort medium, structured output, server-side fallback (same as `write_story`).
- No real Claude call without the user's approval (costs a few cents per story); tests mock the client.
- New characters are saved to `skills/story-shorts/cast/` so later stories reuse them.

## Results
Verified 2027-01-02:
- Step 1: `test_cards` 8 OK — catalog = 140 characters with label + theme, no sheet 04; `cast:einstein`
  and `cast:sheet04/tesla` fail `--check` ("real person ... kept generic").
- Step 2: `tests/test_story_director.py` 10 OK (mocked client; one test against the real kit + cast
  library: directions pass `validate`, schema offers 140 characters and no sheet 04).
- Step 3: `test_story_short` 10 OK — `--story` sends the 22 imported lines to the director and saves
  new characters; `--no-direct` never calls Claude; a missing kit exits before any Claude call.
- Step 4: full suite `unittest discover` → 132 OK; `ruff check .` clean; `ruff format --check .` 37 files
  formatted; `make_short.py` parses as Python 3.9. README + SKILL.md updated.
- Prompt size with the real kit: ~6.5K input tokens for story.txt.

Not verified: a real Claude call (needs the user's approval; costs about $0.10-0.25), so the quality
of Claude's choices and a render of a directed story are not yet checked.

Follow-up 2027-01-02 (real run, directed in-session because no Anthropic API credentials exist):
- Directions (written by Claude in the Claude Code session, same catalog/rules) passed `merge` +
  `validate` + `kit_problems`; new character `listener` (built from parts) saved to the cast library.
- ElevenLabs render failed: 401 "API key is missing the permission text_to_speech" (nothing billed).
- Render found a bug: a built character with a hat and no hair crashed the kit at draw time after
  `--check` passed. Fixed test-first: default hair under a hat (`test_hat_without_hair_draws`), kit
  draw errors name the character, and `--check` now draws one probe card per character
  (`test_probe_draws_each_character_and_reports_failures`, `test_kit_problems_runs_the_probe_when_names_are_fine`).
- Suite 135 OK; ruff clean; full directed story rendered with Piper: 79.1 s 1080x1920 H.264 + AAC.
