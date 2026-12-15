import type { Rules } from '../config/rules';
import type { Theme } from '../config/theme';
import type { GameState } from '../core/game';

const CHARACTER = 8;

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Where the three difficulty choices are, in game pixels. Drawing and touch both use this, so they cannot disagree. */
/**
 * The choice a tap at a game position means: the row whose centre is nearest, within one row height above or below,
 * across the whole field width. Rows are small on a phone, so a near miss still counts for the row the finger meant.
 */
export function choiceAt(rules: Rules, theme: Theme, x: number, y: number): 0 | 1 | 2 | undefined {
  if (x < rules.field.left || x >= rules.field.right) return undefined;
  const boxes = choiceBoxes(rules, theme);
  let best: 0 | 1 | 2 | undefined;
  let bestDistance = Infinity;
  boxes.forEach((box, index) => {
    const distance = Math.abs(y - (box.y + box.height / 2));
    if (distance <= box.height && distance < bestDistance) {
      best = index as 0 | 1 | 2;
      bestDistance = distance;
    }
  });
  return best;
}

export function choiceBoxes(rules: Rules, theme: Theme): [Box, Box, Box] {
  const { field, paddle } = rules;
  const width = field.right - field.left;
  if (theme.look === 'own') {
    const button = { width: 84, height: 16, gap: 4 };
    const centre = Math.round((field.top + paddle.y) / 2);
    const x = (field.left + field.right - button.width) / 2;
    const box = (i: number): Box => ({ x, y: centre - 14 + i * (button.height + button.gap), width: button.width, height: button.height });
    return [box(0), box(1), box(2)];
  }
  const y = messageRow(rules);
  const box = (i: number): Box => ({ x: field.left, y: y + i * CHARACTER - CHARACTER / 2, width, height: CHARACTER });
  return [box(0), box(1), box(2)];
}

export type MenuItem = 'instructions' | 'about' | 'sound';

/** Where the menu items under Start are, in game pixels. Drawing and touch both use this, so they cannot disagree. */
export function menuBoxes(rules: Rules, theme: Theme): Record<MenuItem, Box> {
  const { field, paddle } = rules;
  if (theme.look === 'own') {
    // Three small pills side by side under the Start button; they fit the upright field's 200 pixels.
    const pill = { width: 56, height: 12, gap: 4 };
    const centre = Math.round((field.top + paddle.y) / 2);
    const middle = (field.left + field.right) / 2;
    const y = centre + 24;
    return {
      instructions: { x: middle - pill.width * 1.5 - pill.gap, y, width: pill.width, height: pill.height },
      // Same order as the retro menu: How to play, Sound, About.
      sound: { x: middle - pill.width / 2, y, width: pill.width, height: pill.height },
      about: { x: middle + pill.width / 2 + pill.gap, y, width: pill.width, height: pill.height },
    };
  }
  // Text rows under Start, across the field.
  const width = field.right - field.left;
  const row = messageRow(rules);
  return {
    instructions: { x: field.left, y: row + CHARACTER / 2, width, height: CHARACTER },
    sound: { x: field.left, y: row + CHARACTER / 2 + CHARACTER, width, height: CHARACTER },
    about: { x: field.left, y: row + CHARACTER / 2 + 2 * CHARACTER, width, height: CHARACTER },
  };
}

/** Which menu item, if any, a game position is on. */
export function menuItemAt(rules: Rules, theme: Theme, x: number, y: number): MenuItem | undefined {
  const boxes = menuBoxes(rules, theme);
  for (const item of ['instructions', 'sound', 'about'] as const) {
    const box = boxes[item];
    if (x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height) return item;
  }
  return undefined;
}

const LINE = 9;
const PICTURE = { paddleWidth: 96, margin: 10, height: 30, bar: 6, arrow: 20, head: 5 };

export interface InstructionsLayout {
  readonly title: { readonly text: string; readonly y: number };
  readonly rows: readonly { readonly text: string; readonly y: number }[];
  /** The picture of the paddle zones with room for the arrows. */
  readonly picture: Box;
  readonly hint: { readonly text: string; readonly y: number };
}

function wrapLine(ctx: CanvasRenderingContext2D, line: string, maxWidth: number): string[] {
  const rows: string[] = [];
  let current = '';
  for (const word of line.split(' ')) {
    const next = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(next).width > maxWidth) {
      rows.push(current);
      current = word;
    } else current = next;
  }
  rows.push(current);
  return rows;
}

/** Where everything on the instructions page goes, centred between the top of the field and the paddle row. Long lines wrap to the field width. */
export function instructionsLayout(ctx: CanvasRenderingContext2D, rules: Rules, theme: Theme): InstructionsLayout {
  return pageLayout(ctx, rules, theme, theme.texts.instructionsTitle, theme.texts.instructionsKeys, theme.texts.instructionsBack, true);
}

/** The about page: the same layout without the picture; an empty line is a plain gap. */
export function aboutLayout(ctx: CanvasRenderingContext2D, rules: Rules, theme: Theme): InstructionsLayout {
  return pageLayout(ctx, rules, theme, theme.texts.aboutTitle, theme.texts.aboutLines, theme.texts.aboutBack, false);
}

function pageLayout(ctx: CanvasRenderingContext2D, rules: Rules, theme: Theme, titleText: string, lines: readonly string[], hintText: string, withPicture: boolean): InstructionsLayout {
  const { field, paddle } = rules;
  const middle = (field.left + field.right) / 2;
  ctx.font = theme.font;
  const maxWidth = field.right - field.left - 8;
  const before: string[] = [];
  const after: string[] = [];
  let target = before;
  for (const line of lines) {
    if (line === '') target = after;
    else target.push(...wrapLine(ctx, line, maxWidth));
  }
  const gap = withPicture ? 3 + PICTURE.height + 3 : LINE;
  const titleHeight = theme.look === 'own' ? 24 : LINE + 1;
  const total = titleHeight + 6 + before.length * LINE + gap + after.length * LINE + 5 + LINE;
  let y = field.top + Math.max(4, Math.round((paddle.y - field.top - total) / 2));
  const title = { text: titleText, y: y + titleHeight / 2 };
  y += titleHeight + 6;
  const rows: { text: string; y: number }[] = [];
  for (const text of before) {
    rows.push({ text, y: y + LINE / 2 });
    y += LINE;
  }
  const width = PICTURE.paddleWidth + 2 * PICTURE.margin;
  const picture = withPicture ? { x: middle - width / 2, y: y + 3, width, height: PICTURE.height } : { x: middle, y, width: 0, height: 0 };
  y += gap;
  for (const text of after) {
    rows.push({ text, y: y + LINE / 2 });
    y += LINE;
  }
  y += 5;
  return { title, rows, picture, hint: { text: hintText, y: y + LINE / 2 } };
}

/** The paddle split into its zones, with an arrow from each showing where the ball goes. */
function drawPaddleZones(ctx: CanvasRenderingContext2D, rules: Rules, theme: Theme, picture: Box, arrowColour: string): void {
  const { endShare } = rules.paddle;
  const { ball } = rules;
  const own = theme.look === 'own';
  const left = picture.x + PICTURE.margin;
  const barY = picture.y + picture.height - PICTURE.bar;
  const endWidth = PICTURE.paddleWidth * endShare;
  const zones = [
    { x: left, width: endWidth, colour: theme.bricks[0]?.outline ?? theme.paddle, side: -1, slope: ball.endSlope },
    { x: left + endWidth, width: PICTURE.paddleWidth - 2 * endWidth, colour: theme.bricks[2]?.outline ?? theme.paddle, side: 1, slope: ball.slope },
    { x: left + PICTURE.paddleWidth - endWidth, width: endWidth, colour: theme.bricks[0]?.outline ?? theme.paddle, side: 1, slope: ball.endSlope },
  ] as const;
  for (const [index, zone] of zones.entries()) {
    // A gap of one pixel keeps the zones apart.
    const width = zone.width - (index < 2 ? 1 : 0);
    ctx.fillStyle = zone.colour;
    if (own) {
      ctx.beginPath();
      ctx.roundRect(zone.x, barY, width, PICTURE.bar, 3);
      ctx.fill();
    } else ctx.fillRect(zone.x, barY, width, PICTURE.bar);

    const length = Math.hypot(1, zone.slope);
    const dx = zone.side / length;
    const dy = -zone.slope / length;
    const startX = zone.x + zone.width / 2;
    const startY = barY - 2;
    const tipX = startX + dx * PICTURE.arrow;
    const tipY = startY + dy * PICTURE.arrow;
    ctx.strokeStyle = arrowColour;
    ctx.fillStyle = arrowColour;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(tipX - dx * 2, tipY - dy * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - dx * PICTURE.head - dy * 2.5, tipY - dy * PICTURE.head + dx * 2.5);
    ctx.lineTo(tipX - dx * PICTURE.head + dy * 2.5, tipY - dy * PICTURE.head - dx * 2.5);
    ctx.closePath();
    ctx.fill();
  }
}

const ballOfText = (theme: Theme, state: GameState, rules: Rules): string =>
  theme.texts.ballOf.replace('{n}', String(state.ballNumber)).replace('{total}', String(rules.ballsPerGame));

/** How much of the flash layer shows over the field in the own look. */

const readyText = (theme: Theme, level: number): string => theme.texts.ready.replace('{level}', String(level));

/** The field background of a wall level; level 1 is the theme's own background. */
export function backgroundOf(theme: Theme, level: number): string {
  const list = theme.levelBackgrounds;
  return list[(Math.max(1, level) - 1) % list.length] ?? theme.background;
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

/** The text colour if it reads on the background (4.5:1), else black or white, whichever reads better. */
export function readableOn(text: string, background: string): string {
  if (contrast(text, background) >= 4.5) return text;
  return contrast('#000000', background) >= contrast('#ffffff', background) ? '#000000' : '#ffffff';
}

/** How dark the layer over the field is on the pause screen and during the countdown. */
const DIM = 0.6;

/** A colour as it looks under the dimming layer, so the text on it can be checked for contrast. */
export function dimmed(hex: string): string {
  const part = (i: number): string => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - DIM)).toString(16).padStart(2, '0');
  return `#${part(1)}${part(3)}${part(5)}`;
}

/** The text of the pause screen is drawn on the dimmed field: the large number is the countdown. */
function countdownFont(theme: Theme): string {
  return theme.look === 'own' ? theme.titleFont : theme.font.replace('8px', '24px');
}

/** The drawing space: the field with an equal margin left and right, 320 x 200 for the original rules. */
export function screenSize({ field }: Rules): { width: number; height: number } {
  return { width: field.left + field.right, height: field.bottom };
}

/** The row of the READY and GAME OVER text, between the wall and the paddle: 120 for the original rules. */
export function messageRow({ wall, paddle }: Rules): number {
  return Math.floor((wall.top + wall.points.length * wall.brickHeight + paddle.y) / 2 / CHARACTER) * CHARACTER - CHARACTER;
}

/** Which colour a brick row gets: one row each in the original, pairs on the upright field. */
export function colourOfRow(row: number, rows: number, colours: number): number {
  return Math.floor((row * colours) / rows);
}

/** Draws the state in the space screenSize gives; the caller has already set the scale. */
export function render(ctx: CanvasRenderingContext2D, state: GameState, rules: Rules, theme: Theme): void {
  if (theme.look === 'own') {
    renderOwn(ctx, state, rules, theme);
    return;
  }
  const { field, wall, paddle, ball } = rules;
  const { width: WIDTH, height: HEIGHT } = screenSize(rules);
  const rect = (color: string, x: number, y: number, width: number, height: number): void => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
  const fieldColour = state.flash > 0 ? theme.flash : backgroundOf(theme, state.level);
  const text = (value: string, x: number, y: number, align: CanvasTextAlign, onField = true): void => {
    ctx.fillStyle = onField ? readableOn(theme.text, fieldColour) : theme.text;
    ctx.font = theme.font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  };

  const statusHeight = field.top - CHARACTER;
  rect(theme.status, 0, 0, WIDTH, HEIGHT);
  rect(theme.border, field.left - CHARACTER, statusHeight, field.right - field.left + 2 * CHARACTER, HEIGHT - statusHeight);
  rect(fieldColour, field.left, field.top, field.right - field.left, HEIGHT - field.top);
  text(theme.texts.ball + String(state.ballNumber), field.left - CHARACTER, statusHeight / 2, 'left', false);
  const marker = state.paddleWidth < paddle.width ? theme.shrunkMarker : theme.fullMarker;
  rect(marker, (WIDTH - state.paddleWidth) / 2, statusHeight / 2 - CHARACTER / 2, state.paddleWidth, CHARACTER);
  text(theme.texts.score + String(state.score).padStart(5, '0'), field.right + CHARACTER, statusHeight / 2, 'right', false);

  const menu = state.screen === 'menu' || state.screen === 'instructions' || state.screen === 'about' || state.screen === 'difficulty';
  state.bricks.forEach((cells, row) => {
    const colors = theme.bricks[colourOfRow(row, state.bricks.length, theme.bricks.length)];
    if (!colors || menu) return;
    cells.forEach((standing, column) => {
      if (!standing) return;
      const x = field.left + column * wall.brickWidth;
      const y = wall.top + row * wall.brickHeight;
      rect(colors.outline, x, y, wall.brickWidth - 1, wall.brickHeight - 1);
      rect(colors.core, x + 2, y + 2, wall.brickWidth - 5, wall.brickHeight - 5);
    });
  });

  if (!menu) {
    rect(theme.paddle, Math.round(state.paddleX), paddle.y, state.paddleWidth, paddle.height);
  }
  if (!menu && state.screen !== 'building') {
    ctx.strokeStyle = theme.ball;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(state.ball.x + ball.size / 2, state.ball.y + ball.size / 2, (ball.size - ctx.lineWidth) / 2, 0, 2 * Math.PI);
    ctx.stroke();
  }

  if (state.screen !== 'playing' && state.screen !== 'building') {
    const middle = (field.left + field.right) / 2;
    const y = messageRow(rules);
    const { texts } = theme;
    if (state.screen === 'paused' || state.screen === 'countdown') {
      ctx.fillStyle = `rgba(0, 0, 0, ${DIM})`;
      ctx.fillRect(field.left, field.top, field.right - field.left, HEIGHT - field.top);
      ctx.fillStyle = readableOn(theme.text, dimmed(fieldColour));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (state.screen === 'paused') {
        ctx.font = theme.font;
        ctx.fillText(texts.paused, middle, y);
        ctx.fillText(texts.pausedKey, middle, y + 2 * CHARACTER);
      } else {
        ctx.font = countdownFont(theme);
        ctx.fillText(String(Math.ceil(state.pause)), middle, y);
      }
    } else if (state.screen === 'menu') {
      text(texts.title, middle, y - CHARACTER, 'center');
      text(texts.start, middle, y, 'center');
      const boxes = menuBoxes(rules, theme);
      text(texts.instructions, middle, boxes.instructions.y + CHARACTER / 2, 'center');
      text(state.soundOn ? texts.soundOn : texts.soundOff, middle, boxes.sound.y + CHARACTER / 2, 'center');
      text(texts.about, middle, boxes.about.y + CHARACTER / 2, 'center');
      if (state.pause === 0) text(texts.menuKey, middle, y + 4 * CHARACTER, 'center');
    } else if (state.screen === 'instructions') {
      const page = instructionsLayout(ctx, rules, theme);
      text(page.title.text, middle, page.title.y, 'center');
      for (const row of page.rows) text(row.text, middle, row.y, 'center');
      drawPaddleZones(ctx, rules, theme, page.picture, readableOn(theme.text, fieldColour));
      text(page.hint.text, middle, page.hint.y, 'center');
    } else if (state.screen === 'about') {
      const page = aboutLayout(ctx, rules, theme);
      text(page.title.text, middle, page.title.y, 'center');
      for (const row of page.rows) text(row.text, middle, row.y, 'center');
      text(page.hint.text, middle, page.hint.y, 'center');
    } else if (state.screen === 'difficulty') {
      text(texts.challenge, middle, y - 2 * CHARACTER, 'center');
      choiceBoxes(rules, theme).forEach((box, i) => {
        ctx.fillStyle = i === state.choice ? theme.fullMarker : theme.text;
        ctx.font = theme.font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(texts.choices[i] ?? '', middle, box.y + box.height / 2);
      });
      if (texts.chooseKey) text(texts.chooseKey, middle, y + 4 * CHARACTER, 'center');
    } else if (state.screen === 'ready') {
      text(readyText(theme, state.level), middle, y, 'center');
      text(ballOfText(theme, state, rules), middle, y + CHARACTER, 'center');
      if (state.pause === 0) text(texts.serveKey, middle, y + 2 * CHARACTER, 'center');
    } else {
      text(texts.gameOver, middle, y, 'center');
      text(texts.finalScore + String(state.score).padStart(5, '0'), middle, y + CHARACTER, 'center');
      if (state.pause === 0) text(texts.pressKey, middle, y + 3 * CHARACTER, 'center');
    }
  }
}

const RAIL = 3;

/** The game's own look; the same rules and geometry as the retro drawing. */
function renderOwn(ctx: CanvasRenderingContext2D, state: GameState, rules: Rules, theme: Theme): void {
  const { field, wall, paddle, ball, ballsPerGame } = rules;
  const { width: WIDTH, height: HEIGHT } = screenSize(rules);
  const rect = (color: string, x: number, y: number, width: number, height: number): void => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
  const rounded = (color: string, x: number, y: number, width: number, height: number, radius: number): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
  };
  const text = (value: string, color: string, x: number, y: number, align: CanvasTextAlign, font = theme.font): void => {
    // On the coral flash the muted text colour falls below 4.5:1; the light paddle colour stays readable.
    ctx.fillStyle = state.flash > 0 ? theme.paddle : color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  };

  const fieldColour = backgroundOf(theme, state.level);
  rect(fieldColour, 0, 0, WIDTH, HEIGHT);
  rect(theme.border, field.left - RAIL, field.top - RAIL, RAIL, HEIGHT - field.top + RAIL);
  rect(theme.border, field.right, field.top - RAIL, RAIL, HEIGHT - field.top + RAIL);
  rect(theme.border, field.left - RAIL, field.top - RAIL, field.right - field.left + 2 * RAIL, RAIL);

  state.bricks.forEach((cells, row) => {
    const colors = theme.bricks[colourOfRow(row, state.bricks.length, theme.bricks.length)];
    if (!colors || state.screen === 'menu' || state.screen === 'instructions' || state.screen === 'about' || state.screen === 'difficulty') return;
    cells.forEach((standing, column) => {
      if (!standing) return;
      const x = field.left + column * wall.brickWidth + 1;
      const y = wall.top + row * wall.brickHeight;
      rounded(colors.outline, x, y, wall.brickWidth - 2, wall.brickHeight - 1, 2.5);
      rect(colors.core, x + 2, y, wall.brickWidth - 6, 1);
    });
  });

  if (state.screen !== 'menu' && state.screen !== 'instructions' && state.screen !== 'about' && state.screen !== 'difficulty') {
    rounded(theme.paddle, Math.round(state.paddleX), paddle.y, state.paddleWidth, paddle.height, paddle.height / 2);

    if (state.screen !== 'building') {
      ctx.fillStyle = theme.ball;
      ctx.beginPath();
      ctx.arc(state.ball.x + ball.size / 2, state.ball.y + ball.size / 2, ball.size / 2, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  if (state.flash > 0) {
    ctx.globalAlpha = theme.flashOpacity;
    rect(theme.flash, field.left, field.top, field.right - field.left, paddle.y + paddle.height + 2 - field.top);
    ctx.globalAlpha = 1;
  }

  // The status bar sits in the lost-ball zone and is drawn last, so a missed ball slides under it.
  const barTop = paddle.y + paddle.height + 2;
  const barMiddle = (barTop + HEIGHT) / 2;
  rect(theme.status, 0, barTop, WIDTH, HEIGHT - barTop);
  const left = field.left;
  for (let i = 0; i < ballsPerGame; i++) {
    const remaining = state.screen !== 'gameOver' && i < ballsPerGame - state.ballNumber + 1;
    ctx.fillStyle = remaining ? theme.fullMarker : theme.shrunkMarker;
    ctx.beginPath();
    ctx.arc(left + 2.5 + i * 7, barMiddle, 2, 0, 2 * Math.PI);
    ctx.fill();
  }
  text(theme.texts.ball, theme.text, left + ballsPerGame * 7 + 3, barMiddle, 'left');
  text(theme.texts.score + String(state.score), theme.text, field.right, barMiddle, 'right');

  if (state.screen !== 'playing' && state.screen !== 'building') {
    const middle = (field.left + field.right) / 2;
    const y = messageRow(rules);
    const { texts } = theme;
    if (state.screen === 'paused' || state.screen === 'countdown') {
      ctx.fillStyle = `rgba(0, 0, 0, ${DIM})`;
      ctx.fillRect(field.left, field.top, field.right - field.left, barTop - field.top);
      const colour = readableOn(theme.paddle, dimmed(fieldColour));
      if (state.screen === 'paused') {
        text(texts.paused, colour, middle, y, 'center', theme.titleFont);
        text(texts.pausedKey, readableOn(theme.text, dimmed(fieldColour)), middle, y + 2 * CHARACTER, 'center');
      } else {
        text(String(Math.ceil(state.pause)), colour, middle, y, 'center', countdownFont(theme));
      }
    } else if (state.screen === 'menu') {
      // Centred in the open field: large title, a row of bricks, a start button, the hint.
      const centre = Math.round((field.top + paddle.y) / 2);
      text(texts.title, theme.paddle, middle, centre - 26, 'center', theme.titleFont);
      const brick = { width: 14, height: 6, gap: 3 };
      const rowWidth = theme.bricks.length * (brick.width + brick.gap) - brick.gap;
      theme.bricks.forEach((colors, i) => {
        rounded(colors.outline, middle - rowWidth / 2 + i * (brick.width + brick.gap), centre - 9, brick.width, brick.height, 2.5);
      });
      const button = { width: 84, height: 16 };
      const buttonColour = theme.bricks[0]?.outline ?? theme.paddle;
      rounded(buttonColour, middle - button.width / 2, centre + 4, button.width, button.height, button.height / 2);
      text(texts.start, theme.background, middle, centre + 4 + button.height / 2, 'center', theme.buttonFont);
      const boxes = menuBoxes(rules, theme);
      const pills: [Box, string][] = [[boxes.instructions, texts.instructions], [boxes.sound, state.soundOn ? texts.soundOn : texts.soundOff], [boxes.about, texts.about]];
      for (const [pill, label] of pills) {
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(pill.x + 0.5, pill.y + 0.5, pill.width - 1, pill.height - 1, pill.height / 2);
        ctx.stroke();
        text(label, theme.text, pill.x + pill.width / 2, pill.y + pill.height / 2, 'center');
      }
      if (state.pause === 0) text(texts.menuKey, theme.text, middle, centre + 46, 'center');
    } else if (state.screen === 'instructions') {
      const page = instructionsLayout(ctx, rules, theme);
      text(page.title.text, theme.paddle, middle, page.title.y, 'center', theme.titleFont);
      for (const row of page.rows) text(row.text, theme.text, middle, row.y, 'center');
      drawPaddleZones(ctx, rules, theme, page.picture, theme.paddle);
      text(page.hint.text, theme.text, middle, page.hint.y, 'center');
    } else if (state.screen === 'about') {
      const page = aboutLayout(ctx, rules, theme);
      text(page.title.text, theme.paddle, middle, page.title.y, 'center', theme.titleFont);
      for (const row of page.rows) text(row.text, theme.text, middle, row.y, 'center');
      text(page.hint.text, theme.text, middle, page.hint.y, 'center');
    } else if (state.screen === 'difficulty') {
      const centre = Math.round((field.top + paddle.y) / 2);
      text(texts.challenge, theme.paddle, middle, centre - 26, 'center', theme.titleFont);
      choiceBoxes(rules, theme).forEach((box, i) => {
        const chosen = i === state.choice;
        rounded(chosen ? (theme.bricks[0]?.outline ?? theme.paddle) : theme.border, box.x, box.y, box.width, box.height, box.height / 2);
        text(texts.choices[i] ?? '', chosen ? theme.background : theme.paddle, middle, box.y + box.height / 2, 'center', theme.buttonFont);
      });
      if (texts.chooseKey) text(texts.chooseKey, theme.text, middle, centre + 50, 'center');
    } else if (state.screen === 'ready') {
      text(readyText(theme, state.level), theme.paddle, middle, y, 'center');
      text(ballOfText(theme, state, rules), theme.text, middle, y + CHARACTER, 'center');
      if (state.pause === 0) text(texts.serveKey, theme.text, middle, y + 2 * CHARACTER, 'center');
    } else {
      text(texts.gameOver, theme.paddle, middle, y, 'center');
      text(texts.finalScore + String(state.score), theme.text, middle, y + CHARACTER, 'center');
      if (state.pause === 0) text(texts.pressKey, theme.text, middle, y + 3 * CHARACTER, 'center');
    }
  }
}
