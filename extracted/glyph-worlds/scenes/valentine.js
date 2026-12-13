/* valentine.js — Valentine's Sunset.
 * A hilltop meadow over a rose-gold sea at sunset. Heart-shaped blossom trees sway in the breeze, a park bench sits
 * under string lights, hearts drift upward in three depth layers, a giant heart of light beats in the sky,
 * doves fly past the sun, and the sun leaves a glittering path on the water.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var HORIZON = 0.485, SUN = { nx: 0.4, ny: 0.47 };
  var skyFn = P.skyLUT([[0, [64, 44, 120]], [0.22, [150, 70, 140]], [0.36, [232, 100, 130]], [0.44, [255, 150, 120]], [0.485, [255, 205, 140]], [1, [255, 205, 140]]]);
  var PINKS = [[255, 120, 160], [255, 170, 200], [236, 70, 110], [255, 220, 232], [220, 50, 90]];

  function heartTree(rng, S) {
    var c = new P.Cluster(), i;
    for (i = 0; i < 110; i++) { var y = rng.f(0, 4.2), a = rng.f(0, TAU), r = 0.2 * (1 - y / 8), q = rng.f(0.7, 1.1); c.add(Math.sin(y * 0.8) * 0.25 + Math.cos(a) * r, y, Math.sin(a) * r, 96 * q, 60 * q, 58 * q, KIND.WOOD, 0.12); }
    for (i = 0; i < 1200; i++) {
      var t = rng.f(0, TAU), k = Math.sqrt(rng.next());
      var hx = 16 * Math.pow(Math.sin(t), 3) * k, hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k;
      var col = rng.pick(PINKS), sh = 0.72 + 0.4 * (hy / 26 + 0.5);
      c.add(hx / 17 * S, 5.9 + hy / 17 * S, rng.f(-1.3, 1.3) * (1 - k * 0.4), col[0] * sh, col[1] * sh, col[2] * sh, rng.next() < 0.3 ? KIND.HEART : KIND.LEAF, 0.14);
    }
    return c.finish(rng);
  }
  function bench(rng) {
    var c = new P.Cluster(), wood = function () { var q = rng.f(0.85, 1.1); return [132 * q, 88 * q, 58 * q]; }, iron = function () { return [40, 36, 44]; };
    P.box(c, rng, -1.1, 0.45, 0, 2.2, 0.1, 0.6, 140, wood, KIND.WOOD, 0.08); P.box(c, rng, -1.1, 0.85, 0.55, 2.2, 0.6, 0.08, 120, wood, KIND.WOOD, 0.08);
    [[-1, 0], [1, 0], [-1, 0.55], [1, 0.55]].forEach(function (p) { P.box(c, rng, p[0] - 0.05 + p[0] * 0.05, 0, p[1], 0.1, 0.5, 0.08, 20, iron, KIND.WOOD, 0.08); });
    return c.finish(rng);
  }

  G.register('valentine', "Valentine's Day — Sunset Hearts", function () {
    var rng = P.makeRng(214), trees = [], bn, flowers, drifts = [], dove = [], clouds = [], i;
    return {
      world: { cfg: { bgKind: KIND.DUST, bgHz: 1.0, exposure: 1.35, vignette: 0.32, fogColor: [255, 190, 140], fogDensity: 0.0042, fogStart: 24 } },
      init: function (w) {
        var hz = w.cfg.hz; hz[KIND.HEART] = 2.4; hz[KIND.SPARK] = 7; hz[KIND.LEAF] = 1.6; hz[KIND.WAVE] = 2.4;
        w.sky = function (nx, ny, t, out) {
          skyFn(ny, out);
          var dx = (nx - SUN.nx) * 1200, dy = (ny - SUN.ny) * 672, d = Math.sqrt(dx * dx + dy * dy), b = Math.max(0, 1 - d / 460); b *= b;
          out[0] += 120 * b; out[1] += 60 * b; out[2] += 10 * b; if (d < 56) { out[0] = 255; out[1] = 240; out[2] = 190; }
        };
        w.floor = {
          y: 0, maxDist: 900,
          fn: function (x, z, t, zc, out) {
            var n = P.fbm(x * 0.3, z * 0.3);
            if (z < 34) {
              var g = 0.8 + 0.4 * n, sp = P.hash2(Math.floor(x * 3.5), Math.floor(z * 3.5)), warm = 1.1;
              out[0] = 112 * g * warm; out[1] = 124 * g; out[2] = 72 * g;
              if (sp > 0.985) { out[0] = 255; out[1] = sp > 0.993 ? 120 : 200; out[2] = sp > 0.993 ? 150 : 215; }
              return KIND.GRASS;
            }
            var dz = z - 34, d = P.clamp(dz / 90, 0, 1), rip = 0.5 + 0.5 * Math.sin(z * 0.9 + x * 0.35 - t * 1.4 + Math.sin(x * 0.1) * 2);
            var r = 220 - 110 * d, g = 100 - 40 * d, b = 140 - 10 * d, sh = 0.82 + 0.3 * rip;
            var sunX = (SUN.nx - 0.5) * 2 * 0.62 * zc, band = Math.exp(-Math.pow((x - sunX) / (4 + 0.14 * z), 2));
            var gl = P.hash2(Math.floor(x * 1.6), Math.floor(z * 1.6) + Math.floor(t * 5)) > 0.74 ? 1 : 0;
            out[0] = r * sh + 255 * band * (0.25 + 0.75 * gl); out[1] = g * sh + 190 * band * (0.25 + 0.75 * gl); out[2] = b * sh + 110 * band * (0.25 + 0.75 * gl);
            return band * gl > 0.35 ? KIND.SPARK : KIND.WAVE;
          }
        };
        trees = [{ v: heartTree(rng, 3.4), x: 6, z: 16, s: 1.0 }, { v: heartTree(rng, 3.4), x: -10, z: 25, s: 0.8 }, { v: heartTree(rng, 3.4), x: 17, z: 30, s: 0.7 }];
        bn = bench(rng);
        flowers = new P.Cluster();
        for (i = 0; i < 110; i++) {
          var fx = rng.f(-11, 11), fz = rng.f(0.8, 8), h = rng.f(0.35, 0.8), col = rng.pick([[230, 40, 70], [255, 110, 150], [255, 235, 240], [255, 170, 90]]);
          for (var s = 1; s <= 3; s++) flowers.add(fx, h * s / 3, fz, 50, 120, 60, KIND.GRASS, 0.04, s / 3);
          for (var k = 0; k < 5; k++) flowers.add(fx + rng.f(-0.07, 0.07), h + 0.04 + rng.f(0, 0.06), fz + rng.f(-0.07, 0.07), col[0], col[1], col[2], KIND.HEART, 0.09, 1);
        }
        flowers.finish(rng);
        drifts = [
          new P.Drift({ n: 80, hx: 10, top: 12, ground: 0.2, zn: 1, zf: 14, fall: [-1.0, -0.4], drift: 0.5, flutter: 0.7, size: 0.2, kind: KIND.HEART, colors: PINKS, spin: 4, seed: 1 }),
          new P.Drift({ n: 100, hx: 26, top: 18, ground: 0.2, zn: 14, zf: 46, fall: [-1.0, -0.4], drift: 0.5, flutter: 0.6, size: 0.36, kind: KIND.HEART, colors: PINKS, spin: 4, seed: 2 }),
          new P.Drift({ n: 80, hx: 60, top: 40, ground: 0.2, zn: 46, zf: 120, fall: [-1.6, -0.8], drift: 0.5, flutter: 0.6, size: 0.9, kind: KIND.HEART, colors: PINKS, spin: 4, seed: 3 }),
          new P.Drift({ n: 150, hx: 14, top: 10, ground: 0.05, zn: 1, zf: 30, fall: [0.3, 0.8], drift: 1.1, flutter: 0.5, size: 0.07, kind: KIND.LEAF, colors: [[255, 190, 210], [255, 255, 255]], spin: 6, seed: 4 }),
          new P.Drift({ n: 90, hx: 10, top: 5, ground: 0.4, zn: 1.5, zf: 24, fall: [-0.04, 0.04], drift: 0.15, flutter: 0.5, size: 0.04, kind: KIND.SPARK, colors: [[255, 220, 170]], additive: true, amt: 0.8, seed: 5 })
        ];
        for (i = 0; i < 2; i++) dove.push({ ph: i * 0.9 });
        for (i = 0; i < 6; i++) clouds.push({ c: P.cloud(rng, { r: rng.f(10, 18), n: 100, puffs: 6, col: [255, 160 + rng.f(0, 40), 150], kind: KIND.DENSE }), x: rng.f(-160, 160), y: rng.f(16, 34), z: rng.f(110, 170), sp: rng.f(0.4, 0.9) });
      },
      update: function (w, t, dt) {
        w.setCamera(Math.sin(t * 0.07) * 2.0, 2.5 + Math.sin(t * 0.5) * 0.02, -8, Math.sin(t * 0.06) * 0.05, 0.02, 70);
        var lm = { lr: 1.12, lg: 1.0, lb: 0.96 }, i, k;
        for (i = 0; i < clouds.length; i++) { var c = clouds[i], cx = ((c.x + t * c.sp + 220) % 440 + 440) % 440 - 220; P.emit(w, c.c, cx, c.y, c.z, { scale: 1.5, frac: 0.7 }); }
        for (i = 0; i < trees.length; i++) P.emit(w, trees[i].v, trees[i].x, 0, trees[i].z, Object.assign({ scale: trees[i].s, amp: 0.14, flutter: 0.02 }, lm));
        P.emit(w, bn, -2.5, 0, 10.5, { rot: 0 }); P.emit(w, flowers, 0, 0, 0, { amp: 0.2 });
        // lamp posts and string lights to the tree
        [[-5.2, 8.5], [1.0, 9.0]].forEach(function (p) { for (var h = 0; h < 16; h++) w.push(p[0], h * 0.2, p[1], 44, 40, 52, KIND.WOOD, 0.08, false); var f = 0.9 + 0.1 * Math.sin(t * 6 + p[0]); w.pushAdd(p[0], 3.3, p[1], 255 * f, 190 * f, 150 * f, KIND.FLAME, 0.4, false); w.glowAt(p[0], 3.3, p[1], 3.4, 255, 170, 140, 0.45 * f); });
        for (k = 0; k <= 36; k++) { var u = k / 36, lx = -5.2 + u * 11.2, ly = 3.3 + u * 0.7 - 1.1 * Math.sin(u * Math.PI), lz = 8.5 + u * 5.5, bl = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3 + k * 0.8)); w.pushAdd(lx, ly, lz, 255 * bl, (k % 2 ? 150 : 220) * bl, (k % 2 ? 170 : 150) * bl, KIND.SPARK, 0.1, false); if (k % 4 === 0) w.glowAt(lx, ly, lz, 1.0, 255, 190, 150, 0.14 * bl); }
        // giant heart of light, beating
        var beat = 1 + 0.1 * Math.pow(Math.max(0, Math.sin(t * 2.6)), 4), HX = 24, HY = 34, HZ = 110;
        for (k = 0; k < 160; k++) { var th = k / 160 * TAU, hx = 16 * Math.pow(Math.sin(th), 3), hy = 13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th); w.pushAdd(HX + hx * 0.9 * beat, HY + hy * 0.9 * beat, HZ, 255, 150, 190, KIND.HEART, 0.9, false); }
        w.glowAt(HX, HY, HZ, 26 * beat, 255, 120, 170, 0.28 * beat);
        // doves gliding by the sun
        for (i = 0; i < dove.length; i++) { var d = dove[i], a = t * 0.3 + d.ph, dx = -40 + ((t * 2.4 + i * 3) % 90), dy = 12 + Math.sin(a * 2) * 2 + i * 1.2, fl = Math.sin(t * 7 + i) * 0.5; w.push(dx, dy, 70 + i, 255, 255, 255, KIND.DENSE, 0.35, false); for (var sg = -1; sg <= 1; sg += 2) { w.push(dx - 0.2, dy + fl * 0.4, 70 + i + sg * 0.6, 250, 240, 245, KIND.DENSE, 0.3, false); w.push(dx - 0.4, dy + fl, 70 + i + sg * 1.2, 240, 220, 230, KIND.DENSE, 0.25, false); } }
        for (i = 0; i < drifts.length; i++) { drifts[i].update(w, dt, t); drifts[i].draw(w, t); }
        var sx = SUN.nx * w.W, sy = SUN.ny * w.H; w.glow(sx, sy, 380, 255, 150, 110, 0.5);
        for (k = 0; k < 5; k++) w.beam(sx - k * 6, sy, sx - 300 + k * 180, w.H * 1.05, 80, 255, 170, 130, 0.06 + 0.03 * Math.sin(t * 0.5 + k));
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
