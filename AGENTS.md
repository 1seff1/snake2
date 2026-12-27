# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Copilot, Cursor and others) working in this repo. Humans: see `README.md`.

## What this is

A Snake game in plain JavaScript on a canvas, with four levels. It is a personal side project.

```
snake.html         start page with the menu
game/game.html     board, on-screen buttons, sprites as hidden <img> tags
game/snake.js      the whole game, levels at the end
editor/            level editor, only an empty placeholder
assets/            sprites (PNG)
docs/              README image
```

## How it works

Everything is in `game/snake.js`, as a classic script without modules, so it runs from `file://`.

- `Logic` is the state machine: `INIT`, `LOAD_LEVEL`, `RUNNING`, `GAME_OVER`. `initGame()` creates it when the player clicks *Start*, and a `setInterval` calls `run()`.
- `Level` holds the tiles in `actors`, a flat array with the index `y * width + x`. The snake is not in that array. It is a linked list from `head` to `tail` through `before`, and `next` points back towards the head.
- `Snake.update` moves the head in fractions of a tile. When the rounded position reaches a new tile, every part takes the index of the part in front of it, and then `checkCollision` runs.
- `EventManager` queues `eatDot`, `dead` and `win`. `Level` and `Logic` listen to them.
- `Renderer` draws the tiles, then the snake. Sprites with several frames are strips, and `stride` or `animation` picks the frame.
- The on-screen buttons send artificial `keydown` events, so there is one input path.

A level is an array of strings with the same length. `h` must come before `t` when you read from the top left, because the tail is attached to the head. `Snake.grow` uses the level height as the row length, so levels must be square.

## Known bugs

- *Start* clicked twice runs two games at once. The first timer is never stopped.
- *Resume* during play starts a second timer, so the game runs twice as fast.
- `Logic.controller` handles every key: other keys stop the snake, and browser keys such as F5 and Tab are blocked.
- Two quick turns within one tile can send the snake back into itself, which ends the game.
- The speed is a fixed step per timer tick, not based on elapsed time, so it depends on the browser's timer.
- After the last level or a collision, the game stops without a message.
- "Back to home" in `game/game.html` and `editor/editor.html` points to `index.html`, which does not exist. The start page is `snake.html`.

Remove a bug from this list in the commit that fixes it.

## Check a change

There are no tests and no build. Check the syntax, then play in a browser:

```sh
node --check game/snake.js
```

Play at least one level to the end, and test what you changed with the keyboard and with the on-screen buttons.

## Rules

- No libraries, bundler, npm or CDN links.
- Keep the original sprites and the four levels, unless the owner asks for a change.
- Look at `git status` first. Don't overwrite uncommitted work or commit it with your own changes.
- Update `README.md` when controls, levels or features change.
- Plain English, short sentences, no marketing words.

## Commits

- Imperative subject line, 72 characters or less, no prefix.
- Commit or push only when asked.
