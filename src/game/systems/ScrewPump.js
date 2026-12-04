export const MIN_PUMP_SPEED = 1.25;

const PUMP_START_SPEED = MIN_PUMP_SPEED;
const PUMP_STOP_SPEED = MIN_PUMP_SPEED * 0.82;
const OPERATING_LOAD = 1.1;
const BEARING_LOAD = 0.14;

export class ScrewPump {
  update(_deltaTime, state) {
    state.screwPumpActive = state.screwPumpActive
      ? state.screwAngularVelocity >= PUMP_STOP_SPEED
      : state.screwAngularVelocity >= PUMP_START_SPEED;
    state.screwPumpLoadTorque = state.screwPumpActive ? OPERATING_LOAD : BEARING_LOAD;
  }
}
