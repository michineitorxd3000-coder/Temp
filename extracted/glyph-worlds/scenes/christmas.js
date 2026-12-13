/* christmas.js — Snowy Village Christmas.
 * A cozy clearing at night: a tall decorated tree with twinkling coloured lights, baubles, garland and a glowing star;
 * a log cabin with flickering windows, rooftop lights, a wreath and chimney smoke; a snowman, lamp posts, presents,
 * pine woods, moon, falling snow — and every 45 s Santa's sleigh crosses the sky leaving a trail of sparkles.
 * Windows, lamps and tree lights all cast coloured pools of light onto the snow.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var skyFn = P.skyLUT([[0, [5, 8, 30]], [0.4, [16, 26, 66]], [0.6, [44, 56, 110]], [1, [60, 70, 120]]]);
  var COLS = [[255, 70, 60], [255, 200, 80], [90, 150, 255], [255, 255, 235], [90, 255, 150], [255, 120, 200]];
  var TREE = { x: -4.5, z: 15, h: 9.5, R: 3.3 };
  var CAB = { x: 6, z: 22 };

  function treeR(y) { var fr = P.clamp((y / TREE.h - 0.1) / 0.8, 0, 1); return TREE.R * Math.pow(1 - fr, 0.85) + 0.12; }

  function snowman(rng) {
    var c = new P.Cluster(), parts = [[0, 0.55, 0.62], [0, 1.45, 0.45], [0, 2.1, 0.32]], i;
    parts.forEach(function (p) { for (i = 0; i < 160; i++) { var d = P.dirv(rng), q = rng.f(0.9, 1.08), sh = 0.78 + 0.3 * (d[1] * 0.5 + 0.5); c.add(d[0] * p[2], p[1] + d[1] * p[2], d[2] * p[2], 240 * sh * q, 246 * sh * q, 255 * sh * q, KIND.DENSE, 0.1, 0); } });
    for (i = 0; i < 24; i++) c.add(-0.25 + i * 0.022, 1.78 + rng.f(-0.02, 0.02), -0.26 + Math.sin(i / 24 * 3) * 0.1, 220, 40, 50, KIND.DENSE, 0.08, 0);   // scarf
    for (i = 0; i < 8; i++) c.add(0, 2.1, -0.32 - i * 0.04, 255, 130, 30, KIND.DENSE, 0.06 - i * 0.004, 0);                                         // carrot
    c.add(-0.1, 2.2, -0.29, 20, 20, 20, KIND.DENSE, 0.05, 0); c.add(0.1, 2.2, -0.29, 20, 20, 20, KIND.DENSE, 0.05, 0);
    for (i = 0; i < 60; i++) { var a = rng.f(0, TAU), r = rng.f(0, 0.3); c.add(Math.cos(a) * r, 2.42 + (r < 0.2 ? 0.2 * (1 - r / 0.2) : 0), Math.sin(a) * r, 30, 30, 38, KIND.DENSE, 0.08, 0); }   // hat
    return c.finish(rng);
  }
  function presents(rng) {
    var c = new P.Cluster(), specs = [[-1.2, -0.4, 0.9, 0.7, [220, 50, 60], [250, 220, 90]], [0.1, 0.5, 0.7, 0.6, [60, 120, 230], [255, 255, 255]], [1.0, -0.6, 0.8, 0.8, [60, 170, 100], [230, 60, 70]], [-0.3, -1.3, 0.6, 0.5, [160, 90, 210], [250, 220, 90]], [1.8, 0.7, 0.55, 0.5, [250, 170, 50], [60, 90, 220]]];
    specs.forEach(function (s) {
      P.box(c, rng, s[0], 0, s[1], s[2], s[3], s[2], 130, function (f, u, v) { var rib = Math.abs(u - 0.5) < 0.09 || Math.abs(v - 0.5) < 0.09; return rib ? s[5] : s[4]; }, KIND.DENSE, 0.1);
      for (var k = 0; k < 14; k++) c.add(s[0] + s[2] / 2 + Math.cos(k / 14 * TAU) * 0.18, s[3] + 0.08 + Math.sin(k / 14 * TAU) * 0.08 * 0.3 + (k % 2) * 0.05, s[1] + s[2] / 2 + Math.sin(k / 14 * TAU) * 0.18, s[5][0], s[5][1], s[5][2], KIND.DENSE, 0.08, 0);
    });
    return c.finish(rng);
  }
  function cabin(rng) {
    var c = new P.Cluster(), i, sx = 8, sy = 3.6, sz = 6;
    P.box(c, rng, 0, 0, 0, sx, sy, sz, 900, function (f, u, v, x, y) { var lg = Math.floor(y * 3.2) % 2 ? 1 : 0.8, q = lg * rng.f(0.85, 1.1); return [104 * q, 66 * q, 40 * q]; }, KIND.WOOD, 0.13);
    for (i = 0; i < 1100; i++) {                                     // snowy roof
      var x = rng.f(-0.7, 8.7), z = rng.f(-0.6, 6.6), y = sy + 2.9 * (1 - Math.abs(x - 4) / 4.7);
      var top = rng.next() < 0.8, q = rng.f(0.9, 1.08);
      c.add(x, y + (top ? 0.12 : 0), z, top ? 238 * q : 60 * q, top ? 244 * q : 44 * q, top ? 255 * q : 40 * q, top ? KIND.DENSE : KIND.WOOD, 0.14, 0);
    }
    P.box(c, rng, 5.6, 5.4, 3.6, 1.1, 2.9, 1.1, 160, function (f, u, v, x, y) { return y > 2.7 ? [236, 242, 254] : [110, 64, 54]; }, KIND.DENSE, 0.12);   // chimney
    for (i = 0; i < 40; i++) { var a = i / 40 * TAU; c.add(4 + Math.cos(a) * 0.5, 1.9 + Math.sin(a) * 0.5, -0.06, 30, 110, 50, KIND.LEAF, 0.09, 0); if (i % 5 === 0) c.add(4 + Math.cos(a) * 0.5, 1.9 + Math.sin(a) * 0.5, -0.1, 230, 40, 50, KIND.DENSE, 0.1, 0); }   // wreath
    return c.finish(rng);
  }

  G.register('christmas', 'Christmas — Snowy Village', function () {
    var rng = P.makeRng(1225), tree, pines = [], man, gifts, cab, lights = [], ornaments = [], star, drifts, smoke, lampLights = [], eaves = [], i;
    var winds = [[1.0, 1.2, 2.4, 2.6], [5.4, 1.2, 6.8, 2.6]];       // window rects on the cabin front: x0,y0,x1,y1
    return {
      world: { cfg: { bgKind: KIND.DUST, bgHz: 1.1, exposure: 1.5, vignette: 0.42, fogColor: [54, 66, 120], fogDensity: 0.006, fogStart: 14 } },
      init: function (w) {
        var hz = w.cfg.hz; hz[KIND.SPARK] = 8; hz[KIND.SNOW] = 3; hz[KIND.FLAME] = 9; hz[KIND.LEAF] = 1.2;
        // light sources that tint the snow: x, z, colour, strength
        lampLights = [[TREE.x, TREE.z - 3, [255, 190, 120], 1.0, 9], [CAB.x + 2, CAB.z - 2, [255, 170, 80], 1.0, 8], [CAB.x + 6, CAB.z - 2, [255, 170, 80], 0.8, 7], [-12, 9, [255, 210, 130], 0.9, 6], [4, 6, [255, 210, 130], 0.9, 6]];
        w.sky = function (nx, ny, t, out) {
          skyFn(ny, out);
          var st = P.star(Math.floor(nx * 240), Math.floor(ny * 96), t, 0.986) * (1 - sstep(0.1, 0.5, ny)); out[0] += 230 * st; out[1] += 230 * st; out[2] += 255 * st;
          var dx = (nx - 0.78) * 1200, dy = (ny - 0.17) * 672, d = Math.sqrt(dx * dx + dy * dy), halo = Math.max(0, 1 - d / 240); halo *= halo;
          out[0] += 70 * halo; out[1] += 80 * halo; out[2] += 110 * halo;
          if (d < 30) { var c = P.vnoise(dx * 0.12, dy * 0.12) > 0.62 ? 0.85 : 1; out[0] = 250 * c; out[1] = 248 * c; out[2] = 225 * c; }
        };
        w.floor = {
          y: 0, maxDist: 600,
          fn: function (x, z, t, zc, out) {
            var n = P.fbm(x * 0.25, z * 0.25), s = 0.5 + 0.22 * n, r = 150 * s, g = 168 * s, b = 214 * s, k, L, d2, f, lr = 0, lg = 0, lb = 0;
            for (k = 0; k < lampLights.length; k++) { L = lampLights[k]; d2 = (x - L[0]) * (x - L[0]) + (z - L[1]) * (z - L[1]); f = Math.exp(-d2 / (L[4] * L[4])) * L[3]; lr += L[2][0] * f; lg += L[2][1] * f; lb += L[2][2] * f; }
            var tw = 0.75 + 0.25 * Math.sin(t * 2.3) * Math.sin(t * 0.9); var tf = Math.exp(-((x - TREE.x) * (x - TREE.x) + (z - TREE.z) * (z - TREE.z)) / 40);
            var tcol = COLS[Math.floor(((x * 0.7 + z * 0.4 + t * 0.6) % 6 + 6) % 6)];
            out[0] = r + lr * 0.6 + tcol[0] * tf * 0.35 * tw; out[1] = g + lg * 0.6 + tcol[1] * tf * 0.35 * tw; out[2] = b + lb * 0.5 + tcol[2] * tf * 0.35 * tw;
            var gl = P.hash2(Math.floor(x * 4), Math.floor(z * 4) + Math.floor(t * 3)) > 0.988 ? 1 : 0;
            out[0] += 150 * gl; out[1] += 150 * gl; out[2] += 150 * gl;
            return gl ? KIND.SPARK : KIND.DENSE;
          }
        };
        tree = P.treePine(rng, { h: TREE.h, r: TREE.R, tiers: 10, col: [18, 90, 52], snow: 0.1, perTier: 230 });
        // baubles and twinkle lights on the tree
        for (i = 0; i < 46; i++) { var y = rng.f(0.9, TREE.h * 0.86), a = rng.f(0, TAU), c = COLS[i % COLS.length]; ornaments.push({ y: y, a: a, c: c, r: treeR(y) * 0.92 }); }
        for (i = 0; i < 120; i++) { var y2 = rng.f(0.7, TREE.h * 0.93), a2 = rng.f(0, TAU); lights.push({ y: y2, a: a2, c: COLS[i % COLS.length], sp: rng.f(1.2, 3.6), ph: rng.f(0, TAU), r: treeR(y2) * 1.0 }); }
        star = new P.Cluster();
        for (i = 0; i < 90; i++) { var th = rng.f(0, TAU), rr = 0.5 * (0.42 + 0.58 * Math.pow(Math.abs(Math.cos(2.5 * (th + Math.PI / 2))), 1.4)) * Math.sqrt(rng.next()); star.add(Math.cos(th) * rr, TREE.h + 0.5 + Math.sin(th) * rr, 0, 255, 225, 120, KIND.SPARK, 0.1, 0); }
        star.finish(rng);
        gifts = presents(rng); cab = cabin(rng); man = snowman(rng);
        for (i = 0; i < 16; i++) { var u = i / 15; eaves.push([CAB.x - 0.7 + u * 9.4, 3.6 + 2.9 * (1 - Math.abs(-0.7 + u * 9.4 - 4) / 4.7) + 0.05, CAB.z - 0.6, COLS[i % COLS.length], rng.f(0, TAU)]); }
        var mk = function (h) { return P.treePine(rng, { h: h, tiers: 8, col: [12, 50, 44], snow: 0.8, perTier: 120 }); }, big = [mk(10), mk(13), mk(8)];
        for (i = 0; i < 36; i++) { var side = i % 2 ? 1 : -1; pines.push({ v: big[i % 3], x: side * rng.f(16, 60) + (i % 5 === 0 ? 0 : 0), z: rng.f(14, 70), s: rng.f(0.9, 1.4) }); }
        for (i = 0; i < 30; i++) pines.push({ v: big[i % 3], x: rng.f(-80, 80), z: rng.f(60, 95), s: rng.f(1, 1.6) });
        drifts = [
          new P.Drift({ n: 240, hx: 10, top: 9, ground: 0, zn: 0.8, zf: 9, fall: [0.5, 0.9], drift: 0.6, flutter: 0.5, size: 0.07, kind: KIND.SNOW, colors: [[255, 255, 255]], seed: 1 }),
          new P.Drift({ n: 400, hx: 24, top: 14, ground: 0, zn: 9, zf: 44, fall: [0.45, 0.85], drift: 0.6, flutter: 0.4, size: 0.1, kind: KIND.SNOW, colors: [[255, 255, 255]], seed: 2 }),
          new P.Drift({ n: 360, hx: 60, top: 24, ground: 0, zn: 44, zf: 110, fall: [0.4, 0.7], drift: 0.6, flutter: 0.3, size: 0.3, kind: KIND.SNOW, colors: [[255, 255, 255]], seed: 3 })
        ];
      },
      update: function (w, t, dt) {
        w.setCamera(Math.sin(t * 0.09) * 3.5, 2.0, -9, Math.sin(t * 0.09) * -0.06, 0.04, 68);
        var i, k, tw = 0.85 + 0.15 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
        for (i = 0; i < pines.length; i++) P.emit(w, pines[i].v, pines[i].x, 0, pines[i].z, { scale: pines[i].s, amp: 0.05, frac: pines[i].z > 55 ? 0.3 : 0.6 });
        // tree
        P.emit(w, tree, TREE.x, 0, TREE.z, { amp: 0.03 });
        for (i = 0; i < ornaments.length; i++) { var o = ornaments[i]; w.push(TREE.x + Math.cos(o.a) * o.r, o.y, TREE.z + Math.sin(o.a) * o.r, o.c[0], o.c[1], o.c[2], KIND.DENSE, 0.26, false); }
        for (i = 0; i < lights.length; i++) {
          var L = lights[i], I = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * L.sp + L.ph)), lx = TREE.x + Math.cos(L.a) * (L.r + 0.05), lz = TREE.z + Math.sin(L.a) * (L.r + 0.05);
          w.pushAdd(lx, L.y, lz, L.c[0] * I * 1.4, L.c[1] * I * 1.4, L.c[2] * I * 1.4, KIND.SPARK, 0.2, false);
          if (i % 3 === 0) w.glowAt(lx, L.y, lz, 1.3, L.c[0], L.c[1], L.c[2], 0.16 * I);
        }
        P.emit(w, star, TREE.x, 0, TREE.z - 0.3, { rot: 0, noFog: true }); w.glowAt(TREE.x, TREE.h + 0.5, TREE.z, 3.6, 255, 215, 110, 0.4 * tw);
        P.emit(w, gifts, TREE.x - 0.5, 0, TREE.z - 3.2, {});
        P.emit(w, man, -0.6, 0, 8.2, { rot: 0 });
        // cabin
        P.emit(w, cab, CAB.x, 0, CAB.z, {});
        for (k = 0; k < winds.length; k++) {
          var W2 = winds[k], fl = 0.82 + 0.18 * Math.sin(t * 7 + k * 3) * Math.sin(t * 3.1 + k);
          for (var a = 0; a < 9; a++) for (var b = 0; b < 8; b++) w.pushAdd(CAB.x + W2[0] + (W2[2] - W2[0]) * a / 8, W2[1] + (W2[3] - W2[1]) * b / 7, CAB.z - 0.08, 255 * fl, 190 * fl, 100 * fl, KIND.FLAME, 0.16, false);
          w.glowAt(CAB.x + (W2[0] + W2[2]) / 2, (W2[1] + W2[3]) / 2, CAB.z - 0.2, 3.4, 255, 170, 80, 0.45 * fl);
        }
        for (i = 0; i < eaves.length; i++) { var e = eaves[i], q = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.4 + e[4])); w.pushAdd(e[0], e[1], e[2], e[3][0] * q * 1.3, e[3][1] * q * 1.3, e[3][2] * q * 1.3, KIND.SPARK, 0.14, false); w.glowAt(e[0], e[1], e[2], 1.1, e[3][0], e[3][1], e[3][2], 0.2 * q); }
        for (i = 0; i < 34; i++) {                         // chimney smoke
          var age = (t * 0.33 + i / 34) % 1, am = 0.16 * (1 - age) * sstep(0, 0.1, age);
          w.pushAdd(CAB.x + 6.15 + age * 3 + Math.sin(age * 6 + i) * 0.5, 8.4 + age * 6, CAB.z + 4.1, 210 * am, 210 * am, 235 * am, KIND.DUST, 0.6 + age * 1.6, false);
        }
        // lamp posts with warm glow
        [[-12, 9], [4, 6]].forEach(function (p) { for (var h = 0; h < 16; h++) w.push(p[0], 0.2 * h, p[1], 40, 40, 48, KIND.WOOD, 0.08, false); w.pushAdd(p[0], 3.3, p[1], 255, 220, 150, KIND.FLAME, 0.4, false); w.glowAt(p[0], 3.3, p[1], 3.8, 255, 200, 120, 0.55 + 0.05 * Math.sin(t * 8 + p[0])); });
        for (i = 0; i < drifts.length; i++) { drifts[i].update(w, dt, t); drifts[i].draw(w, t); }
        // sleigh crossing the moon every 45 s
        var s = (t % 45) / 18;
        if (s < 1) {
          var sx = -70 + s * 150, sy = 34 + 10 * Math.sin(s * Math.PI) + 6 * Math.sin(s * 9), sz = 90, bob = Math.sin(t * 6) * 0.25;
          for (k = 0; k < 4; k++) { var rx = sx + 4 + k * 3.2; for (var q = -1; q <= 1; q += 2) { w.push(rx, sy + 0.6 + bob + Math.sin(t * 8 + k) * 0.3, sz + q * 0.6, 40, 28, 24, KIND.DENSE, 0.7, true); w.push(rx + 0.8, sy + 1.2 + bob, sz + q * 0.6, 40, 28, 24, KIND.DENSE, 0.5, true); } }
          for (k = 0; k < 14; k++) w.push(sx - 2 + k * 0.4, sy + (k < 8 ? 0.4 : 1.2) + bob, sz, 40, 24, 24, KIND.DENSE, 0.7, true);
          for (k = 0; k < 8; k++) w.push(sx - 2.4 + k * 0.1, sy - 0.2 + (k < 3 ? 0.4 : 0), sz, 120, 30, 30, KIND.DENSE, 0.6, true);
          w.pushAdd(sx + 14.4, sy + 1.6 + bob, sz, 255, 40, 40, KIND.SPARK, 0.5, false); w.glowAt(sx + 14.4, sy + 1.6, sz, 2.4, 255, 50, 50, 0.7);
          for (k = 1; k < 40; k++) { var tx = sx - k * 0.7, ty = sy + 0.4 + Math.sin(k * 0.6 + t * 8) * 0.5; w.pushAdd(tx, ty, sz + Math.sin(k * 3.1) * 0.5, 255, 220, 140 * (1 - k / 40), KIND.SPARK, 0.25, false); }
        }
        w.glow(w.W * 0.78, w.H * 0.17, 280, 120, 140, 210, 0.25);
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
