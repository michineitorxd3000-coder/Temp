# Glyph Worlds

Ten code-generated animated environments drawn entirely out of just 11 text symbols — `0 1 # / \ | @ % $ & *` — coloured and shaded to form the picture.
No images, videos, GIFs, downloaded assets or dependencies — every pixel comes from code.

| Scene | File | Highlights |
|---|---|---|
| Spring — Enchanted Forest | `spring.html` | endless winding path, cherry/birch/oak trees, sun shafts, petals, pollen, butterflies |
| Summer — Tropical Paradise | `summer.html` | rolling waves + foam + tide, sun glitter, palms, 3D clouds, island, boat, gulls, crab |
| Autumn — Golden Forest | `autumn.html` | leaf-carpeted path, red/orange/gold trees, gusting wind that drives the falling leaves |
| Winter — Frozen Wilderness | `winter.html` | aurora, mountains, frozen lake with cracks and glints, snow pines, 3 snowfall layers |
| Christmas — Snowy Village | `christmas.html` | decorated tree with twinkling lights, cabin, snowman, light pools on snow, Santa's sleigh |
| Halloween — Haunted Forest | `halloween.html` | moon, gnarled trees, glowing jack-o'-lanterns, mansion, bats, ghost wisps, lightning |
| Thanksgiving — Harvest Countryside | `thanksgiving.html` | golden hour farm, barn, silo, hay bales, pumpkin wagon, corn field, scarecrow, geese |
| New Year's Eve — City Skyline | `newyear.html` | thousands of switching windows, clock tower, river reflections, fireworks, midnight finale volley |
| Independence Day — Lakeside | `july4.html` | dock, rippling flag, bunting, red/white/blue fireworks mirrored in the lake |
| Valentine's Day — Sunset Hearts | `valentine.html` | heart trees, 3 layers of rising hearts, beating heart of light, sea glitter, doves |

## Run it
Open any `*.html` in a browser (double-click is fine — no server or build step). `index.html` is a gallery with a
scene picker and dissolve transition. Keys on a scene page: **SPACE** pause, **D** fps.

## How it works (the technique, taken from the Python tree + the two videos)
1. **Points in 3D.** Scenes emit coloured points every frame (`world.push`). Trees, clouds, buildings, sparks are all point clouds.
2. **Perspective + camera.** `engine.js` projects points into a grid of 5x7-pixel character cells; the nearest point wins a cell (depth buffer); fog is applied on the way.
3. **Glyph bitmaps.** Each cell is drawn as a 5x7 bitmap: strokes at full brightness on a darker background of the same colour.
   Only the 11 symbols `0 1 # / \ | @ % $ & *` exist (`glyphs.js`). Every point has a *kind* (leaf, wave, snow, spark ...) and each kind owns a family made from those symbols; colour and density do the rest.
4. **Flicker.** Cells re-pick their character a few times per second — the "matrix" shimmer from the eye video.
5. **Additive light.** Sparks, windows, glows and light shafts are added on top (`pushAdd`, `glow`, `beam`), like the red dots in the spider video.
6. **Ground/water plane per cell.** `world.floor` ray-casts each empty cell onto a plane, so ground and water have no gaps at any distance.
7. **Endless worlds.** Forest scenes repeat a strip of length `L` and wrap objects as the camera walks, so the loop never ends (`forest.js`, `props.js` Scatter/Tile).
8. **Procedural motion.** Wind gusts, sway, wave trains, rippling flags, wing flaps and firework physics are all computed from time `t`.

## Files
```
core/glyphs.js      character bitmaps and families
core/engine.js      renderer + browser loop (G.mount) + dissolve transition
core/props.js       rng/noise, point-cloud clusters, tiles, particles, tree/palm/pumpkin builders
core/forest.js      endless-walk forest scene factory (spring, autumn, halloween use it)
core/fireworks.js   pooled firework system with reflections
core/calendar.js    OPTIONAL: date -> scene id (exact Easter/Thanksgiving) for later integration
scenes/*.js         one file per environment (each registers itself)
tools/render.js     headless renderer: PNG stills or MP4 (needs node + ffmpeg)
tools/test.js       self-test: date logic, browser loop with a mocked DOM, every scene renders
```

## Make your own scene
```js
GlyphWorlds.register('myscene', 'My Scene', function () {
  return {
    world: { cfg: { bgMul: 0.5, exposure: 1.4, fogColor: [..], fogDensity: 0.01 } },   // look
    init: function (w) { w.sky = function (nx, ny, t, out) { out[0]=..; out[1]=..; out[2]=..; };
                         w.floor = { y: 0, maxDist: 500, fn: function (x, z, t, zc, out) { ...; return KIND.GRASS; } }; },
    update: function (w, t, dt) { w.setCamera(x, y, z, yaw, pitch, fovDeg);  w.push(x,y,z, r,g,b, kind, size); }
  };
});
```
Copy any `*.html`, change the two ids, done.

## Looping
- **Live:** every page calls `GlyphWorlds.mount(canvas, id, { loop: 60, fade: 2 })` — after 60 s the scene restarts and dissolves (symbol by symbol) into the fresh start, so it never drifts or runs out. Leave out `loop` for an endless run.
- **Exported video/GIF source:** `node tools/render.js spring --loop 10 --fade 1.5` renders a **seamless** 10 s clip: the last frame flows into the first (the tail is dissolved into the start), so the file repeats with no jump.

## Performance
- Fixed internal resolution (1200x672, 240x96 cells) scaled by CSS `object-fit: cover`, so window resizing costs nothing.
- Around 5–7 ms per frame in Node for a full frame; capped at 30 fps; fixed particle pools (nothing allocated per frame in the hot loops).
- Pauses when the tab is hidden (`visibilitychange`); `prefers-reduced-motion` drops to 12 fps and slows time.
- `G.mount(...).stop()/start()/destroy()` let a host app pause or tear down a scene.
- Tune density by editing `cols/rows` in a scene's `world` block or the particle counts.

## Testing
`node tools/test.js` — checks holiday dates, the browser loop (with a mocked DOM), and that all scenes render 30 s of frames.
`node tools/render.js spring --times 5,15` — stills to `out/`.  `node tools/render.js --all --video 5` — clips.
