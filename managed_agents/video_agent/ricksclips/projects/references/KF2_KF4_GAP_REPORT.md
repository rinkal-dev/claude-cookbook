# Honest Visual Gap Report — `kf2_dust_14_finishers.png` & `kf4_hicks_strychnine.png`

**Audited Files:**
- `projects/1904-marathon/renders/gate1_polyhaven_test/kf2_dust_14_finishers.png`
- `projects/1904-marathon/renders/gate1_polyhaven_test/kf4_hicks_strychnine.png`
**Benchmarked Against:** `Mann Gulch`, `Perfect Railroads`, `Instinct`, `WWI Tree` (`projects/references/sheets/`), `ref_metrics.json`, and `char_face_test_v1/`.
**Status:** **Zero new renders in this pass** — architectural gap diagnosis only.

---

## Executive Verdict
Both Poly Haven test stills are a **major leap** over `gate1_fix/` (real ground/wood/stone/brick maps, clean Trainer glasses & unobstructed `banker` outfit, cohesive Sandbox v1 crowd faces, readable water well landmark). However, side-by-side against the 4 hit reference sheets, **5 honest visual gaps** remain that keep KF2 and KF4 from matching full Ricks Clips hit polish:

---

### 1. Character Movement & Locomotion (**CRITICAL GAP — KF2**)
- **What we see:** The 14 marathon runners look **posed/standing in place** rather than genuinely running down-course. Several legs are nearly straight vertical lines, elbows stay pinned uniformly outward (`crouch`/`flinch`), and almost no knees bend forward into a running stride.
- **Root cause:** `gate1_polyhaven_page.html` did **not** mount `templates/motion_styles/` (`M.motion`) in `initPuppets()`, so `puppets.mjs` fell back to static single-frame `poses.mjs` keys (`walk0`, `walk1`, `crouch`, `flinch`).
- **Secondary crowding flaw:** Even with `dir: 1`, Hicks (`#20`), `#14`, and `#7` still cluster near the foreground center almost like a posed chorus line, while Carvajal's head (`kepi`) sits partially tucked behind Hicks.
- **Fix (in `LOCOMOTION_SPEC.md`):** Wire `M.motion` (`run_front`, `walk`, `walk_front`, `fall`, `act_lie/B`) with phase-offset `mt`, real forward torso lean, high knee lift, counter-swinging arms, 3–4 staggered road depth lanes, foot-lift shadow feedback, and heel dust kickups.

### 2. Character Lighting & 2D-to-3D Integration (KF2 & KF4)
- **What we see:** Despite `faceShadow: true` adding a crisp inner rim crescent, the white egg heads still pop slightly like **bright white flat cutouts pasted over warm sunlit worlds** — compare to `Instinct 52.6s` and `WWI Tree 24.8s/64.7s`, where bright afternoon light gently warms/tints the white heads and softly matches the scene key.
- **Fix:** Apply subtle chapter-matched `MeshBasicMaterial` tinting (`#fffaf2` warm afternoon, strength `<= 8–12%`) + slightly heavier/softer directional ink rim on the shaded edge so faces feel lit *by* the same Missouri sun without muddying readability.

### 3. Shadows & Grounding (KF2 & KF4)
- **What we see:**
  - **KF2:** Runners have tiny faint centered foot-dots, **no** elongated directional sun shadows matching the tree/well shadows! The water well cobble apron sits cleanly on the `gravelly_sand`, yet lacks a soft dark contact AO ring where masonry meets dust. The 3 collapsed runners' shadows align properly now, though the foreground `#4` runner still feels slightly "placed flat" without small dust berms or knee-bend settle (`act_lie/B`).
  - **KF4:** Directional shadows DO fall nicely behind Hicks and Trainer on the cinder track (big win!), **but** the bottom edges of the aid crate and finish gantry posts look slightly sharp/cut-in against the flat track plane — subtle base AO skirts will lock their weight down! The **bottle bases** on the crate also need tiny dark contact rings directly under the glass.
- **Fix:** Add directional sun-vector ground shadow planes behind KF2 runners + `prop_base_ao_skirt` rings around well base, crate base, bottle bottoms, and tree trunks; bump shadow map resolution to `2048`.

### 4. Sky, Sun & Clouds (KF2 & KF4)
- **What we see:** Both frames still show **flat, opaque, cutout-style cartoon cumulus cloud billboards** floating in front of a simple gradient sky — especially obvious in KF2 where the flat white sun circle overlaps directly on top of a flat cloud puff! Compare to `Instinct 6.9s` and `WWI Tree 7.7s/64.7s`: sunlit clouds have **soft atmospheric depth, horizontal streak variation, darker warm-grey flat undersides, bright sunlit rims, and zero hard overlapping sun disc cutout**.
- **Fix:** Replace flat single-sprite clouds with a **layered feathered cloud band / horizon sky dome** aligned to `lonely_road_afternoon_puresky_1k.hdr`, place the sun glow cleanly behind/between cloud layers (additive radial halo, never a hard white disc stamped over a cloud!), and boost warm aerial horizon haze separating foreground action from the far Missouri hills.

### 5. Environment & Prop Realism (Anti-Cardboard Pass — KF2 & KF4)
- **What we see:**
  - **KF2 Water Well:** Great silhouette upgrade! Yet the **roof slab ends** look like thick flat brown boards without scalloped shingles/rafter tails, the **stone shaft (`rock_wall_13`)** looks slightly uniform dark-grey/flat under shadow, and the **spare bucket** tucks awkwardly into the well corner. Lifting ambient fill on the stone slightly + adding thin timber fascia/rafter trim + pebble scatter around the apron will make it feel truly handcrafted.
  - **KF2 Road & Hills:** `gravelly_sand` grain looks awesome close-up, **but** the road stretches straight with a sudden flat yellow-beige rolling hill wall behind the dust plume — needs subtle edge dirt blend, denser clustered grass/weeds along the split-rail fence, and a cleaner dust-plume alpha fade (current `IcosahedronGeometry` dust puffs read as faint blocky grey-tan shapes behind the pack!).
  - **KF4 Stadium Track & Pavilion:** `weathered_brown_planks` aid crate and `mixed_brick_wall` pavilion look genuinely richer! However, the **cinder track (`makeCinderTrackTextures`) is still procedural dots** (big contrast gap next to the real Poly Haven brick & wood!), the **bleacher spectators** are simple box+sphere stand-ins (distracting slightly behind Trainer's head), and the **pavilion cornice** is a plain smooth beige block lacking subtle trim/arch depth. Replace procedural track dots with fine subtle cinder grain (or a low-repeat `gravelly_sand` tinted warm terracotta!), add recessed window frames/cornice step on the pavilion, and softly desaturate/blur/sink spectator rows so Hicks & Trainer own the frame!

---

## Prioritized Fix Order Before Gate 2 Animatics
1. **Mount `M.motion` (`LOCOMOTION_SPEC.md`)** — biggest single leap in perceived quality (eliminates the "posed runners" look in KF2 completely!).
2. **Replace flat cloud billboards & hard sun disc** with layered sunlit clouds + soft aerial haze + remove blocky icosahedron dust clouds.
3. **Add directional ground shadows & AO contact skirts** under KF2 runners, well apron, crate, and bottles.
4. **Upgrade KF4 cinder track surface** (match real PBR grain quality of wood/brick) + quiet down bleacher spectator clutter behind Trainer.
5. **Apply subtle warm afternoon tint (`<= 8%`)** to 2D character cards so they live *inside* the lit Missouri air.

> **STOP GATE:** Zero frames rendered in this audit turn. Ready for your OK on `MASTER_STYLE_PLAYBOOK.md`, `GLOBAL_LOOK_PRESET.json`, `LOCOMOTION_SPEC.md`, and `SHARED_ASSET_INDEX.json` — and let me know if you want a **single Gate 2 chunk-1 animatic test (including real `M.motion` running!)** or one quick stillness polish pass first!
