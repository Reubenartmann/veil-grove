# Veil · Windfall Grove (Modular Three.js Architecture)

This repository runs natively on GitHub Pages using browser ES modules and Three.js `0.172.0` from jsDelivr (no Vite, Node, or build step required).

## Folder Layout

```text
veil-grove/
  index.html          HUD markup, CSS, Three.js import map, and module entry point
  ARCHITECTURE.md     File map, key constants, save keys, and update workflow
  src/
    state.js          DOM handles, math helpers, constants, and shared mutable state (`st`)
    world.js          Terrain, paths, sheep paddock, pond, Foxglove Cottage, hearth, wind, trees, roots
    objects.js        Boulders, logs, brambles, bench, weapons, chest, undergrowth, surface grounding
    player.js         Physics, climbing/vaulting IK, stride cycle, cloth sim, outfits, armour, combat
    creatures.js      Sheep flock (AI, hoof IK, fleece mesh) and forest boars (AI, combat HUD, hides)
    inventory.js      Bag, cottage chest, equipment slots, icons, localStorage saves, pickups
    quests.js         Starter quest registry and quest save state (ready for NPCs and quests)
    renderer.js       Three.js r172 WebGLRenderer, GLSL ES 3.00 shaders, 2D FX overlay, Canvas2D fallback
    main.js           Boot sequence, input bindings, and 120 Hz fixed-timestep game loop
```

## Deterministic Boot Order (`src/main.js`)

1. `initState()` binds the initial canvas context and runs `resize()`.
2. `initPlayer()` scales limb forms and calls `reset()` to spawn the wanderer.
3. `initWorld()` builds wind state, rocks/ridge collision edges, pool logs, oak/sapling/willow meshes, Foxglove Cottage, terrain-hugging roots, and the hillside terrain buffer.
4. `initObjects()` builds the bench planks and the full `undergrowth()` meadow buffer (brambles, mushrooms, moonmint, grass, flowers, fallen logs, boulders, pond bed, hearth stones).
5. `initCreatures()` spawns the three sheep in the paddock and the three forest boars in the stone hollow.
6. `initInventory()` restores `localStorage` saves (zeroing harvested pickups in `st.meadow`) and builds the bag, chest, and equipment DOM grids.
7. `initQuests()` loads quest progress from its own `localStorage` key.
8. `initRenderer()` builds the Three.js `WebGLRenderer`, `Scene`, `PerspectiveCamera`, `DataTexture` grain noise (`THREE.RedFormat`), `InterleavedBuffer` geometry wrappers, and GLSL ES 3.00 `RawShaderMaterial` passes.
9. `bindInputs()`, `refresh()`, and `requestAnimationFrame(frame)` start gameplay.

## Shared State Convention

Because ES module imports are read-only bindings, all cross-module mutable variables live on the exported `st` object in `src/state.js` (for example `st.x`, `st.y`, `st.z`, `st.yaw`, `st.time`, `st.meadow`, `st.bagOpen`, `st.closest`). Constant arrays, maps, and DOM references are exported directly.

## Key Save Keys (`localStorage`)

* Inventory, chest, gear, eaten items, and boar timers: `veil.windfall.inventory.v9`
  (Also supports importing legacy `veil.windfall.inventory.v2` and `v1`.)
* Quests (separate so inventory saves are unaffected): `veil.windfall.quests.v1`

## Coordinate System & Rendering Notes

* World units are metres with `+Y` up. Foxglove Cottage faces `+Z` at `(-8.2, 0, -4.8)`. The willow pond sits at `(-4.6, 0, 11.4)`. The sheep paddock sits at `(5.2, 0, -5.8)`. The boar hollow dens cluster around `(51, 32)`.
* Three.js `0.172.0` uses WebGL2. All shaders in `src/renderer.js` are converted to GLSL ES 3.00 (`glslVersion: THREE.GLSL3`, `RawShaderMaterial`, `texture()`, `out vec4 fragColor`, built-in `dFdx`/`dFdy`, and `mossPatch` in place of the reserved keyword `patch`).
* `PerspectiveCamera` is synced every frame to match `yaw`, `pitchCam`, `range`, and the `-0.08` NDC horizon offset (`0.54 * H`), ready for Phase 2/3 lights, `THREE.Group` rigs, raycasting, and `.glb` models.
* The vertex shaders intentionally preserve the original left-handed screen X mapping (`dot(p.xz, vec2(C, -S))`) with `THREE.DoubleSide` so camera orbit, touch drag, and 2D HUD projection (`P()`) remain exact until Phase 3 migrates fully to `projectionMatrix * viewMatrix`.
* Partial GPU updates for harvested and returned items use `meadowBuf.addUpdateRange(a, b - a)` (Three.js r172 API).
* `getThreeContext()` in `src/renderer.js` exposes `{ renderer, scene, camera, shared, groups, meshes }` for future Three.js upgrades.

## Updating From Any Device

* **Desktop / Laptop:** Open the repo on GitHub and press `.` (or replace `github.com` with `github.dev`) to edit small files inside VS Code for the Web and commit directly.
* **Phone:** Upload just the updated `.js` file into `src/` via GitHub in your mobile browser (or paste the short file into GitHub's web editor).
* **Hard reload:** If a device shows cached files after a push, refresh firmly (`Ctrl+Shift+R` / `Cmd+Shift+R` on desktop, or clear site cache on mobile).
