# Locomotion & Crowd Choreography Spec (All Shorts)

**Canonical Location:** `projects/references/LOCOMOTION_SPEC.md`
**Verified Motion Engine (Read-Only):** `RicksClips_V1.1_1_skill/RicksClips_Skill_V1.1/templates/motion_styles/` (`moves/*.mjs`, `rig.mjs`, `library.mjs`, `cloth_live.mjs`), bridged by `templates/threejs_film/puppets.mjs` (`m:<move_id>`).

---

## 1. Root-Cause Diagnosis: Why KF2 Looked Posed/Static

In `projects/1904-marathon/renders/gate1_polyhaven_test/kf2_dust_14_finishers.png`, the 14 marathon runners look **posed/standing rather than running** for **four exact technical reasons**:

1. **`M.motion` was never wired into `initPuppets()`:** `gate1_polyhaven_page.html` omitted the locked `motion_styles` bridge, so every card fell back to static single-frame `poses.mjs` presets (`walk0`, `walk1`, `crouch`, `flinch`).
2. **Insufficient stride mechanics in static keys:** `walk0`/`walk1` only lift one foot `36 px` with `rot: ±2.5°` and tiny arm shifts (`±12 px`) — at 3/4 view against a dusty road, that reads as awkwardly shuffling in place, not running a marathon!
3. **Missing forward-motion & depth-lane parallax:** Runners stood in near-parallel rows inside a narrow central cluster with no staggered lane spacing, no forward dust kickups behind heels, and no directional cast shadow stretching behind/beside each striding foot.
4. **Collapsed runners teleported flat:** Lying cards used static `lie_back`/`lie_front` rotated `-90°` on the ground without settling poses (`act_lie/B` Starfish, `act_lie/A` Chill), ground dirt mounds, or subtle heat-exhaustion breathing/twitch.

> **Rule for all Shorts:** `poses.mjs` (`walk0`/`walk1`/`crouch`) is acceptable **only** for quick Gate 1 still blocking. **Gate 2 animatics and Gate 4 final renders MUST wire `M.motion` (`m:<id>`) and advance `st.mt` continuously every frame at `30 fps`.**

---

## 2. Verified Motion Library Moves (Zero Invented IDs)

Existing modules verified inside `templates/motion_styles/moves/`:

| Action | Module | Styles (`A` / `B` / `C`) | Key Mechanics Built In | Best 1904-Marathon Use |
|---|---|---|---|---|
| **Run (side)** | `run.mjs` | `A` Cartoon dash · `B` Panic flail · `C` Arms-back sprint | `T = 0.11–0.20 s`, `rot = 17°–30°` lean, `lift = 120–210 px`, counter-swing arms, flight bob `reachDrop` | Fred Lorz dash, fast cutaways, runner pack side tracking |
| **Run (front/3/4)** | `run_front.mjs` | `A` Cartoon dash · `B` Panic flail · `C` Arms-back sprint (3/4!) | Knee lift `110–190 px`, arm pump, `toward` z-speed cue, `3/4` lean on `C` | **KF2 forward-course marathon pack** coming out of the dust! |
| **Walk (side)** | `walk.mjs` | `A` Bouncy · `B` Swagger strut · `C` Penguin waddle | `T = 0.24–0.56 s`, delayed head bob, foot duty `0.50–0.62`, hip sway | Exhausted trudging stragglers, Hicks staggering, Trainer pacing |
| **Walk (front)** | `walk_front.mjs` | Verified module present | Forward stepping cycle with bob & arm swing | Approach shots toward camera |
| **Lie on back** | `act_lie.mjs` | `A` Chill · `B` Starfish (sigh) · `C` Turtle | Resting hip height `918`, flat ground contact, breathing bob (`sin(2πt/3.6)`) | **Collapsed marathon runners** (`B` Starfish is dead-on comic exhaustion!) |
| **Fall / Crawl** | `fall.mjs`, `crawl.mjs` | Verified modules present | Transition into collapse + crawling struggle | Stumble-to-ground beat during `f0627–f0699` |
| **Idle** | `idle.mjs` | Verified module present | Subtle breathing, blinks, weight shifts | Organizer desk beats (KF1/KF6), Trainer watching |

*(Check `moves/run_front.mjs` `C` note: a true front card cannot lean forward toward the lens, so use `3/4` view for visible forward lean!)*

---

## 3. Crowd Running Choreography Rules (e.g., 14-Finishers Collapse Shot)

1. **Continuous forward displacement (`v_z` matched to stride speed):** Every runner's world position MUST advance along the road lane smoothly synced to their stride cycle period `T` (so feet never moonwalk/glide!).
2. **Phase-offset staggering (never synchronized robots):** Assign each runner `i` a unique time offset `mt0 = (i * 0.37) % T` and slight speed/cadence jitter (`0.88x – 1.12x`) so knees, arms, and head bobs break naturally across the pack.
3. **3 exhaustion tiers across one pack:**
   - *Tier 1 — Gritty jog (`run_front/A` slowed to `0.65x`, `rot: +6°..+10°` forward lean):* Lead runners (Hicks pushing through haze, 2–3 contenders).
   - *Tier 2 — Weary shuffle (`walk/C` or `walk_front` slowed to `0.70x`, shoulders slumped, delayed head bob):* Middle pack coughing & squinting.
   - *Tier 3 — Failing stumble → settle (`fall` → `act_lie/B` Starfish with soft dust puff + subtle slow chest sigh):* Fore/side shoulder dropouts.
4. **Staggered depth lanes (no flat human wall):** Spread runners across **3–4 distinct lanes** (`x` across the road width, `y` depth spaced `0.9–1.8 m` apart) with slight diagonal perspective curve following the road ruts — keep a **clear sightline** to hero landmarks (e.g., KF2 water well on the left shoulder) and hero faces (Hicks bib `20`, Carvajal `kepi`).
5. **Foot-lift shadow feedback:** Tie each runner's contact AO oval scale/opacity lightly to foot lift (`1.0 → 0.72` during airborne flight frames) so vertical bounce reads immediately!
6. **Micro-dust kickups:** Trigger tiny soft cream/ochre dust puffs (`scale` pop → expand → fade over `10–14` frames) behind each planted heel on dirt roads.
7. **Always retain Sandbox v1 faces:** `moveDraw` in `puppets.mjs` overrides pose/limbs while keeping the film's `face` (`hicks_grit`, `run_stoic_grit`, `run_dust_cough`, etc.) — **expressions change on narration words, independent of stride cycle!**

---

## 4. Gate 2 Pre-Flight Checklist for `1904-marathon` (When Approved)

- [ ] Wire `templates/motion_styles/` (`library.mjs`, `cloth_live.mjs`, `moves/*`) into `M.motion` inside the episode's Gate 2 runtime page (via temp staging copy — zero edits to locked skill files!).
- [ ] Pin `C1` collapse shot (`f0627–f0699`) to live `mt` stride cycles + dust kickups + 3-lane staggering + `act_lie/B` settled foreground runners.
- [ ] Sync footstep/panting SFX cues in `sound_events.json` at Gate 4 to actual cycle foot-plant timestamps!
