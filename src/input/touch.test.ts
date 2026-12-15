import { expect, it } from 'vitest';
import { rules } from '../config/rules';
import { createGame, type GameState } from '../core/game';
import { combine } from './controls';
import { listenToTouch } from './touch';

// The paddle starts with its middle at game x 160; screen x = game x + 100.
// Screen y = game y + 20.
function setUp(screen: GameState['screen'] = 'ready') {
  const element = Object.assign(new EventTarget(), { focus: () => {} });
  const touch = listenToTouch(element as unknown as HTMLElement, () => ({ ...createGame(rules, 1), screen }), (x, y) => ({ x: x - 100, y: y - 20 }), (x, y) => (y >= 100 && y < 120 ? ((Math.floor((x - 0) / 100) % 3) as 0 | 1 | 2) : undefined), (x, y) => (y >= 50 && y < 60 ? (x < 100 ? 'instructions' : x < 200 ? 'about' : 'sound') : undefined));
  const send = (type: string, clientX: number, pointerId = 1, pointerType = 'touch', clientY = 0, button = 0): void => {
    element.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { clientX, clientY, pointerId, pointerType, button }));
  };
  return { touch, send, element };
}

it('runs towards the finger until it lifts', () => {
  const { touch, send } = setUp();
  send('pointerdown', 150);
  expect(touch.axis()).toBe(-1);
  send('pointerup', 150);
  expect(touch.axis()).toBe(0);
  send('pointerdown', 450);
  expect(touch.axis()).toBe(1);
  send('pointercancel', 450);
  expect(touch.axis()).toBe(0);
});

it('stops under the finger and follows it when it slides', () => {
  const { touch, send } = setUp();
  send('pointerdown', 262);
  expect(touch.axis()).toBe(0);
  send('pointermove', 450);
  expect(touch.axis()).toBe(1);
});

it('follows the finger put down last', () => {
  const { touch, send } = setUp();
  send('pointerdown', 150, 1);
  send('pointerdown', 450, 2);
  expect(touch.axis()).toBe(1);
  send('pointerup', 450, 2);
  expect(touch.axis()).toBe(-1);
});

it('confirms with a tap, but not while playing', () => {
  const waiting = setUp('ready');
  waiting.send('pointerdown', 150);
  expect(waiting.touch.takeCommands()).toEqual(['confirm']);
  const playing = setUp('playing');
  playing.send('pointerdown', 150);
  expect(playing.touch.takeCommands()).toEqual([]);
});

it('works every screen between games with a left click, but never moves the paddle', () => {
  for (const screen of ['menu', 'ready', 'gameOver'] as const) {
    const { touch, send } = setUp(screen);
    send('pointerdown', 150, 1, 'mouse');
    expect(touch.axis()).toBe(0);
    expect(touch.takeCommands()).toEqual(['confirm']);
  }
  const choosing = setUp('difficulty');
  choosing.send('pointerdown', 300, 1, 'mouse', 125);
  expect(choosing.touch.takeCommands()).toEqual(['choose3']);
  const right = setUp('menu');
  right.send('pointerdown', 150, 1, 'mouse', 0, 2);
  expect(right.touch.takeCommands()).toEqual([]);
  const playing = setUp('playing');
  playing.send('pointerdown', 150, 1, 'mouse');
  expect(playing.touch.axis()).toBe(0);
  expect(playing.touch.takeCommands()).toEqual([]);
});

it('combines with other controls, opposite directions cancelling out', () => {
  const left = setUp();
  const right = setUp();
  const both = combine([left.touch, right.touch]);
  left.send('pointerdown', 150);
  expect(both.axis()).toBe(-1);
  right.send('pointerdown', 450);
  expect(both.axis()).toBe(0);
  expect(both.takeCommands()).toHaveLength(2);
  both.clear();
  expect(both.axis()).toBe(0);
});

it('blocks the long-touch menu but not a right-click', () => {
  const { send, element } = setUp();
  const menuBlocked = (pointerType: string): boolean => {
    send('pointerdown', 150, 1, pointerType);
    const event = new Event('contextmenu', { cancelable: true });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(menuBlocked('touch')).toBe(true);
  expect(menuBlocked('mouse')).toBe(false);
});

it('chooses a difficulty by tapping its box and confirms elsewhere', () => {
  const { touch, send } = setUp('difficulty');
  send('pointerdown', 350, 1, 'touch', 130);
  expect(touch.takeCommands()).toEqual(['choose3']);
  send('pointerdown', 350, 1, 'touch', 400);
  expect(touch.takeCommands()).toEqual(['confirm']);
});

it('opens the instructions or toggles the sound by tapping the item, and confirms elsewhere on the menu', () => {
  for (const pointerType of ['touch', 'mouse']) {
    const { touch, send } = setUp('menu');
    send('pointerdown', 150, 1, pointerType, 75);
    expect(touch.takeCommands()).toEqual(['openInstructions']);
    send('pointerdown', 350, 1, pointerType, 75);
    expect(touch.takeCommands()).toEqual(['toggleSound']);
    send('pointerdown', 150, 1, pointerType, 20);
    expect(touch.takeCommands()).toEqual(['confirm']);
  }
  // Off the menu the items are not there.
  const ready = setUp('ready');
  ready.send('pointerdown', 150, 1, 'touch', 75);
  expect(ready.touch.takeCommands()).toEqual(['confirm']);
});

it('opens About by tapping or clicking its item, and goes back from the page anywhere', () => {
  for (const pointerType of ['touch', 'mouse']) {
    const menu = setUp('menu');
    menu.send('pointerdown', 250, 1, pointerType, 75);
    expect(menu.touch.takeCommands()).toEqual(['openAbout']);
    const page = setUp('about');
    page.send('pointerdown', 250, 1, pointerType, 75);
    page.send('pointerdown', 350, 1, pointerType, 20);
    expect(page.touch.takeCommands()).toEqual(['confirm', 'confirm']);
  }
});

it('goes back from the instructions page with a tap or click anywhere, even on an item', () => {
  for (const pointerType of ['touch', 'mouse']) {
    const { touch, send } = setUp('instructions');
    send('pointerdown', 150, 1, pointerType, 75);
    send('pointerdown', 350, 1, pointerType, 20);
    expect(touch.takeCommands()).toEqual(['confirm', 'confirm']);
  }
});

it('confirms a tap or click while paused, and ignores it during the countdown', () => {
  const paused = setUp('paused');
  paused.send('pointerdown', 150);
  expect(paused.touch.takeCommands()).toEqual(['confirm']);
  paused.send('pointerdown', 150, 2, 'mouse');
  expect(paused.touch.takeCommands()).toEqual(['confirm']);
  const counting = setUp('countdown');
  counting.send('pointerdown', 150);
  counting.send('pointerdown', 150, 2, 'mouse');
  expect(counting.touch.takeCommands()).toEqual([]);
});
