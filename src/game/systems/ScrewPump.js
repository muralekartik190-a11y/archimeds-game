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
const STALL_THRESHOLDS = [Infinity, 0.82, 0.9, 0.98, 1.18];
const STALL_GRACE_SECONDS = [Infinity, 2.8, 2.3, 1.9, 1.2];
const RECOVERY_SECONDS = 0.35;
const LEVEL_TWO_RESISTANCE = 0.42;
const LEVEL_THREE_RESISTANCE = 0.9;
const LEVEL_FOUR_RESISTANCE = 1.28;
const LEVEL_FIVE_RESISTANCE = 1.65;

export class ScrewPump {
  update(deltaTime, state) {
    const speed = state.screwAngularVelocity;
    const levelIndex = Math.max(0, Math.min(STALL_THRESHOLDS.length - 1, state.levelIndex));
    const stallThreshold = STALL_THRESHOLDS[levelIndex];
    const stallGrace = STALL_GRACE_SECONDS[levelIndex];
    const recoveryThreshold = Math.max(MIN_PUMP_SPEED, stallThreshold + 0.45);
    if (levelIndex > 0 && deltaTime > 0) {
      if (state.pumpStalled) {
        state.pumpRecoveryTimer = speed >= recoveryThreshold
          ? state.pumpRecoveryTimer + deltaTime
          : 0;
        if (state.pumpRecoveryTimer >= RECOVERY_SECONDS) {
          state.pumpStalled = false;
          state.pumpStallTimer = 0;
          state.pumpRecoveryTimer = 0;
        }
      } else if (speed >= stallThreshold + 0.4) {
        state.pumpStallArmed = true;
      } else if (state.pumpStallArmed && speed < stallThreshold) {
        state.pumpStallTimer += deltaTime * (state.windLull ? 1.8 : 1);
        if (state.pumpStallTimer >= stallGrace) state.pumpStalled = true;
      } else if (state.pumpStallArmed) {
        state.pumpStallTimer = Math.max(0, state.pumpStallTimer - deltaTime * 1.5);
      }
      state.pumpStallRisk = Math.min(1, state.pumpStallTimer / stallGrace);
      state.pumpStallWarning = state.pumpStallArmed
        && !state.pumpStalled
        && (state.pumpStallTimer > 0 || speed < stallThreshold + 0.4);
    } else {
      state.pumpStallTimer = 0;
      state.pumpStallRisk = 0;
      state.pumpStallWarning = false;
      state.pumpStallArmed = false;
      state.pumpStalled = false;
      state.pumpRecoveryTimer = 0;
    }

    const reservedUpperWater = getReservedUpperWater(state);
    const objectiveComplete = state.levelFailed
      || (state.requiredWaterParcels > 0
        && state.deliveredWaterParcels >= state.requiredWaterParcels);
    const mechanicalResistance = state.levelIndex === 1
      ? LEVEL_TWO_RESISTANCE
      : state.levelIndex === 2
        ? LEVEL_THREE_RESISTANCE
        : state.levelIndex === 3
          ? LEVEL_FOUR_RESISTANCE
          : state.levelIndex === 4
            ? LEVEL_FIVE_RESISTANCE
            : 0;
    state.mechanicalResistance = mechanicalResistance;
    const parcelLimit = getParcelLimit(state);
    const hasCapacity = !objectiveComplete
      && hasCollectionWater(state)
      && reservedUpperWater + PARCEL_VOLUME <= 1
      && state.waterParcels.length < parcelLimit;
    state.screwPumpActive = state.screwPumpActive
      ? speed >= PUMP_STOP_SPEED
      : speed >= PUMP_START_SPEED;
    state.screwPumpActive = state.screwPumpActive && !state.pumpStalled;
    if (state.levelIndex === 4) {
      state.secondaryPumpPhase = (state.elapsedTime + 1.7) % 8;
      state.secondaryPumpWindowRemaining = state.secondaryPumpPhase < 4.5
        ? 4.5 - state.secondaryPumpPhase
        : 8 - state.secondaryPumpPhase;
      state.secondaryPumpActive = state.screwPumpActive
        && speed >= MIN_PUMP_SPEED
        && state.secondaryPumpPhase < 4.5;
      state.secondaryPumpWarning = !state.secondaryPumpActive
        && state.secondaryPumpPhase >= 4.5;
    } else {
      state.secondaryPumpActive = false;
      state.secondaryPumpWarning = false;
      state.secondaryPumpWindowRemaining = 0;
      state.secondaryPumpPhase = 0;
    }
    state.screwPumpFlowRate = state.screwPumpActive && hasCapacity
      ? Math.min(MAX_FLOW_RATE, Math.max(0, speed - MIN_PUMP_SPEED) * FLOW_PER_RADIAN)
      : 0;
    state.screwPumpLoadTorque = state.screwPumpActive
      ? OPERATING_LOAD + state.upperWaterLevel * 0.35 + mechanicalResistance
        + (state.secondaryPumpActive ? 0.38 : 0)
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
    const reservedUpperWater = getReservedUpperWater(state);
    const parcelLimit = getParcelLimit(state);
    if (state.screwPumpFlowRate <= 0
      || !hasCollectionWater(state)
      || reservedUpperWater >= 1
      || (state.requiredWaterParcels > 0
        && state.deliveredWaterParcels >= state.requiredWaterParcels)
      || state.levelFailed
      || state.waterParcels.length >= parcelLimit) {
      return;
    }

    state.screwPumpAccumulator += state.screwPumpFlowRate * deltaTime;
    while (state.screwPumpAccumulator >= 1
      && hasCollectionWater(state)
      && getReservedUpperWater(state) + PARCEL_VOLUME <= 1
      && state.waterParcels.length < parcelLimit) {
      const sourceZoneIndex = getNextCollectionZone(state);
      if (state.levelIndex >= 2 && state.levelIndex <= 4 && sourceZoneIndex < 0) break;
      state.screwPumpAccumulator -= 1;
      if (state.levelIndex >= 2 && state.levelIndex <= 4) {
        state.waterCollectionZones[sourceZoneIndex].waterLevel -= PARCEL_VOLUME;
        state.nextCollectionZoneIndex = (sourceZoneIndex + 1) % state.waterCollectionZones.length;
      } else {
        state.lowerWaterLevel = Math.max(0, state.lowerWaterLevel - PARCEL_VOLUME);
      }
      state.waterParcels.push(this.createParcel(state, sourceZoneIndex));
    }
  }

  createParcel(state, sourceZoneIndex = 0) {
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
      collectionZoneId: sourceZoneIndex,
      targetCisternId: state.levelIndex >= 2 && state.levelIndex <= 4 ? sourceZoneIndex : 0,
      routeState: 'screw',
      routeStep: 0,
      age: 0
    };
  }
}

function getParcelLimit(state) {
  return state.requiredWaterParcels > 0
    ? Math.max(0, Math.min(MAX_PARCELS, state.requiredWaterParcels - state.deliveredWaterParcels))
    : MAX_PARCELS;
}

function getReservedUpperWater(state) {
  const cisternWater = state.levelIndex >= 2 && state.levelIndex <= 4
    ? state.cisternWaterLevels.reduce((sum, level) => sum + level, 0)
    : state.upperWaterLevel;
  return cisternWater + state.waterParcels.reduce((sum, parcel) => sum + parcel.volume, 0);
}

function hasCollectionWater(state) {
  if (state.levelIndex < 2 || state.levelIndex > 4) return state.lowerWaterLevel >= PARCEL_VOLUME;
  return state.waterCollectionZones.some((zone) => zone.waterLevel >= PARCEL_VOLUME);
}

function getNextCollectionZone(state) {
  if (state.levelIndex < 2 || state.levelIndex > 4) return 0;

  const pendingParcels = state.waterCollectionZones.map((_zone, index) => (
    state.waterParcels.filter((parcel) => parcel.targetCisternId === index).length
  ));
  for (let offset = 0; offset < state.waterCollectionZones.length; offset += 1) {
    const index = (state.nextCollectionZoneIndex + offset) % state.waterCollectionZones.length;
    const targetRemaining = state.parcelsPerCistern[index]
      - state.deliveredParcelsByCistern[index]
      - pendingParcels[index];
    if (targetRemaining > 0 && state.waterCollectionZones[index].waterLevel >= PARCEL_VOLUME) {
      return index;
    }
  }
  return -1;
}
