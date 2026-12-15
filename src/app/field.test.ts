import { expect, it } from 'vitest';
import { rules, uprightRules } from '../config/rules';
import { createGame, step } from '../core/game';
import { mayChangeField, pickRules, toGame } from './field';

it('gives only a touch screen held upright the tall field', () => {
  expect(pickRules(true, 375, 812)).toBe(uprightRules);
  expect(pickRules(true, 812, 375)).toBe(rules);
  expect(pickRules(false, 375, 812)).toBe(rules);
});

it('changes the field only before the first serve of a game', () => {
  const menu = createGame(rules, 1);
  expect(mayChangeField(menu)).toBe(true);
  expect(mayChangeField({ ...menu, screen: 'instructions' })).toBe(true);
  expect(mayChangeField({ ...menu, screen: 'about' })).toBe(true);
  const choosing = step(menu, { axis: 0, commands: ['confirm'] }, rules).state;
  expect(choosing.screen).toBe('difficulty');
  expect(mayChangeField(choosing)).toBe(true);
  const fresh = step(choosing, { axis: 0, commands: ['confirm'] }, rules).state;
  expect(mayChangeField(fresh)).toBe(true);
  expect(mayChangeField(step(fresh, { axis: 0, commands: ['confirm'] }, rules).state)).toBe(false);
  expect(mayChangeField({ ...fresh, ballNumber: 2 })).toBe(false);
  expect(mayChangeField({ ...fresh, score: 20 })).toBe(false);
  expect(mayChangeField({ ...fresh, screen: 'gameOver' })).toBe(false);
});

it('maps the canvas edges to the edges of the game', () => {
  const box = { left: 10, top: 20, width: 448, height: 720 };
  expect(toGame(10, 20, box, uprightRules)).toEqual({ x: 0, y: 0 });
  expect(toGame(458, 740, box, uprightRules)).toEqual({ x: 224, y: 360 });
  expect(toGame(234, 20, box, rules).x).toBe(160);
});
