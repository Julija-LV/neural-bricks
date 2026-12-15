// A stand-in for Dataverse to try the package locally: serves ../output/power-platform and a fake Web API.
// It checks the page flow only, not what a real environment accepts. Data is lost on stop.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../output/power-platform/', import.meta.url));
const me = '11111111-1111-1111-1111-111111111111';
const players = [{ brk_playerid: 'p-other', brk_nickname: 'Sample Player', brk_userkey: 'other', brk_bestscore: 1200, brk_bestdifficulty: 1, owner: 'other' }];
const sessions = [];
const settings = [];

const send = (response, status, body, type = 'application/json') => {
  response.writeHead(status, { 'Content-Type': type });
  response.end(body === undefined ? '' : type === 'application/json' ? JSON.stringify(body) : body);
};

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const path = decodeURIComponent(url.pathname);
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : undefined;

  if (path === '/api/data/v9.2/WhoAmI') return send(response, 200, { UserId: me });
  if (path === '/api/data/v9.2/brk_players' && request.method === 'GET') {
    const filter = url.searchParams.get('$filter') ?? '';
    const value = filter.startsWith('_ownerid_value')
      ? players.filter((player) => player.owner === me)
      : players.filter((player) => player.brk_bestscore > 0).sort((a, b) => b.brk_bestscore - a.brk_bestscore).slice(0, 10);
    return send(response, 200, { value });
  }
  if (path === '/api/data/v9.2/brk_players' && request.method === 'POST') {
    const taken = players.some((player) => player.brk_userkey === body.brk_userkey || player.brk_nickname.toLowerCase() === body.brk_nickname.toLowerCase());
    if (taken) return send(response, 412, { error: { code: '0x80060892', message: 'Duplicate key.' } });
    const player = { ...body, brk_playerid: `p-${players.length}`, owner: me };
    players.push(player);
    return send(response, 201, player);
  }
  const patch = /^\/api\/data\/v9\.2\/brk_players\(([^)]+)\)$/.exec(path);
  if (patch && request.method === 'PATCH') {
    Object.assign(players.find((player) => player.brk_playerid === patch[1]) ?? {}, body);
    return send(response, 204);
  }
  if (path === '/api/data/v9.2/brk_gamesessions') {
    if (request.method === 'GET') return send(response, 200, { value: sessions });
    sessions.push(body);
    return send(response, 204);
  }
  if (path === '/api/data/v9.2/brk_settings') {
    if (request.method === 'GET') return send(response, 200, { value: settings });
    settings.push({ ...body, brk_settingid: `s-${settings.length}` });
    return send(response, 204);
  }
  const setting = /^\/api\/data\/v9\.2\/brk_settings\(([^)]+)\)$/.exec(path);
  if (setting) {
    const index = settings.findIndex((row) => row.brk_settingid === setting[1]);
    if (request.method === 'DELETE') settings.splice(index, 1);
    else Object.assign(settings[index] ?? {}, body);
    return send(response, 204);
  }
  const file = { '/': 'web-resources/index.html', '/index.html': 'web-resources/index.html', '/app.js': 'web-resources/app.js', '/setup.html': 'bricks-setup.html' }[path];
  if (file) return send(response, 200, readFileSync(root + file), file.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8');
  return send(response, 404, { error: { message: 'Not found.' } });
}).listen(5183, () => console.log('Mock Dataverse on http://localhost:5183/'));
