import { builtInSpeeds, FASTEST, SLOWEST, type Speeds, validSpeeds } from './speeds';

const LEVELS = ['Easy', 'Normal', 'Fast'] as const;
const FIELDS = [
  ['wide', 'PC'],
  ['upright', 'Phone'],
] as const;

/**
 * A small panel to set the ball speed of each level. Save hands the six values over; Reset hands over
 * the built-in ones. By default it floats over the top right corner of the game, which stays playable
 * underneath; `inline` puts it in the flow of its parent instead (a side column).
 */
export function showSpeedPanel(parent: HTMLElement, current: Speeds, onSave: (speeds: Speeds) => void, options: { inline?: boolean } = {}): HTMLElement {
  const panel = document.createElement('form');
  panel.setAttribute('aria-label', 'Ball speed settings');
  Object.assign(panel.style, {
    padding: '12px 14px', borderRadius: '10px',
    background: '#1f2742', color: '#f2ede4', border: '1px solid #3d4670', font: '14px "Segoe UI", system-ui, sans-serif',
    ...(options.inline
      ? { marginTop: '16px', boxSizing: 'border-box', maxWidth: '100%' }
      : { position: 'fixed', top: '8px', right: '8px', zIndex: '1', boxShadow: '0 4px 16px rgba(0,0,0,.4)' }),
  });

  // The title folds the panel away, so it never hides the game on a small screen.
  const title = document.createElement('button');
  title.type = 'button';
  title.setAttribute('aria-expanded', 'true');
  Object.assign(title.style, { display: 'block', width: '100%', textAlign: 'left', padding: '0', border: 'none', background: 'none', color: 'inherit', font: 'inherit', fontWeight: '600', cursor: 'pointer' });
  const body = document.createElement('div');
  body.style.marginTop = '8px';
  const fold = (open: boolean): void => {
    body.style.display = open ? '' : 'none';
    title.textContent = open ? 'Ball speed (px/s)  \u2212' : 'Ball speed  +';
    title.setAttribute('aria-expanded', String(open));
  };
  title.addEventListener('click', () => fold(body.style.display === 'none'));
  fold(true);
  panel.append(title, body);

  const grid = document.createElement('div');
  Object.assign(grid.style, { display: 'grid', gridTemplateColumns: options.inline ? 'auto minmax(0, 72px) minmax(0, 72px)' : 'auto 72px 72px', gap: '6px 8px', alignItems: 'center' });
  const cell = (text: string, bold = false): HTMLElement => {
    const span = document.createElement('span');
    span.textContent = text;
    if (bold) span.style.fontWeight = '600';
    span.style.color = '#c9cfe6';
    return span;
  };
  grid.append(cell(''), ...FIELDS.map(([, label]) => cell(label, true)));
  const inputs: Record<string, HTMLInputElement[]> = { wide: [], upright: [] };
  LEVELS.forEach((level, index) => {
    grid.append(cell(level));
    for (const [field, label] of FIELDS) {
      const input = document.createElement('input');
      Object.assign(input, { type: 'number', min: String(SLOWEST), max: String(FASTEST), step: '1', required: true });
      input.value = String(current[field][index]);
      input.setAttribute('aria-label', `${level}, ${label}`);
      Object.assign(input.style, { width: '100%', boxSizing: 'border-box', padding: '4px 6px', font: 'inherit', borderRadius: '6px', border: '1px solid #3d4670', background: '#141a2e', color: '#f2ede4' });
      inputs[field]?.push(input);
      grid.append(input);
    }
  });
  body.append(grid);

  const message = document.createElement('div');
  Object.assign(message.style, { minHeight: '18px', marginTop: '6px', fontSize: '12px', color: '#f4a392' });
  body.append(message);

  const buttons = document.createElement('div');
  Object.assign(buttons.style, { display: 'flex', gap: '8px', marginTop: '4px' });
  const button = (text: string, primary: boolean): HTMLButtonElement => {
    const b = document.createElement('button');
    b.textContent = text;
    b.type = primary ? 'submit' : 'button';
    Object.assign(b.style, {
      flex: '1', padding: '6px 10px', font: 'inherit', fontWeight: '600', borderRadius: '999px', cursor: 'pointer',
      border: primary ? 'none' : '1px solid #3d4670', background: primary ? '#e8735a' : 'transparent', color: primary ? '#141a2e' : '#f2ede4',
    });
    return b;
  };
  const save = button('Save', true);
  const reset = button('Reset', false);
  buttons.append(save, reset);
  body.append(buttons);

  const read = (field: 'wide' | 'upright') => (inputs[field] ?? []).map((input) => Number(input.value)) as unknown as [number, number, number];
  panel.addEventListener('submit', (event) => {
    event.preventDefault();
    const speeds: Speeds = { wide: read('wide'), upright: read('upright') };
    if (!validSpeeds(speeds)) {
      message.textContent = `Each speed must be ${SLOWEST} to ${FASTEST}.`;
      return;
    }
    onSave(speeds);
  });
  reset.addEventListener('click', () => onSave(builtInSpeeds));

  parent.append(panel);
  return panel;
}
