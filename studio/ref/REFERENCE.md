# Reference: the quality bar

Frames are in `shots/ref/` (other people's footage: local only, never commit, ship or copy assets from it).
We copy the **qualities**, not the content. Our game stays Regina in winter with its own art.

1. **Primary:** bike ride through Manhattan, @anmoltukrel, x.com/anmoltukrel/status/2135147978532737435
   (`nyc_*`). A real browser game, so it is reachable for us in principle.
2. Neon chase city, @axultan, x.com/axultan/status/2135136532034093296 (`neon_*`). Built in Blender and
   rendered at 4K on rented GPUs per the post: a mood and density bar, not a real-time one.
3. Motorcycle courier, @higgsfield_ai, x.com/higgsfield_ai/status/2135126951614689371 (`moto_*`). Unreal
   per the post: a bar for game feel.

## Primary: every aspect
**Light.** One low hard sun with crisp, long, dark shadows that reach everything (rails, leaves, spokes).
Cool sky fill in shade, never black. Clear sun/shade split across a street. Contact darkening under every
object. Gentle haze that fades far blocks to blue. No washed-out whites.
**Sky.** Clean blue gradient, small separate cumulus with soft edges, pink and gold at dusk.
**Facades.** Real depth: windows set back in the wall with frames, sills and lintels; cornices, door
surrounds, steps, iron railings, downpipes, fire escapes, lamps, house numbers, plaques, AC units, water
tanks and roof plant. Neighbouring buildings differ in height, colour and material.
**Shopfronts.** Named signs in real lettering, lit interiors with shelves, stock and mannequins behind
reflective glass, awnings.
**Ground.** Sidewalk slabs with joints and cracks, stone curbs, cobbles with relief, worn asphalt with
patches, lane paint, crosswalks, bike lanes, fallen leaves.
**Street density.** Something every few metres: planters with flowers, bins, hydrants, bollards, docks,
benches, signs, traffic lights, hanging signs, lanterns, parked cars.
**Vegetation.** Dense individual leaves with light through them; grass with blades; boxes and pots.
**People.** Many, varied coats and bags, walking in groups, with dogs; shadows on the ground.
**Vehicles.** Glossy paint reflecting the street, real wheels, glass you see into, tail lamps.
**Hero and vehicle.** Smooth mount animation; spoked wheels; in first person, gloved hands on detailed
handlebars with a working speed readout and the rider's shadow ahead.
**Camera.** Third person at street level, first person while riding, slight motion blur, cinematic
flyovers, and one continuous zoom from the whole island down to the doorstep.
**Scale.** The skyline reads as a real city to the horizon, with water, bridges with every cable, boats.
**Time of day.** Midday, golden hour, blue hour and night: warm windows, shop light spilling on the
pavement, street lamps, headlight pools, lit towers.

## From the other two
Wet ground that mirrors signs; dense overhead clutter (cables, banners, laundry); steam, dust and fog as
depth; speed blur, air-time and near-miss feedback; HUD with minimap dial, district name and goal
distance; big set pieces.

## How it was built (builder's own thread, and the public code)
- Many small jobs: one agent did only the trees; another checked all 670 bike docks.
- A robot cyclist rode around hunting for places to get stuck.
- A small team had only "make it faster": the wait before riding fell from 48 s to under 20 s.
- Code appears to be three.js-style WebGPU with cascaded shadows, ambient occlusion, its own reflections
  and compute passes, loading custom binary files for bikes, cars and tree canopies.

## Where we are behind, biggest first
| # | Gap | First job |
|---|---|---|
| 1 | Flat box buildings | Blender facade kit: set-back windows, sills, cornices, doors, shopfronts |
| 2 | Weak, soft shadows and contact | cascaded shadows and stronger ambient occlusion |
| 3 | Empty streets | instanced street furniture every few metres |
| 4 | Faceted trees | Blender elm, ash and spruce with real branching |
| 5 | Painted-box shop interiors | interior-mapped rooms with stock, real signs |
| 6 | Smooth ground | cracks, ruts, slush, salt, curbs with depth |
| 7 | Few, plain pedestrians | more, in winter clothes, walking in groups |
| 8 | Camera and feel | no clipping into cars, first-person detail, motion blur |

## Shots to add before judging these
Doorstep close-up, shopfront close-up, first person on a scooter, downtown aerial, blue hour street.
