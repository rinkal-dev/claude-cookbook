# Gate 3 HDRI Staging Folder (`1904-marathon`)

No external HDRIs were downloaded during Gate 1 (sandboxed offline pass — Gate 1 uses draft/base lighting with procedural sky gradients and cumulus clouds).

If you want real CC0 environment reflections for **Gate 3 (Final Lighting & Look Lock)**, drop `.hdr` files here (capped at `hdri_strength_cap: 0.45` per `projects/references/LOOK_PRESET_TEMPLATE.json`):

1. **Opening Official Desk (KF1):** warm soft interior HDRI — e.g., Poly Haven `warm_restaurant_night_2k.hdr` or `photo_studio_loft_hall_2k.hdr` (`desk_opening.hdr`)
2. **Dust Road / Mile 9 / Stadium (KF2–KF4):** bright soft hazy afternoon sky — e.g., Poly Haven `kloofendal_48d_partly_cloudy_puresky_2k.hdr` (`road_afternoon.hdr`)
3. **Orchard (KF5):** soft dappled afternoon sky — e.g., Poly Haven `kloppenheim_06_puresky_2k.hdr` (`orchard_afternoon.hdr`)
4. **Golden-Dusk Record Desk (KF6):** warm golden window/sunset HDRI — e.g., Poly Haven `venice_sunset_2k.hdr` (`desk_dusk.hdr`)

All HDRIs stay strictly local and optional; Gate 3 can also generate soft procedural PMREM sky environments with zero external downloads.
