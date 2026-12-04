import { MIN_PUMP_SPEED } from './ScrewPump.js';

const GRAVITY = 360;
const LIFT_RESPONSE = 6;
const MAX_LIFT_ACCELERATION = 720;
const MAX_LIFT_SPEED = 56;
const SCREW_AXIS = { x: -0.333, y: -0.943 };

export class WaterSystem {
  update(deltaTime, state) {
    if (deltaTime <= 0) return;

    for (const parcel of state.waterParcels) {
      parcel.previousPosition = { ...parcel.position };
      parcel.age += deltaTime;

      let forceX = 0;
      let forceY = parcel.mass * GRAVITY;
      if (parcel.liftingState === 'lifting'
        && state.screwPumpActive
        && state.screwAngularVelocity > MIN_PUMP_SPEED) {
        const speedAlongScrew = parcel.velocity.x * SCREW_AXIS.x
          + parcel.velocity.y * SCREW_AXIS.y;
        const targetSpeed = Math.min(
          MAX_LIFT_SPEED,
          (state.screwAngularVelocity - MIN_PUMP_SPEED) * 12
        );
        const liftAcceleration = Math.max(
          0,
          Math.min(
            MAX_LIFT_ACCELERATION,
            GRAVITY * -SCREW_AXIS.y + (targetSpeed - speedAlongScrew) * LIFT_RESPONSE
          )
        );
        const liftForce = parcel.mass * liftAcceleration;
        forceX += liftForce * SCREW_AXIS.x;
        forceY += liftForce * SCREW_AXIS.y;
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
}
