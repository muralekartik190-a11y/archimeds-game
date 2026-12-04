const MOTOR_TORQUE = 11;
const MAX_CRANK_SPEED = 4.8;
const DRAG_RESPONSE = 18;

export class CrankSystem {
  update(deltaTime, controls, state) {
    let inputTorque = controls.crankDirection * MOTOR_TORQUE;

    if (deltaTime > 0 && controls.crankDragging) {
      const dragSpeed = Math.max(
        -MAX_CRANK_SPEED,
        Math.min(MAX_CRANK_SPEED, controls.crankDragDelta / deltaTime)
      );
      inputTorque += Math.max(
        -MOTOR_TORQUE,
        Math.min(MOTOR_TORQUE, (dragSpeed - state.crankAngularVelocity) * DRAG_RESPONSE)
      );
    }

    state.crankInputTorque = Math.max(-MOTOR_TORQUE, Math.min(MOTOR_TORQUE, inputTorque));
  }
}
