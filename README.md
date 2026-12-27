# snake

The classic Snake game in plain JavaScript on a canvas. No libraries, no build step.

[![The snake eats all the dots around a heart built from bricks and leaves through the door](docs/snake.gif)](https://1seff1.github.io/snake2/)

**[Play it in your browser](https://1seff1.github.io/snake2/)**. It works on phones too.

I wrote the first version in 2016 and cleaned it up in 2025. In 2026 I reworked it, with bug fixes, six more levels, touch control and a new look.

## Play

Open the [online version](https://1seff1.github.io/snake2/), or clone the repo and open `index.html`. You don't need a server. Pick a direction to start.

- Steer with the arrow keys, the buttons below the board, or by swiping on the board.
- Press P or *Pause* to take a break. The game also pauses when you switch to another tab.
- Eat all the dots. Each one is worth 10 points and makes the snake longer.
- Then the door in the top wall opens. Go through it to reach the next level.
- Don't hit a wall, the closed door or yourself.

There are ten levels. They start with an empty room and end in a spiral.

## Make your own level

Levels are text at the end of `game/snake.js`. Each character is one tile:

| Character | Tile |
|---|---|
| `#` | Wall |
| `o` | Dot |
| `d` | Door |
| `h` | Head of the snake |
| `t` | Tail of the snake, next to the head |
| space | Free |

Add the new level to `levelDefinitions` in the `Logic` class.

## License

[MIT](LICENSE)
