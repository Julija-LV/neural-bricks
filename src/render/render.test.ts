import { expect, it } from 'vitest';
import { createGame, type GameState } from '../core/game';
import { rules, uprightRules } from '../config/rules';
import { ownTheme, retroTheme as theme } from '../config/theme';
import { aboutLayout, backgroundOf, choiceAt, choiceBoxes, colourOfRow, contrast, dimmed, instructionsLayout, menuBoxes, menuItemAt, messageRow, readableOn, render, screenSize } from './render';

it('keeps the original screen and text row', () => {
  expect(screenSize(rules)).toEqual({ width: 320, height: 200 });
  expect(messageRow(rules)).toBe(120);
});

it('sizes the upright field and puts the text between wall and paddle', () => {
  expect(screenSize(uprightRules)).toEqual({ width: 224, height: 360 });
  const row = messageRow(uprightRules);
  expect(row).toBeGreaterThan(uprightRules.wall.top + uprightRules.wall.points.length * uprightRules.wall.brickHeight);
  expect(row + 16).toBeLessThan(uprightRules.paddle.y);
});

it('gives each original row its own colour and the upright rows pairs', () => {
  const colours = theme.bricks.length;
  expect([0, 1, 2, 3].map((row) => colourOfRow(row, 4, colours))).toEqual([0, 1, 2, 3]);
  expect([0, 1, 2, 3, 4, 5, 6, 7].map((row) => colourOfRow(row, 8, colours))).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
});

/** A generous width per character: wider than both fonts at 8 px. */
const CHAR_WIDTH = 5;

/** A recording stand-in for a canvas context: counts every call and ignores property writes. */
function stubContext(): { ctx: CanvasRenderingContext2D; calls: Record<string, number> } {
  const calls: Record<string, number> = {};
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (target, name: string) => (name === 'measureText' ? (text: string) => ({ width: text.length * CHAR_WIDTH }) : name in target ? target[name] : (...args: unknown[]) => { void args; calls[name] = (calls[name] ?? 0) + 1; }),
    set: (target, name: string, value) => { target[name] = value; return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

it('draws the own look with rounded shapes on both fields', () => {
  for (const r of [rules, uprightRules]) {
    const { ctx, calls } = stubContext();
    render(ctx, { ...createGame(r, 1), screen: 'ready' }, r, ownTheme);
    expect(calls.roundRect).toBeGreaterThan(0);
  }
});

it('draws the retro look without rounded rectangles', () => {
  for (const r of [rules, uprightRules]) {
    const { ctx, calls } = stubContext();
    render(ctx, createGame(r, 1), r, theme);
    expect(calls.roundRect).toBeUndefined();
  }
});

it('draws the menu and the game over screen with their texts in both looks', () => {
  const menu = createGame(rules, 1);
  const over: GameState = { ...menu, screen: 'gameOver', score: 120 };
  for (const t of [theme, ownTheme]) {
    for (const state of [menu, over]) {
      const drawn: string[] = [];
      const { ctx } = stubContext();
      const spy = new Proxy(ctx, {
        get: (target, name: string) =>
          name === 'fillText' ? (value: string) => { drawn.push(value); } : (target as unknown as Record<string, unknown>)[name],
      });
      render(spy, state, rules, t);
      const { texts } = t;
      if (state === menu) expect(drawn).toEqual(expect.arrayContaining([texts.title, texts.start, texts.menuKey]));
      else expect(drawn).toContain(texts.finalScore + (t === theme ? '00120' : '120'));
    }
  }
});

it('draws the difficulty screen and READY with their texts in both looks, with the boxes inside the field', () => {
  for (const r of [rules, uprightRules]) {
    for (const t of [theme, ownTheme]) {
      const choosing: GameState = { ...createGame(r, 1), screen: 'difficulty' };
      for (const state of [choosing, { ...choosing, screen: 'ready' as const }]) {
        const drawn: string[] = [];
        const { ctx } = stubContext();
        const spy = new Proxy(ctx, {
          get: (target, name: string) =>
            name === 'fillText' ? (value: string) => { drawn.push(value); } : (target as unknown as Record<string, unknown>)[name],
        });
        render(spy, state, r, t);
        if (state.screen === 'difficulty') expect(drawn).toEqual(expect.arrayContaining([t.texts.challenge, ...t.texts.choices]));
        else expect(drawn).toContain(t === theme ? 'READY 1 ?' : 'Ready');
      }
      const boxes = choiceBoxes(r, t);
      for (const box of boxes) {
        expect(box.x).toBeGreaterThanOrEqual(r.field.left);
        expect(box.x + box.width).toBeLessThanOrEqual(r.field.right);
        expect(box.y + box.height).toBeLessThan(r.paddle.y);
      }
      expect(boxes[0].y + boxes[0].height).toBeLessThanOrEqual(boxes[1].y);
      expect(boxes[1].y + boxes[1].height).toBeLessThanOrEqual(boxes[2].y);
    }
  }
});

it('choiceAt finds each drawn choice and forgives a near miss, in both looks and fields', () => {
    for (const r of [rules, uprightRules]) {
      for (const t of [theme, ownTheme]) {
        const boxes = choiceBoxes(r, t);
        boxes.forEach((box, index) => {
          const middle = box.y + box.height / 2;
          expect(choiceAt(r, t, box.x + box.width / 2, middle)).toBe(index);
          expect(choiceAt(r, t, r.field.left + 1, middle)).toBe(index);
        });
        expect(choiceAt(r, t, r.field.left + 1, boxes[0].y - 2)).toBe(0);
        expect(choiceAt(r, t, r.field.left + 1, boxes[2].y + boxes[2].height + 2)).toBe(2);
        expect(choiceAt(r, t, r.field.left + 1, boxes[0].y - 3 * boxes[0].height)).toBeUndefined();
        expect(choiceAt(r, t, r.field.left - 1, boxes[1].y + 1)).toBeUndefined();
      }
    }
});

it('draws the building screen without ball and READY, and a level 2 READY and background in both looks', () => {
  for (const t of [theme, ownTheme]) {
    const draw = (state: GameState) => {
      const drawn: string[] = [];
      const fills: string[] = [];
      const { ctx } = stubContext();
      const spy = new Proxy(ctx, {
        get: (target, name: string) =>
          name === 'fillText' ? (value: string) => { drawn.push(value); }
          : name === 'fillRect' ? (...a: unknown[]) => { fills.push((target as unknown as { fillStyle: string }).fillStyle); void a; }
          : name === 'arc' ? () => { drawn.push('<arc>'); }
          : (target as unknown as Record<string, unknown>)[name],
      });
      render(spy, state, rules, t);
      return { drawn, fills };
    };
    const building: GameState = { ...createGame(rules, 1), screen: 'building', level: 1, score: 5, bricks: rules.wall.points.map((_, row) => Array<boolean>(rules.wall.columns).fill(row < 2)) };
    const b = draw(building);
    expect(b.drawn).not.toContain(t === theme ? 'READY 1 ?' : 'Ready');
    const playingArcs = draw({ ...building, screen: 'playing' }).drawn.filter((d) => d === '<arc>').length;
    expect(b.drawn.filter((d) => d === '<arc>').length).toBeLessThan(playingArcs);
    const two = draw({ ...createGame(rules, 1), screen: 'ready', level: 2 });
    expect(two.drawn).toContain(t === theme ? 'READY 2 ?' : 'Ready');
    expect(two.fills).toContain(t.levelBackgrounds[1]);
    expect(two.fills).not.toContain(t.levelBackgrounds[0]);
  }
});

it('picks level backgrounds in turn and keeps small text readable on each', () => {
  for (const t of [theme, ownTheme]) {
    expect(backgroundOf(t, 1)).toBe(t.background);
    expect(backgroundOf(t, 5)).toBe(t.levelBackgrounds[0]);
    expect(backgroundOf(t, 3)).toBe(t.levelBackgrounds[2]);
    for (const bg of t.levelBackgrounds) {
      expect(contrast(readableOn(t.text, bg), bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(readableOn(t.paddle, bg), bg)).toBeGreaterThanOrEqual(4.5);
    }
  }
  expect(readableOn(theme.text, theme.background)).toBe(theme.text);
});

/** The texts a render draws, in order. */
function textsDrawn(state: GameState, r: typeof rules, t: typeof theme): string[] {
  const drawn: string[] = [];
  const { ctx } = stubContext();
  const spy = new Proxy(ctx, {
    get: (target, name: string) =>
      name === 'fillText' ? (value: string) => { drawn.push(value); } : (target as unknown as Record<string, unknown>)[name],
  });
  render(spy, state, r, t);
  return drawn;
}

const drawnMenu = (r: typeof rules, t: typeof theme): string[] => textsDrawn(createGame(r, 1), r, t);

it('draws the menu items in both looks and fields, inside the field, clear of Start and of each other', () => {
  for (const r of [rules, uprightRules]) {
    for (const t of [theme, ownTheme]) {
      for (const soundOn of [true, false]) {
        const drawn = textsDrawn({ ...createGame(r, 1), soundOn }, r, t);
        expect(drawn).toEqual(expect.arrayContaining([t.texts.instructions, soundOn ? t.texts.soundOn : t.texts.soundOff]));
      }
      const boxes = menuBoxes(r, t);
      for (const box of [boxes.instructions, boxes.about, boxes.sound]) {
        expect(box.x).toBeGreaterThanOrEqual(r.field.left);
        expect(box.x + box.width).toBeLessThanOrEqual(r.field.right);
        expect(box.y + box.height).toBeLessThan(r.paddle.y);
      }
      const { sound, instructions, about } = boxes;
      const apart = (a: typeof sound, b: typeof sound): boolean => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
      expect(apart(instructions, sound) && apart(instructions, about) && apart(about, sound)).toBe(true);
      expect(menuItemAt(r, t, about.x + 1, about.y + 1)).toBe('about');
      expect(drawnMenu(r, t)).toContain(t.texts.about);
      if (t === ownTheme) for (const box of [instructions, about, sound]) expect(box.width).toBeGreaterThanOrEqual(52);
      expect(menuItemAt(r, t, sound.x + 1, sound.y + 1)).toBe('sound');
      expect(menuItemAt(r, t, instructions.x + 1, instructions.y + 1)).toBe('instructions');
      expect(menuItemAt(r, t, sound.x + 1, sound.y - 1)).not.toBe('sound');
      expect(menuItemAt(r, t, r.field.left + 1, r.field.top + 1)).toBeUndefined();
      // The menu key hint stays below both items.
      const row = messageRow(r);
      expect(Math.max(instructions.y + instructions.height, sound.y + sound.height, about.y + about.height)).toBeLessThanOrEqual(t === theme ? row + 5 * 8 : r.paddle.y);
    }
  }
});

it('draws the instructions page with all its texts in both looks and fields', () => {
  for (const r of [rules, uprightRules]) {
    for (const t of [theme, ownTheme]) {
      for (const texts of [t.texts, { ...t.texts, instructionsKeys: t.texts.instructionsTouch, instructionsBack: t.texts.instructionsBackTap }]) {
        const themed = { ...t, texts };
        const drawn = textsDrawn({ ...createGame(r, 1), screen: 'instructions' }, r, themed);
        expect(drawn).toContain(texts.instructionsTitle);
        expect(drawn).toContain(texts.instructionsBack);
        // Every line is drawn, whole or wrapped into rows that make it up again.
        expect(drawn.join(' ')).toContain(texts.instructionsKeys[0]);
        const joined = drawn.join(' ');
        for (const line of texts.instructionsKeys.filter((l) => l !== '')) expect(joined).toContain(line);
        // No wall, no start text.
        expect(drawn).not.toContain(texts.start);
      }
    }
  }
});

it('lays the instructions page out inside the field, above the paddle, without overlaps', () => {
  for (const r of [rules, uprightRules]) {
    for (const t of [theme, ownTheme]) {
      for (const texts of [t.texts, { ...t.texts, instructionsKeys: t.texts.instructionsTouch, instructionsBack: t.texts.instructionsBackTap }]) {
        const { ctx } = stubContext();
        const page = instructionsLayout(ctx, r, { ...t, texts });
        const fieldWidth = r.field.right - r.field.left;
        const lines = [page.title, ...page.rows, page.hint];
        for (const line of lines) {
          expect(line.text.length * CHAR_WIDTH).toBeLessThanOrEqual(fieldWidth);
          expect(line.y - 4).toBeGreaterThanOrEqual(r.field.top);
          expect(line.y + 4).toBeLessThan(r.paddle.y);
        }
        const { picture } = page;
        expect(picture.x).toBeGreaterThanOrEqual(r.field.left);
        expect(picture.x + picture.width).toBeLessThanOrEqual(r.field.right);
        expect(picture.y).toBeGreaterThanOrEqual(r.field.top);
        expect(picture.y + picture.height).toBeLessThan(r.paddle.y);
        // Lines run top to bottom, and the picture sits between its two groups of lines.
        const ys = lines.map((line) => line.y);
        expect(ys).toEqual([...ys].sort((a, b) => a - b));
        const before = page.rows.filter((row) => row.y < picture.y);
        const after = page.rows.filter((row) => row.y > picture.y);
        expect(before.length + after.length).toBe(page.rows.length);
        expect(before.at(-1)?.y ?? 0).toBeLessThan(picture.y);
        expect(after[0]?.y ?? Infinity).toBeGreaterThan(picture.y + picture.height);
        expect(page.hint.y).toBeGreaterThan(page.rows.at(-1)?.y ?? 0);
      }
    }
  }
});

it('draws the about page with all its texts, inside the field and above the paddle, in both looks and fields', () => {
  for (const r of [rules, uprightRules]) {
    for (const t of [theme, ownTheme]) {
      const drawn = textsDrawn({ ...createGame(r, 1), screen: 'about' }, r, t);
      expect(drawn).toContain(t.texts.aboutTitle);
      expect(drawn).toContain(t.texts.aboutBack);
      const joined = drawn.join(' ');
      for (const line of t.texts.aboutLines.filter((l) => l !== '')) expect(joined).toContain(line);
      expect(drawn).not.toContain(t.texts.start);
      const { ctx } = stubContext();
      const page = aboutLayout(ctx, r, t);
      const fieldWidth = r.field.right - r.field.left;
      const lines = [page.title, ...page.rows, page.hint];
      for (const line of lines) {
        expect(line.text.length * CHAR_WIDTH).toBeLessThanOrEqual(fieldWidth);
        expect(line.y - 4).toBeGreaterThanOrEqual(r.field.top);
        expect(line.y + 4).toBeLessThan(r.paddle.y);
      }
      const ys = lines.map((line) => line.y);
      expect(ys).toEqual([...ys].sort((a, b) => a - b));
    }
  }
});

it('draws the instructions page without a wall, paddle or ball, and the retro look without rounded shapes', () => {
  for (const r of [rules, uprightRules]) {
    const { ctx, calls } = stubContext();
    render(ctx, { ...createGame(r, 1), screen: 'instructions' }, r, theme);
    expect(calls.roundRect).toBeUndefined();
    const own = stubContext();
    render(own.ctx, { ...createGame(r, 1), screen: 'instructions' }, r, ownTheme);
    expect(own.calls.roundRect).toBeGreaterThan(0);
    // The three zones and three arrows.
    expect(own.calls.fill).toBeGreaterThanOrEqual(6);
  }
});

it('keeps the instructions text readable on its background in both looks', () => {
  for (const t of [theme, ownTheme]) {
    expect(contrast(readableOn(t.text, backgroundOf(t, 1)), backgroundOf(t, 1))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.paddle, backgroundOf(t, 1))).toBeGreaterThanOrEqual(4.5);
  }
});

it('orders the own menu pills like the retro menu: How to play, Sound, About', () => {
  for (const r of [rules, uprightRules]) {
    const boxes = menuBoxes(r, ownTheme);
    expect(boxes.instructions.x).toBeLessThan(boxes.sound.x);
    expect(boxes.sound.x).toBeLessThan(boxes.about.x);
  }
});

it('draws the pause screen and the countdown in both looks, with readable text on the dimmed field', () => {
  for (const t of [theme, ownTheme]) {
    for (const r of [rules, uprightRules]) {
      const paused: GameState = { ...createGame(r, 1), screen: 'paused' };
      const counting: GameState = { ...createGame(r, 1), screen: 'countdown', pause: 2.5 };
      const first = stubContext();
      render(first.ctx, paused, r, t);
      expect(first.calls.fillText).toBeGreaterThanOrEqual(2);
      const second = stubContext();
      render(second.ctx, counting, r, t);
      expect(second.calls.fillText).toBeGreaterThanOrEqual(1);
    }
    for (const level of [1, 2, 3, 4]) {
      const field = dimmed(backgroundOf(t, level));
      expect(contrast(readableOn(t.look === 'own' ? t.paddle : t.text, field), field)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(readableOn(t.text, field), field)).toBeGreaterThanOrEqual(4.5);
    }
  }
});

/** The fill colours a render uses. */
function fillsOf(state: GameState, r: typeof rules, t: typeof theme): string[] {
  const fills: string[] = [];
  const { ctx } = stubContext();
  const spy = new Proxy(ctx, {
    get: (target, name: string) =>
      name === 'fillRect' ? () => { fills.push((target as unknown as { fillStyle: string }).fillStyle); } : (target as unknown as Record<string, unknown>)[name],
  });
  render(spy, state, r, t);
  return fills;
}

it('shows the next ball on READY in both looks and fields, and the first ball on a new game', () => {
  for (const r of [rules, uprightRules]) {
    for (const t of [theme, ownTheme]) {
      const first = textsDrawn({ ...createGame(r, 1), screen: 'ready' }, r, t);
      expect(first).toContain('Ball 1 of 3');
      const second = textsDrawn({ ...createGame(r, 1), screen: 'ready', ballNumber: 2 }, r, t);
      expect(second).toContain('Ball 2 of 3');
      expect(textsDrawn({ ...createGame(r, 1), screen: 'gameOver' }, r, t).some((d) => d.startsWith('Ball '))).toBe(false);
      expect(textsDrawn({ ...createGame(r, 1), screen: 'playing' }, r, t)).not.toContain('Ball 1 of 3');
      // The line sits between the READY text and the paddle.
      expect(messageRow(r) + 8).toBeLessThan(r.paddle.y);
    }
  }
});

it('tints the field while a lost ball flashes, in both looks', () => {
  for (const t of [theme, ownTheme]) {
    const calm = fillsOf({ ...createGame(rules, 1), screen: 'ready' }, rules, t);
    const flashing = fillsOf({ ...createGame(rules, 1), screen: 'ready', flash: 0.2 }, rules, t);
    expect(calm).not.toContain(t.flash);
    expect(flashing).toContain(t.flash);
  }
  expect(theme.flash).toBe('#aa0000');
  expect(ownTheme.flash).toBe('#e8735a');
  expect(contrast(readableOn(theme.text, theme.flash), theme.flash)).toBeGreaterThanOrEqual(4.5);
});

it('keeps own-look text readable on the flash over every level background', () => {
  const mix = (a: string, b: string, alpha: number): string => {
    const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
    return '#' + [1, 3, 5].map((i) => Math.round(channel(a, i) * alpha + channel(b, i) * (1 - alpha)).toString(16).padStart(2, '0')).join('');
  };
  for (let level = 1; level <= ownTheme.levelBackgrounds.length; level++) {
    const flashed = mix(ownTheme.flash, backgroundOf(ownTheme, level), ownTheme.flashOpacity);
    expect(contrast(ownTheme.paddle, flashed)).toBeGreaterThanOrEqual(4.5);
  }
});
