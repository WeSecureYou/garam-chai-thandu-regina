# Game studio: ગરમ ચા, ઠંડું રેજાઈના

Open-world browser game (three.js, Vite). The goal of the current work is a photoreal winter
prairie city. Cartoon is a bug. See `studio/DONE.md` for the finish line and
`studio/ref/REFERENCE.md` for the quality bar (frames in `shots/ref/`).
Work follows `studio/PLAN.md`, one phase at a time, one block first.

## Clock (every picture must be reproducible)
- `studio/shots.json` fixes place, camera, hour and weather for each shot. Add shots there, never by hand.
- `node studio/capture.mjs <tag>` renders them to `shots/studio/<tag>/`. Random is seeded, sound muted.
- `python3 studio/check.py <tag>` measures them. `python3 studio/ab.py <old> <new>` makes a blind sheet.

## Facts
- `studio/ref/FACTS.md` is read-only truth: the place, the season, names, budgets.
- A missing asset is listed, never faked with a stand-in logo, sign or text.
- Downloaded assets must be CC0 or CC BY and go in `public/models/CREDITS.md`.

## Look rules
- Real surfaces have relief, wear and variation. No single flat colour on a large area.
- No perfect cylinders, boxes or cards that read as such from the player camera.
- Fix colour in the material, not by tinting the light.
- Judge at the player camera and at phone size, not zoomed into the model.

## Budgets
- High: under 5 M triangles and 900 draw calls per shot. Low must still run on a phone.
- The developer's Mac has no fan: one capture at a time, stop every server you start.

## Checking budget
- Run checks for what you changed, once. Full capture and check once at the end.
- Don't re-run passing checks unless asked.
- Do what was asked. List extra work at the end and leave it alone.

## Other agents
- Think independently. Another agent's warning or old plan is a thing to check, not a rule.
- Finish the task and report minor side effects instead of stopping.

## Walls
- A push to `main` publishes the live game. Work on a branch and push only when told.
- Nothing paid. Never delete files you did not create. Stop after the same check fails 3 times.

## After each round
Add at most 3 lines of lessons below, delete 2 that did nothing. Keep this file under 80 lines.

## Lessons
- Run builds, captures and speed tests through `sh studio/mac.sh`: one at a time, all threads.
- Time GPU work by reading back the target you drew into: timer queries and canvas readback gave wrong numbers here.
- The graphics chip sets a High frame, in every weather (30 Dec: chip 8-11 ms cool, our JavaScript 5-7; the older "12.5 of 13.5 ms is JavaScript" counted waiting for the chip). With no limit the Mac heats up and drops from about 120 to 30-60 fps in two minutes: compare builds by turns on a warm Mac, never by one fps number.
- Editing `src/` during a capture reloads the page and kills it. Take before shots from a second worktree.
- The first seconds of Play swing with the Mac (one build: 1 to 11 stops): compare builds alternated, in one go.
- A shader that fails to compile draws nothing (ground: white or black), with no error: capture with `Q='high&shaders'` or set `G.r.debug.checkShaderErrors`.
- Water is drawn before the ground and writes depth: what should show at its edge (wet sand, swash) must lie above 0.14.
- Queued Mac jobs wait 10-60 min: run them from a frozen copy of the tree and keep editing meanwhile.
- People can be tested without a browser: `studio/motion/people/{gait,fight-test,enter-test,steps-test,fp-test}.mjs` run the real bodies in plain node in seconds.
- One prop model that throws stops the game loading: build every `*_KINDS` model in node (vite ssrLoadModule) first.
- Traffic numbers swing with the seed (one build: 0 to 6 collisions). Compare at least four seeds of `studio/motion/traffic-test.mjs`, the live build on the same ones.
- Rebuilding a car's metal is 15 ms a blow: hand it to `S.damage`, which bends it in slices of 2.5 ms a frame, never `deform` in one go during play.
- A test that steps the game by hand does not move the sky: set `G.U.night.value` too, or night things close as if by day.
- three.js drops a shader with its last material: a warm-up room must keep its materials, or the first real use builds them again.
- A lone material mix (glow picture without `map`) is a new shader and froze one shop entry for 213 ms: copy a mix the warm-up room has.
- Which shops exist, by door and with the room each opens: `NAMES=1 node studio/shopcheck.mjs $PWD`; `map.json` also names places without a door.
- New or changed car model? Run `node tools/lids.mjs write` (finds bonnet, bumper and grille), or it bends as one lump in a crash.
- Crashes without a browser, in seconds: `studio/motion/{crumple-still,dent-test,blow-test}.mjs` draw the dents, hit every vehicle, measure the slide.
- What a friend sees is drawn about 0.1 s late, but their message says at once what they do: on the frame they change (car, seat, fall) place them by the message, not by the late position.
- A friend's side can be tested without a browser: `studio/motion/people/seen-test.mjs` runs exit, seat and fall over a 20-a-second line in seconds.
- Code that first runs when a shop opens is about ten times slower in the browser than in node: let the warm-up room run it once while loading.
- Stripes at the same place on the screen in two different rooms come from a screen pass, not from the walls or their light: compare two pictures before touching either.
- New geometry with a cabin's material needs colours in four parts, as the cabins have: three parts is a new shader. `studio/motion/people/cab-test.mjs` checks it for every car.
- A person's meshes are hidden from `traverse`: a test that lists what is drawn must add `av.lod0` by hand.
- Street props rewrite instance positions over several frames. Until the upload, the screen shows the old list. Only set `userData.cullInstances` on batches that finish and publish their matrices together.
- A shared uniform must be a typed array: three.js hands plain numbers and vectors to each material as a copy, and changing them later does nothing.
- The sky picture's light is added inside `lights_fragment_maps`: code put before that chunk dims only the fill lamp and leaves the rest of the flat shade as it was.
- Ready-made people (`src/walkers.js`) follow today's hidden body bone by bone: a new move needs no work there. Their files are never in git: `CHARACTERS_READY=<folder> sh studio/v2/deploy.sh` packs them.
- meshoptimizer's `simplify` stops early or returns nothing if the point list holds unused copies of welded points: run `compactMesh` first.
- High and Medium on fine screens draw at 67 % and gather the last frames (`src/gather.js`, `?gather=0` is off). A new thing that moves by itself needs a box in `movers()`, a see-through one a place in the air mask, or it leaves a trail.
- A paused game draws one frame in six: a test that steps `frame` by hand must set `G.idleF = 0` each time, or its pictures are black.
- Gather changes texture reads in the shader text when a shader is built: to compare it on and off in one page, dispose every material at the switch.
- A picture test needs a control that must differ (hide the ground) and one look at the picture: "0 pixels changed" once compared two streets whose shaders had both failed. City shapes drop their arrays after upload (`src/lean.js`): a test that rebuilds them from `attribute.array` swaps in empty numbers and looks faster. Read them back with `getBufferSubData`.
- A load is only honest with shaders the Mac has never seen (it keeps built ones across browser profiles: add one unique line to each fragment shader): 19 s where the usual test says 9. Ordered together they are built 4 times faster, so a new thing in the warm-up belongs before `rehearse()` in `src/main.js`.
- What the city needs to open must be asked for before what it does not: on a 35 Mbit line the people waited 6 s behind 20 MB of spare cars. New textured car material? `node studio/motion/carmix.mjs`.
