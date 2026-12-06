import { MIN_PUMP_SPEED } from './ScrewPump.js';

const GRAVITY = 360;
const MAX_LIFT_SPEED = 56;
const SCREW_ORIGIN = { x: 700, y: 360 };
const SCREW_AXIS_ANGLE = -0.35;
const SCREW_AXIS = { x: -0.333, y: -0.943 };
const SECOND_CISTERN_ROUTE = [
  { x: 700, y: 270 },
  { x: 744, y: 270 },
  { x: 744, y: 274 }
];
const LEVEL_FOUR_SECONDARY_ROUTE = [
  { x: 700, y: 270 },
  { x: 716, y: 258 },
  { x: 744, y: 258 },
  { x: 744, y: 274 }
];
const FINALE_PRIMARY_ROUTE = [
  { x: 700, y: 270 },
  { x: 722, y: 288 },
  { x: 746, y: 322 }
];
const FINALE_SECONDARY_ROUTE = [
  { x: 748, y: 304 },
  { x: 744, y: 278 }
];

export class WaterSystem {
  update(deltaTime, state) {
    if (deltaTime <= 0) return;

    for (const parcel of state.waterParcels) {
      parcel.previousPosition = { ...parcel.position };
      parcel.age += deltaTime;

      if (state.levelIndex >= 2 && state.levelIndex <= 4 && parcel.targetCisternId === 1) {
        const routeState = state.levelIndex === 2
          ? 'east-cistern'
          : state.levelIndex === 3
            ? 'relay-stage'
            : 'finale-primary';
        if (parcel.routeState === 'screw'
          && state.screwPumpActive
          && state.screwAngularVelocity > MIN_PUMP_SPEED
          && parcel.supportedBy === 'screw-blade'
          && getScrewLocalY(parcel.position) <= -42) {
          parcel.routeState = routeState;
          parcel.routeStep = 0;
          parcel.liftingState = 'routing';
          parcel.supportedBy = null;
        }
        if (parcel.routeState === routeState) {
          if (state.screwPumpActive) {
            this.moveAlongSecondaryRoute(
              parcel,
              deltaTime,
              state.levelIndex === 4
                ? FINALE_PRIMARY_ROUTE
                : state.levelIndex === 3
                  ? LEVEL_FOUR_SECONDARY_ROUTE
                  : SECOND_CISTERN_ROUTE,
              state.levelIndex === 4 ? 'secondary-wait' : 'dropping'
            );
          } else if (state.levelIndex !== 4) {
            parcel.routeState = 'screw';
            parcel.liftingState = 'falling';
          }
          continue;
        }
        if (state.levelIndex === 4 && parcel.routeState === 'secondary-wait') {
          if (state.secondaryPumpActive) {
            parcel.routeState = 'secondary-lifting';
            parcel.routeStep = 0;
          }
          continue;
        }
        if (state.levelIndex === 4 && parcel.routeState === 'secondary-lifting') {
          if (state.secondaryPumpActive) {
            this.moveAlongSecondaryRoute(parcel, deltaTime, FINALE_SECONDARY_ROUTE, 'dropping');
          }
          continue;
        }
      }

      let forceX = 0;
      let forceY = parcel.mass * GRAVITY;
      if (parcel.liftingState === 'lifting'
        && state.screwPumpActive
        && parcel.supportedBy === 'screw-blade'
        && state.screwAngularVelocity > MIN_PUMP_SPEED) {
        const targetSpeed = Math.min(
          MAX_LIFT_SPEED,
          (state.screwAngularVelocity - MIN_PUMP_SPEED) * 12
        );
        parcel.velocity.x = SCREW_AXIS.x * targetSpeed;
        parcel.velocity.y = SCREW_AXIS.y * targetSpeed;
        parcel.position.x += parcel.velocity.x * deltaTime;
        parcel.position.y += parcel.velocity.y * deltaTime;
        parcel.force.x = 0;
        parcel.force.y = 0;
        parcel.acceleration.x = 0;
        parcel.acceleration.y = 0;
        continue;
      }

      parcel.force.x = forceX;
      parcel.force.y = forceY;
      parcel.acceleration.x = parcel.force.x / parcel.mass;
      parcel.acceleration.y = parcel.force.y / parcel.mass;
      parcel.velocity.x += parcel.acceleration.x * deltaTime;
      parcel.velocity.y += parcel.acceleration.y * deltaTime;
      parcel.position.x += parcel.velocity.x * deltaTime;
      parcel.position.y += parcel.velocity.y * deltaTime;
    }
  }

  moveAlongSecondaryRoute(parcel, deltaTime, route = SECOND_CISTERN_ROUTE, finalState = 'dropping') {
    const target = route[parcel.routeStep];
    const dx = target.x - parcel.position.x;
    const dy = target.y - parcel.position.y;
    const distance = Math.hypot(dx, dy);
    const travelDistance = Math.min(distance, 90 * deltaTime);

    if (distance > 1e-8) {
      parcel.velocity.x = dx / distance * 90;
      parcel.velocity.y = dy / distance * 90;
      parcel.position.x += parcel.velocity.x * travelDistance / 90;
      parcel.position.y += parcel.velocity.y * travelDistance / 90;
    }

    if (distance <= travelDistance + 1e-8) {
      parcel.position.x = target.x;
      parcel.position.y = target.y;
      parcel.routeStep += 1;
      if (parcel.routeStep === route.length) {
        parcel.routeState = finalState;
        parcel.liftingState = 'falling';
        parcel.supportedBy = null;
        parcel.velocity.x = 0;
        parcel.velocity.y = 0;
      }
    }
  }
}

function getScrewLocalY(position) {
  const dx = position.x - SCREW_ORIGIN.x;
  const dy = position.y - SCREW_ORIGIN.y;
  return -Math.sin(SCREW_AXIS_ANGLE) * dx + Math.cos(SCREW_AXIS_ANGLE) * dy;
}
