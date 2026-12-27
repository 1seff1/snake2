# snake

The classic Snake game in plain JavaScript on a canvas. No libraries, no build step.

![Level 4: the snake moves along the top wall, above a heart built from bricks](docs/level4.png)

I wrote the first version in 2016 and cleaned it up in 2025.

## Play

Clone the repo and open `snake.html` in a browser. You don't need a server. Click *Play* and pick a direction to start.

- Steer with the arrow keys, the buttons below the board, or by swiping on the board.
- Press P or *Pause* to take a break. The game also pauses when you switch to another tab.
- Eat all the dots. Each one is worth 10 points and makes the snake longer.
- Then the door in the top wall opens. Go through it to reach the next level.
- Don't hit a wall, the closed door or yourself.

There are four levels.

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

The "Create a Level" page is only a placeholder so far.

## License

[MIT](LICENSE)
