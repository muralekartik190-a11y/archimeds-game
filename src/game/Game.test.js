import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from './Game.js';

test('hiding the page pauses an active study without resuming it on return', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  let pauseRequests = 0;
  const game = Object.create(Game.prototype);
  game.state = { paused: false };
  game.presentation = { handlePauseToggle: () => { pauseRequests += 1; } };
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { hidden: true }
  });

  try {
    game.handleVisibilityChange();
    assert.equal(pauseRequests, 1);
    game.state.paused = true;
    document.hidden = false;
    game.handleVisibilityChange();
    assert.equal(pauseRequests, 1);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
  }
});
