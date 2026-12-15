import type { Command, GameState, Input } from '../core/game';
import type { Controls } from './controls';

const LEFT = ['ArrowLeft', 'CapsLock'];
const RIGHT = ['ArrowRight', 'Insert'];
const DIGITS: Record<string, Command> = {
  Digit1: 'choose1',
  Numpad1: 'choose1',
  Digit2: 'choose2',
  Numpad2: 'choose2',
  Digit3: 'choose3',
  Numpad3: 'choose3',
};
/** Keys that would scroll the host page. */
const SCROLLING = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'PageUp', 'PageDown', 'Home', 'End'];

export function listenToKeyboard(element: HTMLElement, currentState: () => GameState): Controls {
  const held = new Set<string>();
  let commands: Command[] = [];

  const onKeyDown = (event: KeyboardEvent): void => {
    // Browser shortcuts and leaving by Tab stay with the host page.
    if (event.ctrlKey || event.metaKey || event.altKey || event.key === 'Tab') return;
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) return;
    if (SCROLLING.includes(event.code)) event.preventDefault();
    held.add(event.code);
    if (event.repeat) return;
    const screen = currentState().screen;
    if (screen === 'playing' || screen === 'countdown') return;
    // Escape leaves the instructions and about pages; A and 4 open About; elsewhere it counts as any key, as before. On the menu I, H and 2 open the instructions, S and 3 switch the sound. On the difficulty screen digits choose and the up and down arrows move; any other key confirms.
    if (event.code === 'Escape' && (screen === 'instructions' || screen === 'about')) {
      commands.push('back');
      return;
    }
    const digit = screen === 'difficulty' ? DIGITS[event.code] : undefined;
    if (digit) commands.push(digit);
    else if (screen === 'menu' && ['KeyI', 'KeyH', 'Digit2', 'Numpad2'].includes(event.code)) commands.push('openInstructions');
    else if (screen === 'menu' && ['KeyA', 'Digit4', 'Numpad4'].includes(event.code)) commands.push('openAbout');
    else if (screen === 'menu' && ['KeyS', 'Digit3', 'Numpad3'].includes(event.code)) commands.push('toggleSound');
    else if (screen === 'difficulty' && event.code === 'ArrowUp') commands.push('up');
    else if (screen === 'difficulty' && event.code === 'ArrowDown') commands.push('down');
    else commands.push('confirm');
  };
  const onKeyUp = (event: KeyboardEvent): void => {
    held.delete(event.code);
  };
  element.addEventListener('keydown', onKeyDown);
  element.addEventListener('keyup', onKeyUp);

  const isHeld = (codes: string[]): number => (codes.some((code) => held.has(code)) ? 1 : 0);
  return {
    axis: () => (isHeld(RIGHT) - isHeld(LEFT)) as Input['axis'],
    takeCommands: () => {
      const taken = commands;
      commands = [];
      return taken;
    },
    clear: () => {
      held.clear();
      commands = [];
    },
    destroy: () => {
      element.removeEventListener('keydown', onKeyDown);
      element.removeEventListener('keyup', onKeyUp);
    },
  };
}
