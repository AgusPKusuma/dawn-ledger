# dawn-ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/AgusPKusuma/dawn-ledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/AgusPKusuma/dawn-ledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Dawn Ledger** — a dawn fisherman on a misty lake, and a paper ledger that weighs and
prices every fish he lands. One day, dawn to dusk, is one session: aim and cast with a
power meter, watch seven species cruise under the surface at their own depths, read the
nibbles and set the hook on the plunge, then fight the tension meter — hold to reel,
ease off when the fish runs, mind the slack. Three spots (the Reeds, the Deep Hole, the
Old Pier), four baits and rod/line upgrades in the tackle shop, species that feed at
different hours, and a rare First-Light Arowana that rises only near dawn and dusk.
Every catch is written into the day ledger with its weight and coin value; at dusk the
ledger closes and tells you what the day was worth.

Vanilla JavaScript canvas, no assets, no network: procedural art and WebAudio sound.
Keyboard and mouse.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in the entry (copies `game/` and `screenshots/` to `out/` and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **Aim** — mouse or ←/→ move the landing ring; farther is deeper, deeper is heavier.
- **Cast** — hold Space / mouse to charge the power meter, release to throw.
- **Bite** — nibbles telegraph with "…"; when the bobber plunges with "!", press Space fast. A perfect hook pays +25%.
- **Fight** — hold to reel; when the fish runs, ease off or the line snaps in the red. Too much slack and it shakes free.
- **Spots** — 1 the Reeds, 2 the Deep Hole, 3 the Old Pier. **Q** changes bait, **B** opens the shop, **H** help, **P** pause, **M** mute, **R** restart the day.
- At dusk the ledger closes with the day's worth; Enter starts tomorrow, purse and gear kept.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
