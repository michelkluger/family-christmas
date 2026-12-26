import { fromTall, glow, starAt, tallSpot } from '../src/art.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOOKS, MAX_PEOPLE, STARS, clean, merge, replay, skates, type Data } from '../src/rules.ts';
import { nextVisit } from '../src/samples.ts';

const none: Data = { events: [], rejected: [] };
const join = (who: string, name: string) => ({
  id: `join-${who}`,
  who,
  kind: 'join',
  name,
  skin: '#f7d7bf',
  hair: 'bun',
  tint: '#c9d0d0',
  hat: 'none',
  sweater: '#3c6fb0',
  pet: 'cat',
});
const tree = (id: string, who: string, x = 230, y = 405) => ({ id, who, kind: 'place', thing: 'tree', x, y });
const body = (...list: unknown[]) => JSON.stringify(list);

test('merging the same batch twice adds it once', () => {
  const batch = body(join('ana1', 'Ana'), tree('tree-1', 'ana1'));
  const data = merge(merge(none, [batch]), [batch, batch]);
  assert.equal(data.events.length, 2);
  assert.equal(replay(data.events).items.length, 2);
});
test("nobody can remove another person's work, or work others decorated", () => {
  const data = merge(none, [
    body(
      join('ana1', 'Ana'),
      join('bob1', 'Bob'),
      tree('tree-1', 'ana1'),
      { id: 'undo-1', who: 'bob1', kind: 'undo', on: 'tree-1' },
      { id: 'deco-1', who: 'bob1', kind: 'deco', on: 'tree-1', add: 'star' },
      { id: 'undo-2', who: 'ana1', kind: 'undo', on: 'tree-1' },
    ),
  ]);
  assert.deepEqual(data.rejected, ['undo-1', 'undo-2']);
});
test('you can take back your own thing', () => {
  const data = merge(none, [body(join('ana1', 'Ana'), tree('tree-1', 'ana1'), { id: 'undo-1', who: 'ana1', kind: 'undo', on: 'tree-1' })]);
  assert.equal(replay(data.events).items.length, 1);
});
test('bad input is turned down and does not stop the rest', () => {
  const data = merge(none, [
    'not json',
    '{}',
    body(
      null,
      7,
      { id: '<img>' },
      { ...join('ana1', 'Ana'), id: 'bad-1', skin: '"><script>' },
      join('ana1', 'Ana'),
      tree('lake-1', 'ana1', 890, 460),
      tree('nan-1', 'ana1', -5),
    ),
  ]);
  assert.deepEqual(data.rejected, ['bad-1', 'lake-1', 'nan-1']);
  assert.equal(data.events.length, 1);
});
test('unknown fields are dropped', () => {
  assert.ok(!('extra' in clean({ ...join('ana1', 'Ana'), extra: 'x' })));
});
test('two people cannot take the same name, and the village has a limit', () => {
  assert.deepEqual(merge(none, [body(join('ana1', 'Ana'), join('ana2', 'ana'))]).rejected, ['join-ana2']);
  const crowd = Array.from({ length: MAX_PEOPLE + 1 }, (_, i) => join(`person-${i}`, `P${i}`));
  assert.equal(replay(merge(none, [body(...crowd)]).events).people.length, MAX_PEOPLE);
});
test('every sample visit follows the rules', () => {
  let data = none;
  for (let i = 0; i < 6; i++) data = merge(data, [body(...nextVisit(replay(data.events), ''))]);
  assert.deepEqual(data.rejected, []);
  assert.equal(replay(data.events).people.length, 6);
});
test('every first quilt square can be sewn again as it is', () => {
  for (const sweater of Object.keys(LOOKS.sweater)) {
    const person = replay([clean({ ...join('ana1', 'Ana'), sweater })]).people[0]!;
    assert.ok(clean({ id: 'sew-1', who: 'ana1', kind: 'square', ...person.square }));
  }
});

test('a tap on the tall village lands where the thing is drawn', () => {
  for (const [x, y] of [
    [40, 330],
    [560, 540],
    [640, 310],
    [1160, 545],
  ] as const) {
    const [bx, by] = fromTall(...tallSpot(x, y));
    assert.ok(Math.abs(bx - x) < 1 && Math.abs(by - y) < 1, `${x},${y} came back as ${bx},${by}`);
  }
});

test('stars are far enough apart to tap, in both layouts', () => {
  for (const tall of [false, true]) {
    const at = STARS.map((_, i) => starAt(i, tall));
    at.forEach(([x, y], i) => at.slice(i + 1).forEach(([u, v]) => assert.ok(Math.hypot(x - u, y - v) > 35, `${tall} ${x},${y}`)));
  }
});
test('people choose whether to skate, and a new look keeps the choice', () => {
  const crowd = ['ana1', 'bob1', 'cat1', 'dan1', 'eve1'].map((id) => join(id, id));
  const skate = (who: string, ice: unknown) => ({ id: `skate-${who}`, who, kind: 'skate', ice });
  const skaters = (...list: unknown[]) => {
    const s = replay(merge(none, [body(...list)]).events);
    return s.people.filter((p) => skates(s, p)).map((p) => p.id);
  };
  assert.deepEqual(skaters(...crowd), ['bob1', 'cat1', 'dan1']);
  assert.deepEqual(skaters(...crowd, skate('ana1', true), skate('bob1', false), { ...join('ana1', 'Ana'), id: 'look-2' }), ['ana1', 'cat1', 'dan1']);
  assert.deepEqual(skaters(...crowd.slice(0, 4), skate('ana1', true)), []);
  assert.deepEqual(merge(none, [body(...crowd, skate('ana1', 'yes'))]).rejected, ['skate-ana1']);
});
test('everyone gets a different colour', () => {
  const crowd = replay(merge(none, [body(...Array.from({ length: MAX_PEOPLE }, (_, i) => join(`person-${i}`, `P${i}`)))]).events);
  assert.equal(new Set(crowd.people.map((p) => glow(crowd, p.id))).size, MAX_PEOPLE);
});
