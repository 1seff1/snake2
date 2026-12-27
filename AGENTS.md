# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Copilot, Cursor and others) working in this repo. Humans: see `README.md`.

## What this is

A Snake game in plain JavaScript on a canvas, with ten levels. It is a personal side project. The repo is public, and GitHub Pages serves the `main` branch at <https://1seff1.github.io/snake2/>, so a push to `main` updates the live game.

```
index.html         the page: board, on-screen buttons, sprites as hidden <img> tags
style.css          styles
game/snake.js      the whole game, levels at the end
assets/            sprites (PNG)
docs/              README animation
```

## How it works

Everything is in `game/snake.js`, as a classic script without modules, so it runs from `file://`.

- `Logic` is the state machine: `INIT`, `LOAD_LEVEL`, `RUNNING`, `GAME_OVER`, `WON`. `initGame()` stops the old game and creates a new `Logic`. It runs when the page loads and when the player clicks *New game*. `run()` is called by `requestAnimationFrame` and updates the game in fixed steps (`STEP`), so the speed (`SPEED`, in tiles per second) is the same on every device.
- `Level` holds the tiles in `actors`, a flat array with the index `y * width + x`. The snake is not in that array. It is a linked list from `head` to `tail` through `before`, and `next` points back towards the head.
- `Snake.update` moves the head one whole tile at a time. Then every part takes the index of the part in front of it, and `checkCollision` runs.
- `Snake.turn` stores up to two turns. Each new tile uses one of them, so quick key presses cannot reverse the snake.
- `EventManager` queues `eatDot`, `dead` and `win`. `Level` and `Logic` listen to them.
- `Renderer` draws the tiles, then the snake. Sprites with several frames are strips, and `stride` or `animation` picks the frame.
- `Logic.show` draws the board, the message from `getMessage()` and the status line. A paused game is `RUNNING` without an `updateHandle`.
- Keys, on-screen buttons and swipes all end in `Logic.turn`. `initControls` connects the buttons and the swipes once per page.
- The snake waits at the start of each level until the player picks a direction.

A level is an array of strings with the same length. `h` must come before `t` when you read from the top left, because the tail is attached to the head. The canvas has room for 31 × 31 tiles.

A level is playable when the snake can reach every dot and the door, and when every passage is at least three tiles wide, so a snake of 12 tiles can turn around.

## Check a change

There are no tests and no build. Check the syntax, then play in a browser:

```sh
node --check game/snake.js
```

Play at least one level to the end, and test what you changed with the keyboard, the on-screen buttons and by swiping.

## Rules

- No libraries, bundler, npm or CDN links.
- Styles go in `style.css`, not in `style` attributes. The colours follow the sprites.
- Keep the original sprites and the first four levels, unless the owner asks for a change.
- Look at `git status` first. Don't overwrite uncommitted work or commit it with your own changes.
- Update `README.md` when controls, levels or features change.
- Plain English, short sentences, no marketing words.

## Commits

- Imperative subject line, 72 characters or less, no prefix.
- Commit or push only when asked.
