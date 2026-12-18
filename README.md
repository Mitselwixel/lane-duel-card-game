# Emberfall Duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Mitselwixel/lane-duel-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Mitselwixel/lane-duel-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Built for the [make.fun "Make the best card game" bounty](https://make.fun/bounty/best-card-game-20261218-0000).

A three-lane card duel for desktop browsers. You are the Ember Knight;
across the table sits the Ashen Rival. Command the four elements — Ember,
Tide, Grove and Storm — hold your lanes, break theirs, and reduce the Rival
to 0 life before your own banners burn.

Everything is original: names, cards, art (inline SVG scenery seeded per
card) and sound (synthesized with WebAudio — there are no audio or image
assets and no network requests).

## How to play

- You and the Rival each defend **three lanes**. Play a unit into an empty
  lane on your side; it faces the unit across from it.
- **Energy** refills each turn and grows by 1 (up to 10). Cards cost energy.
  You draw a card at the start of your turn; hands hold at most 7.
- Units **rest** the turn they are played (marked `z`) unless they have Rush.
- Press **End Turn** and every ready unit you control attacks: the opposing
  unit if there is one (which strikes back), otherwise the enemy hero
  directly. Then the Rival plays its cards and attacks the same way.
- If a deck runs dry, each draw instead deals escalating **fatigue** damage,
  so every duel ends.
- Three difficulties — **Squire**, **Knight**, **Warlord** — change the
  Rival's life total, deck and how sharply it plays. The Rival weighs clean
  trades, lane blocking, open-lane face damage and when to hold its tactics.
  Your wins, losses and win streak persist between visits.

### Keywords

| Keyword | Meaning |
| --- | --- |
| **Aegis** | Ignores the first damage it takes. |
| **Pierce** | Excess damage spills onto the enemy hero. |
| **Venom** | Destroys any unit it damages. |
| **Drain** | Heals your hero for damage dealt. |
| **Splash** | Also deals 1 to neighbouring lanes. |
| **Rush** | Attacks the turn it is played. |

The 29-card pool mixes 21 units and 8 tactics (direct damage, healing,
buffs, board-wide wildfire, a ready-your-army tailwind…) across the four
elements, each with its own flavour: Ember burns and pierces, Tide draws and
wards, Grove grows and poisons, Storm rushes and splashes.

## Controls

- **Mouse:** click a card, then a glowing lane. Click the card again to
  cancel; click a selected no-target tactic again to cast it.
- **Keyboard:** `1`–`7` select a card, `Q`/`W`/`E` choose lane I/II/III,
  `Space` end turn, `H` help, `M` mute, `Esc` cancel selection,
  `Enter` start / duel again.

Playable cards glow gold; the selected card and its legal lanes glow teal
(red for enemy targets).

## Run it

The game is static files under `game/` with no build step:

```sh
bun serve.ts            # then open http://localhost:4173/
# …or any static server, e.g.:
python3 -m http.server -d game 8000
```

`main.ts` is the make.fun hand-in: it copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` using the kit's
`vendor/makefun-game.ts`.

## Deterministic states

- `?seed=N` — seeded shuffle/draws for reproducible duels.
- `?shot=title|play|combat|win|loss` — fixed showcase states used for the
  screenshots in `screenshots/` (see `shots.json`).

## Layout

```
game/index.html     table, title, help and end screens
game/style.css      felt table, cards, animations
game/src/cards.js  elements, keywords, 29-card pool, deck recipes
game/src/audio.js  WebAudio-synthesized sound effects
game/src/main.js   engine, rendering, combat, the Rival AI, input
main.ts             make.fun hand-in (copies game/ + screenshots/, dossier)
serve.ts            tiny local static server (bun)
screenshots/        real renders of the game (cover first)
```

MIT licensed — see `LICENSE`.
