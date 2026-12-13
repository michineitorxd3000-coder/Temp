/* autumn.js — Golden Forest.
 * Low amber sun, a path buried in fallen leaves, maples/oaks/birches in red-orange-gold, and gusts of wind
 * that sweep falling leaves sideways in waves (the gust strength itself is animated).
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  var RED = [[196, 48, 30], [222, 74, 28], [170, 36, 28]];
  var ORANGE = [[236, 124, 30], [246, 150, 36], [220, 100, 26]];
  var GOLD = [[246, 190, 50], [232, 168, 40], [252, 210, 80]];
  var BROWN = [[160, 92, 40], [186, 116, 44], [132, 80, 38]];
  var ALL = RED.concat(ORANGE, GOLD, BROWN);
  var skyFn = P.skyLUT([[0, [104, 138, 182]], [0.4, [190, 190, 190]], [0.65, [250, 206, 140]], [1, [250, 190, 120]]]);

  G.register('autumn', 'Autumn — Golden Forest', function () {
    return G.forestScene({
      seed: 33, speed: 0.75, camH: 1.6, fov: 70, treeCount: 100, flutter: 0.02, exposure: 1.4, vignette: 0.32,
      path: { w: 1.45, amp: 1.7 },
      fog: { color: [238, 196, 142], density: 0.0125, start: 5 },
      sky: function (nx, ny, t, out) {
        skyFn(ny, out);
        var d = Math.hypot(nx - 0.2, (ny - 0.3) * 1.5), b = Math.max(0, 1 - d * 2.0);
        out[0] += 90 * b; out[1] += 55 * b; out[2] += 10 * b;
      },
      light: function () { return [1.1, 0.98, 0.82]; },
      floor: function (x, z, pd, pw, t, zc, out) {
        var edge = sstep(pw * 1.0, pw * 1.7, pd);
        var n = P.fbm(x * 0.3, z * 0.3);
        var dapple = 0.72 + 0.55 * P.vnoise(x * 0.5 + t * 0.08, z * 0.5) * P.vnoise(x * 0.22, z * 0.22 + t * 0.02) * 1.5;
        var br = 96 + 34 * n, bg = 92 + 26 * n, bb = 46 + 12 * n;          // dry grass / soil
        var h = P.hash2(Math.floor(x * 5), Math.floor(z * 5)), dens = 0.97 - 0.9 * edge;   // leaf cover: thick on the path
        if (h < dens) { var c = ALL[Math.floor(h / dens * ALL.length) % ALL.length]; br = c[0] * (0.8 + 0.3 * n); bg = c[1] * (0.8 + 0.3 * n); bb = c[2] * (0.8 + 0.3 * n); }
        out[0] = br * dapple; out[1] = bg * dapple; out[2] = bb * dapple;
        return h < dens ? KIND.LEAF : KIND.GRASS;
      },
      grass: { density: 2.4, range: 7.5, height: 0.8, clear: 1.2, colors: [[150, 120, 50], [176, 130, 50], [120, 96, 44], [196, 150, 60]] },
      sway: { grass: 0.18, tree: 0.18 },
      trees: [
        { weight: 3, variants: 5, make: function (r) { return P.treeDecid(r, { h: r.f(5.5, 7.5), pal: RED.concat(ORANGE), crownN: 900, cr: 2.0, spread: 2.3, bark: [78, 54, 40], leaf: 0.105 }); } },
        { weight: 3, variants: 5, make: function (r) { return P.treeDecid(r, { h: r.f(6, 8.5), pal: GOLD.concat(ORANGE), crownN: 900, cr: 2.2, spread: 2.5, bark: [92, 66, 44], leaf: 0.105 }); } },
        { weight: 2.2, variants: 4, make: function (r) { return P.treeDecid(r, { h: r.f(6.5, 9), pal: BROWN.concat(ORANGE), crownN: 860, cr: 2.4, spread: 2.8, bark: [70, 52, 38], leaf: 0.11 }); } },
        { weight: 2, variants: 4, make: function (r) { return P.treeDecid(r, { h: r.f(7.5, 10), pal: GOLD, crownN: 700, cr: 1.5, spread: 1.7, bark: [232, 228, 214], leaf: 0.1 }); } },
        { weight: 2.4, variants: 4, dmin: 1.6, dmax: 7, scale: 0.8, make: function (r) { return P.bush(r, { r: 0.8, n: 140, pal: r.next() < 0.5 ? RED : GOLD }); } }
      ],
      decor: function (tile, rng, S) {
        var L = tile.L, i, k;
        for (i = 0; i < 1800; i++) {          // loose leaves piled around the path
          var z = rng.f(0, L), pd = S.pathW(z) * rng.f(0.1, 2.3) * (rng.next() < 0.5 ? -1 : 1), c = rng.pick(ALL), s = rng.f(0.75, 1.15);
          tile.add(S.pathX(z) + pd, rng.f(0.02, 0.07), z, c[0] * s, c[1] * s, c[2] * s, KIND.LEAF, 0.075, 0.15);
        }
        for (i = 0; i < 14; i++) {            // fallen logs
          var lz = rng.f(0, L), side = rng.next() < 0.5 ? -1 : 1, lx = S.pathX(lz) + side * (S.pathW(lz) + rng.f(1.5, 5)), ang = rng.f(0, Math.PI), len = rng.f(1.2, 2.2);
          for (k = 0; k < 40; k++) {
            var u = rng.f(-0.5, 0.5) * len, a = rng.f(0, TAU), q = rng.f(0.7, 1.1);
            tile.add(lx + Math.cos(ang) * u + Math.cos(a) * 0.12, 0.14 + Math.sin(a) * 0.12, lz + Math.sin(ang) * u, 92 * q, 64 * q, 42 * q, KIND.WOOD, 0.09, 0);
          }
        }
        for (i = 0; i < 40; i++) {            // mushrooms
          var mz = rng.f(0, L), ms = rng.next() < 0.5 ? -1 : 1, mx = S.pathX(mz) + ms * (S.pathW(mz) + rng.f(0.6, 3));
          tile.add(mx, 0.05, mz, 230, 220, 200, KIND.WOOD, 0.05, 0); tile.add(mx, 0.11, mz, 200, 60, 40, KIND.DENSE, 0.1, 0);
        }
      },
      particles: function (w, S) {
        return [
          new P.Drift({ n: 260, hx: 14, top: 10, ground: 0.05, zn: 0.8, zf: 32, fall: [0.5, 1.3], drift: 1.8, flutter: 0.8, wy: 0.25, size: 0.1, kind: KIND.LEAF, colors: ALL, spin: 8, seed: 3 }),
          new P.Drift({ n: 120, hx: 24, top: 12, ground: 0.05, zn: 28, zf: 90, fall: [0.6, 1.4], drift: 1.8, flutter: 0.6, size: 0.18, kind: KIND.LEAF, colors: ALL, spin: 6, seed: 4 }),
          new P.Drift({ n: 130, hx: 9, top: 5, ground: 0.4, zn: 1.5, zf: 22, fall: [-0.04, 0.04], drift: 0.2, flutter: 0.3, size: 0.035, kind: KIND.SPARK, colors: [[255, 210, 120]], additive: true, amt: 0.8, seed: 9 }),
          new P.Drift({ n: 44, hx: 26, top: 2.6, ground: 0.2, zn: 4, zf: 70, fall: [0, 0], drift: 0.2, flutter: 0.25, size: 2.8, kind: KIND.DUST, colors: [[250, 200, 140]], additive: true, amt: 0.05, seed: 12 })
        ];
      },
      frame: function (w, t, dt, S) {
        var gust = 1 + 1.4 * Math.pow(Math.max(0, Math.sin(t * 0.33)), 3) + 0.4 * Math.sin(t * 1.3);   // wind comes in waves
        S.drifts[0].o.drift = 1.7 * gust; S.drifts[1].o.drift = 1.7 * gust;
        var sx = w.W * 0.2, sy = w.H * 0.3;
        w.glow(sx, sy, 320, 255, 170, 70, 0.5); w.glow(sx, sy, 62, 255, 236, 180, 0.7);
        for (var k = 0; k < 6; k++) {
          var a = 0.3 + k * 0.1 + Math.sin(t * 0.22 + k) * 0.02;
          w.beam(sx + k * 10, sy + 8, sx + Math.sin(a) * w.H * 1.9, sy + w.H * 1.1, 70 + k * 7, 255, 190, 90, 0.09 + 0.05 * Math.sin(t * 0.5 + k * 1.6));
        }
      }
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
