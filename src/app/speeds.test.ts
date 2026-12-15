import { expect, it } from 'vitest';
import { rules, uprightRules } from '../config/rules';
import { createGame } from '../core/game';
import { pickRules } from './field';
import { builtInSpeeds, fieldsWith, isConfigMode, isConfigModeWithData, parseSpeeds, readSpeeds, STORAGE_KEY, validSpeeds } from './speeds';

const store = (value: string | null) => ({ getItem: (key: string) => (key === STORAGE_KEY ? value : null) });

it('opens the panel only for mode=config, in any case', () => {
  expect(isConfigMode('?mode=config')).toBe(true);
  expect(isConfigMode('?MODE=Config')).toBe(true);
  expect(isConfigMode('?mode=retro')).toBe(false);
  expect(isConfigMode('')).toBe(false);
});

it('reads stored speeds and ignores missing, broken or out-of-range ones', () => {
  expect(readSpeeds(store(JSON.stringify({ wide: [90, 120, 150], upright: [130, 170, 210] })))).toEqual({ wide: [90, 120, 150], upright: [130, 170, 210] });
  expect(readSpeeds(store(null))).toBeUndefined();
  expect(readSpeeds(store('not json'))).toBeUndefined();
  expect(readSpeeds(store(JSON.stringify({ wide: [90, 120], upright: [130, 170, 210] })))).toBeUndefined();
  expect(readSpeeds(store(JSON.stringify({ wide: [90, 120, 481], upright: [130, 170, 210] })))).toBeUndefined();
  expect(readSpeeds(store(JSON.stringify({ wide: [19, 120, 150], upright: [130, 170, 210] })))).toBeUndefined();
  expect(readSpeeds(undefined)).toBeUndefined();
});

it('accepts 20 to 480 px/s only', () => {
  expect(validSpeeds({ wide: [20, 132, 480], upright: [140, 185, 231] })).toBe(true);
  expect(validSpeeds({ wide: [Number.NaN, 132, 165], upright: [140, 185, 231] })).toBe(false);
  expect(validSpeeds({ wide: [100.5, 132, 165], upright: [140, 185, 231] })).toBe(false);
});

it('puts the speeds into both fields and keeps the rest of the rules', () => {
  const fields = fieldsWith({ wide: [90, 120, 150], upright: [130, 170, 210] });
  expect(fields.wide.ball.speeds).toEqual([90, 120, 150]);
  expect(fields.upright.ball.speeds).toEqual([130, 170, 210]);
  expect(fields.wide.field).toBe(rules.field);
  expect(fields.upright.field).toBe(uprightRules.field);
  expect(fieldsWith().wide.ball.speeds).toEqual(builtInSpeeds.wide);
  expect(pickRules(false, 800, 600, fields)).toBe(fields.wide);
  expect(pickRules(true, 375, 812, fields)).toBe(fields.upright);
  expect(() => createGame(fieldsWith({ wide: [480, 480, 480], upright: [480, 480, 480] }).wide, 1)).not.toThrow();
});

it('finds mode=config inside the data parameter of a web resource', () => {
  expect(isConfigModeWithData('?data=mode%3Dconfig')).toBe(true);
  expect(isConfigModeWithData('?mode=config')).toBe(true);
  expect(isConfigModeWithData('?data=mode%3Dretro')).toBe(false);
  expect(isConfigModeWithData('?orglcid=1033')).toBe(false);
});

it('parses speeds from the settings row', () => {
  expect(parseSpeeds(JSON.stringify({ wide: [90, 120, 150], upright: [130, 170, 210] }))).toEqual({ wide: [90, 120, 150], upright: [130, 170, 210] });
  expect(parseSpeeds(undefined)).toBeUndefined();
  expect(parseSpeeds('{"wide":[1,2,3],"upright":[130,170,210]}')).toBeUndefined();
});
