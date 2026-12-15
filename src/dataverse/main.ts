/**
 * The game as a Dataverse web resource: nickname on first start, every game saved, top players beside the game.
 * Ball speeds come from the Dataverse table brk_setting, the same for every player, so the top list stays fair.
 * An administrator opens the speed panel with `?data=mode%3Dconfig`; the panel saves to that table.
 */
import { mount } from '../app/mount';
import { showSpeedPanel } from '../app/speedPanel';
import { builtInSpeeds, fieldsWith, isConfigModeWithData, type Speeds } from '../app/speeds';
import { ownTheme } from '../config/theme';
import { cleanNickname, createApi, nicknameProblem, NicknameTaken, type Player } from './api';
import { createRecorder, type PlayedGame } from './recorder';

const byId = <T extends HTMLElement>(id: string): T => {
  const found = document.getElementById(id);
  if (!found) throw new Error(`The page has no ${id} element.`);
  return found as T;
};

const game = byId('game');
const list = byId<HTMLOListElement>('top');
const best = byId('best');
const status = byId('status');
const retry = byId<HTMLButtonElement>('retry');
const offline = byId<HTMLButtonElement>('offline');
const dialog = byId('nickname-dialog');
const form = byId<HTMLFormElement>('nickname-form');
const input = byId<HTMLInputElement>('nickname');
const problem = byId('nickname-problem');
const submit = byId<HTMLButtonElement>('nickname-save');

const api = createApi(window.fetch.bind(window));
const DIFFICULTIES = ownTheme.texts.choices;

let player: Player | undefined;
/** The speeds the administrator set; built-in until they are read, and when none are set. */
let speeds: Speeds = builtInSpeeds;
/** Games that could not be saved yet. */
const unsaved: PlayedGame[] = [];
let saving = false;

function say(text: string, offerRetry?: () => void): void {
  status.textContent = text;
  retry.hidden = !offerRetry;
  retry.onclick = offerRetry ?? null;
}

async function showTop(): Promise<void> {
  const top = await api.topPlayers();
  list.replaceChildren(
    ...top.map((entry) => {
      const item = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = entry.id === player?.id ? `${entry.nickname} (you)` : entry.nickname;
      const detail = document.createElement('span');
      detail.textContent = `${entry.bestScore} · ${DIFFICULTIES[entry.bestDifficulty] ?? ''}`;
      item.append(name, detail);
      if (entry.id === player?.id) item.className = 'own';
      return item;
    }),
  );
  if (top.length === 0) {
    const empty = document.createElement('li');
    empty.textContent = 'No scores yet. Be the first.';
    list.replaceChildren(empty);
  }
}

function showBest(): void {
  best.textContent = player ? `${player.nickname}, your best: ${player.bestScore}` : '';
}

async function saveGames(): Promise<void> {
  if (saving || !player) return;
  saving = true;
  try {
    while (unsaved.length > 0) {
      const played = unsaved[0]!;
      say('Saving your game...');
      await api.saveSession({ ...played, playerId: player.id, nickname: player.nickname });
      // The session is stored; a failure from here on must not store it twice.
      unsaved.shift();
      if (played.score > player.bestScore) {
        player = { ...player, bestScore: played.score, bestDifficulty: played.difficulty };
        await api.saveBest(player.id, played.score, played.difficulty);
      }
    }
    showBest();
    await showTop();
    say('Saved.');
  } catch (error) {
    say(`Not saved: ${(error as Error).message}`, () => void saveGames());
  } finally {
    saving = false;
  }
}

const recorder = createRecorder(
  () => Date.now(),
  (played) => {
    if (!player) return;
    unsaved.push(played);
    void saveGames();
  },
);

// Closing the page during a game still records it, as far as the browser lets the requests out.
window.addEventListener('pagehide', () => {
  const played = recorder.abandon();
  if (!played || !player) return;
  void api.saveSession({ ...played, playerId: player.id, nickname: player.nickname }, true);
  if (played.score > player.bestScore) void api.saveBest(player.id, played.score, played.difficulty, true);
});

let mounted = false;
function play(): void {
  dialog.hidden = true;
  if (!mounted) {
    mounted = true;
    mount(game, { theme: ownTheme, fields: fieldsWith(speeds), onEvents: recorder.onEvents });
  }
  game.focus();
}

function askNickname(userId: string): void {
  dialog.hidden = false;
  say('');
  input.focus();
  form.onsubmit = (event) => {
    event.preventDefault();
    const nickname = cleanNickname(input.value);
    const wrong = nicknameProblem(nickname);
    if (wrong) {
      problem.textContent = wrong;
      return;
    }
    problem.textContent = '';
    submit.disabled = true;
    api
      .createPlayer(userId, nickname)
      .then(async (created) => {
        player = created;
        showBest();
        play();
        await showTop();
      })
      .catch((error: Error) => {
        problem.textContent = error instanceof NicknameTaken ? 'This nickname is taken. Choose another one.' : error.message;
      })
      .finally(() => {
        submit.disabled = false;
      });
  };
}

async function start(): Promise<void> {
  say('Loading...');
  offline.hidden = true;
  try {
    const userId = await api.whoAmI();
    speeds = (await api.readSpeeds()) ?? builtInSpeeds;
    if (isConfigModeWithData(location.search)) openSpeedPanel();
    player = await api.findPlayer(userId);
    await showTop();
    if (!player) {
      askNickname(userId);
      return;
    }
    showBest();
    say('');
    play();
  } catch (error) {
    say(`No connection to Dataverse: ${(error as Error).message}`, () => void start());
    offline.hidden = false;
  }
}

let panelOpen = false;
/**
 * The administrator's panel, in the side column under the top list so it hides neither the game nor
 * the list: Save stores the six speeds for everyone, Reset stores the built-in ones.
 */
function openSpeedPanel(): void {
  if (panelOpen) return;
  panelOpen = true;
  const column = document.querySelector('aside');
  showSpeedPanel(column ?? document.body, speeds, (chosen) => {
    say('Saving the speeds for everyone...');
    api
      .saveSpeeds(chosen)
      .then(() => {
        say('Speeds saved. They apply to every player from their next page load.');
        setTimeout(() => location.reload(), 1500);
      })
      .catch((error: Error) => say(`Speeds not saved (administrators only): ${error.message}`));
  }, { inline: column !== null });
}

offline.onclick = () => {
  offline.hidden = true;
  say('Playing without saving. Reload the page to try again.');
  play();
};

void start();
