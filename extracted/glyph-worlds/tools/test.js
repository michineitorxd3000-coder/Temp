#!/usr/bin/env node
/* test.js — headless self-test: (1) date helper, (2) browser loop with a mocked DOM, (3) every scene renders non-blank frames. */
'use strict';
var fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), fails = 0;
function ok(c, m) { if (!c) { fails++; console.log('FAIL ' + m); } else console.log('ok   ' + m); }
// ---- mock browser
var rafQueue = [], now = 0;
globalThis.window = globalThis; globalThis.performance = { now: function () { return now; } };
globalThis.requestAnimationFrame = function (f) { rafQueue.push(f); return rafQueue.length; };
globalThis.cancelAnimationFrame = function () { rafQueue.length = 0; };
globalThis.ImageData = function (data, w, h) { this.data = data; this.width = w; this.height = h; };
var listeners = {}; globalThis.document = { hidden: false, addEventListener: function (n, f) { listeners[n] = f; }, removeEventListener: function () {} };
globalThis.matchMedia = function () { return { matches: false }; };
['core/glyphs.js', 'core/engine.js', 'core/props.js', 'core/forest.js', 'core/fireworks.js', 'core/calendar.js'].forEach(function (f) { require(path.join(root, f)); });
fs.readdirSync(path.join(root, 'scenes')).forEach(function (f) { if (/\.js$/.test(f)) require(path.join(root, 'scenes', f)); });
var G = globalThis.GlyphWorlds, C = G.calendar;
ok(Object.keys(G.glyphs.ID).sort().join('') === '01#/\\|@%$&*'.split('').sort().join(''), 'only the 11 requested symbols exist');
// ---- calendar
function d(y, m, dd) { return new Date(y, m - 1, dd); }
ok(C.easter(2027).getMonth() === 2 && C.easter(2027).getDate() === 28, 'Easter 2027 = March 28');
ok(C.easter(2026).getMonth() === 3 && C.easter(2026).getDate() === 5, 'Easter 2026 = April 5');
ok(C.thanksgiving(2026).getDate() === 26 && C.thanksgiving(2027).getDate() === 25, 'Thanksgiving 2026 = Nov 26, 2027 = Nov 25');
[[d(2026, 10, 31), 'halloween'], [d(2026, 12, 25), 'christmas'], [d(2026, 12, 31), 'newyear'], [d(2027, 1, 1), 'newyear'], [d(2026, 7, 4), 'july4'], [d(2027, 2, 14), 'valentine'], [d(2026, 11, 26), 'thanksgiving'],
 [d(2026, 4, 15), 'spring'], [d(2026, 8, 1), 'summer'], [d(2026, 10, 2), 'autumn'], [d(2027, 1, 20), 'winter']].forEach(function (c) { ok(C.sceneFor(c[0]) === c[1], c[0].toDateString() + ' -> ' + c[1]); });
ok(C.sceneFor(d(2026, 12, 11)) === 'winter', 'today (Dec 11) -> winter');
// ---- browser loop with a fake canvas
var puts = 0, canvas = { width: 0, height: 0, getContext: function () { return { putImageData: function () { puts++; } }; } };
var ctl = G.mount(canvas, 'spring');
function pump(frames) { for (var i = 0; i < frames; i++) { now += 34; var q = rafQueue.splice(0); q.forEach(function (f) { f(now); }); } }
pump(10); ok(puts >= 8, 'mount draws frames (' + puts + ')');
ctl.setScene('halloween', 0.5); pump(30); ok(ctl.current() === 'halloween', 'scene transition completes');
listeners.visibilitychange && (document.hidden = true, listeners.visibilitychange()); var before = puts; pump(10); ok(puts === before, 'loop pauses while hidden');
document.hidden = false; listeners.visibilitychange(); pump(5); ok(puts > before, 'loop resumes when visible'); ctl.destroy();
// ---- seamless loop option restarts the scene with a dissolve and keeps drawing
var c2 = { width: 0, height: 0, getContext: function () { return { putImageData: function () { puts++; } }; } }, ctl2 = G.mount(c2, 'winter', { loop: 3, fade: 1 });
var p0 = puts; pump(160); ok(puts - p0 >= 150, 'loop option keeps drawing through 2 restarts (' + (puts - p0) + ' frames)'); ctl2.destroy();
// ---- only the 11 symbols, and no colour outside them (each cell: black + at most ONE colour)
ok(G.glyphs.count === 11 && G.glyphs.SYMBOLS === '01#/\\|@%$&*', 'glyph set is exactly 0 1 # / \\ | @ % $ & *');
// ---- every scene draws something and does not explode over 30 s
Object.keys(G.scenes).forEach(function (id) {
  try {
    var inst = G.build(id), lit = 0, sum = 0;
    for (var i = 0; i < 30 * 30; i++) G.step(inst, 1 / 30);
    var fb = inst.world.fb; for (var k = 0; k < fb.length; k += 97) { var px = fb[k]; sum += (px & 255) + ((px >> 8) & 255) + ((px >> 16) & 255); if ((px & 0xffffff) > 0x303030) lit++; }
    ok(lit > 500 && sum > 1e5, id + ' renders 30 s of frames (lit samples ' + lit + ')');
    var bad = 0, wd = inst.world; for (var r = 0; r < wd.rows; r += 5) for (var c = 0; c < wd.cols; c += 5) { var seen = {}, cnt = 0; for (var y = 0; y < wd.ch; y++) for (var x = 0; x < wd.cw; x++) { var px = fb[(r * wd.ch + y) * wd.W + c * wd.cw + x]; if ((px & 0xffffff) && !seen[px]) { seen[px] = 1; cnt++; } } if (cnt > 1) bad++; }
    ok(bad === 0, id + ': every cell is black + one symbol colour (bad cells ' + bad + ')');
  } catch (e) { ok(false, id + ' threw ' + e.message); }
});
console.log(fails ? fails + ' failure(s)' : 'all tests passed'); process.exit(fails ? 1 : 0);
