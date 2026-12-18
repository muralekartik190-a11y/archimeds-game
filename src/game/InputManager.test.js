import assert from 'node:assert/strict';
import test from 'node:test';
import { InputManager } from './InputManager.js';

function createInput() {
  const canvas = { width: 960, height: 600 };
  return new InputManager(canvas);
}

test('keyboard controls produce crank direction, mirror inputs, and one-shot level selection', () => {
  const input = createInput();
  input.keysDown.add('d');
  input.pressedKeys.add('3');
  input.pressedKeys.add('m');
  input.pressedKeys.add('k');
  const controls = input.readFrame();
  assert.equal(controls.crankDirection, 1);
  assert.equal(controls.levelSelection, 2);
  assert.equal(controls.mirrorToggle, true);
  assert.deepEqual(controls.mirrorToggles, [false, true, false, false]);
  assert.equal(input.readFrame().levelSelection, undefined);
});

test('held keys do not repeatedly retrigger one-shot actions until released', () => {
  const input = createInput();
  const event = { key: '2', preventDefault() {} };
  input.handleKeyDown(event);
  assert.equal(input.readFrame().levelSelection, 1);
  input.handleKeyDown(event);
  assert.equal(input.readFrame().levelSelection, undefined);
  input.handleKeyUp(event);
  input.handleKeyDown(event);
  assert.equal(input.readFrame().levelSelection, 1);
});

test('game keyboard controls do not intercept editable controls', () => {
  const input = createInput();
  let prevented = false;
  input.handleKeyDown({
    key: 'ArrowRight',
    target: { matches: (selector) => selector.includes('input') },
    preventDefault() { prevented = true; }
  });

  assert.equal(prevented, false);
  assert.equal(input.readFrame().crankDirection, 0);
});

test('window blur releases held keys and cancels crank dragging', () => {
  const input = createInput();
  input.keysDown.add('d');
  input.pressedKeys.add('m');
  input.pointer.down = true;
  input.pointer.crankDragging = true;
  input.crankDragDelta = 1;

  input.handleWindowBlur();

  assert.equal(input.readFrame().crankDirection, 0);
  assert.equal(input.readFrame().mirrorToggle, false);
  assert.equal(input.pointer.down, false);
  assert.equal(input.pointer.crankDragging, false);
  assert.equal(input.crankDragDelta, 0);
});

test('pointer coordinates scale to the internal canvas and detect the crank handle', () => {
  const input = createInput();
  input.canvas.getBoundingClientRect = () => ({ left: 100, top: 50, width: 480, height: 300 });
  input.canvas.setPointerCapture = () => {};
  input.handlePointerDown({ button: 0, clientX: 246, clientY: 197.5, pointerId: 1 });
  const controls = input.readFrame();
  assert.equal(controls.pointer.x, 292);
  assert.equal(controls.pointer.y, 295);
  assert.equal(controls.pointer.crankDragging, true);
  assert.equal(controls.pointer.pressed, true);
});

test('pointer input ignores a canvas with no measurable display area', () => {
  const input = createInput();
  input.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 });
  input.handlePointerDown({ button: 0, clientX: 10, clientY: 10, pointerId: 1 });

  assert.equal(input.pointer.down, false);
  assert.equal(input.pointer.pressed, false);
  assert.equal(Number.isFinite(input.pointer.x), true);
  assert.equal(Number.isFinite(input.pointer.y), true);
});

test('pointer cancellation releases a touch-driven crank drag', () => {
  const input = createInput();
  input.pointer.down = true;
  input.pointer.crankDragging = true;

  input.handlePointerCancel();

  assert.equal(input.pointer.down, false);
  assert.equal(input.pointer.crankDragging, false);
});
