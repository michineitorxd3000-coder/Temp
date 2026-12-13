/* halloween.js — Haunted Forest.
 * Moonlit walk past gnarled bare trees, glowing jack-o'-lanterns, a broken fence and gravestones.
 * Layers: stars + cratered moon / far mansion with flickering windows / drifting ground fog /
 * ghost wisps and fireflies / bats flapping across the moon / a distant lightning flash every ~19 s.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var skyFn = P.skyLUT([[0, [6, 4, 20]], [0.5, [34, 20, 62]], [0.72, [86, 44, 96]], [1, [60, 34, 72]]]);
  var MOON = { nx: 0.3, ny: 0.2, r: 36 };

  function deadTree(rng) {
    var c = new P.Cluster(), bark = [58, 46, 66];
    function branch(x, y, z, dx, dy, dz, len, r, depth) {
      var steps = Math.max(6, (len * 9) | 0), px = x, py = y, pz = z, s;
      for (s = 0; s < steps; s++) {
        dx += rng.f(-0.14, 0.14); dz += rng.f(-0.14, 0.14); dy += rng.f(-0.04, 0.06);
        var l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l;
        px += dx * len / steps; py += dy * len / steps; pz += dz * len / steps;
        var q = rng.f(0.7, 1.25), k = s / steps;
        for (var j = 0; j < 2; j++) c.add(px + rng.f(-r, r) * (1 - 0.5 * k), py + rng.f(-r, r) * 0.6, pz + rng.f(-r, r) * (1 - 0.5 * k), bark[0] * q, bark[1] * q, bark[2] * q, KIND.WOOD, r * 1.1 + 0.03);
      }
      if (depth > 0) { var n = rng.i(2, 4); for (var i = 0; i < n; i++) branch(px, py, pz, dx + rng.f(-0.9, 0.9), dy * 0.5 + rng.f(0.15, 0.7), dz + rng.f(-0.9, 0.9), len * 0.64, r * 0.56, depth - 1); }
      else if (rng.next() < 0.5) c.add(px, py, pz, 150, 70, 30, KIND.LEAF, 0.07);
    }
    branch(0, 0, 0, rng.f(-0.12, 0.12), 1, rng.f(-0.12, 0.12), rng.f(2.4, 3.3), 0.17, 4);
    return c.finish(rng);
  }

  function mansion(rng) {
    var body = new P.Cluster(), win = new P.Cluster(), D = [34, 26, 52], f = function () { return D; };
    P.box(body, rng, -4.5, 0, 0, 9, 5, 4, 420, f, KIND.DENSE, 0.28);
    P.box(body, rng, -6.5, 0, 0.5, 2.5, 8, 2.5, 160, f, KIND.DENSE, 0.28); P.box(body, rng, 4.2, 0, 0.5, 2.4, 10, 2.4, 160, f, KIND.DENSE, 0.28);
    var k;
    for (k = 0; k < 360; k++) { var u = rng.f(-4.8, 4.8), v = rng.next(), yy = 5 + (1 - Math.abs(u) / 4.8) * 2.6 * v; body.add(u, yy, rng.f(0, 4), D[0], D[1], D[2], KIND.DENSE, 0.28); }
    for (k = 0; k < 90; k++) { var t = rng.next(), a = rng.f(0, TAU); body.add(-5.25 + Math.cos(a) * 1.3 * (1 - t), 8 + t * 3.5, 1.75 + Math.sin(a) * 1.3 * (1 - t), D[0], D[1], D[2], KIND.DENSE, 0.25); body.add(5.4 + Math.cos(a) * 1.3 * (1 - t), 10 + t * 4, 1.7 + Math.sin(a) * 1.3 * (1 - t), D[0], D[1], D[2], KIND.DENSE, 0.25); }
    for (var i = 0; i < 16; i++) {
      var wx = i < 10 ? -3.6 + (i % 5) * 1.8 : (i < 13 ? -5.25 : 5.4), wy = i < 10 ? (i < 5 ? 1.3 : 3.2) : 6 + (i - 10) * 1.6;
      for (var q = 0; q < 4; q++) win.add(wx + (q % 2) * 0.25, wy + (q >> 1) * 0.35, -0.05, 255, 180, 70, KIND.FLAME, 0.2);
    }
    return { body: body.finish(rng), win: win.finish(rng) };
  }

  G.register('halloween', 'Halloween — Haunted Forest', function () {
    var bats = [], house, pumps;
    for (var i = 0; i < 7; i++) bats.push({ off: i * 11.3, sp: 3.2 + (i % 3) * 0.7, y: 8 + (i % 4) * 2.3, ph: i * 2.1 });
    return G.forestScene({
      seed: 66, speed: 0.7, camH: 1.6, fov: 72, treeCount: 84, flutter: 0.0, exposure: 1.5, vignette: 0.5, bgKind: KIND.DUST,
      path: { w: 1.1, amp: 1.7 },
      fog: { color: [40, 30, 66], density: 0.03, start: 3 },
      sky: function (nx, ny, t, out) {
        skyFn(ny, out);
        var dx = (nx - MOON.nx) * 1200, dy = (ny - MOON.ny) * 672, d = Math.sqrt(dx * dx + dy * dy);
        var st = P.star(Math.floor(nx * 240), Math.floor(ny * 96), t, 0.986) * (ny < 0.5 ? 1 : 0.3);
        out[0] += 230 * st; out[1] += 230 * st; out[2] += 255 * st;
        var halo = Math.max(0, 1 - d / 230); halo *= halo; out[0] += 80 * halo; out[1] += 90 * halo; out[2] += 130 * halo;
        if (d < MOON.r) { var c = P.vnoise(dx * 0.1 + 7, dy * 0.1 + 3) > 0.6 ? 0.78 : 1; out[0] = 250 * c; out[1] = 246 * c; out[2] = 214 * c; }
      },
      light: function () { return [0.82, 0.88, 1.2]; },
      floor: function (x, z, pd, pw, t, zc, out) {
        var edge = sstep(pw * 0.8, pw * 1.35, pd), n = P.fbm(x * 0.3, z * 0.3);
        var moonlit = 0.65 + 0.7 * P.vnoise(x * 0.4, z * 0.4 + t * 0.05) * P.vnoise(x * 0.17 + 5, z * 0.17);
        var gr = 30 + 22 * n, gg = 38 + 20 * n, gb = 40 + 26 * n, pn = 0.85 + 0.25 * P.vnoise(x * 3, z * 3);
        var pr = 112 * pn, pg = 100 * pn, pb = 112 * pn;
        out[0] = (pr + (gr - pr) * edge) * moonlit; out[1] = (pg + (gg - pg) * edge) * moonlit; out[2] = (pb + (gb - pb) * edge) * moonlit;
        return edge > 0.5 ? KIND.GRASS : KIND.LIGHT;
      },
      grass: { density: 2.2, range: 7, height: 1, colors: [[40, 56, 44], [52, 70, 50], [34, 46, 42], [70, 60, 80]] },
      sway: { grass: 0.1, tree: 0.06 },
      trees: [
        { weight: 5, variants: 6, make: deadTree },
        { weight: 1.2, variants: 3, dmin: 2, dmax: 9, scale: 0.75, make: function (r) { return P.bush(r, { r: 0.8, n: 100, pal: [[44, 52, 44], [58, 56, 50], [36, 44, 40]] }); } }
      ],
      decor: function (tile, rng, S) {
        var L = tile.L, i, k;
        for (i = 0; i < 18; i++) {      // gravestones
          var z = rng.f(0, L), side = rng.next() < 0.5 ? -1 : 1, x = S.pathX(z) + side * (S.pathW(z) + rng.f(2.2, 6.5)), w2 = rng.f(0.28, 0.4), h = rng.f(0.6, 0.95), lean = rng.f(-0.15, 0.15);
          for (k = 0; k < 90; k++) {
            var u = rng.f(-w2, w2), v = rng.next() * h, top = v > h * 0.82 ? Math.sqrt(Math.max(0, 1 - Math.pow(u / w2, 2))) : 1;
            if (v > h * 0.82 && Math.abs(u) > w2 * top) continue;
            var q = rng.f(0.75, 1.1);
            tile.add(x + u + lean * v, v, z + rng.f(-0.04, 0.04), 118 * q, 120 * q, 132 * q, KIND.STONE, 0.07, 0);
          }
        }
        for (i = 0; i < 34; i++) {      // broken fence along the left edge
          var fz = i * (L / 34) + rng.f(-0.3, 0.3), fx = S.pathX(fz) - (S.pathW(fz) + 1.7), fh = rng.f(0.6, 1.3), lean2 = rng.f(-0.2, 0.2);
          for (k = 0; k < 9; k++) { var q2 = rng.f(0.7, 1.1), yy = fh * k / 8; tile.add(fx + lean2 * yy, yy, fz, 70 * q2, 56 * q2, 52 * q2, KIND.WOOD, 0.06, 0.1); }
          if (rng.next() < 0.75) {                    // rails between posts (some are missing)
            var nz = fz + L / 34, nx = S.pathX(nz) - (S.pathW(nz) + 1.7);
            for (k = 0; k < 12; k++) { var u = k / 11, q3 = rng.f(0.7, 1.1); tile.add(fx + (nx - fx) * u, fh * 0.7 + rng.f(-0.03, 0.03), fz + (nz - fz) * u, 66 * q3, 52 * q3, 50 * q3, KIND.WOOD, 0.05, 0.1); }
          }
        }
      },
      particles: function (w) {
        return [
          new P.Drift({ n: 110, hx: 26, top: 1.4, ground: 0.1, zn: 2, zf: 55, fall: [0, 0], drift: 0.35, flutter: 0.3, size: 3.4, kind: KIND.DUST, colors: [[120, 108, 160]], additive: true, amt: 0.11, seed: 2 }),
          new P.Drift({ n: 13, hx: 10, top: 3.2, ground: 0.6, zn: 2, zf: 30, fall: [-0.05, 0.05], drift: 0.2, flutter: 1.5, wy: 0.5, size: 0.5, kind: KIND.SPARK, colors: [[110, 255, 190]], additive: true, amt: 0.38, seed: 4 }),
          new P.Drift({ n: 80, hx: 10, top: 3.2, ground: 0.3, zn: 1.5, zf: 24, fall: [-0.03, 0.03], drift: 0.1, flutter: 0.9, wy: 0.4, size: 0.045, kind: KIND.SPARK, colors: [[210, 255, 100], [255, 220, 80]], additive: true, amt: 0.9, seed: 6 }),
          new P.Drift({ n: 70, hx: 12, top: 9, ground: 0.05, zn: 1, zf: 28, fall: [0.4, 1.0], drift: 1.3, flutter: 0.6, size: 0.08, kind: KIND.LEAF, colors: [[150, 70, 30], [110, 60, 34], [190, 100, 30]], spin: 6, seed: 8 })
        ];
      },
      setup: function (w, S, rng) {
        house = mansion(rng);
        var pb = [], L = 120;
        for (var i = 0; i < 16; i++) {
          var z = i * (L / 16) + rng.f(0, 4), side = i % 2 ? -1 : 1, pd = S.pathW(z) + rng.f(0.55, 1.5);
          pb.push({ x: S.pathX(z) + side * pd, z: z, s: rng.f(0.75, 1.5), jack: i % 3 !== 2, rot: Math.PI - side * rng.f(0.2, 0.7), body: P.pumpkin(rng, { r: 0.35, face: true, n: 240 }), ph: rng.f(0, 9) });
        }
        pumps = pb.sort(function (a, b) { return a.z - b.z; });
        return null;
      },
      frame: function (w, t, dt, S, extra, camZ) {
        var i, L = 120;
        // moon halo and pale moonbeams
        var mx = MOON.nx * w.W, my = MOON.ny * w.H;
        w.glow(mx, my, 320, 130, 150, 230, 0.32);
        for (i = 0; i < 4; i++) w.beam(mx + i * 18, my + 20, mx + 150 + i * 120, w.H * 1.05, 60 + i * 8, 140, 160, 235, 0.07 + 0.03 * Math.sin(t * 0.4 + i));
        // mansion on the hill, always far ahead
        var hz = camZ + 78, hx = S.pathX(hz) + 9;
        P.emit(w, house.body, hx, 0, hz, { scale: 2.1, noFog: true, rot: 0.25 });
        // the windows flicker as if something is moving inside
        for (i = 0; i < house.win.n; i++) {
          var on = Math.sin(t * (0.7 + (i % 5) * 0.3) + i * 2.1) > -0.3 ? 1 : 0.15;
          var cs = Math.cos(0.25), sn = Math.sin(0.25), lx = house.win.X[i] * 2.1, lz = house.win.Z[i] * 2.1;
          w.pushAdd(hx + lx * cs + lz * sn, house.win.Y[i] * 2.1, hz - lx * sn + lz * cs, 255 * on, 170 * on, 60 * on, KIND.FLAME, 0.42, false);
        }
        // pumpkins
        for (i = 0; i < pumps.length; i++) {
          var p = pumps[i], zw = p.z + L * Math.ceil((camZ - 1 - p.z) / L);
          if (zw - camZ > 70 || zw - camZ < 0.5) continue;
          var fl = 0.8 + 0.2 * Math.sin(t * 9 + p.ph) * Math.sin(t * 5.3 + p.ph * 2);
          P.emit(w, p.body.body, p.x, 0, zw, { scale: p.s, rot: p.rot, lr: 1.1, lg: 1, lb: 0.9, frac: zw - camZ > 25 ? 0.5 : 1 });
          if (p.jack) {
            P.emitAdd(w, p.body.face, p.x, 0, zw, { scale: p.s, rot: p.rot, k: fl });
            w.glowAt(p.x, 0.3 * p.s, zw, 1.9 * p.s, 255, 140, 40, 0.55 * fl);
          }
        }
        // bats cross the moon
        for (i = 0; i < bats.length; i++) {
          var b = bats[i], span = 80, bx = w.cx - 40 + (((t * b.sp + b.off) % span + span) % span), by = b.y + Math.sin(t * 1.3 + b.ph) * 1.2, bz = camZ + 36 + (i % 3) * 5;
          var wing = Math.sin(t * 15 + b.ph) * 0.55;
          w.push(bx, by, bz, 8, 6, 14, KIND.DENSE, 0.32, true);
          for (var sgn = -1; sgn <= 1; sgn += 2) { w.push(bx + sgn * 0.55, by + wing * 0.5, bz, 8, 6, 14, KIND.DENSE, 0.28, true); w.push(bx + sgn * 1.15, by + wing * 1.1 - 0.15, bz, 8, 6, 14, KIND.DENSE, 0.25, true); }
        }
        // distant lightning: a double flicker
        var c = t % 19;
        if (c < 0.6) w.flash = 0.75 * (c < 0.1 ? 1 : c < 0.2 ? 0.1 : c < 0.32 ? 0.9 : Math.max(0, 1 - (c - 0.32) * 3.5));
      }
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
