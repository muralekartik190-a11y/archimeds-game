const LEVEL_WIND = [0.12, 0.22, 0.1, 0.94, 0.3];
const MAX_WIND_TORQUE = 4.2;

export class WindSystem {
  update(_deltaTime, state) {
    const levelWind = LEVEL_WIND[state.levelIndex] ?? LEVEL_WIND[0];
    const gust = 0.78 + 0.22 * (0.5 + 0.5 * Math.sin(state.elapsedTime * 1.4));
    state.windStrength = levelWind * gust;
    state.windTorque = state.windStrength * MAX_WIND_TORQUE;
  }
}
