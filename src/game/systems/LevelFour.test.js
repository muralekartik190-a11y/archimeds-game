import assert from 'node:assert/strict';
import test from 'node:test';
import { GameState } from '../GameState.js';
import { CrankSystem } from './CrankSystem.js';
import { CollisionSystem } from './CollisionSystem.js';
import { ALIGNMENT_MIRRORS, MirrorSystem } from './MirrorSystem.js';
import { createUnlockedLevelManager } from './testSupport.js';
import { PhysicsEngine } from './PhysicsEngine.js';
import { ScrewPump } from './ScrewPump.js';
import { WaterSystem } from './WaterSystem.js';
import { WindSystem } from './WindSystem.js';

test('Level 4 configures multiple mirrors, two pump stages, and split cistern goals', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  levels.select(3);

  assert.equal(state.requiredWaterParcels, 6);
  assert.equal(state.levelTimeLimit, 120);
  assert.deepEqual(state.parcelsPerCistern, [3, 3]);
  assert.deepEqual(state.alignmentMirrors.map((panel) => panel.angleStep), [0, 0, 0]);
  assert.equal(state.mirrorConfigurationComplete, false);
  assert.equal(state.mechanicalResistance, 0);
});

test('each Level 4 switch changes only its own mirror by one 45-degree step', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  const mirrors = new MirrorSystem();
  levels.select(3);

  mirrors.update(0, state, { mirrorToggles: [false, true, false] });
  mirrors.update(0.28, state);
  assert.deepEqual(state.alignmentMirrors.map((panel) => panel.angleStep), [0, 1, 0]);
  assert.ok(Math.abs(state.alignmentMirrors[1].angle - Math.PI / 4) < 1e-8);

  const thirdSwitch = ALIGNMENT_MIRRORS[2].switch;
  mirrors.update(0, state, {
    pointer: {
      pressed: true,
      x: thirdSwitch.x + thirdSwitch.width / 2,
      y: thirdSwitch.y + thirdSwitch.height / 2
    }
  });
  mirrors.update(0.28, state);
  assert.deepEqual(state.alignmentMirrors.map((panel) => panel.angleStep), [0, 1, 1]);
  assert.ok(Math.abs(state.alignmentMirrors[2].angle - Math.PI / 4) < 1e-8);
});

test('all three mirror settings are required to restore wind assistance', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  const mirrors = new MirrorSystem();
  const wind = new WindSystem();
  levels.select(3);
  state.elapsedTime = 5;

  mirrors.update(0, state);
  wind.update(0, state);
  const unalignedAssistance = state.windMechanicalAssist;
  for (let index = 0; index < ALIGNMENT_MIRRORS.length; index += 1) {
    for (let step = 0; step < ALIGNMENT_MIRRORS[index].targetStep; step += 1) {
      const toggles = [false, false, false];
      toggles[index] = true;
      mirrors.update(0, state, { mirrorToggles: toggles });
      mirrors.update(0.28, state);
    }
  }
  mirrors.update(0, state);
  wind.update(0, state);

  assert.equal(state.mirrorConfigurationComplete, true);
  assert.equal(state.mirrorWindAlignment, 1);
  assert.ok(state.windMechanicalAssist > unalignedAssistance);
});

test('Level 4 parcels do not complete the challenge until the mirrors are aligned', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  const mirrors = new MirrorSystem();
  const collisions = new CollisionSystem();
  levels.select(3);
  state.requiredWaterParcels = 1;
  const parcel = {
    position: { x: 700, y: 318 },
    previousPosition: { x: 700, y: 324 },
    velocity: { x: 0, y: -10 },
    radius: 4,
    volume: 0.035,
    liftingState: 'falling',
    supportedBy: null,
    targetCisternId: 0
  };

  assert.equal(collisions.transferToCistern(parcel, state), true);
  state.deliveredWaterParcels = 1;
  assert.equal(state.levelComplete, false);

  for (let index = 0; index < ALIGNMENT_MIRRORS.length; index += 1) {
    for (let step = 0; step < ALIGNMENT_MIRRORS[index].targetStep; step += 1) {
      const toggles = [false, false, false];
      toggles[index] = true;
      mirrors.update(0, state, { mirrorToggles: toggles });
      mirrors.update(0.28, state);
    }
  }
  mirrors.update(0, state);
  assert.equal(state.levelComplete, true);
});

test('aligned mirrors and steady crank deliver all Level 4 parcels through both pump stages', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  levels.select(3);
  const crank = new CrankSystem();
  const physics = new PhysicsEngine();
  const pump = new ScrewPump();
  const water = new WaterSystem();
  const wind = new WindSystem();
  const mirrors = new MirrorSystem();
  const collisions = new CollisionSystem();
  const deltaTime = 1 / 120;
  const observedWindStates = new Set();
  const targetSteps = [1, 3, 5];

  for (let index = 0; index < targetSteps.length; index += 1) {
    for (let step = 0; step < targetSteps[index]; step += 1) {
      const toggles = [false, false, false];
      toggles[index] = true;
      mirrors.update(0, state, { mirrorToggles: toggles });
      mirrors.update(0.28, state);
    }
  }
  mirrors.update(0, state);
  assert.equal(state.mirrorConfigurationComplete, true);

  for (let frame = 0; frame < 120 * 120 && !state.levelComplete && !state.levelFailed; frame += 1) {
    state.elapsedTime += deltaTime;
    levels.update(deltaTime);
    crank.update(deltaTime, { crankDirection: 1 }, state);
    mirrors.update(deltaTime, state);
    wind.update(deltaTime, state);
    observedWindStates.add(state.windGustState);
    physics.update(deltaTime, state);
    pump.update(deltaTime, state);
    collisions.beginFrame();
    water.update(deltaTime, state);
    collisions.update(deltaTime, state);
  }

  assert.equal(state.levelFailed, false, JSON.stringify({
    delivered: state.deliveredWaterParcels,
    byCistern: state.deliveredParcelsByCistern,
    speed: state.screwAngularVelocity,
    crank: state.crankAngularVelocity
  }));
  assert.equal(state.levelComplete, true);
  assert.equal(state.deliveredWaterParcels, 6);
  assert.deepEqual(state.deliveredParcelsByCistern, [3, 3]);
  assert.ok(state.mechanicalResistance > 1);
  assert.ok(observedWindStates.has('gust'));
  assert.ok(observedWindStates.has('lull'));
});
