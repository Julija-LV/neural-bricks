/** Gameplay numbers: pixels, seconds, pixels per second. Most are still assumptions. */
export interface Rules {
  readonly field: { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number };
  readonly wall: {
    readonly top: number;
    readonly columns: number;
    readonly brickWidth: number;
    readonly brickHeight: number;
    /** Points per row, top row first. Its length is the number of rows. */
    readonly points: readonly number[];
    /** Seconds the wall takes to rebuild after the last brick, row by row. */
    readonly buildSeconds: number;
  };
  /** endShare: the share of the width at each end that deflects the ball to a flatter path. */
  readonly paddle: {
    readonly width: number;
    readonly shrunkWidth: number;
    readonly height: number;
    readonly y: number;
    readonly speed: number;
    readonly endShare: number;
  };
  /** speeds: pixels per second for Player, Expert and Master. Slopes are vertical over horizontal movement: 1 is 45 degrees, less is flatter. */
  readonly ball: { readonly size: number; readonly speeds: readonly [number, number, number]; readonly slope: number; readonly endSlope: number };
  readonly ballsPerGame: number;
  /** After a lost ball keys are ignored this long, so a late key press does not start the next one. */
  readonly pauseAfterLoss: number;
  /** Seconds the field flashes after a lost ball. */
  readonly lostBallFlashSeconds: number;
  /** Seconds of the 3-2-1 countdown after a paused game is continued. */
  readonly resumeSeconds: number;
}

export const rules: Rules = {
  field: { left: 24, right: 296, top: 24, bottom: 200 },
  wall: { top: 48, columns: 17, brickWidth: 16, brickHeight: 8, points: [160, 80, 40, 20], buildSeconds: 1.5 },
  paddle: { width: 32, shrunkWidth: 16, height: 2, y: 184, speed: 200, endShare: 0.25 },
  // The owner's tuning of 2026-12-12 in ?mode=config. The video measured 132 px/s for Expert; 100 was the owner's choice of 2026-12-11.
  ball: { size: 6, speeds: [100, 135, 170], slope: 1, endSlope: 0.5 },
  ballsPerGame: 3,
  pauseAfterLoss: 0.7,
  lostBallFlashSeconds: 0.4,
  resumeSeconds: 3,
};

/**
 * A phone held upright: a narrower, taller field, so everything is drawn larger.
 * Not in the original game; owner's choice 2026-12-12 after the first phone test.
 */
export const uprightRules: Rules = {
  ...rules,
  field: { left: 16, right: 208, top: 24, bottom: 360 },
  // Owner 2026-12-12: eight rows (pairs per colour), a thicker paddle, a faster ball for the longer way down.
  wall: { ...rules.wall, columns: 12, points: [160, 160, 80, 80, 40, 40, 20, 20] },
  // A faster paddle keeps up with a finger.
  paddle: { ...rules.paddle, y: 344, height: 4, speed: 300 },
  ball: { ...rules.ball, speeds: [140, 185, 231] },
};
