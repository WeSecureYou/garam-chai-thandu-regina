# First five minutes in Regina

The list is ordered by the impact on a new player. Checkpoints describe a possible
first session. The audit used scripted local states to reach the less common events,
including the race invitation and arrest. It did not create an account or join a public room.

## Playthrough and fixes

| Priority | When | What got in the way | Change and evidence |
| --- | --- | --- | --- |
| 1 | 2 min | Opening the phone covered both thumbs while the car kept moving. The X inside an app only returned home. | Keep the steering and pedals exposed. In both orientations all three centres went from blocked to usable. A single tap now dismisses Settings. |
| 2 | 90 s | In two touch layouts the caption crossed the speedometer. The street element was already hidden there. A driver had no lock control. | Reserve the dial's height for captions and prompts. The test caption no longer intersected the dial. Add a latch and a remappable O key. Moved the lock notice clear of the button and verified a second tap unlocks it. |
| 3 | 0 s | The load screen spent much of its time near the end of the progress indicator. Texture and tree requests waited for the map. | Fetch independent resources together. Keep the prewarm before play. See timings below. |
| 4 | 30 s | A welcome banner, a stall prompt and dialogue could all land at spawn. At the stall the player needs the order action first. | Yield to the nearest interaction, then offer walking and driving help until the player uses the controls. Show one transient notice. |
| 5 | 4 min | A new friend's code was hidden behind a server form. In landscape the name and portrait picker crowded the form's buttons. | New players see room code entry and hosting first. Existing server members keep their list. Enter in the solo name field starts play. Direct room invitations retain their own Join button. |
| 6 | 1 min | The first mission was followed by eleven identical locked entries. The route action was implicit and Back was below the fold. | Show the destination and reward beside a route action. Keep completed missions in an expandable list and Back at the top. |
| 7 | 2 min | The controls page put conflicts above a long list and Back below it. On touch, the preview scrolled away from the sliders. | Select one category and keep conflicts and Back in view. Preview handedness beside the controls in landscape. Verify a flying key conflicts with W and can be cancelled. |
| 8 | 3 min | Pause looked like the title screen and had no direct touch shortcut. Settings lost focus and scroll when a choice changed. | Distinguish Paused from an online session, expose the menu on touch and keep Back, categories and focused settings reachable. |
| 9 | 3 min | Map search was behind a drag handle. The follow-up click could reverse a swipe. | Search is ready to tap alongside Places. Typing “park” brings up the results without a separate expansion gesture. |
| 10 | 3 min | The chai menu gave prices without showing what warmed the player. Small dialog close targets scrolled away. | Show warmth, health and affordability. Use a fixed dialog heading within the scrolling panel and a 44 px close control. |
| 11 | 4 min | The race timer looked like part of Decline. A competing prompt remained on screen. | Separate the remaining time from both answers, honour key bindings and suppress competing prompts. |
| 12 | 4 min | Workshop bars lacked values. The unpaid paint preview inherited dark text on a dark background. | Show numeric brake and grip ratings with changes, keep camera choices within reach and distinguish an unpaid preview from a fitted part. |
| 13 | 5 min | A stale turn instruction and the arrest title could linger over the jail objective. The player did not know who handled bail. | End the alert before control returns, hide driving directions indoors and direct the player to the constable with time remaining. |

## Reproduction

Use a fresh local Chromium context, Low quality, keyboard at 1280 × 720 and touch at
390 × 844 and 844 × 390. Use the same sequence on the live and candidate production
builds. Compare the same state, since the game randomizes spawn streets. Capture names
use lap, port or land followed by the checkpoint. Keep screenshots outside the repository.

- Capture load, title, name, lobby, join and friends. Fill a name before Play.
- Capture start, foot, walk, pause, controls, conflict or pad, settings and both.
- Capture task, map, search, shop, chai and race. Decline the invitation.
- Enter the home vehicle. Capture car, lock, sub and route. On touch capture phone
  and app. Check steering, brake and gas at their centres. Dismiss from an app.
- Capture workshop, paint, arrest, jail and guard. Use an unpaid preview before leaving.

### Cold startup

One paired run measured navigation to the first usable menu on the same Mac.
The local test profile bypasses server sign-in. These are observations, not a
network benchmark. The city, weather and shader work can vary between launches.

| View | Live | Candidate |
| --- | ---: | ---: |
| Laptop | 6406 ms | 5425 ms |
| Portrait | 5275 ms | 4165 ms |
| Landscape | 4921 ms | 4168 ms |

On the laptop the first map, scan and tree requests began at 130, 331 and 416 ms
on live and at 127, 127 and 128 ms on the candidate. Independent requests now start
together. This accounts for only part of the difference in total time.

### Driving checks

The adjusted caption cleared the speedometer and driving buttons in all three views.
The mirrored touch layouts also passed with English and Gujarati shown together.
Remapping the latch to I changed both the displayed key and the working shortcut.
Forced exit cleared the lock in all three views. Passenger reconnection still needs a
two-client check with the network changes. The compact portrait phone leaves the centre of the road visible and places
the next turn below the phone. When a turn and trip compete, the turn takes priority.

Five-second sunny drives at 844 × 390 and device pixel ratio 2 compared the live
build with the candidate before the last caption placement adjustment. All runs
reported 60–61 fps and no new shader programs. Longest frames in milliseconds were

| Browser | Low live → branch | Medium live → branch | High live → branch |
| --- | ---: | ---: | ---: |
| Chromium | 25 → 24 | 25 → 24 | 24 → 24 |
| WebKit | 31 → 25 | 26 → 33 | 29 → 25 |

Two more WebKit Medium pairs gave 30 → 29 ms with the branch first and 29 → 33 ms
with live first. Median frames stayed at 17 ms. The branch had the longer worst
frame in two of three pairs, so this setting did not consistently meet the target.
A follow-up traced the 404 on both local builds to the missing /api/pulse endpoint.

### WebKit Medium follow-up

Two 12-second sunny drives in each build used the same route and reversed the
order on the second pass. The minimap now waits for three quarters of a canvas
pixel of driving movement between marker samples, with independent checks for
turns, zoom and braking. It continues preparing the next section on skipped
paints, yielding after about 1 ms of preparation instead of 2 ms.

| Measurement | Original branch | Revised branch | Live reference |
| --- | ---: | ---: | ---: |
| Minimap paints | 716 / 720 | 386 / 390 | 719 / 719 |
| Longest frame (ms) | 39 / 30 | 29 / 29 | 24 / 26 |
| 99th percentile (ms) | 23 / 21 | 23 / 22 | 23 / 22 |

All six runs averaged 60 fps, prepared two map sections without a synchronous
rebuild and compiled no shaders in play. The longest frame still exceeded live.
Separate instrumented runs showed 0–1 ms of HUD work on the four longest frames
per run. Some of those frames included 14–15 ms of city updates. The measurements
do not establish a single cause for the remaining difference.

### Second pass through the first session

A second paired run compared the previous UX branch with the changes below.
Production builds ran locally, with a fresh browser context per view. Account
forms used dummy text and were never submitted.

- **Loading.** The laptop spent 3.18 seconds between 93% and 97%. Vehicle
  preparation now advances the indicator as each model finishes. The first rail
  request began at 1.69 seconds instead of 4.52 seconds. First-menu times were
  5.17 → 5.13 seconds on laptop, 4.17 → 3.77 in portrait and 4.24 → 4.28 in
  landscape. This improved feedback, with no consistent total-time gain.
- **Account.** Create account is beside Sign in. Show and Hide switched the
  password field type both ways in every view.
- **First drive.** With a scripted pedestrian nearby, the optional fare used
  to hide the first acceleration instruction. W or Gas now comes first. After
  acceleration, the touch prompt names the Horn button.
- **Settings.** Automatic graphics quality used to look like a fixed preset.
  Selecting the current level now locks it and Auto re-enables adaptation.
  The Auto → Low → Auto sequence worked at all three sizes.
- **Map.** Refining a scrolled search used to leave the first 600 px of results
  out of view. Results now restart at the top, with destination names ahead of
  incidental street matches. Both “park” and “પાર્ક” found Victoria Park.
  Two Down presses from the first result followed by Enter opened the third
  place in each layout. The first result fit above simulated keyboards leaving
  465 px in portrait and 168 px in landscape. This needs a software keyboard
  check on a phone with the operating system's suggestions enabled.
- **Title camera.** A passing bus could fill the sign-in view. Placing a bus
  across the camera sightline reproduced it in all three sizes. The revised
  portrait hid the bus while it blocked the character, kept it in traffic and
  showed it again when moved clear. It remained visible during play.
- **Picture controls.** The fourth Gujarati quality option wrapped in both phone
  orientations. Shorter labels kept the four options on a single row. The
  background now stays dark behind the rightmost choices on sunny streets.

## Playing with friends

Compared the merge base 4155dd2 to 663cc3a using separate Chromium players
on the same Mac. The host used a 1280 × 720 laptop layout. The guest used
390 × 844 touch and rotated to 844 × 390. Four-player checks used the local
game server, separate accounts and actual peer connections.

### From the title to a friend

| Step | Before | After |
| --- | --- | --- |
| Host opens a room | Play with friends → Host a room, 568 ms | Squad → direct room, 557 ms |
| Guest opens the form and submits | Open, focus, submit, 932 ms | Open, submit, 831 ms |
| Host starts both players | One click, 137 ms | One click, 166 ms |
| Positions after start | 1.6 m apart | 1.6 m apart |

Both players went from three actions to two apiece. The guest entered a code
in the baseline and pasted an invite link and pressed Enter in the new run.
Counts omit typing or pasting, sharing and account setup. The three measured
segments totalled 1.64 s and 1.55 s respectively, excluding time spent waiting
for each other and collecting pictures. These are single observations of an
automated local session. They do not establish a network speed improvement.

- A wrong code stayed selected for correction. Closing the guest's link
  reproduced a stale “2 online” badge. The new badge kept the room name,
  showed “Reconnecting…” and returned to “2 online” after recovery.
- An invitation and a ringing call each intersected the phone in all three
  layouts before and in none afterwards. With both pending, N declined the
  call and left the invitation available. Gujarati invitation cards cleared
  steering and pedals with the phone open in both driving orientations.
- The touch passenger moved through seats 1, 2 and 3. The laptop passenger
  got out with F. The driver received the request to stop. The first pass
  showed a duplicate chat line on the driving hint.
- In a four-player heist the host saw one accepted player and one undecided
  after a decline. For the race the host saw one in, one out and one deciding.
  The accepted guest saw which host would start. A late acceptance after the
  flag put three people on the grid and left the declining player out.
- The server reports recent presence and invite receipt separately. Neither
  reveals actual loading progress. The host recorded zero start acknowledgements
  in both builds despite two racing guests. Reported for multiplayer review.

### Follow-up check

The second two-player and four-player browser run used the code through
d881d34. Both sessions finished without page errors.

- A simulated full-room response originally showed the generic network error
  instead. Focusing the final response fixed the message and kept the code
  selected. A browser context switched offline now leaves a readable error in
  the form. Both messages were visible at all three sizes. This checked the
  full-room response handler without needing eight connected players.
- The driver set a pin and the passenger panel named Cameron Street. The
  request to stop appeared once in the driver's notice area, clear of the
  turn hint, pedals and driving lesson. It remained in chat history.
- Before the follow-up, the fourth name was cut off in landscape. Each of
  the four clients now fits the entire connected roster with zero vertical
  overflow. The last row clears the bottom by 16 px on laptop, 8 px in
  portrait and 6 px in landscape. Gujarati landscape also showed four names.
- The peer setup repeated in 541 ms to open, 881 ms to join and 121 ms for
  the shared start. Players again stood 1.6 m apart. The race acknowledgement
  issue reproduced. All checks used desktop Chromium with touch emulation
  on the phone layouts.
