# lanternfall-isle

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/moo6496/lanternfall-isle/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/moo6496/lanternfall-isle/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Lanternfall Isle — 1 dog, 1 glider, 1 boat, 4 islands, 7 beacons to light before dawn.**
An original 3D open-world browser game (Three.js, vendored; plays offline, no downloads).
You are Goudan, a small Chinese rural dog with a lantern collar: run the lantern-post
route through the village, glide off the cliffs on cloth wings, sail the little boat to
3 islets, talk to the villagers and light all **7 beacon towers** through a full
day-night cycle — golden dusk, fireflies, drifting sky lanterns, deep night, dawn.
The atlas map (M) shows all 4 islands, the dashed quest route and every beacon;
a pillar of light marks your current objective across the world.

Controls: WASD run, mouse drag look, wheel zoom, Space jump / hold to glide,
Shift sprint, E talk / light / sail / land, M atlas map, N mute. Touch controls on mobile.
All sound is synthesized with WebAudio — chimes, barks, splashes.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` in desktop Chrome. Hand-in check:
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
