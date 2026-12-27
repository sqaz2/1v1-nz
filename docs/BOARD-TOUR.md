# Frostline and Streetline

Apex Tour brings two games to [1v1.nz](https://1v1.nz/). The goal is for a player to finish a run in a spare minute, see exactly where they lost time or points and want to try a different line. Friends can race on one device or send runs to each other.

## Milestone 11 · Steering, landings and touch replays

Open [Try the controls](https://1v1.nz/streetline/?practice=controls) or choose **How to ride → Try controls at 70% speed**. The board rolls on its own. Free ride lets you switch between 70% and full speed from Pause. Restart keeps your choice. Scored runs and challenges always run at full speed.

| Intent | On a phone |
| --- | --- |
| Steer | Hold **Left** or **Right**. Slide across the pad to change direction. You can also press and drag in the open area on the left. Lift to straighten out. |
| Turn around | Tap **180°** on the ground. |
| Do a trick | Tap **Auto** once. Hold it through a ramp to try a longer combination. |
| Land | Let the board come down. No tap needed. Dimmed rotations may be skipped if the wheels are about to touch. |
| Jump again | Tap **Jump** just before contact to buffer the next jump. |
| Balance | Hold **Manual**. Resting your thumb on the left no longer starts a manual with easy steering and large touch controls on. |

**Pause → Watch my run** opens the last 20 seconds of skating. Scrub to a problem, tap **1×** for half speed and watch the touch circles, direction, speed, surface and registered tricks. **Back** returns to the same paused run. **Copy link** puts the replay in the link fragment. **Save file** downloads `Streetline-run.txt` with a readable timeline and the data to reconstruct the run. Long replays travel best as files. Share either one with a note about what you were trying to do.

The rolling window lives in memory. It samples the skater at 15 Hz, actions on the physics clock and touch positions on the game surface. It excludes device identifiers, profile data, other apps, camera and microphone. No replay is uploaded automatically. Restarting or leaving the run discards it. Turn off **Keep last 20 seconds in memory** to clear the window immediately and disable capture. Anyone you give a link or file to can read it.

### Handling and checks

- Easy steering, landing assist and the replay window are separate switches in Pause. Turn off easy steering to restore the original pad and low-thumb manual. Existing gesture-only controls, keyboard, gamepad, save keys, records and Frostline remain available.
- Landing assist checks a planned rotation against the current turn, the predicted path over ramps, walls and rising ground, and the time needed to get the deck back under the rider. Input filtering happens before the challenge tape. The physics, scoring rules and `ride5.` format are unchanged. A turn after takeoff can still change the landing.
- The 102 board tests include 180 flat ollie timings. All 83 successful trick timings retained their scores and all 82 short-rotation falls were avoided. The remaining 15 timings earned no trick in either mode.
- `node tools/boards/check-landings.mjs` runs 44 deliberately mistimed one-minute input schedules across 11 parks in each mode. This version recorded 744 falls from incomplete rotations without help and zero with help. Paths diverge after a fall. These counts describe synthetic runs, not a percentage improvement for human players. All 440 exported clips decoded and played through the pose sampler.
- Extended checks covered 2,396,250 physics ticks. All 80 comparison runs matched [Milestone 10](https://github.com/sqaz2/1v1-nz/commit/8a599c03e18ff7c2fdd84bb9fe817c14e1dc82bf) across 599,694 ticks. Phone checks used Chromium touch emulation in both orientations. Physical phone testing remains open.
- To inspect feedback offline, run `node tools/boards/read-run.mjs Streetline-run.txt` or pass the complete quoted link. This command also accepts either format on standard input.

## Milestone 10 · Rideable ramp sides

Open [Ramp practice](https://1v1.nz/streetline/?practice=ramps) or choose **How to ride → Try ramp practice**. Ross Plaza lines up the skater at 34 km/h. Tap **Jump** or **Auto** to move. **Pause → Restart** resets that approach. **Choose another line** changes the angle. Practice leaves your selected park, wall stamps and career records intact.

| Line | What to try |
| --- | --- |
| Grind the orange ridge | Jump parallel to the orange strip. Hold Manual as you jump for a wider catch. Tap Slide or 5-0 to switch, then steer and tap Pop to leave. |
| Ride across the slope | Jump onto the concrete beside the strip. Steer downhill to pick up speed. Jump again or roll off the side into a drop. |
| Roll over the crest | Land at an angle on the near face and roll down the other side. Keep the same line to watch the deck change its lean. |

In free ride, try jumping about 3–4 metres before a ramp side at cruising speed. A faster approach needs more room. Low jumps meet the solid side panel. Riding up from a low end still launches you at the top. Tap Jump on the climb for more height.

### Handling and compatibility

- Wheels follow the same six sections per face as the rendered ramp. Landing projects speed onto the downhill slope. A sideways roll-off preserves forward momentum and gives roughly 0.12 seconds to pop. Air time, buffered jumps and Auto account for the height of the landing.
- Light steering makes smaller corrections. Full steering changes the line more quickly in the air. The board banks ahead of contact, knees compress on landing and the camera follows the rise gradually. Auto graphics lowers resolution sooner when a phone misses several frames.
- Streetline records new challenges as `ride5.`. Older links from `ride1.` through `ride4.` retain their own handling on replay and rematch. Frostline, save keys, records, kits, gestures and button assignments are unchanged.

### Release checks

- The board suite passed 91 tests. The ramp checks include 1,096 isolated jumps covering 137 kickers in both directions, two landing surfaces and both Jump and Auto. Another 192 jumps used the full Ross Plaza map at eight speeds. The three practice paths matched at 30, 60, 90, 120 and 144 Hz in simulation.
- Extended motion checks covered 275 runs and 2,396,250 physics ticks. Replay comparisons against [Milestone 9](https://github.com/sqaz2/1v1-nz/commit/767466177dd3922f94937e24edf528a6ae25a925) matched all 80 runs across 599,694 ticks.
- Chromium checks covered touch in portrait and landscape, keyboard, restarting, changing lines, saved profile retention, stamps, grind exits, the blooper, challenges and Frostline. Graphics checks covered WebGL, software 3D and Classic 2D. Refresh rate tests do not measure frame rates on physical phones.
- The arcade build and type check passed. The Bomberman takeover test at `tests/bomberman-live.mjs:36` also fails on the unchanged Milestone 9 source.

## Milestone 9 · Thumb controls, Auto tricks and The Nutcracker

Open [Ross Plaza](https://1v1.nz/streetline/?course=9), choose **Free ride** and hold the cyan **Auto** button as you approach the first ramp. A straight line gives you a kickflip, a varial kickflip and a grab. Steer left or right to change the style. In [Trestle Bowls](https://1v1.nz/streetline/?course=15), tap Auto on the way up the pool wall for enough air to add a spin. Hold **Rim** on descent to catch the edge.

| On a phone | On the ground | In the air | On a rail |
| --- | --- | --- | --- |
| Left thumb | Drag Steer or press the arrows | Steer to choose a trick | Correct the balance meter |
| Lower left | Hold Manual or Brake | Hold Grab, or Rim over a pool | Brake to get off |
| Upper right buttons | Turn or hold Boost | Spin or Flip | Boardslide or 5-0 |
| Yellow button | Jump, Kick at a wall or Brace on a fall | Style, then Jump just before landing | Pop off |
| Cyan button | Jump or wait for the ramp | Chain moves that fit | Pop into a trick |

Auto also works with **C** or **LB**. It sends regular commands to the existing physics and replay system. A deliberate trick takes over. Auto checks for concrete, grinds and rising transitions, but a rider can still steer into a collision. A tap in the last 0.128 seconds of a flat landing queues the next jump. A hold through multiple ramps never repeats jumps on flat ground.

All original gestures remain available above the buttons. **How to ride** shows the ground and air swipes together. **Pause** offers separate switches for large buttons, gesture tips, skater voices, rare wipeouts, blood and reduced motion.

### The Nutcracker

Play the [standalone blooper](https://1v1.nz/streetline/?reel=nutcracker) or open **How to ride → Watch blooper** from the main menu. The demo uses a missed flip in Ross Plaza and leaves the selected course, wall stamps, medals and ghost alone.

An unbraced fall at 14 m/s (50.4 km/h) or faster has one 4% chance to trigger after impact. The scene can occur once per page session. Both riders flop forward, guard their lap, roll and attempt to sit up. A rip and a shouted line imply the injury. The run, rival and challenge tape stop for the full 60 seconds. **Get up**, Space or A resumes the original fall immediately. The replay also has a skip button.

The 18 new original recordings bring the voice library to 30. Five lines are timed to the scene. Ordinary reactions now cover wall stamps, grinds, big air, combo landings and spills. They share a 32-second cooldown. Skipping or pausing silences the voice. Captions keep the scene readable on mute.

### Release checks

- All 82 board tests passed. The approach checks covered 473 starts, 432 pool approaches, 1,096 ramp approaches and 1,216 rail approaches. All 3,217 landed without a wipeout.
- The extended motion check covered 275 runs and 2,396,250 ticks. Comparing against [Milestone 8](https://github.com/sqaz2/1v1-nz/commit/25af07023fcff46334b3e70d78fc290f718139fd) matched 80 runs across 599,694 ticks. Streetline still records `ride4.` links and reads all three earlier formats.
- Chromium tests exercised two thumbs, steering, a braced fall, a forced rare roll, skip, pause, reload, the full minute, Classic 2D, keyboard and simulated gamepad. Physical Android and iPhone playtests remain open.
- The arcade build and type check passed. The unrelated Bomberman hot takeover assertion at `tests/bomberman-live.mjs:36` also fails on the prior build.

## Milestone 8 · Wall timing and wipeouts

In [Ross Plaza](https://1v1.nz/streetline/?course=9), choose **Free ride**. As soon as the countdown finishes, swipe sideways on the right half or press R. The wall behind the start is close enough to practise a stamp immediately.

| Move | Phone | Keyboard or gamepad |
| --- | --- | --- |
| Choose a wall exit | Drag left or right as Call Me Daddy appears | A or D, or move the stick |
| Stay longer | Swipe down and hold on the right | Hold S or LT |
| Kick off a grounded stamp | Tap **Kick** | Space or A |
| Soften a fall | Tap **Brace** when the ring appears, or tap the right half | Space or A |

On a straight approach, the board faces the wall for 0.35 seconds and turns out over the next 0.68 seconds. An angled entry keeps some sideways travel. A kick speeds up the exit. Braking slows the first part of the turn. Ramps, pool coping, manuals and rail exits keep their bindings.

The rider reaches out even without input. Tap in the first 0.46 seconds of a fall to damp the shoulder roll, reduce the slide and recover more speed. A saved recovery still ends the combo. A direct hit with at least 60 km/h of speed into a rail or ramp side can cause a wipeout. Glancing contact still slides along it.

### Animation and sound

- The 90 Hz simulation carries incoming speed, drop height, fall direction and the cause of a wipeout into the slide. The board has separate velocity, spin, ground contact and rebound. Both rider meshes solve the shoulder, elbow, wrist, knee and ankle positions. The transition back to standing guides the deck under the feet.
- **Cuts and blood streaks** adds temporary marks after hard, fast slides. The game keeps up to four tracks for 15 seconds each. These marks never enter the saved wall art or profile. Reduced motion removes the impact camera movement.
- **Wipeout voices** uses 12 original spoken reactions generated with Sound, trimmed and levelled for this game. The player hears at most one line every 32 seconds. A shuffled set prevents repeats until every line has played. Board clacks, palm slaps, scrapes and impact thumps use Web Audio. Both options default on in Streetline and can be changed separately in Pause or How to ride. The master sound switch also mutes speech.

### Compatibility and checks

- Current skate challenges use `ride4.`. The previous three versions retain their own rules, including rematches. Frostline keeps its existing replay format. Both games keep the same profile key, controls and existing career data.
- Before editing, all 94 board files on the public site matched [227b57c](https://github.com/sqaz2/1v1-nz/commit/227b57ce4e39bd6e1b904a874d4b76595eb9d6cb). The previous build and this release matched on 80 recorded runs over 599,694 ticks, comparing 74,987 states.
- The build, type check, 69 board tests and 275 extended motion runs over 2,396,250 steps passed. Browser checks covered touch emulation, keyboard, both 3D renderers, Classic, a reload with a previous save, both effect switches and four generations of duel links. Physical phone performance and controller feel still need playtesting.
- The separate Bomberman multiplayer test at `tests/bomberman-live.mjs:36` also fails on the unchanged parent.

## Milestone 7 · Walls, rails and pools

This update changes how the board meets obstacles on all eleven Streetline parks. Each of these lines is playable in **Free ride** or **Drop in**.

| Try it | Controls and outcome |
| --- | --- |
| [Ross Plaza](https://1v1.nz/streetline/?course=9) | Swipe sideways on the right just after the start to turn back toward the wall. Hit it at speed to stamp **CALL ME DADDY** and turn into the lane. Steer at impact to choose a side. Shallow approaches slide along the wall. A fresh section earns 320 base points once per run. |
| [Lantern Pier](https://1v1.nz/streetline/?course=12) | Follow the centre line over the kicker and onto the orange rail. Stay on to pop off the end, or steer and tap Jump to leave early. Jump from the pavement to clear a rail sideways. A low crosswise approach meets the side of a rail, ledge or ramp. Ride up a ramp from the low end. |
| [Trestle Bowls](https://1v1.nz/streetline/?course=15) | After the first kicker, roll into the pool. Jump as the concrete curves up for high air and a turn back into the bowl. Hold lower left on the approach or descent to catch the turquoise rim. Jump from the grind to drop in. Keep boosting up the wall to cross the lip. |

The touch **Jump** button fires on press, even when a second finger is boosting. It shows **Pop** during grinds and **Style** in the air. Right-side taps and swipes still work. Use Space or A to jump on keyboard or a standard controller. Hold X to catch the rim.

### Contacts and compatibility

- `boards/contact.mjs` checks board clearance at each obstacle face. Ramp panels follow the six render segments. The snake rail uses its actual curve. Pool flights take their vertical speed and turn from the wall and nearest rim. The high-air landing test requires a lock on the correct loop.
- `boards/paint.mjs` draws the same lettering in WebGL, software 3D and Classic. The last 24 wall positions per park stay on this browser when storage is available. The cosmetic key `1v1.streetline.paint.1.<course>` is separate from the career profile. Loading paint cannot grant points. Duels do not load or store wall art.
- New skate challenges use `ride3.`. Previous `ride1.` and `ride2.` links use their own physics on both sides of a match and on restart. Frostline retains its existing format. Course IDs, saved goals, records, bindings and kits are unchanged.

### Validation and next work

- Before editing, all 92 published board files matched [3795817](https://github.com/sqaz2/1v1-nz/commit/37958176a364a4673c3b7bda36e358f45cf22019). The old release matched 80 replay comparisons over 599,694 ticks and 74,987 samples.
- `npm run test:boards` passed 58 tests. These include 578 straight obstacle side approaches and 378 pool cases on three loops. `node tools/boards/check-motion.mjs --extended` passed 275 seeded rides over 2,396,250 ticks. Build and type checks passed. The separate Bomberman hot-takeover test also fails on the parent.
- Browser checks cover touch, simultaneous boost and jump, wall art after reload, rail exits into tricks, high air, rotation, a virtual gamepad, keyboard and Frostline. Check sustained frame pacing and thumb reach on physical phones next. Keep the current park count while tuning movement.

## Milestone 6 · Streetline handling

[Ride Lantern Pier](https://1v1.nz/streetline/?course=12). Start straight, let the first kicker lift you and tap the right half in the air. Stay on course for the centre rail. Steer left or right and tap to pop off that side. Try a second run with a little boost, then coast through the same line.

This pass focuses on how all eleven skate parks feel under the same controls. The board carries speed out of a boost, follows grades and keeps its takeoff speed over a gap. A light scrape slides along a wall. Harder hits turn the rider back into the park. The board turns into a carve sooner and straightens faster when the player lets go. Brake while steering to skid.

- **Pop and land.** A flat ollie has a shorter arc. Time a pop on the rising face of a ramp for more lift. A right-side tap in the final 128 ms of a flat descent queues the next ollie. Sideways swipes in the air still spin.
- **Link tricks.** Tap for a second style while the first plays. After landing a trick, use the existing turn-back input within 230 ms to score a revert. Swipe sideways on the right, press R or use Y on a standard controller.
- **Ride a rail.** The trucks rise and line up over several steps. An ollie just after running off the end still gets the rail exit. The camera follows the turn through a landing, grind or wall contact.

### Measured handling changes

These are fixed-input tests against [9552286](https://github.com/sqaz2/1v1-nz/commit/95522867946c7ae60e1e9448fee5343a4e763f0e). The flat tests start at cruising speed on clear ground in Ross Plaza. The rail test starts 1.25 m off centre at Lantern Pier. One step is 1/90 of a second.

| Measurement | Ferry Heights release | Handling release |
| --- | ---: | ---: |
| Turn during 100 ms of full steering | 4.67° | 7.71° |
| Additional turn over 333 ms after release | 5.74° | 3.73° |
| Speed half a second after a one-second boost | 9.50 m/s | 13.21 m/s |
| Flat ollie airtime | 0.94 s | 0.67 s |
| Largest sideways step on the rail approach | 1.25 m | 0.087 m |
| Largest vertical step on that approach | 0.68 m | 0.054 m |

### Compatibility and checks

- `boards/skating.mjs` runs on the 90 Hz simulation clock. `boards/presentation.mjs` interpolates two completed steps for the rider and camera. The renderer caches static scenery for one venue. Race results, input recordings and ghosts use simulation time.
- New skate challenges use `ride2.`. Opening a `ride1.` skate challenge keeps both players on the original rules, including retries. Frostline keeps its existing rules. Save keys, park IDs, records, gear, medals and button bindings stay in place.
- Run `npm run test:boards` for 52 checks including career goals, trick timing, both link versions, rail exits, wall contacts and presentation at 60, 90, 120 and 144 Hz. Run `node tools/boards/check-motion.mjs` for 55 seeded rides over 479,250 ticks. It checks speed and finite motion throughout, and limits position and yaw changes outside fall recovery.
- `node tools/boards/compare-replays.mjs ../previous-release` matched 80 previous runs across 599,694 ticks and 74,987 samples. Before editing, all 90 published game files matched the parent. The build and type check passed. The arcade-wide suite still has the separate Bomberman failure at `tests/bomberman-live.mjs:36` on the parent.
- Chromium touch emulation cleared Ticket hall and Roof rush across a reload. Tests included portrait, landscape, WebGL through SwiftShader, software rendering, Classic and a virtual controller. The side-by-side video uses stepped frames with the same inputs in both versions. It does not measure device frame rate.

### Next priority

Keep the park count steady. Check short thumb corrections, boost through tight corners, rail exits and repeated landings on a physical Pixel 9 Pro and a midrange phone. Measure frame times after sustained riding and check a real controller. Tune the largest remaining source of missed lines before adding more venues or expanding personal split challenges.

## Milestone 5 · Ferry Heights

[Play Last Sailing](https://1v1.nz/streetline/?course=19&event=sailing) or open **Streetline → Breakwater → Last Sailing**. Start with **Ticket hall**. Ride straight, tap the right half in the air, then swipe right once on the rail and hold the new stance for six metres. On a keyboard or controller, press X once in the air and once on the rail. Finish ahead of Kit. A missed line offers a short practice run just before that obstacle and a button to race the same rival again.

The tour now has **eleven skate parks, nine snow events, 60 solo goals and 25 kits**. [Ferry Heights](https://1v1.nz/streetline/?course=19) is a second layout of Breakwater at sunset. The west parking deck climbs 10.25 metres above the promenade. Take the descent to Sea wall, cut across the viaduct or go through the terminal. Both side ledges count at Kingfisher. The original [Breakwater](https://1v1.nz/streetline/?course=18) still runs its market traffic and sponsor events.

| Event | How to progress | Reward |
| --- | --- | --- |
| Qualifiers | Beat any two of Kit in Ticket hall, Bea in Roof rush and Mo in Dry dock. Land the first two lines in order within 20 seconds. | Pilot and finals on qualified routes |
| Finals | Beat the faster rider through all four lines within 40 seconds. Win the remaining qualifier to open its final. | Afterdeck for a first win and Skipper for all three |
| Westbound and Eastbound | Win a final to enter. After Clock out, follow the arrows past the bridge and turn for Seabird or Low tide. Beat Indy and Vale within 54 seconds each. | Beacon |
| Ferry lines | Collect all 12 across victories and completed solo score runs. Pause to pin a destination. The dotted line goes around buildings. | Signal |
| Score run | In 120 seconds, land three ferry lines, two double styles and a six-trick chain. | Three goal ticks, best ghost and medals at 10,500, 24,500 and 42,000 |

**Practice.** Choose **Practise a single line** for any of the 12 starts, including the final obstacles. Each try has a 15-second limit. For an untimed ride, choose **Explore**. The race briefing also offers route practice or a start just before the cross-town turn. Practice, duels and missed races leave the career records alone.

### Implementation and release checks

- Keep course IDs 0–18 and kit indices 0–19 stable. Ferry Heights is course 19, map 14. The new `circuit.sailing` section of `1v1.boards.1` holds a version, 12 line bits and each victory's fastest complete set of splits in ticks. Keep the race and line IDs stable. Only qualified wins load. Existing control bindings, Classic's separate save, cup marks and challenge format stay in place.
- `boards/heights.mjs` defines streets, line requirements and pin routing. `boards/sailing.mjs` builds five rivals from the same 90 Hz input simulation as a player. The ghost follows its own successful run. A tie requires another try. `boards/manifest.mjs` supplies the briefings and live instructions. Neither scripts nor practice starts can award an ordinary score record through the race flow.
- `boards/quay.mjs` draws the terminal, rooftop, ferry and lighthouse. `boards/footpaths.mjs` varies destinations, stops and sidesteps while retaining the four/eight pedestrian limits. Both riders use adjusted foot contact and a remount after a bail. The chase camera clears the changing ground level. Keep WebGL and Wasm texture slots 0–24 in sync. See the [asset register](BOARD-RESEARCH.md).
- Before editing, all 84 public board files matched [b4df3f9](https://github.com/sqaz2/1v1-nz/commit/b4df3f9cb1c74a19ff65ba79211e32f6766e83d6). Four control sequences across the 19 earlier courses matched over 556,494 ticks and 69,587 sampled states. Repeat with `node tools/boards/compare-replays.mjs ../previous-release`.
- Build, type checking and 43 board tests passed. The tests include all eight races, 12 practice starts, routes to all pins from 32 positions, over 22,000 camera clearance checks, both rigs, profile migration and low storage. The arcade-wide suite has a pre-existing Bomberman hot-takeover failure at `tests/bomberman-live.mjs:36` on the parent too.
- Chromium 158 covered 320 × 568, 412 × 867 and 890 × 412 touch layouts, WebGL 2 through SwiftShader, software rendering and Classic. The touch runs cleared Ticket hall in 7.28 seconds and Roof rush in 5.36, with a reload between them. The 44-second keyboard clip uses stepped browser frames and game effects. It shows two qualifiers and a Roof rush final. Physical phone performance and first-time player difficulty remain unmeasured.

### Backlog from Ferry Heights

1. Watch new riders find the terminal, retry a missed trick and choose a cross-town route. Measure sustained frame times on a Pixel 9 Pro and a midrange phone before increasing the pedestrian budget. Check portrait, landscape, battery use, temperature and a real controller.
2. Let riders compare their line splits against their own winning run and challenge a friend on the same sequence. Preserve old challenge links and all 20 course IDs. Prioritize the biggest source of missed turns or repeated bails from playtesting.
3. Follow with Frostline's dedicated winter venue, winter clothing rigs and a linked mountain route challenge. Keep both Frostline URLs, the Summit Cup, all 60 solo goals, both save keys and every existing control scheme. Compare 80 replays and repeat the production checks below.

## Milestone 4 · Breakwater

Start with [Streetline at Breakwater](https://1v1.nz/streetline/?course=18). Choose **Breakwater → Next · Shop drop**. Let the ramp lift the board, then tap the right half of the screen once in the air. On keyboard or a controller use X. The second line teaches a grind switch. The third asks for a spin with a style trick. Completing all three earns the Foam kit.

Breakwater brought the tour to **ten skate parks, nine snow events, 57 solo goals and 20 kits**. The tenth park is a 264 × 328 metre waterfront district. Twelve blocks divide the market, clock square and freight streets. The west side rises to a promenade. On the east side a bank drops into the old dry dock. Watch for cars when crossing the market. Pedestrians turn to look but have no collision or dialogue.

| Where to ride | What to try | What carries over |
| --- | --- | --- |
| Full district | Ride for 150 seconds. Pin a spot from the pause menu. Land two named lines, change stance on two rails and reach a seven-trick chain for the three solo goals. | Medals at 12,500, 27,750 and 48,500 points, best ghost, solo goals and sponsor lines |
| Breakwater Supply | Shop drop, Kingfisher, Clock out | Foam |
| Riptide | Two wheels, Split ticket, Last ferry | Sunset |
| Low Tide Crew | Double shift, Snake run, Sky hook, Low tide | Kingfisher |
| Featured today | Land the featured line on three different UTC days. Missed days do not reset progress. | Daybreak |
| Continuous routes | Closing time in 44 seconds, Freight express in 36 and Dock patrol in 52. Land the checkpoints in order, including the travel between spots. | Courier, best route times and a comparison with the previous best at each checkpoint |
| Harbour Open | Three 45-second heats in Market Street, West Arcade and Kiln Lane. Judges reward named lines, grind switches and double styles respectively. | Podium for silver or better |
| [Frostline](https://1v1.nz/frostline/) → Summit Cup | Race Pine Ridge, thread the gates on Copper Pass and trick out of grinds at Crown Falls. These are existing courses with new judging. | Bluebird for silver or better |

**Finding the dry dock.** Take the right turn after Double shift and swing left into the sunken channel. Find the star east of the sheds and finish a full score run, or complete Dock patrol. This unlocks a direct start at the hidden ramp. Try **Snake run** for a different test. A clean 18 metres requires a steering correction against the drift.

Each sponsor start gives 15 seconds with a retry at the same spot. The full score run also signs completed lines. Routes and cups have their own records. They leave solo scores, ghosts and sponsor checklists alone. Each cup heat is worth 100 points including up to 15 for clean riding. Bronze takes 135, silver 193 and gold 247 out of 300. The game saves each completed heat separately for each sport. Reopening a cup resumes at the next heat. An unfinished heat restarts.

### Implementation and evidence

- The [research and asset register](BOARD-RESEARCH.md) lists inspected source revisions, the MIT adaptation, CC0 conversions and original artwork. The new map is authored in `boards/breakwater.mjs`. Rendering lives in `boards/harbour.mjs`, `boards/terrain.mjs` and the Classic 2D projection in `boards/town.mjs`. The renderer and simulation share ground height, rail paths, building footprints and street traffic positions.
- Breakwater adds slope acceleration, speed loss in tight turns, balance drift with distance, a two-way curved rail with open ends, ledges, traffic collisions and landing checks at marked spots. The previous park simulations retain their scoring. Both textured skaters use a planted push foot, knee compression, foot separation during flips, balance reactions and a loose board during wipeouts. Wheels rotate with distance. The 3D camera lifts over terrain and eases back down. WebGL and the software renderer share material slots through 23. Rebuild the Wasm binary whenever the shared layout changes.
- Keep course IDs 0–17, all original goal bits and kit indices 0–12 stable. Breakwater is course 18, map 13. `boards/circuit.mjs` validates the additive `circuit.v = 1` section of `1v1.boards.1` for sponsor bits, discovery, daily progress, route times and splits, spot times, cup marks and cup bests. Keep the three route IDs and ten spot IDs stable. A malformed extension falls back to defaults without dropping legacy progress. The Classic game keeps `frostline-v1`.
- Compared the parent [c6be808](https://github.com/sqaz2/1v1-nz/commit/c6be808a2fffd4c8099f9bf7a2c48065b489293b) against 76 public files before editing. Four input patterns across all 18 former courses gave identical finish snapshots, ghost traces and decoded challenges over 502,494 ticks and 62,835 sampled states. To repeat, run `node tools/boards/compare-replays.mjs ../previous-release` against a trusted checkout of the parent.
- All 35 board tests passed, including 18 previous profile selections, ordinary input for all ten spots and all three routes, gold on both cups, a reload after each heat, moving traffic, save limits and 3D buffer bounds. Build and type checking passed. The arcade-wide suite had one existing Bomberman hot-takeover failure at `tests/bomberman-live.mjs:36` on the parent and this release.
- Chromium 158 tested touch layouts at 320 × 568, 412 × 867 and 890 × 412 with WebGL 2 via SwiftShader and WebGL disabled. Checks included a two-thumb cancellation, rotation, graphics changes and re-entry. The 60.4-second gameplay recording uses stepped browser frames and the game's effects. Dock patrol finished in 26.40 seconds. The closing comparison repeats the same Trestle Bowls inputs on both releases. This is replay evidence. Physical phone frame times, sustained temperature and human difficulty still need measuring.

### Production verification

Cloudflare Pages published [8761589](https://github.com/sqaz2/1v1-nz/commit/8761589c5dcb917947254e860eefbe6560bd5882) to 1v1.nz. All 86 checked public files matched the GitHub tree. A touch run on the public site cleared Shop drop in 3.30 seconds, launched the Summit Cup and reached Frostline Classic. The downloaded production files reproduced the 26.40-second Dock patrol run.

Keep preload URLs in the two HTML entries rooted at `/boards/`. On production, the response Link header resolves relative URLs against the game URL before the browser reads the HTML base element. During the first check that requested the arcade HTML fallback for both covers. Verify the actual response header as well as the rendered game after deployment.

### Milestone 5 · Original brief

1. Compare the current main revision to production before editing. Record the same inputs in both builds. Keep the freedom and replay value of PS2-era skate games as a benchmark. Compare rider silhouettes, surface detail and lighting with Swatter Fly. Use original work and assets cleared for commercial redistribution.
2. Give the waterfront more varied routes. Start with an accessible ferry terminal interior, a rooftop descent that reconnects to the promenade and distinct sight lines at intersections. Add alternate approaches to existing gaps. Test navigation with first-time riders and check every camera collision along the new lines.
3. Improve the two skaters' foot contact at ledge height and the transition from a bail back to the deck. Give pedestrians varied destinations and room to step aside. Profile the full district on a physical Pixel 9 Pro and a midrange phone before raising the crowd budget. Check sustained performance in both orientations.
4. Expand the sponsor career with rival runs, qualifiers and a final that rewards multiple route choices. Follow with a dedicated new Frostline venue, winter clothing rigs and a mountain route challenge. Retain all 57 current goals, 20 kits, two cups, pinned routes, daily play, saved ghosts, original inputs and both Frostline URLs. Repeat the replay comparison, document licenses, capture real play, publish and verify.

## Milestone 3 · Concrete Circuit

Concrete Circuit brought the tour to **nine skate parks, nine snow events and 54 solo goals**. The previous six skate parks keep their original inputs and scoring. The three two-minute parks below introduce new terrain and moves. Open a link, choose **Score run** or **Free ride**, then try the line.

| Streetline park | First line | Skill to master |
| --- | --- | --- |
| [Trestle Bowls](https://1v1.nz/streetline/?course=15) · 15 | Take the first kicker under the railway. Hold the lower left as you land near the turquoise edge. | Countersteer to centre the balance dot, ride eight metres of coping, then tap the right side to jump out. |
| [Press Works](https://1v1.nz/streetline/?course=16) · 16 | Aim right of the central ramp for the rail through the press hall. | Brake near the top of a quarter pipe to stall. Steer on entry to change the stall. Jump out or let it roll back in. |
| [Storm Channel](https://1v1.nz/streetline/?course=17) · 17 | Transfer between the rail bed and the high decks under the bridges. | On a big jump, tap the right side twice in the air. Hold neutral, left or right for a varial kickflip, inward heel or 360 shove-it. |

Keyboard riders hold X for coping, tap X for style, brake with S and pop with Space. The same actions use X, LT and A on a controller. On touch, brake by swiping down and holding on the right. The first ride in Ross Plaza is still available. Select Mack or Jules in the 3D Streetline locker. The choice is stored independently of the kit. The snow rider is unchanged. Classic 2D approximates sculpted banks and bowls with a sampled ground mesh. Use either 3D renderer for terrain inspection.

### Source and artwork

- [GodotSkate by Eric Schubert](https://github.com/3deric/godot-skateboarding-game/tree/4fad39ecfb21e79ca4799b90e77ef6c1edfa7928) supplies the bowl mesh and rim paths from `Skategame/Assets/Debug/Bowlpark.glb`. The path-following implementation in `boards/lines.mjs` adapts the signed grind motion in `Skategame/Scripts/Player/Player_States/player_grind.gd` for our fixed tick. Retain the [MIT notice](../boards/GodotSkate-LICENSE.txt) with distributions. The rider, scenery, materials and the other two parks are separate from that import.
- The CC0 [Man in T-Shirt](https://grab3d.com/models/characters/man-in-t-shirt/) and [Hoodie Teen](https://grab3d.com/models/characters/hoodie-teen/) from Grab3D are packed into local textured rigs of about 16,200 triangles each. The joint solver and skateboard animation in `boards/skinner.mjs` run against the 24-joint rest pose. See [materials and artwork](../boards/materials/README.md) for the surfaces.
- `boards/venues.mjs` draws the bridges, freight train, lamps, printed walls, trestles and industrial roof. Ground, flight clearance, grinds and map outlines share the terrain or rail data. `boards/tour.mjs` owns landing, trick buffering, stalls and scoring. This release introduced shared texture identifiers through slot 21. Rebuild the Wasm binary with the C code.

The converted files are checked in. To regenerate from the source GLBs, use Python 3 for the bowl, Blender 4.3.2 and ImageMagick’s convert for each rider. Use the named models in the same order as the locker.

```sh
python3 tools/boards/bowl-import.py /path/to/Skategame/Assets/Debug/Bowlpark.glb boards/bowl-data.mjs
blender --background --python tools/boards/pack-rider.py -- /path/to/man.glb boards/crew/man
blender --background --python tools/boards/pack-rider.py -- /path/to/hoodie.glb boards/crew/hoodie
npm run test:boards
```

## Tour basics

| Game | First ride | Next skill | Long-term goal |
| --- | --- | --- | --- |
| [Frostline](https://1v1.nz/frostline/) | Boost through Pine Ridge | Carve a clean slalom or land a trick out of a grind | 27 goals and gold across nine mountain events |
| [Streetline](https://1v1.nz/streetline/) | Learn a kickflip in Ross Plaza | Link transfers in The Foundry, then take the outside stars on Lantern Pier | 33 goals and gold across eleven parks |
| [Frostline Classic](https://1v1.nz/frostline/classic/) | Resume the original tour | Original sliding controls | Existing six-course campaign |

A scored solo finish saves new goals even if the player missed their personal best. Practice, free ride and duels leave solo records alone. Glacier, Sunburn, Alpenglow and Neon reward sport-specific goals. Headliner still takes 45 goals across both sports. The locker shows the requirements before a kit is earned.

**Daily rival** offers one CPU challenge per sport each UTC day. The two riders alternate each tour cycle and use ordinary board inputs. Beat a rider once per sport per day for credit. Five wins in any combination unlock Nightshift. Rematches are unlimited. A run in progress keeps its start challenge through midnight.

**1v1 duel** starts a turn-based match. Rider 1 sets the target. Rider 2 chases the blue ghost and sees the gap. A solo finisher can also choose **Challenge a friend**. Use **Copy challenge link** to send a run to another device. The second player can send back their own run. There is no waiting room or simultaneous connection.

| Discipline | Win condition | Live difference |
| --- | --- | --- |
| Downhill | Lowest time to the displayed hundredth | Metres ahead or behind |
| Slalom | Most gates, then lower time | Gates |
| Park or street | Highest banked score, with equal scores tying | Points |

## Milestone 2 · Real-time 3D

Both games and the locker share a real-time animation pipeline. The three-dimensional course uses the same metres, obstacles and simulation ticks as the saved rides. Changing resolution or switching graphics does not change the inputs, physics or replay format. The existing canvas view is still available.

| Graphics choice | Behaviour |
| --- | --- |
| Auto | Adjust render resolution to measured frame intervals, leaving the HUD at screen resolution |
| Detail | Spend up to 2.2 million pixels per frame for close-ups and larger screens |
| Speed | Use about 315,000 pixels and a lighter shadow filter on the software path |
| Classic 2D | Use the previous Apex Tour canvas renderer with current progress and controls |

Open **Pause → Graphics** or **How to ride → Graphics**. The choice follows the player between sports on this browser. Frostline Classic remains an independent six-course game with its own save.

### Rendering and maintenance

- `boards/studio.mjs` controls camera tracking, weather, resolution and composition. `boards/athlete.mjs` handles the two boards, clipping of clothing layers, weight shifts, skate push, tricks and the locker. `boards/terrain.mjs` and `boards/district.mjs` draw venues from the gameplay definitions.
- `boards/mesh.mjs` writes interleaved vertices into fixed WebAssembly memory. The WebGL 2 path uses a depth texture for shadows. If hardware acceleration is unavailable, the software path in `tools/boards/raster.c` draws the same geometry and textures. Losing WebAssembly or a critical asset falls back to the previous canvas view. Both renderers use local assets. See [material credits](../boards/materials/README.md).
- Regenerate the checked-in rasterizer from the repository root with `sh tools/boards/build.sh` and Zig 0.14.1. Use `ZIG=/path/to/zig` to select a specific binary. No compiler or package install is needed at runtime.
- Run `npm run test:boards` after geometry, renderer or simulation changes. The checks include clipping, depth ordering, buffer limits across every course, joint positions, both ramp directions, bank-turn obstructions and saved graphics preferences.
- For visual QA, compare a Pine Ridge race, a Crown Falls grab, a Ross Plaza kickflip and a Lantern Pier transfer with WebGL 2 enabled and disabled. Test a bank turn next to a shop, the rotating locker, pause and quality changes in portrait and landscape. Verify full runs on physical phones before claiming a device frame rate.

## Working agreements

- Keep left-thumb steering relative to the start of a drag. Preserve each finger's role when it crosses the centre line. Test a steer and a trick together. The right thumb handles jump, boost, brake and aerial tricks. Keep Frostline's alternate sliding zones in **How to ride** and Pause.
- The simulations in `boards/tour.mjs` run at 90 ticks per second. Apply camera, resolution and rendering changes independently. The daily rider and shared runs use the same steering precision and rules as the player.
- Add courses through `sports.mjs` and `parks.mjs`. Keep course IDs, kit indices and the three goal bits per course stable. Add a successful route to `tests/boards-career.mjs` and test idle, active and daily runs before shipping.
- The shared browser profile uses `1v1.boards.1`. Keep `frostline-v1` separate for Classic. Personal ghosts are sampled positions. If storage fills, try saving progress without the ghosts. If that fails, warn that the session is temporary. There is no account sync.
- Challenge URLs carry a versioned input log in the fragment. `duel.mjs` reconstructs the finish locally and rejects invalid, incomplete or overlong runs. The limits are 27,000 ticks and 32,768 characters. Long URLs can be cut short by messaging apps. Use the release fixtures to detect changes to existing replays. Version incompatible simulation or scoring changes before accepting new links.
- Treat these as friendly matches. The client controls its clock and can generate input. Public ranking would need server-side validation, replay compatibility, rate limits and abuse handling.
- Keep the board assets under `boards/`. The font notices are in `boards/type/`. Record the source and commercial permissions for any additional artwork or audio before release.

## Release checks

From the repository root, use Node 22 or newer for the board tests. Serve the entire repository from the web root so the shared `/boards/` URLs resolve.

```sh
npm run test:boards
python3 -m http.server 8080 --bind 127.0.0.1
```

1. Open both routes from the arcade. Verify legibility at 320 × 568, 412 × 867 and 890 × 412. Check a physical touch device, keyboard and controller separately. Record the device, browser and build with each observation.
2. Finish a race, a gate run and a score session. Pause during a turn, rotate the phone and resume. Try a two-thumb manoeuvre and a cancelled gesture. Confirm no stuck input. Check sound, reduce motion and focus loss.
3. Beat one goal, refresh and switch sports. Confirm the correct kit, last course and ghost. Check the original campaign and verify that a practice run cannot overwrite a record.
4. Pass a device, open a copied challenge in a separate browser, retry, then try a truncated link. Check a daily win and repeat it. The second win on that sport and date should award no extra credit.
5. Run the wider build, type check and test suite. Compare unrelated failures with the parent revision. Keep unrelated generated changes out of the release.
6. Production follows the GitHub main branch on Cloudflare Pages. Match the production commit to the release, then launch both games and Classic from the public site. For a blocking regression, revert the board release as a unit while preserving both browser save keys.

## Next milestones and evidence

| Priority | Experiment | Decision rule |
| --- | --- | --- |
| 1 · First ride | Watch five new players try a boost, a kickflip and a retry on their own phones | If fewer than four can perform each action without coaching, fix the prompt or input before adding courses |
| 2 · Performance | Measure a full run on a midrange Android phone and iPhone, then repeat ten times | Target a 95th percentile frame time under 33 ms, no missed inputs and stable memory after warmup |
| 3 · Rivalry | Observe five pairs exchanging a run and a rematch across devices | If a link is truncated or a pair cannot send a result back, prioritize short, expiring challenge codes |
| 4 · Replay value | Run a seven-day playtest, ask which lines players repeated, and count voluntary returns and rematches with consent | Expand the most replayed discipline and address the most common reason for quitting before planning paid cosmetics |

These are proposed playtest targets. No analytics service, payment flow or live board-game room is part of this release.
