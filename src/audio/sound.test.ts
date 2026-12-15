import { expect, it } from 'vitest';
import { ownTheme, retroTheme } from '../config/theme';
import type { GameEvent } from '../core/game';
import { createPlayer, tonesFor } from './sound';

const themes = [retroTheme, ownTheme];

it('gives one tone to each of paddle, wall and brick events, and none to serve, shrink or game over', () => {
  for (const t of themes) {
    expect(tonesFor([{ type: 'paddleHit' }], t, 4)).toEqual([t.sounds.paddle]);
    expect(tonesFor([{ type: 'wallHit' }], t, 4)).toEqual([t.sounds.wall]);
    expect(tonesFor([{ type: 'brickBroken', row: 0, column: 3 }], t, 4)).toHaveLength(1);
    const silent: GameEvent[] = [{ type: 'ballServed' }, { type: 'paddleShrunk' }, { type: 'gameOver' }, { type: 'wallCleared' }];
    expect(tonesFor(silent, t, 4)).toEqual([]);
  }
});

it('plays every event of a step in order', () => {
  const events: GameEvent[] = [{ type: 'wallHit' }, { type: 'brickBroken', row: 3, column: 0 }, { type: 'paddleHit' }];
  expect(tonesFor(events, retroTheme, 4)).toEqual([retroTheme.sounds.wall, retroTheme.sounds.brick[3], retroTheme.sounds.paddle]);
});

it('pitches bricks by row on the original wall: top row 1200 Hz, bottom row 800 Hz in retro', () => {
  const hz = (row: number, t = retroTheme, rows = 4) => tonesFor([{ type: 'brickBroken', row, column: 0 }], t, rows)[0]?.frequency;
  expect([0, 1, 2, 3].map((row) => hz(row))).toEqual([1200, 1067, 933, 800]);
  const own = [0, 1, 2, 3].map((row) => hz(row, ownTheme) ?? 0);
  expect([...own].sort((a, b) => b - a)).toEqual(own);
});

it('shares the brick tones out in pairs on the eight-row upright wall', () => {
  for (const t of themes) {
    const hz = [0, 1, 2, 3, 4, 5, 6, 7].map((row) => tonesFor([{ type: 'brickBroken', row, column: 0 }], t, 8)[0]?.frequency);
    expect(hz).toEqual([0, 0, 1, 1, 2, 2, 3, 3].map((i) => t.sounds.brick[i]?.frequency));
  }
});

it('slides down for a lost ball and plays gameOver silently after it', () => {
  for (const t of themes) {
    const tones = tonesFor([{ type: 'ballLost' }, { type: 'gameOver' }], t, 4);
    expect(tones).toEqual([t.sounds.lost]);
    expect(tones[0]?.to).toBeLessThan(tones[0]?.frequency ?? 0);
    expect(tones[0]?.seconds).toBe(0.5);
  }
});

it('gives one rising chirp per built row, higher for later rows, on both fields', () => {
  for (const t of themes) {
    for (const rows of [4, 8]) {
      const hz = Array.from({ length: rows }, (_, row) => tonesFor([{ type: 'rowBuilt', row }], t, rows)).map((tones) => {
        expect(tones).toHaveLength(1);
        return tones[0]?.frequency ?? 0;
      });
      for (let i = 1; i < rows; i++) expect(hz[i]).toBeGreaterThanOrEqual(hz[i - 1] ?? 0);
      expect(hz[rows - 1]).toBeGreaterThan(hz[0] ?? 0);
    }
  }
});

it('plays nothing when nothing happened (sound off is handled by mount, which does not call the player)', () => {
  expect(tonesFor([], retroTheme, 4)).toEqual([]);
});

it('stays silent and never throws without Web Audio, and cleans up', () => {
  const saved = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {};
  try {
    const element = new EventTarget() as unknown as HTMLElement;
    const player = createPlayer(element);
    element.dispatchEvent(new Event('pointerup'));
    expect(() => player.play([{ wave: 'square', frequency: 500, seconds: 0.02, volume: 0.08 }])).not.toThrow();
    expect(() => player.destroy()).not.toThrow();
  } finally {
    (globalThis as { window?: unknown }).window = saved;
  }
});
