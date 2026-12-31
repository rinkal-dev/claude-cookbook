# Reference Face, Body & Expression Study — `char_face_test_v1`

> **Sandbox status:** Isolated test folder (`projects/1904-marathon/char_face_test_v1/`). Delete the entire folder to roll back cleanly. Zero files outside this folder were edited, overwritten, or moved.

## 1. Read-Only Reference Inspection (`projects/references/refs/`)

Inspected 12 timestamped character/face frames extracted into `ref_crops/ref_faces_hits_vs_flops.png` (10 hits vs. 2 flops):

### Borrowed from the 10 Hit Videos
- **Proportions & silhouette (`Railroads`, `Tree Hates You`, `Drivers`, `Mann Gulch`):** Clean ~1 : 1.0–1.15 head-height to torso-height balance — big slightly wide white egg head, compact bean torso, slim uniform dark-ink limbs (`#2a1a1f`), simple hand dots.
- **Hat-brim & eye vertical clearance (`Railroads` bowler, `Instinct` sheriff, `Drivers` desk):** Eyes sit cleanly near midline with generous breathing room between the hat brim edge and the brows/glasses/eyes.
- **Compact, readable features inside the egg head (`Railroads 29.8s`, `Tree Hates You 37.0s`, `WWI Tree 59.0s`):**
  - **Happy/smirk:** Soft curved upward arcs (`happy`) or relaxed half-lids + compact brush smirk or D-mouth with clean upper teeth strip (never pinched `><` colliding with moustaches).
  - **Shock:** Crisp white circular eyes + small pinpoint pupils + compact rounded O-mouth (or tall oval strictly inside the chin contour) + subtle blue glossy sweat drop (`#86ccf2`).
  - **Exhaustion / strain:** Rounded white gritted-teeth box (`WWI Tree`), heavy drooping lids, soft eye bags, minimal blue sweat drops, subtle cool pale tint on beat-specific fatigue.
- **Unified crowd grammar (`Mann Gulch 29.1s`, `Railroads 35.4s`):** Background/supporting characters share the exact same crisp white egg-head palette and ink weight — cohesive storytelling instead of mismatched cartoon stickers.
- **Subtle inner shading:** Soft cool-grey inner rim crescent (`#c9c9ce` / soft blur) gives gentle 3D grounding against lit 3D sets (turned on in sandbox for Lorz, Hicks, Trainer, Carvajal, and Runners; kept off on Organizer baseline to match KF1/KF6 exactly).

### Avoided from the 2 Flop Videos
- **`29 Years` (flop):** Stiff flat grey-green head shading and an awkward asymmetric squint + flat teeth-block grin lacking brow story or tilt.
- **`Sub Toilet` (flop):** Cramped oversized head filling most of the frame with glasses jammed straight up against the helmet brim.

---

## 2. Exact Gate 1 Diagnosis & Sandbox Fixes

| Character | Locked Role / Outfit | Gate 1 Issue | Sandbox v1 Fix |
|---|---|---|---|
| **Organizer** | `victorianGent`, `stovepipe`, `baldTufts`, `walrus`, `monocle` | Already worked well in KF1/KF6 | **Preserved as unchanged baseline** (`k:smug`, `deadInside`, `faceShadow: false`). Added 2 optional subtle office beats (`org_unimpressed`, `org_brow_up`). |
| **Fred Lorz** | `m_lorz` (bib `11`), `sidePart`, `pencil` | `k:laugh` pinched `><` eyes and crowded `pencil` stache against `grinXL` | Clean arched happy eyes + compact D-mouth grin (`lorz_parade_grin`), cheeky smirk, playful wink, caught/sheepish teeth box + sweat. `pencil` stache lifted slightly for clean white lip gap. |
| **Thomas Hicks** | `m_hicks` (bib `20`), `slickBack`, `stubble` | Slapstick `ko` (X+spiral eyes, pink floppy tongue, white bump, stars) | Grounded comedic exhaustion: `hicks_buffering` (tiny pupils, flat lid & mouth), `hicks_glazed`, `hicks_grit` (WWI-Tree teeth box), `hicks_dizzy_soft` (no bump/tongue). |
| **Trainer** | `banker` (white sleeves, red braces, navy tie), `bowler`, `handlebar`, `roundGlasses` | `bowler` brim (`brimY -48`) sliced through top of `roundGlasses` and brows | Raised `cleanBowler` to `brimY -64` with proportional dome crown + snug shine streak inside dome. Centered sleek `roundGlasses` at `y=-9, r=20`. Brows, eyes, lenses, and handlebar stay 100% clear. |
| **Félix Carvajal** | `grandad`, `curlyCrop`, `kepi`, `chevron` | `kepi` peak clipped eyes/brows; `jawdrop` chin fell down onto chest (`hy + 176`) | Raised `cleanKepi` to `brimY -66` with slightly tucked peak (`len=28`). Replaced stretched jaw with `carvajal_shock_wide` (small O) and `carvajal_bounded_jawdrop` (stays strictly inside chin contour), plus `startled` & `cheerful`. Shock ticks moved outside curls. |
| **Runners #4 / #7 / #14** | `m_run_a..c` (bibs `4, 7, 14`) | Mismatched meme stickers (green puffed-cheek `sick`, tomato-red `strain`, snot-bubble `tired`, `wail`) | One cohesive white/soft-pale fatigued cast family across 9 beats (stoic grit, sun squint, drained sigh, panting tilt, heavy-lid daze, strained push, dust cough, weary side-glance, peaceful collapsed/beat). |

---

## 3. Deliverables in This Folder
- `01_organizer_baseline.png` — Turnaround + 4 expressions (baseline preserved)
- `02_fred_lorz.png` — Turnaround + 4 clean textless grin/smirk variants
- `03_thomas_hicks.png` — Turnaround + 4 buffering/exhausted/glazed variants
- `04_trainer_banker.png` — Turnaround + 4 clean glasses/bowler-clearance variants
- `05_felix_carvajal.png` — Turnaround + 4 kepi-clearance & bounded shock/jawdrop variants
- `06_runners_sample.png` — 3 sample marathon runners × 3 cohesive fatigue beats
- `07_lineup_before_after.png` — Side-by-side Gate 1 locked library vs. Sandbox v1 reference grammar
- `ref_crops/ref_faces_hits_vs_flops.png` — Extracted 12-frame hit-vs-flop reference sheet
- `sandbox_faces.mjs`, `render_char_sheets.mjs`, `extract_ref_faces.py` — Isolated sandbox scripts

## 4. Technical Note Caught During Inspection
During initial sheet inspection, inline `<svg>` elements on multi-card HTML sheets shared the same global DOM `id` namespace (`g0`, `c0`, `hc0`, etc.), causing Runner/Lorz/Hicks singlets to inherit Organizer's black suit gradient and clip paths. Fixed inside `sandbox_faces.mjs` via per-SVG unique ID prefixing (`scopeSvgIds`), plus `fullPage: true` capture and taller `head`/`bust` viewBoxes so tall hats (`stovepipe`) and bottom captions never clip.

## 5. Isolation Confirmation
Zero changes made to `RicksClips_V1.1_1_skill/`, `RicksClips_V1.1_2_character_views/`, `RicksClips_V1.1_3_character_sheets/`, `Music/`, `SFX/`, `projects/references/`, `projects/1904-marathon/renders/`, `GATE0_LOCK.md`, `marathon_1904_master_v1.wav`, or `cast/sheets/marathon.mjs`. Ready for review before deciding which sandbox choices to adopt (as non-destructive episode overrides) for Gate 2.
