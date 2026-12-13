/* props.js — procedural building blocks shared by all scenes.
 *
 *  Rng / noise / colors     small deterministic helpers
 *  Cluster                  a reusable point-cloud object (a tree, a pumpkin ...)
 *  Tile                     an endless, repeating strip of ground detail along z
 *  Scatter                  objects placed along that strip (trees, rocks ...)
 *  Drift                    wrapping particle field (snow, petals, leaves, mist ...)
 *  builders                 treeDecid, treePine, palm, pumpkin, heart ...
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds = root.GlyphWorlds || {};
  var KIND = G.glyphs.KIND, TAU = Math.PI * 2;
  var P = G.props = {};

  // ---------------------------------------------------------------- random / noise
  function Rng(seed) { this.s = seed | 0; }
  Rng.prototype.next = function () {
    this.s = (this.s + 0x6D2B79F5) | 0; var t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Rng.prototype.f = function (a, b) { return a + (b - a) * this.next(); };
  Rng.prototype.i = function (a, b) { return a + Math.floor(this.next() * (b - a)); };
  Rng.prototype.pick = function (arr) { return arr[Math.floor(this.next() * arr.length)]; };
  P.Rng = Rng;

  function hash2(x, y) {
    var h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y) { return vnoise(x, y) * 0.5 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.2; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mix(a, b, t) { return a + (b - a) * t; }
  P.hash2 = hash2; P.vnoise = vnoise; P.fbm = fbm; P.clamp = clamp; P.mix = mix; P.TAU = TAU;

  // gusty wind in [-1,1], varies with place and time so sway rolls through the scene
  function wind(x, z, t) {
    return Math.sin(t * 0.8 + x * 0.12 + z * 0.09) * 0.6 + Math.sin(t * 2.1 + z * 0.35 + x * 0.21) * 0.3 + Math.sin(t * 0.23 + z * 0.02) * 0.4;
  }
  P.wind = wind;

  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function scale3(c, s) { return [c[0] * s, c[1] * s, c[2] * s]; }
  function jit(c, rng, a) { return [c[0] + rng.f(-a, a), c[1] + rng.f(-a, a), c[2] + rng.f(-a, a)]; }
  P.mixc = mixc; P.scale3 = scale3; P.jit = jit;

  // colour gradient lookup for skies: stops = [[0,[r,g,b]], [1,[r,g,b]]] (0 = top of screen)
  P.skyLUT = function (stops) {
    var N = 128, lut = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      var p = i / (N - 1), a = stops[0], b = stops[stops.length - 1];
      for (var s = 0; s < stops.length - 1; s++) if (p >= stops[s][0] && p <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; break; }
      var k = b[0] === a[0] ? 0 : (p - a[0]) / (b[0] - a[0]);
      lut[i * 3] = mix(a[1][0], b[1][0], k); lut[i * 3 + 1] = mix(a[1][1], b[1][1], k); lut[i * 3 + 2] = mix(a[1][2], b[1][2], k);
    }
    return function (ny, out) {
      var i = (clamp(ny, 0, 1) * (N - 1)) | 0;
      out[0] = lut[i * 3]; out[1] = lut[i * 3 + 1]; out[2] = lut[i * 3 + 2];
    };
  };
  // twinkling stars for sky functions: returns brightness 0..1 for a cell
  P.star = function (col, row, t, thr) {
    var h = hash2(col * 7 + 3, row * 13 + 5);
    if (h < thr) return 0;
    return ((h - thr) / (1 - thr)) * (0.55 + 0.45 * Math.sin(t * 2 + h * 60));
  };

  // ---------------------------------------------------------------- Cluster
  function Cluster() { this.a = { x: [], y: [], z: [], r: [], g: [], b: [], k: [], s: [], w: [] }; this.n = 0; }
  Cluster.prototype.add = function (x, y, z, r, g, b, kind, size, sway) {
    var a = this.a; a.x.push(x); a.y.push(y); a.z.push(z); a.r.push(r); a.g.push(g); a.b.push(b);
    a.k.push(kind); a.s.push(size || 0.06); a.w.push(sway === undefined ? -1 : sway);
  };
  Cluster.prototype.finish = function (rng) {
    var a = this.a, n = a.x.length, idx = [], i;
    for (i = 0; i < n; i++) idx.push(i);
    for (i = n - 1; i > 0; i--) { var j = Math.floor(rng.next() * (i + 1)), tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp; }
    this.n = n; this.X = new Float32Array(n); this.Y = new Float32Array(n); this.Z = new Float32Array(n);
    this.R = new Float32Array(n); this.G = new Float32Array(n); this.B = new Float32Array(n);
    this.K = new Uint8Array(n); this.S = new Float32Array(n); this.W = new Float32Array(n);
    var h = 0.001; for (i = 0; i < n; i++) if (a.y[i] > h) h = a.y[i];
    this.h = h;
    for (i = 0; i < n; i++) {
      var o = idx[i];
      this.X[i] = a.x[o]; this.Y[i] = a.y[o]; this.Z[i] = a.z[o];
      this.R[i] = a.r[o]; this.G[i] = a.g[o]; this.B[i] = a.b[o]; this.K[i] = a.k[o]; this.S[i] = a.s[o];
      this.W[i] = a.w[o] < 0 ? Math.pow(Math.max(0, a.y[o]) / h, 1.6) : a.w[o];
    }
    this.a = null; return this;
  };

  // draw a cluster. o: frac (LOD 0..1), scale, rot, amp (wind sway), lr/lg/lb (light), flutter, noFog, sizeMul
  var NOOPT = {};
  P.emit = function (w, c, ox, oy, oz, o) {
    o = o || NOOPT;
    var frac = o.frac || 1, sc = o.scale || 1, n = (c.n * frac) | 0, smul = (o.sizeMul || 1) * (frac < 1 ? 1 / Math.sqrt(frac) : 1) * sc;
    var t = w.t, sx = 0, sz = 0;
    if (o.amp) { var wv = wind(ox, oz, t); sx = o.amp * wv; sz = o.amp * wv * 0.3; }
    var rot = o.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot);
    var lr = o.lr === undefined ? 1 : o.lr, lg = o.lg === undefined ? 1 : o.lg, lb = o.lb === undefined ? 1 : o.lb;
    var fl = o.flutter || 0, noFog = o.noFog, LEAF = KIND.LEAF, flip = o.flip, wob = o.wobble || 0, cb = o.clipBelow;   // flip + wobble = water reflection
    for (var i = 0; i < n; i++) {
      var lx = c.X[i] * sc, lz = c.Z[i] * sc;
      if (rot) { var rx = lx * cs + lz * sn; lz = -lx * sn + lz * cs; lx = rx; }
      var wk = c.W[i], px = ox + lx + sx * wk, py = oy + (flip ? -c.Y[i] : c.Y[i]) * sc, pz = oz + lz + sz * wk;
      if (wob) px += wob * Math.sin(t * 2.3 + c.Y[i] * 1.9 + c.X[i] * 0.4);
      if (cb !== undefined && py < cb) continue;
      if (fl && c.K[i] === LEAF) { px += fl * Math.sin(t * 4 + i * 1.3); py += fl * 0.6 * Math.sin(t * 3.3 + i * 0.7); }
      w.push(px, py, pz, c.R[i] * lr, c.G[i] * lg, c.B[i] * lb, c.K[i], c.S[i] * smul, noFog);
    }
  };
  // additive version (emissive things: lamp glass, candle flames, pumpkin faces)
  P.emitAdd = function (w, c, ox, oy, oz, o) {
    o = o || NOOPT; var sc = o.scale || 1, rot = o.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot), k = o.k === undefined ? 1 : o.k;
    for (var i = 0; i < c.n; i++) {
      var lx = c.X[i] * sc, lz = c.Z[i] * sc;
      if (rot) { var rx = lx * cs + lz * sn; lz = -lx * sn + lz * cs; lx = rx; }
      w.pushAdd(ox + lx, oy + c.Y[i] * sc, oz + lz, c.R[i] * k, c.G[i] * k, c.B[i] * k, c.K[i], c.S[i] * sc, o.test !== false);
    }
  };
  P.Cluster = Cluster;

  // ---------------------------------------------------------------- windowing helper
  function lower(arr, v) { var lo = 0, hi = arr.length; while (lo < hi) { var m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } return lo; }
  function eachInWindow(Z, L, camZ, near, far, cb) {
    var base = camZ + near, span = far - near;
    var s = ((base % L) + L) % L, e = s + span;
    function seg(a, b) {
      for (var i = lower(Z, a); i < Z.length && Z[i] < b; i++) cb(i, Z[i] + L * Math.ceil((base - Z[i]) / L));
    }
    seg(s, Math.min(e, L)); if (e > L) seg(0, e - L);
  }

  // ---------------------------------------------------------------- Tile (endless ground detail)
  function Tile(L) { this.L = L; this.p = []; }
  Tile.prototype.add = function (x, y, z, r, g, b, kind, size, sway) { this.p.push([z, x, y, r, g, b, kind, size, sway || 0]); };
  Tile.prototype.finish = function () {
    this.p.sort(function (a, b) { return a[0] - b[0]; });
    var n = this.p.length; this.n = n;
    this.Z = new Float32Array(n); this.X = new Float32Array(n); this.Y = new Float32Array(n);
    this.R = new Uint8ClampedArray(n); this.G = new Uint8ClampedArray(n); this.B = new Uint8ClampedArray(n); this.K = new Uint8Array(n);
    this.S = new Float32Array(n); this.W = new Float32Array(n);
    for (var i = 0; i < n; i++) { var q = this.p[i]; this.Z[i] = q[0]; this.X[i] = q[1]; this.Y[i] = q[2]; this.R[i] = q[3]; this.G[i] = q[4]; this.B[i] = q[5]; this.K[i] = q[6]; this.S[i] = q[7]; this.W[i] = q[8]; }
    this.p = null; return this;
  };
  Tile.prototype.emit = function (w, camZ, near, far, o) {
    o = o || NOOPT; var self = this, t = w.t, amp = o.amp || 0, lr = o.lr === undefined ? 1 : o.lr, lg = o.lg === undefined ? 1 : o.lg, lb = o.lb === undefined ? 1 : o.lb;
    var cx = w.cx, cut = o.xcut || 1e9;
    eachInWindow(this.Z, this.L, camZ, near, far, function (i, zw) {
      var x = self.X[i];
      if (x - cx > cut || cx - x > cut) return;
      var wk = self.W[i];
      if (wk && amp) x += amp * wk * wind(x, zw, t);
      w.push(x, self.Y[i], zw, self.R[i] * lr, self.G[i] * lg, self.B[i] * lb, self.K[i], self.S[i]);
    });
  };
  P.Tile = Tile;

  // ---------------------------------------------------------------- Scatter (objects along the strip)
  function Scatter(L) { this.L = L; this.items = []; }
  Scatter.prototype.add = function (item) { this.items.push(item); };   // item needs .z in [0,L)
  Scatter.prototype.finish = function () {
    this.items.sort(function (a, b) { return a.z - b.z; });
    this.Z = new Float32Array(this.items.length);
    for (var i = 0; i < this.items.length; i++) this.Z[i] = this.items[i].z;
    return this;
  };
  Scatter.prototype.each = function (camZ, near, far, cb) {
    var items = this.items;
    eachInWindow(this.Z, this.L, camZ, near, far, function (i, zw) { cb(items[i], zw); });
  };
  P.Scatter = Scatter;

  // ---------------------------------------------------------------- Drift (wrapping particle field)
  // o: n, hx, top, ground (number or fn), zn, zf, fall [min,max] (negative = rises), drift (wind strength),
  //    flutter, size, kind, colors, spin, seed, additive, zdrift, amt
  function Drift(o) {
    this.o = o; var n = this.n = o.n, r = new Rng(o.seed || 7);
    this.x = new Float32Array(n); this.y = new Float32Array(n); this.z = new Float32Array(n);
    this.ph = new Float32Array(n); this.fs = new Float32Array(n); this.ci = new Uint8Array(n);
    for (var i = 0; i < n; i++) {
      this.ph[i] = r.f(0, TAU); this.fs[i] = r.f(o.fall[0], o.fall[1]); this.ci[i] = r.i(0, o.colors.length);
      this.x[i] = r.f(-1, 1); this.y[i] = r.next(); this.z[i] = r.next();
    }
    this.ready = false; this.rng = r;
  }
  Drift.prototype.update = function (w, dt, t) {
    var o = this.o, n = this.n, cx = w.cx, cz = w.cz, hx = o.hx, zn = o.zn, zf = o.zf, zs = zf - zn, gfn = typeof o.ground === 'function';
    var i, g;
    if (!this.ready) {
      for (i = 0; i < n; i++) { this.x[i] = cx + this.x[i] * hx; this.z[i] = cz + zn + this.z[i] * zs; g = gfn ? o.ground(this.x[i], this.z[i]) : o.ground; this.y[i] = g + this.y[i] * (o.top - g); }
      this.ready = true;
    }
    var drift = o.drift || 0, fl = o.flutter || 0, zd = o.zdrift || 0, wy = o.wy || 0;
    for (i = 0; i < n; i++) {
      var x = this.x[i], y = this.y[i], z = this.z[i], ph = this.ph[i];
      var wv = drift ? wind(x, z, t) + 0.35 : 0;
      x += (wv * drift + Math.sin(t * 1.3 + ph) * fl) * dt;
      z += (zd + Math.cos(t * 1.1 + ph * 1.7) * fl * 0.6) * dt;
      y += (-this.fs[i] + Math.sin(t * 2.1 + ph) * wy) * dt;
      g = gfn ? o.ground(x, z) : o.ground;
      if (y < g || y > o.top) { y = this.fs[i] >= 0 ? o.top - Math.random() * 0.4 : g + Math.random() * 0.3; x = cx + (Math.random() * 2 - 1) * hx; z = cz + zn + Math.random() * zs; }
      if (x - cx > hx) x -= 2 * hx; else if (x - cx < -hx) x += 2 * hx;
      if (z - cz < zn) z += zs; else if (z - cz > zf) z -= zs;
      this.x[i] = x; this.y[i] = y; this.z[i] = z;
    }
  };
  Drift.prototype.draw = function (w, t) {
    var o = this.o, cols = o.colors, spin = o.spin || 0, add = o.additive, amt = o.amt === undefined ? 1 : o.amt;
    for (var i = 0; i < this.n; i++) {
      var c = cols[this.ci[i]], k = spin ? 0.7 + 0.3 * Math.sin(t * spin + this.ph[i] * 3) : 1;
      if (add) w.pushAdd(this.x[i], this.y[i], this.z[i], c[0] * k * amt, c[1] * k * amt, c[2] * k * amt, o.kind, o.size, false);
      else w.push(this.x[i], this.y[i], this.z[i], c[0] * k, c[1] * k, c[2] * k, o.kind, o.size, o.noFog);
    }
  };
  P.Drift = Drift;

  // ---------------------------------------------------------------- builders
  function dirv(rng) {
    var x = rng.f(-1, 1), y = rng.f(-1, 1), z = rng.f(-1, 1), l = Math.sqrt(x * x + y * y + z * z) || 1;
    return [x / l, y / l, z / l];
  }
  P.dirv = dirv;

  function trunkPts(c, rng, h, tr, bark, n) {
    for (var i = 0; i < n; i++) {
      var y = rng.f(0, h * 0.62), a = rng.f(0, TAU), rr = tr * (1 - 0.5 * y / h) * (1 + 0.14 * Math.sin(y * 3 + a * 2)), s = 0.65 + 0.55 * rng.next();
      c.add(Math.cos(a) * rr, y, Math.sin(a) * rr, bark[0] * s, bark[1] * s, bark[2] * s, KIND.WOOD, tr * 0.6);
    }
  }
  function line(c, rng, x0, y0, z0, x1, y1, z1, n, col, kind, size, sw) {
    for (var s = 0; s < n; s++) {
      var k = s / (n - 1), q = 0.75 + 0.4 * rng.next();
      c.add(x0 + (x1 - x0) * k + rng.f(-0.015, 0.015), y0 + (y1 - y0) * k, z0 + (z1 - z0) * k + rng.f(-0.015, 0.015), col[0] * q, col[1] * q, col[2] * q, kind, size, sw === undefined ? undefined : sw * k);
    }
  }
  P.line = line;

  // broad-leaf tree. o: h, bark, pal (leaf colours), blossom ([colours], chance), crownN, blobs, spread, cr, leaf
  P.treeDecid = function (rng, o) {
    var c = new Cluster(), h = o.h || rng.f(4, 6.5), tr = o.tr || h * 0.04, bark = o.bark || [92, 68, 50];
    trunkPts(c, rng, h, tr, bark, o.trunkN || 150);
    var nb = o.blobs || rng.i(5, 8), blobs = [], b, i;
    for (b = 0; b < nb; b++) {
      var a = rng.f(0, TAU), d = b === 0 ? 0 : rng.f(h * 0.1, o.spread || h * 0.34), by = h * rng.f(0.62, 0.92) + (b === 0 ? h * 0.12 : 0), br = (o.cr || h * 0.22) * rng.f(0.75, 1.15);
      var bx = Math.cos(a) * d, bz = Math.sin(a) * d; blobs.push([bx, by, bz, br]);
      line(c, rng, 0, h * 0.4, 0, bx, by - br * 0.3, bz, 12, bark, KIND.WOOD, tr * 0.3, 0.4);
    }
    var per = Math.floor((o.crownN || 700) / nb), pal = o.pal;
    for (b = 0; b < nb; b++) {
      var B = blobs[b], base = rng.pick(pal);
      for (i = 0; i < per; i++) {
        var dv = dirv(rng), rad = B[3] * Math.cbrt(rng.next()) * (0.55 + 0.45 * rng.next());
        var light = dv[1] * 0.6 + dv[0] * 0.3 + dv[2] * 0.2, sh = 0.62 + 0.5 * (light * 0.5 + 0.5);
        var col = rng.next() < 0.72 ? base : rng.pick(pal);
        if (o.blossom && rng.next() < o.blossom[1]) col = rng.pick(o.blossom[0]);
        c.add(B[0] + dv[0] * rad, B[1] + dv[1] * rad * 0.8, B[2] + dv[2] * rad, col[0] * sh, col[1] * sh, col[2] * sh, KIND.LEAF, o.leaf || 0.1);
      }
    }
    return c.finish(rng);
  };

  // conifer. o: h, r, tiers, col, snow (0..1)
  P.treePine = function (rng, o) {
    var c = new Cluster(), h = o.h || rng.f(5, 9), R = o.r || h * 0.28, T = o.tiers || 7, col = o.col || [24, 84, 52], snow = o.snow || 0;
    for (var i = 0; i < 40; i++) c.add(rng.f(-0.06, 0.06), rng.f(0, h * 0.9), rng.f(-0.06, 0.06), 70, 50, 38, KIND.WOOD, 0.08);
    for (var t = 0; t < T; t++) {
      var fr = t / T, yb = h * (0.1 + 0.8 * fr), th = h * 0.8 / T * 2.0, Rt = R * Math.pow(1 - fr, 0.85) + 0.12, n = Math.floor((o.perTier || 120) * (0.5 + Rt / R * 0.5));
      for (var k = 0; k < n; k++) {
        var v = Math.sqrt(rng.next()), a = rng.f(0, TAU), rad = Rt * v, y = yb + th * (1 - v) - 0.18 * v * Rt * 0.6;
        var sh = 0.55 + 0.55 * (0.5 + 0.5 * Math.sin(a * 1.0 + 0.8)) * (0.6 + 0.4 * (1 - v));
        var snowy = snow > 0 && rng.next() < snow * (0.35 + 0.65 * (1 - v * 0.6));
        if (snowy) { var q = 215 + rng.f(0, 40); c.add(Math.cos(a) * rad, y + 0.04, Math.sin(a) * rad, q * 0.92, q * 0.97, q, KIND.SNOW, 0.1, 0.5); }
        else c.add(Math.cos(a) * rad, y, Math.sin(a) * rad, col[0] * sh, col[1] * sh, col[2] * sh, KIND.LEAF, 0.1, 0.5);
      }
    }
    c.add(0, h, 0, 40, 100, 60, KIND.LEAF, 0.1); c.add(0, h * 0.98, 0, snow ? 230 : 40, snow ? 240 : 100, snow ? 250 : 60, snow ? KIND.SNOW : KIND.LEAF, 0.1);
    return c.finish(rng);
  };

  // ribbed sphere (pumpkin) with optional glowing face. returns {body, face}
  P.pumpkin = function (rng, o) {
    var c = new Cluster(), f = new Cluster(), r = o.r || 0.35, flat = o.flat || 0.78, base = o.col || [232, 112, 24], n = o.n || 260, i;
    for (i = 0; i < n; i++) {
      var th = Math.acos(rng.f(-1, 1)), ph = rng.f(0, TAU), rib = 1 + 0.09 * Math.cos(ph * 9), rr = r * rib;
      var x = Math.sin(th) * Math.cos(ph) * rr, y = Math.cos(th) * rr * flat + r * flat, z = Math.sin(th) * Math.sin(ph) * rr;
      var sh = 0.55 + 0.5 * (0.5 + 0.5 * (Math.cos(th) * 0.6 + Math.cos(ph) * 0.3)) - 0.15 * (rib < 1 ? 1 : 0);
      c.add(x, y, z, base[0] * sh, base[1] * sh, base[2] * sh, KIND.DENSE, r * 0.2);
    }
    for (i = 0; i < 10; i++) c.add(rng.f(-0.03, 0.03) + i * 0.004, r * flat * 2 - 0.02 + i * 0.012, rng.f(-0.03, 0.03), 60, 80, 30, KIND.WOOD, 0.06);
    if (o.face) {
      // jack-o-lantern face on the +z side: two eyes, nose, grin
      var pts = [];
      function blob(cx, cy, w2, h2, nn) { for (var k = 0; k < nn; k++) pts.push([cx + rng.f(-w2, w2), cy + rng.f(-h2, h2)]); }
      blob(-0.32 * r, 0.25 * r, 0.14 * r, 0.1 * r, 14); blob(0.32 * r, 0.25 * r, 0.14 * r, 0.1 * r, 14); blob(0, 0.02 * r, 0.06 * r, 0.07 * r, 8);
      for (var k = 0; k < 26; k++) { var u = rng.f(-1, 1); pts.push([u * 0.62 * r, -0.28 * r - 0.18 * r * (1 - u * u) + rng.f(-0.04, 0.04) * r]); }
      pts.forEach(function (p) {
        var yy = p[1] + r * flat, zz = Math.sqrt(Math.max(0.01, r * r - p[0] * p[0] - (p[1] / flat) * (p[1] / flat))) + 0.01;
        f.add(p[0], yy, zz, 255, 170, 40, KIND.FLAME, r * 0.14);
      });
    }
    return { body: c.finish(rng), face: f.finish(rng) };
  };

  // tropical palm. o: h, bend, fronds
  P.palm = function (rng, o) {
    var c = new Cluster(), h = o.h || 6, bend = o.bend || 1.2, nf = o.fronds || 9, i, k;
    function tp(t) { return [bend * t * t * 1.2, h * t]; }
    for (i = 0; i < 90; i++) {
      var t = rng.next(), p = tp(t), a = rng.f(0, TAU), rr = 0.17 * (1 - 0.4 * t), ring = (Math.floor(t * 28) % 2) ? 0.82 : 1.05, s = 0.85 * ring * (0.7 + 0.4 * rng.next());
      c.add(p[0] + Math.cos(a) * rr, p[1], Math.sin(a) * rr, 150 * s, 118 * s, 82 * s, KIND.WOOD, 0.13, t * 0.5);
    }
    var top = tp(1);
    for (i = 0; i < nf; i++) {
      var ang = (i / nf) * TAU + rng.f(-0.25, 0.25), len = rng.f(2.2, 3.1), dx = Math.cos(ang), dz = Math.sin(ang), lift = rng.f(0.35, 0.75);
      for (var s = 0; s <= 1.0001; s += 0.04) {
        var fx = top[0] + dx * s * len, fz = dz * s * len, fy = top[1] + Math.sin(s * 2.6) * len * lift * 0.5 - s * s * len * 0.55;
        var gcol = [38 + 20 * s, 130 - 25 * s, 48], sh = 0.8 + 0.4 * rng.next();
        c.add(fx, fy, fz, gcol[0] * sh, gcol[1] * sh, gcol[2] * sh, KIND.LEAF, 0.1, 0.6 + s * 1.4);
        if (s > 0.12) for (k = -1; k <= 1; k += 2) {      // leaflets on both sides, drooping
          var lx = -dz * k, lz = dx * k, ll = 0.55 * (1 - s * 0.6) * (0.7 + 0.5 * rng.next());
          c.add(fx + lx * ll * 0.5, fy - ll * 0.45, fz + lz * ll * 0.5, gcol[0] * sh * 0.9, gcol[1] * sh * 0.95, gcol[2] * sh, KIND.LEAF, 0.09, 0.8 + s * 1.6);
          c.add(fx + lx * ll, fy - ll * 0.85, fz + lz * ll, gcol[0] * sh * 0.8, gcol[1] * sh * 0.9, gcol[2] * sh, KIND.LEAF, 0.08, 1 + s * 1.8);
        }
      }
    }
    for (i = 0; i < 8; i++) c.add(top[0] + rng.f(-0.18, 0.18), top[1] - 0.25 + rng.f(-0.08, 0.08), rng.f(-0.18, 0.18), 120, 82, 40, KIND.DENSE, 0.12, 0.3);
    return c.finish(rng);
  };

  // heart outline/fill in the XY plane, size ~1 unit tall
  P.heart = function (rng, n, col, fill) {
    var c = new Cluster();
    for (var i = 0; i < n; i++) {
      var t = rng.f(0, TAU), k = fill ? Math.sqrt(rng.next()) : 1;
      var x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      var sh = 0.8 + 0.3 * rng.next();
      c.add(x * k / 34, y * k / 34 + 0.5, rng.f(-0.02, 0.02), col[0] * sh, col[1] * sh, col[2] * sh, KIND.HEART, 0.07, 0);
    }
    return c.finish(rng);
  };

  // simple low bush / shrub
  P.bush = function (rng, o) {
    var c = new Cluster(), r = o.r || 0.7, pal = o.pal;
    for (var i = 0; i < (o.n || 120); i++) {
      var d = dirv(rng), rad = r * Math.cbrt(rng.next()), col = rng.pick(pal), sh = 0.6 + 0.5 * (d[1] * 0.5 + 0.5);
      c.add(d[0] * rad, Math.abs(d[1]) * rad * 0.7 + 0.1, d[2] * rad, col[0] * sh, col[1] * sh, col[2] * sh, KIND.LEAF, 0.09);
    }
    return c.finish(rng);
  };

  // soft cloud made of puffs. o: r, n, col (base), shade
  P.cloud = function (rng, o) {
    var c = new Cluster(), r = o.r || 6, nb = o.puffs || 7, base = o.col || [255, 255, 255];
    for (var b = 0; b < nb; b++) {
      var bx = rng.f(-r, r) * 1.2, by = rng.f(-0.15, 0.4) * r, bz = rng.f(-r * 0.3, r * 0.3), br = r * rng.f(0.35, 0.6);
      for (var i = 0; i < (o.n || 120); i++) {
        var d = dirv(rng), rad = br * Math.cbrt(rng.next()), sh = 0.72 + 0.28 * (d[1] * 0.5 + 0.5);
        c.add(bx + d[0] * rad, by + d[1] * rad * 0.65, bz + d[2] * rad, base[0] * sh, base[1] * sh, base[2] * sh, o.kind === undefined ? KIND.LIGHT : o.kind, br * 0.28, 0);
      }
    }
    return c.finish(rng);
  };

  // axis-aligned box surface (buildings, barns, cabins). faces: front is +z side. col(face,u,v) -> [r,g,b]
  P.box = function (c, rng, x0, y0, z0, sx, sy, sz, n, colFn, kind, size) {
    var A = [sy * sz, sy * sz, sx * sz, sx * sz, sx * sy, sx * sy], tot = A[0] * 2 + A[2] * 2 + A[4] * 2;
    for (var i = 0; i < n; i++) {
      var q = rng.next() * tot, f = 0, acc = 0;
      for (f = 0; f < 6; f++) { acc += A[f]; if (q <= acc) break; }
      if (f > 5) f = 5;
      var u = rng.next(), v = rng.next(), x, y, z;
      if (f < 2) { x = f ? sx : 0; y = u * sy; z = v * sz; }
      else if (f < 4) { y = f === 3 ? sy : 0; x = u * sx; z = v * sz; }
      else { z = f === 5 ? sz : 0; x = u * sx; y = v * sy; }
      var col = colFn(f, u, v, x, y, z);
      c.add(x0 + x, y0 + y, z0 + z, col[0], col[1], col[2], kind || KIND.DENSE, size || 0.12, 0);
    }
  };

  P.makeRng = function (seed) { return new Rng(seed); };
})(typeof window !== 'undefined' ? window : globalThis);
