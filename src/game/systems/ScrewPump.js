export const MIN_PUMP_SPEED = 1.25;

const PUMP_START_SPEED = MIN_PUMP_SPEED;
const PUMP_STOP_SPEED = MIN_PUMP_SPEED * 0.82;
const OPERATING_LOAD = 1.1;
const BEARING_LOAD = 0.14;
const FLOW_PER_RADIAN = 0.45;
const MAX_FLOW_RATE = 2;
const PARCEL_VOLUME = 0.035;
const MAX_PARCELS = 12;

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

    if (deltaTime <= 0) return;

    this.moveParcels(deltaTime, speed, state);
    this.spawnParcels(deltaTime, state);
  }

  moveParcels(deltaTime, speed, state) {
    const liftRate = state.screwPumpActive && speed > MIN_PUMP_SPEED
      ? (speed - MIN_PUMP_SPEED) * 0.18
      : 0;

    for (let i = state.waterParcels.length - 1; i >= 0; i--) {
      const parcel = state.waterParcels[i];
      parcel.progress += liftRate * deltaTime;
      if (parcel.progress < 1) continue;

      state.waterParcels.splice(i, 1);
      state.upperWaterLevel = Math.min(1, state.upperWaterLevel + PARCEL_VOLUME);
    }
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
      state.waterParcels.push({ progress: 0 });
    }
  }
}
