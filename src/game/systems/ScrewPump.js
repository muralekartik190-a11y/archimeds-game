export const MIN_PUMP_SPEED = 1.25;

const PUMP_START_SPEED = MIN_PUMP_SPEED;
const PUMP_STOP_SPEED = MIN_PUMP_SPEED * 0.82;
const OPERATING_LOAD = 1.1;
const BEARING_LOAD = 0.14;
const FLOW_PER_RADIAN = 0.45;
const MAX_FLOW_RATE = 2;
const PARCEL_VOLUME = 0.035;
const MAX_PARCELS = 12;
const SCREW_ORIGIN = { x: 700, y: 360 };
const SCREW_ANGLE = -0.35;
const SCREW_LOWER_Y = 68;
const SCREW_RADIUS = 16;
const SCREW_PHASE_PER_PIXEL = 0.11;

export class ScrewPump {
  update(deltaTime, state) {
    const speed = state.screwAngularVelocity;
    const reservedUpperWater = state.upperWaterLevel + state.waterParcels.length * PARCEL_VOLUME;
    const hasCapacity = state.lowerWaterLevel >= PARCEL_VOLUME
      && reservedUpperWater + PARCEL_VOLUME <= 1
      && state.waterParcels.length < MAX_PARCELS;
    state.screwPumpActive = state.screwPumpActive
      ? speed >= PUMP_STOP_SPEED
      : speed >= PUMP_START_SPEED;
    state.screwPumpFlowRate = state.screwPumpActive && hasCapacity
      ? Math.min(MAX_FLOW_RATE, Math.max(0, speed - MIN_PUMP_SPEED) * FLOW_PER_RADIAN)
      : 0;
    state.screwPumpLoadTorque = state.screwPumpActive
      ? OPERATING_LOAD + state.upperWaterLevel * 0.35
      : BEARING_LOAD;

    for (const parcel of state.waterParcels) {
      if (state.screwPumpActive && speed > MIN_PUMP_SPEED && parcel.supportedBy === 'screw-blade') {
        parcel.liftingState = 'lifting';
      } else if (parcel.liftingState === 'lifting') {
        parcel.liftingState = 'falling';
      }
    }

    if (deltaTime <= 0) return;

    this.spawnParcels(deltaTime, state);
  }

  spawnParcels(deltaTime, state) {
    const reservedUpperWater = state.upperWaterLevel + state.waterParcels.length * PARCEL_VOLUME;
    if (state.screwPumpFlowRate <= 0
      || state.lowerWaterLevel < PARCEL_VOLUME
      || reservedUpperWater >= 1
      || state.waterParcels.length >= MAX_PARCELS) {
      return;
    }

    state.screwPumpAccumulator += state.screwPumpFlowRate * deltaTime;
    while (state.screwPumpAccumulator >= 1
      && state.lowerWaterLevel >= PARCEL_VOLUME
      && state.upperWaterLevel + (state.waterParcels.length + 1) * PARCEL_VOLUME <= 1
      && state.waterParcels.length < MAX_PARCELS) {
      state.screwPumpAccumulator -= 1;
      state.lowerWaterLevel = Math.max(0, state.lowerWaterLevel - PARCEL_VOLUME);
      state.waterParcels.push(this.createParcel(state));
    }
  }

  createParcel(state) {
    const localY = SCREW_LOWER_Y;
    const phase = state.screwAngle + (localY + 72) * SCREW_PHASE_PER_PIXEL;
    const localX = Math.sin(phase) * SCREW_RADIUS;
    const cos = Math.cos(SCREW_ANGLE);
    const sin = Math.sin(SCREW_ANGLE);
    return {
      id: state.nextWaterParcelId++,
      position: {
        x: SCREW_ORIGIN.x + cos * localX - sin * localY,
        y: SCREW_ORIGIN.y + sin * localX + cos * localY
      },
      previousPosition: null,
      velocity: { x: 0, y: 0 },
      acceleration: { x: 0, y: 0 },
      force: { x: 0, y: 0 },
      mass: 0.035,
      volume: PARCEL_VOLUME,
      radius: 4,
      liftingState: 'lifting',
      supportedBy: 'screw-blade',
      age: 0
    };
  }
}
