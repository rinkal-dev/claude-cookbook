# Master Style Playbook — Reusable House Style (All Shorts)

**Canonical Location:** `projects/references/MASTER_STYLE_PLAYBOOK.md`
**Scope:** Reusable across **all** upcoming YouTube Shorts (not locked to any single episode). Episode-specific scripts, timing locks, shot overrides, and renders stay strictly inside `projects/<episode>/`.
**Evidence Base:** 12 analyzed reference Shorts in `projects/references/refs/` (`10` hits vs. `2` flops; metrics in `ref_metrics.json`, contact sheets in `sheets/`), character/expression study in `projects/1904-marathon/char_face_test_v1/`, and visual audit of `projects/1904-marathon/renders/gate1_polyhaven_test/{kf2,kf4}.png`.

> **Read-Only Contract:** Never edit `RicksClips_V1.1_1_skill/`, `RicksClips_V1.1_2_character_views/`, `RicksClips_V1.1_3_character_sheets/`, `Music/`, `SFX/`, or prior episode checkpoint renders. All improvements apply via non-destructive episode overrides, versioned subfolders (`renders/gateN_<name>/`), and shared manifests in `projects/references/`.

---

## 1. Quantitative Look Gates (Hits vs. Flops)

| Metric | Flop Mean (`n=2`) | Hit Mean (`n=10`) | House Gate Target |
|---|---:|---:|---|
| Brightness (`Y'` mean) | `0.391` | `0.409` | `0.38 – 0.46` |
| Black floor (`y_p1`) | `0.050` | `0.072` | `>= 0.065` (never crushed dead black) |
| Contrast (`p95 − p5`) | `0.657` | `0.650` | `0.55 – 0.75` |
| World saturation (`sat_mean`) | `0.545` | `0.429` | `<= 0.48` (calm worlds behind 2D faces) |
| Peak saturation (`sat_p90`) | `0.854` | `0.731` | `<= 0.76` |
| Surface detail (`edge_density`) | `0.112` | `0.144` | `>= 0.13` (real grain, never flat plastic) |
| Vignette (`corner / center`) | `0.729` | `0.887` | `0.78 – 0.92` (subtle focus pull) |
| Duration (s) | `72.7` | `67.4` | Tight beat pacing, zero dead holds |

**Hard bans learned from the 2 flops:**
- *From `29 Years`:* flat untextured green blobs, cylinder trunks, dull mid-tone separation where white faces blur into the background, awkward flat grins lacking tilt/brow acting, heavy vignette crushing corners.
- *From `Sub Toilet`:* neon world saturation (`> 0.60`), busy riveted clutter behind faces, top-cropped giant heads with glasses slammed into hat brims.

---

## 2. Character Lighting & 2D-to-3D Integration

In hit references (`Instinct 52.6s`, `Drivers 33.8s`, `WWI Tree 24.8s/64.7s`, `Railroads 46.5s`), 2D white egg heads feel **inside** the 3D scene rather than pasted onto it because of four subtle cues:
1. **Directional inner rim crescent:** Keep `faceShadow: true` (soft cool-grey crescent away from the key light) on active/outdoor casts so white heads pick up gentle 3D volume. Only leave `faceShadow: false` when preserving an explicitly locked flat-white baseline (e.g., 1904 Organizer KF1/KF6).
2. **Environment light tinting on cards (never pure `#ffffff` at dusk/shade):** Use `MeshBasicMaterial` (no crushed dark PBR shading!) with a *gentle* scene-key tint (`#fffaf0` warm afternoon, `#e9edf7` cool shade, `#ffdca8` golden dusk — strength `<= 12%`) so heads never glow neon-white in warm/dark chapters.
3. **Subtle directional cast shadow on the ground:** Match the sun angle! In `WWI Tree 24.8s/64.7s` and `Instinct 6.9s`, characters cast elongated soft shadows *along the light vector*, NOT just a faint centered circle dot. Pair each standing card with:
   - a tight dark **contact AO oval** right under planted feet (`opacity ~0.34`, shrinks/fades slightly when a foot lifts mid-stride), **plus**
   - a stretched directional **sun shadow plane** angled opposite the key light (`opacity ~0.22`).
4. **Prop/world contact AO skirts:** Every box, crate, post, tree trunk, stone well base, and wheel needs a subtle darkened ground-seam skirt or soft radial AO decal (`opacity 0.20–0.32`) so 3D props look heavy and planted instead of floating cleanly atop a flat texture plane.

---

## 3. Character, Hat Clearance & Expression Grammar

- **Head-to-body ratio:** ~`1 : 1.0–1.15` (big readable egg head over compact bean torso, uniform `#2a1a1f` dark plum-black ink stick limbs).
- **Hat-brim & accessory clearance:**
  - Raise hat `brimY` gently whenever brows, wide eyes, or glasses approach the brim (`bowler: -64`, `kepi: -66` with tucked peak, `boater: -60`).
  - Center `roundGlasses` cleanly below the brim and above moustaches (`y = -9, r = 20`).
  - Maintain a clean white lip gap between moustaches (`pencil`, `handlebar`, `chevron`) and open mouths/teeth.
- **Expression rules (clean textless Shorts):**
  - Never use memes with baked `<text>` (`hysterical`, `money`, `confused`, unprefixed `laugh`).
  - Replace pinched `><` grins with soft upward happy arcs + compact D-mouths.
  - Replace stretched/detached `jawdrop` (falls over torso) with a bounded oval strictly inside the chin contour (`hy + 30..+79`).
  - Use rounded white gritted-teeth boxes (`WWI Tree 59.0s`), crisp blue sweat drops (`#86ccf2`), and soft eye bags for strain/exhaustion.
  - **Unified crowd grammar (`Mann Gulch`, `Railroads`):** All background/supporting characters share the exact same crisp white/soft-pale egg-head palette and uniform ink weight — **no** mismatched green puffed cheeks, tomato-red sticker heads, snot bubbles, or slapstick X-tongue bumps.
- **SVG DOM ID Hygiene (Mandatory):** Whenever multiple inline `<svg>` characters render on one HTML sheet/page, prefix every `id="..."` / `url(#...)` / `href="#..."` uniquely per SVG (`scopeSvgIds`) so gradients, `clipPath`s, and filters never leak across characters!

---

## 4. Sky, Sun & Atmospheric Depth

- **Stop using flat repeating opaque cloud ovals:** In `Instinct 6.9s` and `WWI Tree 7.7s/64.7s`, clouds are **layered, sunlit, perspective-softened** — flat-ish warm-grey undersides, soft sun-facing cream tops, varied horizontal streaks and towering puffs positioned along the horizon with atmospheric fade.
- **Sky-to-HDRI consistency:** Match the visible sky dome zenith/horizon gradient and sun disc elevation directly to the loaded `.hdr` environment (`lonely_road_afternoon_puresky_1k.hdr` for outdoor afternoon; swap HDRI per chapter mood). Cap `scene.environmentIntensity <= 0.45`.
- **Foreground → Midground → Far haze separation:** Always maintain 3 distinct depth bands:
  1. Crisp foreground (textured ground + tufted edges + grounded props).
  2. Clear midground (characters with clean value contrast against desaturated surfaces).
  3. Hazed far background (hills, tree lines, buildings softened by distance fog — `Fog` matched to horizon tint).

---

## 5. Environment & Prop Realism (Anti-Cardboard Rules)

Even with real 1k CC0 PBR maps (`Diffuse`, `Rough`, `nor_gl`), a mesh still looks cardboard-like if its **silhouette, UV scale, or seams** stay boxy/flat:
- **Real silhouette detail before shaders:** Bevel corners, add roof eaves thickness & gable ridge boards, trim bands, recessed window reveals, corner straps, coping stones, and wheel arches.
- **Calibrate world-space UV repeat (avoid shimmer/tiny noise):** Bricks should read at human masonry scale (`~2.2–2.8` repeats per `10 m`), wood planks at plank-width scale, road gravel crisp near foreground without tiling stripes down the vanishing point.
- **Break flat straight edges:** Scatter roadside grass tufts, small stones/pebbles, wheel-rut decals, and subtle dirt mounds along bases of walls, posts, bleachers, and wells (`Mann Gulch`, `Instinct`).
- **Clearcoat/specular restraint on hero props ONLY:** Reserve `MeshPhysicalMaterial` (`clearcoat: 0.8–1.0`, `envMapIntensity: 0.45`) strictly for hero painted vehicles, glass bottles, water disks, and brushed brass/gold accents so the world stays tactile without turning shiny/photoreal.

---

## 6. Locomotion & Staging

See **`projects/references/LOCOMOTION_SPEC.md`** for the full mandatory movement & crowd choreography spec (real `motion_styles/moves/` bridge `m:<id>`, stride physics, phase offsets, exhaustion tiers, grounded foot shadows, and collapsed-runner settling). **Static `walk0`/`walk1` swaps are strictly reserved for Gate 1 stills only — never animated chunks.**

---

## 7. Multi-Episode Folder Isolation & Conflict-Free Sharing

```text
projects/
├── references/                      ← SHARED, ALL EPISODES (read-only analysis + house specs)
│   ├── refs/{Hit,flop}/             ← Source reference MP4s (10 hits, 2 flops)
│   ├── sheets/                      ← 12 contact sheets
│   ├── ref_metrics.json             ← Quantitative measurements
│   ├── analyze_refs.py              ← Reproducible measurement script
│   ├── MASTER_STYLE_PLAYBOOK.md     ← This document
│   ├── GLOBAL_LOOK_PRESET.json      ← Reusable look/lighting/shadow/cloud preset v2
│   ├── LOOK_PRESET_TEMPLATE.json    ← Original v1 template (kept for history)
│   ├── LOCOMOTION_SPEC.md           ← Shared motion & crowd choreography rules
│   ├── SHARED_ASSET_INDEX.json      ← Canonical paths to shared CC0 HDRI/PBR/models (zero duplication)
│   └── KF2_KF4_GAP_REPORT.md        ← Honest visual audit of latest test frames
└── <episode>/                       ← EPISODE-LOCAL ONLY (scripts, VO lock, shot overrides, renders)
    ├── GATE0_LOCK.md
    ├── <episode>_master_v1.wav
    ├── script.md / script.txt / words.json
    ├── LOOK_PRESET.json             ← Episode override diff vs GLOBAL_LOOK_PRESET.json
    └── renders/gate{1,2,3,4,5}_*/   ← Versioned checkpoints (never overwrite prior gates!)
```

- **Zero duplicates:** Episodes reference shared CC0 HDRIs, PBR packs, and specs via `SHARED_ASSET_INDEX.json` paths instead of copying texture packs per project.
- **Zero collisions:** Always write new test passes into new versioned subfolders (`renders/gate1_fix/`, `renders/gate1_polyhaven_test/`, `renders/gate2_chunks/`).
