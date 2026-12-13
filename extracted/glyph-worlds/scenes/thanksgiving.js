/* thanksgiving.js — Harvest Countryside.
 * Golden hour over a farm: a dirt road between a wheat field and pasture, red barn and silo, farmhouse with
 * glowing windows and chimney smoke, hay bales, a wagon of pumpkins, a corn field with a scarecrow, a split-rail fence,
 * a great oak shedding leaves, geese flying south in a V, layered hills, warm dust in the light and a slow camera dolly.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var skyFn = P.skyLUT([[0, [76, 108, 168]], [0.3, [176, 160, 170]], [0.42, [244, 176, 104]], [0.5, [255, 208, 132]], [1, [255, 208, 132]]]);
  var HORIZON = 0.47, LEAVES = [[196, 60, 30], [232, 120, 30], [244, 176, 40], [160, 90, 40]];
  function roadX(z) { return 2.5 * Math.sin(z * 0.022) + 1.5 * Math.sin(z * 0.05 + 1); }

  function barn(rng) {
    var c = new P.Cluster(), sx = 14, sy = 7, sz = 10, i;
    P.box(c, rng, 0, 0, 0, sx, sy, sz, 1000, function (f, u, v, x, y, z) {
      var q = rng.f(0.85, 1.1), plank = Math.floor(x * 2) % 2 ? 0.9 : 1;
      if (f === 4 && Math.abs(x - sx / 2) < 2.4 && y < 5) { var d = Math.abs((x - sx / 2)) < 0.12 || Math.abs(y - 2.5 - (x - sx / 2) * 1.04) < 0.15 || Math.abs(y - 2.5 + (x - sx / 2) * 1.04) < 0.15; return d ? [246, 242, 232] : [128, 28, 26]; }
      return [166 * q * plank, 42 * q * plank, 34 * q * plank];
    }, KIND.DENSE, 0.16);
    for (i = 0; i < 900; i++) { var x = rng.f(-0.8, sx + 0.8), z = rng.f(-0.6, sz + 0.6), y = sy + 3.6 * (1 - Math.abs(x - sx / 2) / (sx / 2 + 0.8)); c.add(x, y, z, 56 + rng.f(0, 20), 46, 46, KIND.DENSE, 0.17, 0); }
    for (i = 0; i < 80; i++) c.add(sx / 2 + rng.f(-0.8, 0.8), sy + 1.1 + rng.f(-0.5, 0.6), -0.05, 250, 244, 232, KIND.DENSE, 0.12, 0);
    return c.finish(rng);
  }
  function silo(rng) {
    var c = new P.Cluster(), i;
    for (i = 0; i < 520; i++) { var a = rng.f(0, TAU), y = rng.f(0, 14), q = rng.f(0.85, 1.1) * (0.85 + 0.2 * Math.cos(a - 0.8)); c.add(Math.cos(a) * 2.2, y, Math.sin(a) * 2.2, 150 * q, 160 * q, 172 * q, KIND.DENSE, 0.16, 0); }
    for (i = 0; i < 160; i++) { var b = rng.f(0, TAU), r = Math.sqrt(rng.next()) * 2.2, h = 14 + (1 - r / 2.2) * 2.4; c.add(Math.cos(b) * r, h, Math.sin(b) * r, 120, 126, 140, KIND.DENSE, 0.16, 0); }
    return c.finish(rng);
  }
  function house(rng) {
    var c = new P.Cluster(), win = new P.Cluster(), i, sx = 9, sy = 5, sz = 7;
    P.box(c, rng, 0, 0, 0, sx, sy, sz, 700, function () { var q = rng.f(0.9, 1.08); return [238 * q, 232 * q, 216 * q]; }, KIND.DENSE, 0.14);
    for (i = 0; i < 800; i++) { var x = rng.f(-0.7, sx + 0.7), z = rng.f(-0.6, sz + 0.6), y = sy + 3 * (1 - Math.abs(x - sx / 2) / (sx / 2 + 0.7)); c.add(x, y, z, 92 + rng.f(0, 20), 62, 52, KIND.DENSE, 0.16, 0); }
    P.box(c, rng, 6.4, 6, 4, 1.1, 3.4, 1.1, 120, function () { return [126, 72, 60]; }, KIND.DENSE, 0.12);
    [[1.2, 1.4], [5.2, 1.4], [3.2, 1.4]].forEach(function (p, k) { for (var a = 0; a < 6; a++) for (var b = 0; b < 6; b++) win.add(p[0] + a * 0.3, p[1] + b * 0.3, -0.06, 255, 190, 100, KIND.FLAME, 0.2, 0); });
    return { body: c.finish(rng), win: win.finish(rng) };
  }
  function bale(rng) {
    var c = new P.Cluster();
    for (var i = 0; i < 200; i++) { var a = rng.f(0, TAU), x = rng.f(-0.65, 0.65), q = rng.f(0.85, 1.12) * (Math.floor(a * 4) % 2 ? 0.9 : 1); c.add(x, 0.7 + Math.sin(a) * 0.7, Math.cos(a) * 0.7, 222 * q, 176 * q, 70 * q, KIND.GRASS, 0.13, 0); }
    return c.finish(rng);
  }
  function stalk(rng) {
    var c = new P.Cluster(), i, h = rng.f(2.2, 2.9);
    for (i = 0; i < 14; i++) c.add(0, i * h / 13, 0, 120, 140, 50, KIND.GRASS, 0.06, Math.pow(i / 13, 1.5));
    for (var l = 0; l < 4; l++) { var a = l * 1.6 + rng.f(0, 0.8), ly = h * (0.3 + 0.15 * l); for (i = 1; i <= 6; i++) c.add(Math.cos(a) * i * 0.18, ly + i * 0.1 - i * i * 0.03, Math.sin(a) * i * 0.18, 168, 150, 56, KIND.LEAF, 0.07, 0.7); }
    for (i = 0; i < 6; i++) c.add(0.1, h * 0.55 + i * 0.06, 0.05, 240, 200, 70, KIND.DENSE, 0.09, 0.4);
    return c.finish(rng);
  }
  function scarecrow(rng) {
    var c = new P.Cluster(), i;
    for (i = 0; i < 24; i++) c.add(0, i * 0.1, 0, 90, 66, 44, KIND.WOOD, 0.08, 0);
    for (i = 0; i < 20; i++) c.add(-1.1 + i * 0.11, 2.0, 0, 90, 66, 44, KIND.WOOD, 0.08, 0);
    for (i = 0; i < 160; i++) { var x = rng.f(-0.45, 0.45), y = rng.f(1.3, 2.1), q = (Math.floor(x * 5) + Math.floor(y * 5)) % 2 ? 1 : 0.7; c.add(x, y, rng.f(-0.12, 0.12), 190 * q, 50 * q, 40 * q, KIND.DENSE, 0.1, 0); }
    for (i = 0; i < 50; i++) { var d = P.dirv(rng); c.add(d[0] * 0.28, 2.6 + d[1] * 0.28, d[2] * 0.28, 232, 200, 120, KIND.DENSE, 0.09, 0); }
    for (i = 0; i < 50; i++) { var a = rng.f(0, TAU), r = rng.f(0, 0.42); c.add(Math.cos(a) * r, 2.82 + (r < 0.22 ? 0.26 * (1 - r / 0.22) : 0), Math.sin(a) * r, 120, 86, 50, KIND.DENSE, 0.1, 0); }
    for (i = 0; i < 40; i++) { var s = i < 20 ? -1 : 1; c.add(s * (0.5 + (i % 20) * 0.03), 2.0 - (i % 20) * 0.015 + rng.f(-0.03, 0.03), rng.f(-0.03, 0.03), 230, 196, 110, KIND.GRASS, 0.06, 0.5); }
    return c.finish(rng);
  }

  G.register('thanksgiving', 'Thanksgiving — Harvest Countryside', function () {
    var rng = P.makeRng(1126), B, S, H, bales = [], pumps = [], corn = [], scare, oak, trees = [], drifts = [], geese = [], fence, yawShift = 0, i;
    return {
      world: { cfg: { bgKind: KIND.DUST, bgHz: 1.0, exposure: 1.38, vignette: 0.32, fogColor: [244, 190, 120], fogDensity: 0.0042, fogStart: 20 } },
      init: function (w) {
        var hz = w.cfg.hz; hz[KIND.SPARK] = 6; hz[KIND.LEAF] = 2; hz[KIND.GRASS] = 1.6; hz[KIND.DENSE] = 1.3;
        w.sky = function (nx, ny, t, out) {
          skyFn(ny, out);
          var band = P.vnoise(nx * 5 + t * 0.01, ny * 30) * P.vnoise(nx * 2, ny * 9 + t * 0.02) * (1 - sstep(0.1, 0.44, ny)) * (sstep(0.02, 0.2, ny));
          out[0] += 130 * band; out[1] += 50 * band; out[2] += 10 * band;
          var dx = (nx - 0.22) * 1200, dy = (ny - 0.4) * 672, d = Math.sqrt(dx * dx + dy * dy), b = Math.max(0, 1 - d / 420); b *= b;
          out[0] += 120 * b; out[1] += 70 * b; out[2] += 10 * b; if (d < 36) { out[0] = 255; out[1] = 246; out[2] = 205; }
          var x = nx * 3 + yawShift;
          var h1 = HORIZON - (0.02 + 0.07 * P.fbm(x * 1.1 + 2, 2.5)), h2 = HORIZON - (0.01 + 0.045 * P.fbm(x * 1.7 + 8, 7.5));
          if (ny > h1) { out[0] = 150; out[1] = 112; out[2] = 78; if (P.hash2(Math.floor(nx * 240), Math.floor(ny * 96)) > 0.7) { out[0] = 190; out[1] = 96; out[2] = 40; } }
          if (ny > h2) { out[0] = 104; out[1] = 84; out[2] = 52; if (P.hash2(Math.floor(nx * 240) + 7, Math.floor(ny * 96)) > 0.75) { out[0] = 150; out[1] = 90; out[2] = 34; } }
        };
        w.floor = {
          y: 0, maxDist: 700,
          fn: function (x, z, t, zc, out) {
            var rx = roadX(z), rd = Math.abs(x - rx), n = P.fbm(x * 0.3, z * 0.3), road = 1 - sstep(1.0, 1.7, rd), row = 0.5 + 0.5 * Math.sin(x * 2.6);
            var r, g, b;
            if (x < rx) { r = (196 + 34 * row) * (0.8 + 0.3 * n); g = (146 + 28 * row) * (0.8 + 0.3 * n); b = 52 * (0.8 + 0.3 * n); }       // wheat
            else { r = 120 * (0.8 + 0.4 * n); g = 130 * (0.8 + 0.4 * n); b = 52 * (0.8 + 0.3 * n); }                                           // pasture
            var rut = 0.85 + 0.2 * Math.sin((x - rx) * 5), rr = 150 * rut * (0.9 + 0.2 * n), rg = 106 * rut * (0.9 + 0.2 * n), rb = 66 * rut;
            out[0] = r + (rr - r) * road; out[1] = g + (rg - g) * road; out[2] = b + (rb - b) * road;
            var dap = 0.8 + 0.3 * P.vnoise(x * 0.1 + t * 0.03, z * 0.1);
            out[0] *= dap; out[1] *= dap; out[2] *= dap;
            return road > 0.5 ? KIND.LIGHT : KIND.GRASS;
          }
        };
        B = barn(rng); S = silo(rng); H = house(rng);
        var bl = bale(rng); for (i = 0; i < 9; i++) { var z = 8 + i * 9 + rng.f(0, 4); bales.push({ x: roadX(z) + (i % 2 ? 4.5 : -4.2) + rng.f(-0.8, 0.8), z: z, rot: rng.f(0, 3), c: bl }); }
        bales.push({ x: roadX(9) + 4.8, z: 9, rot: 0.1, c: bl, y: 1.4 }); bales.push({ x: roadX(9) + 6.3, z: 9, rot: 0.1, c: bl });
        for (i = 0; i < 10; i++) pumps.push({ p: P.pumpkin(rng, { r: 0.42, n: 200, col: [236 - (i % 3) * 14, 118 - (i % 3) * 10, 24] }).body, x: 9.5 + (i % 4) * 0.95 + (i > 5 ? 0.5 : 0), z: 7 + Math.floor(i / 4) * 0.9, s: rng.f(0.8, 1.25), y: i > 5 ? 0.6 : 0 });
        var sk = [stalk(rng), stalk(rng), stalk(rng)];
        for (var r = 0; r < 9; r++) for (var c = 0; c < 15; c++) corn.push({ x: -14 + r * 1.0 + rng.f(-0.2, 0.2), z: 3 + c * 1.4 + rng.f(-0.3, 0.3), v: sk[(r + c) % 3], s: rng.f(0.9, 1.15) });
        scare = scarecrow(rng); oak = P.treeDecid(rng, { h: 9.5, pal: LEAVES, crownN: 1500, blobs: 9, cr: 3, spread: 3.4, bark: [78, 56, 40], leaf: 0.14 });
        for (i = 0; i < 26; i++) trees.push({ v: P.treeDecid(rng, { h: rng.f(6, 9), pal: LEAVES, crownN: 500, cr: 2.2, spread: 2.2, bark: [80, 58, 42], leaf: 0.18 }), x: rng.f(-80, 80), z: rng.f(70, 130), s: rng.f(0.9, 1.4) });
        fence = new P.Cluster();
        for (var fz = 2; fz < 72; fz += 0.25) {
          var fx = roadX(fz) + 7, post = Math.abs(fz % 2.5) < 0.13;
          if (post) for (var h = 0; h < 9; h++) fence.add(fx, h * 0.14, fz, 100, 72, 48, KIND.WOOD, 0.08, 0.1);
          fence.add(fx, 0.55, fz, 112, 80, 52, KIND.WOOD, 0.06, 0.1); fence.add(fx, 0.95, fz, 112, 80, 52, KIND.WOOD, 0.06, 0.1);
        }
        fence.finish(rng); fence.fx = true;
        drifts = [
          new P.Drift({ n: 220, hx: 18, top: 11, ground: 0.05, zn: 0.8, zf: 36, fall: [0.5, 1.2], drift: 1.4, flutter: 0.7, size: 0.1, kind: KIND.LEAF, colors: LEAVES, spin: 7, seed: 1 }),
          new P.Drift({ n: 110, hx: 40, top: 14, ground: 0.05, zn: 30, zf: 100, fall: [0.5, 1.1], drift: 1.4, flutter: 0.5, size: 0.28, kind: KIND.LEAF, colors: LEAVES, spin: 5, seed: 2 }),
          new P.Drift({ n: 130, hx: 12, top: 6, ground: 0.4, zn: 1.5, zf: 26, fall: [-0.04, 0.04], drift: 0.2, flutter: 0.4, size: 0.04, kind: KIND.SPARK, colors: [[255, 214, 120]], additive: true, amt: 0.8, seed: 3 })
        ];
        for (i = 0; i < 11; i++) geese.push({ k: i });
      },
      update: function (w, t, dt) {
        var cx = -9 + 18 * (0.5 + 0.5 * Math.sin(t * 0.05)); yawShift = cx * 0.004;
        w.setCamera(cx, 2.3 + Math.sin(t * 0.5) * 0.02, -8, 0.03 + 0.03 * Math.sin(t * 0.05), -0.03, 70);
        var lm = { lr: 1.12, lg: 1.0, lb: 0.84 }, k, a, b;
        P.emit(w, B, 14, 0, 48, Object.assign({ rot: 0.1 }, lm)); P.emit(w, S, 30.5, 0, 52, lm); P.emit(w, H, -24, 0, 70, Object.assign({ rot: -0.1 }, lm));
        var HW = H.win, hc = Math.cos(-0.1), hs = Math.sin(-0.1);
        for (k = 0; k < HW.n; k++) { var fl = 0.85 + 0.15 * Math.sin(t * 5 + k); w.pushAdd(-24 + HW.X[k] * hc + 0 * hs, HW.Y[k], 70 - HW.X[k] * hs - 0.1, 255 * fl, 190 * fl, 100 * fl, KIND.FLAME, 0.3, false); }
        for (i = 0; i < 24; i++) { var age = (t * 0.3 + i / 24) % 1, am = 0.18 * (1 - age) * sstep(0, 0.1, age); w.pushAdd(-17.4 + age * 4 + Math.sin(age * 6 + i) * 0.5, 9.6 + age * 6, 74, 220 * am, 210 * am, 200 * am, KIND.DUST, 0.7 + age * 1.8, false); }
        for (i = 0; i < trees.length; i++) P.emit(w, trees[i].v, trees[i].x, 0, trees[i].z, Object.assign({ scale: trees[i].s, amp: 0.12, frac: 0.35 }, lm));
        P.emit(w, oak, -17, 0, 11, Object.assign({ amp: 0.2, flutter: 0.03 }, lm));
        for (i = 0; i < bales.length; i++) { var bb = bales[i]; P.emit(w, bb.c, bb.x, bb.y || 0, bb.z, Object.assign({ rot: bb.rot }, lm)); }
        // wagon with pumpkins
        for (k = 0; k < 120; k++) { var u = k / 119; w.push(8.6 + u * 4.6, 0.7, 6.2, 110, 74, 46, KIND.WOOD, 0.14, false); w.push(8.6 + u * 4.6, 0.7, 8.4, 110, 74, 46, KIND.WOOD, 0.14, false); if (k < 40) { w.push(8.6, 0.7 + k * 0.012, 6.2 + k * 0.055, 100, 66, 42, KIND.WOOD, 0.14, false); w.push(13.2, 0.7 + k * 0.012, 6.2 + k * 0.055, 100, 66, 42, KIND.WOOD, 0.14, false); } }
        for (k = 0; k < 2; k++) for (a = 0; a < 28; a++) { var ang = a / 28 * TAU; w.push(9.6 + k * 2.8 + Math.cos(ang) * 0.6, 0.62 + Math.sin(ang) * 0.6, 8.5, 70, 50, 34, KIND.WOOD, 0.1, false); }
        for (i = 0; i < pumps.length; i++) P.emit(w, pumps[i].p, pumps[i].x - 0.9, pumps[i].y + 0.72, pumps[i].z, Object.assign({ scale: pumps[i].s }, lm));
        P.emit(w, fence, 0, 0, 0, Object.assign({}, lm));
        for (i = 0; i < corn.length; i++) P.emit(w, corn[i].v, corn[i].x, 0, corn[i].z, { scale: corn[i].s, amp: 0.18, lr: 1.1, lg: 1.0, lb: 0.86 });
        P.emit(w, scare, -7.5, 0, 14, Object.assign({ amp: 0.06, rot: 0.3 }, lm));
        // geese in a V
        for (i = 0; i < geese.length; i++) {
          var rank = Math.ceil(i / 2), side = i % 2 ? 1 : -1, gx = ((t * 3 - 60) % 160 + 160) % 160 - 80 - rank * 2.6, gy = 30 + Math.sin(t * 0.5) * 1.5 + rank * 0.4, gz = 95 - side * rank * 2.4 * (i ? 1 : 0), fl = Math.sin(t * 6 + i) * 0.6;
          w.push(gx, gy, gz, 30, 24, 24, KIND.DENSE, 0.5, true);
          for (var sg = -1; sg <= 1; sg += 2) { w.push(gx - 0.2, gy + fl * 0.5, gz + sg * 0.8, 30, 24, 24, KIND.DENSE, 0.4, true); w.push(gx - 0.5, gy + fl, gz + sg * 1.6, 30, 24, 24, KIND.DENSE, 0.35, true); }
        }
        for (i = 0; i < drifts.length; i++) { drifts[i].o.drift = 1.4 * (1 + 0.6 * Math.max(0, Math.sin(t * 0.3))); drifts[i].update(w, dt, t); drifts[i].draw(w, t); }
        var sx = 0.22 * w.W, sy = 0.4 * w.H;
        w.glow(sx, sy, 340, 255, 170, 70, 0.45);
        for (k = 0; k < 5; k++) w.beam(sx + k * 8, sy + 8, sx + 120 + k * 150, w.H * 1.05, 70 + k * 6, 255, 190, 100, 0.07 + 0.04 * Math.sin(t * 0.4 + k));
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
