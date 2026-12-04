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
- Water climbs the screw only while it turns forward above its operating speed.

## Structure

- `src/game/Game.js` owns the animation loop and coordinates the systems.
- `src/game/GameState.js` holds shared game state.
- `src/game/InputManager.js` translates keyboard and pointer events into frame input.
- `src/game/systems/` contains the physics, mechanism, level, HUD, and rendering modules.

The five study configurations, presentation, fixed-step drive-train physics, and speed-dependent screw-pump water lifting are in place. Puzzle objectives and more complete water-transfer gameplay remain for a later phase.
