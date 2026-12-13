/* summer.js — Tropical Paradise.
 * Camera stands on a beach looking out to sea.
 * The sea and sand are one "floor" evaluated per cell: breaking wave lines roll toward the shore, foam laces the
 * swash line, sunlight glitters on a band of water, and the wet-sand edge moves with the tide.
 * On top: swaying palms, drifting 3D clouds, a distant island, a sailboat, gulls, a crab and beach props.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  function sstep(a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function shoreZ(x, t) { return 21 + 0.7 * Math.sin(x * 0.21 + 0.5) + 1.5 * Math.sin(t * 0.55 + x * 0.07); }
  var skyFn = P.skyLUT([[0, [52, 132, 226]], [0.3, [112, 182, 240]], [0.46, [200, 230, 248]], [1, [200, 230, 248]]]);
  var SHALLOW = [74, 224, 208], MID = [26, 152, 198], DEEP = [10, 88, 172];

  function umbrella(rng) {
    var c = new P.Cluster(), i;
    for (i = 0; i < 18; i++) c.add(0, i * 0.12, 0, 220, 220, 214, KIND.WOOD, 0.05, 0);
    for (i = 0; i < 420; i++) {
      var a = rng.f(0, TAU), r = Math.sqrt(rng.next()) * 1.5, y = 2.1 + (1.5 - r) * 0.28, sector = Math.floor(a / TAU * 8) % 2;
      var q = rng.f(0.85, 1.1), col = sector ? [236, 52, 56] : [250, 246, 238];
      c.add(Math.cos(a) * r, y, Math.sin(a) * r, col[0] * q, col[1] * q, col[2] * q, KIND.DENSE, 0.12, 0);
    }
    return c.finish(rng);
  }
  function surfboard(rng) {
    var c = new P.Cluster();
    for (var i = 0; i < 160; i++) {
      var u = rng.next(), w2 = 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.04)), q = rng.f(0.85, 1.1), stripe = Math.abs(u - 0.5) < 0.08;
      var col = stripe ? [255, 240, 120] : [40, 190, 230];
      c.add(rng.f(-w2, w2) * 0.9, u * 2.2, rng.f(-0.02, 0.02), col[0] * q, col[1] * q, col[2] * q, KIND.DENSE, 0.1, 0);
    }
    return c.finish(rng);
  }
  function boat(rng) {
    var c = new P.Cluster(), i;
    for (i = 0; i < 90; i++) { var u = rng.f(-1, 1); c.add(u * 2.2, 0.35 * u * u + rng.f(0, 0.5), rng.f(-0.25, 0.25) * (1 - Math.abs(u) * 0.5), 150, 50, 40, KIND.DENSE, 0.35, 0); }
    for (i = 0; i < 14; i++) c.add(0, 0.5 + i * 0.45, 0, 90, 70, 50, KIND.WOOD, 0.14, 0);
    for (i = 0; i < 260; i++) { var v = Math.sqrt(rng.next()), h = 0.9 + v * 5.2; c.add(-1.9 * (1 - v) * rng.next() * 1.1 + 0.12, h, 0, 252, 250, 244, KIND.LIGHT, 0.3, 0); }
    return c.finish(rng);
  }
  function island(rng) {
    var c = new P.Cluster();
    for (var i = 0; i < 900; i++) {
      var d = P.dirv(rng), r = Math.cbrt(rng.next()) * 22, y = Math.abs(d[1]) * r * 0.5, sh = 0.7 + 0.5 * (y / 11 + 0.2);
      c.add(d[0] * r * 1.8, y, d[2] * r * 0.9, 28 * sh, 128 * sh, 70 * sh, KIND.LEAF, 1.2, 0);
    }
    for (i = 0; i < 40; i++) c.add(rng.f(-34, 34), rng.f(0, 0.6), rng.f(-14, 14), 226, 206, 150, KIND.LIGHT, 1.0, 0);
    return c.finish(rng);
  }

  G.register('summer', 'Summer — Tropical Paradise', function () {
    var rng = P.makeRng(5), palms = [], clouds = [], props = {}, shells, tufts, isl, bt, gulls = [], crab = { x: 4, d: 1 };
    var SUN = { nx: 0.72, ny: 0.2 };
    return {
      world: { cfg: { bgKind: KIND.DUST, bgHz: 1, exposure: 1.32, vignette: 0.25, fogColor: [200, 230, 248], fogDensity: 0.0032, fogStart: 24 } },
      init: function (w) {
        var hz = w.cfg.hz; hz[KIND.WAVE] = 2.6; hz[KIND.SPARK] = 9; hz[KIND.LEAF] = 2; hz[KIND.LIGHT] = 1.4; hz[KIND.WOOD] = 0.6;
        w.sky = function (nx, ny, t, out) {
          skyFn(ny, out);
          var dx = (nx - SUN.nx) * 1200, dy = (ny - SUN.ny) * 672, d = Math.sqrt(dx * dx + dy * dy), b = Math.max(0, 1 - d / 320); b *= b;
          out[0] += 120 * b; out[1] += 100 * b; out[2] += 40 * b;
          if (d < 34) { out[0] = 255; out[1] = 252; out[2] = 232; }
        };
        w.floor = {
          y: 0, maxDist: 900,
          fn: function (x, z, t, zc, out) {
            var sz = shoreZ(x, t), dz = z - sz, n = P.fbm(x * 0.4, z * 0.4);
            if (dz < 0) {                                              // sand
              var wet = sstep(-4, 0, dz), rip = 0.5 + 0.5 * Math.sin(x * 1.7 + P.vnoise(x * 0.5, z * 0.5) * 6);
              var k = 0.9 + 0.15 * n + 0.05 * rip;
              var r = 238 * k, g = 216 * k, b = 164 * k, wr = 172 * k, wg = 146 * k, wb = 108 * k;
              r += (wr - r) * wet; g += (wg - g) * wet; b += (wb - b) * wet;
              var lace = sstep(-1.0, 0, dz) * sstep(0.42, 0.95, P.vnoise(x * 2.4, z * 3 + t * 0.6));
              out[0] = r + (255 - r) * lace; out[1] = g + (255 - g) * lace; out[2] = b + (255 - b) * lace;
              return lace > 0.4 ? KIND.WAVE : KIND.LIGHT;
            }
            var depth = P.clamp(dz / 42, 0, 1), c0 = depth < 0.25 ? P.mixc(SHALLOW, MID, depth / 0.25) : P.mixc(MID, DEEP, (depth - 0.25) / 0.75);
            var ph = (z + t * 1.5) * 0.8 + 0.4 * Math.sin(x * 0.3), sh = 0.92 + 0.16 * Math.sin(ph) + 0.07 * Math.sin(z * 0.37 + x * 0.15 - t * 0.9);
            var crest = Math.sin((z + t * 1.6) * 0.75 + 0.35 * Math.sin(x * 0.4 + t * 0.2));
            var fb = sstep(0.9, 1, crest) * (1 - sstep(6, 26, dz)), sf = (1 - sstep(0, 1.7, dz)) * (0.6 + 0.4 * P.vnoise(x * 2, z * 2 + t));
            var foam = Math.max(fb, sf);
            var band = Math.exp(-Math.pow((x - 0.4 * z) / (2.6 + 0.12 * z), 2));
            var gs = P.hash2(Math.floor(x * 2.2), Math.floor(z * 2.2) + Math.floor(t * 5)), glint = band * (gs > 0.78 ? 1 : 0) * (0.55 + 0.45 * Math.sin(ph * 2));
            out[0] = c0[0] * sh + (255 - c0[0] * sh) * foam + 255 * glint; out[1] = c0[1] * sh + (255 - c0[1] * sh) * foam + 250 * glint; out[2] = c0[2] * sh + (255 - c0[2] * sh) * foam + 225 * glint;
            return glint > 0.3 ? KIND.SPARK : KIND.WAVE;
          }
        };
        var i, spec = [[-7, 3, 1.0, 7.0, 1.6], [-3.5, 9, -0.6, 6.0, 1.2], [8.5, 5, -1.0, 7.4, 1.5], [-17, 13, 0.8, 7.0, 1.4], [18, 14, -0.7, 6.4, 1.3], [-27, 16, 0.5, 8, 1.4], [30, 18, -0.4, 7, 1.2]];
        spec.forEach(function (s, k) { palms.push({ x: s[0], z: s[1], rot: s[2] > 0 ? 0 : Math.PI, v: [P.palm(rng, { h: s[3], bend: Math.abs(s[2]) * 1.3, fronds: 9 }), P.palm(rng, { h: s[3] * 0.92, bend: Math.abs(s[2]) * 1.1, fronds: 10 })][k % 2], sc: s[4] * 0.8 }); });
        for (i = 0; i < 7; i++) clouds.push({ c: P.cloud(rng, { r: rng.f(6, 11), n: 120, puffs: 7, kind: KIND.DENSE }), x: rng.f(-200, 200), y: rng.f(20, 38), z: rng.f(80, 150), sp: rng.f(0.5, 1.2) });
        props.towels = new P.Cluster();
        [[3.2, 5.2, [236, 70, 90], [255, 255, 255]], [8.6, 4.4, [40, 160, 220], [255, 220, 90]]].forEach(function (tw) {
          for (var k = 0; k < 150; k++) { var u = rng.f(0, 1.5), v = rng.f(0, 2.6), st = Math.floor(v * 4) % 2 ? tw[2] : tw[3], q = rng.f(0.9, 1.1); props.towels.add(tw[0] + u, 0.04, tw[1] + v, st[0] * q, st[1] * q, st[2] * q, KIND.DENSE, 0.1, 0); }
        });
        for (i = 0; i < 70; i++) { var a2 = rng.f(0, TAU), b2 = rng.f(0, Math.PI), col = ((Math.floor(a2 / TAU * 6)) % 2) ? [255, 90, 60] : [255, 235, 120]; props.towels.add(-1.5 + Math.sin(b2) * Math.cos(a2) * 0.4, 0.42 + Math.cos(b2) * 0.4, 4 + Math.sin(b2) * Math.sin(a2) * 0.4, col[0], col[1], col[2], KIND.DENSE, 0.09, 0); }
        props.towels.finish(rng);
        props.umb = umbrella(rng); props.board = surfboard(rng); isl = island(rng); bt = boat(rng);
        shells = new P.Cluster();
        for (i = 0; i < 200; i++) { var q = rng.f(0.8, 1.1), pk = rng.next() < 0.4; shells.add(rng.f(-16, 16), 0.03, rng.f(-1, 12.5), (pk ? 248 : 244) * q, (pk ? 190 : 236) * q, (pk ? 200 : 226) * q, KIND.LIGHT, 0.06, 0); }
        shells.finish(rng);
        tufts = new P.Cluster();
        for (i = 0; i < 70; i++) {
          var tx = rng.f(-18, 18), tz = rng.f(2, 11), side = Math.abs(tx) > 7 ? 1 : 0;
          if (!side) continue;
          for (var b2 = 0; b2 < 8; b2++) { var ang = rng.f(0, TAU), hh = rng.f(0.5, 1.1); for (var s = 1; s <= 4; s++) tufts.add(tx + Math.cos(ang) * 0.18 * s, hh * s / 4, tz + Math.sin(ang) * 0.18 * s, 120 + 20 * s, 170, 70, KIND.GRASS, 0.06, s / 4); }
        }
        tufts.finish(rng);
        for (i = 0; i < 6; i++) gulls.push({ cx: rng.f(-25, 25), cy: rng.f(9, 17), cz: rng.f(25, 55), r: rng.f(6, 14), sp: rng.f(0.25, 0.5) * (i % 2 ? 1 : -1), ph: rng.f(0, TAU) });
      },
      update: function (w, t, dt) {
        var i, cam = w.setCamera(Math.sin(t * 0.13) * 1.2, 4.1 + Math.sin(t * 0.8) * 0.03, -4, Math.sin(t * 0.11) * 0.04 + 0.05, -0.035, 72);
        // clouds drift
        for (i = 0; i < clouds.length; i++) { var c = clouds[i], cx = ((c.x + t * c.sp + 200) % 400 + 400) % 400 - 200; P.emit(w, c.c, cx, c.y, c.z, { scale: 1.2, frac: 0.7 }); }
        P.emit(w, isl, 62, 0, 190, { scale: 1.0, frac: 0.8 });
        var bx = ((t * 0.7 + 20) % 150) - 75; P.emit(w, bt, bx, Math.sin(t * 1.2) * 0.15 - 0.05, 78, { scale: 1.1, rot: 0.15 });
        // beach
        P.emit(w, shells, 0, 0, 0, {});
        P.emit(w, props.towels, 0, 0, 0, {});
        P.emit(w, tufts, 0, 0, 0, { amp: 0.25 });
        P.emit(w, props.umb, 6.0, 0, 8.5, { scale: 1.15, rot: 0.3 });
        P.emit(w, props.board, -5.5, 0, 6.0, { scale: 1.0, rot: 0.2 });
        for (i = 0; i < palms.length; i++) { var p = palms[i]; P.emit(w, p.v, p.x, 0, p.z, { scale: p.sc, rot: p.rot, amp: 0.2, frac: p.z > 12 ? 0.6 : 1, flutter: 0.01 }); }
        // gulls
        for (i = 0; i < gulls.length; i++) {
          var g = gulls[i], a = t * g.sp + g.ph, gx = g.cx + Math.cos(a) * g.r, gz = g.cz + Math.sin(a) * g.r * 0.6, gy = g.cy + Math.sin(t * 0.9 + g.ph) * 1.2;
          var vx = -Math.sin(a) * Math.sign(g.sp), vz = Math.cos(a) * 0.6 * Math.sign(g.sp), l = Math.hypot(vx, vz) || 1, lx = -vz / l, lz = vx / l, fl = Math.sin(t * 6 + g.ph) * 0.45;
          w.push(gx, gy, gz, 252, 252, 255, KIND.DENSE, 0.28, false);
          for (var sg = -1; sg <= 1; sg += 2) { w.push(gx + lx * sg * 0.5, gy + fl * 0.4, gz + lz * sg * 0.5, 245, 245, 250, KIND.DENSE, 0.22, false); w.push(gx + lx * sg * 1.0, gy + fl, gz + lz * sg * 1.0, 130, 135, 150, KIND.DENSE, 0.2, false); }
        }
        // a crab scuttles along the wet sand
        crab.x += crab.d * dt * 0.6; if (crab.x > 5 || crab.x < -4) crab.d = -crab.d;
        var cz = 11.2, cw = Math.sin(t * 8) * 0.06;
        w.push(crab.x, 0.1, cz, 224, 70, 50, KIND.DENSE, 0.12, false); w.push(crab.x - 0.12, 0.2 + cw, cz, 240, 90, 60, KIND.DENSE, 0.07, false); w.push(crab.x + 0.12, 0.2 - cw, cz, 240, 90, 60, KIND.DENSE, 0.07, false);
        for (var lg = -2; lg <= 2; lg += 1) if (lg) w.push(crab.x + lg * 0.1, 0.04, cz + 0.02, 200, 60, 44, KIND.DENSE, 0.04, false);
        // sun bloom and soft rays
        var sx = SUN.nx * w.W, sy = SUN.ny * w.H;
        w.glow(sx, sy, 300, 255, 236, 170, 0.3);
        for (i = 0; i < 4; i++) w.beam(sx - i * 14, sy + 20, sx - 200 + i * 130, w.H * 1.0, 80, 255, 240, 190, 0.05 + 0.03 * Math.sin(t * 0.5 + i));
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
