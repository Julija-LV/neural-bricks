import type { Rules } from '../config/rules';

export const STEP_SECONDS = 1 / 120;
const MAX_PIXELS_PER_STEP = 4;

export type Command = 'confirm' | 'back' | 'choose1' | 'choose2' | 'choose3' | 'choose4' | 'up' | 'down' | 'toggleSound' | 'openInstructions' | 'openAbout' | 'pause';

export interface Input {
  axis: -1 | 0 | 1;
  commands: readonly Command[];
}

export type GameEvent =
  | { type: 'ballServed' }
  | { type: 'wallHit' }
  | { type: 'paddleHit' }
  | { type: 'brickBroken'; row: number; column: number }
  | { type: 'wallCleared' }
  | { type: 'rowBuilt'; row: number }
  | { type: 'ballLost' }
  | { type: 'paddleShrunk' }
  | { type: 'gameOver' };

export type Difficulty = 0 | 1 | 2;

/** Positions are top left corners. */
export interface GameState {
  readonly seed: number;
  readonly screen: 'menu' | 'instructions' | 'about' | 'difficulty' | 'ready' | 'building' | 'playing' | 'paused' | 'countdown' | 'gameOver';
  /** The chosen difficulty: 0 Player, 1 Expert, 2 Master. Picks the ball speed. */
  readonly difficulty: Difficulty;
  /** The highlighted row on the difficulty screen. */
  readonly choice: Difficulty;
  /** The wall level, 1 for the first wall. */
  readonly level: number;
  /** Seconds left in which keys are ignored; while building, the seconds left of the build. */
  readonly pause: number;
  readonly score: number;
  /** 1 for the first ball. */
  readonly ballNumber: number;
  /** Seconds the lost-ball flash still lasts; 0 when there is none. */
  readonly flash: number;
  readonly paddleX: number;
  readonly paddleWidth: number;
  readonly ball: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number };
  /** Whether the game plays its sounds; switched on the menu and kept from game to game. */
  readonly soundOn: boolean;
  /** bricks[row][column] is true while the brick stands. */
  readonly bricks: readonly (readonly boolean[])[];
}

export function createGame(rules: Rules, seed: number): GameState {
  checkRules(rules);
  return {
    seed,
    screen: 'menu',
    difficulty: 1,
    choice: 1,
    pause: 0,
    level: 1,
    score: 0,
    ballNumber: 1,
    flash: 0,
    ...freshPaddle(rules),
    soundOn: true,
    bricks: wholeWall(rules),
  };
}

/** A full-size paddle in the middle, with the ball on it. */
function freshPaddle(rules: Rules): Pick<GameState, 'paddleX' | 'paddleWidth' | 'ball'> {
  const { field, paddle } = rules;
  const paddleX = (field.left + field.right - paddle.width) / 2;
  return { paddleX, paddleWidth: paddle.width, ball: ballOnPaddle(rules, paddleX) };
}

export function step(
  state: GameState,
  input: Input,
  rules: Rules,
): { state: GameState; events: GameEvent[] } {
  const result = advance(state, input, rules);
  // The flash counts down on every screen; a lost ball starts it again.
  const flash = result.events.some((event) => event.type === 'ballLost') ? rules.lostBallFlashSeconds : Math.max(0, state.flash - STEP_SECONDS);
  return result.state.flash === flash ? result : { ...result, state: { ...result.state, flash } };
}

function advance(
  state: GameState,
  input: Input,
  rules: Rules,
): { state: GameState; events: GameEvent[] } {
  const pause = Math.max(0, state.pause - STEP_SECONDS);
  const confirmed = pause === 0 && input.commands.includes('confirm');

  if (state.screen === 'gameOver') {
    return { state: confirmed ? { ...createGame(rules, state.seed), soundOn: state.soundOn } : { ...state, pause }, events: [] };
  }

  if (state.screen === 'menu') {
    // The sound switch works on the menu only; a toggle and a confirm in one step do both.
    const soundOn = input.commands.filter((command) => command === 'toggleSound').length % 2 === 0 ? state.soundOn : !state.soundOn;
    if (input.commands.includes('openInstructions')) return { state: { ...state, soundOn, screen: 'instructions', pause: 0 }, events: [] };
    if (input.commands.includes('openAbout')) return { state: { ...state, soundOn, screen: 'about', pause: 0 }, events: [] };
    return { state: confirmed ? { ...state, soundOn, screen: 'difficulty', pause } : { ...state, soundOn, pause }, events: [] };
  }

  if (state.screen === 'instructions' || state.screen === 'about') {
    const leave = pause === 0 && (input.commands.includes('confirm') || input.commands.includes('back'));
    return { state: leave ? { ...state, screen: 'menu', pause: 0 } : { ...state, pause }, events: [] };
  }

  if (state.screen === 'difficulty') {
    return { state: chooseDifficulty({ ...state, pause }, input.commands, pause === 0), events: [] };
  }

  if (state.screen === 'building') return buildWall(state, pause, rules);

  // The game loses focus or the tab is hidden: the ball stops where it is. Only a ball in play, or about to resume, can be paused.
  if ((state.screen === 'playing' || state.screen === 'countdown') && input.commands.includes('pause')) {
    return { state: { ...state, screen: 'paused', pause: 0 }, events: [] };
  }

  // A paused game waits for a key, a click or a tap; the countdown then runs and play goes on where it stopped.
  if (state.screen === 'paused') {
    return { state: confirmed ? { ...state, screen: 'countdown', pause: rules.resumeSeconds } : { ...state, pause }, events: [] };
  }
  if (state.screen === 'countdown') {
    return { state: pause === 0 ? { ...state, screen: 'playing', pause: 0 } : { ...state, pause }, events: [] };
  }

  const paddleX = movePaddle(state, input.axis, rules);

  if (state.screen === 'ready') {
    const ball = ballOnPaddle(rules, paddleX);
    if (!confirmed) {
      return { state: { ...state, pause, paddleX, ball }, events: [] };
    }
    return {
      state: { ...state, screen: 'playing', paddleX, ball: { ...ball, ...upward(rules, state.difficulty, rules.ball.slope, 1) } },
      events: [{ type: 'ballServed' }],
    };
  }

  return moveBall({ ...state, paddleX }, rules);
}

/** How many rows stand after this many seconds of building; the top row comes first. */
function rowsBuilt(elapsed: number, rules: Rules): number {
  const rows = rules.wall.points.length;
  if (elapsed <= 0) return 0;
  // Spread over the whole build: the last row lands as the build ends, with the last chirp.
  return Math.min(rows, Math.floor((elapsed / rules.wall.buildSeconds) * rows + 1e-9));
}

/** Rows appear one by one; at the end the next level waits on READY. Keys are ignored. */
function buildWall(state: GameState, pause: number, rules: Rules): { state: GameState; events: GameEvent[] } {
  const total = rules.wall.buildSeconds;
  const rows = rules.wall.points.length;
  const before = Math.min(rows - 1, rowsBuilt(total - state.pause, rules));
  // The last row waits for the end of the build, whatever rounding the countdown leaves.
  const after = pause === 0 ? rows : Math.min(rows - 1, rowsBuilt(total - pause, rules));
  const events: GameEvent[] = [];
  for (let row = before; row < after; row++) events.push({ type: 'rowBuilt', row });
  if (pause === 0) {
    return {
      state: { ...state, screen: 'ready', pause: 0, level: state.level + 1, bricks: wholeWall(rules), ...freshPaddle(rules) },
      events,
    };
  }
  const bricks = rules.wall.points.map((_, row) => Array<boolean>(rules.wall.columns).fill(row < after));
  return { state: { ...state, pause, bricks }, events };
}

function wholeWall(rules: Rules): boolean[][] {
  return rules.wall.points.map(() => Array<boolean>(rules.wall.columns).fill(true));
}

/** Keys 1-3 take a row, up and down move the highlight, confirm takes the highlighted row. */
function chooseDifficulty(state: GameState, commands: readonly Command[], mayConfirm: boolean): GameState {
  let choice = state.choice;
  for (const command of commands) {
    const picked: Difficulty | undefined =
      command === 'choose1' ? 0 : command === 'choose2' ? 1 : command === 'choose3' ? 2 : command === 'confirm' && mayConfirm ? choice : undefined;
    if (picked !== undefined) return { ...state, screen: 'ready', difficulty: picked, choice: picked };
    if (command === 'up') choice = Math.max(0, choice - 1) as Difficulty;
    if (command === 'down') choice = Math.min(2, choice + 1) as Difficulty;
  }
  return { ...state, choice };
}

function moveBall(state: GameState, rules: Rules): { state: GameState; events: GameEvent[] } {
  const { field, paddle } = rules;
  const { size } = rules.ball;
  const events: GameEvent[] = [];
  let { score, bricks, paddleX, paddleWidth } = state;
  let { x, y, vx, vy } = state.ball;

  const breakBrickAt = (atX: number, atY: number): boolean => {
    const hit = findBrick(bricks, atX, atY, rules);
    if (!hit) return false;
    bricks = bricks.map((cells, row) =>
      row === hit.row ? cells.map((standing, column) => standing && column !== hit.column) : cells,
    );
    score += rules.wall.points[hit.row] ?? 0;
    events.push({ type: 'brickBroken', ...hit });
    return true;
  };

  // Sideways first, then up or down, so each bounce knows which side was hit.
  const nextX = x + vx * STEP_SECONDS;
  if (nextX < field.left || nextX > field.right - size) {
    x = clamp(nextX, field.left, field.right - size);
    vx = -vx;
    events.push({ type: 'wallHit' });
  } else if (breakBrickAt(nextX, y)) {
    vx = -vx;
  } else {
    x = nextX;
  }

  const nextY = y + vy * STEP_SECONDS;
  const overPaddle = x + size > paddleX && x < paddleX + paddleWidth;
  if (nextY < field.top) {
    y = field.top;
    vy = -vy;
    events.push({ type: 'wallHit' });
    if (paddleWidth > paddle.shrunkWidth) {
      paddleX += (paddleWidth - paddle.shrunkWidth) / 2;
      paddleWidth = paddle.shrunkWidth;
      events.push({ type: 'paddleShrunk' });
    }
  } else if (vy > 0 && overPaddle && y + size <= paddle.y && nextY + size >= paddle.y) {
    y = paddle.y - size;
    ({ vx, vy } = bounceOffPaddle((x + size / 2 - paddleX) / paddleWidth, vx, rules, state.difficulty));
    events.push({ type: 'paddleHit' });
  } else if (breakBrickAt(x, nextY)) {
    vy = -vy;
  } else {
    y = nextY;
  }

  if (events.some((event) => event.type === 'brickBroken') && !bricks.some((cells) => cells.some(Boolean))) {
    events.push({ type: 'wallCleared' });
    return {
      state: { ...state, score, bricks, screen: 'building', pause: rules.wall.buildSeconds, ...freshPaddle(rules) },
      events,
    };
  }

  if (y >= field.bottom) {
    events.push({ type: 'ballLost' });
    const pause = rules.pauseAfterLoss;
    if (state.ballNumber >= rules.ballsPerGame) {
      events.push({ type: 'gameOver' });
      return {
        state: { ...state, score, bricks, paddleX, paddleWidth, ball: { x, y, vx, vy }, screen: 'gameOver', pause },
        events,
      };
    }
    const ballNumber = state.ballNumber + 1;
    return {
      state: { ...state, score, bricks, screen: 'ready', pause, ballNumber, ...freshPaddle(rules) },
      events,
    };
  }
  return { state: { ...state, score, bricks, paddleX, paddleWidth, ball: { x, y, vx, vy } }, events };
}

/** The ends send the ball outward on a flat path, the middle back to its normal one. */
function bounceOffPaddle(share: number, vx: number, rules: Rules, difficulty: Difficulty): { vx: number; vy: number } {
  const { endShare } = rules.paddle;
  if (share < endShare) return upward(rules, difficulty, rules.ball.endSlope, -1);
  if (share > 1 - endShare) return upward(rules, difficulty, rules.ball.endSlope, 1);
  return upward(rules, difficulty, rules.ball.slope, vx < 0 ? -1 : 1);
}

/** The speed stays the same whatever the slope. */
function upward({ ball }: Rules, difficulty: Difficulty, slope: number, side: -1 | 1): { vx: number; vy: number } {
  const sideways = ball.speeds[difficulty] / Math.hypot(1, slope);
  return { vx: side * sideways, vy: -slope * sideways };
}

/** The standing brick that overlaps a ball at this position the most. */
function findBrick(
  bricks: GameState['bricks'],
  x: number,
  y: number,
  rules: Rules,
): { row: number; column: number } | undefined {
  const { top, brickWidth, brickHeight } = rules.wall;
  const { size } = rules.ball;
  let best: { row: number; column: number } | undefined;
  let bestArea = 0;
  bricks.forEach((cells, row) => {
    cells.forEach((standing, column) => {
      if (!standing) return;
      const left = rules.field.left + column * brickWidth;
      const upper = top + row * brickHeight;
      const width = Math.min(x + size, left + brickWidth) - Math.max(x, left);
      const height = Math.min(y + size, upper + brickHeight) - Math.max(y, upper);
      if (width > 0 && height > 0 && width * height > bestArea) {
        bestArea = width * height;
        best = { row, column };
      }
    });
  });
  return best;
}

function movePaddle(state: GameState, axis: Input['axis'], { field, paddle }: Rules): number {
  const x = state.paddleX + axis * paddle.speed * STEP_SECONDS;
  return clamp(x, field.left, field.right - state.paddleWidth);
}

function ballOnPaddle({ paddle, ball }: Rules, paddleX: number): GameState['ball'] {
  return { x: paddleX + (paddle.width - ball.size) / 2, y: paddle.y - ball.size, vx: 0, vy: 0 };
}

function checkRules({ field, wall, ball }: Rules): void {
  if (wall.columns * wall.brickWidth > field.right - field.left) {
    throw new Error('The wall is wider than the field.');
  }
  if (Math.max(...ball.speeds) * STEP_SECONDS > MAX_PIXELS_PER_STEP) {
    throw new Error('The ball is too fast for the time step.');
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
