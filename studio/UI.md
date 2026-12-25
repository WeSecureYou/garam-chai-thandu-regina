# UI redesign, 25 Dec 2026

The owner's words: redo the whole UI from scratch, nowhere near the old one; highly futuristic, 2026, world class;
main screen like COD Warzone; "looks very ai-slop" today. No borders around the round map: blend it in.
**Do not restyle the old markup. Throw the old screen away and design the new one**, keeping what it does.

Read first, once: `~/.agents/skills/anti-ui-slop/SKILL.md` + its `reference/new-work.md`, and
`~/.agents/skills/hallmark/SKILL.md` (it is called for by name). Their rules bind, except: this file wins on a clash.

## The idea
A cold, sharp field kit used at minus thirty. The live 3D city is the picture; the UI is light on it, not boxes over it.
- Cold graphite, breath-white text, **one** signal colour: `--flare`, a road flare on snow. It is only for the main
  action, you, and your route. If two things on a screen are flare, one is wrong.
- Chosen = light plate with dark text. Hover = a little more light. No outlines, glows, gradients or badges for that.
- Type is Anek (Latin + Gujarati, one family). **Width** gives rank: narrow and heavy for big words and numbers,
  normal for reading. Sentence case. No tracked capitals, no small caps, no eyebrow labels, no middle dots.
- Layout from the edges of the screen in, big empty middle, strong left axis, real size contrast (a 100 px word next
  to 14 px text). Not a grid of same-size rounded cards. Lists are lists. Numbers are big.
- Movement is physical and short: 110 to 190 ms, transform and opacity only, 60 fps, nothing loops for decoration.
- Things react to the game: speed, braking, cold, damage, police.

## Hard rules
- Tokens and base classes live in `src/ui.css`. No colour or font literal elsewhere (canvas drawing reads the tokens
  once with getComputedStyle). Need a new token? Add it there with a comment, never change an existing one.
- **Never an accent border, bar or strip on any edge of anything**; no `border-left`, no inset side shadow, no
  `::before` strip, no ring or arc cut off by an edge. The owner hates it.
- No emoji as icons, no purple or blue gradients, no glass on glass, no card in a card, no fake numbers or fake text.
- Works at 1470x830, 1280x720, 844x390 (phone sideways, with safe areas) and 390x844. Touch targets 44 px.
- Gujarati, English and both (`G.hud.lang()`, `X(gu, en)`): Gujarati is longer and taller, never clip it.
- Keyboard and touch both work, focus is visible, `prefers-reduced-motion` respected.
- No layout or paint work per frame beyond small canvases: driving speed must not drop.
- Keep every `data-a` action, id and class that other files or tests use, or change every user of it (grep first).

## Who owns what
| thread | screens | files |
|---|---|---|
| shell | main menu, sign in, lobby, settings, HUD notes, mission card, dialogs, loading | hud.js, lobby.js, cloud.js (screens only), game.css, mobile.css, new menu.css |
| map | small map, speed and gears, needs meters, full map | minimap.js, bigmap.js, bigmap.css, new gauges.js/.css, hook lines in hud.js |
| phone | phone, every app, Baka AI | phone.js, ios.css, calls.js (screens only), new baka.js, new api/baka.js |
| car | CarPlay, garage bench, workshop, setup, braking | carplay.js, music.js/.css, setup.js/.css, sliders.js, tune.js, workshop.js/.css, cabinfx.js, braking in actors.js |
| sound | engine, exhaust, pops | audio.js, exhaust.js |
In a file you do not own, change only the smallest hook and list it in your report.

## Multiplayer must keep working
Real friends play tonight. Do not touch multi.js, api/cloud.js or what calls.js decides about who is shown.

## The phone is different (25 Dec, the owner's verdict)
Two versions were thrown out: the iOS copy ("AI slop") and an all-graphite one ("so bland, just black icons is bad").
The menus stay cold and sharp. **The phone is the warm, colourful, living object in the player's hand.** For the phone only,
these replace the rules above:
- Colour is welcome. Every app icon and app has its own real, full colour. Many colours on the home screen are right;
  one grey tile for everything is wrong. `--flare` is not the only accent here: an app's main action uses its own colour.
- Pictures before boxes. Use what the game can really draw: faces, cars, food, the street, the map. Letters in a square,
  empty black panels and plain text lists are the failure to avoid.
- Light apps are allowed where the brand is light. Not every app has the same background or the same layout.
- Depth, large type, big pictures, overlap, movement between screens. It must look alive in a still picture.
Still banned: accent borders, bars or strips on edges, rings cut by an edge, generic purple/blue wallpaper gradients, emoji
icons, fake data, clipped Gujarati, an iPhone copy.
