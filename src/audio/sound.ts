import type { Theme, Tone } from '../config/theme';
import type { GameEvent } from '../core/game';

/** The entry of a per-row list for a row: one each when the lengths match, shared out evenly otherwise (as brick colours are). */
function toneOfRow(list: readonly Tone[], row: number, rows: number): Tone | undefined {
  return list[Math.min(list.length - 1, Math.floor((row * list.length) / Math.max(1, rows)))];
}

/** The tones the events of one frame call for, in event order. Pure: no sound is played here. */
export function tonesFor(events: readonly GameEvent[], theme: Theme, rows: number): Tone[] {
  const { sounds } = theme;
  const tones: Tone[] = [];
  for (const event of events) {
    let tone: Tone | undefined;
    if (event.type === 'paddleHit') tone = sounds.paddle;
    else if (event.type === 'wallHit') tone = sounds.wall;
    else if (event.type === 'brickBroken') tone = toneOfRow(sounds.brick, event.row, rows);
    else if (event.type === 'ballLost') tone = sounds.lost;
    else if (event.type === 'rowBuilt') tone = toneOfRow(sounds.rowBuilt, event.row, rows);
    if (tone) tones.push(tone);
  }
  return tones;
}

export interface Player {
  play(tones: readonly Tone[]): void;
  destroy(): void;
}

/**
 * Plays tones with Web Audio. The audio context starts on the first key or touch inside the element (browsers demand it).
 * Without Web Audio, or when the browser blocks it, the game stays silent.
 */
export function createPlayer(element: HTMLElement): Player {
  let context: AudioContext | undefined;
  let failed = false;

  const unlock = (): void => {
    if (failed) return;
    try {
      if (!context) {
        const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Context) {
          failed = true;
          return;
        }
        context = new Context();
      }
      // Suspended, or 'interrupted' on iOS after a call: any gesture tries again.
      if (context.state !== 'running' && context.state !== 'closed') void context.resume().catch(() => {});
    } catch {
      failed = true;
    }
  };
  // Phones count a touch as a user gesture only when it ends, so listen there too.
  const gestures = ['keydown', 'pointerdown', 'pointerup', 'touchend'] as const;
  for (const gesture of gestures) element.addEventListener(gesture, unlock);

  const playOne = (ctx: AudioContext, tone: Tone): void => {
    const start = ctx.currentTime;
    const end = start + tone.seconds;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = tone.wave;
    oscillator.frequency.setValueAtTime(tone.frequency, start);
    if (tone.to !== undefined) oscillator.frequency.linearRampToValueAtTime(tone.to, end);
    // A short fade in and out keeps the tone from clicking.
    const edge = Math.min(0.005, tone.seconds / 4);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(tone.volume, start + edge);
    gain.gain.setValueAtTime(tone.volume, end - edge);
    gain.gain.linearRampToValueAtTime(0, end);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.01);
  };

  return {
    play: (tones) => {
      if (!context || context.state !== 'running') return;
      for (const tone of tones) {
        try {
          playOne(context, tone);
        } catch {
          // A sound that cannot play is not worth stopping the game for.
        }
      }
    },
    destroy: () => {
      for (const gesture of gestures) element.removeEventListener(gesture, unlock);
      try {
        void context?.close().catch(() => {});
      } catch {
        // Already closed.
      }
      context = undefined;
    },
  };
}
