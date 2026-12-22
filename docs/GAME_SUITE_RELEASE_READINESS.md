# EGGS game suite release-readiness baseline

This checklist records the local projects reviewed during the suite hardening pass. “Validated” means the checked-in runtime parses and its available automated smoke or gameplay tests pass; it does not replace device, load, accessibility, storefront, or external security review.

| Game | Local project | Current automated baseline |
| --- | --- | --- |
| Gauntlet | `C:\Users\casej\gauntlet-online` | 289/289 server tests; Autobattler 7/7 server and 4/4 client tests; production server audit has zero known vulnerabilities |
| Arms War | `C:\Users\casej\Arms War` | Syntax check and four-player smoke match pass |
| Timetwister | `C:\Users\casej\Timetwister` | Gameplay script parses; contextual phase guidance is present |
| EGGS Strikers | `C:\Users\casej\eggs-soccer-strikers` | Syntax and isolated profile/AI-room smoke tests pass |
| First Shell FPS | `C:\Users\casej\eggs-fps` | Client and server scripts parse; mission directive is present |
| Reath Tactics war game | `C:\Users\casej\Reath Tactics` | Gameplay script parses; turn coach is present |
| Council of Reath | `C:\Users\casej\Council of Reath` | Client and server scripts parse; advisor/rules guidance is present |
| Ashes of the First Shell RPG | `C:\Users\casej\OneDrive\Documents\EGGS RPG` | Syntax and canvas smoke tests pass; live next-action guidance is present |
| EGGS Poker | `C:\Users\casej\EGGS poker` | Project check passes |
| Autobattler | Gauntlet game mode | Shared rules package restored; drafting, saves, online locks, reconnects, brackets and winner completion pass |

## Remaining production gates

1. Migrate the Gauntlet client away from the retired Create React App toolchain. Its audit warnings are predominantly inherited build dependencies; do not run `npm audit fix --force` as a substitute for that migration.
2. Run keyboard, controller, touch, screen-reader, and small-phone acceptance passes on physical devices.
3. Run hosted multiplayer soak and reconnect tests under production proxy and storage settings.
4. Verify licenses and attribution for every shipped image, font, voice, music track, and sound effect.
5. Add crash reporting, privacy/retention documentation, deployment rollback rehearsal, and a signed release candidate checklist before calling the suite commercially release-ready.
