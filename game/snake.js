const TILE_WIDTH = 14;
const TILE_HEIGHT = 14;
const STEP = 1000.0 / 60.0;     // game time per update, in ms
const MAX_ELAPSED = 100;        // longest gap to catch up on, e.g. after switching tabs
const SPEED = 15;               // tiles per second
const ANIMATION_TIME = 360;     // ms per frame of the body animation
const FONT = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace'; // as in style.css
const SWIPE_DISTANCE = 24;      // px a finger has to move for a turn

// Actors ----------------------------------------------------------------------
class Actor {
    constructor(type, x, y) {
        this.type = type;
        this.x = x;
        this.y = y;
    }
    update(elapsedTime) { }
};
class Door extends Actor {
    constructor(type, x, y) {
        super(type, x, y);
        this.open = false;
        this.stride = 0;
        this.width = 14;
        this.height = this.width;
        this.offsetX = 0;
        this.offsetY = 0;
    }
    update(elapsedTime) {
        if (this.open)
            this.stride = 1;
    }
};
class Wall extends Actor {
    constructor(type, x, y) {
        super(type, x, y);
        this.width = 14;
        this.height = this.width;
        this.offsetX = 0;
        this.offsetY = 0;
        this.stride = 0;
    }
};
class Dot extends Actor {
    constructor(type, x, y) {
        super(type, x, y);
        this.width = 8;
        this.height = this.width;
        this.offsetX = (TILE_WIDTH - this.width) / 2;
        this.offsetY = (TILE_HEIGHT - this.height) / 2;
        this.angle = 0;
        this.stride = 0;
    }
    update(elapsedTime) {
        let centerX = (TILE_WIDTH / 2);
        let centerY = (TILE_HEIGHT / 2);

        this.angle += elapsedTime / 6;

        centerX += Math.cos(this.angle * 0.0174533);
        centerY += Math.sin(this.angle * 0.0174533);

        this.offsetX = centerX - (this.width / 2);
        this.offsetY = centerY - (this.height / 2);
    }
};
class Snake extends Actor {
    constructor(type, x, y) {
        super(type, x, y);
        this.width = 12;
        this.height = 14;
        this.offsetX = (TILE_WIDTH - this.width) / 2;
        this.offsetY = (TILE_HEIGHT - this.height) / 2;
        this.direction = "";
        this.turns = [];
        this.progress = 0;
        this.next = null;
        this.before = null;
        this.index = -1;
        this.stride = 0;
    }
    append(body) {
        let tail = this;

        while (tail.before) {
            tail = tail.before;
        }

        tail.before = body;
        body.next = tail;
    }
    // Adds a body part in front of the tail. The tail goes back to the tile it has just left.
    grow(tail, body, previousTailIndex) {
        body.index = tail.index;
        body.next = tail.next;
        body.before = tail;
        tail.next = body;
        body.next.before = body;
        tail.index = previousTailIndex;

        return tail;
    }
    // Remembers a turn for the next tile. Two turns can wait, so quick key presses are not lost.
    turn(direction) {
        const opposite = { u: "d", d: "u", l: "r", r: "l" };
        const last = this.turns.length ? this.turns[this.turns.length - 1] : this.direction;

        if (direction === last || direction === opposite[last] || this.turns.length >= 2)
            return;

        this.turns.push(direction);
    }
    // Returns true when the head has moved to the next tile.
    update(elapsedTime) {
        if (!this.direction) {
            if (!this.turns.length)
                return false;
            this.progress = 1; // the first move starts at once
        } else {
            this.progress += elapsedTime * SPEED / 1000.0;
        }

        if (this.progress < 1)
            return false;

        this.progress -= 1;

        if (this.turns.length)
            this.direction = this.turns.shift();

        switch (this.direction) {
            case "u":
                this.y--;
                break;
            case "l":
                this.x--;
                break;
            case "r":
                this.x++;
                break;
            case "d":
                this.y++;
                break;
        }
        return true;
    }
    updateIndices(tail) {
        while (tail.next) {
            tail.index = tail.next.index;
            tail = tail.next;
        }
    }
};
class ActorFactory {
    constructor() {
        this.actorMap = new Map();

        // register actors
        this.actorMap.set("#", Wall);
        this.actorMap.set("o", Dot);
        this.actorMap.set("h", Snake);
        this.actorMap.set("t", Snake);
        this.actorMap.set("*", Snake);
        this.actorMap.set("d", Door);
    }

    createActor(type, x, y) {
        let actorDef = this.actorMap.get(type);

        if (!actorDef) {
            return null;
        }
        return new actorDef(type, x, y);
    }
};
//------------------------------------------------------------------------------


// Levels ----------------------------------------------------------------------
class Level {
    constructor(eventManager, width, height) {
        this.width = width;
        this.height = height;
        this.actors = [];
        this.head = null;
        this.tail = null;
        this.previousTailIndex = -1;
        this.eventManager = eventManager;
        this.numberOfDots = 0;

        // register listeners
        this.eventManager.addListener(new Listener("eatDot", this.dotEaten.bind(this)));
        this.eventManager.addListener(new Listener("dead", this.dead.bind(this)));
    }
    addActor(actor) {
        if (!actor) {
            this.actors.push(null);
        } else {
            if (actor instanceof Snake) {
                this.actors.push(null);
                if (actor.type === "h") {
                    this.head = actor;
                } else {
                    this.head.append(actor);

                    if (actor.type === "t")
                        this.tail = actor;
                }
                actor.index = this.actors.length - 1;
            } else {
                this.actors.push(actor);

                if (actor.type === "o")
                    this.numberOfDots++;
            }
        }
    }
    setActor(actor, index) {
        if (index < 0 || index >= this.actors.length)
            return;

        this.actors[index] = actor;
    }
    update(elapsedTime) {
        for (let i = 0; i < this.actors.length; i++) {
            let actor = this.actors[i];

            if (actor) {
                if (this.numberOfDots === 0 && actor.type === "d")
                    actor.open = true;

                actor.update(elapsedTime);
            }
        }

        let head = this.head;
        if (head && head.update(elapsedTime)) {
            this.previousTailIndex = this.tail.index;
            head.updateIndices(this.tail);
            head.index = head.y * this.width + head.x;
            this.checkCollision(head.index);
        }
    }
    dead(data) {
        this.head.type = "dead";
    }
    dotEaten(data) {
        this.setActor(null, data.index);
        this.numberOfDots--;
    }
    checkCollision(index) {
        let hasBittenItself = false;
        let before = this.head.before;

        while (before) {
            if (this.head.index === before.index && !hasBittenItself) {
                let data = { index: this.head.index };
                this.eventManager.queueEvent(new Event("dead", data));
                hasBittenItself = true;
            }
            before = before.before;
        }

        if (hasBittenItself)
            return;

        let a = this.actors[index];

        if (!a)
            return;

        let data = null;

        if (a.type === "o") {
            data = { "index": index, "points": 10 };
            this.eventManager.queueEvent(new Event("eatDot", data));
        } else if (a.type === "#") {
            data = { "index": index };
            this.eventManager.queueEvent(new Event("dead", data));
        } else if (a.type === "d") {
            if (!a.open) {
                data = { "index": index };
                this.eventManager.queueEvent(new Event("dead", data));
            } else {
                this.eventManager.queueEvent(new Event("win", {}));
            }
        }
    }
};
//------------------------------------------------------------------------------


// Event Manager ---------------------------------------------------------------
class EventManager {
    constructor() {
        this.queue = [];
        this.listeners = new Map();
    }
    queueEvent(event) {
        this.queue.push(event);
    }
    getEvent() {
        return this.queue.shift();
    }
    addListener(listener) {
        let list = this.listeners.get(listener.eventType);

        if (!list) {
            list = [listener.callBack];
        } else {
            list.push(listener.callBack);
        }

        this.listeners.set(listener.eventType, list);
    }
    update(elapsedTime) {
        while (this.queue.length) {
            let event = this.getEvent();

            let listeners = this.listeners.get(event.type);

            if (!listeners)
                return;

            listeners.forEach(function (callBack) {
                callBack(event.data);
            });
        }
    }
};
class Event {
    constructor(type, data) {
        this.type = type;
        this.data = data;
    }
};
class Listener {
    constructor(eventType, callBack) {
        this.eventType = eventType;
        this.callBack = callBack;
    }
};
//------------------------------------------------------------------------------

// Renderer --------------------------------------------------------------------
class Renderer {
    constructor(tileWidth, tileHeight, level) {
        this.tileWidth = tileWidth;
        this.tileHeight = tileHeight;
        this.level = level;
        this.canvas = null;
        this.context = null;
        this.assets = new Map();
        this.second = 0;
        this.fps = 0;
        this.animation = 0;
        this.animationTime = 0;

        this.init();
    }
    init() {
        this.canvas = document.getElementById("board");
        this.context = this.canvas.getContext("2d");

        let wall = document.getElementById("wall");
        let dot = document.getElementById("dot");
        let snk = document.getElementById("snake");
        let dead = document.getElementById("dead");
        let body = document.getElementById("body");
        let tail = document.getElementById("tail");
        let door = document.getElementById("door");

        this.assets.set("#", wall);
        this.assets.set("o", dot);
        this.assets.set("h", snk);
        this.assets.set("t", tail);
        this.assets.set("*", body);
        this.assets.set("dead", dead);
        this.assets.set("d", door);

    }
    update(elapsedTime, message) {
        this.second += elapsedTime;
        this.animationTime += elapsedTime;

        if (this.animationTime >= ANIMATION_TIME) {
            this.animationTime %= ANIMATION_TIME;
            this.animation = (this.animation + 4) % 5; // the frames run backwards
        }

        this.draw(message);
        this.fps++;

        if (this.second >= 1000.0) {
            this.second %= 1000.0;
            document.getElementById("fps").textContent = "fps: " + this.fps;
            this.fps = 0;
        }
    }
    clearDisplay() {
        this.context.fillStyle = "#f0fff0";
        this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    draw(message) {
        this.clearDisplay();

        let actors = this.level.actors;
        let snake = this.level.head;
        let asset = null;
        let x = -1;
        let y = -1

        for (let i = 0; i < actors.length; i++) {
            const actor = actors[i];

            y = (Math.floor(i / this.level.width)) * this.tileHeight;
            x = (i % this.level.width) * this.tileWidth;

            if (actor) {
                asset = this.assets.get(actor.type);

                if (asset) {
                    y += actor.offsetY;
                    x += actor.offsetX;

                    let sx = actor.stride * actor.width;
                    this.context.drawImage(asset,
                        sx, 0, this.tileWidth, this.tileWidth, // clipping 
                        x, y, this.tileWidth, this.tileHeight); // size
                }
            }
        }
        do {
            asset = this.assets.get(snake.type);
            let index = snake.index;

            y = (Math.floor(index / this.level.width)) * this.tileHeight;
            x = (index % this.level.width) * this.tileWidth;
            x += snake.offsetX;
            y += snake.offsetY;

            if (snake.type !== "*")
                this.context.drawImage(asset, x, y);
            else {
                this.context.drawImage(asset, this.animation * snake.width, 0, snake.width, this.tileHeight, x, y, this.tileWidth, this.tileHeight);
            }

            snake = snake.before;
        } while (snake);

        if (message)
            this.drawMessage(message);
    }
    drawMessage(message) {
        const middle = this.canvas.width / 2;
        const top = this.canvas.height / 2 - 45;

        this.context.fillStyle = "rgba(32, 32, 32, 0.85)";
        this.context.fillRect(0, top, this.canvas.width, 90);

        this.context.fillStyle = "#ffffff";
        this.context.textAlign = "center";
        this.context.font = "bold 28px " + FONT;
        this.context.fillText(message.title, middle, top + 40);
        this.context.font = "16px " + FONT;
        this.context.fillText(message.text, middle, top + 68);
    }
};
//------------------------------------------------------------------------------


// Game Logic ------------------------------------------------------------------
class Logic {
    constructor() {
        this.state = "INIT";
        this.levelDefinitions = [level1, level2, level3, level4, level5, level6, level7, level8, level9, level10];
        this.numberOfLevels = this.levelDefinitions.length;
        this.score = 0;
        this.actorFactory = new ActorFactory();
        this.currentLevel = null;
        this.renderer = new Renderer(TILE_WIDTH, TILE_HEIGHT, null);
        this.eventManager = new EventManager();
        this.updateHandle = null;
        this.lastTime = 0;
        this.pendingTime = 0;
        this.onKeyDown = this.controller.bind(this);

        this.init();
    }
    init() {
        // register listeners
        this.eventManager.addListener(new Listener("dead", this.gameOver.bind(this)));
        this.eventManager.addListener(new Listener("eatDot", this.dotEaten.bind(this)));
        this.eventManager.addListener(new Listener("win", this.win.bind(this)));

        addEventListener("keydown", this.onKeyDown);
        this.resume();
    }
    dotEaten(data) {
        const level = this.currentLevel;
        const tail = level.tail;
        const body = this.actorFactory.createActor("*", tail.x, tail.y);

        level.tail = level.head.grow(tail, body, level.previousTailIndex);
        this.score += data.points;
    }
    controller(event) {
        const directions = { ArrowLeft: "l", ArrowUp: "u", ArrowRight: "r", ArrowDown: "d" };
        const direction = directions[event.key];

        // Leave all other keys, and the arrows outside a running game, to the browser.
        if (event.ctrlKey || event.altKey || event.metaKey)
            return;

        if (event.key === "p" || event.key === "P") {
            if (!event.repeat)
                this.togglePause();
        } else if (direction && this.isPlaying()) {
            event.preventDefault();

            // A key that is still held down must not start the next level.
            if (!event.repeat)
                this.turn(direction);
        }
    }
    turn(direction) {
        if (this.isPlaying())
            this.currentLevel.head.turn(direction);
    }
    isPlaying() {
        return this.state === "RUNNING" && this.updateHandle !== null;
    }
    isPaused() {
        return this.state === "RUNNING" && this.updateHandle === null;
    }
    // The snake waits at the start of a level until the player picks a direction.
    isWaiting() {
        const head = this.currentLevel.head;
        return this.state === "RUNNING" && !head.direction && !head.turns.length;
    }
    getMessage() {
        if (this.state === "WON")
            return { title: "You won!", text: "All levels done with " + this.score + " points" };
        if (this.state === "GAME_OVER")
            return { title: "Game over", text: "You reached level " + this.getLevelNumber() + " with " + this.score + " points" };
        if (this.isPaused())
            return { title: "Paused", text: "Press P or Resume to go on" };
        if (this.isWaiting())
            return { title: "Level " + this.getLevelNumber(), text: "Press an arrow key or swipe to start" };
        return null;
    }
    getLevelNumber() {
        return this.numberOfLevels - this.levelDefinitions.length;
    }
    // Draws the board and updates the texts around it.
    show(elapsedTime) {
        const message = this.getMessage();
        const status = "Level " + this.getLevelNumber() + " of " + this.numberOfLevels + " · Score " + this.score;
        const statusElement = document.getElementById("status");
        const pauseButton = document.getElementById("btn_pause");
        const pauseText = this.isPaused() ? "Resume" : "Pause";

        this.renderer.update(elapsedTime, message);

        // Only touch the page when something has changed.
        if (statusElement.textContent !== status)
            statusElement.textContent = status;
        if (pauseButton.textContent !== pauseText)
            pauseButton.textContent = pauseText;
        pauseButton.disabled = this.isOver();
    }
    loadLevel(levelDefinition) {
        const w = levelDefinition[0].length;
        const h = levelDefinition.length;
        let level = new Level(this.eventManager, w, h);

        for (let i = 0; i < h; i++) {
            for (let j = 0; j < w; j++) {
                const type = levelDefinition[i][j];
                const actor = this.actorFactory.createActor(type, j, i);

                level.addActor(actor);
            }
        }
        return level;
    }
    gameOver(data) {
        this.state = "GAME_OVER";
    }
    win(data) {
        this.state = this.levelDefinitions.length ? "LOAD_LEVEL" : "WON";
    }
    pause() {
        if (!this.isPlaying())
            return;

        cancelAnimationFrame(this.updateHandle);
        this.updateHandle = null;
        this.show(0);
    }
    resume() {
        if (this.updateHandle !== null || this.isOver())
            return;

        this.lastTime = performance.now();
        this.updateHandle = requestAnimationFrame(this.run.bind(this));
    }
    togglePause() {
        if (this.isPaused())
            this.resume();
        else
            this.pause();
    }
    isOver() {
        return this.state === "GAME_OVER" || this.state === "WON";
    }
    // Ends this game for good, so that a new one can start.
    stop() {
        cancelAnimationFrame(this.updateHandle);
        this.updateHandle = null;
        removeEventListener("keydown", this.onKeyDown);
    }
    run(time) {
        const elapsedTime = Math.min(Math.max(time - this.lastTime, 0), MAX_ELAPSED);
        this.lastTime = time;

        switch (this.state) {
            case "INIT":
                this.state = "LOAD_LEVEL";
                break;
            case "LOAD_LEVEL":
                this.currentLevel = this.loadLevel(this.levelDefinitions.shift());
                this.renderer.level = this.currentLevel;
                this.pendingTime = 0;
                this.state = "RUNNING";
                break;
            case "RUNNING":
                this.pendingTime += elapsedTime;

                while (this.pendingTime >= STEP && this.state === "RUNNING") {
                    this.pendingTime -= STEP;
                    this.currentLevel.update(STEP);
                    this.eventManager.update(STEP);
                }
                this.show(elapsedTime);
                break;
        }

        if (this.isOver())
            this.stop();
        else
            this.updateHandle = requestAnimationFrame(this.run.bind(this));
    }
};
let logic = null;
function initGame() {
    if (logic)
        logic.stop();
    logic = new Logic();
}

function initControls() {
    const board = document.getElementById("board");
    let touch = null;

    document.getElementById("btn_new").addEventListener("click", initGame);
    document.getElementById("btn_pause").addEventListener("click", () => logic.togglePause());

    for (const [id, direction] of [["btn_up", "u"], ["btn_down", "d"], ["btn_left", "l"], ["btn_right", "r"]]) {
        document.getElementById(id).addEventListener("click", () => logic.turn(direction));
    }

    // Swipe on the board. One long swipe can make several turns.
    board.addEventListener("pointerdown", event => {
        if (event.pointerType !== "mouse")
            touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    board.addEventListener("pointermove", event => {
        if (!touch || touch.id !== event.pointerId)
            return;

        const dx = event.clientX - touch.x;
        const dy = event.clientY - touch.y;

        if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DISTANCE)
            return;

        if (Math.abs(dx) > Math.abs(dy))
            logic.turn(dx > 0 ? "r" : "l");
        else
            logic.turn(dy > 0 ? "d" : "u");

        touch.x = event.clientX;
        touch.y = event.clientY;
    });
    for (const type of ["pointerup", "pointercancel"])
        board.addEventListener(type, () => touch = null);

    // Pause when the player switches to another tab, unless the snake is still waiting.
    document.addEventListener("visibilitychange", () => {
        if (document.hidden && logic.isPlaying() && !logic.isWaiting())
            logic.pause();
    });
}
//------------------------------------------------------------------------------

const level1 = [
    "###############d###############",
    "#                             #",
    "#                      o      #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#      o                      #",
    "#              o              #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#         o                   #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                  o          #",
    "#                             #",
    "#    oo                       #",
    "#                             #",
    "#   o                         #",
    "#                             #",
    "#                      o      #",
    "#                             #",
    "#             o               #",
    "#           h                 #",
    "#           t                 #",
    "###############################"
];

const level2 = [
    "###############d###############",
    "#                        o    #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#               o             #",
    "#                             #",
    "#                             #",
    "#      o                      #",
    "#                 o           #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#              o              #",
    "#     ###################     #",
    "#                             #",
    "#                             #",
    "#      o                      #",
    "#                             #",
    "#                  o          #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                      o      #",
    "#                             #",
    "#   o          o              #",
    "#           h                 #",
    "#           t                 #",
    "###############################"
];

const level3 = [
    "###############d###############",
    "#                             #",
    "#            o                #",
    "#        #           #        #",
    "#        #           #   o    #",
    "#        #           #        #",
    "#  #######           #######  #",
    "#                             #",
    "#      o                      #",
    "#              o              #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                    o        #",
    "#         o                   #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                  o          #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#   o                         #",
    "#                             #",
    "#                      o      #",
    "#   #############             #",
    "#             o #             #",
    "#               #       h     #",
    "#                       t     #",
    "###############################"
];

const level4 = [
    "###############d###############",
    "#                             #",
    "#      o                o     #",
    "#                             #",
    "#    ####################     #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#      o                      #",
    "#        ##       ##          #",
    "#       ####  o  ####         #",
    "#      ######   ######        #",
    "#       ###### ######         #",
    "#        ###########          #",
    "#         #########           #",
    "#          #######            #",
    "#           #####             #",
    "#            ###              #",
    "#             #        o      #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#         o                   #",
    "#                             #",
    "#    ####################     #",
    "#           o #    o          #",
    "#             #               #",
    "#             #               #",
    "#       h     #          o    #",
    "#   o   t     #               #",
    "###############################"
];

const level5 = [
    "###############d###############",
    "#                             #",
    "#              o              #",
    "#                          o  #",
    "#                             #",
    "#                             #",
    "#     o                       #",
    "#       ###         ###       #",
    "#       ###         ###       #",
    "#       ###         ###       #",
    "#       ###       o ###       #",
    "#                             #",
    "#                             #",
    "#                             #",
    "# o            #            o #",
    "#              #              #",
    "#                             #",
    "#                             #",
    "#     ##       o       ##     #",
    "#      ###           ###      #",
    "#       ###############       #",
    "#         ###########   o     #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#              h              #",
    "#              t              #",
    "#  o                        o #",
    "#                             #",
    "###############################"
];

const level6 = [
    "###############d###############",
    "#                             #",
    "# o                 o         #",
    "#                             #",
    "#   ###    ###   ###    ###   #",
    "#   ###    ###   ###    ###   #",
    "#   ###    ###   ###    ###   #",
    "#                             #",
    "#                           o #",
    "#           o                 #",
    "#                             #",
    "#   ###    ###   ###    ###   #",
    "#   ###    ###   ###    ###   #",
    "#   ###    ###   ###    ###   #",
    "#                             #",
    "#      o          o           #",
    "#                             #",
    "#   ###    ###   ###    ###   #",
    "#   ###    ###   ###    ###   #",
    "#   ###    ###   ###    ###   #",
    "#                             #",
    "# o                      o    #",
    "#                             #",
    "#                             #",
    "#   ###    ###   ###    ###   #",
    "#   ###    ###   ###    ###   #",
    "#   ###    ###   ###    ###   #",
    "#              h              #",
    "#     o        t         o    #",
    "#                             #",
    "###############################"
];

const level7 = [
    "###############d###############",
    "#                             #",
    "#             o             o #",
    "#                             #",
    "# o                           #",
    "#              #              #",
    "#              #              #",
    "#              #              #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#      o       # o            #",
    "#              #            o #",
    "#              #              #",
    "######     #########     ######",
    "#              #              #",
    "#              #              #",
    "# o          o #              #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#                           o #",
    "#              #              #",
    "#              #              #",
    "#              #              #",
    "#                             #",
    "#    h                        #",
    "#    t             o          #",
    "#                             #",
    "###############################"
];

const level8 = [
    "###############d###############",
    "#                             #",
    "# o               o           #",
    "#                             #",
    "#                             #",
    "#                             #",
    "#     #######     #######     #",
    "#     #                 #     #",
    "#     # o               #   o #",
    "#     #                 #     #",
    "#     #                 #     #",
    "#   o #                 #     #",
    "#     #     #######     #     #",
    "#           #######           #",
    "#           #######           #",
    "#           #######           #",
    "#           ####### o         #",
    "#           #######           #",
    "#     #     #######     #     #",
    "#     #   o             #     #",
    "#     #                 #     #",
    "# o   #                 #     #",
    "#     #                 #     #",
    "#     #                 #     #",
    "#     #######     #######   o #",
    "#                             #",
    "#                             #",
    "#              h              #",
    "#     o        t              #",
    "#                             #",
    "###############################"
];

const level9 = [
    "###############d###############",
    "#                             #",
    "# o                         o #",
    "#              o              #",
    "#                             #",
    "########################      #",
    "#                             #",
    "# o                           #",
    "#              o              #",
    "#                             #",
    "#      ########################",
    "#                             #",
    "#          o                  #",
    "#                           o #",
    "#                             #",
    "########################      #",
    "#                             #",
    "#             o               #",
    "#                             #",
    "#                             #",
    "#      ########################",
    "#                             #",
    "#                             #",
    "#          o                  #",
    "#                             #",
    "########################      #",
    "#                             #",
    "#   h                         #",
    "#   t                       o #",
    "#                             #",
    "###############################"
];

const level10 = [
    "###############d###############",
    "#                             #",
    "# o                           #",
    "#                     o       #",
    "#                             #",
    "##########################    #",
    "#                        #    #",
    "#         o              #    #",
    "#                        #    #",
    "#                        #    #",
    "#    ################    #    #",
    "#    #              #    #    #",
    "#    #     o        #    #    #",
    "#    #              #    #    #",
    "#    #              #    #    #",
    "#    #    ######    #    #    #",
    "#    #    #         #  o #    #",
    "#    #    # h       #    #  o #",
    "#    #    # t       #    #    #",
    "#    #    #         #    #    #",
    "#    #    ###########    #    #",
    "# o  #                   #    #",
    "#    #                   #    #",
    "#    # o          o      #    #",
    "#    #                   #    #",
    "#    #####################    #",
    "#                             #",
    "#                             #",
    "#                o            #",
    "#                             #",
    "###############################"
];

initControls();
initGame();
