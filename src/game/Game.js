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

export class Game {
  constructor(canvas, levelList) {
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
    this.hud = new HUD(this.state);
    this.renderer = new Renderer(canvas, this.state, this.levels);
    this.lastFrameTime = 0;
    this.animationFrame = 0;
    this.running = false;
    this.frame = this.frame.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.input.attach();
    this.levels.initialize();
    this.animationFrame = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.animationFrame);
    this.input.detach();
  }

  frame(timestamp) {
    if (!this.running) return;
    const deltaTime = this.lastFrameTime === 0
      ? 0
      : Math.min((timestamp - this.lastFrameTime) / 1000, 1 / 30);
    this.lastFrameTime = timestamp;

    this.state.elapsedTime += deltaTime;
    const controls = this.input.readFrame();
    this.levels.handleInput(controls);
    this.update(deltaTime, controls);
    this.renderer.render();
    this.animationFrame = requestAnimationFrame(this.frame);
  }

  update(deltaTime, controls) {
    this.crank.update(deltaTime, controls.crankDirection, this.state);
    this.physics.update(deltaTime, this.state);
    this.screwPump.update(deltaTime, this.state);
    this.water.update(deltaTime, this.state);
    this.mirror.update(deltaTime, this.state);
    this.wind.update(deltaTime, this.state);
    this.collisions.update(deltaTime, this.state);
    this.hud.update(deltaTime, this.state);
  }
}
