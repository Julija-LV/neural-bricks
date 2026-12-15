/** One synthesised sound: a tone, or a slide from frequency to `to`. Hertz and seconds; volume is the gain, 0 to 1. */
export interface Tone {
  readonly wave: 'square' | 'sine' | 'triangle' | 'sawtooth';
  readonly frequency: number;
  readonly to?: number;
  readonly seconds: number;
  readonly volume: number;
}

/** Every game sound. brick is per row, top row first; rowBuilt is per row of the wall build. Fewer entries than rows are shared out evenly. */
export interface Sounds {
  readonly paddle: Tone;
  readonly wall: Tone;
  readonly brick: readonly Tone[];
  readonly lost: Tone;
  readonly rowBuilt: readonly Tone[];
}

/** Colours, sounds and texts. Colours are the CGA palette. */
export interface Theme {
  /** Which drawing the renderer uses. */
  readonly look: 'retro' | 'own';
  readonly background: string;
  /** The field background per wall level, repeating; the first is the level 1 background. */
  readonly levelBackgrounds: readonly string[];
  readonly border: string;
  /** The field colour (retro) or the layer laid over the field (own look) while a lost ball flashes. */
  readonly flash: string;
  /** How strongly the flash covers the field: 1 fills it, less lays a translucent layer over it. */
  readonly flashOpacity: number;
  readonly status: string;
  readonly text: string;
  readonly paddle: string;
  readonly ball: string;
  /** The marker in the status row that shows the paddle size. */
  readonly fullMarker: string;
  readonly shrunkMarker: string;
  /** Top row first. */
  readonly bricks: readonly { readonly outline: string; readonly core: string }[];
  readonly font: string;
  /** The large title on the menu. */
  readonly titleFont: string;
  /** Text on a button. */
  readonly buttonFont: string;
  readonly sounds: Sounds;
  /** ready holds {level}, which the renderer replaces with the wall level. */
  readonly texts: { readonly ball: string;
    /** Shown on READY: {n} is the ball to come, {total} the balls per game. */
    readonly ballOf: string; readonly score: string; readonly ready: string; readonly gameOver: string; readonly serveKey: string; readonly serveTap: string; readonly pressKey: string; readonly tap: string; readonly title: string; readonly start: string; readonly menuKey: string; readonly menuTap: string; readonly finalScore: string; readonly challenge: string; readonly choices: readonly [string, string, string]; readonly chooseKey: string; readonly chooseTap: string; readonly soundOn: string; readonly soundOff: string;
    /** The pause screen: its title, and the hint on a PC and on a touch screen. */
    readonly paused: string;
    readonly pausedKey: string;
    readonly pausedTap: string;
    /** The menu entry that opens the instructions page. */
    readonly instructions: string;
    readonly instructionsTitle: string;
    /** The page's lines on a PC; an empty line marks where the picture of the paddle zones goes. */
    readonly instructionsKeys: readonly string[];
    /** The same lines on a touch screen. */
    readonly instructionsTouch: readonly string[];
    /** The hint at the bottom of the page, on a PC and on a touch screen. */
    readonly instructionsBack: string;
    readonly instructionsBackTap: string;
    /** The menu entry that opens the about page, its title, its lines and its hint. */
    readonly about: string;
    readonly aboutTitle: string;
    /** The credit lines; an empty line is a plain gap. */
    readonly aboutLines: readonly string[];
    readonly aboutBack: string;
  };
}

/** The instructions page in our own words; the empty line is where the picture of the paddle zones goes. */
function pageLines(moveLine: string): readonly string[] {
  return [
    'Break every brick with the ball.',
    moveLine,
    'Where the ball lands on the paddle aims it:',
    '',
    'Ends send it out flat, the middle sends it up.',
    'Top rows score most. Three balls per game.',
    'A cleared wall is built again.',
  ];
}

export const retroTheme: Theme = {
  look: 'retro',
  background: '#0000aa',
  levelBackgrounds: ['#0000aa', '#00aa00', '#aa5500', '#000000'],
  border: '#ffffff',
  flash: '#aa0000',
  flashOpacity: 1,
  status: '#000000',
  text: '#ffffff',
  paddle: '#ffffff',
  ball: '#ffffff',
  fullMarker: '#55ffff',
  shrunkMarker: '#ff5555',
  bricks: [
    { outline: '#55ffff', core: '#ffffff' },
    { outline: '#ff5555', core: '#55ffff' },
    { outline: '#ffff55', core: '#aa00aa' },
    { outline: '#ff55ff', core: '#ffff55' },
  ],
  // notes/rules.md: square waves. Brick pitch 1200 Hz on the top row down to 800 Hz on the bottom row.
  sounds: {
    paddle: { wave: 'square', frequency: 180, seconds: 0.025, volume: 0.08 },
    wall: { wave: 'square', frequency: 500, seconds: 0.02, volume: 0.08 },
    brick: [1200, 1067, 933, 800].map((frequency) => ({ wave: 'square' as const, frequency, seconds: 0.025, volume: 0.08 })),
    lost: { wave: 'square', frequency: 300, to: 80, seconds: 0.5, volume: 0.08 },
    rowBuilt: [400, 500, 600, 700].map((frequency) => ({ wave: 'square' as const, frequency, to: frequency * 1.4, seconds: 0.12, volume: 0.08 })),
  },
  font: '8px "Courier New", monospace',
  titleFont: '8px "Courier New", monospace',
  buttonFont: '8px "Courier New", monospace',
  texts: { ball: 'Ball:', ballOf: 'Ball {n} of {total}', score: 'score:', ready: 'READY {level} ?', gameOver: 'GAME OVER', serveKey: 'Press a key', serveTap: 'Touch to start', pressKey: 'Press a key', tap: 'Touch to start', title: '*** BRICKS ***', start: '1  Start game', menuKey: 'Press a key', menuTap: 'Touch to start', finalScore: 'Final score: ', challenge: 'Challenge ?', choices: ['1 Player', '2 Expert', '3 Master'], chooseKey: '', chooseTap: '', soundOn: '3  Sound on', soundOff: '3  Sound off', paused: 'PAUSED', pausedKey: 'Press a key', pausedTap: 'Touch to continue', instructions: '2  Instructions', instructionsTitle: 'INSTRUCTIONS', instructionsKeys: pageLines('Move the paddle with the arrow keys.'), instructionsTouch: pageLines('Touch where the paddle should go.'), instructionsBack: 'Press a key', instructionsBackTap: 'Touch to go back', about: '4  About', aboutTitle: 'ABOUT', aboutLines: ['An unofficial recreation of BRICKS,', 'written by Vince Bly in 1984.', '', 'Made from scratch: no code, graphics', 'or sound of the original are used.', 'Not made or endorsed by Vince Bly.'], aboutBack: 'Press a key' },
};

/** The game's own look: night navy, rounded shapes, a status bar under the paddle. Reuses the fields as noted. */
export const ownTheme: Theme = {
  look: 'own',
  background: '#141a2e',
  levelBackgrounds: ['#141a2e', '#1c1633', '#0f2329', '#24161f'],
  flash: '#e8735a', // a translucent layer over the field
  flashOpacity: 0.35,
  border: '#3d4670', // the rails
  status: '#0c1020', // the bar under the paddle
  text: '#9aa3c7',
  paddle: '#f2ede4',
  ball: '#f2ede4',
  fullMarker: '#f2ede4', // a ball still to play
  shrunkMarker: '#3d4670', // a ball already used
  bricks: [
    { outline: '#e8735a', core: '#f4a392' },
    { outline: '#f2b544', core: '#f8d58a' },
    { outline: '#3fb8a5', core: '#8adccf' },
    { outline: '#8c7ae6', core: '#bfb3f2' },
  ],
  // Softer: sine and triangle, a pentatonic step per brick row (top row highest), a falling glide, rising chimes.
  sounds: {
    paddle: { wave: 'triangle', frequency: 220, seconds: 0.07, volume: 0.15 },
    wall: { wave: 'triangle', frequency: 392, seconds: 0.05, volume: 0.15 },
    brick: [784, 659, 587, 523].map((frequency) => ({ wave: 'sine' as const, frequency, seconds: 0.09, volume: 0.15 })),
    lost: { wave: 'sine', frequency: 330, to: 110, seconds: 0.5, volume: 0.15 },
    rowBuilt: [523, 659, 784, 1047].map((frequency) => ({ wave: 'sine' as const, frequency, seconds: 0.22, volume: 0.15 })),
  },
  font: '8px "Segoe UI", system-ui, -apple-system, sans-serif',
  titleFont: '600 20px "Segoe UI", system-ui, -apple-system, sans-serif',
  buttonFont: '600 9px "Segoe UI", system-ui, -apple-system, sans-serif',
  texts: { ball: 'balls left', ballOf: 'Ball {n} of {total}', score: '', ready: 'Ready', gameOver: 'Game over', serveKey: 'Press a key to serve', serveTap: 'Tap to serve', pressKey: 'Press a key for the menu', tap: 'Tap for the menu', title: 'Neural Bricks', start: 'Start game', menuKey: 'Press a key to start', menuTap: 'Tap to start', finalScore: 'Final score ', challenge: 'Choose your speed', choices: ['Easy', 'Normal', 'Fast'], chooseKey: 'Press 1, 2 or 3', chooseTap: 'Tap a speed', soundOn: 'Sound on', soundOff: 'Sound off', paused: 'Paused', pausedKey: 'Press a key to continue', pausedTap: 'Tap to continue', instructions: 'How to play', instructionsTitle: 'How to play', instructionsKeys: pageLines('Move the paddle with the arrow keys.'), instructionsTouch: pageLines('Touch where the paddle should go.'), instructionsBack: 'Press a key to go back', instructionsBackTap: 'Tap to go back', about: 'About', aboutTitle: 'About', aboutLines: ['Neural Bricks: an unofficial game on the', 'rules of Bricks by Vince Bly (1984).', '', 'Own look and sounds, made from scratch.', 'No code, graphics or sound of Bricks.', 'Not made or endorsed by Vince Bly.'], aboutBack: 'Press a key to go back' },
};
