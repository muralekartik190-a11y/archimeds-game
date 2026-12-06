import { LevelManager } from './LevelManager.js';

export function createUnlockedLevelManager(state) {
  const key = 'momentum-crank-archimedes-progress-v1';
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map([[key, '5']]);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (name) => values.get(name) ?? null,
      setItem: (name, value) => values.set(name, String(value)),
      removeItem: (name) => values.delete(name)
    }
  });
  try { return new LevelManager(null, state); } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
}
