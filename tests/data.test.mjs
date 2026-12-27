import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../js/data.js', import.meta.url), 'utf8');
const window = {};
runInNewContext(source, { window }, { filename: 'js/data.js' });
const floors = window.FLOORS;
const residences = ['f1', 'f2', 'f3'];
const floorById = new Map(floors.map((floor) => [floor.id, floor]));
const solidTypes = new Set([
  'sofa', 'bed', 'dining', 'armchair', 'coffee', 'wardrobe', 'counter',
  'island', 'tall', 'tv', 'fridge', 'pouf',
]);
const boundaryTypes = new Set(['rodscreen', 'gate2', 'gatepillar']);
const epsilon = 1e-9;

const rectangle = ({ x, y, w, d }) => [x, y, x + w, y + d];
const describe = (item) => (item.design ?? item.t) + ' at (' + item.x + ', ' + item.y + ')';

test('required floors and unique, named rooms with footprints', () => {
  for (const id of ['g', ...residences, 't']) assert.ok(floorById.has(id), 'Missing floor ' + id);
  for (const floor of floors) {
    const ids = new Set();
    for (const room of floor.rooms) {
      assert.ok(room.id && room.name, floor.id + ' has a room missing its ID or name');
      assert.ok(room.r || room.poly, floor.id + '/' + room.id + ' has no footprint');
      assert.ok(!ids.has(room.id), floor.id + ' repeats room ID ' + room.id);
      ids.add(room.id);
    }
  }
});

for (const id of residences) {
  test(id + ' has one designed sofa, one designed dining set and two designed beds', () => {
    const items = floorById.get(id).furn;
    const problems = [];
    for (const [type, count] of [['sofa', 1], ['dining', 1], ['bed', 2]]) {
      const matches = items.filter((item) => item.t === type);
      if (matches.length !== count) problems.push('Expected ' + count + ' ' + type + ', found ' + matches.length);
      for (const item of matches) {
        if (typeof item.design !== 'string' || !item.design.trim()) {
          problems.push(describe(item) + ' has no design');
        }
      }
    }
    assert.deepEqual(problems, []);
  });

  test(id + ' has a kitchen-run counter', () => {
    assert.ok(floorById.get(id).furn.some((item) => item.t === 'counter' && item.design === 'kitchen-run'),
      'Missing a counter with design kitchen-run');
  });
}

for (const type of ['sofa', 'dining']) {
  test('the three residences use distinct ' + type + ' designs', () => {
    const designs = residences.map((id) => floorById.get(id).furn.find((item) => item.t === type)?.design);
    assert.ok(designs.every((design) => typeof design === 'string' && design.trim())
      && new Set(designs).size === 3, 'Found ' + JSON.stringify(designs));
  });
}

test('data excludes the dining-2 design and Elm references', () => {
  assert.doesNotMatch(source, /elm/i);
  for (const floor of floors) {
    assert.ok(!floor.furn.some((item) => item.design === 'dining-2'), floor.id + ' uses dining-2');
  }
});

test('all items fit inside their floor bounds', () => {
  const outside = [];
  for (const floor of floors) {
    for (const item of floor.furn) {
      const tolerance = (boundaryTypes.has(item.t) ? 0.5 : 0) + epsilon;
      const [left, top, right, bottom] = rectangle(item);
      if (!(left >= -tolerance && top >= -tolerance
          && right <= floor.w + tolerance && bottom <= floor.h + tolerance)) {
        outside.push(floor.id + ': ' + describe(item) + ' has bounds ' + [left, top, right, bottom].join(', '));
      }
    }
  }
  assert.deepEqual(outside, []);
});

test('solid furniture rectangles do not overlap by more than 0.05 m in both axes', () => {
  const overlaps = [];
  for (const floor of floors) {
    const items = floor.furn.filter(({ t, design }) =>
      solidTypes.has(t) && design !== 'sofa-2' && !/^dining(?:-|$)/.test(design));
    for (const [index, a] of items.entries()) {
      const [ax, ay, ar, ab] = rectangle(a);
      for (const b of items.slice(index + 1)) {
        const [bx, by, br, bb] = rectangle(b);
        const width = Math.min(ar, br) - Math.max(ax, bx);
        const depth = Math.min(ab, bb) - Math.max(ay, by);
        if (width > 0.05 + epsilon && depth > 0.05 + epsilon) {
          overlaps.push(floor.id + ': ' + describe(a) + ' overlaps ' + describe(b)
            + ' by ' + width.toFixed(3) + ' × ' + depth.toFixed(3) + ' m');
        }
      }
    }
  }
  assert.deepEqual(overlaps, []);
});

test('terrace pool is against the west wall', () => {
  const pool = floorById.get('t').furn.find(({ t }) => t === 'poolflush');
  assert.ok(pool && pool.x < 0.3, 'Expected poolflush x < 0.3 m, found ' + pool?.x);
});

test('terrace pool sits just north of the pergola', () => {
  const { furn } = floorById.get('t');
  const pool = furn.find(({ t }) => t === 'poolflush');
  const pergola = furn.find(({ t }) => t === 'pergola3');
  assert.ok(pool && pergola, 'Expected a pool and pergola');
  const gap = pergola.y - (pool.y + pool.d);
  assert.ok(gap >= -epsilon && gap <= 0.25 + epsilon, 'Pool-to-pergola gap is ' + gap + ' m');
});

test('the terrace slab hole, pool room and pool item have matching rectangles', () => {
  const { furn, rooms, slabHoles } = floorById.get('t');
  const pool = furn.find(({ t }) => t === 'poolflush');
  const room = rooms.find(({ id }) => id === 'pool');
  assert.ok(pool && room?.r, 'Expected a pool item and rectangular pool room');
  const rect = rectangle(pool);
  const agrees = (a, b) => a.every((edge, i) => Math.abs(edge - b[i]) <= 0.05 + epsilon);
  assert.ok(agrees(rect, room.r), 'Pool room bounds differ from the pool item');
  assert.ok(slabHoles?.some((hole) => agrees(rect, hole) && agrees(room.r, hole)),
    'No slab hole matches both the pool item and the pool room');
});

function insideWall(x, y, [x1, y1, x2, y2, type]) {
  if (type !== undefined && type !== 'w') return false;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  if (length === 0) return false;
  const along = ((x - x1) * dx + (y - y1) * dy) / length;
  const across = Math.abs((x - x1) * dy - (y - y1) * dx) / length;
  return along >= 0 && along <= length && across < 0.12 / 2 - epsilon;
}

test('room camera origins are within floor bounds and clear of walls', () => {
  const problems = [];
  for (const floor of floors) {
    for (const room of floor.rooms) {
      if (!room.cam?.from) continue;
      const [x, y] = room.cam.from;
      const label = floor.id + '/' + room.id + ' camera at (' + x + ', ' + y + ')';
      if (!(x >= 0 && x <= floor.w && y >= 0 && y <= floor.h)) problems.push(label + ' is outside its floor');
      for (const wall of floor.walls) {
        if (insideWall(x, y, wall)) problems.push(label + ' is inside wall ' + wall.slice(0, 4).join(', '));
      }
    }
  }
  assert.deepEqual(problems, []);
});
