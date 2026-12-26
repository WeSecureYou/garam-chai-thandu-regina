# Swarm log (orchestrator's notes), night of 25 Dec 2026

Orchestrator: the thread that launched this swarm.
Baseline to beat: shots/studio/c2 (commit 3bfaaad).

## Running
| Thread | Task | Branch | Deadline |
|---|---|---|---|
| mcp:ae9ec612-da0c-464d-9807-6df738f2a67c | done: stops after Play, ready-made wall pictures MERGED 05:50 | | |
| mcp:c81531e7-8499-4e2d-b520-db31b7df24cd | idle: roofs and blank walls MERGED 03:38. Next after 05:10: houses, shed walls above the brick foot | | |
| mcp:4bffd4fa-ebd2-4910-aec0-58ccac9f2c58 | idle: cars MERGED 03:04 | | |
| 84b5ba21-8db0-4eb6-8eea-6827debdacfe | idle: v2 project is up at garam-chai-v2.vercel.app, script MERGED 03:04 | | |

Merge order: ground, facades, street life, light last (it tunes over the rest). Look at pictures at each merge.

## Usage log (week % / 5-hour % / battery)
- 01:05 start: 77 / 16 / 23% on battery

## Queue
hero and pedestrians in winter clothes; far trees (purple, clumped); vehicles (reflections, glass, salt);
night (lit windows, lamp pools, steam); aerial draw calls; car interior; blizzard long frames; phones
- 01:07 plugged in, charging; caffeinate -ims until 11:07, screen may switch off
- 01:08 user reports: week 22% left, session 84% left (matches ours)
- 01:07 measured: week 79, session 25 (launching wave 1 cost about 2% of the week and 9% of the session)
- Decision: let wave 1 finish, then at most 2 threads at once. Only about 13% of the week is left before the 92% stop,
  so spend it on: merge + full check, hero and pedestrians, night, then a speed test. Rest waits for the reset.
  Keep 2% aside for the merge, the speed test and the morning report. If the 01:22 tick shows over 83%, stop one thread.
- 01:22 week 79, session 29, on AC. Merged facades + shop rooms (clear win on doorstep, shopfront). aerial 920 calls.
- 01:24 week 79, session 31, battery 50% charging. Merged ground (big win). shops 4.92M tris: must come down before street life merges.
- 01:37 week 80, session 36. Merged trees + lighter banks (clear win; shops 2.47M tris). Ground shader costs no measurable frame time.
- To check after wave 1: other seasons, twig shimmer in motion, phones (Low), truck parked on the bank in shops.
- 01:42 tick: week 80, session 39, battery 74% charging. All four healthy, queueing for the Mac (4 jobs, oldest 2.5 min).
  Cheaper check next time: `git log -1 --format='%h %ar %s' t3/night-*` plus the job list; read a thread only if its branch is over 25 min old.
- 01:50 merged light: modest win (contact, neutral snow, warm lamps); golden got greyer, sent back. AO about +0.2 ms. `drive` loads one of two cabins by timing: compare with care.
- 01:52 merged street life (toy umbrellas gone, props, new shots ride + strip). Weak: garland rings, plain mailbox. Walk-through collision unchecked.
- For the morning: a real supermarket name is on a sign in `strip` (was there before tonight): owner decides before publishing.
- 01:55 people-3 not merged: square shoulders, broken boots, teal/orange reads cartoon.
- Speed test (from the repo): vite build to a folder, then sh <orchestrator scratchpad>/speed/run.sh <folder>; old = 9c4e658 build
- 02:03 user shared 10 repos (x.com/mikenevermiss/status/2136052445700632610). Used: world-taste, blender-skills, open-3d-skills guides (MIT). Skipped: Hunyuan3D (needs 29 GB, own licence), modly (same kind, too heavy tonight), sculta (GPL, not needed), img2threejs / image-to-sculpt / bob (Blender kit already does it).
- 02:02 speed, first pair: old worst 28-33 ms, combined worst 74-96 ms with 1-5 shaders compiled while driving. FIX before more rendering merges.
- 02:18 tick: week 82, session 53 (13% in 28 min, a lot of it the orchestrator's own long context: fewer, bigger turns), battery 80% on AC.
- TARGET measured (bikenyc.netlify.app, WebGPU, same 2205x1245 canvas): 16.7 ms median, p99 17.7, worst 26-50 ms riding, 23 MB before play, 30 MB later. Ours: p99 26-31, worst 69-96 (hitch being fixed). Pictures in shots/ref/bikenyc (local only).
- Merged golden + night (clear win).
- Plan: finish this wave by about 03:05, merge, full capture c4 + speed test + one blind review, then stop launching near 85% session; use what is left of the week after the 05:10 reset.
- User 02:10: GPL tools are fine if they help speed. sculta (GPL, Rust) only builds models offline, so it cannot make the game run faster; not used. REA (morluto/rea, MIT) not needed: measured the target directly.
- 02:22 merged winter clothes. Left: trouser hem jagged, bright zip, pedestrians on Low still in summer jackets. For vehicles: car snow has a jagged toothed edge, `pair` shows a person standing inside the truck.
- 02:22 tick: week 83, session 56, 80% on AC. Three threads running, all active within 5 min, queue 2 jobs (oldest 1.3 min). Next tick: if week is 85 or more, no new threads.
- 02:36 merged the freeze fix (hand-resolved main.js) and tall buildings (win after rework). Running: load time, 3 drives, full capture c4. aerial draw calls swing 821-1018 between runs. Still weak: flat white roofs, houses, street level.
- 02:42 tick: week 83, session 60. User: keep going, usage is fine; asked for /v2 hosting and more admin options. So four threads run again; the 92% week stop stays.
- v2 rules: separate hosting project, separate database, prefixed browser storage. The orchestrator checks it, then adds ONE /v2 route on the live domain. Live code, main and live data stay untouched.
- Drive 1 of 3 on the combined build: worst 37 ms, 0 new shaders (freeze fixed so far). Loading may be slower (28.6 s against 19.3 s in one noisy pair): measure again.
- 02:50 combined build 4329906 verified. Speed, 3 drives / 6 passes: worst frame 30-40 ms, 0 over 50 ms, 1 shader in one pass (26 ms). Before the freeze fix 69-96. Still less even than the old build and the target: p95 19-27 ms, p99 23-35, sharpness scale 0.67-0.79. Full capture c4: all 15 shots in budget (max 3.98 M tris, 859 calls), one flag: `house` flatter than c2 (car bonnet fills the view).
- c4 to fix: parked red pickup on the hero's start spot (down, night, snow, bluehour), `house` bonnet: both sent to vehicles, deadline 03:20. Load time still to be measured again before v2.
- 02:59 week 84, session 68. night-speed report: diagnosis only, no gain, no game code changed. Driving is GPU-bound; ground shader is over half the scene (hidden: about 23 -> 9.5 ms, bench noise +-4), 2x MSAA 8-10 ms, post 3-5. This corrects the 01:37 note "ground shader costs no measurable frame time". Next for the same thread: cheaper ground shader, 03:50; MSAA stays on until pictures prove an alternative.
- 03:04 week 85, session 71: from here at most 2 implementors. Merged admin Trouble (read the server code: owner only, names from a fixed list, numbers clamped, undo), cars (clear win, start spot free) and the v2 script. Building b-w3; load time, 2 drives and capture c5 running before v2 is redeployed.
- v2: redeploy with `sh studio/v2/deploy.sh` from the repo on graphics-studio (it ships the committed HEAD). Its database got a one-time copy of accounts and saves so usual logins work: tell the owner. Voice and talk under /v2 use the live functions and their free limits.
- Missing file, there before tonight: models/cars/skins/f1.webp and f1_n.webp (the racer seen from far away).
- 03:04 tick: week 85, session 71, 80% on AC. Two implementors (speed, roofs), both healthy; combined test b-w3 queueing for the Mac.
- 03:20 /v2 IS LIVE on the main address: two project routes ("v2 preview", "v2 slash"), published version 7985c47e. Checked: live / still serves the same file as before, /v2 opens and plays in a hidden browser, no page errors, every browser key prefixed, only 404s are f1.webp and f1_n.webp. Remove with `vercel routes disable "v2 preview"` + `vercel routes publish`. v2 holds 6355f76+ (cars, Trouble).
- Combined test (b-w3 = 6355f76). Loading, 3 runs each, interleaved: old 15.3 / 8.4 / 9.2 s, new 12.2 / 11.4 / 11.0 s: about 2 s slower, noisy. Driving, 4 passes: worst 36 / 32 / 51 / 100 ms, so one freeze came back (87 ms task, cause unknown) and one shadow shader compiles mid-drive. p95 19-27. Sent to night-speed.
- c5 (6 views) in budget (max 4.15 M, 677 calls). `shops` and `drive` flagged flatter: empty street and different cabin/traffic, looked fine. A passer-by can stand right in the camera in `house`.
- 03:22 tick: week 86, session 79 (+8 in 19 min), 80% on AC. Speed and roofs both healthy (roofs first commit 32b467f). At this pace the session hits 90% near 03:50: finish these two, launch nothing more before the 05:10 reset.
- 03:38 merged roofs + blank walls: modest win (aerial roofs no longer blank slabs; shed got vents, brick foot, drift). aerial 776-888 calls over 60 frames. Left: roofs still pale from high up, shed wall flat above the foot, big mall roofs bare, houses not started (after the 05:10 reset).
- 03:42 night-speed, ground: goal missed, about -7% (12.0 -> 11.3 ms, stencil so each pixel is shaded once, picture identical); no visible gain in drives. The better lever is ?aa=post (FXAA, no multisampling): sharpness scale 0.93-1.00 against 0.67-0.79, p99 23-29 against 20-31, stills at least as good. Default on High only if a shimmer test passes. Rare long tasks of 98-186 ms seen in several builds: named and fixed first, 04:25. Nothing merged yet from this branch.
- 03:42 tick: week 86, session 82, on AC. One implementor (night-speed).
- 03:49 merged night-speed. One freeze cause found: the first train compiled its paint mid-drive (57-64 ms); fixed, 3 passes clean. The rare 100-190 ms ones were not reproduced, so still open. Shimmer: post +4% (ride) and +9% (park) against MSAA, but no white dots on twigs. Deciding with 8 interleaved drives of b-w5.
- 04:04 week 86, session 84. User: Gemini is back (drains fast) and OpenCode may be used. Delegated: houses + shed wall to Gemini (45 min, own worktree), read-only bug review of tonight's code to OpenCode. Claude implementors: none. Fine screens now default to aa=post (8 drives: sharpness 0.89-1.00 against 0.69-0.82, p99 25.5 against 28.2 on average, slow frames 135 against 213). Rare freeze (70-175 ms, 6 of 26 passes) is mostly idle time, not our code: trace running.
- 04:03 tick: week 86, session 84, on AC. Gemini (houses) and OpenCode (review) running.
- 04:14 OpenCode review: 3 real undo bugs (hospital bill not given back, money lost if the emptied account was closed, own jail sentence cleared), all checked in the code and fixed, 9 stand-in tests pass; nothing found in the car code. Gemini houses merged locally: small gain. Ten old/new drives + capture c6 running.
- 04:22 ten interleaved drives, old (9c4e658) against new (houses merged), 10 passes each. Freezes over 50 ms: 1 each (old 97 ms with a shader, new 111 ms without one, while the orchestrator was running commands). p99 on average 26.5 old, 24.2 new; p95 20.2 old, 21.7 new; sharpness scale 0.70-0.79 old, 0.87-1.00 new. So no worse than the old build on freezes, and much sharper. A 16-23 ms car-shadow shader still appears now and then in both; my warm-up attempt did not help and is reverted.
- c6, all 16 views: looks good, one budget flag: aerial 907 calls (limit 900, swings 776-907).
- 04:25 /v2 redeployed (index-Bic7iZk7: houses, roofs, aa=post, undo fixes), opened and played in a hidden browser. Week 87, session 86. No implementor running; next graphics jobs after 05:10. Drop from the sky and the other Trouble actions still need a try with two real players.
- 04:24 tick: week 87, session 86, 80% on AC, nothing stuck, no Claude implementor. Gave Gemini one job: faster loading (own worktree, 45 min, until 05:10). Speed tools copied to shots/tools (local only).
- 04:42 Gemini loading: menu 9.5 -> 5.4 s, but pressing Play at once then costs 25-32 stops and 4.3 s lost (worst 1.6 s) against 11-16 stops and 0.5 s before. NOT merged, sent back once: keep the real savings, no stutter after Play (test: shots/tools/fresh.mjs).
- 04:42 tick: week 87, session 87, on AC. Gemini on loading, round 2.
- 04:47 Gemini loading round 2: menu only 0.2 s sooner and slightly more stutter after Play, by its own report. NOT merged, stopped (branch t3/faster-game-load kept). Real costs left: painting the wall pictures 1.1 s (could be made ahead and shipped as a file), rooms 0.9 s, cars 2 s.
- 04:49 Gemini: street level of the big buildings, brick size, round cart wheel (45 min, until 05:35). For Claude after 05:10: the 11-16 small stops right after Play; the hard black rectangle under the parked truck in ride; trees along downtown kerbs.
- 05:00 merged street level (clear win in ride; the pink window is a phone shop, not a bug). 2+2 interleaved drives on a cool Mac: new worst 21-24 ms, p99 18.6-19.4, sharpness 1.00, no freeze; the build before it 25-67. c7 check PASS, aerial 894 calls.
- 05:02 tick: week 87, session 89, on AC, no one running. /v2 holds 05:00 build. Gemini gets kerb trees + truck shadow (45 min); Claude starts the Play stutters after 05:10.
- 05:14 session reset (0), week 87. Merged soft car shade + kerb trees (Gemini), with small steps added so new blocks cost no frame. 4+4 drive passes: new worst 23-27 ms, p99 19-20, sharpness 1.00, 0 freezes. c8 in budget (aerial 881). Now: Claude (night-speed, fresh) on stops right after Play and loading, 06:10.
- 05:22 tick: week 87, session 3, on AC. One Claude thread (start stutters).
- 05:28 /v2 redeployed with kerb trees and soft car shade. Phone at Low: smooth in a hidden desktop browser posing as a phone (p99 19 ms, 0.3 M tris, 161-235 calls), a real phone not tried. Summer looks right (green trees, grates); one 85 ms stop just after switching season. Street signs are blank and were before tonight: Gemini puts the real names on (35 min, until 06:05). A car can still fill the phone camera.
- 05:40 merged street names on the corner signs (Gemini), top blade raised 7 cm. 4 drive passes: worst 21-29 ms, p99 19-20, 0 freezes, +1 draw call.
- 05:43 tick: week 88, session 7, 80% on AC. One Claude thread (start stutters, t3/night-start: 4 commits, code read, looks sound; it is alternating its last two commits to settle a noisy result). No new jobs before the report.
- 05:50 merged t3/night-start. Same session: menu 7.4-7.6 s against 9.2-9.6 for the build before it, stops after Play 2 / 2 against 19 / 13. Capture c9: fine, `aerial` 936 calls and 5.03 M once, 839 and 3.01 M on a repeat.
- 05:58 /v2 redeployed (index-thkTyoEF); the script now ships tools/facades.mjs, without it the build failed. Played live: no crash.
- 06:02 last old (9c4e658-era b-old) against new, alternated: menu 7.1 / 7.3 against 8.3 / 8.6 s; stops 3 / 9 against 3 / 9; drives worst 33 30 32 97 against 33 34 28 32 ms.
- 06:10 week 88, session 9. Report written, PLAN.md status updated, watchdog paused. Swarm finished.

# Day run, 25 Dec from 11:30 (owner's list)
Roads and wet roads look flat; signs are text on a plain board (real logos wanted); Cornwall Centre inside; more people; walls,
shop windows, roofs; all sounds, exhaust pops; human movement, jump, faster sprint; getting in and out of cars; load fully before play.
Usage at start: week 88 (resets 27 Dec 05:00). Stop Claude jobs at 94, keep the rest for merging and the report.
| Job | Who | Branch |
|---|---|---|
| movement, jump, sprint, car entry | Claude thread | t3/day-move |
| road and wet road | GPT (gpt-6.3-astra, low) | t3/day-road |
| Cornwall Centre inside | Gemini; next for Gemini: signs with real logos, then walls + windows + roofs | t3/day-mall |
| sounds, exhaust | OpenCode; then more people | t3/day-sound |
| full load before play | orchestrator, last | |
- 11:45 all four started. Deadlines: road 12:50, mall 13:05, sound 13:05, movement 13:05 (thread mcp:22064f97-7a8f-447f-876e-7a096df9f959). Then per job: look at pictures, merge, two drives, next job. Mac on battery (80%).
- 11:50 movement round 1 reviewed: excellent (doors, duck, sit, crouch jump). Sent back until 12:30 for a one-frame flash on the roof, SUV door cut too long, a black blot after closing, winter and odd vehicles. Gemini stopped early once, resumed (13:15).
- 12:15 owner: v2 lags a lot on High, water missing on Low. They were playing while four jobs used the Mac (both fell to about 35 fps): mac.sh now waits while the owner's browser works hard. Added relief steps on a hand-picked quality (reflections, then view and traffic, then softer picture). Roads by GPT (t3/day-road 9ea3850) NOT merged: puddles have good shapes, but wet roads turned dull, winter is blotchy, and it was slower in rain (numbers unsafe, the owner was playing).
- Mall merged, with walking round trees and kiosks instead of sticking.
- 12:18 signs merged (better design, no cost). Next round: Sobeys raised letters look like pixel blocks, Readiness Fitness plain yellow (world.js), pink phone-shop window. Mirrors live on Low too (cockpit.js).
- Owner: lag is in sunny summer, everywhere. First number, old live build, sunny, 108 km/h, High: 51 fps, p95 30 ms, 95 slow frames, sharpness 0.72: summer is much heavier than the snow we always tested. Cost breakdown running. No new graphics before this is fixed.

### Multiplayer (25 Dec, 13:00)
- Phone, messages and crew: only real players, with an Online label. Weather, season and hour a player picks land at once for all; the database (`now` in api/cloud.js, every 3 s) carries them and who is online when the direct link is down.
- Updates install themselves when a player stands still (`fresh`, `idle`, `renew` in main.js). Heist, texts and voice calls tested with 3 browsers and the real server code on a local Postgres.
- PeerJS's free relay servers are gone (no DNS), so two players behind strict networks cannot link. Next: our own relay.
- Same change on the live version: local branch `mp-live` (on top of origin/main), not pushed. OpenCode: free limit used up. GPT through T3 Code: "Bad Request" on every job since 12:47.

## New UI and fixes (25 Dec, 14:00)
- Live (main 1b158f3): every player once and only while playing; saves carry their own game (`save.own`), a server game opens only on its server, two windows cannot share a game, label of the game on screen.
- Merged here, on /v2 only: signs, walls and roofs (Gemini); car sound (one shaper before the bass shelf, no drive stage; deeper pops, about 25 % more), drive modes and bench that change the car, features by car (`HAS` in cabinfx.js), first part of the new UI (GPT, stopped by its limit after 8 minutes).
- UI still old: lobby, settings, dialogs, phone home and most apps, full map, CarPlay frame, workshop. Rules in studio/UI.md, tokens in src/ui.css.
- Crowd: round 1 rejected (slower, nobody near the player), round 2 running. Not built: own relay for strict networks.
- Tests: scratchpad mp/two.mjs with phone, dup, iso, iso2, cars, ui scenarios.

### 25 Dec, 14:55
- New and on /v2: lobby, servers, quick room, character pick, solo games, settings, missions, full map (src/lobby.css, sheets.css, bigmap.css). Checked at desktop and both phone shapes; saves stay apart (iso2).
- Still old: phone (Gemini, t3/ui-phone2, due 15:50), CarPlay and workshop (Gemini, t3/ui-car2, due 14:50), controls screen, dials, subtitles, dialogs.
- Crowd round 2 (t3/day-crowd2, 21ee7e5) NOT merged: report says 34 people in front at Victoria Park, its own picture shows none; one of two speed runs slower (55 against 60 fps).
- Baka on /v2 answers locally: the v2 project has no GROQ_API_KEY.
- A killed job left the test lock for 40 minutes: mac.sh now frees it. Never edit mac.sh while a job waits in it.

### 26 Dec, 00:35
- Live is aab53cc: the whole of v2 up to the glass phone, with the dock fix (test: studio/phone-touch.mjs, notched phones both ways).
- On /v2 only, waiting for the owner's yes: heist, race and chase music (src/score.js, soundtrack.js), camera shots (src/cinema.js), and builds spread over frames for car buying, race start and race win.
- Race start across town: 1.8 to 3.0 s freeze before, 0.1 to 0.2 s now. The old whole-city build in race.js setup is on live too.
- Longest frames still move between runs: buying a car 18 to 87 ms, race grid 23 to 78 ms on Low. One shader is still built at the grid on High.
- GPT (Codex) fails with "Bad Request" within a second at times: start it with a fresh context, or use Gemini.
- Open: braking feel, some phone apps not full width in landscape, street name over the speed on phones, f1 paint picture missing, crowd branch not merged.

### 26 Dec, ground review for /v2
- Kept asphalt grain, broken puddle edges, salt and wheel ice. Reverted lighting and vegetation experiments.
- High and Low stayed at 60 FPS. Worst frames High 31 to 34 ms, Low 36 to 33 ms. Heist prep, race and four phone layouts passed.
