# Ten techniques for the next graphics brief (from the owner, 25 Dec)
Every graphics job for GPT goes to ONE thread and must cover all ten, or say per item why it is already done:
1. Ground shaped by a height map or noise in the vertex shader. 2. Instanced grass, each blade its own size, turn and colour.
3. Fog that thickens with distance and scatters sunlight. 4. PBR materials with real roughness and metalness maps on rock, dirt, leaves.
5. Rocks scattered by noise, turned and scaled. 6. A second small normal map on the ground for cracks and bumps.
7. SSAO in creases. 8. Colour grade and ACES/AgX tone mapping. 9. Sky and sun driven by one sun angle, soft shadows.
10. Wind in the vertex shader for grass and leaves.

## 26 Dec player-camera review

- 1, 2, 5, 10. Dropped the bank displacement, extra grass variation and gusts, and smaller scattered stones. At phone size the prairie shots did not justify the changes. Grass still uses tufts. Individual blade geometry and grass wind remain open.
- 3, 7, 8, 9. Kept the existing fog, SSAO, AgX grade and sun shadows. The test edits gave little visible benefit and the lighting changes lost the golden-hour look.
- 4, 6. Kept grain-dependent asphalt roughness, broken puddle edges, salt and wheel ice. The new rut slopes use the existing fine noise sample. Separate rock, dirt and leaf PBR maps and a new ground normal texture remain open.
- Eight alternating driving runs held 60 FPS on both presets. Mean scene p95 in ms went from 18.48 to 18.40 on High and 18.24 to 18.09 on Low. Traffic varied between shots. Check rain and kerb again when changing water, as both showed more flat pixels.
