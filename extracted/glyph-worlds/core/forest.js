/* forest.js — an endless walk along a winding path, configured per season.
 *
 * Techniques:
 *  - the ground is a per-cell "floor" (ray cast onto a plane), so it never has gaps
 *  - trees, grass, flowers are objects on a repeating strip of length L; the camera
 *    walks forward and objects are re-used (wrapped) as they pass, so the walk never ends
 *  - far trees are drawn with fewer points (LOD); fog hides the rest
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds, P = G.props, KIND = G.glyphs.KIND, TAU = Math.PI * 2;

  G.forestScene = function (cfg) {
    var L = cfg.L || 120, rng = P.makeRng(cfg.seed || 11);
    var pw0 = (cfg.path && cfg.path.w) || 1.1, pamp = (cfg.path && cfg.path.amp) || 1.6;
    var K = TAU / L;
    function pathX(z) { return pamp * Math.sin(K * 2 * z) + pamp * 0.55 * Math.sin(K * 5 * z + 1.3); }
    function pathW(z) { return pw0 * (1 + 0.22 * Math.sin(K * 7 * z + 0.4)); }
    var S = { pathX: pathX, pathW: pathW };

    var grassTile, decorTile, scatter, variants = [], drifts = [], extra = null;

    function lodFor(d) { return d < 9 ? 1 : d < 22 ? 0.55 : d < 45 ? 0.28 : d < 80 ? 0.14 : 0.08; }

    S.world = {
      cfg: {
        bgKind: cfg.bgKind === undefined ? KIND.DUST : cfg.bgKind, bgHz: 1.0, bgMul: 0, exposure: cfg.exposure || 1.05, vignette: cfg.vignette === undefined ? 0.4 : cfg.vignette,
        fogColor: cfg.fog.color, fogDensity: cfg.fog.density, fogStart: cfg.fog.start || 4
      }
    };

    S.init = function (w) {
      S.w = w;
      var i, hz = w.cfg.hz;
      hz[KIND.LEAF] = 2.2; hz[KIND.GRASS] = 1.6; hz[KIND.WOOD] = 0.5; hz[KIND.DENSE] = 1.2; hz[KIND.SPARK] = 7; hz[KIND.LIGHT] = 1.5; hz[KIND.FLAME] = 9;
      w.sky = cfg.sky;
      w.floor = {
        y: 0, maxDist: 260,
        fn: function (x, z, t, zc, out) {
          var pd = Math.abs(x - pathX(z)), pw = pathW(z);
          return cfg.floor(x, z, pd, pw, t, zc, out);
        }
      };
      // tree variants
      for (i = 0; i < cfg.trees.length; i++) {
        var tv = cfg.trees[i], arr = [];
        for (var k = 0; k < (tv.variants || 4); k++) arr.push(tv.make(rng));
        variants.push(arr);
      }
      // scatter trees along the strip
      scatter = new P.Scatter(L);
      var total = cfg.treeCount || 70, wsum = 0;
      cfg.trees.forEach(function (tv) { wsum += tv.weight || 1; });
      for (i = 0; i < total; i++) {
        var q = rng.next() * wsum, ti = 0;
        for (; ti < cfg.trees.length - 1; ti++) { q -= cfg.trees[ti].weight || 1; if (q <= 0) break; }
        var tv2 = cfg.trees[ti], z = rng.f(0, L), side = rng.next() < 0.5 ? -1 : 1;
        var dmin = tv2.dmin === undefined ? pw0 + 1.8 : tv2.dmin, dmax = tv2.dmax || 30;
        var dist = dmin + Math.pow(rng.next(), 1.4) * (dmax - dmin);
        scatter.add({ x: pathX(z) + side * dist, z: z, v: ti, k: rng.i(0, variants[ti].length), s: rng.f(0.85, 1.25) * (tv2.scale || 1), rot: rng.f(0, TAU) });
      }
      scatter.finish();
      // grass blades and decor along the path edges
      grassTile = new P.Tile(L); decorTile = new P.Tile(L);
      var gd = cfg.grass || {};
      var gn = Math.floor(L * 2 * (gd.range || 8) * (gd.density || 5));
      for (i = 0; i < gn; i++) {
        var gz = rng.f(0, L), gx = pathX(gz) + rng.f(-(gd.range || 8), (gd.range || 8));
        var pd = Math.abs(gx - pathX(gz));
        if (pd < pathW(gz) * (gd.clear === undefined ? 0.95 : gd.clear)) continue;
        var base = rng.pick(gd.colors), hgt = rng.f(0.22, 0.5) * (gd.height || 1), lean = rng.f(-0.12, 0.12), sh = rng.f(0.75, 1.15);
        for (var s = 0; s < 3; s++) {
          var kk = (s + 1) / 3;
          grassTile.add(gx + lean * kk, hgt * kk, gz, base[0] * sh * (0.8 + 0.25 * kk), base[1] * sh * (0.8 + 0.25 * kk), base[2] * sh * (0.8 + 0.25 * kk), KIND.GRASS, 0.05 + 0.02 * (1 - kk), kk * kk * 0.6);
        }
      }
      grassTile.finish();
      if (cfg.decor) cfg.decor(decorTile, rng, S);
      decorTile.finish();
      // particles
      if (cfg.particles) drifts = cfg.particles(w, S);
      S.drifts = drifts;
      if (cfg.setup) extra = cfg.setup(w, S, rng);
    };

    S.update = function (w, t, dt) {
      var sp = cfg.speed === undefined ? 1.1 : cfg.speed;
      var camZ = 3 + sp * t, bob = Math.sin(t * 4.6 * sp) * 0.022 * (sp > 0 ? 1 : 0);
      var cxp = pathX(camZ) * 0.8, ahead = pathX(camZ + 10);
      var yaw = Math.atan2(ahead - cxp, 10) * 0.75 + Math.sin(t * 0.21) * 0.035;
      var camY = (cfg.camH || 1.65) + bob;
      w.setCamera(cxp + Math.sin(t * 0.7 * sp) * 0.03, camY, camZ, yaw, cfg.pitch === undefined ? -0.045 : cfg.pitch, cfg.fov || 70);
      var lm = cfg.light ? cfg.light(t) : null;
      var o = lm ? { lr: lm[0], lg: lm[1], lb: lm[2] } : null;
      // world decor and grass
      var gamp = (cfg.sway && cfg.sway.grass) || 0.12;
      grassTile.emit(w, camZ, 0.8, 16, { amp: gamp, lr: o && o.lr, lg: o && o.lg, lb: o && o.lb });
      decorTile.emit(w, camZ, 0.8, 26, { amp: gamp * 1.1, lr: o && o.lr, lg: o && o.lg, lb: o && o.lb });
      // trees
      var tamp = (cfg.sway && cfg.sway.tree) || 0.12;
      scatter.each(camZ, 0.6, cfg.treeFar || 105, function (it, zw) {
        var d = zw - camZ, cl = variants[it.v][it.k], opt = { amp: tamp, frac: lodFor(d), scale: it.s, rot: it.rot, flutter: cfg.flutter || 0.012 };
        if (lm) { opt.lr = lm[0]; opt.lg = lm[1]; opt.lb = lm[2]; }
        P.emit(w, cl, it.x, 0, zw, opt);
      });
      // particles and scene-specific extras
      for (var i = 0; i < drifts.length; i++) { drifts[i].update(w, dt, t); drifts[i].draw(w, t); }
      if (cfg.frame) cfg.frame(w, t, dt, S, extra, camZ);
    };
    return S;
  };
})(typeof window !== 'undefined' ? window : globalThis);
