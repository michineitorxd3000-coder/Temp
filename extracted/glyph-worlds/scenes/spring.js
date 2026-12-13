/* spring.js — Enchanted Forest.
 * A sunlit blossom forest you walk through on a winding sandy path.
 * Layers: sky + sun glow + light shafts / ground floor with dappled shade / grass and wildflowers /
 * cherry, birch and oak trees swaying in gusts / drifting petals, pollen, ground mist / butterflies.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  var PINK = [[255, 183, 197], [255, 205, 214], [248, 160, 182], [255, 228, 234]];
  var GREEN = [[104, 182, 62], [126, 204, 76], [82, 156, 54], [148, 212, 98]];
  var DEEP = [[56, 132, 52], [74, 152, 58], [92, 168, 66]];
  var skyFn = P.skyLUT([[0, [112, 172, 232]], [0.45, [178, 214, 238]], [0.7, [246, 236, 206]], [1, [250, 232, 190]]]);

  G.register('spring', 'Spring — Enchanted Forest', function () {
    var butter = [];
    for (var i = 0; i < 6; i++) butter.push({ ph: i * 1.7, col: [[255, 214, 70], [120, 170, 255], [255, 250, 235], [255, 150, 90]][i % 4] });

    var S = G.forestScene({
      seed: 21, speed: 0.9, camH: 1.6, fov: 70, treeCount: 96, flutter: 0.014, exposure: 1.38, vignette: 0.3,
      path: { w: 1.15, amp: 1.5 },
      fog: { color: [226, 232, 206], density: 0.0105, start: 6 },
      sky: function (nx, ny, t, out) {
        skyFn(ny, out);
        var d = Math.hypot(nx - 0.78, (ny - 0.2) * 1.6);       // soft sun bloom in the sky
        var b = Math.max(0, 1 - d * 2.2); out[0] += 70 * b; out[1] += 60 * b; out[2] += 25 * b;
      },
      light: function (t) { return [1.06, 1.02, 0.93]; },
      floor: function (x, z, pd, pw, t, zc, out) {
        var edge = sstep(pw * 0.78, pw * 1.3, pd);
        var n = P.fbm(x * 0.33, z * 0.33);
        var dapple = 0.74 + 0.5 * P.vnoise(x * 0.55 + t * 0.12, z * 0.55 - t * 0.05) * P.vnoise(x * 0.2, z * 0.2 + t * 0.03) * 1.6;
        var gr = 62 + 40 * n, gg = 138 + 36 * n, gb = 50 + 20 * n;
        var sp = P.hash2(Math.floor(x * 4), Math.floor(z * 4));
        if (sp > 0.986 && edge > 0.8) { gr = 250; gg = sp > 0.993 ? 240 : 210; gb = sp > 0.993 ? 120 : 225; }      // tiny wild flowers
        var pn = 0.88 + 0.22 * P.vnoise(x * 3, z * 3);
        var pr = 198 * pn, pg = 168 * pn, pb = 124 * pn;
        if (P.hash2(Math.floor(x * 7), Math.floor(z * 7)) > 0.985) { pr = 255; pg = 196; pb = 208; }          // petals on the path
        out[0] = (pr + (gr - pr) * edge) * dapple; out[1] = (pg + (gg - pg) * edge) * dapple; out[2] = (pb + (gb - pb) * edge) * dapple;
        return edge > 0.5 ? KIND.GRASS : KIND.LIGHT;
      },
      grass: { density: 4.2, range: 7.5, height: 1, colors: [[70, 150, 52], [96, 176, 62], [58, 128, 46], [120, 190, 80]] },
      sway: { grass: 0.16, tree: 0.14 },
      trees: [
        { weight: 3.2, variants: 5, make: function (r) { return P.treeDecid(r, { h: r.f(4.6, 6.4), pal: PINK, blossom: [GREEN, 0.16], crownN: 820, cr: 1.5, bark: [86, 58, 54], leaf: 0.1 }); } },
        { weight: 2.0, variants: 4, make: function (r) { return P.treeDecid(r, { h: r.f(7, 9), pal: GREEN, blossom: [[[236, 246, 170]], 0.08], crownN: 760, cr: 1.5, spread: 1.6, bark: [226, 224, 210], leaf: 0.1 }); } },
        { weight: 2.0, variants: 4, make: function (r) { return P.treeDecid(r, { h: r.f(6.5, 9), pal: DEEP, crownN: 900, cr: 2.3, spread: 2.6, bark: [84, 62, 44], leaf: 0.11 }); } },
        { weight: 2.6, variants: 4, dmin: 1.5, dmax: 7, scale: 0.8, make: function (r) { return P.bush(r, { r: 0.8, n: 150, pal: r.next() < 0.5 ? PINK : GREEN }); } }
      ],
      decor: function (tile, rng, S) {
        var L = tile.L, i, k;
        var FL = [[255, 250, 240], [255, 214, 70], [186, 120, 230], [255, 120, 160], [120, 160, 255]];
        for (i = 0; i < 190; i++) {            // wildflower patches near the path
          var z = rng.f(0, L), side = rng.next() < 0.5 ? -1 : 1, cx = S.pathX(z) + side * (S.pathW(z) + rng.f(0.2, 3.5)), col = rng.pick(FL);
          for (k = 0; k < rng.i(5, 12); k++) {
            var fx = cx + rng.f(-0.6, 0.6), fz = z + rng.f(-0.6, 0.6), h = rng.f(0.2, 0.42);
            tile.add(fx, h * 0.5, fz, 60, 130, 50, KIND.GRASS, 0.04, 0.5);
            tile.add(fx, h, fz, col[0], col[1], col[2], KIND.LEAF, 0.075, 1);
            tile.add(fx + 0.04, h + 0.02, fz, col[0] * 0.9, col[1] * 0.9, col[2] * 0.9, KIND.LEAF, 0.05, 1);
          }
        }
        for (i = 0; i < 60; i++) {             // pebbles along the path edges
          var pz = rng.f(0, L), ps = rng.next() < 0.5 ? -1 : 1, q = rng.f(150, 190);
          tile.add(S.pathX(pz) + ps * S.pathW(pz) * rng.f(0.7, 1.2), 0.04, pz, q, q * 0.95, q * 0.88, KIND.STONE, 0.08, 0);
        }
      },
      particles: function (w, S) {
        return [
          new P.Drift({ n: 240, hx: 13, top: 9, ground: 0.05, zn: 1, zf: 30, fall: [0.3, 0.8], drift: 1.1, flutter: 0.55, wy: 0.15, size: 0.07, kind: KIND.LEAF, colors: PINK.concat([[255, 255, 255]]), spin: 7, seed: 5 }),
          new P.Drift({ n: 50, hx: 12, top: 8, ground: 0.05, zn: 1, zf: 26, fall: [0.5, 1.1], drift: 1.3, flutter: 0.4, size: 0.08, kind: KIND.LEAF, colors: GREEN, spin: 5, seed: 8 }),
          new P.Drift({ n: 140, hx: 9, top: 4.5, ground: 0.3, zn: 1.5, zf: 20, fall: [-0.05, 0.05], drift: 0.15, flutter: 0.35, wy: 0.2, size: 0.035, kind: KIND.SPARK, colors: [[255, 240, 170]], additive: true, amt: 0.8, seed: 9 }),
          new P.Drift({ n: 46, hx: 26, top: 2.4, ground: 0.2, zn: 4, zf: 70, fall: [0, 0], drift: 0.12, flutter: 0.25, size: 2.6, kind: KIND.DUST, colors: [[236, 240, 220]], additive: true, amt: 0.045, seed: 12 })
        ];
      },
      frame: function (w, t, dt, S, extra, camZ) {
        // sun, bloom and breathing light shafts through the canopy
        var sx = w.W * 0.78, sy = w.H * 0.2;
        w.glow(sx, sy, 300, 255, 232, 150, 0.42); w.glow(sx, sy, 70, 255, 252, 225, 1.3);
        for (var k = 0; k < 6; k++) {
          var a = 0.35 + k * 0.12 + Math.sin(t * 0.25 + k) * 0.02, len = w.H * 1.15;
          w.beam(sx - k * 12, sy + 10, sx - Math.sin(a) * len * 1.6, sy + Math.cos(a * 0.6) * len, 70 + k * 6, 255, 240, 170, 0.09 + 0.05 * Math.sin(t * 0.6 + k * 1.7));
        }
        // butterflies fluttering near the path
        for (var i = 0; i < butter.length; i++) {
          var b = butter[i], ph = b.ph + t * 0.55;
          var bx = w.cx + Math.sin(ph) * (2.4 + i * 0.25) + Math.sin(ph * 2.3) * 0.4, by = 0.6 + 0.5 * Math.sin(ph * 1.7 + i) + 0.3 * i * 0.1, bz = w.cz + 3.5 + i * 2.2 + Math.cos(ph * 0.8) * 1.2;
          var flap = Math.sin(t * 17 + i) * 0.16;
          w.push(bx, by, bz, 60, 40, 30, KIND.DENSE, 0.04);
          w.push(bx - 0.1 - flap, by + 0.03, bz, b.col[0], b.col[1], b.col[2], KIND.SPARK, 0.11, true);
          w.push(bx + 0.1 + flap, by + 0.03, bz, b.col[0], b.col[1], b.col[2], KIND.SPARK, 0.11, true);
        }
      }
    });
    return S;
  });
})(typeof window !== 'undefined' ? window : globalThis);
