import assert from 'node:assert/strict';
import test from 'node:test';
import { GamePresentation } from './GamePresentation.js';

test('screen changes move keyboard focus to a visible control', () => {
  let focused = '';
  const actionButton = { focus: () => { focused = 'action'; } };
  const pauseButton = {
    focus: () => { focused = 'pause'; },
    setAttribute() {},
    textContent: ''
  };
  const panels = [{
    dataset: { screen: 'pause' },
    hidden: true,
    querySelector: () => actionButton
  }];
  const presentation = Object.create(GamePresentation.prototype);
  presentation.root = {
    hidden: true,
    querySelectorAll: () => panels
  };
  presentation.state = { paused: true };
  presentation.pauseButton = pauseButton;

  presentation.show('pause');
  assert.equal(focused, 'action');
  assert.equal(panels[0].hidden, false);

  presentation.show(null);
  assert.equal(focused, 'pause');
});
