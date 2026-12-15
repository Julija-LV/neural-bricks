import type { GameEvent, GameState } from '../core/game';

export interface PlayedGame {
  readonly score: number;
  readonly level: number;
  readonly difficulty: number;
  readonly durationSeconds: number;
  readonly completed: boolean;
}

/** Follows the game's events: a game starts with its first serve and ends with game over. */
export function createRecorder(now: () => number, finished: (game: PlayedGame) => void) {
  let started: number | undefined;
  let latest: GameState | undefined;

  const end = (completed: boolean): PlayedGame | undefined => {
    if (started === undefined || !latest) return undefined;
    const game = { score: latest.score, level: latest.level, difficulty: latest.difficulty, durationSeconds: Math.round((now() - started) / 1000), completed };
    started = undefined;
    return game;
  };

  return {
    onEvents(events: readonly GameEvent[], state: GameState): void {
      latest = state;
      if (started === undefined && events.some((event) => event.type === 'ballServed')) started = now();
      if (events.some((event) => event.type === 'gameOver')) {
        const game = end(true);
        if (game) finished(game);
      }
    },
    /** The game in progress, once, for a page that is closing; undefined when there is none. */
    abandon: (): PlayedGame | undefined => end(false),
  };
}
