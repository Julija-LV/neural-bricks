# Neural Bricks in Power Platform (Dataverse)

Neural Bricks is a brick game with its own look and sounds (night navy field, rounded bricks, own
menus), built on the game rules of *Bricks* (1984) by Vince Bly. It is unofficial and not made or
endorsed by Vince Bly; no code, graphics or sounds of the original are used. This package has only
the Neural Bricks look.

The technical names (solution `BricksGame`, prefix `brk`, the tables) keep the word "Bricks"; only
what players see is called Neural Bricks.

The game runs as a web resource inside your environment. Users are signed in with their Entra ID
already, so the game has no login of its own.

Tested in a real Dataverse developer environment (December 2026): setup, playing, saving and the
top 10. Still do your first run in a development or sandbox environment.

## What is in this folder

| File | Use |
|---|---|
| `bricks-setup.html` | One-click setup: creates everything below |
| `web-resources/index.html`, `web-resources/app.js` | The game (only needed for the manual way) |
| `README.md` | This guide |

## What gets created

Solution **BricksGame**, publisher prefix `brk`.

**Table Bricks Player** (`brk_player`, set `brk_players`, user owned)

| Column | Type | Note |
|---|---|---|
| `brk_nickname` | Text 20, primary | unique (alternate key) |
| `brk_userkey` | Text 40 | the user's systemuser id; unique (alternate key), so one player per user |
| `brk_bestscore` | Whole number | shown in the top list |
| `brk_bestdifficulty` | Whole number | 0 Easy, 1 Normal, 2 Fast |

**Table Bricks Game Session** (`brk_gamesession`, set `brk_gamesessions`, user owned)

| Column | Type | Note |
|---|---|---|
| `brk_name` | Text 100, primary | "nickname - score" |
| `brk_playerid` | Lookup to Bricks Player | deleting a player deletes the sessions |
| `brk_score`, `brk_level`, `brk_difficulty` | Whole number | |
| `brk_durationseconds` | Whole number | first serve to end, pauses included |
| `brk_completed` | Yes/No | No = page closed during a game |

Date and time of a game: the standard column `createdon`.

**Table Bricks Setting** (`brk_setting`, set `brk_settings`, organisation owned)

| Column | Type | Note |
|---|---|---|
| `brk_name` | Text 50, primary | one row per speed: `Ball speed - PC - Easy` ... `Ball speed - Phone - Fast` |
| `brk_value` | Text 400 | the speed in px/s; a missing or invalid row = the built-in speed |

Older versions kept all speeds in one row `ballspeeds` (JSON). The game still reads it while no
per-speed row exists and removes it on the next save.

**Security role Bricks Player**

| Table | Create | Read | Write | Append | Append To |
|---|---|---|---|---|---|
| Bricks Player | User | Organization | User | User | User |
| Bricks Game Session | User | User | - | User | User |
| Bricks Setting | - | Organization | - | - | - |

So everyone sees nicknames and best scores; the game history of a user is visible to that user and
to administrators only.

## Before you start

- A Dataverse environment and the System Administrator or System Customizer role.
- Your organisation's OK to add this solution (IT / platform owner).
- Licences: custom tables in Dataverse generally need Power Apps Premium (per user or per app).
  Some Dynamics 365 licences include limited rights. **Check this with your licence owner first.**
- Personal data: the game records who played, when and how well. In many companies that needs a
  word with data protection or the employee representatives.

## 1. Run the setup

1. Open [make.powerapps.com](https://make.powerapps.com), choose the development environment.
2. **Solutions > New solution**, name it `BricksSetup` (temporary; any publisher).
3. In it: **New > More > Web resource**. Upload `bricks-setup.html`, name `setup.html`,
   type *Webpage (HTML)*. Save, then **Publish**.
4. Open `https://<your-org>.crm<n>.dynamics.com/WebResources/<prefix>_setup.html`
   (`<prefix>` is that publisher's prefix; the org address is under Settings > Session details).
5. Press **Create in this environment** and wait for "Done". If a step fails, the log names it;
   fix the cause and press again.
6. Delete the `setup.html` web resource and the `BricksSetup` solution.

## 2. Make it an app

1. Open solution **Bricks Game** > **New > App > Model-driven app**, name it `Neural Bricks`.
2. **Add page > Navigation only** (or edit the navigation), then **Add > Subarea**:
   content type *Web resource*, choose `brk_/bricks/index.html`, title `Neural Bricks`.
3. Optional, for administrators: add the two tables as pages to browse players and sessions.
4. **Save**, **Publish**.

## Ball speeds (administrators)

All players use the same ball speeds, so the top 10 stays fair. An administrator (System
Administrator or System Customizer) sets them:

1. Open the game address with the parameter `data=mode%3Dconfig`:
   `https://<your-org>.crm<n>.dynamics.com/WebResources/brk_/bricks/index.html?data=mode%3Dconfig`
   (a Dataverse web resource accepts only the `data` parameter for its own values).
2. The panel **Ball speed (px/s)**, in the side column under the top list, shows Easy, Normal and
   Fast for the PC field and the upright phone field (20 to 480 each). **Save** stores all six in
   Bricks Setting for everyone, one row each; **Reset** stores the built-in speeds (PC 100/135/170,
   phone 140/185/231) the same way. Saving needs create, write and delete rights on Bricks Setting.
3. Players get the new speeds the next time they open the game.

A player without write rights who opens this address sees the panel, but saving fails. Scores
already in the top 10 were played at the old speeds; to start a fair new round, delete or reset the
player records.

## 3. Give users access

1. Each player needs **Basic User** and **Bricks Player**. For everyone at once: Power Platform
   admin center > environment > **Settings > Users + permissions > Teams**, open the default team of
   the root business unit and add the role **Bricks Player** (its members are all users of that unit).
   For a smaller group, use an Entra ID group team instead.
2. In the app designer or the app list: **Share** the Neural Bricks app with the same users and roles.

## 4. Check

1. Sign in as a normal user (not an administrator). Open the app: the nickname dialog appears.
2. Play one game to the end. The panel says "Saved." and the score shows in the top 10.
3. Reload: no nickname dialog, your best score is shown.
4. A second user cannot take the same nickname and cannot see the first user's sessions.

## 5. Move to test / production

In the development environment: **Solutions > Bricks Game > Export** as *Managed*, then **Import**
into the target environment. Repeat step 3 there.

## Without the setup page

Create the solution, publisher (`brk`), tables, columns, the relationship, both keys and the role by
hand, exactly as in "What gets created" (the lookup's schema name must be `brk_PlayerId`, the set
names `brk_players` and `brk_gamesessions`). Set the role's member privilege inheritance to
*Direct User access level and Team privileges*. Upload `web-resources/index.html` as
`bricks/index.html` and `web-resources/app.js` as `bricks/app.js` (the maker portal adds `brk_`),
publish all, then continue with step 2.

## Limits

- **Scores can be faked.** The browser writes them, so a user with developer tools can post any
  number. Fine for fun; with a prize, add a server-side check (plug-in) first. Remove a fake score by
  editing or deleting the player record.
- A nickname is chosen once. An administrator can change `brk_nickname` on the record.
- Nicknames hide names in the game only. Whoever can read the table can see the record owner.
- A phone held upright plays a taller field than a PC; both count in the same top list.
- The retro look (`?mode=retro`) of the web version is not part of this package.
- Closing the page during a game saves it as not completed, if the browser still sends the request.
- To remove the game: delete the app, then delete the managed solution (this deletes all its data).
