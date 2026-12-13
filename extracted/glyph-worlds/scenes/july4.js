/* july4.js — Independence Day, Lakeside Fireworks.
 * A wooden dock at night with string bunting and lanterns, a flag rippling in the breeze (a cloth grid driven by
 * travelling sine waves), pine-covered far shore, red/white/blue fireworks fired from a barge and mirrored in the lake,
 * fireflies, drifting smoke. Light on the water slowly cycles red, white and blue.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var skyFn = P.skyLUT([[0, [3, 5, 22]], [0.45, [10, 16, 48]], [0.66, [24, 34, 82]], [1, [30, 34, 70]]]);
  var RED = [235, 50, 60], WHITE = [250, 250, 255], BLUE = [60, 100, 245];
  var PAL = [[RED, WHITE], [BLUE], [WHITE], [RED], [BLUE, WHITE], [RED, BLUE], [WHITE, RED]];

  G.register('july4', 'Independence Day — Lakeside Fireworks', function () {
    var rng = P.makeRng(1776), dock, pines = [], fw, fly, smoke, bunting = [], lanterns = [], flagPts = [], i;
    return {
      world: { cfg: { bgKind: KIND.DUST, bgHz: 1.1, exposure: 1.55, vignette: 0.4, fogColor: [26, 32, 66], fogDensity: 0.004, fogStart: 20 } },
      init: function (w) {
        var hz = w.cfg.hz; hz[KIND.SPARK] = 10; hz[KIND.WAVE] = 2.5; hz[KIND.WOOD] = 0.8; hz[KIND.LEAF] = 1.5;
        w.sky = function (nx, ny, t, out) {
          skyFn(ny, out);
          var st = P.star(Math.floor(nx * 240), Math.floor(ny * 96), t, 0.987) * (1 - sstep(0.1, 0.55, ny));
          out[0] += 230 * st; out[1] += 230 * st; out[2] += 255 * st;
        };
        w.floor = {
          y: 0, maxDist: 700,
          fn: function (x, z, t, zc, out) {
            if (z < -3.5) { var g = 0.8 + 0.4 * P.vnoise(x * 0.8, z * 0.8); out[0] = 10 * g; out[1] = 24 * g; out[2] = 18 * g; return KIND.GRASS; }
            var rip = 0.5 + 0.5 * Math.sin(z * 1.3 + x * 0.5 - t * 1.9 + Math.sin(x * 0.2) * 2), ph = t * 0.15;
            var streak = 0.5 + 0.5 * P.vnoise(x * 0.1, z * 0.05 - t * 0.3), fall = Math.exp(-(z + 3) / 110);
            var tr = Math.max(0, Math.sin(x * 0.04 + ph)), tw = Math.max(0, Math.sin(x * 0.04 + ph + 2.1)), tb = Math.max(0, Math.sin(x * 0.04 + ph + 4.2));
            var k = (0.75 + 0.5 * rip);
            out[0] = (8 + 70 * streak * fall * (tr + tw)) * k; out[1] = (14 + 60 * streak * fall * tw) * k; out[2] = (36 + 110 * streak * fall * (tb + tw)) * k;
            var gl = P.hash2(Math.floor(x * 1.4), Math.floor(z * 1.4) + Math.floor(t * 4)) > 0.975 ? 1 : 0;
            out[0] += 170 * gl * fall; out[1] += 170 * gl * fall; out[2] += 190 * gl * fall;
            return gl ? KIND.SPARK : KIND.WAVE;
          }
        };
        // dock: planks, posts, rails
        dock = new P.Cluster();
        for (var z = -2; z < 18; z += 0.5) for (var x = -1.8; x <= 1.8; x += 0.14) { var q = rng.f(0.75, 1.1) * ((Math.floor(z * 2) % 2) ? 0.9 : 1.05); dock.add(x, 0.25, z + rng.f(-0.05, 0.05), 104 * q, 76 * q, 52 * q, KIND.WOOD, 0.13, 0); }
        for (var pz = -2; pz <= 18; pz += 4) for (var sd = -1; sd <= 1; sd += 2) { for (var h = 0; h < 12; h++) dock.add(sd * 1.9, 0.25 + h * 0.1, pz, 90, 66, 46, KIND.WOOD, 0.09, 0); lanterns.push([sd * 1.9, 1.5, pz]); }
        for (z = -2; z < 18; z += 0.25) for (sd = -1; sd <= 1; sd += 2) dock.add(sd * 1.9, 1.05, z, 84, 62, 44, KIND.WOOD, 0.07, 0);
        dock.finish(rng);
        // far shore pines in silhouette
        for (i = 0; i < 46; i++) pines.push({ x: rng.f(-190, 190), z: rng.f(170, 200), s: rng.f(1.5, 3), v: P.treePine(rng, { h: rng.f(6, 10), tiers: 6, col: [10, 18, 24], perTier: 70 }) });
        for (i = 0; i < 8; i++) pines.push({ x: rng.f(-45, -14), z: rng.f(12, 44), s: rng.f(1.1, 1.8), v: P.treePine(rng, { h: rng.f(8, 12), tiers: 8, col: [12, 24, 26], perTier: 120 }) });
        fw = new G.Fireworks({ palettes: PAL, area: { x0: -55, x1: 55, z0: 105, z1: 140, y0: 0 }, burstY: [26, 56], rate: function (t) { return 0.8 + ((t % 26) > 20 ? 3 : 0); }, scale: 1.9, size: 0.9, glowRadius: 75, seed: 4, types: ['peony', 'peony', 'ring', 'double', 'crackle', 'willow'] });
        fly = new P.Drift({ n: 70, hx: 12, top: 3.5, ground: 0.4, zn: 2, zf: 22, fall: [-0.03, 0.03], drift: 0.1, flutter: 0.9, wy: 0.4, size: 0.05, kind: KIND.SPARK, colors: [[210, 255, 110], [255, 230, 90]], additive: true, amt: 1.0, seed: 6 });
        smoke = new P.Drift({ n: 36, hx: 40, top: 30, ground: 12, zn: 60, zf: 130, fall: [0, 0], drift: 0.5, flutter: 0.3, size: 7, kind: KIND.DUST, colors: [[120, 120, 150]], additive: true, amt: 0.05, seed: 9 });
      },
      update: function (w, t, dt) {
        w.setCamera(Math.sin(t * 0.08) * 1.4, 2.5, -5.5, 0.04 * Math.sin(t * 0.06) - 0.05, 0.13, 72);
        P.emit(w, dock, 0, 0, 0, {});
        var k, u, v;
        for (i = 0; i < pines.length; i++) P.emit(w, pines[i].v, pines[i].x, 0, pines[i].z, { scale: pines[i].s, amp: 0.05, frac: pines[i].z > 100 ? 0.3 : 0.8 });
        // lanterns light up the dock
        for (i = 0; i < lanterns.length; i++) { var L = lanterns[i], fl = 0.85 + 0.15 * Math.sin(t * 6 + i * 2); w.pushAdd(L[0], L[1], L[2], 255 * fl, 190 * fl, 100 * fl, KIND.FLAME, 0.2, false); w.glowAt(L[0], L[1], L[2], 2.2, 255, 170, 80, 0.16 * fl); }
        // bunting strung across the dock, swaying
        for (var s = 0; s < 3; s++) {
          var zs = 3 + s * 6;
          for (k = 0; k <= 24; k++) {
            u = k / 24; var bx = -3.6 + u * 7.2, by = 4.0 - 0.9 * (1 - Math.pow(u * 2 - 1, 2)) + 0.12 * Math.sin(t * 1.5 + u * 5 + s), c = [RED, WHITE, BLUE][(k + s) % 3];
            w.push(bx, by, zs, 80, 70, 70, KIND.WOOD, 0.04, true);
            if (k % 2 === 0) for (var d = 0; d < 3; d++) w.push(bx + (d === 1 ? 0 : (d - 1) * 0.12), by - 0.16 - (d === 1 ? 0.34 : 0), zs + Math.sin(t * 2 + k) * 0.06, c[0], c[1], c[2], KIND.DENSE, 0.1, false);
            else w.pushAdd(bx, by - 0.05, zs, 255, 220, 140, KIND.SPARK, 0.07, false);
          }
        }
        // flag on a pole at the end of the dock: a cloth grid with travelling waves
        var px = -2.6, pz = 17.5, top = 7.6;
        for (k = 0; k < 34; k++) w.push(px, 0.25 + k * 0.22, pz, 150, 150, 160, KIND.WOOD, 0.07, false);
        var NU = 46, NV = 26;
        for (var a = 0; a < NU; a++) for (var b = 0; b < NV; b++) {
          u = a / (NU - 1); v = b / (NV - 1);
          var wave = Math.sin(u * 7 - t * 5.2 + v * 1.3) * 0.32 * u + Math.sin(u * 3.2 - t * 2.4) * 0.12 * u, slope = Math.cos(u * 7 - t * 5.2 + v * 1.3) * 0.3 * u;
          var fx = px + 0.05 + u * 4.2, fy = top - v * 2.3, fz = pz + wave;
          var col, canton = u < 0.4 && v < 0.538;
          if (canton) { col = BLUE; if ((a % 4 === 1) && (b % 4 === 1)) col = WHITE; }
          else col = (Math.floor(v * 13) % 2 === 0) ? RED : WHITE;
          var sh = 0.78 + 0.35 * slope + 0.1;
          w.push(fx, fy, fz, col[0] * sh, col[1] * sh, col[2] * sh, KIND.DENSE, 0.16, false);
        }
        fw.update(w, dt, t); fw.draw(w, t, { mirror: true, mirrorDim: 0.3 });
        fly.update(w, dt, t); fly.draw(w, t); smoke.update(w, dt, t); smoke.draw(w, t);
        // faint red/white/blue lighting wash that slowly rotates
        var ph = t * 0.25, cols = [RED, WHITE, BLUE];
        for (k = 0; k < 3; k++) { var amt = 0.05 + 0.05 * Math.max(0, Math.sin(ph + k * 2.1)); w.glow(w.W * (0.2 + 0.3 * k), w.H * 0.62, 340, cols[k][0], cols[k][1], cols[k][2], amt); }
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
