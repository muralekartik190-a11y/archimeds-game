import assert from 'node:assert/strict';
import test from 'node:test';
import { GameState } from '../GameState.js';
import { ScrewPump } from './ScrewPump.js';

test('low crank momentum warns before stalling and sustained rotation recovers the pump', () => {
  const state = new GameState();
  const pump = new ScrewPump();
  state.levelIndex = 1;
  state.screwAngularVelocity = 0.5;
  state.windLull = true;

  pump.update(0.1, state);
  assert.equal(state.pumpStallWarning, true);
  assert.equal(state.pumpStalled, false);
  assert.equal(state.screwPumpActive, false);

  for (let frame = 0; frame < 20; frame += 1) pump.update(0.1, state);
  assert.equal(state.pumpStalled, true);
  assert.equal(state.screwPumpActive, false);

  state.screwAngularVelocity = 1.4;
  for (let frame = 0; frame < 4; frame += 1) pump.update(0.1, state);
  assert.equal(state.pumpStalled, false);
  assert.equal(state.screwPumpActive, true);
  assert.equal(state.pumpStallRisk, 0);
});

test('the tutorial pump does not accumulate stall risk', () => {
  const state = new GameState();
  const pump = new ScrewPump();
  state.screwAngularVelocity = 0;

  for (let frame = 0; frame < 60; frame += 1) pump.update(0.1, state);
  assert.equal(state.pumpStalled, false);
  assert.equal(state.pumpStallWarning, false);
  assert.equal(state.pumpStallRisk, 0);
});
