import { expect, it } from 'vitest';
import { rules } from '../config/rules';
import { createGame, type GameState } from '../core/game';
import { listenToKeyboard } from './keyboard';

function setUp(screen: GameState['screen'] = 'ready') {
  const element = new EventTarget();
  const keyboard = listenToKeyboard(element as HTMLElement, () => ({ ...createGame(rules, 1), screen }));
  const send = (type: 'keydown' | 'keyup', code: string, repeat = false): void => {
    element.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code, key: code, repeat }));
  };
  return { keyboard, send };
}

it('moves while an arrow is held; both together cancel out', () => {
  const { keyboard, send } = setUp();
  send('keydown', 'ArrowLeft');
  expect(keyboard.axis()).toBe(-1);
  send('keydown', 'ArrowRight');
  expect(keyboard.axis()).toBe(0);
  send('keyup', 'ArrowLeft');
  expect(keyboard.axis()).toBe(1);
});

it('forgets held keys when cleared, and picks up one that is still down', () => {
  const { keyboard, send } = setUp();
  send('keydown', 'ArrowRight');
  keyboard.clear();
  expect(keyboard.axis()).toBe(0);
  send('keydown', 'ArrowRight', true);
  expect(keyboard.axis()).toBe(1);
});

it('confirms once per key press, however long it is held', () => {
  const { keyboard, send } = setUp();
  send('keydown', 'KeyA');
  send('keydown', 'KeyA', true);
  expect(keyboard.takeCommands()).toEqual(['confirm']);
  expect(keyboard.takeCommands()).toEqual([]);
});

it('stops listening when destroyed', () => {
  const { keyboard, send } = setUp();
  keyboard.destroy();
  send('keydown', 'ArrowLeft');
  expect(keyboard.axis()).toBe(0);
});

it('chooses with digits, also on the numpad, and moves with up and down, only on the difficulty screen', () => {
  const { keyboard, send } = setUp('difficulty');
  for (const code of ['Digit1', 'Numpad2', 'Digit3', 'ArrowUp', 'ArrowDown', 'Enter']) send('keydown', code);
  expect(keyboard.takeCommands()).toEqual(['choose1', 'choose2', 'choose3', 'up', 'down', 'confirm']);
  const other = setUp('menu');
  other.send('keydown', 'Digit1');
  expect(other.keyboard.takeCommands()).toEqual(['confirm']);
});

it('switches the sound with S or 3 on the menu only, and any other key still confirms', () => {
  const menu = setUp('menu');
  for (const code of ['KeyS', 'Digit3', 'Numpad3']) menu.send('keydown', code);
  menu.send('keydown', 'KeyQ');
  expect(menu.keyboard.takeCommands()).toEqual(['toggleSound', 'toggleSound', 'toggleSound', 'confirm']);
  const other = setUp('gameOver');
  other.send('keydown', 'KeyS');
  expect(other.keyboard.takeCommands()).toEqual(['confirm']);
});

it('opens the instructions with I, H or 2 on the menu only', () => {
  const menu = setUp('menu');
  for (const code of ['KeyI', 'KeyH', 'Digit2', 'Numpad2']) menu.send('keydown', code);
  expect(menu.keyboard.takeCommands()).toEqual(['openInstructions', 'openInstructions', 'openInstructions', 'openInstructions']);
  const other = setUp('gameOver');
  other.send('keydown', 'KeyI');
  expect(other.keyboard.takeCommands()).toEqual(['confirm']);
});

it('opens About with A or 4 on the menu only, and Escape leaves the about page', () => {
  const menu = setUp('menu');
  for (const code of ['KeyA', 'Digit4', 'Numpad4']) menu.send('keydown', code);
  expect(menu.keyboard.takeCommands()).toEqual(['openAbout', 'openAbout', 'openAbout']);
  const other = setUp('gameOver');
  other.send('keydown', 'KeyA');
  expect(other.keyboard.takeCommands()).toEqual(['confirm']);
  const page = setUp('about');
  page.send('keydown', 'Escape');
  for (const code of ['KeyA', 'Digit4', 'Space']) page.send('keydown', code);
  expect(page.keyboard.takeCommands()).toEqual(['back', 'confirm', 'confirm', 'confirm']);
});

it('leaves the instructions page with Escape, counts Escape as any key elsewhere, and any other key confirms on the page', () => {
  const back = setUp('instructions');
  back.send('keydown', 'Escape');
  expect(back.keyboard.takeCommands()).toEqual(['back']);
  for (const screen of ['menu', 'ready', 'gameOver'] as const) {
    const { keyboard, send } = setUp(screen);
    send('keydown', 'Escape');
    expect(keyboard.takeCommands()).toEqual(['confirm']);
  }
  const playing = setUp('playing');
  playing.send('keydown', 'Escape');
  expect(playing.keyboard.takeCommands()).toEqual([]);
  const page = setUp('instructions');
  for (const code of ['KeyI', 'Digit2', 'Space', 'Enter']) page.send('keydown', code);
  expect(page.keyboard.takeCommands()).toEqual(['confirm', 'confirm', 'confirm', 'confirm']);
});

it('confirms on any key while paused, and does nothing during the countdown', () => {
  const paused = setUp('paused');
  paused.send('keydown', 'KeyX');
  expect(paused.keyboard.takeCommands()).toEqual(['confirm']);
  const counting = setUp('countdown');
  counting.send('keydown', 'KeyX');
  expect(counting.keyboard.takeCommands()).toEqual([]);
});
