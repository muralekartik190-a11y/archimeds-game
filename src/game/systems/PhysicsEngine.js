const FIXED_STEP = 1 / 120;
const MAX_FRAME_DELTA = 0.1;
const CRANK_INERTIA = 1.4;
const SCREW_INERTIA = 0.65;
const WIND_WHEEL_INERTIA = 0.35;
const SCREW_GEAR_RATIO = 1.5;
const WIND_GEAR_RATIO = 1.25;
const PINION_GEAR_RATIO = 24 / 14;
const CRANK_FRICTION = 0.55;
const WIND_BEARING_FRICTION = 0.14;
const VISCOUS_RESISTANCE = 0.32;
const STATIC_FRICTION = 0.55;
const MAX_ANGULAR_SPEED = 4.8;
const MAX_ANGULAR_ACCELERATION = 9;
const STOP_SPEED = 0.005;

const EFFECTIVE_INERTIA = CRANK_INERTIA
  + SCREW_INERTIA * SCREW_GEAR_RATIO ** 2
  + WIND_WHEEL_INERTIA * WIND_GEAR_RATIO ** 2;
const SHAFT_FRICTION = CRANK_FRICTION + WIND_BEARING_FRICTION * WIND_GEAR_RATIO;
const STATIC_SHAFT_FRICTION = STATIC_FRICTION + WIND_BEARING_FRICTION * WIND_GEAR_RATIO;

export class PhysicsEngine {
  constructor() {
    this.accumulator = 0;
  }

  update(deltaTime, state) {
    if (!Number.isFinite(deltaTime) || deltaTime <= 0) return;

    this.accumulator += Math.min(deltaTime, MAX_FRAME_DELTA);
    while (this.accumulator + 1e-10 >= FIXED_STEP) {
      this.integrate(FIXED_STEP, state);
      this.accumulator = Math.max(0, this.accumulator - FIXED_STEP);
    }
  }

  integrate(deltaTime, state) {
    this.integrateRotation(deltaTime, state);
    for (const body of state.bodies) {
      if (body.static) continue;
      body.vy += (body.gravity ?? 0) * deltaTime;
      body.x += body.vx * deltaTime;
      body.y += body.vy * deltaTime;
    }
  }

  integrateRotation(deltaTime, state) {
    const previousSpeed = state.crankAngularVelocity;
    const windTorque = state.windTorque * WIND_GEAR_RATIO;
    const inputTorque = state.crankInputTorque + windTorque;
    const mechanicalLoad = state.screwPumpLoadTorque * SCREW_GEAR_RATIO
      + state.windResistanceTorque * WIND_GEAR_RATIO;
    const staticResistance = STATIC_SHAFT_FRICTION + mechanicalLoad;
    let angularAcceleration = 0;
    let nextSpeed = previousSpeed;

    if (Math.abs(previousSpeed) <= STOP_SPEED) {
      if (Math.abs(inputTorque) > staticResistance) {
        const resistance = Math.sign(inputTorque) * staticResistance;
        angularAcceleration = (inputTorque - resistance) / EFFECTIVE_INERTIA;
        nextSpeed += angularAcceleration * deltaTime;
      } else {
        nextSpeed = 0;
      }
    } else {
      const direction = Math.sign(previousSpeed);
      const frictionTorque = direction * (SHAFT_FRICTION + mechanicalLoad)
        + VISCOUS_RESISTANCE * previousSpeed;
      angularAcceleration = (inputTorque - frictionTorque) / EFFECTIVE_INERTIA;
      angularAcceleration = Math.max(
        -MAX_ANGULAR_ACCELERATION,
        Math.min(MAX_ANGULAR_ACCELERATION, angularAcceleration)
      );
      nextSpeed += angularAcceleration * deltaTime;

      if (previousSpeed * nextSpeed < 0 && Math.abs(inputTorque) <= staticResistance) {
        nextSpeed = 0;
      }
    }

    nextSpeed = Math.max(-MAX_ANGULAR_SPEED, Math.min(MAX_ANGULAR_SPEED, nextSpeed));
    if (Math.abs(nextSpeed) < STOP_SPEED && Math.abs(inputTorque) <= staticResistance) {
      nextSpeed = 0;
    }

    state.crankAngularAcceleration = (nextSpeed - previousSpeed) / deltaTime;
    state.crankAngularVelocity = nextSpeed;
    state.crankRotation += (previousSpeed + nextSpeed) * 0.5 * deltaTime;
    state.crankAngle = normalizeAngle(state.crankRotation);

    state.screwAngularVelocity = SCREW_GEAR_RATIO * nextSpeed;
    state.screwAngularAcceleration = SCREW_GEAR_RATIO * state.crankAngularAcceleration;
    state.screwAngle = normalizeAngle(SCREW_GEAR_RATIO * state.crankRotation);
    state.windWheelAngularVelocity = WIND_GEAR_RATIO * nextSpeed;
    state.windWheelAngularAcceleration = WIND_GEAR_RATIO * state.crankAngularAcceleration;
    state.windWheelAngle = normalizeAngle(WIND_GEAR_RATIO * state.crankRotation);
    state.pinionAngle = normalizeAngle(-PINION_GEAR_RATIO * state.crankRotation);
  }
}

function normalizeAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
