import { GameState } from './GameState.js';
import { InputManager } from './InputManager.js';
import { PhysicsEngine } from './systems/PhysicsEngine.js';
import { CrankSystem } from './systems/CrankSystem.js';
import { ScrewPump } from './systems/ScrewPump.js';
import { WaterSystem } from './systems/WaterSystem.js';
import { MirrorSystem } from './systems/MirrorSystem.js';
import { WindSystem } from './systems/WindSystem.js';
import { CollisionSystem } from './systems/CollisionSystem.js';
import { LevelManager } from './systems/LevelManager.js';
import { HUD } from './systems/HUD.js';
import { Renderer } from './systems/Renderer.js';
import { AudioSystem } from './systems/AudioSystem.js';
import { GamePresentation } from './GamePresentation.js';

const MAX_WATER_STEP = 1 / 120;

export class Game {
  constructor(canvas, levelList, statusElement) {
    this.canvas = canvas;
    this.state = new GameState();
    this.input = new InputManager(canvas);
    this.physics = new PhysicsEngine();
    this.crank = new CrankSystem();
    this.screwPump = new ScrewPump();
    this.water = new WaterSystem();
    this.mirror = new MirrorSystem();
    this.wind = new WindSystem();
    this.collisions = new CollisionSystem();
    this.levels = new LevelManager(levelList, this.state);
    this.collisions.onParcelDelivered = (targetCisternIndex) => this.levels.recordParcelDelivery(targetCisternIndex);
    this.mirror.onPanelToggle = (panelIndex) => this.levels.recordMirrorToggle(panelIndex);
    this.hud = new HUD(this.state, statusElement, document.querySelector('#game-hud'), this.levels);
    this.renderer = new Renderer(canvas, this.state, this.levels, this.collisions);
    this.audio = new AudioSystem();
    this.presentation = null;
    this.input.onUserGesture = () => this.audio.enable();
    this.lastFrameTime = 0;
    this.animationFrame = 0;
    this.running = false;
    this.frame = this.frame.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.input.attach();
    this.levels.initialize();
    this.presentation = new GamePresentation(document.querySelector('#game-overlay'), this.state, this.levels, this.audio);
    this.levels.onLevelSelected = () => {
      this.audio.enable();
      this.presentation.begin();
    };
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.animationFrame = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.animationFrame);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.input.detach();
  }

  handleVisibilityChange() {
    if (document.hidden && !this.state.paused) {
      this.presentation?.handlePauseToggle();
    }
  }

  frame(timestamp) {
    if (!this.running) return;
    const deltaTime = this.lastFrameTime === 0
      ? 0
      : Math.min((timestamp - this.lastFrameTime) / 1000, 0.1);
    this.lastFrameTime = timestamp;

    const controls = this.input.readFrame();
    if (controls.pauseToggle) this.presentation?.handlePauseToggle();
    if (!this.state.paused) this.state.elapsedTime += deltaTime;
    if (this.state.paused) {
      this.renderer.render();
      this.animationFrame = requestAnimationFrame(this.frame);
      return;
    }
    this.levels.handleInput(controls);
    this.update(deltaTime, controls);
    this.presentation?.update();
    this.renderer.render();
    this.animationFrame = requestAnimationFrame(this.frame);
  }

  update(deltaTime, controls) {
    this.levels.update(deltaTime);
    if (controls.collisionDebugToggle) {
      this.state.collisionDebug = !this.state.collisionDebug;
    }
    this.crank.update(deltaTime, controls, this.state);
    const previousCrankAngle = this.state.crankAngle;
    const previousScrewAngle = this.state.screwAngle;
    this.mirror.update(deltaTime, this.state, controls);
    this.wind.update(deltaTime, this.state);
    this.physics.update(deltaTime, this.state);
    const nextCrankAngle = this.state.crankAngle;
    const nextScrewAngle = this.state.screwAngle;
    this.screwPump.update(deltaTime, this.state);
    this.collisions.beginFrame();
    if (deltaTime > 0) {
      const stepCount = Math.ceil(deltaTime / MAX_WATER_STEP);
      const step = deltaTime / stepCount;
      for (let i = 0; i < stepCount; i++) {
        const progress = (i + 1) / stepCount;
        this.state.crankAngle = interpolateAngle(previousCrankAngle, nextCrankAngle, progress);
        this.state.screwAngle = interpolateAngle(previousScrewAngle, nextScrewAngle, progress);
        this.water.update(step, this.state);
        this.collisions.update(step, this.state);
      }
      this.state.crankAngle = nextCrankAngle;
      this.state.screwAngle = nextScrewAngle;
    }
    this.hud.update(deltaTime, this.state);
    this.audio.update(this.state);
  }
}

function interpolateAngle(start, end, progress) {
  const delta = Math.atan2(Math.sin(end - start), Math.cos(end - start));
  const angle = start + delta * progress;
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
