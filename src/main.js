import { Game } from './game/Game.js';

const canvas = document.querySelector('#game-canvas');
const levelList = document.querySelector('#level-list');
const gameStatus = document.querySelector('#game-status');

if (!(canvas instanceof HTMLCanvasElement)
  || !(levelList instanceof HTMLElement)
  || !(gameStatus instanceof HTMLElement)) {
  throw new Error('The game canvas, level list, or status message is missing from the page.');
}

const game = new Game(canvas, levelList, gameStatus);
game.start();
