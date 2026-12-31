# Reference Video Analysis (Hits vs. Flops) & Isolated 6-Gate Plan

**Shared Reference Pool:** `c:\Users\ushas\Downloads\WTFiction\projects\references\` (reusable across ALL videos/episodes — renamed from `1904-marathon-ref-pass` with zero duplicates)
**Isolation Status:** Strictly **READ-ONLY** on `RicksClips_V1.1_1_skill/`, `RicksClips_V1.1_2_character_views/`, `RicksClips_V1.1_3_character_sheets/`, `Music/`, `SFX/`, and all existing episode files/outputs inside `projects/1904-marathon/`. Zero prior files were modified, moved, or overwritten.
**Reusable Preset Template:** `projects/references/LOOK_PRESET_TEMPLATE.json` (copy episode-specific overrides to `projects/1904-marathon/LOOK_PRESET.json` at Gate 3 once approved).
**Render Status:** **STOPPED before rendering** (zero frames or videos rendered in this pass).

---

## 1. Objective Metrics Summary (12 Downloaded Reference Clips)

All 12 videos (`2` flops + `10` hits) were downloaded from `@refs` (`1R18LcUghNFJGjy63Dt5pz_9KdbpL_G4W`) into `refs/flop/` and `refs/Hit/`, sampled at 12 evenly spaced frames each (`ref_metrics.json`), and inspected visually via 4×3 contact sheets in `sheets/`.

| Bucket | Video | Dur (s) | Y′ mean | p1 (blacks) | Contrast (p95−p5) | Sat mean | Sat p90 | Vig | Edge density | Shadow (B−R) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **FLOP** | `The_Soldier_Who_Fought_for_29_Years` | 74.2 | 0.404 | 0.034 | 0.665 | 0.477 | — | 0.433 | 0.095 | −0.061 |
| **FLOP** | `The_Toilet_That_Sank_a_Submarine` | 71.2 | 0.379 | 0.066 | 0.649 | 0.612 | — | 1.026 | 0.130 | +0.173 |
| **FLOP MEAN (n=2)** | — | **72.7** | **0.391** | **0.050** | **0.657** | **0.545** | **0.854** | **0.729** | **0.112** | **+0.056** |
| **HIT** | `The_Instinct_That_Makes_You_Crash` | 59.4 | 0.410 | 0.123 | 0.616 | 0.291 | — | 0.727 | 0.114 | −0.022 |
| **HIT** | `The_Match_That_Saved_Him_From_the_Mann_Gulch_Fire` | 78.2 | 0.374 | 0.090 | 0.499 | 0.438 | — | 0.826 | 0.146 | −0.083 |
| **HIT** | `The_Spike_Effect` | 60.2 | 0.417 | 0.065 | 0.715 | 0.322 | — | 0.792 | 0.161 | +0.025 |
| **HIT** | `The_Strangest_Tree_of_World_War_I` | 66.7 | 0.459 | 0.040 | 0.807 | 0.406 | — | 0.830 | 0.124 | −0.040 |
| **HIT** | `This_Tree_Hates_You` | 68.1 | 0.470 | 0.118 | 0.587 | 0.544 | — | 0.742 | 0.107 | +0.135 |
| **HIT** | `Why_Are_Train_Wheels_Conical_` | 78.1 | 0.347 | 0.028 | 0.660 | 0.498 | — | 1.198 | 0.102 | +0.022 |
| **HIT** | `Why_Drivers_Started_Filming_The_Road` | 62.2 | 0.408 | 0.031 | 0.687 | 0.440 | — | 0.662 | 0.188 | +0.070 |
| **HIT** | `Why_He_Drilled_a_Hole_In_The_Train` | 65.7 | 0.362 | 0.060 | 0.553 | 0.404 | — | 0.827 | 0.181 | −0.024 |
| **HIT** | `Why_He_Stopped_the_Manhole_Rescue` | 70.5 | 0.397 | 0.043 | 0.750 | 0.462 | — | 1.365 | 0.173 | −0.068 |
| **HIT** | `Why_Perfect_Railroads_Don_t_Work` | 65.2 | 0.447 | 0.119 | 0.622 | 0.481 | — | 0.897 | 0.143 | −0.077 |
| **HIT MEAN (n=10)** | — | **67.4** | **0.409** | **0.072** | **0.650** | **0.429** | **0.731** | **0.887** | **0.144** | **−0.006** |

**Key quantitative gaps (Hits vs. Flops):**
- **Saturation is ~21% calmer in Hits** (`0.429` vs `0.545`, p90 `0.731` vs `0.854`): neon/over-saturated worlds fight the 2D faces.
- **Detail / edge density is +28% higher in Hits** (`0.144` vs `0.112`): real surface grain, wood planks, gravel, bark, and grass blades replace smooth flat primitives.
- **Black floor is softer/higher in Hits** (`p1 = 0.072` vs `0.050`): shadows stay readable, never crushed to dead black.
- **Hits stay slightly brighter overall** (`Y′ = 0.409` vs `0.391`) and tighter in pacing (`67.4 s` mean vs `72.7 s`).

---

## 2. Visual Findings: What Worked vs. What Failed

### What Failed (The 2 Flops)
- **`The_Soldier_Who_Fought_for_29_Years` (flat / primitive look — closest warning to our draft Gate 1):**
  - Untextured flat green blobs, matte cylinder trunks, uniform flat desks/walls, and dull mid-tone value separation where white faces barely pop.
  - Very heavy dark vignette on some shots (`0.433`), awkward split-screen (`40.3 s`), and heavy motion-blurred empty pan (`46.6 s`).
- **`The_Toilet_That_Sank_a_Submarine` (visual clutter, neon saturation & bad framing):**
  - Extreme saturation (`0.612`) with glaring blue/cyan underwater lights and harsh amber interiors overpowering the characters.
  - Busy riveted walls and perforated metal deck grates competing directly behind 2D faces (`26.5 s`, `32.6 s`, `38.7 s`).
  - Cramped framing with heads clipped off the top edge (`14.3 s`, `38.7 s`) and distorted low floor angles.

### What Worked (The 10 Hits)
- **Tactile, grounded worlds behind calm surfaces:** Real road grain/pebbles (`Instinct`, `Drivers`, `Perfect Railroads`), wood plank seams (`Train Wheels`, `Hole in Train`), layered bark & leaf clusters (`Instinct`, `This Tree Hates You`), and grass tufts — never bare boxes or smooth spheres on sticks.
- **Clean directional key light + readable wrap shadows:** Long hard ground shadows anchoring feet and props (`Instinct 6.9s`, `WWI Tree 24.8s/64.7s`, `Perfect Railroads 52.1s`), with soft bounce keeping white faces bright and never muddy or crushed.
- **Layered sky & aerial haze:** Pale warm horizon gradients fading into deeper blue skies with soft cumulus clouds and gentle distant haze separating foreground action from hills/buildings.
- **Restrained rim/HDRI glints on hero props only:** Clearcoat paint and subtle sky/window edge highlights on vehicles and hero metal/glass (`Instinct`, `Drivers`, `Spike`, `Train Wheels`, `Hole in Train`) — never everywhere at once.
- **Clear unobstructed staging & scale shifts:** Strong world-led establishing wides, focused close-up prop inserts, and uncluttered space behind characters' white heads.
- **Direct visual matches for `1904-marathon`:**
  - *KF1 / KF6 Desk & Official:* `Why_Drivers_Started_Filming_The_Road` (`33.8 s` green-blotter desk in front of bright window) + `Why_He_Drilled_a_Hole_In_The_Train` (`24.4 s` top-hat official with warm rim key).
  - *KF2 Dust Road / 14-Finishers Collapse:* `Mann Gulch` (`62.5 s` scorched dusty slope + grounded fallen helmets) + `Why_Perfect_Railroads` (`52.1 s` desert-sun long shadows).
  - *KF3 Fred Lorz Car:* `The_Instinct_That_Makes_You_Crash` / `The_Spike_Effect` (rounded car fenders, clearcoat reflection cap, crisp wheel spokes).
  - *KF4 Hicks Aid Crate / Finish:* `Why_Perfect_Railroads` (`35.4 s` warm 1900s wooden plank stadium/station feel + bowler-hat officials).
  - *KF5 Carvajal Orchard:* `This_Tree_Hates_You` (`2.0 s`, `13.7 s`, `37.0 s` sunlit tree bark, clustered leaves, apples on grass).

---

## 3. Selective, Restrained Realism Strategy (`LOOK_PRESET.json`)

We do **not** push heavy photorealism (which risks clashing with flat 2D faces). Instead, Gate 3 applies `LOOK_PRESET.json` strictly to an **allowlist** of world/prop surfaces with capped environment reflections (`hdri_strength_cap: 0.45`), calmer world saturation (`world_sat_cap: 0.48`), and soft wrap shadows (`shadow_floor_p1: 0.08`):

- **Allowlisted surface upgrades:**
  1. `vintage_touring_car` — beveled hood/fenders, rounded wheel arches, satin clearcoat (`roughness: 0.34`, capped reflection) + soft brass trim glint.
  2. `glass_bottles_and_cup` — strychnine bottle, brandy bottle, tin water cup (subtle specular sheen; crisp opaque skull label untouched).
  3. `gold_medal_and_trophy` — brushed satin gold (`roughness: 0.30`, subtle rim highlight, raised edge bevel; never dark mirror).
  4. `road_and_track_ground` — high-res dirt/cinder grain, subtle pebble bump, softer wagon ruts, shoulder grass tufts.
  5. `wood_desk_crates_and_posts` — plank grain + bump relief + subtle beveled edges catching key light.
  6. `sky_clouds_and_haze` — soft layered cumulus clouds, pale warm horizon gradient, gentle distance haze, and foliage-cluster trees with bark (replacing raw spheres/boxes).
- **Strictly untouched:** Locked `vector2d_characters/` package, all 2D character faces/lines/outfits, crowd silhouettes, `Music/`, `SFX/`, and locked `marathon_1904_master_v1.wav`.

---

## 4. Proposed 6-Gate Plan for `projects/1904-marathon/` (Non-Overwriting Subfolders)

- **Gate 0 — Lock Inputs (Zero renders — READY FOR OK):**
  - Shared refs: `projects/references/` (read-only pool for all episodes).
  - Episode folder: `projects/1904-marathon/` (existing `gate1_keyframes/` and prior files stay untouched and read-only).
  - Locked VO: `marathon_1904_master_v1.wav`, **`30 fps` / `2,508` frames** (`83.615 s`), `255` words, **14-finishers collapse shot pinned at `f0627–f0699`** (`20.90–23.30 s`).
  - Locked hero specs: Organizer (`fat`, `victorianGent`, **`stovepipe`**, `baldTufts`, `walrus`, `monocle`), Fred Lorz (`standard`, bib `11`, `sidePart`, `pencil`), Thomas Hicks (`thin`, bib `20`, `slickBack`, `stubble`), Trainer (`standard`, **`banker`**, `bowler`, `handlebar`, `roundGlasses`), Félix Carvajal (`thin`, `grandad`, `kepi`, `curlyCrop`, `chevron`).
  - 4-chunk Gate 2 split: C1 `f0000–f0714` · C2 `f0714–f1200` · C3 `f1200–f1656` · C4 `f1656–f2508`.
- **Gate 1 — Major Beat Keyframes + Base Lighting (Stills only, 1 batched fix pass):**
  - Render 6 clean, textless, debug-label-free stills into a **new subfolder** `projects/1904-marathon/renders/gate1_fix/` (prior `gate1_keyframes/` untouched!) with all cleanup items baked in:
    - **KF2:** Flatten middle foreground collapsed runner (`lieYaw: 85–90`) so all dropped-out runners rest convincingly flat on the dusty road behind/beside the 14 finishers.
    - **KF3:** Replace Fred Lorz's `laugh` face (removes built-in `"MWAHAHA! HA HA"` comic text) with clean textless `delight` / `troll` / `k:laugh`.
    - **KF5:** Replace invalid `shocked` with `k:shocked` or `jawdrop` on Carvajal, and replace cylindrical cuff scraps with flat soft cloth strips.
    - **World primitives upgrade (all 6 frames):** Replace boxy car/lamp/crate edges with beveled silhouettes, replace bare sphere trees with clustered foliage + bark, add soft cloud sky layers & refined dirt/plank textures (restrained — still draft/base lighting until Gate 3).
- **Gate 2 — Chunked Greybox Animatic (`projects/1904-marathon/renders/gate2_chunks/`):**
  - 4 chunks synced to `marathon_1904_master_v1.wav`; fix only flagged chunks.
- **Gate 3 — Final Lighting & Look Lock (`projects/1904-marathon/LOOK_PRESET.json` + `renders/gate3_look_light/`):**
  - Copy/tailor from `projects/references/LOOK_PRESET_TEMPLATE.json`: restrained HDRI/rim highlights, soft wrap shadows, cool/warm chapter contrast, haze, and subtle vignette across allowlisted surfaces only — characters/crowd/audio untouched.
- **Gate 4 — Chunked Final Render + Audio/SFX/Music Stems (`projects/1904-marathon/renders/gate4_final/`):**
  - Render approved chunks with locked look; deliver clean textless master MP4 synced to `marathon_1904_master_v1.wav` + separate SFX and music stems (leaving `Music/` and `SFX/` untouched until explicitly requested).
- **Gate 5 — Surgical Patch Only (if needed).**

---

## 5. Waiting for Your OK
Confirm if you want to approve **Gate 0 + `projects/references/` analysis & `LOOK_PRESET_TEMPLATE.json` plan** and start the **Gate 1 polishing pass** into `projects/1904-marathon/renders/gate1_fix/`.
