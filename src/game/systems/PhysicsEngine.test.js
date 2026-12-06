import assert from 'node:assert/strict';
import test from 'node:test';
import { GameState } from '../GameState.js';
import { PhysicsEngine } from './PhysicsEngine.js';

test('crank torque creates angular velocity and the drive train follows gear ratios', () => {
  const state = new GameState();
  const physics = new PhysicsEngine();
  state.crankInputTorque = 11;
  physics.update(1 / 120, state);
  assert.ok(state.crankAngularVelocity > 0);
  assert.ok(state.crankRotation > -Math.PI / 4);
  assert.equal(state.screwAngularVelocity, state.crankAngularVelocity * 1.5);
  assert.equal(state.windWheelAngularVelocity, state.crankAngularVelocity * 1.25);
});

test('shaft friction and pump load reduce coasting angular velocity', () => {
  const lowLoad = new GameState();
  const highLoad = new GameState();
  for (const state of [lowLoad, highLoad]) {
    state.crankAngularVelocity = 2;
    state.crankInputTorque = 0;
    state.windTorque = 0;
    state.windResistanceTorque = 0;
  }
  highLoad.screwPumpLoadTorque = 2.2;
  new PhysicsEngine().update(1 / 120, lowLoad);
  new PhysicsEngine().update(1 / 120, highLoad);
  assert.ok(lowLoad.crankAngularVelocity < 2);
  assert.ok(highLoad.crankAngularVelocity < lowLoad.crankAngularVelocity);
});

test('static friction holds the crank still until drive torque exceeds resistance', () => {
  const state = new GameState();
  const physics = new PhysicsEngine();
  state.crankInputTorque = 0.1;
  physics.update(1 / 120, state);
  assert.equal(state.crankAngularVelocity, 0);
  state.crankInputTorque = 11;
  physics.update(1 / 120, state);
  assert.ok(state.crankAngularVelocity > 0);
});

test('crank angular speed remains within its mechanical limit', () => {
  const state = new GameState();
  state.crankInputTorque = 1000;
  state.windTorque = 1000;
  new PhysicsEngine().update(0.1, state);
  assert.ok(Math.abs(state.crankAngularVelocity) <= 4.8);
});

test('free bodies integrate gravity while static bodies remain fixed', () => {
  const state = new GameState();
  state.bodies = [
    { x: 0, y: 0, vx: 1, vy: 0, gravity: 9.8 },
    { x: 2, y: 3, vx: 1, vy: 0, gravity: 9.8, static: true }
  ];
  new PhysicsEngine().update(1 / 120, state);
  assert.ok(state.bodies[0].x > 0);
  assert.ok(state.bodies[0].y > 0);
  assert.deepEqual(
    [state.bodies[1].x, state.bodies[1].y, state.bodies[1].vx, state.bodies[1].vy],
    [2, 3, 1, 0]
  );
});
