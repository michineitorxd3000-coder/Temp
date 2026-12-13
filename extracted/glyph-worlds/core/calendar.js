/* calendar.js — OPTIONAL helper (not needed to run a scene).
 * Maps a date to a scene id: holiday windows first, then the season, using exact movable dates.
 *   GlyphWorlds.calendar.sceneFor(new Date())            -> 'winter'
 *   GlyphWorlds.calendar.sceneFor(date, {south:true})    -> seasons flipped for the southern hemisphere
 * Scenes that do not exist yet (St. Patrick's, Easter ...) simply fall through to the season.
 */
(function (root) {
  'use strict';
  var G = root.GlyphWorlds = root.GlyphWorlds || {};
  function easter(y) {                       // anonymous Gregorian algorithm
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  }
  function thanksgiving(y) {                 // fourth Thursday of November
    var d = new Date(y, 10, 1), add = (4 - d.getDay() + 7) % 7;
    return new Date(y, 10, 1 + add + 21);
  }
  function dayDiff(a, b) { return Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()) - new Date(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5); }
  function inRange(d, m1, d1, m2, d2) {      // inclusive month/day window, may wrap over New Year
    var v = (d.getMonth() + 1) * 100 + d.getDate(), a = m1 * 100 + d1, b = m2 * 100 + d2;
    return a <= b ? (v >= a && v <= b) : (v >= a || v <= b);
  }
  function sceneFor(date, opts) {
    opts = opts || {}; var d = date || new Date(), y = d.getFullYear();
    var tg = thanksgiving(y), td = dayDiff(d, tg);
    if (inRange(d, 12, 30, 1, 1)) return 'newyear';                    // Dec 30 - Jan 1
    if (inRange(d, 12, 18, 12, 26)) return 'christmas';
    if (inRange(d, 10, 24, 10, 31)) return 'halloween';
    if (td >= -7 && td <= 1) return 'thanksgiving';                    // the week before, through the Friday after
    if (inRange(d, 7, 1, 7, 5)) return 'july4';
    if (inRange(d, 2, 10, 2, 14)) return 'valentine';
    var m = d.getMonth() + 1, s = m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
    if (opts.south) s = { spring: 'autumn', summer: 'winter', autumn: 'spring', winter: 'summer' }[s];
    return s;
  }
  G.calendar = { easter: easter, thanksgiving: thanksgiving, sceneFor: sceneFor };
})(typeof window !== 'undefined' ? window : globalThis);
