export const MIRROR_LEVEL_INDEX = 2;
export const WIND_MIRROR_LEVEL_INDEX = 1;
export const MIRROR_PANEL = { x: 520, y: 318 };
export const MIRROR_SWITCH = { x: 499, y: 348, width: 42, height: 24 };
const MIRROR_LEVELS = [WIND_MIRROR_LEVEL_INDEX, MIRROR_LEVEL_INDEX];

const ROTATION_STEP = Math.PI / 4;
const ROTATION_DURATION = 0.28;
const EPSILON = 1e-8;

export class MirrorSystem {
  update(deltaTime, state, controls = {}) {
    const panel = state.mirrorPanelsByLevel[state.levelIndex];
    if (!MIRROR_LEVELS.includes(state.levelIndex)) {
      state.mirrorAngle = panel.angle;
      state.mirrorAngleStep = panel.angleStep;
      return;
    }

    const pointer = controls.pointer;
    const clickedSwitch = pointer?.pressed
      && pointer.x >= MIRROR_SWITCH.x
      && pointer.x <= MIRROR_SWITCH.x + MIRROR_SWITCH.width
      && pointer.y >= MIRROR_SWITCH.y
      && pointer.y <= MIRROR_SWITCH.y + MIRROR_SWITCH.height;
    if (controls.mirrorToggle || clickedSwitch) this.toggle(panel);

    this.advance(panel, deltaTime);
    state.mirrorAngle = panel.angle;
    state.mirrorAngleStep = panel.angleStep;
  }

  toggle(panel) {
    panel.angleStep = (panel.angleStep + 1) % 8;
    panel.queuedSteps += 1;
    if (!panel.animating) this.startNextStep(panel);
  }

  advance(panel, deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime <= 0) return;
    let remainingTime = deltaTime;

    while (panel.animating && remainingTime > 0) {
      const stepDuration = Math.min(
        remainingTime,
        ROTATION_DURATION - panel.animationElapsed
      );
      panel.animationElapsed += stepDuration;
      remainingTime -= stepDuration;

      const progress = Math.min(1, panel.animationElapsed / ROTATION_DURATION);
      const easedProgress = 1 - (1 - progress) ** 3;
      panel.angle = panel.animationStartAngle
        + (panel.targetAngle - panel.animationStartAngle) * easedProgress;

      if (panel.animationElapsed >= ROTATION_DURATION - EPSILON) {
        panel.angle = panel.targetAngle;
        panel.animating = false;
        if (panel.queuedSteps > 0) this.startNextStep(panel);
      }
    }
  }

  startNextStep(panel) {
    panel.queuedSteps -= 1;
    panel.animationStartAngle = panel.angle;
    panel.targetAngle = (Math.round(panel.angle / ROTATION_STEP) + 1) * ROTATION_STEP;
    panel.animationElapsed = 0;
    panel.animating = true;
  }
}
