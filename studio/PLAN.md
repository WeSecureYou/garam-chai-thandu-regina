# Graphics plan

Quality bar: `studio/ref/REFERENCE.md`. Facts: `studio/ref/FACTS.md`.

## 0. The target, stated honestly

| Goal | Reachable? |
|---|---|
| Match GTA 6, Forza Horizon 6 or an RDR-class game across the whole world | No. Those come from large studios over years, for console and PC graphics cards, with far more data than a web page can load. |
| Match the Manhattan bike ride (a browser game) | Yes, as the working target. |
| Frames of one block or one car that people mistake for a bigger game | A stretch goal. Golden hour, night and car close-ups are the best chances. |

We compete on one place done extremely well: Regina in deep winter, which the big games do not have.

## 1. Where we stand (measured)

| Item | Now |
|---|---|
| Renderer | three.js 0.188, WebGL, AgX tone mapping |
| Already there | screen-space AO, contact shadows, reflections, sun rays, bloom, motion blur |
| Sun shadows (High) | one 2560 map across 176 m: about 7 cm per pixel. Thin things cast mush. |
| Anti-aliasing | 2x multisampling, no temporal pass |
| Cost per shot | 2.2–3.4 M triangles (limit 5 M), 499–712 draw calls (limit 900) |
| Buildings and trees | generated in code (`world.js`, `facade.js`, `citytex.js`, `nature.js`) |
| Custom shader hooks | 62 matching lines in 26 files |
| Frame rate | **never measured** |

## 2. Rules for every phase

- **One block first.** The block in the `shops` shot is finished to target before anything spreads.
- One agent, one job. One capture at a time. Branch `graphics-studio` only; publishing needs the owner's word.
- A round is: build, capture, `check.py`, blind A/B, keep only wins.
- Assets are our own (Blender scripts) or CC0 / CC BY, listed in `public/models/CREDITS.md`. Nothing paid.
- Reference frames are never copied into the game.

## 3. Budgets (proposed, confirm after step 0)

| Budget | High | Low (phone) |
|---|---|---|
| Frame rate | 60 on a desktop GPU, never under 30 on the M5 Air | 30 |
| Triangles / draw calls | 5 M / 900 | 1.2 M / 350 |
| New downloads before playing | 15 MB | 5 MB |
| New downloads in total, streamed | 40 MB | 15 MB |

## Step 0. Measure (1 round)

- Frame time and per-pass GPU time in a real browser window, on the Air and on one phone.
- First-load size and time to playable.
- New shots in `shots.json`: doorstep, shopfront, first person behind the wheel, downtown aerial, blue hour.
- `studio/compare.py`: our frame beside the closest reference frame, same size.
- Local checkpoint commit of the current work.
- **Done when:** every number above has a baseline.

## Phase 1. Light and shadow (2–3 rounds)

First, because every later asset is judged under it.

1. Two or three shadow cascades; the near one about 30 m at 2048 (about 1.5 cm per pixel). three.js's CSM addon
   overwrites `material.onBeforeCompile`, which we use, so chain the hooks or write our own two cascades.
2. Tune AO and contact shadows so feet, tyres, poles and ledges sit on surfaces.
3. Sky light that differs between open and narrow streets; blue shade, warm sun off snow.
4. Temporal anti-aliasing (the ready-made node needs WebGPU, so this is our own pass).
5. Exposure and grade against the reference for noon, golden, blue hour and night.

**Done when:** a railing and bare twigs cast readable shadows, no shimmer while driving, frame budget holds.

## Phase 2. Materials (2 rounds)

1. CC0 photo sets (ambientCG, Poly Haven): brick, stucco, vinyl siding, shingles, concrete, asphalt, snow,
   wood, painted metal. Colour, normal and roughness for each.
2. Compress to KTX2; feed them into the layer system in `citytex.js`.
3. Wear by world position: salt line, damp patches, grime under sills, colour variation between buildings.

**Done when:** no large surface is a single flat colour at doorstep distance.

## Phase 3. Buildings (4–6 rounds, the largest gap)

1. Blender kit built by script, so it can be regenerated: set-back windows with frames and sills, doors with
   surrounds and steps, cornices, parapets, shop bays, porches, railings, downpipes, meters, roof units.
2. Two Regina families first: one and two storey brick or stucco commercial; sided houses with porches.
3. Draw with instancing/batching and three levels of detail; replace `block()` and `house()` piece by piece.
4. Shop interiors as shader-drawn rooms with shelves and stock; original signs in our fonts.
5. Snow caps, icicles, Christmas lights on real ledges.

**Done when:** the block passes blind review at doorstep, street and aerial distance within budget.

## Phase 4. Ground and snow (2–3 rounds)

Curbs with real depth; sidewalk joints and cracks; packed snow with footprints and shovelled edges; wheel
ruts with brown slush; salt stains; puddles that use the existing reflections.

**Done when:** the `down` shot shows where people and cars have been.

## Phase 5. Trees (2–3 rounds)

American elm, green ash, white spruce and aspen grown in Blender: true branching, bark relief, snow held on
limbs, three detail levels plus a flat stand-in far away. Replaces the tubes in `nature.js`.

**Done when:** no visible facets or collar steps from the player camera.

## Phase 6. Street life (2 rounds)

Something every few metres, placed by rules per street type: hydrants, meters, bins, benches, mailboxes,
bus shelters, utility poles with sagging wires, fences, shovels, block-heater cords on parked cars.
Winter takes the leaves and flowers the reference relies on, so colour comes from signs, windows,
Christmas lights and coats.

## Phase 7. Vehicles (2 rounds)

Keep the existing licensed models. Add local reflections, see-through glass with an interior, salt grime,
exhaust vapour in the cold, headlight cones and light pools.

## Phase 8. People (2–3 rounds)

Parkas, toques and boots on the existing avatars; varied walks and groups; dogs; visible breath; contact
shadows. Faces will stay the weakest part compared with console games, so frame them at street distance.

## Phase 9. Sky, weather, night (2 rounds)

Blue hour; lit windows with rooms behind them; lamp and headlight pools; steam from roof vents; blowing
and falling snow; haze that separates near from far; a skyline to the horizon.

## Phase 10. Camera and feel (2 rounds)

Camera never inside a car or wall; first-person hands, wheel and dash detail; speed blur tuned; an opening
zoom from the sky to the street. A robot player drives around hunting for clipping and stuck spots.

## Phase 11. Whole city and phones (3+ rounds)

Spread the block's kit across the map, stream it by distance, then one performance pass and a real-phone test.

## Status, 25 Dec 2026, 06:10 (after the night swarm)

Pictures: `shots/studio/c9` (all 16 views) against `c2` (before). Preview at `/v2`; nothing published to `/`.

- In: snow on ground, kerbs and roads; bare winter trees, also along downtown kerbs; winter clothes; warm low sun
  and lamp glow at night; soft shade under parked cars; snowy, salty cars; shop fronts, cafe tables, garlands;
  street level of big buildings; roofs and shed walls; real street names; owner's Trouble panel; `/v2`.
- Speed (High, Retina, snow, 108 km/h, old and new alternated): about as smooth as before, sharper. Passes over
  50 ms: old 1 of 4, new 0 of 4. Sharpness scale: old 0.78-1.00, new 0.94-1.00.
- Loading: menu 8.3-8.6 s against 7.1-7.3 s before, so still about 1.2 s slower. Stops after Play: about equal
  (3 and 9 against 3 and 9 in alternated runs); they swing a lot with the Mac's state.
- Check: 15 of 16 views in budget. `aerial` swings 3.0-5.0 M triangles and 776-936 calls (limits 5 M and 900).
- Below the target: fewer people and less detail downtown, plain house and tower walls, pale roofs from above,
  some flat shop glass. Phase 8 (people) has only the clothes; phase 10 (camera, riding view) is not started.
- Fix before publishing: real brand names on shop signs (owner decides); a real phone, Safari and sound by ear;
  Trouble actions with two real players; the menu time.
- Small and open: `f1.webp` and `f1_n.webp` missing (older); cars can block the phone camera; rare freeze
  (70-190 ms) seen earlier tonight, cause unproven; new people may appear about 2 s late.

## Gates

1. **After phases 1–3 on the block.** Owner compares our block with the reference and decides: continue,
   change direction, or stop here. This is the point where the whole approach is proven or not.
2. **WebGPU.** Move only if measured frame time shows WebGL is the limit. It means rewriting the custom
   shader hooks, so it is not the starting point.
3. **Native engine (Unreal).** The only route much closer to the big games. It means rebuilding the game and
   losing play-by-link. Not part of this plan.

## Scoring a round

Reviewer gives 0–10 against the reference for: light, facades, ground, density, vegetation, people,
vehicles, atmosphere, camera. A round ships to the branch only if no score falls, no automated check fails
and the frame budget holds.

## Risks

| Risk | Guard |
|---|---|
| Frame rate collapses on phones | Low tier budgeted from step 0; test a real phone each gate |
| Downloads grow too large for the web and free hosting | KTX2, meshopt, streaming, hard budget above |
| Fanless Mac overheats during long Blender or capture jobs | short jobs, one at a time |
| Licence trouble | credits file updated in the same change as the asset |
| Old features break (race, inside views, showroom) | play through each at every gate |

About 26–32 rounds in all. Phases 1–3 are the first 8–11 and decide whether the rest is worth it.
