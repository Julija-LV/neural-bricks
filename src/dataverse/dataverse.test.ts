import { describe, expect, it } from 'vitest';
import type { GameState } from '../core/game';
import { builtInSpeeds } from '../app/speeds';
import { cleanNickname, createApi, LEGACY_SPEEDS_SETTING, nicknameProblem, NicknameTaken, SPEED_ROWS } from './api';
import { createRecorder, type PlayedGame } from './recorder';

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status });

describe('nickname', () => {
  it('is trimmed and checked for length and characters', () => {
    expect(cleanNickname('  Brick   Master ')).toBe('Brick Master');
    expect(nicknameProblem('Jöri_7')).toBeUndefined();
    expect(nicknameProblem('ab')).toBeDefined();
    expect(nicknameProblem('x'.repeat(21))).toBeDefined();
    expect(nicknameProblem('<script>')).toBeDefined();
  });
});

describe('api', () => {
  it('reports a taken nickname', async () => {
    const answers = [json({ error: { code: '0x80060892', message: 'duplicate' } }, 412), json({ value: [] })];
    const api = createApi(async () => answers.shift()!);
    await expect(api.createPlayer('u1', 'Ace')).rejects.toBeInstanceOf(NicknameTaken);
  });

  it('takes over the own record when another tab made it', async () => {
    const answers = [json({ error: { code: '0x80060892' } }, 412), json({ value: [{ brk_playerid: 'p1', brk_nickname: 'Ace', brk_bestscore: null, brk_bestdifficulty: null }] })];
    const api = createApi(async () => answers.shift()!);
    await expect(api.createPlayer('u1', 'Ace')).resolves.toEqual({ id: 'p1', nickname: 'Ace', bestScore: 0, bestDifficulty: 0 });
  });

  it('binds a session to its player', async () => {
    let sent: Record<string, unknown> = {};
    const api = createApi(async (_url, init) => {
      sent = JSON.parse(String(init?.body));
      return new Response(null, { status: 204 });
    });
    await api.saveSession({ playerId: 'p1', nickname: 'Ace', score: 320, level: 1, difficulty: 2, durationSeconds: 40, completed: true });
    expect(sent['brk_PlayerId@odata.bind']).toBe('/brk_players(p1)');
    expect(sent.brk_score).toBe(320);
  });
});

describe('speed setting', () => {
  const row = (name: string, value: string | null, id = name) => ({ brk_settingid: id, brk_name: name, brk_value: value });

  it('has one readable row per speed', () => {
    expect(SPEED_ROWS.map((speed) => speed.name)).toEqual([
      'Ball speed - PC - Easy', 'Ball speed - PC - Normal', 'Ball speed - PC - Fast',
      'Ball speed - Phone - Easy', 'Ball speed - Phone - Normal', 'Ball speed - Phone - Fast',
    ]);
  });

  it('reads the rows, keeps the built-in speed for a missing or invalid row, or nothing', async () => {
    const answers = [
      json({ value: [row('Ball speed - PC - Easy', ' 105 '), row('Ball speed - Phone - Fast', '999'), row('Ball speed - PC - Fast', 'abc')] }),
      json({ value: [] }),
    ];
    const api = createApi(async () => answers.shift()!);
    expect(await api.readSpeeds()).toEqual({ wide: [105, builtInSpeeds.wide[1], builtInSpeeds.wide[2]], upright: builtInSpeeds.upright });
    expect(await api.readSpeeds()).toBeUndefined();
  });

  it('still reads the former JSON row while no per-speed row exists', async () => {
    const api = createApi(async () => json({ value: [row(LEGACY_SPEEDS_SETTING, '{"wide":[90,120,150],"upright":[130,170,210]}')] }));
    expect(await api.readSpeeds()).toEqual({ wide: [90, 120, 150], upright: [130, 170, 210] });
  });

  it('writes all six rows, updates existing ones, removes duplicates and the former JSON row', async () => {
    const calls: string[] = [];
    const sent: Record<string, unknown>[] = [];
    const rows = [row('Ball speed - PC - Easy', null, 'a'), row('Ball speed - PC - Easy', null, 'b'), row(LEGACY_SPEEDS_SETTING, '{}', 'old')];
    const api = createApi(async (url, init) => {
      const method = init?.method ?? 'GET';
      calls.push(`${method} ${String(url).replace('/api/data/v9.2/', '').split('?')[0]}`);
      if (init?.body) sent.push(JSON.parse(String(init.body)));
      if (method === 'GET') return json({ value: rows });
      return new Response(null, { status: 204 });
    });
    await api.saveSpeeds({ wide: [105, 135, 170], upright: [140, 185, 231] });
    expect(calls).toEqual([
      'GET brk_settings',
      'DELETE brk_settings(b)', 'PATCH brk_settings(a)',
      'POST brk_settings', 'POST brk_settings', 'POST brk_settings', 'POST brk_settings', 'POST brk_settings',
      'DELETE brk_settings(old)',
    ]);
    expect(sent[0]).toEqual({ brk_value: '105' });
    expect(sent[1]).toEqual({ brk_name: 'Ball speed - PC - Normal', brk_value: '135' });
  });
});

describe('recorder', () => {
  const state = { score: 200, level: 2, difficulty: 1 } as GameState;

  it('reports one game per game over', () => {
    const games: PlayedGame[] = [];
    let time = 0;
    const recorder = createRecorder(() => time, (game) => games.push(game));
    recorder.onEvents([{ type: 'ballServed' }], state);
    time = 61_000;
    recorder.onEvents([{ type: 'ballServed' }], state);
    recorder.onEvents([{ type: 'ballLost' }, { type: 'gameOver' }], state);
    expect(games).toEqual([{ score: 200, level: 2, difficulty: 1, durationSeconds: 61, completed: true }]);
    expect(recorder.abandon()).toBeUndefined();
  });

  it('hands over an unfinished game once', () => {
    const recorder = createRecorder(() => 0, () => {});
    expect(recorder.abandon()).toBeUndefined();
    recorder.onEvents([{ type: 'ballServed' }], state);
    expect(recorder.abandon()?.completed).toBe(false);
    expect(recorder.abandon()).toBeUndefined();
  });
});
