import type { Command, GameState, Input } from '../core/game';
import type { Controls } from './controls';

/** The paddle stops when its middle is this close to the finger, in game pixels; more than one step's travel. */
const NEAR_ENOUGH = 3;

/**
 * The paddle runs to the finger, wherever on the screen it touches, and stops under it.
 * A tap, or a left mouse click, confirms; on the difficulty screen it takes the choice it lands on. A mouse never moves the paddle.
 * toGame turns a screen position into a game position; choiceAt says which choice, if any, a game position is on; menuItemAt says which menu item, if any, a game position is on.
 */
export function listenToTouch(
  element: HTMLElement,
  currentState: () => GameState,
  toGame: (clientX: number, clientY: number) => { x: number; y: number },
  choiceAt: (x: number, y: number) => 0 | 1 | 2 | undefined = () => undefined,
  menuItemAt: (x: number, y: number) => 'instructions' | 'about' | 'sound' | undefined = () => undefined,
): Controls {
  /** Where each finger is, in game pixels; the last finger put down leads. */
  const fingers = new Map<number, number>();
  let commands: Command[] = [];
  /** The kind of pointer last pressed: a long touch must not open a menu, a right-click on a PC may. */
  let lastPointer = '';

  /** A press on a screen between games: a choice on the difficulty screen, an item on the menu, otherwise confirm. */
  const pressAt = (point: { x: number; y: number }): void => {
    const screen = currentState().screen;
    if (screen === 'difficulty') {
      const choice = choiceAt(point.x, point.y);
      commands.push(choice === undefined ? 'confirm' : (['choose1', 'choose2', 'choose3'] as const)[choice]);
    } else if (screen === 'menu') {
      const item = menuItemAt(point.x, point.y);
      commands.push(item === 'instructions' ? 'openInstructions' : item === 'about' ? 'openAbout' : item === 'sound' ? 'toggleSound' : 'confirm');
    } else if (screen !== 'playing' && screen !== 'countdown') commands.push('confirm');
  };

  const onDown = (event: PointerEvent): void => {
    lastPointer = event.pointerType;
    if (event.pointerType === 'mouse') {
      // On a PC the paddle is played by keyboard; a left click works the screens between games.
      element.focus({ preventScroll: true });
      if (event.button === 0) pressAt(toGame(event.clientX, event.clientY));
      return;
    }
    event.preventDefault();
    element.focus({ preventScroll: true });
    // Keep receiving the finger even when it slides off the element.
    try {
      element.setPointerCapture?.(event.pointerId);
    } catch {
      // Not every browser allows it here; the game works without it.
    }
    fingers.delete(event.pointerId);
    const point = toGame(event.clientX, event.clientY);
    fingers.set(event.pointerId, point.x);
    pressAt(point);
  };
  const onMove = (event: PointerEvent): void => {
    if (fingers.has(event.pointerId)) fingers.set(event.pointerId, toGame(event.clientX, event.clientY).x);
  };
  const onUp = (event: PointerEvent): void => {
    fingers.delete(event.pointerId);
  };
  const noMenu = (event: Event): void => {
    if (lastPointer !== 'mouse') event.preventDefault();
  };

  element.addEventListener('pointerdown', onDown);
  element.addEventListener('pointermove', onMove);
  element.addEventListener('pointerup', onUp);
  element.addEventListener('pointercancel', onUp);
  element.addEventListener('contextmenu', noMenu);

  return {
    axis: () => {
      const target = [...fingers.values()].at(-1);
      if (target === undefined) return 0;
      const { paddleX, paddleWidth } = currentState();
      const distance = target - (paddleX + paddleWidth / 2);
      return (Math.abs(distance) <= NEAR_ENOUGH ? 0 : Math.sign(distance)) as Input['axis'];
    },
    takeCommands: () => {
      const taken = commands;
      commands = [];
      return taken;
    },
    clear: () => {
      fingers.clear();
      commands = [];
    },
    destroy: () => {
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onUp);
      element.removeEventListener('pointercancel', onUp);
      element.removeEventListener('contextmenu', noMenu);
    },
  };
}
