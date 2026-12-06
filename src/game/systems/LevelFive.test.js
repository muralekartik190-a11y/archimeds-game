import assert from 'node:assert/strict';
import test from 'node:test';
import { GameState } from '../GameState.js';
import { CrankSystem } from './CrankSystem.js';
import { CollisionSystem } from './CollisionSystem.js';
import { FINALE_MIRRORS, MirrorSystem } from './MirrorSystem.js';
import { createUnlockedLevelManager } from './testSupport.js';
import { PhysicsEngine } from './PhysicsEngine.js';
import { ScrewPump } from './ScrewPump.js';
import { WaterSystem } from './WaterSystem.js';
import { WindSystem } from './WindSystem.js';

function alignFinaleMirrors(state, mirrors) {
  for (let index = 0; index < FINALE_MIRRORS.length; index += 1) {
    for (let step = 0; step < FINALE_MIRRORS[index].targetStep; step += 1) {
      const toggles = [false, false, false, false];
      toggles[index] = true;
      mirrors.update(0, state, { mirrorToggles: toggles });
      mirrors.update(0.28, state);
    }
  }
  mirrors.update(0, state);
}

test('Level 5 initializes the high-pressure campaign finale', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  levels.select(4);

  assert.equal(state.requiredWaterParcels, 8);
  assert.equal(state.levelTimeLimit, 150);
  assert.deepEqual(state.parcelsPerCistern, [4, 4]);
  assert.equal(state.alignmentMirrors.length, 4);
  assert.equal(state.campaignVictory, false);
  assert.equal(state.upperWaterLevel, 0.16);
});

test('Level 5 mirror switches independently rotate assigned panels by 45 degrees', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  const mirrors = new MirrorSystem();
  levels.select(4);

  mirrors.update(0, state, { mirrorToggles: [false, false, false, true] });
  mirrors.update(0.28, state);
  assert.deepEqual(state.alignmentMirrors.map((panel) => panel.angleStep), [0, 0, 0, 1]);
  assert.ok(Math.abs(state.alignmentMirrors[3].angle - Math.PI / 4) < 1e-8);

  const firstSwitch = FINALE_MIRRORS[0].switch;
  mirrors.update(0, state, {
    pointer: {
      pressed: true,
      x: firstSwitch.x + firstSwitch.width / 2,
      y: firstSwitch.y + firstSwitch.height / 2
    }
  });
  mirrors.update(0.28, state);
  assert.deepEqual(state.alignmentMirrors.map((panel) => panel.angleStep), [1, 0, 0, 1]);
});

test('Level 5 second screw has a timed window with a visible lull warning state', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  const pump = new ScrewPump();
  levels.select(4);
  state.screwAngularVelocity = 2;

  state.elapsedTime = 1;
  pump.update(1 / 120, state);
  assert.equal(state.secondaryPumpActive, true);
  assert.equal(state.secondaryPumpWarning, false);

  state.elapsedTime = 6;
  pump.update(1 / 120, state);
  assert.equal(state.secondaryPumpActive, false);
  assert.equal(state.secondaryPumpWarning, true);
  assert.ok(state.secondaryPumpWindowRemaining > 0);
  assert.ok(state.mechanicalResistance > 1.5);
});

test('Level 5 requires all parcels and aligned mirrors before campaign victory', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  const mirrors = new MirrorSystem();
  levels.select(4);
  state.deliveredWaterParcels = state.requiredWaterParcels;

  mirrors.update(0, state);
  assert.equal(state.levelComplete, false);
  assert.equal(state.campaignVictory, false);

  alignFinaleMirrors(state, mirrors);
  assert.equal(state.levelComplete, true);
  assert.equal(state.campaignVictory, true);
});

test('Level 5 wind cycles vary direction and warn through severe gusts and deep lulls', () => {
  const state = new GameState();
  const wind = new WindSystem();
  const levels = createUnlockedLevelManager(state);
  levels.select(4);
  state.mirrorWindAlignment = 1;

  state.elapsedTime = 2.5;
  wind.update(0, state);
  const firstDirection = state.windDirection;
  const firstStrength = state.windStrength;
  assert.equal(state.windGustState, 'gust');

  state.elapsedTime = 10;
  wind.update(0, state);
  assert.equal(state.windLull, true);
  assert.equal(state.windStrength, 0.005);
  assert.notEqual(state.windDirection, firstDirection);

  state.elapsedTime = 18;
  wind.update(0, state);
  assert.ok(state.windStrength >= firstStrength);
});

test('Level 5 delivers all eight parcels through the second screw and shows campaign victory', () => {
  const state = new GameState();
  const levels = createUnlockedLevelManager(state);
  levels.select(4);
  const crank = new CrankSystem();
  const physics = new PhysicsEngine();
  const pump = new ScrewPump();
  const water = new WaterSystem();
  const wind = new WindSystem();
  const mirrors = new MirrorSystem();
  const collisions = new CollisionSystem();
  const deltaTime = 1 / 120;
  const observedWindStates = new Set();
  alignFinaleMirrors(state, mirrors);

  for (let frame = 0; frame < 150 * 120 && !state.levelComplete && !state.levelFailed; frame += 1) {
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
    remaining: state.levelTimeRemaining,
    crank: state.crankAngularVelocity,
    screw: state.screwAngularVelocity,
    stalled: state.pumpStalled,
    secondaryActive: state.secondaryPumpActive,
    parcels: state.waterParcels.map((parcel) => ({
      route: parcel.routeState,
      target: parcel.targetCisternId,
      pos: parcel.position,
      previous: parcel.previousPosition,
      velocity: parcel.velocity,
      age: parcel.age
    })),
    cisterns: state.cisternWaterLevels
  }));
  assert.equal(state.levelComplete, true);
  assert.equal(state.campaignVictory, true);
  assert.equal(state.deliveredWaterParcels, 8);
  assert.deepEqual(state.deliveredParcelsByCistern, [4, 4]);
  assert.ok(observedWindStates.has('gust'));
  assert.ok(observedWindStates.has('lull'));
});
