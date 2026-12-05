import assert from 'node:assert/strict';
import test from 'node:test';
import { GameState } from '../GameState.js';
import { InputManager } from '../InputManager.js';
import { MIRROR_LEVEL_INDEX, MIRROR_SWITCH, MirrorSystem } from './MirrorSystem.js';

function createMirrorState() {
  const state = new GameState();
  state.levelIndex = MIRROR_LEVEL_INDEX;
  return state;
}

test('one switch toggle animates to exactly one 45-degree orientation', () => {
  const state = createMirrorState();
  const mirror = new MirrorSystem();

  mirror.update(0, state, { mirrorToggle: true });
  assert.equal(state.mirrorAngleStep, 1);
  mirror.update(0.14, state);
  assert.ok(state.mirrorAngle > 0 && state.mirrorAngle < Math.PI / 4);
  mirror.update(0.14, state);

  assert.equal(state.mirrorAngle, Math.PI / 4);
  assert.equal(state.mirrorPanelsByLevel[MIRROR_LEVEL_INDEX].queuedSteps, 0);
});

test('Level 2 mirror switch advances by exactly 45 degrees', () => {
  const state = new GameState();
  const mirror = new MirrorSystem();
  state.levelIndex = 1;
  const pointer = {
    pressed: true,
    x: MIRROR_SWITCH.x + MIRROR_SWITCH.width / 2,
    y: MIRROR_SWITCH.y + MIRROR_SWITCH.height / 2
  };

  mirror.update(0, state, { pointer });
  mirror.update(0.28, state);

  assert.equal(state.mirrorAngleStep, 1);
  assert.equal(state.mirrorAngle, Math.PI / 4);
});

test('rapid valid toggles queue one 45-degree movement each', () => {
  const state = createMirrorState();
  const mirror = new MirrorSystem();

  mirror.update(0, state, { mirrorToggle: true });
  mirror.update(0, state, { mirrorToggle: true });
  assert.equal(state.mirrorAngleStep, 2);
  mirror.update(0.56, state);

  assert.equal(state.mirrorAngle, Math.PI / 2);
  assert.equal(state.mirrorPanelsByLevel[MIRROR_LEVEL_INDEX].animating, false);
});

test('mouse switch hit area toggles once and mirror orientation persists per level', () => {
  const state = createMirrorState();
  const mirror = new MirrorSystem();
  const pointer = {
    pressed: true,
    x: MIRROR_SWITCH.x + MIRROR_SWITCH.width / 2,
    y: MIRROR_SWITCH.y + MIRROR_SWITCH.height / 2
  };
  mirror.update(0, state, { pointer });
  mirror.update(0.28, state, { pointer: { ...pointer, pressed: false } });

  state.levelIndex = 0;
  mirror.update(0, state, { mirrorToggle: true });
  state.levelIndex = MIRROR_LEVEL_INDEX;
  mirror.update(0, state);

  assert.equal(state.mirrorAngleStep, 1);
  assert.equal(state.mirrorAngle, Math.PI / 4);
});

test('held keyboard input does not repeat until the key is released', () => {
  const input = new InputManager({});
  const keyEvent = { key: 'm', preventDefault() {} };

  input.handleKeyDown(keyEvent);
  assert.equal(input.readFrame().mirrorToggle, true);
  input.handleKeyDown({ ...keyEvent, repeat: true });
  assert.equal(input.readFrame().mirrorToggle, false);
  input.handleKeyUp(keyEvent);
  input.handleKeyDown(keyEvent);
  assert.equal(input.readFrame().mirrorToggle, true);
});
