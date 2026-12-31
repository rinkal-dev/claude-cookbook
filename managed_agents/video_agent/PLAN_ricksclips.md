# Plan: RicksClips on Managed Agents

## Objective
Run the RicksClips V1.1 skill (kit, character packs and projects moved into `ricksclips/` here on 2026-12-31, so everything is in one folder)
as a Managed Agent: a lead agent plus its 16 crew agents, with every tool running on this Mac
(self-hosted sandbox), so Blender, three.js, ffmpeg, sounds and the character images work unchanged.
`ricksclips/` is git-ignored (729 MB).

## Steps
1. `register_skills.py`: add `--skills-dir`, `--config`, `--exclude`; check the Skills API limits
   (under 30 MB uncompressed, SKILL.md name ≤64 chars and description ≤1024) before uploading.
   - Verify: unit tests; a dry run on the full RicksClips folder reports it is too big (64 MB).
2. Dry run with images and media excluded (they stay on the Mac and are read from the master folder).
   - Verify: the dry run reports under 30 MB and lists the file count.
3. `ricks_config.json` + `setup_crew.py`: a self-hosted environment, 16 crew agents built from
   `agents/*.md` (name, description, tool mapping), and a lead agent with `multiagent_20261001`
   (roster = the 16 + self, workflows on, inline agents off).
   - Verify: `setup_crew.py --dry-run` prints 18 payloads; unit tests on the md parsing and tool mapping.
4. `crew_worker.py`: runs `EnvironmentWorker` on the Mac with workdir = `ricksclips/`.
   - Verify: imports and argument checks run offline; real polling needs the environment key.
5. `crew_film.py start|reply|status`: start a film, stop at each gate, reply with OK or notes;
   a budget is required for every session.
   - Verify: unit tests with a mocked client.
6. ruff and the full test suite.

## Assumptions
- Self-hosted on this Mac (not cloud): the kit needs Blender, local sounds and the ElevenLabs key.
- All agents use `claude-opus-5-5` at its default effort; switching mechanical crew to a cheaper
  model is your call.
- Crew system prompts point at `agents/<name>.md` in the uploaded skill instead of copying it, so a
  skill update updates the crew without re-creating them.
- Gates come from the skill and `ricksclips/AGENTS.md`; the lead stops and ends its turn at each one.

## Open
- Real upload, agent creation and a test film need `ant auth login` and your OK to spend.
- The worker needs an environment key from the Console (`ANTHROPIC_ENVIRONMENT_KEY`).
- SFX and music folders are still placeholders in the skill.

## Results (2026-12-31)
1. Done. Dry run on the full folder: 582 files, 64.6 MB, "WOULD BE REJECTED: over the 30 MB limit".
2. Done. With `skill_exclude` (png, jpg, mp4, mp3, wav, log): 513 files, 10.3 MB, no problems.
3. Done. `setup_crew.py --dry-run`: 16 crew agents (2 without write/edit, 1 without edit, as in
   their files) and the lead with the roster, self, workflows on, inline agents off.
4. Done. Without the key it exits with "Set ANTHROPIC_ENVIRONMENT_KEY ...". Polling not run.
5. Done. Start, budget and status are covered by tests with a mocked client.
6. 36/36 tests OK (after the move); ruff check and format clean.
Not verified: any real API call (upload, agent creation, worker polling, a film). Credentials and
your approval to spend are needed.

7. Moved the whole old `video-agent` folder into `ricksclips/`, keeping its layout (the render scripts find
   the kit as `projects/../../RicksClips_V1.1_1_skill`). Config paths are now relative to this folder.
