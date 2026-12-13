#!/usr/bin/env node
/* render.js — render any scene headless (no browser) to PNG frames or an MP4.
 *
 *   node tools/render.js spring                 -> out/spring_t05.png, _t15.png ...
 *   node tools/render.js spring --times 2,10    -> frames at 2 s and 10 s
 *   node tools/render.js spring --video 12      -> out/spring.mp4 (12 seconds, 30 fps)
 *   node tools/render.js spring --loop 10       -> out/spring.mp4, a SEAMLESS 10 s loop (last 1.5 s dissolves into the start; --fade 2 to change)
 *   node tools/render.js --all                  -> one still of every scene
 *
 * Needs node 16+, and ffmpeg for PNG/MP4 output.
 */
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
var root = path.join(__dirname, '..');
['core/glyphs.js', 'core/engine.js', 'core/props.js', 'core/forest.js', 'core/fireworks.js'].forEach(function (f) {
  var p = path.join(root, f); if (fs.existsSync(p)) require(p);
});
fs.readdirSync(path.join(root, 'scenes')).forEach(function (f) { if (/\.js$/.test(f)) require(path.join(root, 'scenes', f)); });
var G = globalThis.GlyphWorlds;

var args = process.argv.slice(2), outDir = path.join(root, 'out');
fs.mkdirSync(outDir, { recursive: true });
function opt(name, def) { var i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; }
var ids = args.indexOf('--all') >= 0 ? Object.keys(G.scenes) : [args[0]];
var times = opt('times', '4,14').split(',').map(Number), video = Number(opt('video', 0)), loopT = Number(opt('loop', 0)), fadeT = Number(opt('fade', 1.5));
var fps = 30, dt = 1 / fps;

function savePng(world, file) {
  var raw = Buffer.from(world.fb.buffer, world.fb.byteOffset, world.fb.byteLength);
  var tmp = file + '.rgba'; fs.writeFileSync(tmp, raw);
  cp.execSync('ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s ' + world.W + 'x' + world.H + ' -i "' + tmp + '" -frames:v 1 "' + file + '"');
  fs.unlinkSync(tmp);
}

ids.forEach(function (id) {
  var inst = G.build(id), ms0 = Date.now(), frames = 0;
  if (loopT > 0) {
    // Render loopT + fade seconds, then dissolve (cell by cell) the frames of the extra tail into the first frames,
    // so the last frame flows straight into the first one when the file repeats.
    var W = inst.world, fsz = W.fb.byteLength, total = Math.round((loopT + fadeT) * fps), n = Math.round(loopT * fps), nf = Math.round(fadeT * fps);
    var fileL = path.join(outDir, id + '.mp4'), rawIn = fileL + '.in', rawOut = fileL + '.raw', fdIn = fs.openSync(rawIn, 'w');
    for (var i2 = 0; i2 < total; i2++) { G.step(inst, dt); frames++; fs.writeSync(fdIn, Buffer.from(W.fb.buffer, W.fb.byteOffset, fsz)); }
    fs.closeSync(fdIn);
    var rd = fs.openSync(rawIn, 'r'), wr = fs.openSync(rawOut, 'w'), bufA = Buffer.alloc(fsz), bufB = Buffer.alloc(fsz);
    for (var k = 0; k < n; k++) {
      fs.readSync(rd, bufA, 0, fsz, k * fsz);
      if (k < nf) {
        fs.readSync(rd, bufB, 0, fsz, (n + k) * fsz);
        var A = new Uint32Array(bufA.buffer, bufA.byteOffset, fsz / 4), B = new Uint32Array(bufB.buffer, bufB.byteOffset, fsz / 4), p = k / nf; p = p * p * (3 - 2 * p);
        for (var r = 0; r < W.rows; r++) for (var c = 0; c < W.cols; c++) {
          var thr = W.phase[r * W.cols + c] * 0.7 + (c / W.cols) * 0.3;
          if (thr <= p * 1.02) continue;                       // this cell already shows the start of the loop
          for (var y = 0; y < W.ch; y++) { var o = (r * W.ch + y) * W.W + c * W.cw; for (var x = 0; x < W.cw; x++) A[o + x] = B[o + x]; }   // otherwise still show the tail
        }
      }
      fs.writeSync(wr, bufA, 0, fsz);
    }
    fs.closeSync(rd); fs.closeSync(wr);
    // self-check: the jump from the last frame to the first should be as small as between any two neighbouring frames
    var chk = fs.openSync(rawOut, 'r'), f0 = Buffer.alloc(fsz), f1 = Buffer.alloc(fsz), f2 = Buffer.alloc(fsz);
    function frameDiff(a, b) { var d = 0, cnt = 0; for (var q = 0; q < fsz; q += 28) { d += Math.abs(a[q] - b[q]) + Math.abs(a[q + 1] - b[q + 1]) + Math.abs(a[q + 2] - b[q + 2]); cnt += 3; } return d / cnt; }
    fs.readSync(chk, f0, 0, fsz, 0); fs.readSync(chk, f1, 0, fsz, (n - 1) * fsz); fs.readSync(chk, f2, 0, fsz, (n - 2) * fsz); fs.closeSync(chk);
    console.log(id + ': loop seam jump ' + frameDiff(f1, f0).toFixed(1) + '  (normal frame-to-frame ' + frameDiff(f2, f1).toFixed(1) + ')');
    cp.execSync('ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s ' + W.W + 'x' + W.H + ' -r ' + fps + ' -i "' + rawOut + '" -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -pix_fmt yuv420p -crf 21 "' + fileL + '"');
    fs.unlinkSync(rawIn); fs.unlinkSync(rawOut);
  } else   if (video > 0) {
    var file = path.join(outDir, id + '.mp4'), raw = file + '.raw', fd = fs.openSync(raw, 'w');
    for (var i = 0; i < video * fps; i++) { G.step(inst, dt); frames++; fs.writeSync(fd, Buffer.from(inst.world.fb.buffer, inst.world.fb.byteOffset, inst.world.fb.byteLength)); }
    fs.closeSync(fd);
    cp.execSync('ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s ' + inst.world.W + 'x' + inst.world.H + ' -r ' + fps + ' -i "' + raw + '" -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -pix_fmt yuv420p -crf 24 "' + file + '"');
    fs.unlinkSync(raw);
  } else {
    var sorted = times.slice().sort(function (a, b) { return a - b; });
    sorted.forEach(function (T) {
      while (inst.t < T - 1e-6) { G.step(inst, dt); frames++; }
      savePng(inst.world, path.join(outDir, id + '_t' + String(T).padStart(2, '0') + '.png'));
    });
  }
  console.log(id + ': ' + frames + ' frames in ' + (Date.now() - ms0) + ' ms (' + Math.round((Date.now() - ms0) / Math.max(1, frames) * 10) / 10 + ' ms/frame)');
});
