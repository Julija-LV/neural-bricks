import { ownTheme, retroTheme, type Theme } from '../config/theme';

/** The page address picks the look: `?mode=retro` (any case) shows the 1984 look, anything else the game's own. */
export function pickTheme(search: string): Theme {
  const retro = [...new URLSearchParams(search)].some(([key, value]) => key.toLowerCase() === 'mode' && value.toLowerCase() === 'retro');
  return retro ? retroTheme : ownTheme;
}
