/* newyear.js — New Year's Eve, City Skyline.
 * A night skyline across a river with thousands of glowing windows that switch on and off, a clock tower
 * counting toward midnight (a finale volley fires every 30 s), searchlights, rooftop beacon, confetti,
 * boats on the water, and fireworks mirrored in the river.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var skyFn = P.skyLUT([[0, [4, 5, 20]], [0.4, [16, 14, 44]], [0.6, [58, 34, 70]], [0.75, [126, 66, 74]], [1, [96, 52, 60]]]);
  var PAL = [[[255, 200, 80]], [[255, 70, 90], [255, 210, 210]], [[255, 80, 220]], [[80, 220, 255], [255, 255, 255]], [[120, 255, 140]], [[255, 255, 255], [255, 210, 90]], [[255, 150, 40]]];

  G.register('newyear', "New Year's Eve — City Skyline", function () {
    var rng = P.makeRng(2027), body = new P.Cluster(), win = new P.Cluster(), fw, lamps = [], boats = [], confetti, tower = {};
    return {
      world: { cfg: { bgKind: KIND.DUST, bgHz: 1.2, exposure: 1.5, vignette: 0.4, fogColor: [70, 40, 66], fogDensity: 0.0018, fogStart: 40 } },
      init: function (w) {
        var hz = w.cfg.hz; hz[KIND.SPARK] = 10; hz[KIND.DENSE] = 1.5; hz[KIND.WAVE] = 2.5; hz[KIND.LIGHT] = 1.5;
        w.sky = function (nx, ny, t, out) {
          skyFn(ny, out);
          var st = P.star(Math.floor(nx * 240), Math.floor(ny * 96), t, 0.988) * (1 - sstep(0.1, 0.55, ny));
          out[0] += 230 * st; out[1] += 230 * st; out[2] += 255 * st;
        };
        w.floor = {
          y: 0, maxDist: 600,
          fn: function (x, z, t, zc, out) {
            if (z < 9) {                                              // stone promenade with lamp pools
              var pool = 0, i; for (i = 0; i < lamps.length; i++) { var dx = x - lamps[i], dz = z - 5; pool += Math.exp(-(dx * dx + dz * dz) / 26); }
              var n = 0.85 + 0.2 * P.vnoise(x * 1.5, z * 1.5), tile = ((Math.floor(x / 1.6) + Math.floor(z / 1.6)) & 1) ? 0.9 : 1.1;
              out[0] = 34 * n * tile + 190 * pool; out[1] = 34 * n * tile + 140 * pool; out[2] = 48 * n * tile + 70 * pool;
              return KIND.STONE;
            }
            var rip = 0.5 + 0.5 * Math.sin(z * 1.3 + x * 0.6 - t * 2.1 + Math.sin(x * 0.2) * 2), streak = 0.5 + 0.5 * P.vnoise(x * 0.12, z * 0.05 - t * 0.35);
            var fall = Math.exp(-(z - 10) / 90);
            out[0] = (8 + 120 * streak * fall) * (0.75 + 0.5 * rip); out[1] = (18 + 70 * streak * fall) * (0.75 + 0.5 * rip); out[2] = (40 + 64 * streak * fall) * (0.75 + 0.5 * rip);
            var gl = P.hash2(Math.floor(x * 1.5), Math.floor(z * 1.5) + Math.floor(t * 4)) > 0.975 ? 1 : 0;
            out[0] += 180 * gl * fall; out[1] += 160 * gl * fall; out[2] += 140 * gl * fall;
            return gl ? KIND.SPARK : KIND.WAVE;
          }
        };
        // skyline
        var N = 70, i, x, k;
        for (i = 0; i < N; i++) {
          x = -200 + i * (400 / N) + rng.f(-2, 2);
          var bw = rng.f(9, 18), bh = rng.f(14, 40) * (1 + 1.1 * Math.exp(-Math.pow(x / 80, 2))), bz = rng.f(96, 150) + (i % 3) * 30, bd = rng.f(8, 14);
          if (Math.abs(x - 12) < 12 && bz < 140) continue;             // keep space for the clock tower
          var shade = rng.f(0.8, 1.25);
          P.box(body, rng, x, 0, bz, bw, bh, bd, Math.floor(bw * bh * 0.5), function (f, u, v) { var top = f === 3 ? 1.6 : 1; return [20 * shade * top, 24 * shade * top, 46 * shade * top]; }, KIND.DENSE, 0.4);
          for (var yy = 3; yy < bh - 1.5; yy += 3.2) for (var xx = 1.2; xx < bw - 0.8; xx += 2.4) {
            if (rng.next() < 0.22) continue;
            var warm = rng.next() < 0.75; win.add(x + xx, yy, bz - 0.05, warm ? 255 : 180, warm ? rng.f(180, 220) : 225, warm ? 110 : 255, KIND.SPARK, 0.5, 0);
          }
        }
        P.box(body, rng, 7.5, 0, 108, 9, 62, 9, 700, function (f) { return f === 3 ? [60, 52, 70] : [44, 40, 58]; }, KIND.DENSE, 0.4);
        for (k = 0; k < 220; k++) { var v = rng.next(), a = rng.f(0, TAU); body.add(12 + Math.cos(a) * 4.7 * (1 - v), 62 + v * 16, 112.5 + Math.sin(a) * 4.7 * (1 - v), 60, 54, 74, KIND.DENSE, 0.4, 0); }
        for (k = 0; k < 120; k++) body.add(-40 + rng.f(-0.3, 0.3), rng.f(0, 96), 120 + rng.f(-0.3, 0.3), 70, 70, 96, KIND.DENSE, 0.35, 0);    // antenna spire
        body.finish(rng); win.finish(rng);
        for (i = -6; i <= 6; i++) lamps.push(i * 8);
        fw = new G.Fireworks({ palettes: PAL, area: { x0: -70, x1: 70, z0: 80, z1: 128, y0: 0 }, burstY: [28, 62], rate: function (t) { var c = t % 30; return 0.7 + (c > 24 ? 3.2 : 0); }, scale: 1.35, size: 0.75, glowRadius: 60, seed: 17 });
        boats = [{ x: -60, sp: 1.2, z: 48, c: [255, 90, 90] }, { x: 40, sp: -0.9, z: 66, c: [90, 255, 160] }, { x: 0, sp: 0.7, z: 32, c: [255, 220, 90] }];
        confetti = new P.Drift({ n: 170, hx: 16, top: 16, ground: 0, zn: 3, zf: 46, fall: [0.7, 1.7], drift: 0.6, flutter: 1.3, wy: 0.3, size: 0.1, kind: KIND.SPARK, noFog: true, colors: [[255, 80, 120], [255, 220, 80], [90, 220, 255], [160, 255, 120], [255, 255, 255]], spin: 9, seed: 5 });
      },
      update: function (w, t, dt) {
        var i, cx = Math.sin(t * 0.06) * 8;
        w.setCamera(cx, 3.3, -6, Math.sin(t * 0.05) * 0.05, 0.17, 72);
        P.emit(w, body, 0, 0, 0, { noFog: false });
        // reflections of the whole skyline in the river
        P.emit(w, body, 0, 0, 0, { flip: true, wobble: 0.5, lr: 0.2, lg: 0.2, lb: 0.26, frac: 0.5, clipBelow: -16 });
        // windows switch on/off at random
        for (i = 0; i < win.n; i++) {
          var on = P.hash2(i, ((t * 0.22 + (i % 11) * 0.31) | 0)) > 0.22 ? 1 : 0.1;
          w.push(win.X[i], win.Y[i], win.Z[i], win.R[i] * on, win.G[i] * on, win.B[i] * on, KIND.SPARK, 0.5, true);
          if (on > 0.5 && win.Y[i] < 16) w.push(win.X[i] + Math.sin(t * 2 + i) * 0.5, -win.Y[i], win.Z[i], win.R[i] * 0.3, win.G[i] * 0.3, win.B[i] * 0.3, KIND.SPARK, 0.6, true);
        }
        // clock tower: face, ticks, sweeping hands
        var fx = 12, fy = 50, fz = 103.2, ang;
        for (i = 0; i < 12; i++) { ang = i / 12 * TAU; w.push(fx + Math.sin(ang) * 3.2, fy + Math.cos(ang) * 3.2, fz, 255, 236, 160, KIND.SPARK, 0.45, true); }
        for (i = 0; i < 40; i++) { ang = i / 40 * TAU; w.push(fx + Math.sin(ang) * 3.9, fy + Math.cos(ang) * 3.9, fz, 255, 220, 120, KIND.SPARK, 0.3, true); }
        var m = -((t % 30) / 30) * TAU * 1, hr = -0.04 + 0.0;
        for (i = 1; i <= 8; i++) { w.push(fx + Math.sin(m) * i * 0.4, fy + Math.cos(m) * i * 0.4, fz, 255, 250, 220, KIND.SPARK, 0.35, true); }
        for (i = 1; i <= 5; i++) { w.push(fx + Math.sin(hr) * i * 0.4, fy + Math.cos(hr) * i * 0.4, fz, 255, 200, 110, KIND.SPARK, 0.4, true); }
        w.glowAt(fx, fy, fz, 8, 255, 220, 140, 0.5);
        // spire beacon
        var bl = 0.5 + 0.5 * Math.sin(t * 3); w.pushAdd(-40, 96, 120, 255 * bl, 40 * bl, 40 * bl, KIND.SPARK, 0.9, false); w.glowAt(-40, 96, 120, 6, 255, 40, 40, 0.5 * bl);
        // lamps along the promenade
        for (i = 0; i < lamps.length; i++) { w.push(lamps[i], 2.4, 8.6, 70, 70, 84, KIND.WOOD, 0.1, true); w.push(lamps[i], 4.2, 8.6, 70, 70, 84, KIND.WOOD, 0.1, true); w.pushAdd(lamps[i], 4.6, 8.6, 255, 220, 150, KIND.SPARK, 0.3, false); w.glowAt(lamps[i], 4.6, 8.6, 3.4, 255, 200, 120, 0.5); }
        // boats with coloured lights
        for (i = 0; i < boats.length; i++) {
          var b = boats[i]; b.x += b.sp * dt; if (b.x > 90) b.x = -90; if (b.x < -90) b.x = 90;
          for (var q = -2; q <= 2; q++) w.push(b.x + q * 0.7, 0.35 + Math.sin(t * 1.4 + i) * 0.06, b.z, 30, 30, 40, KIND.DENSE, 0.5, true);
          w.pushAdd(b.x, 1.3, b.z, b.c[0], b.c[1], b.c[2], KIND.SPARK, 0.5, false); w.glowAt(b.x, 1.3, b.z, 3, b.c[0], b.c[1], b.c[2], 0.4);
          w.pushAdd(b.x, -0.5, b.z, b.c[0] * 0.3, b.c[1] * 0.3, b.c[2] * 0.3, KIND.SPARK, 0.7, false);
        }
        // searchlights
        for (i = 0; i < 3; i++) { var bx = w.W * (0.18 + i * 0.32); w.beam(bx, w.H * 0.58, bx + Math.sin(t * 0.5 + i * 2.1) * 280, -20, 52, 170, 190, 255, 0.07); }
        fw.update(w, dt, t); fw.draw(w, t, { mirror: true, mirrorDim: 0.3 });
        confetti.update(w, dt, t); confetti.draw(w, t);
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
