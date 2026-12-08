# First Ascent — BGA implementation

## Overview
First Ascent is a 2–5 player climbing board game (designed by Kate Otte). Players climb a hex-tile mountain by spending Asset cards, Water and Psych. Each round has three phases: Climb, Follow, Rerack. A player climbing their eighth Pitch (using their last Rope) triggers the end of the game: the current Climb Phase and Follow Phase are completed, then final scoring. There is no final Rerack Phase (RULES.md p. 13). Full rules: `misc/docs/RULES.md`.

This repo is the Board Game Arena (BGA) Studio implementation (game name `firstascent`). It is tested on BGA Studio, not locally. Files are uploaded to Studio's SFTP workspace, and only the game bundle reaches the game server, after BGA's security scan (`misc/docs/BGA_PITFALLS.md`, "Studio file hygiene").

## Current state and goal
- **Now:** partway through the migration (the current step is in `misc/docs/progress.md`); no class structure yet, apart from the State classes (P2.1 to P2.7: every game state is a State class). Since P3.1–P3.3 the client is ready for strict mode, `modules/utils.js` gets the game from its constructor (neither client file uses the global `gameui`), and the first framework calls go through `this.bga`; since P3.4 the rest do too (the legacy ones through `this.bga.gameui`, until P5.1 switches them to `statusBar` and `dialogs`), and action-button handlers are callbacks, not method names. Since P3.5 the client is ES modules: `modules/js/Game.js` (`export class Game`, given `bga` by its constructor; not `gameui`), `modules/js/Utils.js` and `modules/js/core/Log.js` (the log hooks on `bga.gameui`), and the members the client still took from `gameui` go through `this.bga.gameui` (until P5.1). Since P4.1 the animation helpers are in `modules/js/core/Animations.js` (`animate()`, the z-index tracker, the registry of unresolved waits), behind two delegating methods in `Utils.js`. The code is two giant files (client `modules/js/Game.js`, `firstascent.js` until P3.5; server `modules/php/Game.php`, moved into the current file layout in P1.2), with the states in `modules/php/States/` (`states.inc.php` was deleted in P2.6–P2.7; the framework supplies states 1 and 99), actions as autowired `act*` methods in `Game.php` (`firstascent.action.php` was deleted in P1.10), and layout in `.tpl`/`.view.php`.
- **Goal:** migrate to the current BGA framework (`modules/php/Game.php`, `modules/php/States/` state classes, `modules/js/Game.js`, autowired actions). Restructure into classes along the way. Most known bugs are fixed in the migrated code, not the legacy code; see `misc/docs/PROCEDURES.md` for what is in scope before the migration. Resubmission to BGA comes after the full plan, including P8 (post-migration UX and components); the migrated build goes to the private alpha at P7.4 (`misc/docs/DECISIONS.md`, D14).
- **Top priority:** the intermittent freezes. Cause found and investigation closed: a notification handler either waits on an animation that can never finish (for example, inside a container the player hid) or throws before its release call, stranding that client's queue until a refresh. Two targeted legacy fixes cover this; the rest goes into the migration principles. Conclusions, decisions and principles: `misc/docs/DECISIONS.md`.

## File map (existing code, repo root)
| File | Role |
|---|---|
| `modules/js/Game.js` | Client UI: the ES-module class `Game` (`export class`; the framework passes `bga` to its constructor; not a `gameui` subclass). `firstascent.js` until P3.5. Imports `Utils.js` and `core/Log.js` (`installLogHooks`: the log hooks on `bga.gameui`). ~13.5k lines, 729 KB. **Largest file.** |
| `modules/php/Game.php` | Server game logic (`Bga\Games\FirstAscent\Game extends Table`): setup, `getAllDatas`, state `st*`/`arg*` functions, game actions. ~6.5k lines, 351 KB. **Second largest.** |
| `modules/js/Utils.js` | Client helper class (`export class Utils`): selectables, z-index handling, and the game's animation sequences; `moveToNewParent` and `animationPromise` delegate to `core/Animations.js` (since P4.1); the game in a module-level `let game`. `modules/utils.js` until P3.5. Imported by `Game.js`. 207 KB. |
| `modules/js/core/Animations.js` | The animation helpers (P4.1; `MIGRATION_PLAN.md` §4.2): `animate()`, `moveToNewParent`, the z-index tracker, the fallback, and the registry of unresolved waits (`setAnimationOrigin`, `pendingAnimationWaits`). Imports nothing; `initAnimations(game)` is called by `Utils`' constructor. Tested by `misc/tests/animations.html` (served from the repo root with `py -m http.server`; not deployed). 20 KB. |
| `modules/php/UtilTrait.php` | `UtilTrait` (namespace `Bga\Games\FirstAscent`), shared server helpers, used by `Game` and loaded by the framework's autoload. |
| `modules/php/States/` | State classes (namespace `Bga\Games\FirstAscent\States`), one file per state, each replacing an entry of the deleted `states.inc.php`: `CharacterSelection.php` (2) and `NextCharacterSelect.php` (3) since P2.1; `DrawAssets.php` (10), `NextDraw.php` (11), `NextRound.php` (12) and `Resting.php` (33) since P2.2; `ClimbOrRest.php` (20), `NextClimb.php` (25), `RiskSummitBeta.php` (50) and `CrimperClimbingCards.php` (60) since P2.3; `ClimbingCard.php` (21), `DiscardAssets.php` (22), `SelectOpponent.php` (23), `SelectPortaledge.php` (24), `PortaledgeAll.php` (26), `AddTokenToPitch.php` (27), `StealFromAssetBoard.php` (28), `AddAssetToAssetBoard.php` (29), `ChooseSummitBetaToken.php` (30), `ChooseTechniqueToken.php` (31) and `TechniqueOpponent.php` (32) since P2.4–P2.5; `MatchingTechniques.php` (40), `FlagPermanentAssets.php` (41), `ChoosePermanentAssets.php` (42, multiactive), `GrantPermanentAssets.php` (43), `FlipPlayedAssets.php` (44) and `PreGameEnd.php` (98) since P2.6–P2.7, with the traits they share in `Traits/` (namespace `Bga\Games\FirstAscent\States\Traits`: `AnyTimeSummitBetaActions`, `UndoClimbingCardAction`). |
| `firstascent.action.php` | Deleted in P1.10: every action is autowired in `modules/php/Game.php`. It is gone from Studio's game server too (U17, `MIGRATION_PLAN.md`). |
| `material.inc.php` | Static game data: cards, pitches, tokens, characters (data only, 167 KB). |
| `firstascent_firstascent.tpl`, `firstascent.view.php` | HTML layout template (legacy). |
| `firstascent.css` | All styles. |
| `dbmodel.sql`, `stats.json`, `gameoptions.json`, `gameinfos.inc.php` | DB schema, stats, options, game metadata. |
| `img/` | Board, card, token and sprite images. |
| `_ide_helper.php`, `bga-framework.d.ts` | IDE stubs for the framework. Not game code; ignore. |
| `.vscode/sftp.json` | Studio deploy config for the VS Code SFTP extension (Natizyskunk). Exists only on the desktop: the laptop has no VS Code setup and no such file, and deploys with WinSCP. Authenticates with an SSH key via the Windows OpenSSH agent (`agent` option); contains no secret. Untracked (listed in `.gitignore`): don't commit it, and don't edit it without Jonathan's go-ahead. |
| `version.php`, `LICENCE_BGA`, `misc/README`, `modules/README` | BGA boilerplate. Don't edit. |

## Doc map: `misc/docs/`
- `PROCEDURES.md`: working rules (read first).
- `progress.md`: step log, one entry per step, newest first. The latest entry says what was done and what's next. Entries before 2026-12-02 are in `archive/`.
- `archive/`: older `progress.md` entries, moved verbatim (`progress-2026-10-12-to-2026-12-01.md`).
- `RULES.md`: complete rulebook transcription (page markers `<!-- p. N -->`). It also transcribes Guide Mode (simplified rules, p. 18 onward). Guide Mode is not implemented and not planned; ignore it, and never treat a difference from Guide Mode as a bug.
- `TODO.md`: known bugs (`[state]` = client out of sync with game state), test scenarios, planned improvements.
- `DECISIONS.md`: reasoning behind project decisions.
- `MIGRATION_PLAN.md`: the migration plan, approved 2026-10-21 (its decisions D1–D14 are in `DECISIONS.md`). It covers which legacy and current-framework pieces can coexist, the phases and steps (scope, files, done criteria, playtests), the class structure, the design for the migration principles, the debug functions and the regression strategy.
- `FREEZE_INVESTIGATION.md`: the closed freeze investigation: review, playtest results, suspects and code locations. Conclusions are in `DECISIONS.md`.
- `RULES_CHECK.md`: where the code departs from `RULES.md` or the rules are silent, with Jonathan's answers. Record new items here and ask Jonathan before changing rules logic.
- `UX_CHANGES.md`: register of proposed and decided UX changes (UX-n), including the BGA review feedback. The migration is parity only; decided items are implemented in P8.
- `BGA_PITFALLS.md`: BGA and Studio pitfalls (Studio files, test tables, PHP and database, zombies and states, the client). Consult it before steps that touch those areas.
- `bga/current/`: current BGA framework docs: `game-files/` (Game.php, Game.js, State classes, dbmodel, …), `components/` (BgaCards, ItemManager, BgaAnimations, …), `components-community/`, `guides/`, `studio/` (debugging, logs, troubleshooting), `bga_ux_guidelines.md`.
- `bga/legacy/`: deprecated framework pages (action.php, states.inc.php, view/tpl, Deck, Stock).
- `misc/prompts/` (next to `misc/docs/`): each step's prompt, saved as Jonathan sent it (`<step>.md`) and linked from its `progress.md` entry.

**Rule: legacy docs are for understanding existing code only. All new or migrated code must follow `misc/docs/bga/current/`.**

## Working rules
See `misc/docs/PROCEDURES.md`. Read it before starting any work. It states the current phase and what may be edited.

## Decisions
Read `misc/docs/DECISIONS.md` before any planning, investigation, or migration work. It contains principles that all migrated code must follow, plus the reasoning behind project decisions. Don't duplicate its content here.
