# Gate 0 — Lock Inputs: `1904-marathon`

**Status:** **APPROVED** (`2026-12-28`). Locked choices: 4-chunk split, 6 Gate 1 keyframes, Organizer hat = `stovepipe`, Hicks's Trainer outfit = `banker`.

---

## 1. Locked Folder & Audio Inputs
- **Project folder:** `c:\Users\ushas\Downloads\WTFiction\projects\1904-marathon\`
- **Master narration WAV (LOCKED):** `marathon_1904_master_v1.wav`
  - Format: WAV `pcm_s16le`, `48,000 Hz`, stereo, `16-bit`, `16,054,130` bytes
  - Duration: `83.615 s` at **`30 fps`** = **`2,508` frames** (`f0000`–`f2507`; last spoken word `"finish."` ends at `83.16 s` / `f2495`)
- **Script & timing files:**
  - `script.md` (timestamped beat map with vocal cues & pause gaps)
  - `script.txt` (clean narration text, `"ate bad apples"` and `Félix Carvajal` corrected)
  - `words.json` (`255` word-level `{w, s, e}` anchors synced directly to `marathon_1904_master_v1.wav`)
- **Baselines:**
  - Clean **textless** video (no burned-in captions; user adds final captions in editor).
  - **Debug labels / beat codes OFF** on all renders unless a proof sheet is explicitly requested.
  - Export **separate SFX and music stems** alongside the synced master at Gate 4 so audio can be swapped without re-rendering frames.
  - **14-finishers collapse shot** locked onto `"less than half the field actually made it to the finish"` (`20.90–23.30 s` | `f0627–f0699`).

---

## 2. Script Beat Map & Gate 2 Chunk Split (4 Chunks = 2,508 Frames)

| Chunk | Time (s) | Frames (30 fps) | Beats Covered | Key Anchors |
|---|---|---|---|---|
| **Chunk 1** | `00:00.00 – 00:23.80` | `f0000 – f0714` (`714 f`) | Beat 1 (Hook), Beat 2 (Heat & "No Water"), Beat 3 (Dust Cars & Collapse) | `well` f0103, `car` f0146, `poison?` f0223, `3 p.m.` f0322, `90-degree` f0389, `toughness.` f0478, `cars,` f0550, `dust,` f0599, **`less than half` f0627–f0647 (14-finishers collapse shot)**, `finish.` f0691 |
| **Chunk 2** | `00:23.80 – 00:40.00` | `f0714 – f1200` (`486 f`) | Beat 4 (Fred Lorz Car Ride & Photo Op), Beat 5 (The Turn) | `mile nine` f0726, `Lorz` f0754, `car,` f0814, `parade` f0862, `died.` f0895, `stadium` f0953, `photo op` f0973, `lap.` f1066, `Wait,` f1088, `won?` f1173 |
| **Chunk 3** | `00:40.00 – 00:55.20` | `f1200 – f1656` (`456 f`) | Beat 6 (Thomas Hicks: Buffering, Eggs, Brandy & Strychnine) | `Hicks,` f1250, `buffering.` f1302, `eggs,` f1382, `brandy,` f1406, `strychnine,` f1420, `dragged` f1616, `line.` f1648 |
| **Chunk 4** | `00:55.20 – 01:23.61` | `f1656 – f2508` (`852 f`) | Beat 7 (Félix Carvajal Circus), Beat 8 (Record-Book Gold Medal Payoff) | `circus,` f1758, `Félix Carvajal` f1793–f1824, `Orleans,` f1885, `clothes,` f1945, `scissors,` f2014, `bad apples,` f2045–f2065, `nap` f2089, `fourth.` f2175, `craziest` f2208, `crawl` f2355, `gold` f2468, `finish.` f2485 |

---

## 3. Proposed Hero Character & Outfit Specs
All keys are **verified** from the locked 2D vector library (`RicksClips_Skill_V1.1/templates/vector2d_characters/code/`). Locked templates will **not** be edited.

| Role | Size | Outfit Key (Palette) | Hat / Hair | Face Gear | Signature Prop / Notes |
|---|---|---|---|---|---|
| **Official / Organizer** *(James E. Sullivan type)* | `fat` | `victorianGent` (charcoal tailcoat, burgundy waistcoat, gold watch chain) | Hat: **`stovepipe`** (LOCKED) · Hair: `baldTufts` | `stache: 'walrus'`, `acc: ['monocle']` | Clipboard / whistle / brass megaphone; smug "no water equals toughness" posture |
| **Fred Lorz** *(the car cheater)* | `standard` | `runner` (cobalt `#2f55a8` / white singlet, race bib `'11'`) | Hair: `sidePart` (no hat) | `stache: 'pencil'` | Parade wave pose; rides in 1904 open touring car; huge grin at photo op |
| **Thomas Hicks** *(gold medalist on rat poison)* | `thin` | `runner` (cream `#f3efe6` / maroon `#8a1f24` singlet, race bib `'20'`) | Hair: `slickBack` (messy/sweaty feel via expression/fx) | `beard: 'stubble'` (later beats) | Buffering/wobbly stance; dragged across tape; glazed exhausted meme faces |
| **Hicks's Trainer / Handler** | `standard` | **`banker`** (white shirtsleeves, red braces, navy tie — LOCKED) | Hat: `bowler` · Hair: `sidePart` | `stache: 'handlebar'`, `acc: ['roundGlasses']` | Raw eggs + brandy bottle + skull-labeled **strychnine** dropper bottle |
| **Félix Carvajal** *(Cuban postman)* | `thin` | `grandad` (cream shirt, suspenders/street trousers → chopped shorts after `scissors` beat) | Hat: `kepi` (postman cap!) · Hair: `curlyCrop` | `stache: 'chevron'` | Oversized scissors prop during chop beat; bitten orchard apple; relaxed grass nap |
| **Field / Extra Runners** *(32 starters → 14 finishers)* | `thin` / `standard` | `runner` / `tankStripe` / `muscleTee` (muted dusty reds, creams, navies, varied bib numbers) | Mixed `sidePart`, `curlyCrop`, `buzz` (no hats) | Clean / occasional `stache: 'chevron'` | Collapsed/sprawled along dusty road behind 14 staggering finishers |
| **Judges / Drivers / Crowd** | `standard` / `fat` | `threePiece`, `groom`, `victorianGent` | `bowler`, `boater` | `walrus`, `muttonChops`, `roundGlasses` | Camera box tripod (photo op), official dust-cars |

---

## 4. Proposed Places & Light Plan (for Gates 1–3)
1. **St. Louis Official Desk / Signing Table** (opening hook & payoff button) — warm harsh afternoon window/sun shaft over official "1904 OLYMPIC MARATHON" ledger, single tiny water-well map, toy car, skull rat-poison bottle.
2. **Dusty Dirt Marathon Road (3 p.m., 90°F)** — blinding hot golden-ochre afternoon sun, swirling dust plumes from officials' lead cars, heat shimmer, lone wooden water well at mile 11–12.
3. **Mile-9 Roadside & Broken-Down Car** — harsh afternoon sun, open 1904 touring car sputtering white/grey engine steam, milepost `9`, Fred Lorz waving.
4. **Francis Field Stadium & Finish Line** — bright sunlit bleachers, brick pavilion, bunting, checkered/white tape, box camera tripod, trophy table.
5. **Orchard Roadside & Shaded Grass (Félix Carvajal)** — warm dappled green/gold contrast against dusty road; apple tree with bad apples, soft grass patch for his nap.
6. **Olympic Record Books Desk (Payoff / Loop)** — warm golden-dusk wood desk, open leather ledger stamped `1904 — 3:28:53 — GOLD`, gold medal glinting, echoing the opening hook desk.

---

## 5. Planned Gate 1 Keyframes (Stills Only, Draft/Base Lighting — Not Yet Rendered)
Once Gate 0 is approved, Gate 1 will produce **6 static keyframes** (clean, no debug labels/captions) for your review:
1. **KF1 — Opening Hook / Signing Table** (`f0000–f0234`): Organizer stamping approval next to single water-well cup, toy car, and rat-poison bottle.
2. **KF2 — Dust Cars & 14-Finishers Collapse** (`f0627–f0699`): Officials' car kicking dust over staggering runners; collapsed pile behind a clear remaining group of **14 finishers**.
3. **KF3 — Fred Lorz Parade Car / Photo Op** (`f0862–f0979`): Fred Lorz waving from the 1904 touring car (plus broken engine smoke).
4. **KF4 — Thomas Hicks "Rat Poison" & Dragged Finish** (`f1420–f1648`): Glazed/buffering Hicks supported by bowler-hat trainer holding raw eggs, brandy, and strychnine bottle.
5. **KF5 — Félix Carvajal (Scissors / Bad Apples / Nap)** (`f2014–f2116`): Postman in `kepi` + `grandad` shirt getting trousers chopped into shorts beside orchard apples.
6. **KF6 — Ending Record-Book Gold Medal** (`f2297–f2495`): Official 1904 Olympic record book open to Hicks's `3:28` gold medal entry beside the gleaming medal.

---

## 6. Confirm to Unlock Gate 1
Please review and reply with your OK (or any edits) on:
- Folder path (`projects/1904-marathon/`), locked audio (`2,508` frames @ `30 fps`), and 4-chunk Gate 2 split.
- Hero character outfits/hats (especially Organizer hat: `boater` vs `stovepipe`, and Trainer outfit: `banker` vs `threePiece`).
- The 6 Gate 1 keyframe moments above.
