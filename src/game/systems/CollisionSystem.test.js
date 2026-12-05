import assert from 'node:assert/strict';
import test from 'node:test';
import {
  circleVsCircle,
  circleVsRectangle,
  circleVsSegment,
  CollisionSystem
} from './CollisionSystem.js';

test('circle collision helpers handle tangent, overlap, and contained cases', () => {
  assert.equal(circleVsCircle({ x: 0, y: 0, radius: 2 }, { x: 4, y: 0, radius: 2 }), null);
  assert.equal(circleVsCircle({ x: 0, y: 0, radius: 3 }, { x: 4, y: 0, radius: 2 }).penetration, 1);
  assert.equal(circleVsRectangle(
    { x: 5, y: 5, radius: 1 },
    { left: 0, top: 0, width: 10, height: 10 }
  ).normal.x, -1);
  assert.equal(circleVsSegment(
    { x: 5, y: 2, radius: 1 },
    { x: 0, y: 0 },
    { x: 10, y: 0 }
  ), null);
});

test('swept parcels stop at basin and cistern walls', () => {
  const collisions = new CollisionSystem();
  const state = {
    crankAngle: 0,
    screwAngle: 0,
    screwPumpActive: false,
    screwAngularVelocity: 0,
    upperWaterLevel: 0,
    waterParcels: [{
      position: { x: 815, y: 400 },
      previousPosition: { x: 792, y: 400 },
      velocity: { x: 2400, y: 0 },
      radius: 4,
      volume: 0.035,
      liftingState: 'falling',
      supportedBy: null
    }]
  };
  collisions.update(1 / 120, state);
  assert.ok(state.waterParcels[0].position.x <= 797);
  assert.ok(state.waterParcels[0].velocity.x < 0);

  state.waterParcels[0].previousPosition = { x: 630, y: 300 };
  state.waterParcels[0].position = { x: 690, y: 300 };
  state.waterParcels[0].velocity = { x: 1200, y: 0 };
  collisions.update(1 / 120, state);
  assert.ok(state.waterParcels[0].position.x <= 658);
  assert.ok(state.waterParcels[0].velocity.x < 0);
});

test('a fast parcel cannot tunnel through a thin cistern wall', () => {
  const collisions = new CollisionSystem();
  const parcel = {
    position: { x: 720, y: 300 },
    previousPosition: { x: 720, y: 324 },
    velocity: { x: 0, y: -2400 },
    radius: 4,
    liftingState: 'falling',
    supportedBy: null
  };
  collisions.resolveRectangle(
    parcel,
    { left: 710, top: 318, width: 63, height: 4 },
    'cistern'
  );
  assert.ok(parcel.position.y >= 326);
  assert.ok(parcel.velocity.y > 0);
});

test('moving crank and screw blades interact with water parcels', () => {
  const collisions = new CollisionSystem();
  const crankParcel = {
    position: { x: 325, y: 320 },
    previousPosition: { x: 260, y: 320 },
    velocity: { x: 900, y: 0 },
    radius: 4,
    liftingState: 'falling',
    supportedBy: null
  };
  collisions.resolveMechanicalObstacles(crankParcel, { crankAngle: 0 });
  assert.ok(crankParcel.position.x <= 284);
  assert.ok(crankParcel.velocity.x < 0);

  const angle = 0;
  const localY = 0;
  const localX = Math.sin(angle + (localY + 72) * 0.11) * 16;
  const bladeParcel = {
    position: collisions.fromScrewLocal({ x: localX, y: localY }),
    previousPosition: null,
    velocity: { x: 0, y: 0 },
    radius: 4,
    liftingState: 'lifting',
    supportedBy: 'screw-blade'
  };
  collisions.resolveScrewBlade(bladeParcel, {
    screwAngle: angle,
    screwPumpActive: true,
    screwAngularVelocity: 2
  });
  assert.equal(bladeParcel.liftingState, 'lifting');
});

test('water crossing the upper cistern surface is accepted for transfer', () => {
  const collisions = new CollisionSystem();
  const parcel = {
    position: { x: 700, y: 318 },
    previousPosition: { x: 700, y: 324 },
    velocity: { x: 0, y: -10 },
    radius: 4,
    volume: 0.035
  };
  assert.equal(collisions.transferToCistern(parcel, { upperWaterLevel: 0.2 }), true);
});
