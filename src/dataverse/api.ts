/** Dataverse Web API calls of the game. The signed-in browser session authenticates them (same origin). */
import { builtInSpeeds, FASTEST, parseSpeeds, SLOWEST, type Speeds } from '../app/speeds';

export interface Player {
  readonly id: string;
  readonly nickname: string;
  readonly bestScore: number;
  readonly bestDifficulty: number;
}

export interface Session {
  readonly playerId: string;
  readonly nickname: string;
  readonly score: number;
  readonly level: number;
  readonly difficulty: number;
  readonly durationSeconds: number;
  /** False when the page was closed during a game. */
  readonly completed: boolean;
}

export class NicknameTaken extends Error {}

export const TOP_COUNT = 10;
const BASE = '/api/data/v9.2/';
const PLAYER_COLUMNS = '$select=brk_nickname,brk_bestscore,brk_bestdifficulty';
/** Dataverse error for a value that an alternate key already holds. */
const DUPLICATE_KEY = '0x80060892';

/** The nickname as stored: trimmed, single spaces. */
export function cleanNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

/** What is wrong with a cleaned nickname, or undefined when it is fine. */
export function nicknameProblem(name: string): string | undefined {
  if (name.length < 3 || name.length > 20) return 'Use 3 to 20 characters.';
  if (!/^[\p{L}\p{N} _-]+$/u.test(name)) return 'Use only letters, numbers, spaces, - and _.';
  return undefined;
}

interface Row {
  brk_playerid: string;
  brk_nickname: string;
  brk_bestscore: number | null;
  brk_bestdifficulty: number | null;
}

const toPlayer = (row: Row): Player => ({
  id: row.brk_playerid,
  nickname: row.brk_nickname,
  bestScore: row.brk_bestscore ?? 0,
  bestDifficulty: row.brk_bestdifficulty ?? 0,
});

/** One brk_setting row per ball speed. brk_name is what people read on the Setup page, brk_value the px/s. */
const SPEED_PREFIX = 'Ball speed - ';
export const SPEED_ROWS: readonly { readonly name: string; readonly field: keyof Speeds; readonly level: 0 | 1 | 2 }[] = (
  [
    ['wide', 'PC'],
    ['upright', 'Phone'],
  ] as const
).flatMap(([field, label]) => (['Easy', 'Normal', 'Fast'] as const).map((level, index) => ({ name: `${SPEED_PREFIX}${label} - ${level}`, field, level: index as 0 | 1 | 2 })));

/** The former single row with all speeds as JSON: read while no per-speed rows exist, removed on the next save. */
export const LEGACY_SPEEDS_SETTING = 'ballspeeds';
const SPEED_FILTER = `$filter=startswith(brk_name,'${SPEED_PREFIX}') or brk_name eq '${LEGACY_SPEEDS_SETTING}'`;

interface SettingRow {
  brk_settingid: string;
  brk_name: string;
  brk_value: string | null;
}

const isSpeed = (value: number): boolean => Number.isInteger(value) && value >= SLOWEST && value <= FASTEST;

export function createApi(fetcher: typeof fetch) {
  async function call(path: string, init: { method?: string; body?: unknown; headers?: Record<string, string>; keepalive?: boolean } = {}): Promise<Response> {
    const response = await fetcher(BASE + path, {
      method: init.method ?? 'GET',
      credentials: 'same-origin',
      keepalive: init.keepalive ?? false,
      headers: {
        Accept: 'application/json',
        'OData-Version': '4.0',
        'OData-MaxVersion': '4.0',
        ...(init.body === undefined ? {} : { 'Content-Type': 'application/json; charset=utf-8' }),
        ...init.headers,
      },
      body: init.body === undefined ? null : JSON.stringify(init.body),
    });
    if (!response.ok) {
      let code = '';
      let message = `Dataverse answered ${response.status}.`;
      try {
        const error = ((await response.json()) as { error?: { code?: string; message?: string } }).error;
        code = error?.code ?? '';
        message = error?.message ?? message;
      } catch {
        // No JSON body; the status says enough.
      }
      if (code.toLowerCase() === DUPLICATE_KEY) throw new NicknameTaken(message);
      throw new Error(message);
    }
    return response;
  }

  const read = async <T>(path: string): Promise<T> => (await call(path)).json() as Promise<T>;

  async function whoAmI(): Promise<string> {
    return (await read<{ UserId: string }>('WhoAmI')).UserId.toLowerCase();
  }

  async function findPlayer(userId: string): Promise<Player | undefined> {
    const found = await read<{ value: Row[] }>(`brk_players?${PLAYER_COLUMNS}&$filter=_ownerid_value eq ${userId}&$top=1`);
    return found.value[0] && toPlayer(found.value[0]);
  }

  return {
    whoAmI,
    findPlayer,

    async createPlayer(userId: string, nickname: string): Promise<Player> {
      try {
        const response = await call(`brk_players?${PLAYER_COLUMNS}`, {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: { brk_nickname: nickname, brk_userkey: userId, brk_bestscore: 0, brk_bestdifficulty: 0 },
        });
        return toPlayer((await response.json()) as Row);
      } catch (error) {
        // The duplicate may be this user's own record, made in another tab.
        if (error instanceof NicknameTaken) {
          const own = await findPlayer(userId);
          if (own) return own;
        }
        throw error;
      }
    },

    async saveSession(session: Session, keepalive = false): Promise<void> {
      await call('brk_gamesessions', {
        method: 'POST',
        keepalive,
        body: {
          brk_name: `${session.nickname} - ${session.score}`,
          brk_score: session.score,
          brk_level: session.level,
          brk_difficulty: session.difficulty,
          brk_durationseconds: session.durationSeconds,
          brk_completed: session.completed,
          'brk_PlayerId@odata.bind': `/brk_players(${session.playerId})`,
        },
      });
    },

    async saveBest(playerId: string, score: number, difficulty: number, keepalive = false): Promise<void> {
      // If-Match stops PATCH from creating a record that is gone.
      await call(`brk_players(${playerId})`, {
        method: 'PATCH',
        keepalive,
        headers: { 'If-Match': '*' },
        body: { brk_bestscore: score, brk_bestdifficulty: difficulty },
      });
    },

    /**
     * The ball speeds the administrator set, or undefined when none are set. A missing or invalid row
     * keeps its built-in speed; without any per-speed row the former JSON row still counts.
     */
    async readSpeeds(): Promise<Speeds | undefined> {
      const rows = (await read<{ value: SettingRow[] }>(`brk_settings?$select=brk_name,brk_value&${SPEED_FILTER}`)).value;
      const named = SPEED_ROWS.map((speed) => ({ speed, row: rows.find((row) => row.brk_name === speed.name) }));
      if (named.every(({ row }) => !row)) return parseSpeeds(rows.find((row) => row.brk_name === LEGACY_SPEEDS_SETTING)?.brk_value);
      const wide = [...builtInSpeeds.wide] as [number, number, number];
      const upright = [...builtInSpeeds.upright] as [number, number, number];
      for (const { speed, row } of named) {
        const value = Number(row?.brk_value?.trim());
        if (row && isSpeed(value)) (speed.field === 'wide' ? wide : upright)[speed.level] = value;
      }
      return { wide, upright };
    },

    /**
     * Stores the ball speeds for everyone, one row per speed, always all six (Reset stores the built-in
     * ones), and removes duplicates and the former JSON row. Needs create, write and delete rights on brk_setting.
     */
    async saveSpeeds(speeds: Speeds): Promise<void> {
      const rows = (await read<{ value: SettingRow[] }>(`brk_settings?$select=brk_settingid,brk_name&${SPEED_FILTER}`)).value;
      for (const speed of SPEED_ROWS) {
        const value = String(speeds[speed.field][speed.level]);
        const [row, ...extra] = rows.filter((found) => found.brk_name === speed.name);
        for (const duplicate of extra) await call(`brk_settings(${duplicate.brk_settingid})`, { method: 'DELETE' });
        if (row) await call(`brk_settings(${row.brk_settingid})`, { method: 'PATCH', headers: { 'If-Match': '*' }, body: { brk_value: value } });
        else await call('brk_settings', { method: 'POST', body: { brk_name: speed.name, brk_value: value } });
      }
      for (const legacy of rows.filter((found) => found.brk_name === LEGACY_SPEEDS_SETTING)) {
        await call(`brk_settings(${legacy.brk_settingid})`, { method: 'DELETE' });
      }
    },

    async topPlayers(): Promise<Player[]> {
      const found = await read<{ value: Row[] }>(`brk_players?${PLAYER_COLUMNS}&$filter=brk_bestscore gt 0&$orderby=brk_bestscore desc,modifiedon asc&$top=${TOP_COUNT}`);
      return found.value.map(toPlayer);
    },
  };
}

export type Api = ReturnType<typeof createApi>;
