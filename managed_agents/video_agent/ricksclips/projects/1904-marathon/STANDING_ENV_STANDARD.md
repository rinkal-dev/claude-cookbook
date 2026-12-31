# Standing Environment & Character-Blend Standard (`projects/1904-marathon/`)

Established from the approved **`S01b` (`s01b_v4_grass_fix` → `s01b_v5_stone_blend`)** water-well reference builds. Carry forward automatically to **every** upcoming shot (`S01c` touring car, road/orchard scenes, and any future callbacks or polish passes on `S02`) without reverting to flat cutouts, clay blobs, stretched wraps, or patchy dirt rings.

## 1. Grass & Meadow Turf (Default Project Standard)
- **Continuous velvety turf base:** `1024×1024` seamless procedural fine-blade meadow canvas (`26,000` wrap-around micro-strokes over `16%` softened CC0 `leafy_grass` micro-grain, `repeat: [36, 36]`, `color: '#cad8a4'`, `normalScale: 0.24`, `roughness: 0.94`, `envMapIntensity: 0.14`) + safe `NormalBlending` macro sun-dapple overlay.
- **No bare cutout patches:** Run meadow turf and soft ground blades continuously underneath and around boots/props (keep blades shorter around feet so planted boots remain crisp with soft ground-contact AO shadow).
- **Soft wispy blades (no jagged zigzags):** Use `transparent: true, depthWrite: false` upright feathered-alpha strands (`alpha = 0` at both root and tip) matched tightly to the underlying turf hue.

## 2. Trees & Leaf-Spray Canopies (Default Project Standard)
- **Gnarled branching skeletons:** Thick `bark_brown_02` trunks (`normalScale: 0.68`, `roughness: 0.92`, `#a0856d`) visibly forking into spreading primary boughs, secondary limbs, and outer twigs.
- **Non-streaky layered leaf clusters:** `InstancedMesh` `512px` shaded oak/elm botanical leaf-spray cards (`alphaTest: 0.36`, `roughness: 0.90`, `envMapIntensity: 0.14`) with **constrained yaw** (`±0.52 rad`) so zero cards turn edge-on into vertical streaks. Late-summer olive/lime-gold sunlit tips over shaded forest interior with atmospheric haze blend (`0.18–0.28`) and deliberate sky pockets.

## 3. Dressed Stone Masonry (No Stretched Wallpaper Wraps)
- Build cylindrical/curved walls from **staggered running-bond courses of beveled 3D blocks** (`InstancedMesh`) over a recessed sandy-lime mortar drum, with fine sandstone micro-grain + subtle per-block `instanceColor` warmth variation and grounded contact AO skirt.

## 4. Character-to-3D Softness Integration
- Warm stark digital-white face fills down to sunlit afternoon cream (`#e8d6b4 → #d8be96 → #b8986c`, multiplied gently `#e6dac4` under `ACESFilmicToneMapping` `exposure: 1.12`) so highlights sit in the same luminance bracket as sunlit stone.
- Soften razor-black `#2a1a1f` outlines to warm sepia (`#4b392e`), add subtle directional key-light rim + lower meadow bounce inside alpha (`source-atop`), and apply gentle optical micro-softness matching the 3D assets.
