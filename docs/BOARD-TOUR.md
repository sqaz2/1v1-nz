# Frostline and Streetline

Apex Tour brings two games to [1v1.nz](https://1v1.nz/). The goal is for a player to finish a run in a spare minute, see exactly where they lost time or points and want to try a different line. Friends can race on one device or send runs to each other.

## Milestone 1 · Two complete tours

| Game | First ride | Next skill | Long-term goal |
| --- | --- | --- | --- |
| [Frostline](https://1v1.nz/frostline/) | Boost through Pine Ridge | Carve a clean slalom or land a trick out of a grind | 27 goals and gold across nine mountain events |
| [Streetline](https://1v1.nz/streetline/) | Learn a kickflip in Ross Plaza | Link transfers in The Foundry, then take the outside stars on Lantern Pier | 18 goals and gold across six parks |
| [Frostline Classic](https://1v1.nz/frostline/classic/) | Resume the original tour | Original sliding controls | Existing six-course campaign |

A scored solo finish saves new goals even if the player missed their personal best. Practice, free ride and duels leave solo records alone. Glacier, Sunburn, Alpenglow and Neon reward sport-specific goals. Headliner takes all 45. The locker shows the requirements before a kit is earned.

**Daily rival** offers one CPU challenge per sport each UTC day. The two riders alternate each tour cycle and use ordinary board inputs. Beat a rider once per sport per day for credit. Five wins in any combination unlock Nightshift. Rematches are unlimited. A run in progress keeps its start challenge through midnight.

**1v1 duel** starts a turn-based match. Rider 1 sets the target. Rider 2 chases the blue ghost and sees the gap. A solo finisher can also choose **Challenge a friend**. Use **Copy challenge link** to send a run to another device. The second player can send back their own run. There is no waiting room or simultaneous connection.

| Discipline | Win condition | Live difference |
| --- | --- | --- |
| Downhill | Lowest time to the displayed hundredth | Metres ahead or behind |
| Slalom | Most gates, then lower time | Gates |
| Park or street | Highest banked score, with equal scores tying | Points |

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
