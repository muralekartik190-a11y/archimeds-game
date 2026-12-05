export class HUD {
  constructor(state, statusElement) {
    this.state = state;
    this.statusElement = statusElement;
    this.lastStatus = '';
  }

  update(_deltaTime, state) {
    if (state.levelIndex === 0) {
      if (state.levelComplete) {
        state.tutorialStep = 3;
      } else if (state.waterParcels.length > 0) {
        state.tutorialStep = Math.max(state.tutorialStep, 2);
      } else if (Math.abs(state.crankAngularVelocity) > 0.5) {
        state.tutorialStep = Math.max(state.tutorialStep, 1);
      }
    }

    if (!this.statusElement) return;
    const status = state.pumpStalled
      ? 'Pump stalled. Turn the crank steadily to restore rotation.'
      : state.pumpStallWarning
        ? 'Low momentum. Keep turning to prevent a pump stall.'
        : state.levelComplete
          ? 'Tutorial complete. One water parcel reached the upper cistern.'
          : state.levelIndex === 0
            ? [
              'Tutorial: Turn clockwise with D or drag the handle.',
              'Build momentum: steady rotation powers the screw.',
              'Keep turning: the screw carries water toward the cistern.',
              'Tutorial complete: the water parcel reached the cistern.'
            ][state.tutorialStep]
            : '';
    if (status !== this.lastStatus) {
      this.statusElement.textContent = status;
      this.lastStatus = status;
    }
  }
}
