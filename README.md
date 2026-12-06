# Momentum-Crank Archimedes

A vanilla HTML, CSS, and JavaScript Canvas game scaffold for five mechanical puzzle studies. The project uses a 960 × 600 internal canvas resolution and has no game-engine or package dependencies.

## Run locally

Serve the project directory over HTTP (ES modules are not available from `file://` URLs):

```powershell
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in a modern browser.

## Controls

- Select studies with the on-page list, canvas plate markers, or number keys `1`–`5`.
- Turn the crank by dragging its handle, with `A` / `D` or the left / right arrow keys.
- Press `C` to toggle collision debug visualization.
- In Level 2 and the mirror study, click the mirror switch or press `M` to rotate the panel by 45°.
- In Level 4, use the three switch panels or press `J`, `K`, and `L` to rotate their assigned mirrors by 45°.
- In Level 5, use the four switch panels or press `J`, `K`, `L`, and `I` to rotate their assigned mirrors by 45°.
- Wind varies by study; watch the wind meter and warning before gusts and low-wind lulls.
- Water climbs the screw only while it turns forward above its operating speed.
- Level 1 is a tutorial: turn steadily with `A` / `D` or drag the crank to deliver one parcel to the upper cistern.
- Level 2 is a timed wind challenge: deliver three parcels before 75 seconds, keep the crank moving through gust lulls, and use `M` or the switch to align the wind mirror.
- Level 3 routes five parcels from two collection zones to separate cistern compartments (three to A and two to B); maintain momentum through changing winds to power the longer B route.
- Level 4 requires three mirrors at 045°, 135°, and 225°; align them to strengthen wind assistance, then deliver six parcels through both screw stages to cisterns A and B before the 120-second limit.
- Level 5 is the finale: align four mirrors at 045°, 135°, 225°, and 315°, then route eight parcels (four to each cistern) through two timed screw stages before the 150-second limit.
- Later studies include low-wind lulls. Watch the pump stall warning; keep the crank moving to avoid a stall, and restore rotation to recover.
- Stall and recovery cues play after the first keyboard or pointer interaction.
- Run collision regression tests with `node --test src/game/systems/CollisionSystem.test.js`.
- Run mirror regression tests with `node --test src/game/systems/MirrorSystem.test.js`.
- Run wind regression tests with `node --test src/game/systems/WindSystem.test.js`.
- Run pump stall tests with `node --test src/game/systems/ScrewPump.test.js`.
- Run the tutorial delivery test with `node --test src/game/systems/LevelOne.test.js`.
- Run Level 2 challenge tests with `node --test src/game/systems/LevelTwo.test.js`.
- Run Level 3 challenge tests with `node --test src/game/systems/LevelThree.test.js`.
- Run Level 4 challenge tests with `node --test src/game/systems/LevelFour.test.js`.
- Run Level 5 finale tests with `node --test src/game/systems/LevelFive.test.js`.

## Structure

- `src/game/Game.js` owns the animation loop and coordinates the systems.
- `src/game/GameState.js` holds shared game state.
- `src/game/InputManager.js` translates keyboard and pointer events into frame input.
- `src/game/systems/` contains the physics, mechanism, level, HUD, and rendering modules.
- `CollisionSystem.js` handles water/mechanism contacts; moving obstacles and water are checked in short substeps to prevent tunneling.

The first four studies have playable objectives, with the final study continuing to build on the fixed-step drive-train physics, wind, and water-transfer systems.
