# Done when
## Outcome
A player standing on a Regina street in winter reads the picture as a photo-like game, not a cartoon.
## First look
The default street shot, at phone size, has believable trees, buildings with depth, and textured snow.
## Reference
Each round closes gaps listed in `studio/ref/REFERENCE.md`, biggest first.
## Automated (studio/check.py)
- No shader or page errors in the capture log.
- Every shot inside the triangle and draw-call budget.
- Under 1% of pixels clipped to white or black.
- Flat-area share does not rise in any shot.
## Visual (fresh reviewer, blind A/B)
- The new frame wins every shot it changed. Ties and losses are rolled back or fixed.
## Out of scope
Story, controls, audio, map data, accounts, servers.
