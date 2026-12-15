# Neural Bricks

A brick game with its own look and sounds, built on the game rules of *Bricks* (1984, MS-DOS) by
Vince Bly. Unofficial; not made or endorsed by Vince Bly. The rules and the idea come from the
original; no original code, graphics or sounds are used.

**Play it:** https://foxincontext.com/neuralbricks/ - a project by Fox in Context.

## Looks

- **Neural Bricks** (default): the game's own design - night navy field, rounded bricks and paddle,
  own colours, fonts, menus and sounds. This is the look of the public web version and the only look
  of the Power Platform package (`dataverse/`).
- `?mode=retro` (web version only): an older look in the style of the 1984 game, kept for comparison.
- `?mode=config` (web version): a panel to set the ball speeds, kept in the browser. In the Power
  Platform package an administrator sets them for everyone (see `dataverse/GUIDE.md`).


## Running it

Needs Node.js 22.12 or newer.

- `npm install` once
- `npm run dev` opens the game at http://localhost:5180
- `npm run phone` lets a phone on the same Wi-Fi open the game, at the "Network" address it prints.
  It is plain HTTP open to the whole network: use it only on a home Wi-Fi. Installing and offline play
  need HTTPS hosting (or localhost), so they do not work this way.
- `python tools/make-icons.py` redraws the icons in `public/`
- `npm test` runs the tests, `npm run build` makes the finished version in `dist/`
