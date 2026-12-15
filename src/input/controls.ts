import type { Command, Input } from '../core/game';

/** One way of playing, such as the keyboard or touch. */
export interface Controls {
  axis(): Input['axis'];
  /** Returns the commands since the last call. */
  takeCommands(): Command[];
  /** Forgets everything held or waiting. */
  clear(): void;
  destroy(): void;
}

/** Several ways of playing at once; opposite directions cancel out. */
export function combine(all: readonly Controls[]): Controls {
  return {
    axis: () => Math.sign(all.reduce((sum, controls) => sum + controls.axis(), 0)) as Input['axis'],
    takeCommands: () => all.flatMap((controls) => controls.takeCommands()),
    clear: () => all.forEach((controls) => controls.clear()),
    destroy: () => all.forEach((controls) => controls.destroy()),
  };
}
