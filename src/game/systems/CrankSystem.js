const INERTIA = 1.4;
const MOTOR_TORQUE = 11;
const RESISTANCE_TORQUE = 0.55;
const VISCOUS_RESISTANCE = 0.32;
const MAX_CRANK_SPEED = 4.8;
const MAX_CRANK_ACCELERATION = 9;
const DRAG_RESPONSE = 18;

export class CrankSystem {
  update(deltaTime, controls, state) {
    if (deltaTime <= 0) {
      state.crankAngularAcceleration = 0;
      return;
    }

    let driveTorque = controls.crankDirection * MOTOR_TORQUE;
    if (controls.crankDragging) {
      const dragSpeed = Math.max(
        -MAX_CRANK_SPEED,
        Math.min(MAX_CRANK_SPEED, controls.crankDragDelta / deltaTime)
      );
      const dragTorque = Math.max(
        -MOTOR_TORQUE,
        Math.min(MOTOR_TORQUE, (dragSpeed - state.crankAngularVelocity) * DRAG_RESPONSE)
      );
      driveTorque += dragTorque;
    }
    driveTorque = Math.max(-MOTOR_TORQUE, Math.min(MOTOR_TORQUE, driveTorque));

    const frictionTorque = Math.abs(state.crankAngularVelocity) > 0.001
      ? RESISTANCE_TORQUE * Math.sign(state.crankAngularVelocity)
        + VISCOUS_RESISTANCE * state.crankAngularVelocity
      : 0;
    const acceleration = Math.max(
      -MAX_CRANK_ACCELERATION,
      Math.min(MAX_CRANK_ACCELERATION, (driveTorque - frictionTorque) / INERTIA)
    );
    const previousSpeed = state.crankAngularVelocity;
    let nextSpeed = Math.max(
      -MAX_CRANK_SPEED,
      Math.min(MAX_CRANK_SPEED, previousSpeed + acceleration * deltaTime)
    );

    if (driveTorque === 0 && (previousSpeed * nextSpeed < 0 || Math.abs(nextSpeed) < 0.005)) {
      nextSpeed = 0;
    }

    state.crankAngularAcceleration = (nextSpeed - previousSpeed) / deltaTime;
    state.crankAngularVelocity = nextSpeed;
    state.crankAngle += (previousSpeed + nextSpeed) * 0.5 * deltaTime;
    state.crankAngle = Math.atan2(Math.sin(state.crankAngle), Math.cos(state.crankAngle));
  }
}
