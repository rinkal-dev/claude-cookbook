# 1904 Olympic Marathon — Master Directional Script (v2 Final Lock Draft)

- **Episode Folder:** `projects/1904-marathon/`
- **Locked Master Audio:** `marathon_1904_master_v1.wav` (`48 kHz`, stereo PCM, `83.615 s` / **`2,508` frames @ `30 fps`**)
- **Word Sync Source:** `script.md` + `words.json` (`255` word timestamps; final spoken word `"finish."` ends `83.16 s` / `f2495`, tail breath `f2495–f2508`)
- **Storyboard Reference:** `renders/gate1_v3_full_board/` (`15` stills mapped in `GATE1_V3_BOARD.md`)
- **House Style & Locomotion:** `projects/references/{MASTER_STYLE_PLAYBOOK.md, GLOBAL_LOOK_PRESET.json, LOCOMOTION_SPEC.md, SHARED_ASSET_INDEX.json}`
- **Locked Character Specs:** Organizer (`stovepipe`, monocle, `victorianGent`, flat white baseline on `S01`/`S13`/`S21`/`S22`); Trainer (`banker`, raised `bowler` `brimY: -64`, `roundGlasses`, `handlebar`); Fred Lorz (`bib 11`, clean lifted `pencil`); Thomas Hicks (`bib 20`, `slickBack`, stubble); Félix Carvajal (`kepi` `brimY: -66`, `grandad`, `chevron`).
- **Format Baseline:** Clean textless `9:16` vertical video — **zero** debug labels/beat codes, **zero** burned-in captions. **Diegetic prop text only** (desk ledgers, `MILE 9` signpost, `BRANDY` / `STRYCHNINE` labels, `4TH` judge placard, Olympic record-book pages & gold-medal icons).

> **Status:** Updated from Part 1 + Part 2 (**ZERO frame renders, ZERO scene/rig edits, ZERO changes to read-only folders, `GATE0_LOCK.md`, `marathon_1904_master_v1.wav`, or prior `renders/`**). Waiting for user OK before any visual patches or Gate 2 animatics.

---

## 1. Frame-Budget Audit & Chunk Map (`f0000–f2508` | `2,508` Frames)

Every boundary equals `round(words.json_second * 30)`, contiguous with **zero drift, zero gaps, zero overlaps**:

| Chunk | Shots | Time (`s`) | Frame Span (`@ 30 fps`) | Frames | Locked Anchor |
|---|---|---:|---:|---:|---|
| **C1 — Hook, Heat & Collapse** | `S01`, `S01_olympic`, `S01b`, `S01c`, `S01d`, `S02`–`S07` | `00.00–23.80` | `f0000–f0714` | `714` | `S01` cuts on `"signed off"` (`f0033`); collapse pinned **`f0627–f0699`** |
| **C2 — Fred Lorz & The Turn** | `S08`–`S13` | `23.80–40.00` | `f0714–f1200` | `486` | Tight car-hop `S09`; plug pull `S12`; desk turn `S13` |
| **C3 — Thomas Hicks** | `S14`, `S15`, `S15b`, `S16` | `40.00–55.20` | `f1200–f1656` | `456` | Matched green bottle `S15→S15b`; drag across tape `S16` |
| **C4 — Carvajal & Record Book** | `S17`, `S18`, `S18b`, `S19`, `S20`, `S20b`, `S20c`, `S21`, `S22` | `55.20–83.615` | `f1656–f2508` | `852` | Scissors `S19`; nap `S20b`; **`1916 — CANCELLED (WWI)`** hold `f2424–f2459` |
| **TOTAL** | **`30` shots** | **`83.615 s`** | **`f0000–f2508`** | **`2,508`** | Matches `marathon_1904_master_v1.wav` (`2,508` f @ `30 fps`) |

### Shot-by-Shot Frame Ledger (Quick Cross-Check)

| Shot | Set | Start–End (`s`) | Frames | Len (f) | Storyboard Ref |
|---|---|---:|---:|---:|---|
| `S01` | `desk_v4` | `00.00–01.10` | `f0000–f0033` | `33` | `01_desk_opening.png` |
| `S01_olympic` | `stadium_v4` | `01.10–02.74` | `f0033–f0082` | `49` | `02_stadium_wide_start.png` *(high aerial)* |
| `S01b` | `road_v4` (well) | `02.74–03.96` | `f0082–f0119` | `37` | `07_water_well_hero.png` |
| `S01c` | `road_v4` (car) | `03.96–05.46` | `f0119–f0164` | `45` | `09_lorz_car_wide.png` |
| `S01d` | `stadium_v4` (tray) | `05.46–08.34` | `f0164–f0250` | `86` | `13_hicks_strychnine_mix_cu.png` |
| `S02` | `stadium_v4` | `08.34–09.64` | `f0250–f0289` | `39` | `02_stadium_wide_start.png` *(low-rear deduped)* |
| `S03` | `stadium_v4` | `09.64–11.44` | `f0289–f0343` | `54` | `03_starting_line_tension.png` |
| `S04` | `road_v4` | `11.44–14.30` | `f0343–f0429` | `86` | `04_road_wide_aerial.png` |
| `S05` | `road_v4` (well) | `14.30–17.10` | `f0429–f0513` | `84` | `08_well_runner_beat.png` |
| `S06` | `road_v4` | `17.10–20.56` | `f0513–f0617` | `104` | `05_dust_pack_running.png` |
| `S07` | `road_v4` | `20.56–23.80` | `f0617–f0714` | `97` | `06_collapse_14_finishers.png` *(locked `f0627–f0699`)* |
| `S08` | `road_v4` | `23.80–26.24` | `f0714–f0787` | `73` | `road_v4` (`MILE 9` post) |
| `S09` | `road_v4` | `26.24–27.50` | `f0787–f0825` | `38` | `09_lorz_car_wide.png` *(tight car-hop)* |
| `S10` | `road_v4` | `27.50–30.66` | `f0825–f0920` | `95` | `10_lorz_car_closeup.png` |
| `S11` | `stadium_v4` | `30.66–33.12` | `f0920–f0994` | `74` | `stadium_v4` (photo op tape) |
| `S12` | `stadium_v4` | `33.12–36.28` | `f0994–f1088` | `94` | `stadium_v4` (bleacher-side DQ) |
| `S13` | `desk_v4` | `36.28–40.00` | `f1088–f1200` | `112` | `desk_v4` (turn callback) |
| `S14` | `stadium_v4` | `40.00–44.48` | `f1200–f1334` | `134` | `14_hicks_trainer_stadium.png` |
| `S15` | `stadium_v4` (tray) | `44.48–48.28` | `f1334–f1448` | `114` | `13_hicks_strychnine_mix_cu.png` |
| `S15b` | `stadium_v4` (tray) | `48.28–50.56` | `f1448–f1517` | `69` | `13_hicks_strychnine_mix_cu.png` *(macro ECU)* |
| `S16` | `stadium_v4` | `50.56–55.20` | `f1517–f1656` | `139` | `stadium_v4` (ahead-of-tape drag) |
| `S17` | `road_v4` | `55.20–59.44` | `f1656–f1783` | `127` | `road_v4` (circus pullback) |
| `S18` | `orchard_v4` | `59.44–63.54` | `f1783–f1906` | `123` | `11_carvajal_orchard_wide.png` |
| `S18b` | `orchard_v4` | `63.54–65.50` | `f1906–f1965` | `59` | `orchard_v4` (street clothes dash) |
| `S19` | `orchard_v4` | `65.50–68.04` | `f1965–f2041` | `76` | `12_carvajal_scissors_closeup.png` |
| `S20` | `orchard_v4` | `68.04–69.30` | `f2041–f2079` | `38` | `orchard_v4` (bad apples CU) |
| `S20b` | `orchard_v4` | `69.30–70.86` | `f2079–f2126` | `47` | `orchard_v4` (grass nap side) |
| `S20c` | `stadium_v4` | `70.86–73.32` | `f2126–f2200` | `74` | `stadium_v4` (`4TH` finish) |
| `S21` | `desk_v4` | `73.32–78.88` | `f2200–f2366` | `166` | `15_desk_payoff_dusk.png` (open record book) |
| `S22` | `desk_v4` | `78.88–83.615` | `f2366–f2508` | `142` | `15_desk_payoff_dusk.png` (page-flip + `1916` + loop) |

**Consecutive Same-Set Camera Deduplication Audit:**
- **`stadium_v4` (`S01_olympic` vs `S02` vs `S03`):** `S01_olympic` = high aerial 3/4 front-sweeping wide (pavilion + full grounds from above) → *(3 road/tray cuts intervene)* → `S02` = **low track-edge rear-3/4 bleacher-side angle** looking diagonally past cheering spectators toward brick arches → `S03` = **tight eye-level chalk-line cross-track mid-shot** on crouched runners & pistol. Zero repeated framing!
- **`stadium_v4` (`S11` → `S12`):** `S11` = low front-track reverse lead into tape → `S12` = tight oblique bleacher-side 3-shot over `judge_boater` shoulder.
- **`stadium_v4` (`S14` → `S15` → `S15b` → `S16`):** `S14` = eye-level lateral two-shot → `S15` = 45° overhead tray pan left→right → `S15b` = low tabletop macro ECU (same bottle orientation, dramatic elevation/distance jump) → `S16` = low ahead-of-tape reverse track.
- **`road_v4` (`S01b` → `S01c`):** `S01b` = low tight static-creep hero on stone well → `S01c` = fast lateral 3/4 front-left car track.
- **`road_v4` (`S04` → `S05` → `S06` → `S07` → `S08` → `S09` → `S10`):** `S04` = high aerial S-curve glide → `S05` = shoulder eye-level medium on well & runner → `S06` = low front-reverse pack charge (no well) → `S07` = high-to-low side-3/4 ground reveal of dropouts → `S08` = eye-level right-side pan past `MILE 9` post → `S09` = tight low 3/4 running-board car-hop → `S10` = tight front-windshield cockpit MCU (opposite side/distance!).
- **`orchard_v4` (`S18` → `S18b` → `S19` → `S20` → `S20b`):** `S18` = wide right→left orchard glide → `S18b` = medium left→right lateral full-body track → `S19` = tight low-knee opposite-3/4 MCU (scissors) → `S20` = high-angle branch-canopy chest-up CU (apples) → `S20b` = ground-level flat horizontal side shot (grass nap).
- **`desk_v4` (`S21` → `S22`):** `S21` = medium eye-level desk shot tilting down toward open book → `S22` = tight overhead-45° desk-book page-flip close-up rising back to Organizer eyes for the loop.

---

## 2. CHUNK 1 — Hook, St. Louis Heat & Collapse (`00.00–23.80 s` | `f0000–f0714`)

### `S01` — Organizer Desk Signing *(ref `01_desk_opening.png`)*
1. **Timestamp & Duration:** `00.00–01.10 s` (`f0000–f0033`, `33 f` / `1.10 s`) — *"[laugh/scoff] Who signed off"*
2. **Framing & Lens Feel:** Medium shot, eye-level slightly low. **FG:** `weathered_brown_planks` desk, `1904 ST. LOUIS` ledger, green banker's lamp, inkwell/cup, toy car, glass bottle. **MG:** Organizer (`stovepipe`, monocle, `victorianGent`, flat white head baseline). **BG:** Warm paneled study + window showing afternoon sky dome.
3. **Camera Movement (Start → End):** Brisk confident push-in (`+8%` dolly toward ledger & Organizer hand), braking sharply on the stamp slam at `"signed off"` (`0.82–1.10 s`).
4. **Character Movement & Locomotion:** `M.motion` `m:idle` (quick scoff shoulder bounce `0.00–0.42 s`). Right arm raises brass stamp (`0.42 s`) and **slams** it down across `"signed"` (`0.50 s`) → `"off"` (`0.82 s`), revealing crisp `OK!` ink cleanly before cut at `f0033`.
5. **Facial Expressions & Timing Cues:** Starts `k:smug` (locked baseline, `faceShadow: false`) → smug micro-blink right on stamp impact (`0.82 s`).
6. **Lighting / Atmosphere / Props:** Afternoon window key (`<= 0.45` HDRI cap), emerald banker's lamp pool on ledger, crisp AO rings under cup/toy car/bottle/lamp.
7. **Transition Out:** Hard whip-cut right on `"off"` end (`1.10 s` / `f0033`) straight out into the Olympic grounds.

### `S01_olympic` — Olympic Area Sweeping View *(new cold-open beat, ref `02_stadium_wide_start.png` aerial)*
1. **Timestamp & Duration:** `01.10–02.74 s` (`f0033–f0082`, `49 f` / `1.64 s`) — *"on an Olympic marathon with"*
2. **Framing & Lens Feel:** **High sweeping aerial establishing wide** looking down from front-3/4 elevation above Francis Field. **FG:** Flag/bunting gantry rim sweeping past lower frame. **MG:** Full oval terracotta cinder track, packed starting runners, softly desaturated bleacher crowd. **BG:** `mixed_brick_wall` pavilion facade, surrounding 1904 St. Louis grounds, hazed trees, sunlit clouds (`v = 0.39..0.46`).
3. **Camera Movement (Start → End):** Dynamic sweeping diagonal crane-glide (`+12%` forward/left arc), never stalling; picks up momentum into `"with"` (`2.38–2.74 s`).
4. **Character Movement & Locomotion:** Tiny crowd waves (`m:act_cheer` `0.6x` phase-staggered), banners flutter, runners bob energetically on the track (`m:idle` staggered).
5. **Facial Expressions & Timing Cues:** Distant aerial scale — silhouettes/posture read cleanly without individual close-up expression flicker.
6. **Lighting / Atmosphere / Props:** Bright sunlit 3 p.m. Missouri haze (`sat ~0.43`, `p1 >= 0.065`), fine PBR cinder track (zero procedural dots), long crisp pavilion roof shadow sweeping diagonally across oval.
7. **Transition Out:** Hard snap-cut straight onto the lone roadside well on `"one"` (`2.74 s` / `f0082`).

### `S01b` — Flash: One Water Well *(ref `07_water_well_hero.png`)*
1. **Timestamp & Duration:** `02.74–03.96 s` (`f0082–f0119`, `37 f` / `1.22 s`) — *"one water well,"* (+ `0.28 s` beat snap)
2. **Framing & Lens Feel:** Low tight medium-hero shot on the lone stone-and-timber well. **FG:** Pebbles, dry `gravelly_sand` shoulder, dark base AO skirt. **MG:** `rock_wall_13` masonry, coping ring, `weathered_brown_planks` gable roof, forged crank, hanging metal-hooped bucket. **BG:** Empty shimmering dirt course & cumulus clouds (`v = 0.39..0.46`).
3. **Camera Movement (Start → End):** Fast snap push-in (`+7%`) centered straight on the lonely swinging bucket — continuous motion throughout `37 f`.
4. **Character Movement & Locomotion:** Deliberately empty of runners; dry bucket swings `±4°` gently on windlass rope in hot breeze.
5. **Facial Expressions & Timing Cues:** N/A (hero prop flash).
6. **Lighting / Atmosphere / Props:** Harsh diagonal roof shadow on gravel; bright metal glint on bucket rim (`roughnessMap` + `normalMap` only, no dark `metal_plate` diffuse multiply).
7. **Transition Out:** Hard snap-cut on `"a guy"` (`3.96 s` / `f0119`).

### `S01c` — Flash: Guy Who Rode a Car *(ref `09_lorz_car_wide.png`)*
1. **Timestamp & Duration:** `03.96–05.46 s` (`f0119–f0164`, `45 f` / `1.50 s`) — *"a guy who rode a car,"* (+ `0.24 s` breath)
2. **Framing & Lens Feel:** Low 3/4 front-left road tracking shot. **FG:** `gravelly_sand` wheel ruts, kicking tire dust. **MG:** Vintage red clearcoat touring car blasting frame-right → frame-left with Fred Lorz (`bib 11`) grinning/waving from passenger seat. **BG:** Split-rail fence, `leafy_grass`, `bark_brown_02` trees, sunlit clouds.
3. **Camera Movement (Start → End):** Fast lateral tracking match (`~18%` parallax whip) with subtle road bounce jitter.
4. **Character Movement & Locomotion:** Lorz bobs cheerfully over bumps with right arm swept high in parade wave; spoked wheels rotate synced to ground speed.
5. **Facial Expressions & Timing Cues:** `lorz_parade_grin` held crisp across full `45 f` (clean arched eyes, crisp teeth box, zero `><` squish, zero comic text).
6. **Lighting / Atmosphere / Props:** Clearcoat crimson highlight + brushed brass radiator sheen (`roughnessMap` + `normalMap` only), light ochre tire dust wake + tiny radiator steam curl.
7. **Transition Out:** Hard snap-cut on `"and a"` (`5.46 s` / `f0164`).

### `S01d` — Flash: Gold Medalist on Rat Poison *(ref `13_hicks_strychnine_mix_cu.png`)*
1. **Timestamp & Duration:** `05.46–08.34 s` (`f0164–f0250`, `86 f` / `2.88 s`) — *"and a gold medalist running on rat poison?"* (+ `0.54 s` comedic pause)
2. **Framing & Lens Feel:** Overhead-20° macro tabletop close-up. **FG:** Brass tray lip, 3 glossy raw eggs, dark AO rings. **MG:** Mixing tin cup (`x = -0.10`) + brass spoon, amber `BRANDY` bottle, green skull-labeled **`STRYCHNINE`** bottle (fully clear). **BG:** Shallow-blur `mixed_brick_wall` pavilion & track hint.
3. **Camera Movement (Start → End):** Smooth accelerating push-in across tray toward green skull bottle (`"running on"` `6.68 s`), crisp impact lock + `2 px` micro-punch on `"poison?"` (`7.44 s`), drifting barely `1.5%` creep through the `0.54 s` silence.
4. **Character Movement & Locomotion:** Trainer's sleeved forearm dips brass spoon slowly in cup (`5.84–6.68 s`), freezes dead-still right on `"rat"` (`7.12 s`).
5. **Facial Expressions & Timing Cues:** N/A (prop punchline; keeps Trainer's face hidden until `S14`).
6. **Lighting / Atmosphere / Props:** Clearcoat glass highlights on amber + green bottles, bright tin/brass glint (`roughnessMap` + `normalMap` only), soft specular sweep crossing skull icon at `7.12 s`.
7. **Transition Out:** Crisp hard reset cut after `0.54 s` pause on `"In"` (`8.34 s` / `f0250`).

### `S02` — St. Louis Bleacher-Side Reveal *(DEDUPED from `S01_olympic`!)*
1. **Timestamp & Duration:** `08.34–09.64 s` (`f0250–f0289`, `39 f` / `1.30 s`) — *"In St. Louis, organizers"*
2. **Framing & Lens Feel:** **Low track-edge rear-3/4 bleacher angle** (completely distinct from `S01_olympic`'s high aerial front sweep!). **FG:** `weathered_brown_planks` bleacher handrail & softly desaturated spectator shoulders left edge. **MG:** Official organizers gesturing by starting line side, runners gathering across fine PBR terracotta cinder track. **BG:** `mixed_brick_wall` pavilion arches rising tall diagonally across frame right + bright sky clouds.
3. **Camera Movement (Start → End):** Brisk sideways slider track (`+10%` right→left) skimming past cheering spectators to clear the start-line runners.
4. **Character Movement & Locomotion:** Organizers gesture confidently (`m:idle` arm sweep on `"organizers"` `9.38 s`); runners bounce/shake out legs (`m:idle` staggered `mt0 = (i * 0.37) % T`); crowd `m:act_cheer` (`0.6x`).
5. **Facial Expressions & Timing Cues:** Unified white Sandbox v1 runner heads (`run_stoic_grit`, `run_sun_squint`), alert official profile.
6. **Lighting / Atmosphere / Props:** Harsh 3 p.m. afternoon sun cutting through bleacher slats onto track; zero procedural track dots.
7. **Transition Out:** Fast punch-in cut on `"sent"` (`9.64 s` / `f0289`).

### `S03` — Starting Line Gun Launch *(ref `03_starting_line_tension.png`)*
1. **Timestamp & Duration:** `09.64–11.44 s` (`f0289–f0343`, `54 f` / `1.80 s`) — *"sent runners out at 3 p.m."*
2. **Framing & Lens Feel:** **Tight eye-level cross-track chalk-line mid-shot** (distinct angle/distance from both `S01_olympic` and `S02`). **FG:** White starting chalk stripe + crouched shoe edge. **MG:** Hicks (`#20`), Lorz (`#11`), Carvajal (`kepi` + trousers), extras coiled left-to-center; `judge_boater` clearly inside frame right raising starting pistol. **BG:** Recessed brick pavilion arches + muted bleacher crowd.
3. **Camera Movement (Start → End):** Tight creeping forward glide (`+4%` across `9.64–10.72 s`), crisp `3 px` recoil shake (`6 f` settle) right on `"3 p.m."` (`10.72 s`), snappy lateral surge tracking runners exploding off frame left (`10.85–11.44 s`).
4. **Character Movement & Locomotion:** Crouched anticipation (`m:idle` crouch) → explosive launch on `"3 p.m."` (`10.72 s`): `m:run_front/A` + `m:run/A` lean forward firing off tiny cinder heel dust puffs.
5. **Facial Expressions & Timing Cues:** Hicks `run_stoic_grit` → `run_sun_squint` on `"out"` (`10.24 s`); Lorz `lorz_cheeky_smirk` → `lorz_parade_grin` on gun pop (`10.72 s`); Carvajal `carvajal_cheerful`; `judge_boater` crisp focus.
6. **Lighting / Atmosphere / Props:** Raking afternoon sunlight (`<= 8%` warm card tint), crisp white pistol smoke puff billowing upward at `10.72 s`, directional track shadows matching sun vector.
7. **Transition Out:** Motion-carry upward whip cut on `"on"` (`11.44 s` / `f0343`).

### `S04` — Aerial Course & 90-Degree Heat *(ref `04_road_wide_aerial.png`)*
1. **Timestamp & Duration:** `11.44–14.30 s` (`f0343–f0429`, `86 f` / `2.86 s`) — *"on dusty dirt roads in 90-degree heat,"* (+ `0.28 s` quick breath)
2. **Framing & Lens Feel:** High aerial wide sweeping down the Missouri S-curve dirt course. **FG:** `bark_brown_02` canopy edge & split-rail fence. **MG:** `gravelly_sand` road, `leafy_grass` shoulders, tiny staggered runner column stretching forward through heat dust. **BG:** Multi-layered hazed Missouri hills melting into warm sunlit clouds (`v = 0.39..0.46`).
3. **Camera Movement (Start → End):** Continuous sweeping aerial right→left arc + subtle downward tilt (`+4°`), surging slightly tighter on the baked dust ribbon across `"90-degree heat,"` (`12.96–14.02 s`).
4. **Character Movement & Locomotion:** Runners advance continuously along road spline (`m:run/A`, `m:run_front/A`, staggered lanes, `0.88x–1.12x` cadence jitter — zero synced robots).
5. **Facial Expressions & Timing Cues:** Aerial scale — crisp leaning running silhouettes & bib flecks.
6. **Lighting / Atmosphere / Props:** Amber heat-grade bump (`+4%` warmth across `"90-degree heat,"` `12.96–14.02 s`), shimmering ground dust ribbons + faint drifting haze wisps.
7. **Transition Out:** Hard drop-cut on `"convinced"` (`14.30 s` / `f0429`).

### `S05` — No Water Equals Toughness *(ref `08_well_runner_beat.png`)*
1. **Timestamp & Duration:** `14.30–17.10 s` (`f0429–f0513`, `84 f` / `2.80 s`) — *"convinced no water equals toughness."* (+ `0.66 s` pause — earned punchline breath!)
2. **Framing & Lens Feel:** Eye-level shoulder medium shot giving crisp human-to-well scale. **FG:** Gravel apron, pebbles, dark AO skirt. **MG:** `rock_wall_13` stone well (left-center) + exhausted Sandbox v1 runner reaching/leaning beside dry bucket (right-center, clean margin, no spare-bucket clip). **BG:** Baking empty dirt road fading behind into haze & clouds (`v = 0.39..0.46`).
3. **Camera Movement (Start → End):** Continuous brisk-to-slow dolly push-in (`+9%`) homing onto empty bucket & runner's slumped face, easing down to `1.5%` creep through `"toughness."` (`15.92–16.44 s`) + short comedic pause.
4. **Character Movement & Locomotion:** Runner trudges in (`m:walk/C` `0.65x`, `14.30–15.05 s`), braces hand on coping (`15.05 s`), taps empty dry bucket (`"no water"` `14.68–15.52 s`), slumps head down defeated (`"toughness."` `15.92 s`).
5. **Facial Expressions & Timing Cues:** `run_panting_tilt` (`14.30 s`) → `run_weary_glance` inspecting empty bucket (`"water"` `15.20 s`) → `run_drained_sigh` (`"toughness."` `15.92 s`).
6. **Lighting / Atmosphere / Props:** Lifted ambient fill on `rock_wall_13` masonry so stone texture reads cleanly; nudged bucket swings gently away (`15.28 s`).
7. **Transition Out:** Hard whip-cut + rising car rumble on `"Officials"` (`17.10 s` / `f0513`).

### `S06` — Dust Cars & Choking Runners *(ref `05_dust_pack_running.png`)*
1. **Timestamp & Duration:** `17.10–20.56 s` (`f0513–f0617`, `104 f` / `3.46 s`) — *"Officials even drove ahead in cars, choking the runners in dust,"* (+ `0.32 s` breath)
2. **Framing & Lens Feel:** Low front-reverse tracking shot on **clean open road (NO water well!)**. **FG:** Soft feathered dirt dust curls rolling across lens bottom. **MG:** Lead official touring car pulling ahead right-mid throwing thick dust wake into **14 runners across 4 staggered depth lanes** charging toward lens. **BG:** Split-rail fences, `bark_brown_02` trees, hazy golden clouds.
3. **Camera Movement (Start → End):** Fast reverse tracking dolly retreating at matched pack speed (`17.10–20.56 s`), energetic road jostle + brief push swirl when dust engulfs foreground on `"choking"` (`18.94 s`).
4. **Character Movement & Locomotion:** Live continuous **`M.motion`** synced to `v_z` (zero moonwalking!): Tier 1 lead runners `m:run_front/A` (`0.65x`, `rot: +6°..+10°`), Tier 2 mid-pack `m:run_front/C` & `m:walk_front` (`0.70x` hunched shuffle), unique `mt0 = (i * 0.37) % T` offsets, foot-lift AO oval pulse (`1.0 → 0.72` airborne), soft heel dust kickups every plant.
5. **Facial Expressions & Timing Cues:** Varied pack (`run_stoic_grit`, `run_sun_squint`, `run_strained_push`) → front 4 runners snap to **`run_dust_cough`** / `run_panting_tilt` on `"choking"` (`18.94 s`) → mid stragglers shift to `run_heavy_daze` on `"dust,"` (`19.96 s`).
6. **Lighting / Atmosphere / Props:** Diagonal sun casting crisp ground shadows matching trees; soft feathered volumetric-look ochre dust plumes (**zero icosahedrons**) peaking at `18.32–20.24 s`.
7. **Transition Out:** Dust-wipe match cut straight on `"so"` (`20.56 s` / `f0617`).

### `S07` — Collapse: 14 Finishers *(LOCKED `f0627–f0699` | ref `06_collapse_14_finishers.png`)*
1. **Timestamp & Duration:** `20.56–23.80 s` (`f0617–f0714`, `97 f` / `3.24 s`) — *"so **less than half** the field actually made it to the **finish.**"* (**`f0627–f0699` LOCKED `20.90–23.30 s`**) + `0.50 s` beat break
2. **Framing & Lens Feel:** **High-to-low side-3/4 road reveal** (distinct from `S06`'s low front-reverse pack!). **FG:** Unclipped flat settled dropouts along gravel shoulders using locked safe cutout setup (**`view: 'side'`, `pose: 'lie_back'` / `'lie_front'`, `lieYaw: ±86–88`**, soft feathered dirt AO skirts — **NO `act_lie/B`!**). **MG:** 3–4 exhausted survivors trudging off into depth lanes. **BG:** Settling dust haze clearing to reveal empty road into Missouri hills.
3. **Camera Movement (Start → End):** Continuous slow arc-pullback (`~10%` zoom-out + slight tilt up across `20.56–23.80 s`) exposing how many runners are collapsed vs. how few remain standing by `"finish."` (`23.04–23.30 s`).
4. **Character Movement & Locomotion:** Settled flat foreground runners breathe gently (subtle chest scale oscillation `sin(2πt/3.6)`); one shoulder runner finishes stumbling down (`m:fall` → snaps cleanly to unclipped `view: 'side', pose: 'lie_front', lieYaw: 87` with soft dust puff at `21.10 s`); background survivors shuffle onward (`m:walk/C` `0.55x`, delayed head bob).
5. **Facial Expressions & Timing Cues:** Flat foreground dropouts hold `run_collapsed_beat` / `run_drained_sigh`; stumbling runner switches `run_panting_tilt` → `run_collapsed_beat` on landing (`21.34 s`); background stragglers hold `run_heavy_daze` / `run_weary_glance`.
6. **Lighting / Atmosphere / Props:** Dust opacity eases `0.55 → 0.28` so fallen silhouettes + crisp long shadows pop instantly; soft warm rim lifts white egg heads off `gravelly_sand`.
7. **Transition Out:** Hard pace-reset cut after `0.50 s` silence on `"At"` (`23.80 s` / `f0714`).

---

## 3. CHUNK 2 — Fred Lorz & The Turn (`23.80–40.00 s` | `f0714–f1200`)

### `S08` — Mile Nine Cramp *(road_v4 — eye-level right-side pan)*
1. **Timestamp & Duration:** `23.80–26.24 s` (`f0714–f0787`, `73 f` / `2.44 s`) — *"At mile nine, Fred Lorz cramped up,"*
2. **Framing & Lens Feel:** Eye-level side-tracking medium shot framed cleanly against the weathered **`MILE 9`** wooden signpost (left). **FG:** Dry gravel shoulder & skid dust. **MG:** Fred Lorz (`bib 11`, hatless `sidePart` + lifted `pencil`) entering right→left. **BG:** Open dirt course, fence rails, `bark_brown_02` trees, sunlit clouds (`v = 0.39..0.46`).
3. **Camera Movement (Start → End):** Fast lateral lead-pan (`23.80–25.44 s`), sharp damped brake + gentle downward micro-drop (`-4%` tilt + `2%` creep-in) as Lorz locks up on `"cramped up,"` (`25.44–26.14 s`).
4. **Character Movement & Locomotion:** Bouncy `m:run/A` (`23.80–25.35 s`) → sudden hitch-step skid, bends double clutching right hamstring (`m:kneel`/crouch hold right on `"cramped"` `25.44 s`), wobbles leg comically on `"up,"` (`25.76 s`).
5. **Facial Expressions & Timing Cues:** `run_stoic_grit` (`23.80 s`) → wincing `run_strained_push` on `"cramped"` (`25.44 s`) → sly glance off-camera toward oncoming car sound (`lorz_cheeky_smirk` at `26.02 s`).
6. **Lighting / Atmosphere / Props:** Crisp mid-afternoon sun casting `MILE 9` shadow sharply across shoulder; heel skid dust puff right at `25.44 s`.
7. **Transition Out:** Hard whip-cut right on `"hopped"` (`26.24 s` / `f0787`).

### `S09` — Hopping Into the Passing Car *(ref `09_lorz_car_wide.png` — tight car-hop cut!)*
1. **Timestamp & Duration:** `26.24–27.50 s` (`f0787–f0825`, `38 f` / `1.26 s`) — *"hopped into a passing car,"*
2. **Framing & Lens Feel:** **Tight low 3/4 running-board medium shot** (`~20%` tighter than `S01c`!) framing Lorz's launch edge, the red touring car's open passenger door/running board, and wheels grounded on dirt — keeps the 2D card transfer onto the moving vehicle crisp, readable, and glitch-free! **FG:** Wheel ruts + AO decals. **MG:** Red clearcoat car rolling past `MILE 9` edge, Lorz mid-arc landing directly into passenger seat. **BG:** Fence rails, trees, bright sky.
3. **Camera Movement (Start → End):** Snappy right-to-left whip-pan matching car entry (`26.24–26.60 s`), locking tightly alongside the passenger side across touchdown (`26.60–27.50 s`).
4. **Character Movement & Locomotion:** Clean `m:jump` arc on `"hopped"` (`26.24–26.54 s`) transferring seamlessly onto the moving seat parent right on `"car,"` (`27.14 s`), with a damped `±0.03 m` chassis suspension bounce on touchdown. *(Keep cut tight so zero awkward sliding transfer is exposed!)*
5. **Facial Expressions & Timing Cues:** `lorz_cheeky_smirk` (`26.24 s`) → snaps bright to `lorz_parade_grin` on landing (`27.14 s`).
6. **Lighting / Atmosphere / Props:** Clearcoat crimson sheen + bright brass trim (`roughnessMap` + `normalMap` only); spinning spoked wheels + faint tire dust trail.
7. **Transition Out:** Hard punch-in match cut to opposite windshield side on `"and waved"` (`27.50 s` / `f0825`).

### `S10` — Parade Wave & Engine Dies *(ref `10_lorz_car_closeup.png`)*
1. **Timestamp & Duration:** `27.50–30.66 s` (`f0825–f0920`, `95 f` / `3.16 s`) — *"and waved like he was in a parade until the engine died."* (+ `0.46 s` punchline hold)
2. **Framing & Lens Feel:** **Tight cockpit MCU angled back over front brass windshield rail / radiator edge** (distinct distance & axis from `S09`!). **FG:** Brass windshield rim + hood nose. **MG:** Lorz (`bib 11`, clean hatless hair clearance) framed chest-up with **full unclipped waving hand** inside `9:16` frame margins. **BG:** Motion-blurred trees, fence rails, cumulus clouds.
3. **Camera Movement (Start → End):** Smooth matched lateral track (`27.50–29.58 s`), sudden forward-pitch braking lurch (`±5 px` spring settle) on `"engine died."` (`29.58–30.20 s`), tiny `1.5%` creep push during the `0.46 s` pause.
4. **Character Movement & Locomotion:** Casual royal wrist wave (`"waved"` `27.78 s` → `"parade"` `28.74 s`) + bouncy grin bob → abrupt forward whiplash jolt & limp hands when engine stalls (`"died."` `29.84 s`).
5. **Facial Expressions & Timing Cues:** `lorz_parade_grin` (`27.50 s`) → `lorz_playful_wink` on `"parade"` (`28.74 s`) → busted deadpan **`lorz_caught_sheepish`** right on `"died."` (`29.84 s`).
6. **Lighting / Atmosphere / Props:** Crisp brass trim highlight (`roughnessMap` + `normalMap` only); feathered wisps of radiator steam (**NO snowman-ball stack**) escalate from subtle curl (`29.10 s`) to cough-poof cloud rising off hood (`29.84–30.50 s`).
7. **Transition Out:** Hard rhythmic cut straight into stadium finish on `"Then"` (`30.66 s` / `f0920`).

### `S11` — Stadium Photo Op *(stadium_v4 — low front-track reverse lead)*
1. **Timestamp & Duration:** `30.66–33.12 s` (`f0920–f0994`, `74 f` / `2.46 s`) — *"Then he jogged into the stadium for the photo op,"* (+ `0.26 s` breath)
2. **Framing & Lens Feel:** Low front-track medium-wide looking straight down fine PBR terracotta finish stretch. **FG:** Crisp finish ribbon stretched across lane. **MG:** Fresh, barely sweating Lorz (`bib 11`) jogging breezily straight into tape; brick pavilion & cheering bleachers behind. **BG:** Bunting gantry & late-afternoon sky.
3. **Camera Movement (Start → End):** Smooth reverse dolly retreating down track ahead of Lorz (`30.66–32.42 s`), crisp zoom-lock snap right on `"photo op,"` (`32.42–32.86 s`) with tiny camera flash recoil.
4. **Character Movement & Locomotion:** Jaunty breezy `m:run_front/A` (`0.85x`, zero heavy hunch — sharp visual joke vs C1 wrecks!), both arms fling high as tape breaks (`"photo op,"` `32.42 s`). Bleachers bounce `m:act_cheer`.
5. **Facial Expressions & Timing Cues:** `lorz_parade_grin` (`30.66 s`) → flashy `lorz_playful_wink` held for shutter pop on `"op,"` (`32.62 s`).
6. **Lighting / Atmosphere / Props:** Single crisp white camera-flash pop (`+25%` exposure decaying over `4` frames) right on `"op,"` (`32.62 s`); split ribbon flutters outward.
7. **Transition Out:** Hard side-angle cut on `"until"` (`33.12 s` / `f0994`).

### `S12` — Judges Pull the Plug *(stadium_v4 — oblique bleacher-side 3-shot)*
1. **Timestamp & Duration:** `33.12–36.28 s` (`f0994–f1088`, `94 f` / `3.16 s`) — *"until judges pulled the plug on his fake victory lap."* (+ `0.46 s` pause)
2. **Framing & Lens Feel:** **Tight oblique 3-shot over `judge_boater` shoulder from bleacher side** (completely distinct axis & distance from `S11`!). **FG:** Torn finish ribbon flat on cinder track + `judge_boater` pointing forearm. **MG:** Second official waving DQ stop gesture (center-left) + Lorz (`bib 11`, right) caught mid-victory freeze. **BG:** Quietly stunned bleacher crowd + recessed brick arches.
3. **Camera Movement (Start → End):** Brisk tightening dolly-in (`+8%`) straight toward Lorz's shrinking grin across `"pulled the plug"` (`33.76–34.54 s`), smooth subtle drift-pull during `"fake victory lap."` (`34.88–35.82 s`).
4. **Character Movement & Locomotion:** Lorz freezes mid-cheer (`33.44 s`), awkwardly lowers arms one-by-one (`33.76–34.54 s`), shuffles backwards one sheepish step (`m:walk/C` reverse feel `34.88–35.82 s`). `judge_boater` jabs finger toward exit gate on `"plug"` (`34.26 s`).
5. **Facial Expressions & Timing Cues:** Frozen `lorz_parade_grin` for `8 f` (`33.12–33.39 s`) → snaps instantly to **`lorz_caught_sheepish`** on `"judges"` (`33.44 s`) with sweat drop; stern brow on officials.
6. **Lighting / Atmosphere / Props:** Slightly longer late-afternoon track shadows; bleacher cheer subsides sharply into awkward still silence.
7. **Transition Out:** Hard punch-cut back to Organizer's desk on `"Wait,"` (`36.28 s` / `f1088`).

### `S13` — Desk Callback: The Turn *(desk_v4 — tighter angled medium-close)*
1. **Timestamp & Duration:** `36.28–40.00 s` (`f1088–f1200`, `112 f` / `3.72 s`) — *"Wait— if the cheater got kicked out, who actually won?"* (+ `0.54 s` pause)
2. **Framing & Lens Feel:** Angled medium-close desk shot (`~16%` tighter and `8°` off-center vs `S01`). **FG:** Ledger sheet (showing crossed-out `F. LORZ` spot), green banker's lamp, ink bottle. **MG:** Organizer (`stovepipe`, monocle, `victorianGent`, flat white head baseline). **BG:** Afternoon window glow warming toward golden hour.
3. **Camera Movement (Start → End):** Snappy push-stop on `"Wait,"` (`36.28 s`), gentle continuous lateral slide left→right (`+4%` push) across `"kicked out,"` (`37.60–38.20 s`) → tight quizzical creep on `"who actually won?"` (`38.48–39.46 s`).
4. **Character Movement & Locomotion:** `m:idle` crisp comic timing: stops mid-stamp-reach on `"Wait,"` (`36.28 s`), shoves Lorz sheet aside (`37.40 s`), palms shrug slightly upward on `"won?"` (`39.10 s`).
5. **Facial Expressions & Timing Cues:** `org_unimpressed` (`36.28 s`) → sharp eyebrow pop `org_brow_up` on `"Wait,"` (`36.44 s`) → wider quizzical tilt `org_brow_up` on `"won?"` (`39.10 s`).
6. **Lighting / Atmosphere / Props:** `+5%` warmer late-afternoon key than `S01`, banker's lamp warmth catching desk plank grain clearly.
7. **Transition Out:** Hard reveal cut into Francis Field on `"That"` (`40.00 s` / `f1200`).

---

## 4. CHUNK 3 — Thomas Hicks: Eggs, Brandy & Strychnine (`40.00–55.20 s` | `f1200–f1656`)

### `S14` — Thomas Hicks & Buffering Legs *(ref `14_hicks_trainer_stadium.png`)*
1. **Timestamp & Duration:** `40.00–44.48 s` (`f1200–f1334`, `134 f` / `4.48 s`) — *"[chuckle] That handed the lead to Thomas Hicks, whose legs were basically buffering."* (+ `0.48 s` pause)
2. **Framing & Lens Feel:** Eye-level lateral two-shot on fine PBR cinder track (clean unobstructed staging). **FG:** `weathered_brown_planks` aid crate tucked cleanly off lower-right corner (never covering Trainer waistcoat). **MG:** Thomas Hicks (`bib 20`, center-left) wobbling upright + Trainer (`banker`, raised `bowler` `-64`, clear `roundGlasses`, center-right). **BG:** `mixed_brick_wall` pavilion, softly desaturated crowd.
3. **Camera Movement (Start → End):** Continuous slow tracking push-in (`+11%`) favoring Hicks's hitching knees & glazed stare, adding tiny stutter-freeze pulse (`2 f` micro-jerk) right on `"buffering."` (`43.40 s`).
4. **Character Movement & Locomotion:** Hicks runs painful rubber-legged stagger (`m:walk/C` `0.38x`, **visible mid-lift knee freeze stutter** on `"basically buffering."` `42.88–44.00 s`); Trainer strolls comfortably beside him (`m:walk/A` `0.60x`) glancing knowingly.
5. **Facial Expressions & Timing Cues:** Hicks `hicks_glazed` (`40.00 s`) → hollow wide **`hicks_buffering`** on `"Thomas Hicks,"` (`41.28 s`) → wobbly `hicks_dizzy_soft` on `"buffering."` (`43.40 s`). Trainer `trainer_calm` (`40.00 s`) → **`trainer_sly`** on `"lead"` (`40.92 s`).
6. **Lighting / Atmosphere / Props:** Long crisp late-afternoon stadium shadows; `<= 8%` warm tint on 2D cards keeping faces crisp against muted brick.
7. **Transition Out:** Hard punch-in cut straight onto aid tray on `"His"` (`44.48 s` / `f1334`).

### `S15` — Raw Eggs, Brandy & Strychnine Pan *(ref `13_hicks_strychnine_mix_cu.png`)*
1. **Timestamp & Duration:** `44.48–48.28 s` (`f1334–f1448`, `114 f` / `3.80 s`) — *"His trainers kept him moving with raw eggs, brandy, and strychnine—"* (+ `0.36 s` pause)
2. **Framing & Lens Feel:** **Overhead-45° close-up tabletop pan** across brass tray on aid crate. **FG:** 3 glossy raw eggs on saucer + dark AO rings. **MG:** Mixing tin cup (`x = -0.10`, leaving `BRANDY` label 100% readable!), amber `BRANDY` bottle, green skull-labeled **`STRYCHNINE`** bottle (**locked orientation: angled `−18°` front-facing skull label!**). **BG:** Softly blurred pavilion + sunlit track dust.
3. **Camera Movement (Start → End):** Crisp word-synced lateral pan left→right: hold glide over raw eggs (`"raw eggs,"` `45.78–46.44 s`) → swift whip-glide onto amber bottle (`"brandy,"` `46.86–47.12 s`) → snap micro-push stop onto green skull bottle (`"strychnine,"` `47.32–47.92 s`).
4. **Character Movement & Locomotion:** Trainer's sleeved hand enters sequentially: cracks egg into tin cup (`45.80 s`) → quick amber brandy pour (`46.86 s`) → ominous careful drop from green bottle (`47.32–47.85 s`).
5. **Facial Expressions & Timing Cues:** N/A (hero prop pan).
6. **Lighting / Atmosphere / Props:** Clearcoat glass reflections on both bottles + glossy egg shells; bright brass tray/tin glint (`roughnessMap` + `normalMap` only); subtle splash ring inside tin cup on `"brandy,"`.
7. **Transition Out:** Hard punch-zoom elevation drop straight into skull bottle on `"the exact stuff"` (`48.28 s` / `f1448`).

### `S15b` — Rat Poison Skull Label ECU *(matched bottle continuity to `S15`!)*
1. **Timestamp & Duration:** `48.28–50.56 s` (`f1448–f1517`, `69 f` / `2.28 s`) — *"the exact stuff used in rat poison—"* (+ `0.38 s` pause)
2. **Framing & Lens Feel:** **Low tabletop macro ECU** (distinct low elevation & tight scale vs `S15`'s 45° pan!). Green `STRYCHNINE` bottle fills `~65%` frame height — **EXACT matched `−18°` bottle angle & front-facing skull label placement as `S15`!** **FG:** Bottle base AO ring + brass spoon resting still. **MG:** Crisp painted skull-and-crossbones emblem & `STRYCHNINE`. **BG:** Soft darkened pavilion blur keeping emerald glass glowing.
3. **Camera Movement (Start → End):** Continuous slow ominous creep-in (`+8%`) + subtle `2°` Dutch-tilt lean landing right on `"rat poison,"` (`49.64–50.18 s`).
4. **Character Movement & Locomotion:** Pure stillness aside from subtle liquid meniscus wobble inside glass on `"rat"` (`49.64 s`).
5. **Facial Expressions & Timing Cues:** N/A (prop punchline).
6. **Lighting / Atmosphere / Props:** `-10%` background lift with emerald glass rim preserved (`p1 >= 0.065` — zero crushed blacks).
7. **Transition Out:** Hard wide snap-cut back onto track finish straight on `"until"` (`50.56 s` / `f1517`).

### `S16` — Losing Track & Dragged Across Line *(stadium_v4 — low ahead-of-tape reverse track)*
1. **Timestamp & Duration:** `50.56–55.20 s` (`f1517–f1656`, `139 f` / `4.64 s`) — *"until he was losing track of how far the finish was and had to be practically dragged across the line."*
2. **Framing & Lens Feel:** **Low ahead-of-tape reverse tracking shot** looking down fine PBR cinder finish lane (distinct elevation/angle vs `S14`!). **FG:** White chalk finish line + tape poles left/right. **MG:** Hicks (`bib 20`) sagging heavily between Trainer (`banker`, right) and helper official (`left`) propping him under both arms. **BG:** Brick pavilion + stunned bleacher crowd in warm golden light.
3. **Camera Movement (Start → End):** Continuous backward retreat pacing the swaying trio (`50.56–53.88 s`), heavy rolling sway synced to dragging steps (`"practically dragged"` `53.46–54.46 s`), backing just past chalk as Hicks's heels skid across (`"line."` `54.94–55.20 s`).
4. **Character Movement & Locomotion:** Hicks's boots drag/skid limply (`m:walk/C` `0.32x` dead-weight wobble `±8°`, knees buckle slightly on `"losing track"` `51.08–51.64 s`, gazes blindly past visible tape); Trainer & helper pump forward (`m:walk/A` strained `0.65x`), dragging small cinder streak puffs behind Hicks's toes.
5. **Facial Expressions & Timing Cues:** Hicks `hicks_dizzy_soft` (`50.56 s`) → blank squinting `hicks_glazed` (`"how far"` `51.78 s`) → slack `hicks_buffering` / `run_collapsed_beat` across finish (`"dragged"` `53.88 s`). Trainer shifts `trainer_sly` → strained **`trainer_concerned`** (`"dragged"` `53.88 s`).
6. **Lighting / Atmosphere / Props:** Deepening golden afternoon key (`+15%` warmer than `S02`) throwing extra-long trio shadows across track; finish tape lifts gently across Hicks's chest (`54.94 s`).
7. **Transition Out:** Hard whip-pull cut on `"Meanwhile,"` (`55.20 s` / `f1656`).

---

## 5. CHUNK 4 — Félix Carvajal & Record-Book Payoff (`55.20–83.615 s` | `f1656–f2508`)

### `S17` — "Exact Same Circus" Pullback *(road_v4 — high diagonal wide)*
1. **Timestamp & Duration:** `55.20–59.44 s` (`f1656–f1783`, `127 f` / `4.24 s`) — *"Meanwhile, everyone else was fighting the exact same circus—"* (+ `0.44 s` breath)
2. **Framing & Lens Feel:** High diagonal road-side comedy tableau (distinct from `S04` aerial & `S10` cockpit). **FG:** `gravelly_sand` shoulder, discarded straw hat & loose boot. **MG:** Scattered runners surviving absurdly across 3 depth lanes (one coughing hands-on-knees, one waddling crooked, one glaring back at distant dust car). **BG:** Winding Missouri hills, split-rail fences, sunlit cumulus clouds (`v = 0.39..0.46`).
3. **Camera Movement (Start → End):** Continuous sweeping widening pullback (`~16%` zoom-out + slight pan left) unveiling escalating circus chaos straight through `"circus,"` (`58.60–59.00 s`).
4. **Character Movement & Locomotion:** Mixed `M.motion` exhaustion tiers: `m:walk/C` waddle (`0.60x`), `m:walk_front` limping stagger (`0.55x`), coughing `m:idle` hunch, far-lane dust car trailing soft haze plume.
5. **Facial Expressions & Timing Cues:** Varied Sandbox v1 faces (`run_dust_cough`, `run_panting_tilt`, `run_weary_glance`, `run_drained_sigh`) staggered out of sync.
6. **Lighting / Atmosphere / Props:** Warm late-afternoon bounce matching `S16`, gentle breeze swaying fence grass + loose drifting dust.
7. **Transition Out:** Hard brisk cut into the apple orchard on `"including"` (`59.44 s` / `f1783`).

### `S18` — Félix Carvajal Orchard Establish *(ref `11_carvajal_orchard_wide.png`)*
1. **Timestamp & Duration:** `59.44–63.54 s` (`f1783–f1906`, `123 f` / `4.10 s`) — *"including Félix Carvajal, who lost his travel money gambling in New Orleans,"* (+ `0.34 s` pause)
2. **Framing & Lens Feel:** Wide low-to-eye orchard establishing glide. **FG:** `leafy_grass`, scattered red/green apples + crisp AO rings, `weathered_brown_planks` crate. **MG:** Félix Carvajal (`kepi` `-66`, `grandad` shirt, full-length trousers) + `judge_boater` official beneath clustered `bark_brown_02` apple trees. **BG:** Orchard rows receding toward hazy road & clouds.
3. **Camera Movement (Start → End):** Continuous gentle right→left dolly (`~10%` parallax) centering onto Carvajal turning empty trouser pockets inside-out on `"travel money"` (`61.60–62.12 s`).
4. **Character Movement & Locomotion:** Light bouncy trot in (`m:walk/A` `0.85x`, `59.44–60.80 s`), halts facing lens (`60.80 s`), flips empty pockets outward with cheerful shrug (`"lost his travel money"` `61.14–62.12 s`); `judge_boater` blinks slowly watching.
5. **Facial Expressions & Timing Cues:** `carvajal_cheerful` (`59.44 s`) → playful sheepish widen `carvajal_startled` on `"gambling"` (`62.12 s`) → bounces straight back to `carvajal_cheerful` on `"New Orleans,"` (`62.84 s`).
6. **Lighting / Atmosphere / Props:** Dappled sunlit orchard canopy filtering across `leafy_grass`, crisp AO under apples & wooden crate.
7. **Transition Out:** Hard reverse-axis cut right on `"hustled"` (`63.54 s` / `f1906`).

### `S18b` — Hustling in Street Clothes *(orchard_v4 — opposite axis lateral medium)*
1. **Timestamp & Duration:** `63.54–65.50 s` (`f1906–f1965`, `59 f` / `1.96 s`) — *"hustled to the start in street clothes,"* (+ `0.24 s` breath)
2. **Framing & Lens Feel:** **Tighter left→right full-body lateral tracking medium** (flipped axis & closer scale vs `S18`!). Shows long dress trousers, leather street shoes, `grandad` shirt, and `kepi` head-to-toe. **FG:** Grass tufts + crate edge. **MG:** Carvajal hustling eagerly toward `judge_boater`. **BG:** Orchard trunks + sky haze.
3. **Camera Movement (Start → End):** Brisk left→right lateral pan tracking Carvajal's dash (`63.54–64.84 s`), tightening subtly (`+5%`) beside `judge_boater` on `"street clothes,"` (`64.84–65.26 s`).
4. **Character Movement & Locomotion:** Energetic clumsy `m:run/A` (`0.90x`) in heavy shoes (`63.54–64.84 s`), skids eagerly to a proud stop in front of `judge_boater` (`64.84 s`), dusts shirt lapels off.
5. **Facial Expressions & Timing Cues:** Proud `carvajal_cheerful` (`63.54–65.26 s`); `judge_boater` lowers brow peering straight down at trouser cuffs (`"clothes,"` `64.84 s`).
6. **Lighting / Atmosphere / Props:** Clean afternoon sunlight showing full trouser hem contrast against grass; faint grass scuff puff on skid stop.
7. **Transition Out:** Hard cut down onto knees & scissors on `"had his"` (`65.50 s` / `f1965`).

### `S19` — Pants Chopped Into Shorts *(ref `12_carvajal_scissors_closeup.png`)*
1. **Timestamp & Duration:** `65.50–68.04 s` (`f1965–f2041`, `76 f` / `2.54 s`) — *"had his pants chopped into shorts with scissors,"* (+ `0.50 s` earned comedy pause)
2. **Framing & Lens Feel:** **Tight low-knee opposite-3/4 two-shot MCU** framing Carvajal's face, freshly exposed shorts hem, and `judge_boater`'s reaching hand. **FG:** Grounded flat trouser-cuff cloth scraps on `leafy_grass` + soft AO. **MG:** Carvajal (raised `kepi` `brimY: -66`, brows fully clear!) + `judge_boater` gripping gleaming beveled steel scissors **locked directly to his reaching hand** (**zero floating scissors!**). **BG:** Shallow-blur `bark_brown_02` trunk + dappled leaves.
3. **Camera Movement (Start → End):** Snappy `4%` zoom-in punch on `"chopped"` (`66.16 s`) + crisp `3 px` micro-shake (`5 f` settle) on `"scissors,"` (`67.12 s`), subtle `1.5%` creep through short comedic silence.
4. **Character Movement & Locomotion:** Judge Boater reaches right→left (`65.50–66.10 s`) and snaps blades **twice**: *snip 1* on `"chopped"` (`66.16 s`, left cuff drops flat), *snip 2* on `"scissors,"` (`67.12 s`, right cuff drops flat). Carvajal flinches stiffly upward (`+2%` jump) pinching knees together.
5. **Facial Expressions & Timing Cues:** `carvajal_startled` looking down (`"pants"` `65.86 s`) → pops into **`carvajal_bounded_jawdrop`** (strictly inside chin contour + mini shock ticks!) on `"chopped"` (`66.16 s`) → freezes into wide **`carvajal_shock_wide`** through `"scissors,"` (`67.12–67.54 s`).
6. **Lighting / Atmosphere / Props:** Bright steel scissor glint (`roughnessMap` + `normalMap` only, never dark diffuse multiply); crisp soft AO under flat cloth scraps.
7. **Transition Out:** Hard jump-cut right on `"ate"` (`68.04 s` / `f2041`).

### `S20` — Bad Apples *(orchard_v4 — high-angle canopy branch CU)*
1. **Timestamp & Duration:** `68.04–69.30 s` (`f2041–f2079`, `38 f` / `1.26 s`) — *"ate bad apples,"* *[+ chuckle `68.84–69.30 s`]*
2. **Framing & Lens Feel:** **Tight high-angle chest-up CU peering past apple tree branch** (distinct elevation/angle vs `S19`!). **FG:** Apple leaf cluster + crate lip. **MG:** Carvajal (now in chopped shorts + `kepi`) taking huge chomp of bruised red/green apple. **BG:** Sunlit `leafy_grass` below.
3. **Camera Movement (Start → End):** Bouncy brisk push-in (`+6%`) synced right with the narrator's chuckle (`68.84–69.30 s`).
4. **Character Movement & Locomotion:** Big bite chomp (`68.18 s`), quick cheek-puff chew (`68.42 s`), sudden tiny tummy-clutch hunch blink across chuckle (`68.84–69.25 s`).
5. **Facial Expressions & Timing Cues:** `carvajal_cheerful` (`68.04 s`) → quick funny grimace `carvajal_startled` / `run_sun_squint` on `"bad"` (`68.18–68.42 s`) → sheepish grin wobble through chuckle (`68.84–69.30 s`).
6. **Lighting / Atmosphere / Props:** Crisp white/tan apple crumb flecks popping outward on bite (`68.42 s`); dappled canopy rim light.
7. **Transition Out:** Hard snappy cut down to grass level on `"took"` (`69.30 s` / `f2079`).

### `S20b` — Nap on the Grass *(orchard_v4 — ground-level flat side shot)*
1. **Timestamp & Duration:** `69.30–70.86 s` (`f2079–f2126`, `47 f` / `1.56 s`) — *"took a nap on the grass,"* (+ `0.34 s` breath)
2. **Framing & Lens Feel:** **Ground-level flat horizontal side shot** skimming across grass blades (distinct elevation/angle vs `S20`!). **FG:** `leafy_grass` blades, half-eaten bruised apple core, soft dirt/grass AO skirt. **MG:** Carvajal stretched completely flat on his back using locked safe cutout setup (**`view: 'side'`, `pose: 'lie_back'`, `lieYaw: 88`** — unclipped inside card, **NO `act_lie/B`!**), `kepi` tipped lazily over brows, hands folded calmly over belly. **BG:** Sunlit far marathon road with tiny desperate runner bobbing past behind him!
3. **Camera Movement (Start → End):** Gentle continuous lateral grass-skim drift (`+3%` pull right) underscoring peaceful absurdity as background runner struggles past.
4. **Character Movement & Locomotion:** Cozy belly breathing (`sin(2πt/3.6)`), tiny peaceful toe wiggle at `70.18 s`; distant road runner trudges `m:walk/C` (`0.50x`) across background `69.50–70.50 s`.
5. **Facial Expressions & Timing Cues:** Peaceful closed-eye `run_drained_sigh` (zero stress sweat) held calmly across all `47 f`.
6. **Lighting / Atmosphere / Props:** Cool dappled tree shade over Carvajal contrasting bright hot sunlit background road; gentle pollen motes drifting.
7. **Transition Out:** Energetic snap-cut straight to Francis Field finish on `"and still"` (`70.86 s` / `f2126`).

### `S20c` — Somehow Finished Fourth *(stadium_v4 — celebratory medium-wide finish track)*
1. **Timestamp & Duration:** `70.86–73.32 s` (`f2126–f2200`, `74 f` / `2.46 s`) — *"and still somehow finished fourth."* (+ `0.48 s` pause)
2. **Framing & Lens Feel:** Upbeat eye-level medium-wide finish-post shot on fine PBR cinder track. **FG:** Torn finish line area. **MG:** Carvajal (chopped shorts, `kepi`, gleaming grin) cruising effortlessly past finish post + `judge_boater` holding up a **diegetic wooden `4TH` placard** in disbelief. **BG:** Brick pavilion + cheering bleachers in warm golden-hour onset.
3. **Camera Movement (Start → End):** Fast celebratory lead-track right→left (`70.86–72.12 s`), curving briskly into tight hold (`+5%` push) landing on `"finished fourth."` (`72.12–72.84 s`).
4. **Character Movement & Locomotion:** Jaunty energetic `m:run/A` (`0.85x`) → throws arms up into carefree shrug/salute right on `"fourth."` (`72.50 s`). Judge slowly lifts `4TH` placard (`72.12 s`).
5. **Facial Expressions & Timing Cues:** Full radiant **`carvajal_cheerful`** held cleanly straight through `"fourth."` (`70.86–72.84 s`); stunned raised-brow disbelief on judge.
6. **Lighting / Atmosphere / Props:** Golden-hour dusk warmth (`+20%` warmer than `S02`) linking smoothly into `S21` dusk desk.
7. **Transition Out:** Crisp `6`-frame match-dissolve (or hard rhythmic cut on `"And"` `73.32 s` / `f2200`) into the Organizer's dusk desk.

---

### `S21` — Dusk Desk Callback: Opening the Record Book *(ref `15_desk_payoff_dusk.png`)*
1. **Timestamp & Duration:** `73.32–78.88 s` (`f2200–f2366`, `166 f` / `5.56 s`) — *"And the craziest part? Even after all that, Thomas Hicks's three-hour, 28-minute crawl"*
2. **Framing & Lens Feel:** Medium callback framing locked to `S01` desk geometry, window, and lamp position. **FG:** Heavy leather-bound **Olympic Marathon Record Book** resting center desk beside brass/gold medal & trophy (`roughnessMap` + `normalMap` only!), green banker's lamp. **MG:** Organizer (`stovepipe`, monocle, `victorianGent`, flat white head baseline) looking down toward the closed/cracking book. **BG:** Deep amber-violet dusk sky through window.
3. **Camera Movement (Start → End):** Continuous slow deliberate push-in (`+7%` across `73.32–76.58 s`), then **graceful crane rise & downward tilt (`-18°`)** over Organizer's hands opening the cover cleanly on `"Thomas Hicks's three-hour, 28-minute crawl"` (`76.58–78.88 s`), feeding directly into `S22` page flips!
4. **Character Movement & Locomotion:** `m:idle` weary understatement (`73.32–76.58 s`); slow blink on `"all that,"` (`75.66 s`); both hands reach calmly forward (`76.58 s`) and crack open the heavy record book (`77.40–78.88 s`), Organizer's head angling down to scan pages.
5. **Facial Expressions & Timing Cues:** `org_unimpressed` (`73.32 s`) → brief tired `org_brow_up` on `"craziest part?"` (`73.60–74.48 s`) → settles flat into **`deadInside`** (locked baseline) on `"all that,"` (`75.66 s`) and holds downward gaze as book opens.
6. **Lighting / Atmosphere / Props:** Rich warm dusk window key mixed with emerald banker's lamp fill on pages; bright warm gold glint catches trophy rim (`74.48 s`, zero dark `metal_plate` diffuse multiply!).
7. **Transition Out:** Continuous push-cut right onto the open book spreads on `"is"` (`78.88 s` / `f2366`).

---

### `S22` — Olympic Record-Book Page-Flip, `1916` Comment Bait & Loop *(upgraded finale!)*
1. **Timestamp & Duration:** `78.88–83.615 s` (`f2366–f2508`, **`142 f` / `4.735 s`**) — *"is still officially registered in the Olympic record books as the gold medal finish."* (+ `0.455 s` loop tail `83.16–83.615 s`)
2. **Framing & Lens Feel:** **Overhead-45° desk-book close-up** showing crisp thick cream parchment pages, gold-leaf embossed corner borders, **high-quality gleaming gold-medal logo icons** (`roughnessMap` + `normalMap` only — bright true gold, zero dark diffuse multiply!), clean serif year + winner typography, and Organizer's stovepipe brim/eyes peeking over the top edge at finale!
3. **Camera Movement (Start → End):** Continuous brisk tracking creep-in across pages (`78.88–81.96 s`), tiny micro-slam shake (`2 px`) on `1904` stamp & `1916` reveal, then swift upward pull-tilt (`81.96–83.16 s`) catching both the gleaming **`1904` gold medal** + Organizer's flat **`deadInside`** stare above the open book, holding crisp into `f2508`.
4. **Exact Word-Synced Page-Flip Choreography (`142 f` total):**

| Sub-Beat | Time (`s`) | Frames | Len (f) | Narration Words | Open Record-Book Spread (Diegetic Page Graphic) | Action / FX |
|---|---:|---:|---:|---|---|---|
| **Flip 1** | `78.88–79.30` | `f2366–f2379` | `13 f` | *"is still"* | **`1896 — Spyridon Louis`** *(bright gold-medal icon)* | Crisp rapid page turn left (`5 f` curl) |
| **Flip 2** | `79.30–79.66` | `f2379–f2390` | `11 f` | *"still"* *(tail)* | **`1900 — Michel Théato`** *(bright gold-medal icon)* | Snappy rapid page turn left (`5 f` curl) |
| **Flip 3** | `79.66–80.40` | `f2390–f2412` | `22 f` | *"officially registered"* | **`1904 — Thomas Hicks (3:28:53)`** *(bright gold-medal icon + red `OFFICIAL` highlight/stamp!)* | Brief slow-down beat; Organizer's hand stamps ink seal (`80.12 s`) |
| **Flip 4** | `80.40–80.80` | `f2412–f2424` | `12 f` | *"in the"* | **`1908 — Johnny Hayes`** *(bright gold-medal icon)* | Quick page flip past `1908` |
| **Flip 5 *(Bait!)*** | **`80.80–81.96`** | **`f2424–f2459`** | **`35 f` (`1.17 s`!)** | *"Olympic record books"* | **`1916 — CANCELLED (WWI)`** *(empty greyed circle, red diagonal `CANCELLED` stamp — **explicitly NOT a winner, zero gold medal icon!**)* | Clean readable **`1.17 s` hold** so viewers spot it & comment! |
| **Payoff + Loop** | `81.96–83.615` | `f2459–f2508` | `49 f` (`1.65 s`) | *"as the gold medal finish."* (+ tail) | Snap-flip back to **`1904 — T. HICKS / 3:28:53`** *(glowing gold medal icon + resting desk medal beside book)* | Soft warm gold glint sweeps medal (`82.26–82.84 s`); tilt lifts to **Organizer's `deadInside` stare** (`82.84–83.615 s`) → seamless loop to `f0000` (`S01`)! |

5. **Facial Expressions & Timing Cues:** Organizer holds locked **`deadInside`** baseline continuously (eyes glancing down during flips `f2366–f2459`, lifting flatly deadpan straight into lens across `82.54–83.615 s`, single slow dry blink at `82.08 s`).
6. **Lighting / Atmosphere / Props:** Rich warm emerald banker's lamp pool across cream book pages; warm gold specular gleam hits `1904` medal icon + physical brass/gold medal (`82.26–82.84 s`); dusk window glows softly amber behind `stovepipe` silhouette (`~6%` warmer than `S21`).
7. **Transition Out:** **Clean replay seam `f2508 → f0000` (`S01`):** matches desk geometry, banker's lamp position, stovepipe placement, and warm-lamp key direction so YouTube Shorts auto-loop carries straight back into Organizer slamming the `OK!` ledger on *"Who signed off..."*.

---

## 6. Audio / SFX Alignment & Replay-Seam Plan (Prep for Gate 4)

*(No edits to `Music/` or `SFX/` now; stems stay separate at Gate 4 so audio can be swapped without re-rendering frames.)*

| Time (`s`) | Frame | Shot | Audio / SFX Cue |
|---:|---:|---|---|
| `00.00` | `f0000` | `S01` | Soft study room tone + subtle paper rustle under scoff |
| `00.82` | `f0025` | `S01` | **Heavy brass ledger stamp *THUNK*** right on `"off"` |
| `01.10`, `02.74`, `03.96`, `05.46` | `f0033`, `f0082`, `f0119`, `f0164` | `S01_olympic`–`S01d` | **4 crisp micro whip/snap whoosh cuts** synced tightly to cold-open flashes (+ distant crowd swell on `f0033`, hollow wind creak on `f0082`, vintage car putt-by on `f0119`, glass clink/ping on `f0223`) |
| `10.72` | `f0322` | `S03` | **Starting-pistol sharp pop + light canyon echo** right on `"3"` |
| `15.28` | `f0458` | `S05` | Hollow dry metal bucket *clank* (echoes emptiness!) |
| `17.10–20.24` | `f0513–f0607` | `S06` | Vintage engine rumble + rushing gravel/dust wash + light cough SFX on `"choking"` (`18.94 s`) |
| `20.90–21.34` | `f0627–f0640` | `S07` | **Soft dirt-thud stumble/collapse cue** + low wind exhale as dust settles |
| `25.44` | `f0763` | `S08` | Comic rubbery skid / leg-cramp *boing-squeak* |
| `27.14` | `f0814` | `S09` | Vintage door *clunk* + spring seat *bounce* |
| `29.58–30.20` | `f0887–f0906` | `S10` | **Engine sputter-cough stall + soft radiator steam *hiss*** |
| `32.62` | `f0979` | `S11` | **1904 magnesium camera-flash *POP* + crisp shutter click** |
| `34.26` | `f1028` | `S12` | Awkward record-scratch/crowd-hush drop on `"plug"` |
| `43.40` | `f1302` | `S14` | Subtle rhythmic knee-hitch/buffer stutter blip |
| `45.80` / `46.86` / `47.32` | `f1374` / `f1406` / `f1420` | `S15` | Egg crack *tap*, brandy glug *pour*, ominous high glass *ting* |
| `53.88–55.10` | `f1616–f1653` | `S16` | Gritty cinder boot-drag scrape + strained panting + tape flutter |
| `66.16` & `67.12` | `f1985` & `f2014` | `S19` | **Two crisp metallic steel scissors *SNIP!* hits** + soft cloth flutter |
| `68.42` | `f2053` | `S20` | Big crisp apple *CRUNCH* leading into narrator's real chuckle (`68.84–69.30 s`) |
| `78.88–82.00` | `f2366–f2460` | `S22` | **Crisp paper page-flip *fwhip* ticks** (`f2366`, `f2379`, `f2390`, `f2412`, `f2424`, `f2459`), stamp *thunk* on `1904` (`f2404`), subtle hollow stamp thud on `1916 — CANCELLED (WWI)` (`f2426`), soft bright **gold-medal *chime*** (`f2468`) |
| **`83.16–83.615 → 00.00`** | **`f2495–f2508 → f0000`** | **`S22 → S01`** | **Replay Seam Rule:** Keep **zero hard digital click** — apply a `4`-frame (`0.13 s`) equal-power room-tone/music micro-fade at `f2504–f2508` into `f0000` room tone while preserving the locked narration WAV untouched (`0.455 s` natural breath after `"finish."`). |

---

## 7. Pre-Gate-2 Technical Guardrails (Locked Before Visual Fixes)

1. **Lying Cutouts (`S07`, `S20b`) — ONE Unified Non-Clipping Setup:** Always use **`view: 'side'`, `pose: 'lie_back'` / `'lie_front'`, `lieYaw: ±86–88`** with soft feathered AO skirts. **Do NOT use `m:act_lie/B`** anywhere (clips heads/feet horizontally inside `CARD.W = 800`).
2. **Car-Hop Transfer (`S09`):** Keep `S09` tight (`38 f` / `1.26 s`) around launch → running-board touchdown so the 2D card transfer onto the moving car chassis reads cleanly with zero awkward sliding.
3. **`S15` → `S15b` Bottle Continuity:** Lock the green **`STRYCHNINE`** bottle at the exact same **`−18°` angle** and front-facing skull label placement across both `S15` and `S15b` (only camera elevation & distance change!).
4. **Bright Metal PBR Rule (Zero Dark Diffuse Multiply):** On **gold medal, trophy, record-book gold-medal icons, radiator brass, tin cup, well bucket hoop, and steel scissors**, use **`roughnessMap` + `normalMap` only** (skip dark `metal_plate_diffuse_1k.jpg` multiply!).
5. **Sky Cloud Framing:** Lower `addHitQualitySky` cumulus banks to **`v = 0.39..0.46`** so sunlit billowing clouds visibly fill the upper third of vertical `9:16` outdoor frames.
6. **Live `M.motion` Choreography:** Mount `templates/motion_styles/` (`library.mjs`, `cloth_live.mjs`, `moves/*`) via temp staging copy for Gate 2 animatics and advance `st.mt` continuously every frame at `30 fps`, syncing forward displacement `v_z` to stride cadence (zero moonwalking!).
7. **SVG Hygiene & Isolation:** Keep **`scopeSvgIds(svg, pfx)`** active on every inline SVG card. Reference `projects/1904-marathon/assets/look_light/` solely via `projects/references/SHARED_ASSET_INDEX.json` (zero duplicated assets).
8. **Diegetic `1916` Integrity:** Never draw a gold-medal icon on the `1916` spread — always render an empty greyed slot stamped **`CANCELLED (WWI)`** cleanly for `35 f` (`1.17 s`).
