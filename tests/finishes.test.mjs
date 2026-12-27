import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../js/finishes.js', import.meta.url), 'utf8');
const key = 'b4-finish1';
const defaults = { f1: 'ecru-grey', f2: 'mistry-canterbury', f3: 'onyx-silver' };

class TextureLoader {
  load() {}
}

class Material {
  color = { set(v) { this.v = v; return this; } };
  normalScale = { set() {} };
  userData = {};
}

const THREE = {
  TextureLoader,
  MeshStandardMaterial: Material,
  MeshPhysicalMaterial: Material,
  RepeatWrapping: 1000,
  SRGBColorSpace: 'srgb',
};

function setup(saved) {
  const storage = new Map();
  if (saved !== undefined) storage.set(key, saved);
  const localStorage = {
    getItem: (name) => storage.get(name) ?? null,
    setItem: (name, value) => storage.set(name, String(value)),
    removeItem: (name) => storage.delete(name),
  };
  function load() {
    const window = { THREE };
    runInNewContext(source, { window, localStorage }, { filename: 'js/finishes.js' });
    return window.B4F;
  }
  return { finishes: load(), load, localStorage };
}

function checkDefaults(finishes) {
  for (const [id, kitchen] of Object.entries(defaults)) {
    assert.equal(finishes.get(id).kitchen, kitchen, id);
  }
}

test('the finishes catalog contains exactly the approved woods and kitchen pairs', () => {
  const { finishes } = setup();
  assert.deepEqual(Object.keys(finishes.WOODS).sort(), ['canterbury', 'grey', 'silver']);
  const pairs = Object.fromEntries(Object.entries(finishes.KITCHENS)
    .map(([id, { glass, wood }]) => [id, [glass, wood]]));
  assert.deepEqual(pairs, {
    'ecru-grey': ['ecru', 'grey'],
    'mistry-canterbury': ['mistry', 'canterbury'],
    'onyx-silver': ['onyx', 'silver'],
  });
});

test('each residential floor starts with the specified kitchen', () => {
  checkDefaults(setup().finishes);
});

test('set persists a finish and get returns it after reloading', () => {
  const { finishes, load, localStorage } = setup();
  const patch = { kitchen: 'onyx-silver', oakNW: 'canterbury' };
  finishes.set('f1', patch);
  assert.deepEqual(JSON.parse(localStorage.getItem(key)), { f1: patch });
  for (const api of [finishes, load()]) {
    assert.equal(api.get('f1').kitchen, patch.kitchen);
    assert.equal(api.get('f1').oakNW, patch.oakNW);
  }
});

test('unknown finish values are ignored', () => {
  const { finishes } = setup();
  finishes.set('f1', { kitchen: 'onyx-silver', oak: 'canterbury' });
  const before = { ...finishes.get('f1') };
  finishes.set('f1', { kitchen: 'unknown-kitchen', oak: 'unknown-wood', paint: 'grey' });
  assert.deepEqual({ ...finishes.get('f1') }, before);
});

test('corrupted localStorage JSON falls back to defaults', () => {
  assert.doesNotThrow(() => checkDefaults(setup('{broken').finishes));
});

test("set('all') changes only f1 through f3", () => {
  const { finishes, localStorage } = setup();
  const before = ['g', 't'].map((id) => ({ ...finishes.get(id) }));
  const patch = { kitchen: 'ecru-grey', oak: 'grey' };
  finishes.set('all', patch);
  assert.deepEqual(JSON.parse(localStorage.getItem(key)), { f1: patch, f2: patch, f3: patch });
  for (const id of Object.keys(defaults)) {
    assert.equal(finishes.get(id).kitchen, patch.kitchen);
    assert.equal(finishes.get(id).oak, patch.oak);
  }
  assert.deepEqual(['g', 't'].map((id) => ({ ...finishes.get(id) })), before);
});

test('reset restores defaults in memory and in storage', () => {
  const { finishes, load } = setup();
  const before = Object.keys(defaults).map((id) => ({ ...finishes.get(id) }));
  finishes.set('all', { kitchen: 'onyx-silver', oak: 'silver' });
  finishes.reset();
  for (const api of [finishes, load()]) {
    assert.deepEqual(Object.keys(defaults).map((id) => ({ ...api.get(id) })), before);
  }
});

test('every wood color and normal texture exists', () => {
  const { finishes } = setup();
  for (const [wood, { c, n }] of Object.entries(finishes.WOODS)) {
    for (const texture of [c, n]) {
      const url = new URL('../assets/tex/' + texture, import.meta.url);
      assert.ok(statSync(url, { throwIfNoEntry: false })?.isFile(), wood + ' is missing ' + texture);
    }
  }
});
