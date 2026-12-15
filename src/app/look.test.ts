import { expect, it } from 'vitest';
import { ownTheme, retroTheme } from '../config/theme';
import { pickTheme } from './look';

it('shows the own look by default and for unknown modes', () => {
  expect(pickTheme('')).toBe(ownTheme);
  expect(pickTheme('?mode=foo')).toBe(ownTheme);
  expect(pickTheme('?mode=')).toBe(ownTheme);
});

it('keeps the 1984 texts in the retro look', () => {
  expect(retroTheme.texts).toMatchObject({ ready: 'READY {level} ?', challenge: 'Challenge ?', choices: ['1 Player', '2 Expert', '3 Master'], gameOver: 'GAME OVER', serveKey: 'Press a key', pressKey: 'Press a key', serveTap: 'Touch to start', tap: 'Touch to start', title: '*** BRICKS ***', start: '1  Start game', menuKey: 'Press a key', menuTap: 'Touch to start', finalScore: 'Final score: ' });
});

it('has its own texts in the own look', () => {
  expect(ownTheme.texts).toMatchObject({ title: 'Neural Bricks', start: 'Start game', menuKey: 'Press a key to start', menuTap: 'Tap to start', finalScore: 'Final score ', pressKey: 'Press a key for the menu', tap: 'Tap for the menu', ready: 'Ready', challenge: 'Choose your speed', choices: ['Easy', 'Normal', 'Fast'], chooseKey: 'Press 1, 2 or 3', chooseTap: 'Tap a speed' });
});

it('shows the retro look for mode=retro in any case', () => {
  expect(pickTheme('?mode=retro')).toBe(retroTheme);
  expect(pickTheme('?MODE=Retro')).toBe(retroTheme);
});

it('pins the level backgrounds, the first being the level 1 background', () => {
  expect(retroTheme.levelBackgrounds).toEqual(['#0000aa', '#00aa00', '#aa5500', '#000000']);
  expect(ownTheme.levelBackgrounds).toEqual(['#141a2e', '#1c1633', '#0f2329', '#24161f']);
  for (const t of [retroTheme, ownTheme]) expect(t.levelBackgrounds[0]).toBe(t.background);
});

it('pins the retro tones from the rules: square waves', () => {
  const { sounds } = retroTheme;
  expect(sounds.paddle).toMatchObject({ wave: 'square', frequency: 180, seconds: 0.025, volume: 0.08 });
  expect(sounds.wall).toMatchObject({ wave: 'square', frequency: 500, seconds: 0.02 });
  expect(sounds.brick.map((t) => t.frequency)).toEqual([1200, 1067, 933, 800]);
  for (const tone of sounds.brick) expect(tone).toMatchObject({ wave: 'square', seconds: 0.025 });
  expect(sounds.lost).toMatchObject({ wave: 'square', frequency: 300, to: 80, seconds: 0.5 });
  expect(sounds.rowBuilt.every((t) => t.wave === 'square' && (t.to ?? 0) > t.frequency)).toBe(true);
  expect(retroTheme.texts).toMatchObject({ soundOn: '3  Sound on', soundOff: '3  Sound off', instructions: '2  Instructions' });
});

it('keeps the own sounds softer: no square waves, modest volume, rising brick pitch up the wall', () => {
  const all = [ownTheme.sounds.paddle, ownTheme.sounds.wall, ownTheme.sounds.lost, ...ownTheme.sounds.brick, ...ownTheme.sounds.rowBuilt];
  for (const tone of all) {
    expect(['sine', 'triangle']).toContain(tone.wave);
    expect(tone.volume).toBe(0.15);
  }
  expect(ownTheme.sounds.lost.to).toBeLessThan(ownTheme.sounds.lost.frequency);
  const bricks = ownTheme.sounds.brick.map((t) => t.frequency);
  expect([...bricks].sort((a, b) => b - a)).toEqual(bricks);
  expect(ownTheme.texts).toMatchObject({ soundOn: 'Sound on', soundOff: 'Sound off' });
});

it('pins the about texts in both looks: credit, unofficial, no links and no trademark', () => {
  const tail = ['', 'Made from scratch: no code, graphics', 'or sound of the original are used.', 'Not made or endorsed by Vince Bly.'];
  expect(retroTheme.texts).toMatchObject({ about: '4  About', aboutTitle: 'ABOUT', aboutBack: 'Press a key' });
  expect(retroTheme.texts.aboutLines).toEqual(['An unofficial recreation of BRICKS,', 'written by Vince Bly in 1984.', ...tail]);
  expect(ownTheme.texts).toMatchObject({ about: 'About', aboutTitle: 'About', aboutBack: 'Press a key to go back' });
  expect(ownTheme.texts.aboutLines).toEqual(['Neural Bricks: an unofficial game on the', 'rules of Bricks by Vince Bly (1984).', '', 'Own look and sounds, made from scratch.', 'No code, graphics or sound of Bricks.', 'Not made or endorsed by Vince Bly.']);
  for (const t of [retroTheme, ownTheme]) {
    const all = [t.texts.about, t.texts.aboutTitle, ...t.texts.aboutLines].join(' ');
    expect(all).toContain('Vince Bly');
    expect(all).toContain('1984');
    expect(all).toContain('nofficial');
    expect(all).not.toMatch(/breakout|http|www\.|@/i);
  }
});

it('pins the instructions texts in both looks, with a touch version of the control line and the hint', () => {
  const lines = (move: string) => ['Break every brick with the ball.', move, 'Where the ball lands on the paddle aims it:', '', 'Ends send it out flat, the middle sends it up.', 'Top rows score most. Three balls per game.', 'A cleared wall is built again.'];
  for (const t of [retroTheme, ownTheme]) {
    expect(t.texts.instructionsKeys).toEqual(lines('Move the paddle with the arrow keys.'));
    expect(t.texts.instructionsTouch).toEqual(lines('Touch where the paddle should go.'));
  }
  expect(retroTheme.texts).toMatchObject({ instructionsTitle: 'INSTRUCTIONS', instructionsBack: 'Press a key', instructionsBackTap: 'Touch to go back' });
  expect(ownTheme.texts).toMatchObject({ instructions: 'How to play', instructionsTitle: 'How to play', instructionsBack: 'Press a key to go back', instructionsBackTap: 'Tap to go back' });
});

it('pins the pause texts in both looks', () => {
  expect(retroTheme.texts).toMatchObject({ paused: 'PAUSED', pausedKey: 'Press a key', pausedTap: 'Touch to continue' });
  expect(ownTheme.texts).toMatchObject({ paused: 'Paused', pausedKey: 'Press a key to continue', pausedTap: 'Tap to continue' });
});

it('pins the ball line text in both looks', () => {
  expect(retroTheme.texts.ballOf).toBe('Ball {n} of {total}');
  expect(ownTheme.texts.ballOf).toBe('Ball {n} of {total}');
});
