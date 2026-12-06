export const MIRROR_LEVEL_INDEX = 2;
export const WIND_MIRROR_LEVEL_INDEX = 1;
export const MIRROR_ARRAY_LEVEL_INDEX = 3;
export const MIRROR_PANEL = { x: 520, y: 318 };
export const MIRROR_SWITCH = { x: 499, y: 348, width: 42, height: 24 };
export const ALIGNMENT_MIRRORS = [
  { x: 260, y: 246, switch: { x: 239, y: 274, width: 42, height: 24 }, targetStep: 1 },
  { x: 430, y: 282, switch: { x: 409, y: 310, width: 42, height: 24 }, targetStep: 3 },
  { x: 586, y: 244, switch: { x: 565, y: 272, width: 42, height: 24 }, targetStep: 5 }
];
export const FINALE_MIRRORS = [
  { x: 224, y: 246, switch: { x: 203, y: 274, width: 42, height: 24 }, targetStep: 1 },
  { x: 374, y: 282, switch: { x: 353, y: 310, width: 42, height: 24 }, targetStep: 3 },
  { x: 524, y: 246, switch: { x: 503, y: 274, width: 42, height: 24 }, targetStep: 5 },
  { x: 674, y: 282, switch: { x: 653, y: 310, width: 42, height: 24 }, targetStep: 7 }
];
const MIRROR_LEVELS = [WIND_MIRROR_LEVEL_INDEX, MIRROR_LEVEL_INDEX];

const ROTATION_STEP = Math.PI / 4;
const ROTATION_DURATION = 0.28;
const EPSILON = 1e-8;

export class MirrorSystem {
  constructor() {
    this.onPanelToggle = null;
  }

  update(deltaTime, state, controls = {}) {
    if (state.levelIndex === MIRROR_ARRAY_LEVEL_INDEX || state.levelIndex === 4) {
      this.updateArray(deltaTime, state, controls);
      return;
    }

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
    if (controls.mirrorToggle || clickedSwitch) this.toggle(panel, 0);

    this.advance(panel, deltaTime);
    state.mirrorAngle = panel.angle;
    state.mirrorAngleStep = panel.angleStep;
  }

  updateArray(deltaTime, state, controls) {
    const mirrorConfigs = state.levelIndex === 4 ? FINALE_MIRRORS : ALIGNMENT_MIRRORS;
    const pointer = controls.pointer;
    const toggles = controls.mirrorToggles || [];
    state.alignmentMirrors.forEach((panel, index) => {
      const bounds = mirrorConfigs[index].switch;
      const clickedSwitch = pointer?.pressed
        && pointer.x >= bounds.x
        && pointer.x <= bounds.x + bounds.width
        && pointer.y >= bounds.y
        && pointer.y <= bounds.y + bounds.height;
      if (toggles[index] || clickedSwitch) this.toggle(panel, index);
      this.advance(panel, deltaTime);
    });

    const alignments = state.alignmentMirrors.map((panel, index) => (
      Math.max(0, Math.cos(
        panel.angle - mirrorConfigs[index].targetStep * ROTATION_STEP
      ))
    ));
    state.mirrorWindAlignment = alignments.reduce((product, value) => product * value, 1);
    state.mirrorConfigurationComplete = state.alignmentMirrors.every((panel, index) => (
      panel.angleStep === mirrorConfigs[index].targetStep
      && !panel.animating
      && panel.queuedSteps === 0
    ));
    if (!state.levelFailed
      && state.mirrorConfigurationComplete
      && state.deliveredWaterParcels >= state.requiredWaterParcels) {
      state.levelComplete = true;
      if (state.levelIndex === 4) state.campaignVictory = true;
    }
    state.mirrorAngle = state.alignmentMirrors[0]?.angle ?? 0;
    state.mirrorAngleStep = state.alignmentMirrors[0]?.angleStep ?? 0;
  }

  toggle(panel, panelIndex = 0) {
    panel.angleStep = (panel.angleStep + 1) % 8;
    panel.queuedSteps += 1;
    this.onPanelToggle?.(panelIndex);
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
