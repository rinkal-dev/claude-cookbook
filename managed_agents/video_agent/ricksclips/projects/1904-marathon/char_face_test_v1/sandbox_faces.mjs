// ISOLATED SANDBOX EXPRESSIONS & CLEARANCE OVERRIDES — `projects/1904-marathon/char_face_test_v1/`
// Reads locked library modules ONLY via runtime temp copy; NEVER modifies any locked file or episode render.
// Grammar distilled from 10 HIT reference videos vs 2 FLOP videos in `projects/references/`:
//   - Eyes near midline, compact mouths strictly inside chin (no dangling jawdrop onto torso!)
//   - Hat brim clearance (`brimY` raised on bowler/kepi/boater so brows, eyes, and glasses never clip under brims)
//   - Moustache-to-mouth white lip gap (pencil/handlebar/chevron never slice over teeth)
//   - Clean arched happy eyes instead of pinched `><`; crisp rounded white teeth boxes (HIT: WWI Tree)
//   - Unified cool-white egg head palette across runner crowds (no green/red meme sticker collage!)
//   - Subtle cool-grey inner rim crescent (`#cfd3de`) matching hit-clip 3D grounding

export function makeSandboxKit({ char2d, memes, hairLib, headWear, faceGear, castkit }) {
  const { INK, brush, shade, tint, headPts, smooth } = char2d;
  const { P, L, ell, drop, f1, PINK } = memes;

  const brow = (x0, y0, qx, qy, x1, y1, w = 8) => brush(x0, y0, qx, qy, x1, y1, w, { bias: 0.42, tip: 0.3 });
  const teethGrid = (x0, x1, y0, y1, n) => {
    let o = '';
    for (let k = 1; k < n; k++) {
      const x = x0 + (x1 - x0) * (k / n);
      o += L(`M${f1(x)},${f1(y0)} L${f1(x)},${f1(y1)}`, 2.2);
    }
    return o;
  };
  const teethBox = (cx, y, hw, hh, cols = 4, rows = 2) => {
    const x0 = cx - hw, x1 = cx + hw, y0 = y - hh, y1 = y + hh;
    const d = `M${f1(x0 + 5)},${f1(y0)} Q${f1(cx)},${f1(y0 - 3)} ${f1(x1 - 5)},${f1(y0)} ` +
      `Q${f1(x1 + 3)},${f1(y0)} ${f1(x1 + 2)},${f1(y)} Q${f1(x1 + 3)},${f1(y1)} ${f1(x1 - 5)},${f1(y1)} ` +
      `Q${f1(cx)},${f1(y1 + 3)} ${f1(x0 + 5)},${f1(y1)} Q${f1(x0 - 3)},${f1(y1)} ${f1(x0 - 2)},${f1(y)} ` +
      `Q${f1(x0 - 3)},${f1(y0)} ${f1(x0 + 5)},${f1(y0)} Z`;
    let o = P(d, '#ffffff', INK, 4.4);
    if (rows === 2) o += L(`M${f1(x0)},${f1(y)} L${f1(x1)},${f1(y)}`, 2.2);
    o += teethGrid(x0, x1, y0 + 1, y1 - 1, cols);
    return o;
  };
  const sweat = (x, y, sz = 10) => drop(x, y, sz, '#86ccf2');
  const dMouth = (cx, yTop, hw, hh, { teeth = true, tongue = true, cols = 4 } = {}) => {
    const o = [];
    const outer = `M${f1(cx - hw)},${f1(yTop)} Q${f1(cx)},${f1(yTop + 4)} ${f1(cx + hw)},${f1(yTop)} ` +
      `Q${f1(cx + hw * 0.88)},${f1(yTop + hh)} ${f1(cx)},${f1(yTop + hh)} ` +
      `Q${f1(cx - hw * 0.88)},${f1(yTop + hh)} ${f1(cx - hw)},${f1(yTop)} Z`;
    o.push(P(outer, INK, INK, 3.6));
    if (tongue) o.push(ell(cx + 1, yTop + hh * 0.72, hw * 0.44, Math.max(4, hh * 0.2), '#cc566a'));
    if (teeth) {
      const tw = hw * 0.84, th = Math.min(11, hh * 0.34);
      o.push(P(`M${f1(cx - tw)},${f1(yTop + 2)} Q${f1(cx)},${f1(yTop + 5.5)} ${f1(cx + tw)},${f1(yTop + 2)} ` +
        `L${f1(cx + tw * 0.94)},${f1(yTop + th)} Q${f1(cx)},${f1(yTop + th + 3.5)} ${f1(cx - tw * 0.94)},${f1(yTop + th)} Z`,
        '#ffffff', 'none', 0));
      o.push(teethGrid(cx - tw * 0.92, cx + tw * 0.92, yTop + 2, yTop + th + 2, cols));
    }
    return o;
  };
  const lidEye = (ex, ey, w = 15, h = 11, px = 0, py = 1, tilt = 0) => [
    `<path d="M${f1(ex + px - w * 0.56)},${f1(ey + py)} A${f1(w * 0.56)},${f1(h)} 0 0,0 ${f1(ex + px + w * 0.56)},${f1(ey + py)} Z" fill="${INK}"/>`,
    brush(ex - w, ey + tilt, ex, ey - 1.6 + tilt * 0.35, ex + w, ey - tilt * 0.4, 5.2, { tip: 0.42 }),
  ];
  const ovalEye = (ex, ey, rx = 8.2, ry = 11.4, px = 0, py = 0, hi = false) => [
    ell(ex + px, ey + py, rx, ry, INK),
    ...(hi ? [ell(ex + px - rx * 0.32, ey + py - ry * 0.36, rx * 0.28, ry * 0.24, '#ffffff')] : []),
  ];
  const whiteEye = (ex, ey, rx = 16, ry = 18, prx = 4.2, pry = 4.6, px = 0, py = 0, sw = 4.4) => [
    ell(ex, ey, rx, ry, '#ffffff', INK, sw),
    ell(ex + px, ey + py, prx, pry, INK),
  ];
  const happyArc = (ex, ey, hw = 14, arch = 14, w = 6.2) => [
    brush(ex - hw, ey + 5, ex, ey - arch, ex + hw, ey + 5, w, { tip: 0.46 }),
  ];
  const tiredClosed = (ex, ey, hw = 14, dip = 7, w = 5.4) => [
    brush(ex - hw, ey - 1, ex, ey + dip, ex + hw, ey - 1, w, { tip: 0.44 }),
  ];
  const eyeBag = (ex, ey, w = 14, col = '#9c96a8') => L(`M${f1(ex - w)},${f1(ey)} Q${f1(ex)},${f1(ey + 7)} ${f1(ex + w)},${f1(ey)}`, 2.6, col, 0.85);
  const softShut = (ex, ey, s = 1, hw = 13) => [
    brush(ex - s * hw, ey - 4, ex, ey + 2.5, ex + s * hw, ey - 1, 5.2, { tip: 0.42 }),
    L(`M${f1(ex - s * (hw - 2))},${f1(ey + 6)} Q${f1(ex)},${f1(ey + 3)} ${f1(ex + s * (hw - 2))},${f1(ey + 6)}`, 2.8, '#8d8699', 0.75),
  ];
  const squintLid = (ex, ey, s = 1, hw = 15, slant = 4) => [
    `<path d="M${f1(ex - 7.5)},${f1(ey + 2)} A7.5,6.8 0 0,0 ${f1(ex + 7.5)},${f1(ey + 2)} Z" fill="${INK}"/>`,
    brush(ex - s * hw, ey + slant, ex, ey - 2, ex + s * hw, ey - slant * 0.5, 5.6, { tip: 0.42 }),
  ];
  const miniShockTicks = (cx, hy) => [
    L(`M${f1(cx - 122)},${f1(hy - 58)} L${f1(cx - 142)},${f1(hy - 72)}`, 5.2),
    L(`M${f1(cx - 128)},${f1(hy - 22)} L${f1(cx - 150)},${f1(hy - 26)}`, 4.8),
    L(`M${f1(cx + 122)},${f1(hy - 58)} L${f1(cx + 142)},${f1(hy - 72)}`, 5.2),
    L(`M${f1(cx + 128)},${f1(hy - 22)} L${f1(cx + 150)},${f1(hy - 26)}`, 4.8),
  ];
  const headTint = (cx, hy, col, op = 0.25) => `<circle cx="${f1(cx)}" cy="${f1(hy)}" r="96" fill="${col}" fill-opacity="${op}" clip-path="none"/>`;

  // All custom sandbox faces: return { over, under?, rot?, sx?, sy?, skin? } in R=100 head space
  // NOTE: Organizer baseline uses native locked `k:smug` and `deadInside` directly!
  const SANDBOX_FACES = {
    // -------- ORGANIZER (baseline + clean executive variants) --------
    org_unimpressed: (cx, hy) => {
      const o = [];
      for (const [i, s] of [[0, -1], [1, 1]]) {
        const ex = cx + s * 32, ey = hy - 14;
        o.push(...lidEye(ex, ey, 16, 10, 0, 1, s * 1.2));
        o.push(brow(ex - s * 16, ey - 18, ex, ey - 19, ex + s * 16, ey - 17, 7.6));
      }
      // Subtle mouth hidden just below walrus edge
      o.push(brush(cx - 16, hy + 48, cx, hy + 45, cx + 16, hy + 49, 5.2, { tip: 0.45 }));
      return { over: o };
    },
    org_brow_up: (cx, hy) => {
      const o = [];
      const exL = cx - 32, exR = cx + 32, ey = hy - 14;
      o.push(...lidEye(exL, ey, 16, 10, 2, 1, 2));
      o.push(...ovalEye(exR, ey, 8, 10.5, 2, 0, false));
      o.push(brow(exL - 16, ey - 16, exL, ey - 17, exL + 16, ey - 15, 7.6));
      o.push(brow(exR - 16, ey - 26, exR, ey - 37, exR + 16, ey - 27, 7.6));
      o.push(brush(cx - 10, hy + 52, cx + 4, hy + 53, cx + 16, hy + 46, 4.8, { tip: 0.42 }));
      return { over: o };
    },

    // -------- FRED LORZ (bib 11, pencil stache at y~12..18 -> mouth starts >= y+27!) --------
    lorz_parade_grin: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 32, ey = hy - 16;
        o.push(...happyArc(ex, ey, 15, 16, 6.2));
        o.push(brow(ex - 16, ey - 26, ex, ey - 34, ex + 16, ey - 26, 7.2));
      }
      o.push(...dMouth(cx, hy + 29, 32, 34, { teeth: true, tongue: true, cols: 4 }));
      return { over: o, rot: -3 };
    },
    lorz_cheeky_smirk: (cx, hy) => {
      const o = [];
      const exL = cx - 32, exR = cx + 32, ey = hy - 14;
      o.push(...lidEye(exL, ey, 15, 10.5, 3, 1, 1.5));
      o.push(...lidEye(exR, ey, 15, 10.5, 3, 1, -0.5));
      o.push(brow(exL - 15, ey - 18, exL, ey - 21, exL + 15, ey - 18, 7.2));
      o.push(brow(exR - 15, ey - 24, exR, ey - 34, exR + 15, ey - 22, 7.2));
      o.push(brush(cx - 20, hy + 40, cx + 4, hy + 52, cx + 26, hy + 30, 6.2, { bias: 0.62, tip: 0.35 }));
      o.push(L(`M${f1(cx + 24)},${f1(hy + 26)} Q${f1(cx + 29)},${f1(hy + 31)} ${f1(cx + 26)},${f1(hy + 36)}`, 2.6));
      return { over: o, rot: -4 };
    },
    lorz_playful_wink: (cx, hy) => {
      const o = [];
      const exL = cx - 32, exR = cx + 32, ey = hy - 14;
      o.push(...happyArc(exL, ey, 15, 14, 6.2));
      o.push(...lidEye(exR, ey, 15, 11.5, 2, 1, -1));
      o.push(brow(exL - 15, ey - 21, exL, ey - 29, exL + 15, ey - 22, 7.2));
      o.push(brow(exR - 15, ey - 25, exR, ey - 35, exR + 15, ey - 24, 7.2));
      o.push(...dMouth(cx + 2, hy + 30, 26, 28, { teeth: true, tongue: true, cols: 4 }));
      return { over: o, rot: -5 };
    },
    lorz_caught_sheepish: (cx, hy) => {
      const o = [];
      for (const [i, s] of [[0, -1], [1, 1]]) {
        const ex = cx + s * 32, ey = hy - 14;
        o.push(...whiteEye(ex, ey, 13.5, 15, 4.8, 5.4, 5.5, 2, 4));
        o.push(brow(ex - s * 15, ey - 28, ex, ey - 27, ex + s * 15, ey - 20, 6.8));
      }
      o.push(teethBox(cx, hy + 42, 23, 9.5, 4, 2));
      o.push(sweat(cx + 76, hy - 34, 9.5));
      return { over: o, rot: 3 };
    },

    // -------- THOMAS HICKS (bib 20, exhausted / glazed / buffering — NO slapstick KO!) --------
    hicks_buffering: (cx, hy) => {
      const o = [];
      for (const [i, s] of [[0, -1], [1, 1]]) {
        const ex = cx + s * 32, ey = hy - 14;
        o.push(...whiteEye(ex, ey, 16.5, 17, 3.0, 3.4, s * 1.5, -1, 4.2));
        // Flat tired upper lid line just touching top edge
        o.push(brush(ex - 16, ey - 10, ex, ey - 11.5, ex + 16, ey - 9.5, 4.8, { tip: 0.45 }));
        o.push(eyeBag(ex, ey + 21, 13));
        o.push(brow(ex - s * 16, ey - 24, ex, ey - 25, ex + s * 16, ey - 27, 6.4));
      }
      o.push(brush(cx - 13, hy + 42, cx, hy + 41, cx + 13, hy + 42, 5.0, { tip: 0.48 }));
      o.push(sweat(cx + 74, hy - 36, 9));
      return { over: o, skin: 'sbPale' };
    },
    hicks_glazed: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 32, ey = hy - 10;
        o.push(...whiteEye(ex, ey, 15, 13, 3.4, 3.6, s * 2.5, 3, 4));
        o.push(P(`M${f1(ex - 16)},${f1(ey - 2)} Q${f1(ex)},${f1(ey - 6)} ${f1(ex + 16)},${f1(ey - 2)} Q${f1(ex)},${f1(ey - 16)} ${f1(ex - 16)},${f1(ey - 2)} Z`, '#eceff4', 'none', 0));
        o.push(brush(ex - 17, ey - 2, ex, ey - 5, ex + 17, ey - 1.5, 5.2, { tip: 0.45 }));
        o.push(eyeBag(ex, ey + 17, 13));
        o.push(brow(ex - s * 15, ey - 22, ex, ey - 20, ex + s * 15, ey - 14, 6.4));
      }
      o.push(ell(cx, hy + 42, 10, 12.5, INK), ell(cx, hy + 48, 5.5, 3.5, '#cc566a'));
      o.push(sweat(cx + 76, hy - 30, 9.5));
      return { over: o, rot: 6, skin: 'sbPale' };
    },
    hicks_grit: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 14;
        o.push(...squintLid(ex, ey, s, 15, 4));
        o.push(eyeBag(ex, ey + 14, 11));
        o.push(brow(ex - s * 16, ey - 23, ex, ey - 21, ex + s * 16, ey - 14, 7));
      }
      o.push(teethBox(cx, hy + 38, 22, 11, 4, 2));
      o.push(sweat(cx + 76, hy - 38, 10), sweat(cx - 78, hy - 22, 6.5));
      return { over: o, rot: -3 };
    },
    hicks_dizzy_soft: (cx, hy) => {
      const o = [];
      for (const [i, s] of [[0, -1], [1, 1]]) {
        const ex = cx + s * 32, ey = hy - 12;
        if (i === 0) {
          let d = `M${f1(ex)},${f1(ey)}`;
          for (let a = 0; a < Math.PI * 4.4; a += 0.3) {
            const r = 1.15 * a;
            d += ` L${f1(ex + Math.cos(a) * r)},${f1(ey + Math.sin(a) * r)}`;
          }
          o.push(L(d, 3.8, INK));
        } else {
          o.push(...whiteEye(ex, ey, 14, 14, 3.2, 3.2, -3, -2, 4));
        }
        o.push(eyeBag(ex, ey + 18, 11));
        o.push(brow(ex - s * 15, ey - 24, ex, ey - 21, ex + s * 15, ey - 14, 6.4));
      }
      o.push(L(`M${f1(cx - 18)},${f1(hy + 42)} q6,-5 12,0 q6,5 12,0 q6,-5 12,0`, 4.8));
      o.push(sweat(cx + 76, hy - 32, 9));
      return { over: o, rot: 7, skin: 'sbPale' };
    },

    // -------- TRAINER (`banker`, raised `bowler`, `roundGlasses` centered y=-9 r=20, `handlebar` y~14..32!) --------
    trainer_calm: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 36, ey = hy - 9;
        o.push(...lidEye(ex, ey, 12, 8.5, 0, 1, s * 0.8));
        o.push(brow(ex - s * 14, ey - 24, ex, ey - 28, ex + s * 14, ey - 26, 6.4));
      }
      o.push(brush(cx - 12, hy + 42, cx + 2, hy + 49, cx + 16, hy + 38, 5.2, { bias: 0.6, tip: 0.36 }));
      return { over: o };
    },
    trainer_sly: (cx, hy) => {
      const o = [];
      const exL = cx - 36, exR = cx + 36, ey = hy - 9;
      o.push(...happyArc(exL, ey + 1, 11.5, 9, 5.2));
      o.push(...lidEye(exR, ey, 12, 9, 2, 1, 0.5));
      o.push(brow(exL - 14, ey - 22, exL, ey - 25, exL + 14, ey - 23, 6.4));
      o.push(brow(exR - 14, ey - 26, exR, ey - 33, exR + 14, ey - 26, 6.4));
      o.push(brush(cx - 12, hy + 42, cx + 4, hy + 51, cx + 18, hy + 36, 5.5, { bias: 0.62, tip: 0.34 }));
      return { over: o, rot: -3 };
    },
    trainer_focus: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 36, ey = hy - 8;
        o.push(...ovalEye(ex, ey, 5.4, 6.2, -3.5, 2.5, false));
        o.push(brow(ex - s * 14, ey - 21, ex, ey - 24, ex + s * 14, ey - 26, 6.8));
      }
      o.push(brush(cx - 10, hy + 43, cx, hy + 42, cx + 10, hy + 43, 4.8, { tip: 0.46 }));
      return { over: o };
    },
    trainer_concerned: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 36, ey = hy - 9;
        o.push(...ovalEye(ex, ey, 6.2, 8.2, 0, 0, true));
        o.push(brow(ex - s * 14, ey - 28, ex, ey - 27, ex + s * 14, ey - 20, 6.4));
      }
      o.push(L(`M${f1(cx - 13)},${f1(hy + 44)} q4,-4 8.5,0 q4.5,4 9,0 q4,-4 8.5,0`, 4.4));
      o.push(sweat(cx + 78, hy - 22, 8.5));
      return { over: o };
    },

    // -------- FÉLIX CARVAJAL (`kepi` raised brimY=-66, `chevron` stache y~10..24 -> mouth strictly y>=31..80!) --------
    carvajal_shock_wide: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 32, ey = hy - 9;
        o.push(...whiteEye(ex, ey, 16, 17, 3.2, 3.4, 0, 0, 4.4));
        o.push(brow(ex - 14, ey - 25, ex, ey - 31, ex + 14, ey - 25, 6.5));
      }
      o.push(ell(cx, hy + 48, 12, 16, INK), ell(cx, hy + 56, 7, 4.5, '#cc566a'));
      o.push(...miniShockTicks(cx, hy));
      o.push(sweat(cx + 74, hy - 14, 9));
      return { over: o };
    },
    carvajal_bounded_jawdrop: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 32, ey = hy - 10;
        o.push(...whiteEye(ex, ey, 17, 18.5, 3.0, 3.2, 0, 0, 4.5));
        o.push(brow(ex - 15, ey - 26, ex, ey - 32, ex + 15, ey - 26, 6.5));
      }
      // Tall open oval STRICTLY inside chin outline (top +30, bottom +79 — well inside head bottom ~+92!)
      const d = `M${f1(cx - 21)},${f1(hy + 32)} Q${f1(cx)},${f1(hy + 29)} ${f1(cx + 21)},${f1(hy + 32)} ` +
        `Q${f1(cx + 24)},${f1(hy + 77)} ${f1(cx)},${f1(hy + 79)} ` +
        `Q${f1(cx - 24)},${f1(hy + 77)} ${f1(cx - 21)},${f1(hy + 32)} Z`;
      o.push(P(d, INK, INK, 3.6));
      o.push(P(`M${f1(cx - 17)},${f1(hy + 34)} Q${f1(cx)},${f1(hy + 31.5)} ${f1(cx + 17)},${f1(hy + 34)} L${f1(cx + 16)},${f1(hy + 41)} Q${f1(cx)},${f1(hy + 39)} ${f1(cx - 16)},${f1(hy + 41)} Z`, '#ffffff', 'none', 0));
      o.push(ell(cx, hy + 68, 11.5, 6, '#cc566a'));
      o.push(...miniShockTicks(cx, hy));
      return { over: o, sy: 1.03 };
    },
    carvajal_startled: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 8;
        o.push(...whiteEye(ex, ey, 14.5, 15.5, 4.0, 4.2, 1.5, 7, 4.2));
        o.push(brow(ex - s * 14, ey - 26, ex, ey - 25, ex + s * 14, ey - 19, 6.5));
      }
      o.push(ell(cx, hy + 46, 10, 12.5, INK), ell(cx, hy + 52, 5.5, 3.2, '#cc566a'));
      o.push(sweat(cx + 76, hy - 14, 9), sweat(cx - 78, hy - 4, 6.5));
      return { over: o, rot: 4 };
    },
    carvajal_cheerful: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 32, ey = hy - 8;
        o.push(...happyArc(ex, ey, 14, 13, 6.0));
        o.push(brow(ex - 14, ey - 22, ex, ey - 28, ex + 14, ey - 22, 6.4));
      }
      o.push(...dMouth(cx, hy + 34, 24, 24, { teeth: true, tongue: true, cols: 4 }));
      return { over: o, rot: -4 };
    },

    // -------- UNIFIED MARATHON RUNNERS (HIT: Mann Gulch / Railroads / WWI Tree palette!) --------
    run_stoic_grit: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 14;
        o.push(...squintLid(ex, ey, s, 15, 5));
        o.push(brow(ex - s * 16, ey - 22, ex, ey - 20, ex + s * 16, ey - 13, 7.2));
      }
      o.push(teethBox(cx, hy + 36, 21, 10.5, 4, 2));
      o.push(sweat(cx + 74, hy - 34, 8.5));
      return { over: o };
    },
    run_sun_squint: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 12;
        o.push(...lidEye(ex, ey, 15, 8.5, 0, 1, s * 2.5));
        o.push(eyeBag(ex, ey + 14, 11));
        o.push(brow(ex - s * 16, ey - 19, ex, ey - 17, ex + s * 16, ey - 11, 7));
      }
      o.push(brush(cx - 15, hy + 44, cx, hy + 35, cx + 15, hy + 44, 5.2, { tip: 0.42 }));
      o.push(sweat(cx - 72, hy - 36, 8.5));
      return { over: o, rot: -3 };
    },
    run_drained_sigh: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 10;
        o.push(...tiredClosed(ex, ey, 14, 7.5, 5.6));
        o.push(eyeBag(ex, ey + 14, 10));
        o.push(brow(ex - s * 14, ey - 22, ex, ey - 20, ex + s * 14, ey - 13, 6.2));
      }
      o.push(ell(cx, hy + 40, 8, 10, INK));
      // Subtle exhale puff
      o.push(L(`M${f1(cx + 16)},${f1(hy + 38)} Q${f1(cx + 30)},${f1(hy + 32)} ${f1(cx + 36)},${f1(hy + 42)}`, 2.6, '#b0b8c4', 0.8));
      return { over: o, rot: 4 };
    },
    run_panting_tilt: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 12;
        o.push(...lidEye(ex, ey, 15, 9.5, 0, 1, s * -1.2));
        o.push(eyeBag(ex, ey + 16, 11));
        o.push(brow(ex - s * 15, ey - 24, ex, ey - 21, ex + s * 15, ey - 14, 6.6));
      }
      o.push(P(`M${f1(cx - 14)},${f1(hy + 30)} Q${f1(cx)},${f1(hy + 25)} ${f1(cx + 14)},${f1(hy + 30)} Q${f1(cx + 12)},${f1(hy + 52)} ${f1(cx)},${f1(hy + 52)} Q${f1(cx - 12)},${f1(hy + 52)} ${f1(cx - 14)},${f1(hy + 30)} Z`, INK, INK, 3.2));
      o.push(ell(cx, hy + 45, 7, 4, '#cc566a'));
      o.push(sweat(cx + 76, hy - 32, 9));
      return { over: o, rot: 6 };
    },
    run_heavy_daze: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 32, ey = hy - 8;
        o.push(...lidEye(ex, ey, 15, 7.5, 0, 1, 0));
        o.push(eyeBag(ex, ey + 13, 12));
        o.push(brow(ex - s * 15, ey - 18, ex, ey - 19, ex + s * 15, ey - 17, 6.2));
      }
      o.push(brush(cx - 14, hy + 40, cx, hy + 41, cx + 14, hy + 40, 4.8, { tip: 0.45 }));
      return { over: o, rot: -4, skin: 'sbPale' };
    },
    run_strained_push: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 14;
        o.push(...squintLid(ex, ey, s, 14, 3));
        o.push(brow(ex - s * 16, ey - 20, ex, ey - 18, ex + s * 16, ey - 11, 7.6));
      }
      o.push(teethBox(cx, hy + 36, 20, 10, 4, 2));
      o.push(sweat(cx + 74, hy - 36, 8.5), sweat(cx - 76, hy - 20, 6.5));
      return { over: o, rot: 3 };
    },
    run_dust_cough: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 12;
        o.push(...softShut(ex, ey, s, 14));
        o.push(brow(ex - s * 15, ey - 22, ex, ey - 20, ex + s * 15, ey - 14, 6.6));
      }
      o.push(ell(cx, hy + 38, 12, 10.5, INK), ell(cx, hy + 42, 6, 3.5, '#cc566a'));
      o.push(L(`M${f1(cx + 22)},${f1(hy + 36)} q10,-8 18,-2 M${f1(cx + 24)},${f1(hy + 44)} q12,2 20,-4`, 3, '#b5a892', 0.85));
      return { over: o, rot: -5 };
    },
    run_weary_glance: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 12;
        o.push(...whiteEye(ex, ey, 12.5, 11.5, 4.2, 4.5, -4.5, 1.5, 3.8));
        o.push(eyeBag(ex, ey + 15, 10));
        o.push(brow(ex - s * 15, ey - 22, ex, ey - 21, ex + s * 15, ey - 17, 6.2));
      }
      o.push(L(`M${f1(cx - 13)},${f1(hy + 42)} q6.5,-4 13,0 q6.5,4 13,0`, 4.6));
      o.push(sweat(cx - 72, hy - 32, 8.5));
      return { over: o, rot: 2 };
    },
    run_collapsed_beat: (cx, hy) => {
      const o = [];
      for (const s of [-1, 1]) {
        const ex = cx + s * 31, ey = hy - 10;
        o.push(...tiredClosed(ex, ey, 14, 7, 5.4));
        o.push(eyeBag(ex, ey + 13, 10));
        o.push(brow(ex - s * 14, ey - 20, ex, ey - 19, ex + s * 14, ey - 16, 6));
      }
      o.push(brush(cx - 12, hy + 40, cx, hy + 43, cx + 12, hy + 38, 4.8, { tip: 0.45 }));
      return { over: o, rot: 8, skin: 'sbPale' };
    },
  };

  // Extra subtle pale gradient for Hicks / exhausted beats
  const sandboxDefs = () => `
    <linearGradient id="sbPale" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f7f6f4"/><stop offset="0.6" stop-color="#ebeef2"/><stop offset="1" stop-color="#d5dbe4"/>
    </linearGradient>`;

  // Sandbox facial accessory wrappers (NO edits to locked face_gear.mjs!)
  const f = v => (+v).toFixed(1);
  const ring = (x, y, r, fill, sw = 5, col = INK) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" stroke="${col}" stroke-width="${sw}"/>`;
  const slL = (d, sw = 3.4, col = INK) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // Clean Trainer glasses centered at y=-9, r=20 (well below raised bowler brim, clear of handlebar!)
  const trainerGlasses = ({ view }) => [
    ...(view === 'side' ? [] : [slL('M-58,-11 L-98,-20 M58,-11 L98,-20', 4.6)]),
    ...[-1, 1].map(s => `<circle cx="${f(s * 36)}" cy="-9" r="20" fill="#dff1fa" fill-opacity="0.16" stroke="${INK}" stroke-width="5.5"/>`),
    slL('M-16,-11 Q0,-18 16,-11', 4.6),
    slL('M-46,-18 q6,-6 12,-5 M26,-18 q6,-6 12,-5', 2.6, '#ffffff'),
  ];

  // Clean pencil stache lifted subtly higher (y~12..18) so open grins never touch it
  const cleanPencil = ({ col }) => [
    slL('M-26,18 Q-13,11 -3,16 M3,16 Q13,11 26,18', 8.2, INK),
    slL('M-26,18 Q-13,11 -3,16 M3,16 Q13,11 26,18', 4.0, col),
  ];

  // Clean bowler with raised brimY (-64) AND proportional dome crown + snug shine streak inside the dome!
  const cleanBowler = PP => {
    const y = -64, w = PP.widthAt(-52) * 0.92, top = y - 56, c = '#2c262c', bc = '#6d1d22';
    const brimD = `M${f(-w - 26)},${f(y - 1)} Q${f(-w * 0.5)},${f(y + 18)} 0,${f(y + 12)} Q${f(w * 0.5)},${f(y + 18)} ${f(w + 26)},${f(y - 1)} Q0,${f(y - 12)} ${f(-w - 26)},${f(y - 1)} Z`;
    const domeD = `M${f(-w)},${f(y)} C${f(-w)},${f(top - 18)} ${f(w)},${f(top - 18)} ${f(w)},${f(y)} Q0,${f(y + 10)} ${f(-w)},${f(y)} Z`;
    const bandD = `M${f(-w)},${f(y - 14)} Q0,${f(y - 5)} ${f(w)},${f(y - 14)} L${f(w)},${f(y)} Q0,${f(y + 10)} ${f(-w)},${f(y)} Z`;
    return [
      P(brimD, c, INK, 7.2),
      P(domeD, c, INK, 8.2),
      P(bandD, bc, INK, 4.8),
      slL(`M${f(-w + 8)},${f(y - 7)} Q0,${f(y + 2)} ${f(w - 8)},${f(y - 7)}`, 2.0, tint(bc, 0.45)),
      brush(-w * 0.62, y - 24, -w * 0.56, top + 12, -w * 0.2, top - 2, 5.8, { col: '#8d8898', tip: 0.2 }),
    ];
  };

  // Clean kepi with raised brimY (-66) AND gently tucked peak (len=28 vs 40) so brows & eyes ALWAYS show!
  const cleanKepi = PP => {
    const v = PP.view, y = -66, w = PP.widthAt(-56) + 2, top = PP.crownY - 40, c = '#32486b', bc = '#e0b040';
    const crown = `M${f(-w)},${f(y)} L${f(-w * 0.84)},${f(top)} Q0,${f(top - 8)} ${f(w * 0.84)},${f(top)} L${f(w)},${f(y)} Q0,${f(y + 10)} ${f(-w)},${f(y)} Z`;
    const bandD = `M${f(-w)},${f(y - 14)} Q0,${f(y - 5)} ${f(w)},${f(y - 14)} L${f(w)},${f(y)} Q0,${f(y + 10)} ${f(-w)},${f(y)} Z`;
    const peakSvg = v === 'back' ? [] : v === 'side'
      ? [P(`M${f(w - 14)},${f(y - 10)} L${f(w + 32)},${f(y - 1)} Q${f(w + 36)},${f(y + 8)} ${f(w + 26)},${f(y + 10)} L${f(w - 14)},${f(y + 4)} Z`, '#2a2630', INK, 6.2)]
      : [P(`M${f(-w + 8)},${f(y - 2)} Q0,${f(y + 24)} ${f(w - 8)},${f(y - 2)} Q0,${f(y + 6)} ${f(-w + 8)},${f(y - 2)} Z`, '#2a2630', INK, 6.2)];
    return [
      P(crown, c, INK, 8.2),
      P(bandD, shade(c, 0.7), INK, 5.2),
      slL(`M${f(-w * 0.84)},${f(top + 6)} Q0,${f(top - 2)} ${f(w * 0.84)},${f(top + 6)}`, 2.8, bc),
      ...(v === 'back' ? [] : [slL(`M-11,${f(y - 34)} L11,${f(y - 20)} M11,${f(y - 34)} L-11,${f(y - 20)}`, 3.6, bc)]),
      ...peakSvg,
    ];
  };

  // Build sandbox specs cloned cleanly from locked marathon cast specs
  function buildSandboxSpecs(baseCastMap) {
    const base = spec => ({ form: 'standard', face: 'standard', views: true, sideFarArm: true, faceShadow: true, ...spec });
    return {
      // 1. ORGANIZER — UNCHANGED KF1/KF6 BASELINE (faceShadow: false just like marathon.mjs!)
      organizer: { ...baseCastMap.organizer, faceShadow: false },

      // 2. FRED LORZ — clean pencil stache slightly higher + subtle hit rim shadow
      lorz: faceGear.withFace(
        hairLib.withHair(base({ name: 'lorz', label: 'Fred Lorz', size: 'standard', outfit: 'm_lorz' }), 'sidePart', {
          col: '#4a2f1e',
        }),
        { stache: cleanPencil, col: '#4a2f1e' }
      ),

      // 3. THOMAS HICKS — subtle hit rim shadow, crisp slickBack + stubble
      hicks: faceGear.withFace(
        hairLib.withHair(base({ name: 'hicks', label: 'Thomas Hicks', size: 'thin', outfit: 'm_hicks' }), 'slickBack', {
          col: '#3b2920',
        }),
        { beard: 'stubble', col: '#3b2920' }
      ),

      // 4. TRAINER — clean proportional raised bowler (brimY: -64), sleek roundGlasses centered at y=-9 r=20, handlebar clear!
      trainer: faceGear.withFace(
        hairLib.withHair(base({ name: 'trainer', label: "Hicks's Trainer", size: 'standard', outfit: 'banker' }), 'sidePart', {
          col: '#4b3628',
          hat: cleanBowler,
          brimY: -64,
        }),
        { stache: 'handlebar', acc: [trainerGlasses], col: '#4b3628' }
      ),

      // 5. FÉLIX CARVAJAL — raised clean kepi (brimY: -66, tucked peak), chevron stache clear above mouth!
      carvajal: faceGear.withFace(
        hairLib.withHair(base({ name: 'carvajal', label: 'Félix Carvajal', size: 'thin', outfit: 'grandad' }), 'curlyCrop', {
          col: '#2d2320',
          hat: cleanKepi,
          brimY: -66,
        }),
        { stache: 'chevron', col: '#2d2320' }
      ),

      // 6. SAMPLE RUNNERS — unified subtle hit rim shadow
      runner_a: hairLib.withHair(base({ name: 'runner_a', label: 'Runner #4', size: 'thin', outfit: 'm_run_a' }), 'buzz', { col: '#3a2c24' }),
      runner_b: hairLib.withHair(base({ name: 'runner_b', label: 'Runner #7', size: 'standard', outfit: 'm_run_b' }), 'curlyCrop', { col: '#5c3c28' }),
      runner_c: hairLib.withHair(base({ name: 'runner_c', label: 'Runner #14', size: 'thin', outfit: 'm_run_c' }), 'sidePart', { col: '#2b2422' }),
    };
  }

  // Unique prefix counter so multiple inline <svg> cards on one HTML sheet NEVER share gradient/clipPath/filter IDs!
  let svgSeq = 0;
  const scopeSvgIds = (svg, pfx) => {
    const ids = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
    if (!ids.size) return svg;
    let out = svg;
    for (const id of ids) {
      const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out
        .replace(new RegExp(`\\bid="${esc}"`, 'g'), `id="${pfx}${id}"`)
        .replace(new RegExp(`url\\(#${esc}\\)`, 'g'), `url(#${pfx}${id})`)
        .replace(new RegExp(`href="#${esc}"`, 'g'), `href="#${pfx}${id}"`);
    }
    return out;
  };

  // Render one character SVG string (clean standalone SVG for sheet placement)
  function renderPortraitSvg(spec, { faceKey, view = 'front', dir = 1, W = 380, H = 560, useSandboxFace = true, frame = 'bust' } = {}) {
    const S = castkit.buildChar({ ...spec, face: 'standard' }, 300);
    S.view = view;
    S.dir = dir;
    S.faceShadow = spec.faceShadow !== false;
    S.extraDefs = (S.extraDefs || '') + memes.memeDefs() + sandboxDefs();

    // Attach hairBack / faceTop / face cleanly matching puppets.mjs
    const keepSpec = spec;
    const isKit = typeof faceKey === 'string' && faceKey.startsWith('k:');
    const isNativeMeme = !useSandboxFace && typeof faceKey === 'string' && !isKit && memes.MEMES[faceKey];
    const isSandboxMeme = useSandboxFace && typeof faceKey === 'string' && SANDBOX_FACES[faceKey];

    if (isSandboxMeme || isNativeMeme) {
      const fn = isSandboxMeme ? SANDBOX_FACES[faceKey] : memes.MEMES[faceKey];
      delete S.face;
      delete S.faceExtras;
      S.meme = (cx, hy2, v = {}) => {
        const M = fn(cx, hy2);
        const Hh = { cx, hy: hy2, R: 100, ...v };
        return {
          ...M,
          under: [...(keepSpec.headBack ? keepSpec.headBack(Hh) : []), ...(M.under || [])],
          over: [...(M.over || []), ...(keepSpec.faceTop ? keepSpec.faceTop(Hh) : [])],
        };
      };
    } else if (isKit) {
      delete S.meme;
      const kName = faceKey.slice(2);
      S.face = { expr: kName };
      S.slideExtras = true;
      S.hairBack = ({ cx, hy: h2, view: vv, dir: dd, turn }) =>
        keepSpec.headBack ? keepSpec.headBack({ cx, hy: h2, R: 100, view: vv, dir: dd, turn }) : [];
      S.faceExtras = ({ cx, hy: h2, view: vv, dir: dd, turn }) =>
        keepSpec.faceTop ? keepSpec.faceTop({ cx, hy: h2, R: 100, view: vv, dir: dd, turn }) : [];
    } else {
      delete S.meme;
      S.face = { expr: 'standard' };
    }

    const res = char2d.drawCharacter(S);
    // Bust crop focuses sharply on head + shoulders + upper bib; full shows head-to-toe proportions!
    const vb = frame === 'full'
      ? '10 -175 580 1225'
      : frame === 'head'
      ? '60 -155 480 545'
      : '45 -155 510 780';
    const raw = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb}">` +
      `<defs>${res.defs}</defs>${res.body}</svg>`;
    return scopeSvgIds(raw, `sb${++svgSeq}_`);
  }

  return { SANDBOX_FACES, buildSandboxSpecs, renderPortraitSvg };
}
