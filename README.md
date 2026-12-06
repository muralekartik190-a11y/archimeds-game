# Momentum-Crank Archimedes

A vanilla JavaScript HTML5 Canvas game about crank momentum, Archimedes' screw, wind, and water. The canvas uses a 960 × 600 internal resolution and scales responsively. There are no game-engine or build-tool dependencies.

## Run locally

Serve this folder over HTTP so the browser can load ES modules:

```powershell
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Controls

- Turn the crank with `A` / `D`, the left and right arrow keys, or by dragging its handle.
- Press `M` to rotate a single mirror. In the mirror-array studies, press `J`, `K`, `L`, and `I` for the assigned panels.
- Press `Esc` to pause or resume. The Pause button does the same.
- Use the menu's Instructions & controls screen for a quick reference.

## Campaign

Level 1 is available at the start. Each completed study unlocks the next one. Completion requires the delivered parcels and level-specific mirror or split-cistern objectives. Progress is saved in local storage; Reset Progress clears it after confirmation.

1. **The First Lift** — Learn to build momentum and lift a parcel.
2. **A Thirsty Garden** — Redirect wind with a mirror and deliver three parcels before time expires.
3. **Sun in a Dish** — Route three parcels to cistern A and two to cistern B.
4. **The Patient Wind** — Align three mirrors and deliver six parcels through the two-stage pump before time expires.
5. **The Great Exchange** — Align four mirrors, time the second screw, and deliver four parcels to each cistern.

## Tests

Run the complete physics, controls, collision, wind, pump, mirror, level, and progression suite with:

```powershell
node --test src/game/systems/*.test.js src/game/InputManager.test.js
```

## Source layout

- `src/main.js` starts the application.
- `src/game/Game.js` coordinates input, simulation, audio, HUD, and rendering.
- `src/game/GameState.js` contains live simulation state.
- `src/game/GamePresentation.js` manages menu, pause, and result screens.
- `src/game/systems/` contains physics, crank, pump, water, collision, mirror, wind, progression, HUD, audio, and renderer systems.
