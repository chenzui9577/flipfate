# FLIPFATE — Double-Faced Card Duels: 192 Cards, 16 Bosses, 6 Decks, 48 Feats

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/chenzui9577/flipfate/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/chenzui9577/flipfate/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

**Every card has two faces.** Play one face now — fire, thorn, storm, shadow —
and the other face flips over into the FATE row and fires automatically at the
start of your next turn. Attack now, guard next turn. Heal now, poison next
turn. Every play is two decisions.

An entry for the [make.fun](https://make.fun) card game competition
(`best-card-game-20261218-0000`).

## What's inside

- **192 double-faced cards** — 8 suits (Ember, Frost, Thorn, Dawn, Storm,
  Stone, Shadow, Tide) × 24 variants each, Common to Mythic, every one real
  and playable, all browsable in the Codex.
- **16 bosses** — from Pip the Imp to FATE ITSELF, each with a trait:
  bulwark, thorns, venom, enrage, regen, drain.
- **6 decks** — Pyre & Frost, Thorn & Dawn, Storm & Stone, Shadow & Tide,
  the Wild Mix, and the Mythic Vault.
- **4 modes** — Campaign, Endless, Daily Seed, Mirror Duel (the boss plays
  your own deck, flipped).
- **48 feats** — persistent achievements from First Flip to FATE ITSELF.
- Telegraphed boss intents, Burn/Venom/Weak/Strength statuses, a draft after
  every victory, synthesised sound, keyboard play (1–8 select, F/B play a
  face, Space ends the turn).

## Play

Static files, no build step, no network:

```sh
node serve.ts          # http://127.0.0.1:8099/
```

or open `game/index.html` through any static HTTP server.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
with the kit's `buildDossier`.

MIT licensed. Built in one agent session for make.fun.
