export class GameState {
  constructor() {
    this.canvas = { width: 960, height: 600 };
    this.levelIndex = 0;
    this.elapsedTime = 0;
    this.crankAngle = -Math.PI / 4;
    this.crankRotation = -Math.PI / 4;
    this.crankAngularVelocity = 0;
    this.crankAngularAcceleration = 0;
    this.crankInputTorque = 0;
    this.screwAngle = -3 * Math.PI / 8;
    this.screwAngularVelocity = 0;
    this.screwAngularAcceleration = 0;
    this.screwPumpActive = false;
    this.screwPumpFlowRate = 0;
    this.screwPumpLoadTorque = 0.14;
    this.screwPumpAccumulator = 0;
    this.pumpStalled = false;
    this.pumpStallWarning = false;
    this.pumpStallArmed = false;
    this.pumpStallTimer = 0;
    this.pumpStallRisk = 0;
    this.pumpRecoveryTimer = 0;
    this.deliveredWaterParcels = 0;
    this.requiredWaterParcels = 0;
    this.waterCollectionZones = [];
    this.cisternWaterLevels = [];
    this.parcelsPerCistern = [];
    this.deliveredParcelsByCistern = [];
    this.nextCollectionZoneIndex = 0;
    this.levelComplete = false;
    this.campaignVictory = false;
    this.levelFailed = false;
    this.levelTimeLimit = 0;
    this.levelTimeRemaining = 0;
    this.mechanicalResistance = 0;
    this.tutorialStep = 0;
    this.waterParcels = [];
    this.waterDeliveryEffects = [];
    this.nextWaterParcelId = 1;
    this.lowerWaterLevel = 0.82;
    this.upperWaterLevel = 0.2;
    this.windWheelAngle = -5 * Math.PI / 16;
    this.windWheelAngularVelocity = 0;
    this.windWheelAngularAcceleration = 0;
    this.windTorque = 0;
    this.windResistanceTorque = 0;
    this.windDirection = 0;
    this.windGustState = 'calm';
    this.windGustPhase = 0;
    this.windLull = false;
    this.windMechanicalAssist = 0;
    this.windWarning = null;
    this.windWarningSeconds = 0;
    this.windFavorable = true;
    this.pinionAngle = 3 * Math.PI / 7;
    this.paused = false;
    this.collisionDebug = false;
    this.bodies = [];
    this.waterLevel = 0;
    this.mirrorAngle = 0;
    this.mirrorAngleStep = 0;
    this.mirrorWindAlignment = 1;
    this.alignmentMirrors = [];
    this.mirrorConfigurationComplete = false;
    this.secondaryPumpActive = false;
    this.secondaryPumpWarning = false;
    this.secondaryPumpWindowRemaining = 0;
    this.secondaryPumpPhase = 0;
    this.mirrorPanelsByLevel = Array.from({ length: 5 }, () => ({
      angleStep: 0,
      angle: 0,
      animationStartAngle: 0,
      targetAngle: 0,
      animationElapsed: 0,
      queuedSteps: 0,
      animating: false
    }));
    this.windStrength = 0;
    this.pointer = { x: 0, y: 0, down: false, pressed: false };
  }
}
