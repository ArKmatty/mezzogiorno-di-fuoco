# Mezzogiorno di Fuoco

**Mezzogiorno di Fuoco** is a single-player, top-down western roguelite shooter that runs in the browser. The game and its interface are in Italian, with an English option. It renders on a 1920 × 1080 canvas (640 × 360 logical units), with original art drawn in canvas, keyboard and mouse controls, procedural room layouts, and fully procedural western music and sound effects synthesized with Web Audio.

## The game

Start at the refuge, prepare for a run, and take the road into a branching set of rooms. Fight through four floors of 8–17 rooms each, collect treasure, choose upgrades, and defeat each floor boss. Room routes and layouts vary between runs. A run modifier changes the hazards or rewards for that run. The main menu also has a daily challenge: the same map, modifier and loot for every player on that date.

The refuge is the progression and preparation area. It includes an arsenal for unlocking weapons, a tailor for character skins, contracts with three objectives and a reward, and a trophy display. Credits and unlocked content persist between runs. Defeat ends the run and returns the player to the refuge; credits are retained.

### Main systems

- **Combat:** Aim with the mouse and fire with the left button. The revolver has infinite ammunition and reloads automatically. Secondary weapons have limited ammunition and can be found in chests.
- **Movement:** Move, dodge, interact with room objects, and use cover while avoiding enemy attacks. Enemy types use different ranged, melee, charging, and explosive attacks.
- **Rooms and floors:** Each floor has a generated room graph with combat, elite, treasure, and boss rooms. Use the map to plan a route. Some rooms have destructible props, environmental hazards, or secret passages.
- **Loot and builds:** Chests offer a choice of one of three upgrades. You can reroll the upgrade cards once per chest, or skip the loot for healing or credits. Upgrade combinations can activate synergies for the current run.
- **Traveling shop:** After each floor boss, a shop sells health, ammunition, and a random upgrade for credits before the next floor.
- **Accessibility:** Screen shake has three levels (off, half, full). Every gameplay key can be rebound from the pause menu.
- **Long-term progression:** Earn credits, unlock weapons and skins, complete contracts and weapon challenges, and record boss victories.
- **Bosses:** The four floors have their own bosses: El Jefe, El Toro, Il Reverendo, and El Verdugo. The first three each unlock a new weapon for your pool; El Verdugo pays a large credit bounty. Hidden rooms on floors two and three can lead to the secret boss El Cuervo, who guards a treasure.
- **Presentation and audio:** Pixel art and UI are drawn on canvas. Music, ambience, and all effects are synthesized at runtime with Web Audio. Each weapon has its own pre-rendered gunshot with 7/8-bit grit, canyon echoes and mechanical layers (bolt, lever); impacts, kills, explosions and reloads use layered Western-flavoured effects.

## Controls

| Action | Control |
| --- | --- |
| Move | `W` `A` `S` `D` or arrow keys |
| Aim | Mouse |
| Fire | Left mouse button (hold to keep firing) |
| Dodge | `Space` or `Shift` |
| Reload | `R` |
| Change weapon | `1`, `2`, `Q`, or mouse wheel |
| Interact | `E` |
| Open or close floor map | `Tab` |
| Pause or resume | `Esc` or `P` |
| Mute audio | `M` |
| Volume | `-` and `+` keys; `A` and `D` in the menu or pause screen |

The floor map is an overlay; the game continues while it is open. In menus, use the arrow keys and `Enter`, or click an item. Gameplay keys can be changed from the pause menu (`Keys`).

The main menu has a daily challenge item (second row) and a language item (fifth row, `L` key) that switches the interface between Italian and English and saves the choice. Add `?lang=en` or `?lang=it` to the page address to pick a language when no choice is saved yet. Without a saved choice or address parameter, the game follows the browser language (Italian for Italian browsers, English otherwise).

## Run locally

No install or build step is needed. Open the root [`index.html`](index.html) in a modern desktop browser. The game also supports serving the files from a static web server. The published runtime copy is in [`dist/`](dist/); regenerate it with `node scripts/build.js` after changing the sources.

Add `?debug` to the page address to expose the testing hooks as `window.__mdf`.

Browser audio starts after a user gesture. All audio is synthesized in the browser, so opening `index.html` directly from disk behaves the same as serving it from a static web server; no sound files need to load.

## Project layout

### Game source

| Path | Purpose |
| --- | --- |
| [`index.html`](index.html) | Canvas element and ordered script loading. |
| [`style.css`](style.css) | Page layout and responsive canvas sizing. |
| [`js/art.js`](js/art.js) | Pixel-art drawing primitives, bitmap lettering, palettes, and generated art. |
| [`js/i18n.js`](js/i18n.js) | Italian to English dictionary, language selection and saved preference, text translation for drawn strings and page labels. |
| [`js/audio.js`](js/audio.js) | Music, ambience, synthesized weapon shots and sound effects, volume, and adaptive moods. |
| [`js/data.js`](js/data.js) | Weapon, upgrade, synergy, floor, hazard, boss, and room-shape data. |
| [`js/floorgen.js`](js/floorgen.js) | Floor room-graph generation and map layout helpers. |
| [`js/contracts.js`](js/contracts.js) | Contract goals, progress, and weapon unlock challenges. |
| [`js/core.js`](js/core.js) | Game state, input, save data, run setup, transitions, and canvas sizing. |
| [`js/world.js`](js/world.js) | Room construction, props, exits, navigation grids, and room entry. |
| [`js/engine.js`](js/engine.js) | Player movement, collisions, weapons, pickups, chests, and hazards. |
| [`js/enemies.js`](js/enemies.js) | Enemy projectiles, movement, and enemy behavior. |
| [`js/bosses.js`](js/bosses.js) | Boss phases and attack patterns. |
| [`js/combat.js`](js/combat.js) | Damage, enemy deaths, room completion, and simulation updates. |
| [`js/render.js`](js/render.js) | World, characters, props, and scene rendering. |
| [`js/ui.js`](js/ui.js) | HUD, main menu, refuge, help, pause, loot, and result screens. |
| [`js/game.js`](js/game.js) | Floor map, final render dispatch, animation loop, and startup. |

The browser source uses classic script files rather than a bundler. Keep the script order in `index.html` intact when changing the module layout.

### Assets, tests, and deployment

- `assets/audio/` is kept for provenance: it holds the former adapted revolver recording and its unedited download, with attribution and license notes in [`assets/audio/SOURCES.md`](assets/audio/SOURCES.md). The game no longer loads it; every shot is synthesized in `js/audio.js`.
- `dist/` contains the static deployment copy of the game, including its own `index.html`, CSS and JavaScript. It is generated by `scripts/build.js`; do not edit it by hand.
- `tests/run-tests.js` covers data consistency, room generation, contracts, and the English dictionary. Run it with `node tests/run-tests.js` when Node.js is available; it uses Node's built-in `assert` module.
- `tests/game-tests.js` covers chests, ambushes, the secret room, save loading, upgrade rules, loot reroll and skip, the shop, the daily challenge, key rebinding, the trophy board, the secret-boss floors, and UI drawing. Run it with `node tests/game-tests.js`.
- `scripts/playtest.js` is a headless bot that plays full runs. Use it to compare upgrades, secondary weapons, and natural runs:
  `node scripts/playtest.js --seeds 20 --suite all` (suites: `upgrades`, `weapons`, `natural`; options: `--only a,b`, `--json file.json`). It can also be required as a module (`runBot`, `runSuite`, `loadGame`).
- `scripts/floors.py` prepares the saloon and street floors from two 1024 × 1024 textures (needs Pillow and numpy): `python scripts/floors.py wood.png sand.png`, then `node scripts/sprites.js` and `node scripts/build.js`.
- `worker.js`, `sites.manifest.json`, and `site.json` configure static asset hosting. The worker serves the files from `dist/`.

## Claude Code tools (optional)

These only affect Claude Code sessions; the game does not use them. [`.claude/settings.json`](.claude/settings.json) enables two plugins, Superpowers and PR Review Toolkit, and a hook for [rtk](https://github.com/rtk-ai/rtk), which shortens command output to save tokens.

**On your computer**, enabling a plugin does not download it. Run once per clone, from the project folder:

```
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin install superpowers@claude-plugins-official --scope project
claude plugin install pr-review-toolkit@claude-plugins-official --scope project
```

rtk is tested here at version 1.4.0. On Windows:

```
winget install rtk-ai.rtk --version 1.4.0
```

Restart Claude Code afterwards. The hook does nothing when rtk is missing. Skip `rtk init -g`, even though rtk may suggest it: this repository already has the hook. The hook covers the Bash tool, which on Windows needs Git Bash.

**In claude.ai project threads**, repository hooks do not run, and plugins come from your account: enable them at [claude.ai/customize/plugins](https://claude.ai/customize/plugins).

## Saved progress

Progress is stored in browser `localStorage` under the key `mdf_save_v3`. It includes credits, unlocked weapons and skins, boss records, run totals, contract state, challenge counters, key bindings, screen shake level, and the daily challenge result. Save data belongs to the browser storage context used to play the game.
