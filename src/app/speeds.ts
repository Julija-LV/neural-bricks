import { type Rules, rules as builtInWide, uprightRules as builtInUpright } from '../config/rules';

/** Ball speed in px/s for Easy, Normal and Fast, on the PC field and on the upright phone field. */
export interface Speeds {
  readonly wide: readonly [number, number, number];
  readonly upright: readonly [number, number, number];
}

export const STORAGE_KEY = 'bricks.speeds';
/** 480 px/s is the 4 px per step the core allows; below 20 the ball barely moves. */
export const SLOWEST = 20;
export const FASTEST = 480;

export const builtInSpeeds: Speeds = { wide: builtInWide.ball.speeds, upright: builtInUpright.ball.speeds };

function isSpeed(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= SLOWEST && value <= FASTEST;
}

function isTriple(value: unknown): value is [number, number, number] {
  return Array.isArray(value) && value.length === 3 && value.every(isSpeed);
}

/** Speeds from their JSON text, or undefined when the text is missing or not valid. */
export function parseSpeeds(text: string | null | undefined): Speeds | undefined {
  try {
    const parsed: unknown = JSON.parse(text ?? 'null');
    if (parsed && typeof parsed === 'object' && isTriple((parsed as Speeds).wide) && isTriple((parsed as Speeds).upright)) {
      const { wide, upright } = parsed as Speeds;
      return { wide: [...wide] as [number, number, number], upright: [...upright] as [number, number, number] };
    }
  } catch {
    // Unreadable text counts as nothing stored.
  }
  return undefined;
}

/** The speeds stored in this browser, or undefined when none are stored or they are not valid. */
export function readSpeeds(storage: Pick<Storage, 'getItem'> | undefined): Speeds | undefined {
  try {
    return parseSpeeds(storage?.getItem(STORAGE_KEY));
  } catch {
    return undefined;
  }
}

/** True when every value is a whole number of px/s the game accepts. */
export function validSpeeds(speeds: Speeds): boolean {
  return isTriple(speeds.wide) && isTriple(speeds.upright);
}

/** The two fields with the given speeds. */
export function fieldsWith(speeds: Speeds = builtInSpeeds): { wide: Rules; upright: Rules } {
  return {
    wide: { ...builtInWide, ball: { ...builtInWide.ball, speeds: speeds.wide } },
    upright: { ...builtInUpright, ball: { ...builtInUpright.ball, speeds: speeds.upright } },
  };
}

/** The page address asks for the settings panel with `?mode=config` (any case). */
export function isConfigMode(search: string): boolean {
  return [...new URLSearchParams(search)].some(([key, value]) => key.toLowerCase() === 'mode' && value.toLowerCase() === 'config');
}

/**
 * The Power Platform page asks for the settings panel with `mode=config`, either directly or inside
 * `data`, the one custom parameter a Dataverse web resource accepts (`?data=mode%3Dconfig`).
 */
export function isConfigModeWithData(search: string): boolean {
  if (isConfigMode(search)) return true;
  return [...new URLSearchParams(search)].some(([key, value]) => key.toLowerCase() === 'data' && isConfigMode(value));
}
