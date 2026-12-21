# EGGS: Convergence of Reath

Open `/autobattler` on the client. This is a standalone, local solo expedition using Babylon.js, with no account or server dependency. `npm --prefix client start` runs development; `npm run build:client` and `npm run serve:client-build` serve production at http://localhost:3200/autobattler.

New runs begin with set selection, then an explicit hero choice. Initiative contains Rumin, Sheen, Frumo and Bizi; Legacies contains Mekan, Jali, Gracus and Indela; Reath Beyond contains Zynarth and Astral Vanguard. These memberships are generated from DRAFT_SETS in server/gameContent.js. Heroes, shop recruits, support cards, solo enemies, synergies and the codex are restricted to that set. Both formation and reserve begin empty. Commander heroes permanently improve purchased allies of their faction; General heroes start with +3 Gold and +5 life. These hero bonuses are distinct from the tier-4 Commander and tier-5 General combat cards, which remain purchasable. New saves use version 3; existing version-2 expeditions can still finish as legacy runs. New Run opens the set picker.

The game implements the eight-faction, six-unit formation from the supplied [design conversation](https://chatgpt.com/share/6ac3f548-f194-83e9-963d-b07daa8f1335). Five stats, deterministic enemy drafts, animated automatic combat, reserves, three-copy promotion, shop freezing/rerolls/upgrades, faction mechanics, commander auras (tier 4), general abilities (tier 5), persistent equipment, one-battle tactics, economy cards, and a ten-round win/loss loop are playable. Local storage saves preparation and results. Reload during combat restores the last preparation state.

Names/art are copied from `server/gameContent.js` by `node scripts/generate-autobattler-catalog.js`. This does not alter Gauntlet's rules or card data. Gracus/Mekan regular troops and the Voltari roster are explicitly marked prototype designs. The available source has no Voltari commander/general identity; those names are deliberately left unfilled. Existing Gracus/Mekan leaders use their faction emblems. The 3D arena uses stylized procedural miniatures, with existing card artwork in recruitment and formation views.

Auto battler effects adapt the original non-combat cards: Capital Investment Spear, Verdant Canopy, Signal Relay, Hit & Run, Spawning Pool, and Gold Mine. These effects are separate from their Gauntlet wording. First surviving damage grows Sheen health after battle. Summons cannot recursively summon; combat caps at 420 attacks and 12 living combatants per army. An unresolved battle is a draw costing two life. Faction signatures work individually; synergies strengthen at 2/4/6.

## Multiplayer tables and digital cards

`/autobattler-tables` provides public and invite-code tables with 2, 4, or 8 seats. The host selects the card set when creating a table. Players explicitly select heroes from that set in the lobby; the host starts with at least two connected players. Every formation/reserve starts empty. Draft actions are processed by the server against its own shops, gold and unit state. A locked formation cannot be changed until unlocked. Once all surviving players are ready, the server resolves paired battles once and sends mirrored replays to both players. Opponent shops and reserves remain private; opponent formations are revealed for combat. Odd player counts grant one no-damage bye, with pairings rotating by round.

After a battle, remaining players continue together. Zero life eliminates a player. The last survivor wins; after round 10, life then victories determine the winner (ties share victory). Leaving an active table forfeits. Disconnected players have a 90-second reconnect window before forfeiting; a per-tab session token restores their seat on reload. Tables are in-memory, so server restarts end them. Inactive tables expire after four hours. These are casual tables, without ranked accounts or cross-server persistence.

`/autobattler-cards` is the standalone digital card version with automatic combat, illustrated battlefield cards, live health, attack highlighting, and defeated-card states. It has a separate solo save. All routes and multiplayer tables use the same card presentation and share the exact combat rules in `shared/autobattler-rules/index.js`; `engine.js` exports them for React and the server requires them directly.

The production Socket.IO server registers the new `ab:*` events alongside existing Gauntlet events. The local built-client preview now also serves these events on port 3200, so two browser tabs can play each other without starting the main account server. By default the preview listens only on this computer. For a trusted LAN, run it with `HOST=0.0.0.0` and share the host's LAN address (both players must use that address). Internet play requires deployment of both the updated frontend and server; localhost invite links are not internet-accessible. The frontend respects `REACT_APP_AUTOBATTLER_SERVER_URL` then the existing `REACT_APP_SOCKET_URL`; localhost/LAN previews otherwise use their own origin.

Broader card coverage, custom character models, and long-term balance tuning remain future work. No Unity editor project is required.

Validation: `npm --prefix client test -- --watchAll=false --runInBand --runTestsByPath src/autobattler/engine.test.js`.

Verified 16 tests across the combat engine and home navigation; production build and whitespace checks pass. Browser verification covered recruitment, formation movement, permanent equipment, automatic combat/results, Sheen growth, income, three-copy promotion, shop tier upgrades/freezing, and restoring a saved run. A 390px mobile layout has no horizontal overflow. All 43 unit/leader records have valid paths for their supplied art. The new mode is loaded separately and the Gauntlet socket is not initialized on this route. The total JavaScript allowance increases by 32 KiB for the additional game (742 → 774 KiB); initial-entry and individual-chunk limits are unchanged.


## Tavern interface, inspection and music

The shared solo/multiplayer interface uses an original starry tavern theme with framed portraits, a shop above the wooden formation board, a hero panel and a reserve tray. Drafting hides the duplicate arena preview; combat displays the illustrated card battlefield. Unit details appear on pointer hover or keyboard focus for recruits, formation/reserve cards and battlefield cards. Escape dismisses tooltips.

The Music button starts an original Web Audio score after a user gesture. Its volume slider controls the mix; toggling off or leaving the page disposes the audio context. Music pauses while the document is hidden. No copyrighted recordings or external audio service are used.

Jali's ordinary recruits are labeled prototypes because its troop catalog is not available. Indela and Astral Vanguard use existing named recruits and commanders. Voltari remains in legacy combat support but is not offered in the three official sets because the source does not assign it to a set.

## Compact card table

All solo and multiplayer battles now use illustrated cards. Desktop play at 1000 by 650 or larger fits the shop, formation, reserve, hero and actions into one viewport; smaller displays retain responsive scrolling. Successful purchases redraw all seven shop offers for free. Failed purchases leave gold and offers unchanged. Level upgrades immediately redraw offers, unit and support tiers cannot exceed the shop level, and the first recruit offers the highest available faction tier. Purchases, upgrades and manual refresh cancel a frozen shop. The separate card route retains its own save.
