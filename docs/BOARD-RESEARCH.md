# Streetline research and asset register

[Tour roadmap](BOARD-TOUR.md) · Milestone 5 · Ferry Heights

## Ferry Heights additions

The sunset layout, ticket hall trusses, signs, side ledges, parking deck, lighthouse, ferry, navigation and routes are original to Streetline. The sign atlas is drawn locally in `boards/quay.mjs` on texture layer 24. The park card in `boards/parks/19.webp` comes from an in-game Chromium render. The two skaters, pedestrians and material sources carry forward under the notices below. There are no new third-party asset, engine or audio imports. Swatter Fly was a visual reference for lighting and surface detail.

## Breakwater foundations

The release uses the existing 90 Hz browser simulation and its input log. A useful test for each skating idea is whether the player can repeat the ride with the same inputs on a different renderer. Breakwater has its own geometry, storefronts, ramps, scripted crowds and objectives. No commercial skate-game maps, meshes, recordings or extracted code were used.

## What the source studies changed

| Project and inspected revision | Observation | Streetline decision |
| --- | --- | --- |
| [GodotSkate, Eric Schubert](https://github.com/3deric/godot-skateboarding-game/tree/4fad39ecfb21e79ca4799b90e77ef6c1edfa7928) · MIT | The grind state follows a path in either direction and distinguishes an endpoint from a loop. The tangent supplies the heading. Balance becomes harder as the grind continues. | Keep the imported bowl and closed rims from milestone 3. Extend the signed path traversal to an original 36-segment open freight rail. Clamp at each end, follow the tangent and require an actual countersteer for Snake run. Preserve the old pool input. |
| [WooperSkater, tutasmaster](https://github.com/tutasmaster/skateboard/tree/70f87c71fcbf28b5efb5358a6ed4895253771c26) | Inspected `Scripts/Player/States/GrindState.gd`, `Scripts/Skate/RailHolder.gd` and `Scripts/InputBuffer.gd`. The controller orders candidate rails, checks approach direction, offsets the skater for different poses and separates buffered commands from held balance input. | Keep separate tap, hold and steer actions. Require alignment for a curved catch. Use deterministic distance-based drift so a replay gets the same balance challenge. Keep small corrections separate from a grind switch. |
| [Drop In, qwertxynet](https://github.com/qwertxynet/drop-in/tree/7231316c3e33afa38e60613862414272e3c69ea9) | Inspected `scripts/skater.gd`, `scripts/skater_model.gd` and `scripts/free_skate.gd`. Slope, rail proximity and landing state affect riding. Skeleton pose, body lean and board rotations can run independently. Banks connect a floor and a raised deck. | Sample the same height field under the rider and camera. Apply the slope component to speed. Separate the shoes from the deck on a flip, compress the legs on impact and let the board escape on a bail. Validate marked jumps at the landing stripe. |
| [Cone Zone, smithmw7](https://github.com/smithmw7/cone-zone/tree/6ab00b7604bb3d3d15994c4107b71339c478787c) | Inspected `src/PlayerController.ts` and `src/ScoreSystem.ts`. The controller buffers jumps and distinguishes rail contact. The score system tracks an ongoing grind and a chain of actions. | Measure a switch from the spot where it occurred. A transfer needs both rails. A manual must cross both lines and return to four wheels. A failed touchdown cannot claim the objective. Keep the old combo rules for compatible challenges. |
| [Shuvit](https://shuvit.org/grav/) | Public feature and level information only. Reusable skate spaces invite several lines through the same geometry. | Reuse the district for exploration, short trick starts, linked routes, heats, friend challenges and daily play. |

Only the GodotSkate row includes third-party skating code or map data. Its source assets are `Skategame/Assets/Debug/Bowlpark.glb` and the movement reference in `Skategame/Scripts/Player/Player_States/player_grind.gd`. The adaptation is in `boards/lines.mjs` and `boards/tour.mjs`. Distribute the [full copyright and MIT license](../boards/GodotSkate-LICENSE.txt) with the game. WooperSkater, Drop In and Cone Zone were study references. No general redistribution grant was established for their source and assets during this review. No material was imported from those projects or from Shuvit.

## Runtime asset provenance

| Source and permission | Shipped derivative | Conversion and use |
| --- | --- | --- |
| Kenney, [Car Kit](https://kenney.nl/assets/car-kit), CC0. [Exact source mirror](https://github.com/Papyszoo/CC0-Public-Domain-Models/tree/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit) | `boards/crew/traffic.bin` | Sedan, taxi and truck from `models/<name>/<name>.glb`, in that order. Mesh reduction to 668, 681 and 684 triangles and palette sampling into vertex colours. Used on the market road and elevated crossing. |
| Grab3D, [Man in T-Shirt](https://grab3d.com/models/characters/man-in-t-shirt/) and [Hoodie Teen](https://grab3d.com/models/characters/hoodie-teen/), CC0 | `boards/crew/man-walk.bin` and `hoodie-walk.bin` | Additional meshes of 1,138 and 1,140 triangles from the same originals as the two existing skaters. They share the 24-joint bind layout and existing local colour textures. Procedural walks, arm swing, turns of the head and crowd placement are authored here. |
| Charlotte Baglioni, [Herringbone Pavement](https://polyhaven.com/a/herringbone_pavement), [Poly Haven CC0](https://polyhaven.com/license) | `boards/materials/herringbone_pavement.webp` | [1K diffuse source](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/herringbone_pavement/herringbone_pavement_diff_1k.jpg) resized to 512 × 512, WebP quality 88. Used on shop approaches. |
| Original Streetline artwork generated with OpenAI image generation for this milestone | `boards/materials/breakwater.webp` | Four stacked strips for the board shop, cafe, painted shutter and kingfisher mural. 512 × 512 WebP, quality 94. Also sampled for new deck designs. |
| Original Streetline game render | `boards/parks/18.webp` | Course card from the actual district. Geometry, street markings, windows, gold objectives and navigation graphics are built locally. |

The remaining surface, sky, clothing and mural credits are in the [materials inventory](../boards/materials/README.md). [CC0 terms](https://creativecommons.org/publicdomain/zero/1.0/). The game uses the existing sound system. The release adds no music, external asset host or paid dependency.

## Rebuilding the imports

Run from the repository root with Blender 4.3.2 and ImageMagick. Supply the source GLBs as local files. The suffix `-walk` selects the crowd reduction and skips a redundant texture export. Rebuild the rasterizer after changing slots. The baseline skaters and bowl use the separate commands in the roadmap.

```sh
blender -b --python tools/boards/pack-traffic.py -- sedan.glb taxi.glb truck.glb
blender -b --python tools/boards/pack-rider.py -- man.glb boards/crew/man-walk
blender -b --python tools/boards/pack-rider.py -- hoodie.glb boards/crew/hoodie-walk
convert herringbone_pavement_diff_1k.jpg -resize '512x512!' -quality 88 boards/materials/herringbone_pavement.webp
sh tools/boards/build.sh
npm run test:boards
```

SHA-256 of the source downloads used for this milestone

```text
00049bc36f86a7ddf2ee392bd439dd6fcf2c0f326a9c75eda96ccc2661270d4a  sedan.glb
f44f25a403fdc1a072c4a0891cb10d68625f5ab5943eb1095827cb61eb2e2de1  taxi.glb
9f74298c60069cfc107721a6b4e8589a2f177264dd7be0daf5e61f408ca73e2c  truck.glb
43df163ee6bea7848c3f2b25250ff20eac27b8d59e359950605e2a3d3528b1fe  herringbone_pavement_diff_1k.jpg
```
