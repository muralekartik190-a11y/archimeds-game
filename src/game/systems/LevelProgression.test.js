import assert from 'node:assert/strict';
import test from 'node:test';
import { GameState } from '../GameState.js';
import { LevelManager } from './LevelManager.js';

function withStorage(run) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key)
    }
  });
  try { run(values); } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
}

test('campaign begins with only Level 1 unlocked and rejects locked selection', () => {
  withStorage((values) => {
    values.clear();
    const state = new GameState();
    const levels = new LevelManager(null, state);
    assert.equal(levels.unlockedLevels, 1);
    assert.equal(levels.select(1), false);
    assert.equal(levels.select(4), false);
    assert.equal(state.levelIndex, 0);
  });
});

test('malformed saved progress is rejected', () => {
  withStorage((values) => {
    values.set('momentum-crank-archimedes-progress-v1', '5junk');
    assert.equal(new LevelManager(null, new GameState()).unlockedLevels, 1);
    values.set('momentum-crank-archimedes-progress-v1', '6');
    assert.equal(new LevelManager(null, new GameState()).unlockedLevels, 1);
  });
});

test('only a valid active-level completion unlocks and persists the next study', () => {
  withStorage((values) => {
    values.clear();
    const state = new GameState();
    const levels = new LevelManager(null, state);
    levels.select(0);
    state.levelComplete = true;
    state.deliveredWaterParcels = 1;
    levels.recordParcelDelivery(0);
    assert.equal(levels.recordValidatedCompletion(), true);
    assert.equal(levels.isUnlocked(1), true);
    assert.equal(levels.isUnlocked(2), false);
    assert.equal(values.get('momentum-crank-archimedes-progress-v1'), '2');

    const reloaded = new LevelManager(null, new GameState());
    assert.equal(reloaded.isUnlocked(1), true);
    assert.equal(reloaded.isUnlocked(2), false);
  });
});

test('losses, wrong active levels, and incomplete objectives never unlock progress', () => {
  withStorage((values) => {
    values.clear();
    const state = new GameState();
    const levels = new LevelManager(null, state);
    levels.select(0);
    state.levelComplete = true;
    state.deliveredWaterParcels = 1;
    levels.recordParcelDelivery(0);
    state.levelFailed = true;
    assert.equal(levels.recordValidatedCompletion(), false);
    assert.equal(levels.unlockedLevels, 1);
    state.levelFailed = false;
    state.deliveredWaterParcels = 0;
    assert.equal(levels.recordValidatedCompletion(), false);
    state.deliveredWaterParcels = 1;
    state.levelIndex = 1;
    assert.equal(levels.recordValidatedCompletion(), false);
    assert.equal(values.has('momentum-crank-archimedes-progress-v1'), false);
  });
});

test('changing visible delivery totals without delivered-parcel events cannot unlock a study', () => {
  withStorage((values) => {
    values.clear();
    const state = new GameState();
    const levels = new LevelManager(null, state);
    levels.select(0);
    state.levelComplete = true;
    state.deliveredWaterParcels = 1;
    assert.equal(levels.recordValidatedCompletion(), false);
    assert.equal(levels.unlockedLevels, 1);
  });
});

test('Level 2 requires the mirror to reach its target through a real toggle', () => {
  withStorage((values) => {
    values.clear();
    values.set('momentum-crank-archimedes-progress-v1', '2');
    const state = new GameState();
    const levels = new LevelManager(null, state);
    levels.select(1);
    state.levelComplete = true;
    state.deliveredWaterParcels = 3;
    for (let i = 0; i < 3; i += 1) levels.recordParcelDelivery(0);
    state.mirrorAngleStep = 1;
    state.mirrorAngle = Math.PI / 4;
    state.mirrorPanelsByLevel[1].angle = Math.PI / 4;
    state.mirrorPanelsByLevel[1].angleStep = 1;
    assert.equal(levels.recordValidatedCompletion(), false);
    levels.recordMirrorToggle(0);
    assert.equal(levels.recordValidatedCompletion(), true);
  });
});

test('split cistern targets and mirror alignment are part of completion validation', () => {
  withStorage((values) => {
    values.clear();
    values.set('momentum-crank-archimedes-progress-v1', '4');
    const state = new GameState();
    const levels = new LevelManager(null, state);
    levels.select(2);
    state.levelComplete = true;
    state.deliveredWaterParcels = 5;
    state.deliveredParcelsByCistern = [3, 1];
    for (let i = 0; i < 3; i += 1) levels.recordParcelDelivery(0);
    for (let i = 0; i < 1; i += 1) levels.recordParcelDelivery(1);
    assert.equal(levels.recordValidatedCompletion(), false);
    state.deliveredParcelsByCistern = [3, 2];
    levels.recordParcelDelivery(1);
    assert.equal(levels.recordValidatedCompletion(), true);

    levels.select(3);
    state.levelComplete = true;
    state.deliveredWaterParcels = 6;
    state.deliveredParcelsByCistern = [3, 3];
    for (let i = 0; i < 3; i += 1) levels.recordParcelDelivery(0);
    for (let i = 0; i < 3; i += 1) levels.recordParcelDelivery(1);
    for (let panel = 0; panel < 3; panel += 1) {
      const target = [1, 3, 5][panel];
      for (let step = 0; step < target; step += 1) levels.recordMirrorToggle(panel);
      state.alignmentMirrors[panel].angleStep = target;
      state.alignmentMirrors[panel].angle = target * Math.PI / 4;
    }
    assert.equal(levels.recordValidatedCompletion(), false);
    state.mirrorConfigurationComplete = true;
    assert.equal(levels.recordValidatedCompletion(), true);
  });
});

test('progress reset relocks Levels 2–5', () => {
  withStorage((values) => {
    values.clear();
    values.set('momentum-crank-archimedes-progress-v1', '5');
    const levels = new LevelManager(null, new GameState());
    assert.equal(levels.unlockedLevels, 5);
    levels.resetProgress();
    assert.equal(levels.unlockedLevels, 1);
    assert.equal(levels.state.levelIndex, 0);
    assert.equal(values.has('momentum-crank-archimedes-progress-v1'), false);
  });
});

test('restarting an unlocked level keeps previously earned campaign progress', () => {
  withStorage((values) => {
    values.clear();
    values.set('momentum-crank-archimedes-progress-v1', '4');
    const levels = new LevelManager(null, new GameState());
    assert.equal(levels.select(2), true);
    levels.state.levelFailed = true;
    assert.equal(levels.retryCurrentLevel(), true);
    assert.equal(levels.unlockedLevels, 4);
    assert.equal(levels.isUnlocked(1), true);
    assert.equal(levels.isUnlocked(2), true);
    assert.equal(levels.isUnlocked(3), true);
  });
});
