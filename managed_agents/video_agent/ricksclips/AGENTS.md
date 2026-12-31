# Default Production Workflow (All Projects)

Follow this **6-gate, chunked workflow** as the default for ALL YouTube Short projects in this workspace (starting with `projects/1904-marathon/`). **STOP at every gate and wait for the user's explicit OK before moving forward.**

## Default Ownership (Flexible Per Project)
- **Usually User:** Idea, script/beats, voiceover narration WAV, and final captions (added in editor) — though the user may hand off script or VO drafts on certain episodes.
- **Usually Agent:** Keyframes, chunked animation, lighting, SFX, and background music — though the user may take over SFX, music, or cleanup if desired.
- **Deliverables:** Export **clean textless video** (no burned-in captions/titles unless requested) + **separate SFX and music stems** when requested so audio can be swapped without re-rendering frames.

## 6-Gate Workflow
Aim for **1 batched fix pass per gate**; extra polish only when explicitly requested.

1. **Gate 0 — Lock Inputs (Zero renders):**
   Confirm project folder, locked narration WAV (`30 fps` + exact frame count), script/beat map, chunk boundaries, and hero character/outfit specs (using verified keys from `templates/vector2d_characters/code/`).
2. **Gate 1 — Major Beat Keyframes + Base Lighting (Stills only):**
   Render static keyframes for major beats (opening, twist/table, collapse, ending, plus hero beats) with draft/base lighting so the user can check framing, hats, expressions, and readability.
3. **Gate 2 — Chunked Greybox Animatic (Pacing & Cameras):**
   Build camera/blocking animatics in **2–4 chunks** synced to the locked VO. If one chunk needs work, fix that chunk first rather than rebuilding everything.
4. **Gate 3 — Final Lighting & Look Lock (One micro-pass):**
   Lock final lighting, contrast, and color across approved chunks before heavy final rendering.
5. **Gate 4 — Chunked Final Render + Audio/SFX/Music:**
   Render approved chunks with the locked look, add SFX + background music (export stems separately when helpful), and deliver a clean textless master synced to the VO.
6. **Gate 5 — Surgical Patch Only (If needed):**
   Re-render only a specifically flagged shot/chunk and re-stitch.

## Global Baselines
- **No debug labels / beat codes** on rendered frames unless the user explicitly asks for a proof sheet.
- Keep the locked master voiceover untouched (`30 fps`, exact frame count preserved across all chunks).
- Never render frames or alter locked character templates without passing the relevant gate.
