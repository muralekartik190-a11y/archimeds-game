const LEVELS = [
  { title: 'The First Lift', subtitle: 'A mechanical tutorial', scene: 'lift', color: '#b58e63', requiredWaterParcels: 1 },
  { title: 'A Thirsty Garden', subtitle: 'A wind-momentum challenge', scene: 'garden', color: '#83a398', requiredWaterParcels: 3, timeLimit: 75 },
  { title: 'Sun in a Dish', subtitle: 'A multi-parcel water challenge', scene: 'mirror', color: '#d3a66d', requiredWaterParcels: 5, parcelsPerCistern: [3, 2] },
  { title: 'The Patient Wind', subtitle: 'A sail study', scene: 'wind', color: '#9eafba', requiredWaterParcels: 6, timeLimit: 120, parcelsPerCistern: [3, 3] },
  { title: 'The Great Exchange', subtitle: 'A high-pressure finale', scene: 'exchange', color: '#bf8971', requiredWaterParcels: 8, timeLimit: 150, parcelsPerCistern: [4, 4] }
];

export class LevelManager {
  constructor(levelList, state) {
    this.levelList = levelList;
    this.state = state;
    this.buttons = [];
  }

  initialize() {
    this.levelList.replaceChildren();
    this.buttons = LEVELS.map((level, index) => {
      const button = document.createElement('button');
      button.className = 'level-button';
      button.type = 'button';
      button.setAttribute('aria-label', `Select level ${index + 1}: ${level.title}`);
      button.innerHTML = `<span class="level-number">0${index + 1}</span><span class="level-title">${level.title}</span><span class="level-arrow" aria-hidden="true">↗</span>`;
      button.addEventListener('click', () => this.select(index));
      this.levelList.append(button);
      return button;
    });
    this.select(this.state.levelIndex);
  }

  getCurrentLevel() {
    return LEVELS[this.state.levelIndex];
  }

  getLevels() {
    return LEVELS;
  }

  select(index) {
    if (!Number.isInteger(index) || index < 0 || index >= LEVELS.length) return;
    this.state.levelIndex = index;
    this.state.elapsedTime = 0;
    this.state.levelTimeLimit = LEVELS[index].timeLimit ?? 0;
    this.state.levelTimeRemaining = this.state.levelTimeLimit;
    this.state.levelFailed = false;
    this.state.campaignVictory = false;
    this.state.mechanicalResistance = 0;
    this.state.mirrorWindAlignment = 1;
    this.state.crankAngle = -Math.PI / 4;
    this.state.crankRotation = -Math.PI / 4;
    this.state.crankAngularVelocity = 0;
    this.state.crankAngularAcceleration = 0;
    this.state.crankInputTorque = 0;
    this.state.screwAngularVelocity = 0;
    this.state.screwAngularAcceleration = 0;
    this.state.screwPumpActive = false;
    this.state.screwPumpFlowRate = 0;
    this.state.screwPumpLoadTorque = 0.14;
    this.state.screwPumpAccumulator = 0;
    this.state.pumpStalled = false;
    this.state.pumpStallWarning = false;
    this.state.pumpStallArmed = false;
    this.state.pumpStallTimer = 0;
    this.state.pumpStallRisk = 0;
    this.state.pumpRecoveryTimer = 0;
    this.state.deliveredWaterParcels = 0;
    this.state.requiredWaterParcels = LEVELS[index].requiredWaterParcels ?? 0;
    this.state.waterCollectionZones = index === 2
      ? [{ label: 'A', waterLevel: 0.82 }, { label: 'B', waterLevel: 0.82 }]
      : index === 3
        ? [{ label: 'A', waterLevel: 0.88 }, { label: 'B', waterLevel: 0.88 }]
        : index === 4
          ? [{ label: 'A', waterLevel: 0.94 }, { label: 'B', waterLevel: 0.94 }]
        : [];
    this.state.cisternWaterLevels = index === 2
      ? [0.1, 0.3]
      : index === 3
        ? [0.1, 0.1]
        : index === 4
          ? [0.08, 0.08]
        : [];
    this.state.parcelsPerCistern = LEVELS[index].parcelsPerCistern ?? [];
    this.state.deliveredParcelsByCistern = index >= 2 && index <= 4 ? [0, 0] : [];
    this.state.alignmentMirrors = index === 3
      ? createMirrorPanels(3)
      : index === 4
        ? createMirrorPanels(4)
        : [];
    this.state.secondaryPumpActive = false;
    this.state.secondaryPumpWarning = false;
    this.state.secondaryPumpWindowRemaining = 0;
    this.state.secondaryPumpPhase = 0;
    this.state.mirrorConfigurationComplete = false;
    this.state.nextCollectionZoneIndex = 0;
    this.state.levelComplete = false;
    this.state.tutorialStep = 0;
    this.state.waterParcels = [];
    this.state.nextWaterParcelId = 1;
    this.state.lowerWaterLevel = 0.82;
    this.state.upperWaterLevel = index >= 2 && index <= 4
      ? this.state.cisternWaterLevels.reduce((sum, level) => sum + level, 0)
      : 0.2;
    this.state.windWheelAngularVelocity = 0;
    this.state.windWheelAngularAcceleration = 0;
    this.state.screwAngle = -3 * Math.PI / 8;
    this.state.windWheelAngle = -5 * Math.PI / 16;
    this.state.pinionAngle = 3 * Math.PI / 7;
    this.refresh();
  }

  handleInput(controls) {
    if (controls.levelSelection !== undefined) this.select(controls.levelSelection);
    const { pointer } = controls;
    if (!pointer.pressed) return;
    const index = Math.floor((pointer.x - 56) / 174);
    if (pointer.y >= 542 && pointer.y <= 576) this.select(index);
  }

  update(deltaTime) {
    if (this.state.levelTimeLimit <= 0
      || this.state.levelComplete
      || this.state.levelFailed
      || deltaTime <= 0) {
      return;
    }

    this.state.levelTimeRemaining = Math.max(0, this.state.levelTimeRemaining - deltaTime);
    if (this.state.levelTimeRemaining === 0) this.state.levelFailed = true;
  }

  refresh() {
    this.buttons.forEach((button, index) => {
      if (index === this.state.levelIndex) {
        button.setAttribute('aria-current', 'true');
      } else {
        button.removeAttribute('aria-current');
      }
    });
  }
}

function createMirrorPanels(count) {
  return Array.from({ length: count }, () => ({
    angleStep: 0,
    angle: 0,
    animationStartAngle: 0,
    targetAngle: 0,
    animationElapsed: 0,
    queuedSteps: 0,
    animating: false
  }));
}
