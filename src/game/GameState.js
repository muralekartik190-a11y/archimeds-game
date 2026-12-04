export class GameState {
  constructor() {
    this.canvas = { width: 960, height: 600 };
    this.levelIndex = 0;
    this.elapsedTime = 0;
    this.crankAngle = -Math.PI / 4;
    this.crankAngularVelocity = 0;
    this.crankAngularAcceleration = 0;
    this.paused = false;
    this.bodies = [];
    this.waterLevel = 0;
    this.mirrorAngle = 0;
    this.windStrength = 0;
    this.pointer = { x: 0, y: 0, down: false, pressed: false };
  }
}
