/* winter.js — Frozen Wilderness.
 * Blue hour on the shore of a frozen lake. Aurora curtains ripple over snow-capped mountains, snow-laden pines
 * stand on both shores, the ice shows cracks, sheen and glints, and three layers of snowfall are blown by gusts.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var skyFn = P.skyLUT([[0, [8, 12, 40]], [0.28, [26, 40, 92]], [0.46, [92, 120, 178]], [0.52, [168, 188, 222]], [1, [168, 188, 222]]]);
  var HORIZON = 0.467;

  function aurora(nx, ny, t, out) {
    if (ny > 0.46) return;
    var ph = nx * 6 + t * 0.25 + Math.sin(nx * 2.3 - t * 0.15) * 1.6, cur = 0.5 + 0.5 * Math.sin(ph);
    var yc = 0.22 + 0.07 * Math.sin(nx * 4 + t * 0.2), d = (ny - yc) / 0.075;
    var prof = Math.exp(-d * d) + 0.5 * Math.exp(-Math.pow((ny - yc + 0.09) / 0.12, 2));
    var I = cur * prof * (0.7 + 0.3 * Math.sin(nx * 22 + t * 0.7)), v = P.clamp((0.3 - ny) / 0.3, 0, 1);
    out[0] += (50 * (1 - v) + 160 * v) * I * 0.9; out[1] += (255 * (1 - v) + 70 * v) * I * 0.8; out[2] += (160 * (1 - v) + 255 * v) * I * 0.8;
  }

  G.register('winter', 'Winter — Frozen Wilderness', function () {
    var rng = P.makeRng(12), pines = [], reeds, rocks, snow = [], mist, yawShift = 0;
    return {
      world: { cfg: { bgKind: KIND.DUST, bgHz: 1.0, exposure: 1.45, vignette: 0.33, fogColor: [160, 182, 220], fogDensity: 0.0065, fogStart: 18 } },
      init: function (w) {
        var hz = w.cfg.hz; hz[KIND.SNOW] = 3; hz[KIND.SPARK] = 8; hz[KIND.LEAF] = 1.4; hz[KIND.LIGHT] = 1.4;
        w.sky = function (nx, ny, t, out) {
          skyFn(ny, out);
          var st = P.star(Math.floor(nx * 240), Math.floor(ny * 96), t, 0.99) * (1 - sstep(0.05, 0.4, ny)); out[0] += 220 * st; out[1] += 220 * st; out[2] += 255 * st;
          aurora(nx, ny, t, out);
          var x = nx * 3 + yawShift;                                   // two ridgelines of snow-capped mountains
          var far = HORIZON - (0.07 + 0.15 * P.fbm(x * 1.2 + 4, 1.5)), near = HORIZON - (0.03 + 0.1 * P.fbm(x * 2.0 + 9, 6.5));
          if (ny > far) { var lit = P.clamp((ny - far) / 0.05, 0, 1); out[0] = 150 + 70 * (1 - lit) - 70 * lit; out[1] = 168 + 62 * (1 - lit) - 62 * lit; out[2] = 208 + 40 * (1 - lit) - 20 * lit; }
          if (ny > near) { var l2 = P.clamp((ny - near) / 0.05, 0, 1); out[0] = 214 * (1 - l2) + 74 * l2; out[1] = 226 * (1 - l2) + 94 * l2; out[2] = 246 * (1 - l2) + 140 * l2; }
        };
        w.floor = {
          y: 0, maxDist: 800,
          fn: function (x, z, t, zc, out) {
            var n = P.fbm(x * 0.2, z * 0.2);
            if (z < 7 || z > 135) {                                     // snowy shores
              var s = 0.88 + 0.2 * n, g = P.hash2(Math.floor(x * 4), Math.floor(z * 4) + Math.floor(t * 3)) > 0.985 ? 1 : 0;
              out[0] = 222 * s + 30 * g; out[1] = 232 * s + 20 * g; out[2] = 250 * s + 5 * g; return g ? KIND.SPARK : KIND.DENSE;
            }
            var sheen = 0.65 + 0.55 * P.vnoise(x * 0.15, z * 0.15), crackN = Math.abs(P.vnoise(x * 0.5, z * 0.5) - 0.5), crack = 1 - sstep(0.0, 0.03, crackN);
            var drift = sstep(0.6, 0.72, P.fbm(x * 0.12 + 20, z * 0.12)), edge = 1 - sstep(7, 11, z);
            var ar = 0.5 + 0.5 * Math.sin(x * 0.06 + t * 0.25);                         // faint aurora tint on the ice
            var r = 52 * sheen + 28 * ar * 0.4 + 190 * crack, gg = 108 * sheen + 90 * ar * 0.4 + 200 * crack, b = 140 * sheen + 60 * ar * 0.4 + 215 * crack;
            r += (228 - r) * (drift + edge); gg += (238 - gg) * (drift + edge); b += (252 - b) * (drift + edge);
            var gl = P.hash2(Math.floor(x * 2), Math.floor(z * 2) + Math.floor(t * 3)) > 0.987 ? 1 : 0;
            out[0] = r + 160 * gl; out[1] = gg + 170 * gl; out[2] = b + 160 * gl;
            return gl ? KIND.SPARK : (drift + edge > 0.5 ? KIND.DENSE : KIND.LIGHT);
          }
        };
        var i, mk = function (r, tall) { return P.treePine(r, { h: tall, tiers: 8, col: [18, 66, 62], snow: 0.88, perTier: 130 }); };
        var big = [mk(rng, 11), mk(rng, 9), mk(rng, 12), mk(rng, 8)];
        for (i = 0; i < 26; i++) pines.push({ v: big[i % 4], x: (i % 2 ? 1 : -1) * rng.f(9, 44), z: rng.f(4, 80), s: rng.f(0.8, 1.35), far: false });
        var small = [mk(rng, 7), mk(rng, 9), mk(rng, 6)];
        for (i = 0; i < 70; i++) pines.push({ v: small[i % 3], x: rng.f(-130, 130), z: rng.f(136, 168), s: rng.f(1.1, 1.8), far: true });
        reeds = new P.Cluster();
        for (i = 0; i < 60; i++) {
          var rx = rng.f(-14, 14), rz = rng.f(0.5, 5);
          for (var b = 0; b < 7; b++) { var ang = rng.f(0, TAU), hh = rng.f(0.7, 1.6); for (var s = 1; s <= 4; s++) reeds.add(rx + Math.cos(ang) * 0.09 * s, hh * s / 4, rz + Math.sin(ang) * 0.09 * s, s === 4 ? 240 : 150, s === 4 ? 244 : 130, s === 4 ? 250 : 90, s === 4 ? KIND.SNOW : KIND.GRASS, 0.05, s / 4); }
        }
        reeds.finish(rng);
        rocks = new P.Cluster();
        [[-5, 3, 1.3], [6.5, 2.2, 1.0], [11, 4.5, 1.6]].forEach(function (r) { for (var k = 0; k < 160; k++) { var d = P.dirv(rng), q = rng.f(0.9, 1.1); rocks.add(r[0] + d[0] * r[2], Math.abs(d[1]) * r[2] * 0.7, r[1] + d[2] * r[2], 226 * q, 236 * q, 250 * q, KIND.SNOW, 0.14, 0); } });
        rocks.finish(rng);
        snow = [
          new P.Drift({ n: 260, hx: 10, top: 9, ground: 0, zn: 0.8, zf: 9, fall: [0.9, 1.6], drift: 1.2, flutter: 0.5, size: 0.07, kind: KIND.SNOW, colors: [[255, 255, 255], [225, 238, 255]], seed: 1 }),
          new P.Drift({ n: 440, hx: 24, top: 12, ground: 0, zn: 9, zf: 40, fall: [0.7, 1.3], drift: 1.4, flutter: 0.45, size: 0.09, kind: KIND.SNOW, colors: [[255, 255, 255], [225, 238, 255]], seed: 2 }),
          new P.Drift({ n: 420, hx: 70, top: 22, ground: 0, zn: 40, zf: 130, fall: [0.6, 1.1], drift: 1.5, flutter: 0.4, size: 0.3, kind: KIND.SNOW, colors: [[255, 255, 255], [225, 238, 255]], seed: 3 })
        ];
        mist = new P.Drift({ n: 36, hx: 44, top: 3.4, ground: 0.2, zn: 10, zf: 120, fall: [0, 0], drift: 0.5, flutter: 0.3, size: 6, kind: KIND.DUST, colors: [[176, 204, 238]], additive: true, amt: 0.07, seed: 5 });
      },
      update: function (w, t, dt) {
        var yaw = Math.sin(t * 0.07) * 0.14; yawShift = yaw * 1.6;
        w.setCamera(Math.sin(t * 0.05) * 1.5, 2.1 + Math.sin(t * 0.6) * 0.02, -4, yaw, -0.025, 72);
        var gust = 0.8 + 1.4 * Math.pow(Math.max(0, Math.sin(t * 0.2)), 2);
        for (var i = 0; i < snow.length; i++) { snow[i].o.drift = 1.3 * gust; snow[i].update(w, dt, t); snow[i].draw(w, t); }
        for (i = 0; i < pines.length; i++) { var p = pines[i]; P.emit(w, p.v, p.x, 0, p.z, { scale: p.s, amp: 0.07 * gust, frac: p.far ? 0.22 : (p.z > 40 ? 0.45 : 0.9) }); }
        P.emit(w, reeds, 0, 0, 0, { amp: 0.22 * gust }); P.emit(w, rocks, 0, 0, 0, {});
        mist.update(w, dt, t); mist.draw(w, t);
        w.glow(w.W * 0.5, w.H * 0.52, 360, 120, 150, 230, 0.2);
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
