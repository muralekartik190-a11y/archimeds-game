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

test('Level 3 configures independent source zones and cistern objectives', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  levels.select(2);

  assert.equal(state.requiredWaterParcels, 5);
  assert.deepEqual(state.parcelsPerCistern, [3, 2]);
  assert.deepEqual(state.deliveredParcelsByCistern, [0, 0]);
  assert.deepEqual(state.cisternWaterLevels, [0.1, 0.3]);
  assert.equal(state.upperWaterLevel, 0.4);
  assert.deepEqual(
    state.waterCollectionZones.map((zone) => zone.waterLevel),
    [0.82, 0.82]
  );
});

test('Level 3 routes all five parcels to their assigned cisterns under changing wind', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  levels.select(2);
  const crank = new CrankSystem();
  const physics = new PhysicsEngine();
  const pump = new ScrewPump();
  const water = new WaterSystem();
  const wind = new WindSystem();
  const mirror = new MirrorSystem();
  const collisions = new CollisionSystem();
  const deltaTime = 1 / 120;
  const observedDirections = [];

  for (let frame = 0; frame < 90 * 120 && !state.levelComplete; frame += 1) {
    state.elapsedTime += deltaTime;
    crank.update(deltaTime, { crankDirection: 1 }, state);
    mirror.update(deltaTime, state, { mirrorToggle: frame === 0 });
    wind.update(deltaTime, state);
    observedDirections.push(state.windDirection);
    physics.update(deltaTime, state);
    pump.update(deltaTime, state);
    collisions.beginFrame();
    water.update(deltaTime, state);
    collisions.update(deltaTime, state);
  }

  assert.equal(state.levelComplete, true);
  assert.equal(state.deliveredWaterParcels, 5);
  assert.deepEqual(state.deliveredParcelsByCistern, [3, 2]);
  assert.ok(state.cisternWaterLevels[0] > 0.1);
  assert.ok(state.cisternWaterLevels[1] > 0.3);
  assert.ok(state.mechanicalResistance > 0);
  assert.ok(observedDirections.some((direction) => Math.abs(direction - observedDirections[0]) > 0.1));
});
