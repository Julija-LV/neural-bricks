import { describe, expect, it } from 'vitest';
import { rules, uprightRules } from '../config/rules';
import { mayChangeField } from '../app/field';
import { createGame, step, STEP_SECONDS, type GameState, type Input } from './game';

const idle: Input = { axis: 0, commands: [] };
const confirm: Input = { axis: 0, commands: ['confirm'] };

function run(state: GameState, input: Input, seconds: number): GameState {
  for (let i = 0; i < Math.round(seconds / STEP_SECONDS); i++) state = step(state, input, rules).state;
  return state;
}

/** A fresh game already past the menu. */
const ready = (r: typeof rules = rules): GameState => ({ ...createGame(r, 1), screen: 'ready' });

const playing = (ball: GameState['ball']): GameState => ({
  ...createGame(rules, 1),
  screen: 'playing',
  ball,
});

describe('paddle', () => {
  it('moves while the key is held and stops on release', () => {
    const start = ready();
    const moved = run(start, { axis: 1, commands: [] }, 0.1);
    expect(moved.paddleX - start.paddleX).toBeCloseTo(rules.paddle.speed * 0.1);
    expect(run(moved, idle, 0.1).paddleX).toBe(moved.paddleX);
  });

  it('stops at both walls', () => {
    const start = ready();
    expect(run(start, { axis: -1, commands: [] }, 3).paddleX).toBe(rules.field.left);
    expect(run(start, { axis: 1, commands: [] }, 3).paddleX).toBe(rules.field.right - rules.paddle.width);
  });
});

describe('serve', () => {
  it('waits on the paddle until a key is pressed, then goes up at 45 degrees', () => {
    const waiting = run(step(step(createGame(rules, 1), confirm, rules).state, confirm, rules).state, idle, 1);
    expect(waiting.screen).toBe('ready');
    const served = step(waiting, confirm, rules);
    expect(served.events).toEqual([{ type: 'ballServed' }]);
    expect(served.state.ball.vy).toBeLessThan(0);
    expect(Math.abs(served.state.ball.vx)).toBeCloseTo(Math.abs(served.state.ball.vy));
  });
});

describe('ball', () => {
  it('breaks one brick, scores its row and bounces', () => {
    const bottom = rules.wall.top + rules.wall.points.length * rules.wall.brickHeight;
    const { state, events } = step(playing({ x: 100, y: bottom + 0.1, vx: 0, vy: -60 }), idle, rules);
    expect(events).toEqual([{ type: 'brickBroken', row: 3, column: 4 }]);
    expect(state.bricks[3]?.[4]).toBe(false);
    expect(state.bricks.flat().filter(Boolean)).toHaveLength(67);
    expect(state.score).toBe(20);
    expect(state.ball.vy).toBe(60);
  });

  it('bounces off the side walls and the top wall', () => {
    const { field, ball } = rules;
    expect(step(playing({ x: field.left, y: 120, vx: -60, vy: 0 }), idle, rules).state.ball.vx).toBe(60);
    expect(step(playing({ x: field.right - ball.size, y: 120, vx: 60, vy: 0 }), idle, rules).state.ball.vx).toBe(-60);
    expect(step(playing({ x: 100, y: field.top, vx: 0, vy: -60 }), idle, rules).state.ball.vy).toBe(60);
  });

  it('turns sideways when it meets the side of a brick', () => {
    const { field, wall, ball } = rules;
    const bricks = wall.points.map((_, row) =>
      Array.from({ length: wall.columns }, (_, column) => (row === 3 && column === 5) || (row === 0 && column === 0)),
    );
    const brickLeft = field.left + 5 * wall.brickWidth;
    const start = { ...playing({ x: brickLeft - ball.size - 0.1, y: wall.top + 25, vx: 60, vy: -60 }), bricks };
    const { state } = step(start, idle, rules);
    expect(state.score).toBe(20);
    expect(state.ball.vx).toBe(-60);
    expect(state.ball.vy).toBe(-60);
  });

  it('returns to ready when missed, keeping score and wall', () => {
    const before = { ...playing({ x: 30, y: 195, vx: 0, vy: 60 }), score: 40 };
    const after = run(before, idle, 0.2);
    expect(after.screen).toBe('ready');
    expect(after.score).toBe(40);
    expect(after.bricks).toBe(before.bricks);
  });

  it('never leaves the field or changes the score without breaking a brick', () => {
    const endless = { ...rules, ballsPerGame: Infinity };
    let state = step(step(createGame(endless, 1), confirm, endless).state, confirm, endless).state;
    for (let i = 0; i < 120 * 60; i++) {
      const axis = state.ball.x + 3 < state.paddleX + 16 ? -1 : 1;
      const next = step(state, { axis, commands: ['confirm'] }, endless);
      const broken = next.events.filter((event) => event.type === 'brickBroken');
      const points = broken.reduce((sum, event) => sum + (rules.wall.points[event.row] ?? 0), 0);
      expect(next.state.score - state.score).toBe(points);
      expect(next.state.ball.x).toBeGreaterThanOrEqual(rules.field.left);
      expect(next.state.ball.y).toBeGreaterThanOrEqual(rules.field.top);
      expect(next.state.ball.y).toBeLessThan(rules.field.bottom);
      expect(next.state.ball.x).toBeLessThanOrEqual(rules.field.right - rules.ball.size);
      state = next.state;
    }
    expect(state.score).toBeGreaterThan(0);
  });
});

describe('paddle bounce', () => {
  const { paddle, ball } = rules;
  /** The ball comes down so that its middle meets the paddle at this distance from the left end. */
  const bounceAt = (offset: number, vx: number): GameState['ball'] => {
    const start = playing({ x: 0, y: paddle.y - ball.size, vx: 0, vy: 60 });
    const x = start.paddleX + offset - ball.size / 2 - vx * STEP_SECONDS;
    return step({ ...start, ball: { ...start.ball, x, vx } }, idle, rules).state.ball;
  };
  const slope = ({ vx, vy }: GameState['ball']): number => -vy / Math.abs(vx);

  it.each([60, -60])('in the middle goes back to 45 degrees and keeps its side (vx %i)', (vx) => {
    const after = bounceAt(paddle.width / 2, vx);
    expect(slope(after)).toBeCloseTo(1);
    expect(Math.sign(after.vx)).toBe(Math.sign(vx));
    expect(Math.hypot(after.vx, after.vy)).toBeCloseTo(ball.speeds[1]);
  });

  it.each([60, -60])('at an end goes out on a flat path (vx %i)', (vx) => {
    const left = bounceAt(2, vx);
    const right = bounceAt(paddle.width - 2, vx);
    expect(left.vx).toBeLessThan(0);
    expect(right.vx).toBeGreaterThan(0);
    expect(slope(left)).toBeCloseTo(0.5);
    expect(slope(right)).toBeCloseTo(0.5);
    expect(Math.hypot(left.vx, left.vy)).toBeCloseTo(ball.speeds[1]);
  });

  it('counts the ends by the middle of the ball', () => {
    expect(slope(bounceAt(paddle.width * paddle.endShare - 0.5, 60))).toBeCloseTo(0.5);
    expect(slope(bounceAt(paddle.width * paddle.endShare + 0.5, 60))).toBeCloseTo(1);
    expect(slope(bounceAt(paddle.width * (1 - paddle.endShare) - 0.5, 60))).toBeCloseTo(1);
    expect(slope(bounceAt(paddle.width * (1 - paddle.endShare) + 0.5, 60))).toBeCloseTo(0.5);
  });
});

describe('wall', () => {
  it('gives 5100 points when all of it is broken, each row its own', () => {
    const { wall, field } = rules;
    let state = playing({ x: 0, y: 0, vx: 0, vy: 0 });
    wall.points.forEach((points, row) => {
      for (let column = 0; column < wall.columns; column++) {
        const before = state.score;
        const x = field.left + column * wall.brickWidth + 5;
        const ball = { x, y: wall.top + row * wall.brickHeight + 1, vx: 0, vy: 0 };
        state = step({ ...state, ball }, idle, rules).state;
        expect(state.score - before).toBe(points);
      }
    });
    expect(state.score).toBe(5100);
    expect(state.bricks.flat()).not.toContain(true);
  });
});

describe('menu', () => {
  it('opens on the menu with a fresh game', () => {
    const game = createGame(rules, 1);
    expect([game.screen, game.score, game.ballNumber]).toEqual(['menu', 0, 1]);
  });

  it('goes to the difficulty screen on confirm, with the same fresh game and Expert highlighted', () => {
    const { state } = step(createGame(rules, 1), confirm, rules);
    expect(state).toEqual({ ...createGame(rules, 1), screen: 'difficulty' });
    expect(state.choice).toBe(1);
  });

  it('stays put when idle, even with an axis held', () => {
    const menu = createGame(rules, 1);
    expect(run(menu, { axis: 1, commands: [] }, 1)).toEqual(menu);
  });

  it('holds the game over screen until the pause is over, then returns to the menu', () => {
    const over: GameState = { ...ready(), screen: 'gameOver', score: 120, pause: rules.pauseAfterLoss };
    const early = run(over, confirm, rules.pauseAfterLoss - 0.1);
    expect(early.screen).toBe('gameOver');
    expect(early.score).toBe(120);
    expect(step(run(early, idle, 0.2), confirm, rules).state).toEqual(createGame(rules, 1));
  });
});

describe('difficulty', () => {
  const onScreen = (): GameState => step(createGame(rules, 1), confirm, rules).state;
  const cmd = (...commands: Input['commands'][number][]): Input => ({ axis: 0, commands });
  const serveSpeed = (r: typeof rules, difficulty: 0 | 1 | 2): number => {
    const { ball } = step({ ...createGame(r, 1), screen: 'ready', difficulty }, confirm, r).state;
    return Math.hypot(ball.vx, ball.vy);
  };

  it.each([
    ['choose1', 0],
    ['choose2', 1],
    ['choose3', 2],
  ] as const)('%s takes that difficulty and goes to ready', (command, difficulty) => {
    const state = step(onScreen(), cmd(command), rules).state;
    expect([state.screen, state.difficulty]).toEqual(['ready', difficulty]);
  });

  it('moves the highlight with up and down, clamped, and confirm takes it', () => {
    let state = onScreen();
    state = step(state, cmd('up'), rules).state;
    expect(state.choice).toBe(0);
    state = step(state, cmd('up'), rules).state;
    expect(state.choice).toBe(0);
    state = step(step(state, cmd('down'), rules).state, cmd('down'), rules).state;
    state = step(state, cmd('down'), rules).state;
    expect(state.choice).toBe(2);
    state = step(state, confirm, rules).state;
    expect([state.screen, state.difficulty]).toEqual(['ready', 2]);
  });

  it('confirm without moving takes Expert', () => {
    expect(step(onScreen(), confirm, rules).state.difficulty).toBe(1);
  });

  it('serves at 100, 135 and 170 px/s, and 140, 185 and 231 on the upright field', () => {
    expect([0, 1, 2].map((d) => serveSpeed(rules, d as 0 | 1 | 2))).toEqual([
      expect.closeTo(100), expect.closeTo(135), expect.closeTo(170),
    ]);
    expect([0, 1, 2].map((d) => serveSpeed(uprightRules, d as 0 | 1 | 2))).toEqual([
      expect.closeTo(140), expect.closeTo(185), expect.closeTo(231),
    ]);
  });

  it('keeps the difficulty for the next ball and returns to the menu after game over', () => {
    const missed = { x: 100, y: rules.field.bottom - 0.01, vx: 0, vy: 60 };
    const next = step({ ...createGame(rules, 1), screen: 'playing', difficulty: 2, ball: missed }, idle, rules).state;
    expect([next.screen, next.difficulty]).toEqual(['ready', 2]);
    const over = step({ ...createGame(rules, 1), screen: 'playing', difficulty: 2, ballNumber: 3, ball: missed }, idle, rules).state;
    expect(step(run(over, idle, rules.pauseAfterLoss + 0.1), confirm, rules).state.screen).toBe('menu');
  });
});

describe('balls', () => {
  const missed = { x: 30, y: 199.9, vx: 0, vy: 60 };
  const lose = (state: GameState) => step({ ...state, screen: 'playing', ball: missed }, idle, rules);

  it('end the game after the third is lost', () => {
    let state: GameState = { ...createGame(rules, 1), score: 340 };
    expect(state.ballNumber).toBe(1);
    for (const next of [2, 3]) {
      state = lose(state).state;
      expect([state.screen, state.ballNumber]).toEqual(['ready', next]);
    }
    const end = lose(state);
    expect(end.events.map((event) => event.type)).toEqual(['ballLost', 'gameOver']);
    expect([end.state.screen, end.state.score]).toEqual(['gameOver', 340]);

    const again = step(run(end.state, idle, 1), confirm, rules).state;
    expect(again).toEqual(createGame(rules, 1));
  });

  it('flash on every lost ball, count down on every screen and stay at 0', () => {
    expect(createGame(rules, 1).flash).toBe(0);
    for (const ballNumber of [1, 3]) {
      const lost = lose({ ...createGame(rules, 1), ballNumber });
      expect(lost.events[0]).toEqual({ type: 'ballLost' });
      expect(lost.state.flash).toBe(rules.lostBallFlashSeconds);
      const later = run(lost.state, idle, rules.lostBallFlashSeconds + 0.1);
      expect(later.flash).toBe(0);
      expect(run(later, idle, 0.5).flash).toBe(0);
    }
    const half = run(lose(createGame(rules, 1)).state, idle, 0.2);
    expect(half.flash).toBeGreaterThan(0.15);
    expect(half.flash).toBeLessThan(0.25);
  });

  it('keep the score and ball count as before when a ball is lost', () => {
    const lost = lose({ ...createGame(rules, 1), score: 40 }).state;
    expect([lost.score, lost.ballNumber, lost.screen]).toEqual([40, 2, 'ready']);
  });

  it.each([1, 3])('ignore keys for a moment after ball %i is lost', (ballNumber) => {
    const lost = lose({ ...createGame(rules, 1), ballNumber }).state;
    const early = run(lost, confirm, rules.pauseAfterLoss - 0.1);
    expect(early.screen).toBe(lost.screen);
    expect(run(early, confirm, 0.2).screen).not.toBe(lost.screen);
  });
});

describe('shrinking paddle', () => {
  const atTop = { x: 100, y: rules.field.top, vx: 0, vy: -60 };

  it('happens once, around its middle, when the ball reaches the top', () => {
    const before = playing(atTop);
    const { state, events } = step(before, idle, rules);
    expect(events).toContainEqual({ type: 'paddleShrunk' });
    expect(state.paddleWidth).toBe(16);
    expect(state.paddleX).toBe(before.paddleX + 8);
    const again = step({ ...state, ball: atTop }, idle, rules);
    expect(again.events).toEqual([{ type: 'wallHit' }]);
    expect(again.state.paddleWidth).toBe(16);
  });

  it('still reaches both walls and keeps a middle', () => {
    const shrunk = { ...ready(), paddleWidth: 16 };
    expect(run(shrunk, { axis: 1, commands: [] }, 3).paddleX).toBe(rules.field.right - 16);
    const ball = { x: shrunk.paddleX + 8 - 3, y: rules.paddle.y - 6, vx: 0, vy: 60 };
    const after = step({ ...shrunk, screen: 'playing', ball }, idle, rules).state.ball;
    expect(-after.vy / Math.abs(after.vx)).toBeCloseTo(1);
  });

  it('ends with the ball', () => {
    const lost = step(
      { ...playing({ x: 30, y: 199.9, vx: 0, vy: 60 }), paddleWidth: 16, paddleX: 24 },
      idle,
      rules,
    ).state;
    expect(lost.paddleWidth).toBe(32);
    expect(lost.paddleX).toBe(createGame(rules, 1).paddleX);
  });
});

describe('rules', () => {
  it('are refused when the ball is too fast for the time step', () => {
    expect(() => createGame({ ...rules, ball: { ...rules.ball, speeds: [100, 132, 500] } }, 1)).toThrow();
  });

  it('are refused when the wall does not fit', () => {
    expect(() => createGame({ ...rules, wall: { ...rules.wall, columns: 18 } }, 1)).toThrow();
  });
});

describe('upright phone field', () => {
  it('is valid and loses a ball only past the taller paddle line', () => {
    let state = createGame(uprightRules, 1);
    expect(state.bricks[0]).toHaveLength(12);
    expect(state.bricks).toHaveLength(8);
    state = step(state, { axis: 0, commands: ['confirm'] }, uprightRules).state;
    state = step(state, { axis: 0, commands: ['confirm'] }, uprightRules).state;
    expect(state.screen).toBe('ready');
    state = step(state, { axis: 0, commands: ['confirm'] }, uprightRules).state;
    let lowest = 0;
    for (let i = 0; i < 120 * 30 && state.ballNumber === 1; i++) {
      state = step(state, { axis: 0, commands: [] }, uprightRules).state;
      if (state.ballNumber === 1) lowest = Math.max(lowest, state.ball.y);
    }
    // The ball reached the wall, came back down the tall field and was lost below its paddle line.
    expect(state.ballNumber).toBe(2);
    expect(state.score).toBeGreaterThan(0);
    expect(lowest).toBeGreaterThan(uprightRules.paddle.y);
  });
});

describe('endless walls', () => {
  const lastBrick = (level = 1): GameState => {
    const bricks = rules.wall.points.map(() => Array<boolean>(rules.wall.columns).fill(false));
    (bricks[3] as boolean[])[4] = true;
    const bottom = rules.wall.top + rules.wall.points.length * rules.wall.brickHeight;
    return { ...playing({ x: 100, y: bottom + 0.1, vx: 0, vy: -60 }), bricks, level, score: 100, ballNumber: 2, paddleX: 50, paddleWidth: 16 };
  };

  it('starts at level 1', () => {
    expect(createGame(rules, 1).level).toBe(1);
  });

  it('ends the flight on the last brick without losing the ball', () => {
    const { state, events } = step(lastBrick(), idle, rules);
    expect(events).toEqual([{ type: 'brickBroken', row: 3, column: 4 }, { type: 'wallCleared' }]);
    expect(state.screen).toBe('building');
    expect(state.score).toBe(120);
    expect(state.ballNumber).toBe(2);
    expect(state.bricks.flat().some(Boolean)).toBe(false);
  });

  it('rebuilds row by row from the top, then goes to READY one level up with a fresh paddle', () => {
    let state = step(lastBrick(), idle, rules).state;
    const rows = rules.wall.points.length;
    const built: number[] = [];
    let seen = 0;
    const steps = Math.round(rules.wall.buildSeconds / STEP_SECONDS) + 5;
    for (let i = 0; i < steps && state.screen === 'building'; i++) {
      const out = step(state, idle, rules);
      for (const e of out.events) if (e.type === 'rowBuilt') built.push(e.row);
      // The last row lands with the last step of the build, not before.
      if (out.events.some((e) => e.type === 'rowBuilt' && e.row === rows - 1)) expect(out.state.screen).toBe('ready');
      state = out.state;
      if (state.screen === 'building') {
        const standing = state.bricks.filter((cells) => cells.every(Boolean)).length;
        expect(state.bricks.slice(0, standing).every((cells) => cells.every(Boolean))).toBe(true);
        expect(state.bricks.slice(standing).every((cells) => !cells.some(Boolean))).toBe(true);
        expect(standing).toBeGreaterThanOrEqual(seen);
        seen = standing;
      }
    }
    expect(built).toEqual(Array.from({ length: rows }, (_, i) => i));
    expect(state.screen).toBe('ready');
    expect(state.level).toBe(2);
    expect(state.bricks.flat().every(Boolean)).toBe(true);
    expect(state.paddleWidth).toBe(rules.paddle.width);
    expect(state.paddleX).toBe((rules.field.left + rules.field.right - rules.paddle.width) / 2);
    expect([state.score, state.ballNumber]).toEqual([120, 2]);
    expect(state.ball.vy).toBe(0);
  });

  it('ignores keys while building', () => {
    const building = step(lastBrick(), idle, rules).state;
    const after = step(building, { axis: 1, commands: ['confirm'] }, rules).state;
    expect(after.screen).toBe('building');
    expect(after.paddleX).toBe(building.paddleX);
  });

  it('goes to level 3 on the second cleared wall and keeps adding score', () => {
    const second = (s: GameState): GameState => ({ ...s, bricks: lastBrick().bricks, ball: lastBrick().ball, screen: 'playing' });
    let state = run(step(lastBrick(), idle, rules).state, idle, rules.wall.buildSeconds + 0.1);
    expect(state.level).toBe(2);
    state = run(step(second(state), idle, rules).state, idle, rules.wall.buildSeconds + 0.1);
    expect(state.level).toBe(3);
    expect(state.score).toBe(140);
  });

  it('starts at level 1 in a new game', () => {
    const over: GameState = { ...ready(), screen: 'gameOver', level: 3, score: 500 };
    const menu = step(run(over, idle, rules.pauseAfterLoss + 0.1), confirm, rules).state;
    expect(menu.level).toBe(1);
  });
});

describe('sound switch', () => {
  const toggle: Input = { axis: 0, commands: ['toggleSound'] };

  it('starts on and flips on the menu while the screen stays', () => {
    const start = createGame(rules, 1);
    expect(start.soundOn).toBe(true);
    const off = step(start, toggle, rules).state;
    expect(off).toMatchObject({ soundOn: false, screen: 'menu' });
    expect(step(off, toggle, rules).state.soundOn).toBe(true);
  });

  it('does nothing outside the menu', () => {
    for (const screen of ['difficulty', 'ready', 'playing', 'gameOver'] as const) {
      const state: GameState = { ...createGame(rules, 1), screen };
      expect(step(state, toggle, rules).state.soundOn).toBe(true);
    }
  });

  it('is kept for the next game after game over', () => {
    const over: GameState = { ...createGame(rules, 1), screen: 'gameOver', soundOn: false };
    const next = step(over, confirm, rules).state;
    expect(next).toMatchObject({ screen: 'menu', soundOn: false });
  });
});

describe('about', () => {
  const open: Input = { axis: 0, commands: ['openAbout'] };

  it('opens from the menu, not confirm, and keeps sound and difficulty', () => {
    const menu: GameState = { ...createGame(rules, 1), soundOn: false, difficulty: 2 };
    expect(step(menu, open, rules).state).toMatchObject({ screen: 'about', soundOn: false, difficulty: 2 });
    expect(step(menu, confirm, rules).state.screen).toBe('difficulty');
    expect(step(menu, { axis: 0, commands: ['openInstructions'] }, rules).state.screen).toBe('instructions');
  });

  it('opens from the menu only', () => {
    for (const screen of ['difficulty', 'ready', 'playing', 'gameOver'] as const) {
      expect(step({ ...createGame(rules, 1), screen }, open, rules).state.screen).not.toBe('about');
    }
  });

  it('goes back to the menu on confirm or back, keeping the sound, and stays on anything else', () => {
    const page = step({ ...createGame(rules, 1), soundOn: false, difficulty: 0 }, open, rules).state;
    for (const command of ['confirm', 'back'] as const) {
      expect(step(page, { axis: 0, commands: [command] }, rules).state).toMatchObject({ screen: 'menu', soundOn: false, difficulty: 0 });
    }
    expect(step(page, { axis: 1, commands: ['toggleSound', 'choose1'] }, rules).state).toMatchObject({ screen: 'about', soundOn: false });
  });
});

describe('instructions', () => {
  const open: Input = { axis: 0, commands: ['openInstructions'] };

  it('opens from the menu, not confirm, and keeps sound and difficulty', () => {
    const menu: GameState = { ...createGame(rules, 1), soundOn: false, difficulty: 2 };
    const page = step(menu, open, rules).state;
    expect(page).toMatchObject({ screen: 'instructions', soundOn: false, difficulty: 2 });
    expect(step(menu, confirm, rules).state.screen).toBe('difficulty');
  });

  it('opens from the menu only', () => {
    for (const screen of ['difficulty', 'ready', 'playing', 'gameOver'] as const) {
      const state: GameState = { ...createGame(rules, 1), screen };
      expect(step(state, open, rules).state.screen).not.toBe('instructions');
    }
  });

  it('goes back to the menu on confirm or back, and stays on anything else', () => {
    const page = step({ ...createGame(rules, 1), soundOn: false, difficulty: 0 }, open, rules).state;
    for (const command of ['confirm', 'back'] as const) {
      expect(step(page, { axis: 0, commands: [command] }, rules).state).toMatchObject({ screen: 'menu', soundOn: false, difficulty: 0 });
    }
    expect(step(page, { axis: 1, commands: ['toggleSound', 'choose1'] }, rules).state).toMatchObject({ screen: 'instructions', soundOn: false });
  });
});

describe('pause screen', () => {
  const pause: Input = { axis: 0, commands: ['pause'] };
  const flying = (): GameState => playing({ x: 100, y: 120, vx: 60, vy: -80 });

  it('pauses a ball in play and freezes ball and paddle', () => {
    const stopped = step(flying(), { axis: 1, commands: ['pause'] }, rules).state;
    expect(stopped.screen).toBe('paused');
    expect(stopped.ball).toEqual(flying().ball);
    expect(stopped.paddleX).toBe(flying().paddleX);
    expect(run(stopped, { axis: 1, commands: [] }, 1)).toMatchObject({ screen: 'paused', ball: flying().ball, paddleX: flying().paddleX });
  });

  it('ignores pause on every other screen', () => {
    for (const screen of ['menu', 'instructions', 'about', 'difficulty', 'ready', 'building', 'gameOver', 'paused'] as const) {
      const state: GameState = { ...createGame(rules, 1), screen, pause: screen === 'building' ? 2 : 0 };
      expect(step(state, pause, rules).state.screen).toBe(screen);
    }
  });

  it('stays paused without a key, and confirm starts a three second countdown', () => {
    const stopped = step(flying(), pause, rules).state;
    expect(run(stopped, idle, 5).screen).toBe('paused');
    const counting = step(stopped, confirm, rules).state;
    expect(counting).toMatchObject({ screen: 'countdown', pause: rules.resumeSeconds });
  });

  it('shows 3, 2, 1, ignores input, then plays on exactly where it stopped', () => {
    const before = flying();
    let state = step(step(before, pause, rules).state, confirm, rules).state;
    const shown: number[] = [];
    for (let i = 0; i < 400 && state.screen === 'countdown'; i++) {
      const number = Math.ceil(state.pause);
      if (shown.at(-1) !== number) shown.push(number);
      state = step(state, { axis: 1, commands: ['confirm'] }, rules).state;
    }
    expect(shown).toEqual([3, 2, 1]);
    expect(state.screen).toBe('playing');
    expect(state.ball).toEqual(before.ball);
    expect(state.paddleX).toBe(before.paddleX);
    expect(step(state, idle, rules).state.ball.y).toBeCloseTo(before.ball.y + before.ball.vy * STEP_SECONDS);
  });

  it('keeps the field while a game is in progress', () => {
    for (const screen of ['paused', 'countdown'] as const) {
      expect(mayChangeField({ ...createGame(rules, 1), screen })).toBe(false);
    }
  });
});

it('pauses again when focus is lost during the countdown', () => {
  const start = createGame(rules, 1);
  const counting = { ...start, screen: 'countdown' as const, pause: 2 };
  const out = step(counting, { axis: 0, commands: ['pause'] }, rules);
  expect(out.state.screen).toBe('paused');
  expect(out.state.ball).toEqual(counting.ball);
});
