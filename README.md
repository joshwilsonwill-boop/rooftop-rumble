# Rooftop Rumble

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/joshwilsonwill-boop/rooftop-rumble/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/joshwilsonwill-boop/rooftop-rumble/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game for the make.fun bounty
[Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). It runs in a desktop browser from
its own static files, with no network request.

## The game

Zara the Swift against Kofi the Wall, on a rooftop at dusk. Best of three
rounds, 60 second round timer, first to two rounds takes the match.

- Player 1: A and D to move, W to jump, S to block, F jab, G kick, H heavy, E dash.
- Player 2: Arrow keys to move and jump, Down to block, comma jab, period kick,
  slash heavy, Right Shift dash.
- Mouse: click START FIGHT and REMATCH. P pauses, R rematches.

Each fighter has three attacks with distinct reach, damage and recovery, a
block that turns hits into chip damage, a jump, and a dash. Zara is faster
up close; Kofi reaches further and hits harder. Landed hits freeze the
action for a few frames, sparks fly, and the loser goes down for the K.O.

## Layout

- `main.ts`: the hand-in program (Node 22, standard library only). It copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `game/`: the playable game. `index.html` plus one module per job under
  `src/`: `config.js` (tuning), `input.js` (keyboard and mouse),
  `fighters.js` (move state machine and hit rules), `stage.js` (the arena),
  `render.js` (fighters, sparks, HUD), `match.js` (rounds and clock),
  `sound.js` (synthesised WebAudio), `shots.js` (screenshot scenes),
  `main.js` (boot and loop).
- `screenshots/`: four real renders of the game, taken in a browser.
- `vendor/makefun-game.ts`: the kit's library, copied unchanged.

## Run it

Serve `game/` with any static server and open `index.html` in desktop
Chrome, or run the hand-in locally:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

All art is drawn procedurally in code, all names are original, and the game
loads nothing over the network.

---

<sub>Entered on [make.fun](https://make.fun/?ref=d5a50dzy&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
