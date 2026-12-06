import assert from 'node:assert/strict';
import test from 'node:test';
import { GameState } from '../GameState.js';
import { CrankSystem } from './CrankSystem.js';
import { CollisionSystem } from './CollisionSystem.js';
import { createUnlockedLevelManager } from './testSupport.js';
import { MirrorSystem } from './MirrorSystem.js';
import { PhysicsEngine } from './PhysicsEngine.js';
import { ScrewPump } from './ScrewPump.js';
import { WaterSystem } from './WaterSystem.js';
import { WindSystem } from './WindSystem.js';

test('Level 2 has a bounded countdown and fails cleanly when it expires', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  levels.select(1);

  assert.equal(state.requiredWaterParcels, 3);
  assert.equal(state.levelTimeLimit, 75);
  assert.equal(state.levelTimeRemaining, 75);
  assert.equal(state.mechanicalResistance, 0);

  levels.update(74);
  assert.equal(state.levelFailed, false);
  levels.update(1);
  assert.equal(state.levelFailed, true);
  assert.equal(state.levelTimeRemaining, 0);
});

test('Level 2 delivers all required parcels while the mirror redirects wind', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  levels.select(1);
  const crank = new CrankSystem();
  const physics = new PhysicsEngine();
  const pump = new ScrewPump();
  const water = new WaterSystem();
  const wind = new WindSystem();
  const mirror = new MirrorSystem();
  const collisions = new CollisionSystem();
  const deltaTime = 1 / 120;

  for (let frame = 0; frame < 75 * 120 && !state.levelComplete && !state.levelFailed; frame += 1) {
    state.elapsedTime += deltaTime;
    levels.update(deltaTime);
    crank.update(deltaTime, { crankDirection: 1 }, state);
    mirror.update(deltaTime, state, { mirrorToggle: frame === 0 });
    wind.update(deltaTime, state);
    physics.update(deltaTime, state);
    pump.update(deltaTime, state);
    collisions.beginFrame();
    water.update(deltaTime, state);
    collisions.update(deltaTime, state);
  }

  assert.equal(state.levelFailed, false);
  assert.equal(state.levelComplete, true);
  assert.equal(state.deliveredWaterParcels, 3);
  assert.ok(state.levelTimeRemaining > 0);
  assert.equal(state.mirrorAngleStep, 1);
  assert.ok(Math.abs(state.mirrorAngle - Math.PI / 4) < 1e-8);
  assert.ok(state.mechanicalResistance > 0);
  assert.ok(state.screwPumpLoadTorque > 1.5);
});
