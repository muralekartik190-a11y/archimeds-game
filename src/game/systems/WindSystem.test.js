import assert from 'node:assert/strict';
import test from 'node:test';
import { GameState } from '../GameState.js';
import { PhysicsEngine } from './PhysicsEngine.js';
import { WindSystem } from './WindSystem.js';

test('wind follows calm, warning, rising, gust, and fading phases', () => {
  const state = new GameState();
  const wind = new WindSystem();
  state.levelIndex = 1;

  state.elapsedTime = 0;
  wind.update(0, state);
  assert.equal(state.windGustState, 'calm');
  assert.equal(state.windWarning, 'GUST SOON');
  const calmStrength = state.windStrength;

  state.elapsedTime = 1.5;
  wind.update(0, state);
  assert.equal(state.windWarning, 'GUST SOON');
  assert.ok(state.windWarningSeconds > 0 && state.windWarningSeconds <= 3);

  state.elapsedTime = 2.2;
  wind.update(0, state);
  assert.equal(state.windGustState, 'rising');
  assert.ok(state.windStrength > calmStrength);

  state.elapsedTime = 4;
  wind.update(0, state);
  assert.equal(state.windGustState, 'gust');
  assert.ok(state.windStrength > 0.4);

  state.elapsedTime = 8;
  wind.update(0, state);
  assert.equal(state.windGustState, 'fading');
  assert.equal(state.windWarning, 'LULL SOON');
});

test('Level 1 wind stays calm and advanced studies include near-zero-wind lulls', () => {
  const state = new GameState();
  const wind = new WindSystem();

  for (const elapsedTime of [0, 10, 100]) {
    state.elapsedTime = elapsedTime;
    wind.update(0, state);
    assert.equal(state.windGustState, 'steady');
    assert.equal(state.windLull, false);
    assert.equal(state.windWarning, null);
    assert.equal(state.windStrength, 0.2);
  }

  state.levelIndex = 1;
  state.elapsedTime = 9.2;
  wind.update(0, state);
  assert.equal(state.windLull, true);
  assert.equal(state.windGustState, 'lull');
  assert.ok(state.windStrength < 0.01);
  assert.ok(state.windMechanicalAssist < 0.01);
});

test('a late lull warns when the next gust is within the warning window', () => {
  const state = new GameState();
  const wind = new WindSystem();
  state.levelIndex = 3;
  state.elapsedTime = 12.8;

  wind.update(0, state);

  assert.equal(state.windLull, true);
  assert.equal(state.windWarning, 'GUST SOON');
  assert.ok(state.windWarningSeconds > 0 && state.windWarningSeconds <= 3);
});

test('rotating the Level 2 mirror changes wind assistance toward its target', () => {
  const state = new GameState();
  const wind = new WindSystem();
  state.levelIndex = 1;
  state.elapsedTime = 0;

  wind.update(0, state);
  const unalignedAssistance = state.windMechanicalAssist;
  state.mirrorAngle = Math.PI / 4;
  wind.update(0, state);

  assert.ok(state.mirrorWindAlignment > 0.9);
  assert.ok(state.windMechanicalAssist > unalignedAssistance);
});

test('wind direction and gust pattern vary across time and levels', () => {
  const state = new GameState();
  const wind = new WindSystem();

  state.levelIndex = 0;
  state.elapsedTime = 1;
  wind.update(0, state);
  const firstDirection = state.windDirection;
  state.elapsedTime = 5;
  wind.update(0, state);
  assert.notEqual(state.windDirection, firstDirection);
  const gentlePatternStrength = state.windStrength;

  state.levelIndex = 3;
  state.elapsedTime = 5;
  wind.update(0, state);
  assert.ok(state.windStrength > gentlePatternStrength);

  state.levelIndex = 4;
  state.crankAngularVelocity = 1;
  let hasAdverseWind = false;
  for (let time = 0; time < 40; time += 0.25) {
    state.elapsedTime = time;
    wind.update(0, state);
    if (state.windResistanceTorque > 0) {
      hasAdverseWind = true;
      assert.ok(state.windTorque < 0);
      break;
    }
  }
  assert.equal(hasAdverseWind, true);
});

test('wind torque drives the crank and reflected kinetic sculpture load', () => {
  const physics = new PhysicsEngine();
  const favorable = new GameState();
  favorable.windTorque = 4;
  physics.integrateRotation(1 / 120, favorable);
  assert.ok(favorable.crankAngularVelocity > 0);
  assert.ok(favorable.windWheelAngularVelocity > 0);

  const neutral = new GameState();
  const adverse = new GameState();
  neutral.crankAngularVelocity = 1;
  adverse.crankAngularVelocity = 1;
  adverse.windTorque = -4;
  adverse.windResistanceTorque = 1;
  physics.integrateRotation(1 / 120, neutral);
  physics.integrateRotation(1 / 120, adverse);
  assert.ok(adverse.crankAngularVelocity < neutral.crankAngularVelocity);
});
