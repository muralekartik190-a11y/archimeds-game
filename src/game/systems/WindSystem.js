import {
  MIRROR_ARRAY_LEVEL_INDEX,
  WIND_MIRROR_LEVEL_INDEX
} from './MirrorSystem.js';

const MAX_WIND_TORQUE = 4.2;
const MAX_WIND_RESISTANCE = 1.1;
const WARNING_LEAD_TIME = 3;
const WIND_MIRROR_TARGET_ANGLE = Math.atan2(253 - 318, 780 - 520);
const WIND_PATTERNS = [
  {
    calmDuration: 7, riseDuration: 2, gustDuration: 3, fadeDuration: 2,
    calmStrength: 0.035, peakStrength: 0.48,
    direction: 0.08, directionSwing: 0.32, directionRate: 0.29, directionPhase: 0.2,
    gustDirectionShift: 0.3, cycleOffset: 0, lullDuration: 3
  },
  {
    calmDuration: 4, riseDuration: 1.5, gustDuration: 4, fadeDuration: 2,
    calmStrength: 0.08, peakStrength: 0.82,
    direction: 1.05, directionSwing: 0.72, directionRate: 0.53, directionPhase: 1.1,
    gustDirectionShift: 0.58, cycleOffset: 2.4, lullDuration: 3.5
  },
  {
    calmDuration: 6, riseDuration: 2, gustDuration: 2.5, fadeDuration: 2,
    calmStrength: 0.025, peakStrength: 0.68,
    direction: 2.35, directionSwing: 1.05, directionRate: 0.22, directionPhase: 2.4,
    gustDirectionShift: -0.75, cycleOffset: 4.8, lullDuration: 4
  },
  {
    calmDuration: 2.2, riseDuration: 1.1, gustDuration: 5, fadeDuration: 1.3,
    calmStrength: 0.035, peakStrength: 1,
    direction: 0.4, directionSwing: 1.15, directionRate: 0.92, directionPhase: 0.7,
    gustDirectionShift: -1.05, cycleOffset: 1.3, lullDuration: 5.2
  },
  {
    calmDuration: 2.8, riseDuration: 1.2, gustDuration: 4.1, fadeDuration: 1.5,
    calmStrength: 0.018, peakStrength: 1,
    direction: 2.4, directionSwing: 1.72, directionRate: 0.84, directionPhase: 4.1,
    gustDirectionShift: -1.12, cycleOffset: 3.7, lullDuration: 5.8
  }
];

export class WindSystem {
  update(_deltaTime, state) {
    if (state.levelIndex === 0) {
      state.windDirection = 0.12 + 0.08 * Math.sin(state.elapsedTime * 0.12);
      state.windStrength = 0.2;
      state.windMechanicalAssist = 0.7;
      state.mirrorWindAlignment = 1;
      state.windTorque = state.windStrength * state.windMechanicalAssist
        * MAX_WIND_TORQUE * Math.cos(state.windDirection);
      state.windResistanceTorque = 0;
      state.windFavorable = true;
      state.windGustState = 'steady';
      state.windGustPhase = 0;
      state.windLull = false;
      state.windWarning = null;
      state.windWarningSeconds = 0;
      return;
    }

    const pattern = WIND_PATTERNS[state.levelIndex] ?? WIND_PATTERNS[0];
    const cycleDuration = pattern.calmDuration + pattern.riseDuration
      + pattern.gustDuration + pattern.fadeDuration + pattern.lullDuration;
    const elapsedWindTime = state.elapsedTime + pattern.cycleOffset;
    const cycleIndex = Math.floor(elapsedWindTime / cycleDuration);
    const cycleTime = elapsedWindTime % cycleDuration;
    const riseEnd = pattern.calmDuration + pattern.riseDuration;
    const gustEnd = riseEnd + pattern.gustDuration;
    const fadeEnd = gustEnd + pattern.fadeDuration;
    let strength = pattern.calmStrength;
    let gustEnvelope = 0;
    let gustState = 'calm';
    let windLull = false;

    if (cycleTime < pattern.calmDuration) {
      gustState = 'calm';
    } else if (cycleTime < riseEnd) {
      gustEnvelope = smoothstep(
        (cycleTime - pattern.calmDuration) / pattern.riseDuration
      );
      strength = interpolate(pattern.calmStrength, pattern.peakStrength, gustEnvelope);
      gustState = 'rising';
    } else if (cycleTime < gustEnd) {
      gustEnvelope = 1;
      const gustVariation = 0.035 * Math.sin(cycleTime * 2.3);
      const cycleVariation = state.levelIndex === 4
        ? 1 + 0.1 * Math.sin(cycleIndex * 2.71)
        : 1;
      strength = clamp(pattern.peakStrength * (1 + gustVariation) * cycleVariation, 0, 1);
      gustState = 'gust';
    } else if (cycleTime < fadeEnd) {
      const fadeProgress = (cycleTime - gustEnd) / pattern.fadeDuration;
      gustEnvelope = 1 - smoothstep(fadeProgress);
      strength = interpolate(pattern.calmStrength, pattern.peakStrength, gustEnvelope);
      gustState = 'fading';
    } else {
      strength = 0.005;
      gustState = 'lull';
      windLull = true;
    }

    const cycleDirectionShift = state.levelIndex === 4 ? cycleIndex * 0.43 : 0;
    const directionWave = pattern.directionSwing
      * Math.sin(state.elapsedTime * pattern.directionRate + pattern.directionPhase + cycleDirectionShift);
    state.windDirection = normalizeAngle(
      pattern.direction + directionWave + pattern.gustDirectionShift * gustEnvelope
    );
    const reflectedDirectionError = 2 * state.mirrorAngle
      - (state.windDirection + WIND_MIRROR_TARGET_ANGLE);
    state.mirrorWindAlignment = state.levelIndex === WIND_MIRROR_LEVEL_INDEX
      ? clamp(Math.cos(reflectedDirectionError), 0, 1)
      : state.levelIndex === MIRROR_ARRAY_LEVEL_INDEX || state.levelIndex === 4
        ? clamp(state.mirrorWindAlignment, 0, 1)
        : 1;
    const mirrorAssist = state.levelIndex === WIND_MIRROR_LEVEL_INDEX
      ? 0.25 + 0.75 * state.mirrorWindAlignment
      : state.levelIndex === MIRROR_ARRAY_LEVEL_INDEX || state.levelIndex === 4
        ? 0.18 + 0.82 * state.mirrorWindAlignment
        : 1;
    state.windMechanicalAssist = clamp(strength / pattern.peakStrength, 0, 1) * mirrorAssist;
    state.windStrength = strength;
    state.windGustState = gustState;
    state.windGustPhase = cycleTime / cycleDuration;
    state.windLull = windLull;
    state.windTorque = strength * state.windMechanicalAssist
      * MAX_WIND_TORQUE * Math.cos(state.windDirection);

    const rotationDirection = Math.sign(state.crankAngularVelocity)
      || Math.sign(state.crankInputTorque)
      || Math.sign(state.windTorque);
    const windOpposesRotation = state.windTorque * rotationDirection < 0;
    state.windResistanceTorque = windOpposesRotation
      ? strength * state.windMechanicalAssist * MAX_WIND_RESISTANCE
        * Math.abs(Math.cos(state.windDirection))
      : 0;
    state.windFavorable = !windOpposesRotation;

    const timeToGust = cycleTime < pattern.calmDuration
      ? pattern.calmDuration - cycleTime
      : cycleTime >= fadeEnd
        ? cycleDuration - cycleTime + pattern.calmDuration
        : -1;
    const timeToLull = fadeEnd - cycleTime;
    state.windWarning = null;
    state.windWarningSeconds = 0;
    if (timeToGust > 0 && timeToGust <= WARNING_LEAD_TIME) {
      state.windWarning = 'GUST SOON';
      state.windWarningSeconds = timeToGust;
    } else if (timeToLull > 0 && timeToLull <= WARNING_LEAD_TIME) {
      state.windWarning = 'LULL SOON';
      state.windWarningSeconds = timeToLull;
    }
  }
}

function smoothstep(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function interpolate(start, end, amount) {
  return start + (end - start) * amount;
}

function normalizeAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}
