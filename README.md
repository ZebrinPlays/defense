# Outpost Vesper

A co-op colony-defense RTS for phones and browsers. Build a fortified outpost on a hostile planet and hold it through a 30-minute night. Whatever still stands at dawn is yours to build on.

**On iPhone:** open the page in Safari, tap Share, then Add to Home Screen, and start it from the new icon. The icon keeps its own save, separate from the Safari tab, and Safari can clear a tab's save after a week unused.

## Playing

- **Between nights** you build, repair and research with no clock. Press Start night when ready.
- **A night** is 30 minutes and fourteen waves. Drills earn alloy and crystal, generators power turrets, barracks train troops.
- **Supply:** guns and mortars run on ammo. Trucks carry it from the Core and from ammo depots, and cannot climb walls, so leave gates. Fire spreads, and a lost depot explodes.
- **Soldiers** have names, traits, ranks and service records. Death is permanent, and your own mortars and strikes can cause it.
- **Away from the walls**, supply pods and nests are worth sending a squad for. They earn salvage, which buys research.
- **Friends:** Menu, Play with friends gives a five letter code. Up to four players share one outpost, each with a commander and their own troops. The game runs on the host's phone, so it has to stay open.

Touch: drag to look, pinch to zoom, tap to order. Keyboard and mouse: WASD, wheel, click.

## Code

Plain HTML and JavaScript, no build step. Serve the folder with any static server.

| File | What it does |
| --- | --- |
| `js/sim.js` | All the rules, with no drawing. Costs, enemies and waves are tables at the top. |
| `js/view.js` | Drawing: 3D models rendered at low resolution, outlined, and snapped to a fixed palette for the pixel look |
| `js/main.js` | Menus, touch, saving, main loop |
| `js/net.js` | Co-op over WebRTC |
| `js/audio.js` | Synthesised sound |

`node test/balance.js 5` plays five nights on three maps with a scripted player, to check balance after changing numbers. Add a second number for more players. `node test/supply.js` checks ammo, gates, fire and permanent death.

When releasing a change, raise the version in `sw.js` and the `?v=` numbers in `index.html` together, or phones keep the old files.

Co-op uses [PeerJS](https://peerjs.com)'s free public server to introduce players. After that, game data goes directly between phones, or through PeerJS's relay when a direct link is not possible.

Uses [three.js](https://threejs.org) and PeerJS (both MIT), and the Jersey 15 and Pixelify Sans fonts (SIL Open Font License, see `fonts/`).
