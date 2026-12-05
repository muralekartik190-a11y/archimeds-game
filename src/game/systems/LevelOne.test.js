import assert from 'node:assert/strict';
import test from 'node:test';
import { GameState } from '../GameState.js';
import { CrankSystem } from './CrankSystem.js';
import { CollisionSystem } from './CollisionSystem.js';
import { PhysicsEngine } from './PhysicsEngine.js';
import { ScrewPump } from './ScrewPump.js';
import { WaterSystem } from './WaterSystem.js';
import { WindSystem } from './WindSystem.js';

test('steady tutorial crank rotation delivers the required parcel to the cistern', () => {
  const state = new GameState();
  state.requiredWaterParcels = 1;
  const crank = new CrankSystem();
  const physics = new PhysicsEngine();
  const pump = new ScrewPump();
  const water = new WaterSystem();
  const wind = new WindSystem();
  const collisions = new CollisionSystem();
  const deltaTime = 1 / 120;

  for (let frame = 0; frame < 10 * 120 && !state.levelComplete; frame += 1) {
    state.elapsedTime += deltaTime;
    crank.update(deltaTime, { crankDirection: 1 }, state);
    wind.update(deltaTime, state);
    physics.update(deltaTime, state);
    pump.update(deltaTime, state);
    collisions.beginFrame();
    water.update(deltaTime, state);
    collisions.update(deltaTime, state);
  }

  assert.equal(state.levelComplete, true);
  assert.equal(state.deliveredWaterParcels, 1);
  assert.ok(state.upperWaterLevel > 0.2);
});
