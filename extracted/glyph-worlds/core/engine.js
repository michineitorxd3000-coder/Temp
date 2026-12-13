/* engine.js — the glyph-world renderer.
 *
 * Pipeline (same idea as the Python tree, but incremental and allocation-free):
 *   1. a scene emits 3D points every frame:  world.push(x,y,z, r,g,b, kind, size)
 *   2. each point is projected with perspective into a grid of 5x7-pixel cells;
 *      the nearest point wins the cell (depth buffer), fog is applied on the way
 *   3. additive points / glows / light beams are accumulated separately
 *   4. render() turns every cell into a character: strokes at full brightness on
 *      a darker background of the same color, picked from the character family of
 *      the point's kind, flickering over time
 *
 * No DOM is touched except in G.mount(), so scenes can be rendered headless.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds = root.GlyphWorlds || {};
  var GL = G.glyphs, KIND = GL.KIND;

  function World(o) {
    o = o || {};
    this.cw = o.cellW || 5; this.ch = o.cellH || 7;
    this.cols = o.cols || 240; this.rows = o.rows || 96;
    this.W = this.cols * this.cw; this.H = this.rows * this.ch;
    var N = this.N = this.cols * this.rows;
    this.fb = new Uint32Array(this.W * this.H);
    this.depth = new Float32Array(N);
    this.cr = new Uint8ClampedArray(N); this.cg = new Uint8ClampedArray(N); this.cb = new Uint8ClampedArray(N); this.ck = new Uint8Array(N);
    this.ar = new Float32Array(N); this.ag = new Float32Array(N); this.ab = new Float32Array(N); this.ak = new Uint8Array(N);
    this.phase = new Float32Array(N);
    this.vig = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      var h = Math.imul(i + 1, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13;
      this.phase[i] = (h >>> 0) / 4294967296;
    }
    var hz = []; for (var k = 0; k < 16; k++) hz.push(3);
    this.cfg = {
      bgKind: KIND.DUST, bgHz: 1.2, bgMul: 0, gain: 1.0, exposure: 1, vignette: 0.35,
      fogColor: [128, 128, 140], fogDensity: 0, fogStart: 0, hz: hz
    };
    if (o.cfg) for (var key in o.cfg) this.cfg[key] = o.cfg[key];
    this.flash = 0;                              // extra brightness (lightning, firework glare)
    // optional ground/water plane rendered per cell ("mode 7"): {y, maxDist, fn(x,z,t,zc,out) -> kind}
    this.floor = null;
    this._fl = [0, 0, 0];
    this.sky = function (nx, ny, t, out) { out[0] = 10; out[1] = 10; out[2] = 16; };
    this._sky = [0, 0, 0];
    this.t = 0;
    this.setCamera(0, 1.7, 0, 0, 0, 70);
    this.applyVignette();
  }

  World.prototype.applyVignette = function () {
    var v = this.cfg.vignette;
    for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
      var dx = (c / this.cols - 0.5) * 2, dy = (r / this.rows - 0.5) * 2;
      this.vig[r * this.cols + c] = Math.max(0.3, 1 - v * (dx * dx * 0.8 + dy * dy * 0.6));
    }
  };

  World.prototype.setCamera = function (x, y, z, yaw, pitch, hfovDeg) {
    this.cx = x; this.cy = y; this.cz = z;
    var sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    this.fx = sy * cp; this.fy = sp; this.fz = cy * cp;       // forward
    this.rx = cy; this.rz = -sy;                               // right (ry = 0)
    this.ux = this.fy * this.rz;                               // up = forward x right
    this.uy = this.fz * this.rx - this.fx * this.rz;
    this.uz = -this.fy * this.rx;
    this.focal = (this.W * 0.5) / Math.tan(hfovDeg * Math.PI / 360);
  };

  World.prototype.beginFrame = function () {
    this.depth.fill(1e9);
    this.ar.fill(0); this.ag.fill(0); this.ab.fill(0); this.ak.fill(0);
  };

  // project a world point; result in this.px, this.py, this.pz (pz<=0 means behind camera)
  World.prototype.project = function (x, y, z) {
    var dx = x - this.cx, dy = y - this.cy, dz = z - this.cz;
    var zc = dx * this.fx + dy * this.fy + dz * this.fz;
    this.pz = zc;
    if (zc < 0.3) return false;
    var inv = this.focal / zc;
    this.px = this.W * 0.5 + (dx * this.rx + dz * this.rz) * inv;
    this.py = this.H * 0.5 - (dx * this.ux + dy * this.uy + dz * this.uz) * inv;
    this.pinv = inv;
    return true;
  };

  // solid point (depth tested, nearest wins the cell)
  World.prototype.push = function (x, y, z, r, g, b, kind, size, noFog) {
    var dx = x - this.cx, dy = y - this.cy, dz = z - this.cz;
    var zc = dx * this.fx + dy * this.fy + dz * this.fz;
    if (zc < 0.4) return;
    var inv = this.focal / zc;
    var sx = this.W * 0.5 + (dx * this.rx + dz * this.rz) * inv;
    var sy = this.H * 0.5 - (dx * this.ux + dy * this.uy + dz * this.uz) * inv;
    if (sx < -30 || sx > this.W + 30 || sy < -30 || sy > this.H + 30) return;
    var cfg = this.cfg;
    if (cfg.fogDensity > 0 && !noFog) {
      var f = 1 - Math.exp(-cfg.fogDensity * Math.max(0, zc - cfg.fogStart));
      var fc = cfg.fogColor;
      r += (fc[0] - r) * f; g += (fc[1] - g) * f; b += (fc[2] - b) * f;
    }
    var pr = size ? size * inv : 0, cw = this.cw, ch = this.ch, cols = this.cols;
    if (pr <= cw * 0.6) {
      var col = (sx / cw) | 0, row = (sy / ch) | 0;
      if (col < 0 || col >= cols || row < 0 || row >= this.rows) return;
      var idx = row * cols + col;
      if (zc < this.depth[idx]) { this.depth[idx] = zc; this.cr[idx] = r; this.cg[idx] = g; this.cb[idx] = b; this.ck[idx] = kind; }
      return;
    }
    if (pr > cw * 4) pr = cw * 4;
    var c0 = Math.max(0, ((sx - pr) / cw) | 0), c1 = Math.min(cols - 1, ((sx + pr) / cw) | 0);
    var r0 = Math.max(0, ((sy - pr) / ch) | 0), r1 = Math.min(this.rows - 1, ((sy + pr) / ch) | 0);
    var pr2 = pr * pr;
    for (var rr = r0; rr <= r1; rr++) {
      var ddy = (rr + 0.5) * ch - sy;
      for (var cc = c0; cc <= c1; cc++) {
        var ddx = (cc + 0.5) * cw - sx;
        if (ddx * ddx + ddy * ddy > pr2) continue;
        var id2 = rr * cols + cc;
        if (zc < this.depth[id2]) { this.depth[id2] = zc; this.cr[id2] = r; this.cg[id2] = g; this.cb[id2] = b; this.ck[id2] = kind; }
      }
    }
  };

  // additive point (light, sparks, fireflies). depth-tested against solids when test is true
  World.prototype.pushAdd = function (x, y, z, r, g, b, kind, size, test) {
    var dx = x - this.cx, dy = y - this.cy, dz = z - this.cz;
    var zc = dx * this.fx + dy * this.fy + dz * this.fz;
    if (zc < 0.4) return;
    var inv = this.focal / zc;
    var sx = this.W * 0.5 + (dx * this.rx + dz * this.rz) * inv;
    var sy = this.H * 0.5 - (dx * this.ux + dy * this.uy + dz * this.uz) * inv;
    var cw = this.cw, ch = this.ch, cols = this.cols;
    var pr = size ? size * inv : 0;
    if (pr > cw * 3) pr = cw * 3;
    var c0 = Math.floor((sx - pr) / cw), c1 = Math.floor((sx + pr) / cw), r0 = Math.floor((sy - pr) / ch), r1 = Math.floor((sy + pr) / ch);
    if (pr <= cw * 0.5) { c0 = c1 = Math.floor(sx / cw); r0 = r1 = Math.floor(sy / ch); }
    for (var rr = r0; rr <= r1; rr++) {
      if (rr < 0 || rr >= this.rows) continue;
      for (var cc = c0; cc <= c1; cc++) {
        if (cc < 0 || cc >= cols) continue;
        var idx = rr * cols + cc;
        if (test && zc > this.depth[idx] + 0.8) continue;
        var f = 1;
        if (pr > cw * 0.5) {                       // round, soft-edged puff
          var ex = ((cc + 0.5) * cw - sx) / pr, ey = ((rr + 0.5) * ch - sy) / pr, d2 = ex * ex + ey * ey;
          if (d2 >= 1) continue;
          f = 1 - d2;
        }
        this.ar[idx] += r * f; this.ag[idx] += g * f; this.ab[idx] += b * f; this.ak[idx] = kind;
      }
    }
  };

  // soft round glow in screen pixels (sun, moon halo, windows, lamps)
  World.prototype.glow = function (sx, sy, rad, r, g, b, amt) {
    var cw = this.cw, ch = this.ch, cols = this.cols;
    var c0 = Math.max(0, ((sx - rad) / cw) | 0), c1 = Math.min(cols - 1, ((sx + rad) / cw) | 0);
    var r0 = Math.max(0, ((sy - rad) / ch) | 0), r1 = Math.min(this.rows - 1, ((sy + rad) / ch) | 0);
    var inv = 1 / rad;
    for (var rr = r0; rr <= r1; rr++) {
      var dy = (rr + 0.5) * ch - sy;
      for (var cc = c0; cc <= c1; cc++) {
        var dx = (cc + 0.5) * cw - sx, d = Math.sqrt(dx * dx + dy * dy) * inv;
        if (d >= 1) continue;
        var f = (1 - d); f = f * f * amt;
        var idx = rr * cols + cc;
        this.ar[idx] += r * f; this.ag[idx] += g * f; this.ab[idx] += b * f;
      }
    }
  };

  // glow anchored in the world (radius in world units)
  World.prototype.glowAt = function (x, y, z, radiusWorld, r, g, b, amt) {
    if (!this.project(x, y, z)) return;
    this.glow(this.px, this.py, radiusWorld * this.pinv, r, g, b, amt);
  };

  // soft light shaft between two screen points
  World.prototype.beam = function (x0, y0, x1, y1, width, r, g, b, amt) {
    var cw = this.cw, ch = this.ch, cols = this.cols;
    var minx = Math.min(x0, x1) - width, maxx = Math.max(x0, x1) + width, miny = Math.min(y0, y1) - width, maxy = Math.max(y0, y1) + width;
    var c0 = Math.max(0, (minx / cw) | 0), c1 = Math.min(cols - 1, (maxx / cw) | 0);
    var r0 = Math.max(0, (miny / ch) | 0), r1 = Math.min(this.rows - 1, (maxy / ch) | 0);
    var vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1;
    for (var rr = r0; rr <= r1; rr++) {
      var py = (rr + 0.5) * ch;
      for (var cc = c0; cc <= c1; cc++) {
        var px = (cc + 0.5) * cw;
        var s = ((px - x0) * vx + (py - y0) * vy) / L2;
        if (s < 0 || s > 1) continue;
        var ex = x0 + vx * s - px, ey = y0 + vy * s - py, d = Math.sqrt(ex * ex + ey * ey) / (width * (0.4 + 0.6 * s));
        if (d >= 1) continue;
        var f = (1 - d); f = f * f * amt * (1 - 0.75 * s);
        var idx = rr * cols + cc;
        this.ar[idx] += r * f; this.ag[idx] += g * f; this.ab[idx] += b * f;
      }
    }
  };

  World.prototype.render = function (t) {
    var cols = this.cols, rows = this.rows, cw = this.cw, ch = this.ch, W = this.W;
    var cfg = this.cfg, FAM = GL.FAMILY, BM = GL.BM, ORD = GL.ORDER, nOrd = ORD.length, FIXED = GL.FIXED, fb = this.fb, hz = cfg.hz;
    var out = this._sky, bgMul = cfg.bgMul, expo = cfg.exposure * cfg.gain + this.flash;
    var depth = this.depth, floor = this.floor, fo = this._fl, focal = this.focal, hasFog = cfg.fogDensity > 0, fc = cfg.fogColor;
    for (var row = 0; row < rows; row++) {
      var ny = row / rows;
      var rowDown = false, ry = 0, pyv = 0, rxBase = 0, rzBase = 0, tFloor = 0;
      if (floor) {
        pyv = this.H * 0.5 - (row + 0.5) * ch;
        ry = this.fy * focal + this.uy * pyv;
        if (ry < -1e-5) { rowDown = true; tFloor = (floor.y - this.cy) / ry; rxBase = this.fx * focal + this.ux * pyv; rzBase = this.fz * focal + this.uz * pyv; }
      }
      for (var col = 0; col < cols; col++) {
        var idx = row * cols + col, r, g, b, kind, rate;
        if (depth[idx] < 1e8) {
          r = this.cr[idx]; g = this.cg[idx]; b = this.cb[idx]; kind = this.ck[idx]; rate = hz[kind];
          r += this.ar[idx]; g += this.ag[idx]; b += this.ab[idx];
        } else {
          var hit = false;
          if (rowDown) {
            var pxv = (col + 0.5) * cw - this.W * 0.5, zc = tFloor * focal;
            if (zc < floor.maxDist) {
              var hx = this.cx + (rxBase + this.rx * pxv) * tFloor, hz2 = this.cz + (rzBase + this.rz * pxv) * tFloor;
              kind = floor.fn(hx, hz2, t, zc, fo); rate = hz[kind];
              r = fo[0]; g = fo[1]; b = fo[2];
              if (hasFog && !floor.noFog) { var ff = 1 - Math.exp(-cfg.fogDensity * Math.max(0, zc - cfg.fogStart)); r += (fc[0] - r) * ff; g += (fc[1] - g) * ff; b += (fc[2] - b) * ff; }
              r += this.ar[idx]; g += this.ag[idx]; b += this.ab[idx];
              hit = true;
            }
          }
          if (!hit) {
            this.sky(col / cols, ny, t, out);
            r = out[0] + this.ar[idx]; g = out[1] + this.ag[idx]; b = out[2] + this.ab[idx];
            kind = cfg.bgKind; rate = cfg.bgHz;
            if (this.ak[idx] && (this.ar[idx] + this.ag[idx] + this.ab[idx]) > 90) { kind = this.ak[idx]; rate = hz[kind]; }
          }
        }
        var m = expo * this.vig[idx];
        r *= m; g *= m; b *= m;
        var mx = r > g ? (r > b ? r : b) : (g > b ? g : b), base = row * ch * W + col * cw, y, o, q;
        if (mx < 11) {                                   // nothing here: pure black, no colour at all
          for (y = 0; y < 7; y++) { o = base + y * W; fb[o] = fb[o + 1] = fb[o + 2] = fb[o + 3] = fb[o + 4] = 0xFF000000; }
          continue;
        }
        var v = mx > 255 ? 1 : mx / 255, fam = FAM[kind];
        var bucket = Math.floor(t * rate + this.phase[idx] * 11) | 0;
        var h = Math.imul(idx, 0x9E3779B1) ^ Math.imul(bucket, 0x85EBCA6B);
        h ^= h >>> 15; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 13; h >>>= 0;
        var gi;
        if (FIXED[kind]) gi = fam[h % fam.length];
        else {                                           // brightness -> character: dim = thin strokes, bright = dense symbols
          var u = Math.pow(v, 0.85) * (nOrd - 0.01) + ((h & 1023) / 1023 - 0.5) * 2.4, ii = u < 0 ? 0 : (u > nOrd - 1 ? nOrd - 1 : u | 0);
          gi = ORD[ii];
        }
        var sc = 255 * (0.55 + 0.45 * v) / mx;           // keep the hue, normalise brightness so symbols stay readable
        r = r * sc; g = g * sc; b = b * sc;
        r = r > 255 ? 255 : r | 0; g = g > 255 ? 255 : g | 0; b = b > 255 ? 255 : b | 0;
        var fg = (0xFF000000 | (b << 16) | (g << 8) | r) >>> 0, bg = 0xFF000000, gb = gi * 35;
        for (y = 0; y < 7; y++) {
          o = base + y * W; q = gb + y * 5;
          fb[o] = BM[q] ? fg : bg; fb[o + 1] = BM[q + 1] ? fg : bg; fb[o + 2] = BM[q + 2] ? fg : bg;
          fb[o + 3] = BM[q + 3] ? fg : bg; fb[o + 4] = BM[q + 4] ? fg : bg;
        }
      }
    }
  };

  // ------------------------------------------------------------------ registry
  G.World = World;
  G.scenes = G.scenes || {};
  G.register = function (id, title, factory) { G.scenes[id] = { id: id, title: title, factory: factory }; };
  G.build = function (id) {
    var entry = G.scenes[id];
    if (!entry) throw new Error('Unknown glyph scene: ' + id);
    var scene = entry.factory();
    var world = new World(scene.world || {});
    scene.init(world);
    return { id: id, scene: scene, world: world, t: 0 };
  };
  G.step = function (inst, dt) {         // advance one scene by dt seconds and render it
    inst.t += dt; inst.world.t = inst.t;
    inst.world.flash = 0;
    inst.world.beginFrame();
    inst.scene.update(inst.world, inst.t, dt);
    inst.world.render(inst.t);
  };

  // ------------------------------------------------------------------ browser loop
  G.mount = function (canvas, id, opts) {
    opts = opts || {};
    var fps = opts.fps || 30, speed = opts.speed || 1;
    var reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { fps = Math.min(fps, 12); speed *= 0.4; }
    var loopSec = opts.loop || 0, fadeSec = opts.fade || 2, pre = null;      // loop: restart the scene every loopSec seconds with a dissolve
    var cur = G.build(id), next = null, trans = null, raf = 0, last = 0, running = false;
    canvas.width = cur.world.W; canvas.height = cur.world.H;
    var ctx = canvas.getContext('2d');
    var outBuf = new Uint32Array(cur.world.W * cur.world.H);
    var img = new ImageData(new Uint8ClampedArray(outBuf.buffer), cur.world.W, cur.world.H);

    function composite(a, b, p) {        // dissolve cell by cell from a to b
      var wa = a.world, wb = b.world, W = wa.W, cw = wa.cw, ch = wa.ch, cols = wa.cols, rows = wa.rows;
      outBuf.set(wa.fb);
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var thr = wb.phase[r * cols + c] * 0.7 + (c / cols) * 0.3;
        if (thr > p * 1.02) continue;
        for (var y = 0; y < ch; y++) {
          var o = (r * ch + y) * W + c * cw;
          for (var x = 0; x < cw; x++) outBuf[o + x] = wb.fb[o + x];
        }
      }
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      var dt = (now - last) / 1000;
      if (dt < 1 / fps - 0.003) return;
      last = now;
      dt = Math.min(dt, 0.1) * speed;
      G.step(cur, dt);
      if (loopSec && !trans) {
        if (!pre && cur.t >= loopSec - fadeSec - 1) pre = G.build(cur.id);          // build the restart early so there is no hitch
        if (pre && cur.t >= loopSec - fadeSec) { next = pre; pre = null; trans = { p: 0, dur: fadeSec }; }
      }
      if (trans) {
        G.step(next, dt);
        trans.p += dt / trans.dur;
        composite(cur, next, trans.p);
        if (trans.p >= 1) { cur = next; next = null; trans = null; }
      } else outBuf.set(cur.world.fb);
      ctx.putImageData(img, 0, 0);
    }
    function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(tick); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function onVis() { if (document.hidden) stop(); else start(); }   // pause when hidden
    document.addEventListener('visibilitychange', onVis);
    if (!document.hidden) start();
    return {
      start: start, stop: stop,
      setScene: function (nid, seconds) { if (trans || nid === cur.id) return; next = G.build(nid); trans = { p: 0, dur: seconds || 1.6 }; },
      current: function () { return cur.id; },
      destroy: function () { stop(); document.removeEventListener('visibilitychange', onVis); }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
