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
- Old helper scripts go stale: always look at the first capture; a menu screen once passed every check.
- Small loose meshes (snow clods) read as floating pyramids. Break up a surface in its own vertices.
- Before blaming an asset for a colour, check the post stack: lens fringe turned bare twigs purple.
- A new quality setting can collide with an old key (`near`): read the running values back.
- Judge a lighting change from one frozen scene shot both ways (`AB=1`), after loading has stopped.
- Run builds, captures and speed tests through `sh studio/mac.sh`: one at a time, all threads.
