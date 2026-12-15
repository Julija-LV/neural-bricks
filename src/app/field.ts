import { type Rules, rules as wideRules, uprightRules } from '../config/rules';
import type { GameState } from '../core/game';
import { screenSize } from '../render/render';

/** A phone held upright gets the taller field; turned, or on a PC, the original one. */
export function pickRules(touchFirst: boolean, width: number, height: number, fields: { wide: Rules; upright: Rules } = { wide: wideRules, upright: uprightRules }): Rules {
  return touchFirst && height > width ? fields.upright : fields.wide;
}

/** The field may change only before the first serve of a game, so no score or ball is lost. */
export function mayChangeField(state: GameState): boolean {
  return (state.screen === 'menu' || state.screen === 'instructions' || state.screen === 'about' || state.screen === 'difficulty' || state.screen === 'ready') && state.ballNumber === 1 && state.score === 0;
}

/** A screen position, given the canvas box, as a position in the game. */
export function toGame(
  clientX: number,
  clientY: number,
  box: { left: number; top: number; width: number; height: number },
  rules: Rules,
): { x: number; y: number } {
  const size = screenSize(rules);
  return { x: ((clientX - box.left) / box.width) * size.width, y: ((clientY - box.top) / box.height) * size.height };
}
