/* fireworks.js — a pooled firework system (rockets, bursts, sparks, glare).
 *
 * Rockets climb with a spark trail, burst into one of several shell types, and the sparks fall under gravity and
 * drag, cooling from white-hot to the shell colour. Every burst also casts a soft glow on the sky.
 * Draw with an optional mirror (y -> -y) for reflections on water.
 *
 *   var fw = new G.Fireworks({ palettes:[[[255,60,60]],[[255,255,255]]], area:{x0,x1,z0,z1,y0}, burstY:[28,48], rate:0.8 });
 *   fw.update(w, dt, t);  fw.draw(w, t, {mirror:true, mirrorDim:0.35});
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;

  function Fireworks(o) {
    this.o = o; this.rng = P.makeRng(o.seed || 91);
    this.cap = o.cap || 3200;
    var n = this.cap;
    this.x = new Float32Array(n); this.y = new Float32Array(n); this.z = new Float32Array(n);
    this.vx = new Float32Array(n); this.vy = new Float32Array(n); this.vz = new Float32Array(n);
    this.life = new Float32Array(n); this.max = new Float32Array(n);
    this.r = new Float32Array(n); this.g = new Float32Array(n); this.b = new Float32Array(n);
    this.drag = new Float32Array(n); this.grav = new Float32Array(n); this.type = new Uint8Array(n);
    this.cur = 0; this.rockets = []; this.flashes = []; this.acc = 0.5; this.scale = o.scale || 1;
    this.glare = 0;
  }
  Fireworks.prototype.spark = function (x, y, z, vx, vy, vz, life, c, drag, grav, type) {
    var i = this.cur; this.cur = (this.cur + 1) % this.cap;
    this.x[i] = x; this.y[i] = y; this.z[i] = z; this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz;
    this.life[i] = life; this.max[i] = life; this.r[i] = c[0]; this.g[i] = c[1]; this.b[i] = c[2];
    this.drag[i] = drag; this.grav[i] = grav; this.type[i] = type || 0;
  };
  Fireworks.prototype.launch = function () {
    var o = this.o, r = this.rng, a = o.area, pal = r.pick(o.palettes);
    var by = r.f(o.burstY[0], o.burstY[1]);
    this.rockets.push({ x: r.f(a.x0, a.x1), y: a.y0, z: r.f(a.z0, a.z1), by: by, vy: Math.sqrt(2 * 9 * (by - a.y0)) * 1.0, pal: pal, type: r.pick(o.types || ['peony', 'peony', 'ring', 'willow', 'crackle', 'double']), drift: r.f(-1.5, 1.5) });
  };
  Fireworks.prototype.burst = function (R) {
    var r = this.rng, S = this.scale, c = R.pal[0], c2 = R.pal[R.pal.length > 1 ? 1 : 0], n, i, sp, d, ang, ux, uy, uz, th;
    function dir() { var x = r.f(-1, 1), y = r.f(-1, 1), z = r.f(-1, 1), l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; }
    var type = R.type;
    if (type === 'ring') {
      n = 110; var nx = r.f(-0.5, 0.5), nz = r.f(-0.5, 0.5), ny = 1, nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      var ax = [ny / nl, -nx / nl, 0], l2 = Math.hypot(ax[0], ax[1]) || 1; ax = [ax[0] / l2, ax[1] / l2, 0];
      var bx = [ny * 0 - 0, 0, 0]; // second axis via cross product
      var cx = [(nx / nl), (ny / nl), (nz / nl)], bb = [cx[1] * ax[2] - cx[2] * ax[1], cx[2] * ax[0] - cx[0] * ax[2], cx[0] * ax[1] - cx[1] * ax[0]];
      for (i = 0; i < n; i++) { th = i / n * TAU; sp = 13 * S; this.spark(R.x, R.y, R.z, (Math.cos(th) * ax[0] + Math.sin(th) * bb[0]) * sp, (Math.cos(th) * ax[1] + Math.sin(th) * bb[1]) * sp, (Math.cos(th) * ax[2] + Math.sin(th) * bb[2]) * sp, r.f(1.6, 2.2), c, 1.3, 4, 0); }
    } else if (type === 'willow') {
      n = 200; for (i = 0; i < n; i++) { d = dir(); sp = r.f(5, 9.5) * S; this.spark(R.x, R.y, R.z, d[0] * sp, d[1] * sp, d[2] * sp, r.f(3, 4.4), [255, 200, 90], 0.75, 3.2, 0); }
    } else if (type === 'double') {
      for (i = 0; i < 220; i++) { d = dir(); sp = (i < 90 ? r.f(4, 6) : r.f(10, 14)) * S; this.spark(R.x, R.y, R.z, d[0] * sp, d[1] * sp, d[2] * sp, r.f(1.5, 2.3), i < 90 ? c2 : c, 1.15, 5, 0); }
    } else {
      n = type === 'crackle' ? 200 : 240;
      for (i = 0; i < n; i++) { d = dir(); sp = r.f(9, 15) * S; this.spark(R.x, R.y, R.z, d[0] * sp, d[1] * sp, d[2] * sp, r.f(1.5, 2.4), r.next() < 0.25 ? c2 : c, 1.15, 5, type === 'crackle' ? 1 : 0); }
    }
    this.flashes.push({ x: R.x, y: R.y, z: R.z, age: 0, c: c, p: 1 });
  };
  Fireworks.prototype.update = function (w, dt, t) {
    var o = this.o, r = this.rng, i, k;
    this.acc += dt * (typeof o.rate === 'function' ? o.rate(t) : o.rate);
    while (this.acc >= 1) { this.acc -= 1; this.launch(); }
    for (i = this.rockets.length - 1; i >= 0; i--) {
      var R = this.rockets[i];
      R.vy -= 9 * dt; R.y += R.vy * dt; R.x += R.drift * dt;
      for (k = 0; k < 2; k++) this.spark(R.x, R.y, R.z, r.f(-0.4, 0.4), r.f(-1.5, -0.5), r.f(-0.4, 0.4), r.f(0.3, 0.7), [255, 190, 90], 1.5, 3, 0);
      if (R.vy <= 1.2 || R.y >= R.by) { this.burst(R); this.rockets.splice(i, 1); }
    }
    this.glare = 0;
    for (i = this.flashes.length - 1; i >= 0; i--) { var F = this.flashes[i]; F.age += dt; if (F.age > 1.4) this.flashes.splice(i, 1); else this.glare += Math.pow(1 - F.age / 1.4, 2); }
    for (i = 0; i < this.cap; i++) {
      if (this.life[i] <= 0) continue;
      var lf = this.life[i] - dt, dr = Math.exp(-this.drag[i] * dt);
      this.vx[i] *= dr; this.vy[i] = this.vy[i] * dr - this.grav[i] * dt; this.vz[i] *= dr;
      this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.z[i] += this.vz[i] * dt;
      if (lf <= 0 && this.type[i] === 1) { for (k = 0; k < 3; k++) this.spark(this.x[i], this.y[i], this.z[i], r.f(-3, 3), r.f(-3, 3), r.f(-3, 3), r.f(0.12, 0.3), [255, 255, 235], 3, 0, 0); }
      this.life[i] = lf;
    }
  };
  Fireworks.prototype.draw = function (w, t, m) {
    var i, o = this.o, sz = (o.size || 0.2) * this.scale, ground = o.area.y0;
    for (i = 0; i < this.cap; i++) {
      var lf = this.life[i]; if (lf <= 0) continue;
      var k = lf / this.max[i], I = Math.pow(k, 0.55) * (0.75 + 0.25 * Math.sin(t * 40 + i)), hot = Math.max(0, k - 0.72) / 0.28;
      var r = (this.r[i] * (1 - hot * 0.5) + 255 * hot * 0.5) * I * 1.7, g = (this.g[i] * (1 - hot * 0.5) + 255 * hot * 0.5) * I * 1.7, b = (this.b[i] * (1 - hot * 0.5) + 255 * hot * 0.5) * I * 1.7;
      w.pushAdd(this.x[i], this.y[i], this.z[i], r, g, b, KIND.SPARK, sz, false);
      if (m && m.mirror) { var d = m.mirrorDim || 0.35; w.pushAdd(this.x[i] + Math.sin(t * 3 + i) * 0.4, 2 * ground - this.y[i], this.z[i], r * d, g * d, b * d, KIND.SPARK, sz * 1.3, false); }
    }
    for (i = 0; i < this.rockets.length; i++) { var R = this.rockets[i]; w.pushAdd(R.x, R.y, R.z, 255, 230, 160, KIND.SPARK, 0.3, false); }
    for (i = 0; i < this.flashes.length; i++) {
      var F = this.flashes[i], f = Math.pow(1 - F.age / 1.4, 2);
      w.glowAt(F.x, F.y, F.z, (o.glowRadius || 55) * this.scale, F.c[0], F.c[1], F.c[2], 0.6 * f);
      if (m && m.mirror) w.glowAt(F.x, 2 * ground - F.y, F.z, (o.glowRadius || 55) * this.scale * 0.8, F.c[0], F.c[1], F.c[2], 0.25 * f);
    }
    w.flash += Math.min(0.12, this.glare * 0.035);
  };
  G.Fireworks = Fireworks;
})(typeof window !== 'undefined' ? window : globalThis);
