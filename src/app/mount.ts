import type { Rules } from '../config/rules';
import { ownTheme, type Theme } from '../config/theme';
import { createGame, step, type GameEvent, type GameState, STEP_SECONDS } from '../core/game';
import { createPlayer, tonesFor } from '../audio/sound';
import { combine } from '../input/controls';
import { listenToKeyboard } from '../input/keyboard';
import { listenToTouch } from '../input/touch';
import { choiceAt, menuItemAt, render, screenSize } from '../render/render';
import { mayChangeField, pickRules, toGame } from './field';

const MAX_STEPS_PER_FRAME = 12;

/**
 * Starts the game inside an element. The element needs a size of its own.
 * options.fields replaces the built-in fields, for example with speeds the owner set in `?mode=config`.
 * options.onEvents tells a host what happened in the game, for example to save scores.
 */
export function mount(element: HTMLElement, options: { theme?: Theme; fields?: { wide: Rules; upright: Rules }; onEvents?: (events: readonly GameEvent[], state: GameState) => void } = {}): { destroy(): void } {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.position = 'relative';
  canvas.style.marginInline = 'auto';
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot draw the game.');
  element.append(canvas);

  const oldTabIndex = element.getAttribute('tabindex');
  element.tabIndex = 0;
  const oldStyle = element.getAttribute('style');
  // A finger plays the game; it must not scroll, zoom or select.
  Object.assign(element.style, { outline: 'none', touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none' });

  const baseTheme = options.theme ?? ownTheme;
  const { texts } = baseTheme;
  const touchFirst = window.matchMedia('(pointer: coarse)').matches;
  const theme = touchFirst ? { ...baseTheme, texts: { ...texts, pressKey: texts.tap, serveKey: texts.serveTap, menuKey: texts.menuTap, chooseKey: texts.chooseTap, instructionsKeys: texts.instructionsTouch, instructionsBack: texts.instructionsBackTap, aboutBack: texts.instructionsBackTap, pausedKey: texts.pausedTap } } : baseTheme;

  const wantedRules = () => pickRules(touchFirst, element.clientWidth, element.clientHeight, options.fields);
  let rules = wantedRules();
  let state = createGame(rules, Date.now());
  const controls = combine([
    listenToKeyboard(element, () => state),
    listenToTouch(
      element,
      () => state,
      (clientX, clientY) => toGame(clientX, clientY, canvas.getBoundingClientRect(), rules),
      (x, y) => choiceAt(rules, theme, x, y),
      (x, y) => menuItemAt(rules, theme, x, y),
    ),
  ]);
  const player = createPlayer(element);

  let ratio = window.devicePixelRatio;
  const resize = (): void => {
    ratio = window.devicePixelRatio;
    const wanted = wantedRules();
    // A turned phone switches field only before a game's first serve; a game in progress keeps its field.
    if (wanted !== rules && mayChangeField(state)) {
      rules = wanted;
      // A player who already pressed Start stays on the difficulty screen or READY; the instructions and about pages stay too.
      const fresh = createGame(rules, Date.now());
      const keep = state.screen === 'ready' || state.screen === 'difficulty' || state.screen === 'instructions' || state.screen === 'about';
      state = keep ? { ...fresh, screen: state.screen, difficulty: state.difficulty, choice: state.choice, soundOn: state.soundOn } : { ...fresh, soundOn: state.soundOn };
    }
    const { width: WIDTH, height: HEIGHT } = screenSize(rules);
    const fit = Math.min((element.clientWidth * ratio) / WIDTH, (element.clientHeight * ratio) / HEIGHT);
    // Whole numbers keep the pixels sharp; a phone's small screen is better filled.
    const scale = touchFirst || fit < 1 ? Math.max(fit, 0.1) : Math.floor(fit);
    canvas.width = Math.round(WIDTH * scale);
    canvas.height = Math.round(HEIGHT * scale);
    canvas.style.width = `${canvas.width / ratio}px`;
    canvas.style.height = `${canvas.height / ratio}px`;
    // A little below the top, clear of a camera notch, with room for thumbs underneath.
    canvas.style.top = `${Math.max(0, (element.clientHeight - canvas.height / ratio) / 4)}px`;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    render(ctx, state, rules, theme);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(element);

  let lastTime: number | undefined;
  let unspent = 0;

  const frame = (time: number): void => {
    frameId = requestAnimationFrame(frame);
    const elapsed = lastTime === undefined ? 0 : (time - lastTime) / 1000;
    lastTime = time;
    // The window moved to a screen with another pixel density.
    if (window.devicePixelRatio !== ratio) resize();
    // The phone was turned during a game: switch once the next game is ready.
    else if (mayChangeField(state) && wantedRules() !== rules) resize();
    // A hidden tab stops; an unfocused but visible window keeps stepping, so the pause screen and the countdown run.
    if (document.hidden) {
      lastTime = undefined;
      unspent = 0;
      return;
    }
    unspent = Math.min(unspent + elapsed, MAX_STEPS_PER_FRAME * STEP_SECONDS);
    const events: GameEvent[] = [];
    while (unspent >= STEP_SECONDS) {
      unspent -= STEP_SECONDS;
      const stepped = step(state, { axis: controls.axis(), commands: controls.takeCommands() }, rules);
      state = stepped.state;
      events.push(...stepped.events);
    }
    // A short buzz on a phone when a ball is lost; not a sound, so it does not follow the sound switch.
    if (touchFirst && events.some((event) => event.type === 'ballLost')) {
      try {
        if (typeof navigator.vibrate === 'function') navigator.vibrate(150);
      } catch {
        // No vibration here.
      }
    }
    if (state.soundOn && events.length > 0) player.play(tonesFor(events, theme, state.bricks.length));
    render(ctx, state, rules, theme);
    if (events.length > 0) options.onEvents?.(events, state);
  };
  let frameId = requestAnimationFrame(frame);

  const pause = (): void => {
    // Time spent away must not be played back on return.
    lastTime = undefined;
    unspent = 0;
    controls.clear();
    // A ball in play (or about to resume) stops now. Other screens already wait, so they get no extra step.
    if (state.screen === 'playing' || state.screen === 'countdown') state = step(state, { axis: 0, commands: ['pause'] }, rules).state;
    render(ctx, state, rules, theme);
  };
  const onVisibility = (): void => {
    if (document.hidden) pause();
  };
  element.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', onVisibility);

  return {
    destroy: () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      controls.destroy();
      player.destroy();
      element.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.remove();
      if (oldStyle === null) element.removeAttribute('style');
      else element.setAttribute('style', oldStyle);
      if (oldTabIndex === null) element.removeAttribute('tabindex');
      else element.setAttribute('tabindex', oldTabIndex);
    },
  };
}
