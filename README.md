# hollowmere

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/valen-build/hollowmere/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/valen-build/hollowmere/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Hollowmere** is an original lakeside fishing game for desktop browsers. It's plain canvas and ES modules, with no library, no asset files and no network. You fish a season on a small lake from first light to dark. There are four spots (Old Pier, Reed Shallows, Sunken Wood and the boat-only Deep Basin), a clock that runs through dawn, day, dusk and night, daily weather, and twelve species that each keep their own hours, depths, spots and favourite lures.

![Dusk at the Reed Shallows: a Marsh Pike clears the water on the line](screenshots/1-cover.jpg)

- **Cast.** Hold to charge and release to throw. The rod sets how far you reach, and the lure sets the depth you fish: a worm under a float, a spinner, a cork frog on the surface, a jig on the bottom, or a glow squid for the night fish.
- **Read the float.** A nibble dips it and a bite plunges it under. Strike on the plunge, inside the rod's hook window. Strike on a nibble and the fish spooks; wait too long and it steals the bait.
- **Play the fish.** Every fish runs, dives, shakes its head, leaps and tires, and the gauge shows its mood, the line tension and its stamina. Reel when it tires and give line when it runs or leaps. Tension past the line's strength snaps it, slack lets the fish throw the hook, and a catfish diving into the drowned wood will wrap you round a branch.
- **Count the catch.** Every fish is weighed, measured on the board and priced. The day's log keeps the running worth, and at dusk the market settles the day: sales, bait, the best fish and a forecast for tomorrow.
- **Kit out.** Spend the coins at the tackle shop on longer rods, stronger lines and new lures, a bigger creel, a storm lantern for night fishing, and a rowboat permit for the Deep Basin, where the Ghost Sturgeon lives. The almanac records every species you've landed.

**Controls:** left mouse button or Space (hold to cast or reel, tap to strike), R to reel a cast back in, 1 to 5 to pick a lure, M for the lake map, J for the almanac, E to end the day, P to pause. The season is saved in the browser.

The game is `game/`. `game/src/world/` holds the rules (clock, weather, species, spots, gear, the fish school, the fight, the day's log and the shop), `game/src/render/` draws them, and `game/src/app.js` moves between the screens. `main.ts` hands the game in for make.fun. The two tools under `tools/` drive headless Chrome: `take-shots.mjs` renders the screenshots from the staged scenes in `game/src/shots.js`, and `playtest.mjs` plays a real day with mouse and key events (cast, strike, fight, land, market, shop, day two).

## Run it

```sh
node serve.ts    # then open http://localhost:8080 in desktop Chrome
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=r8ja31m7&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
