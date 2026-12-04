import { Game } from './game/Game.js';

const canvas = document.querySelector('#game-canvas');
const levelList = document.querySelector('#level-list');

if (!(canvas instanceof HTMLCanvasElement) || !(levelList instanceof HTMLElement)) {
  throw new Error('The game canvas or level list is missing from the page.');
}

const game = new Game(canvas, levelList);
game.start();
