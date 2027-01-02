import test from 'node:test';
import assert from 'node:assert/strict';
import { Encounter, chickenStats } from '../src/phaser/lightningChicken.js';

const p = { x: 0, y: 0 };
const open = () => true;
function encounter() {
  const e = new Encounter({ ...chickenStats, firstStorm: 0, flockSize: 1, transformTime: 0 }, () => 0);
  assert.equal(e.step(0.01, p, [], open), 'transform');
  return e;
}
function advance(e, ticks, player = p, others = []) {
  for (let i = 0; i < ticks; i++) e.step(0.01, player, others, open);
}

test('regular chickens wander harmlessly on open ground only', () => {
  const e = new Encounter(chickenStats, () => 0);
  advance(e, 1);
  assert.equal(e.birds.length, 5);
  const start = e.birds[0].x;
  advance(e, 20, e.birds[0]);
  assert.ok(e.birds[0].x > start);
  assert.equal(e.hp, 40);
  assert.equal(e.hit(e.birds[0]), undefined);
  const blocked = new Encounter();
  blocked.step(0.01, p, [], () => false);
  assert.equal(blocked.birds.length, 0);
});

for (const count of [1, 2]) {
  test('storm transforms ' + count + ' existing birds in place', () => {
    const e = new Encounter({ ...chickenStats, firstStorm: 1, stormDuration: 4 },
      () => count === 1 ? 0.8 : 0.2);
    advance(e, 99);
    const positions = new Map(e.birds.map(m => [m, [m.x, m.y]]));
    advance(e, 20);
    const struck = e.birds.filter(m => m.phase === 'transform');
    assert.equal(struck.length, count);
    assert.equal(e.birds.length, 5);
    for (const m of struck) {
      assert.deepEqual([m.x, m.y], positions.get(m));
      assert.equal(e.hit(m), undefined);
    }
    advance(e, 60);
    assert.equal(e.hit(struck[0]), 'hurt');
    if (count === 2) assert.equal(struck[1].hp, 40);
    advance(e, 350);
    assert.ok(e.birds.every(m => m.hp == null));
  });
}

test('walks at configured speed, jumps and respects obstacles', () => {
  const e = encounter();
  const start = e.birds[0].x;
  advance(e, 50);
  assert.ok(Math.abs(start - e.birds[0].x - 1.2) < 0.001);
  assert.ok(e.birds[0].jump > 0);
  const x = e.birds[0].x;
  e.step(0.01, p, [], () => false);
  assert.equal(e.birds[0].x, x);
});

test('strike locks target, allows dodging and respects cooldown', () => {
  const e = encounter();
  advance(e, 105);
  assert.equal(e.birds[0].phase, 'charge');
  assert.equal(e.hp, 40);
  advance(e, 125, { x: -3, y: 0 });
  assert.equal(e.hp, 40);
  assert.equal(e.birds[0].phase, 'attack');
  assert.ok(e.birds[0].nextAttack - e.time > 4.8);
  const hit = encounter();
  advance(hit, 230);
  assert.equal(hit.hp, 32);
});

test('dash hits once and a nearby group triggers burst', () => {
  for (const surrounded of [true, false]) {
    const e = encounter();
    e.birds[0].next = 'dash';
    advance(e, 105, p, surrounded ? [{x: 2, y: 0}] : []);
    assert.equal(e.birds[0].skill, surrounded ? 'burst' : 'dash');
    advance(e, 145);
    assert.equal(e.hp, 32);
  }
});

test('contact, melee range, cooldown, death and drops', () => {
  const e = encounter();
  assert.equal(e.hit(p), undefined);
  e.birds[0].x = 0.5;
  advance(e, 10);
  assert.equal(e.hp, 37);
  for (let i = 0; i < 4; i++) {
    assert.equal(e.hit(p), i === 3 ? 'death' : 'hurt');
    assert.equal(e.hit(p), undefined);
    advance(e, 70);
  }
  assert.equal(e.birds[0].phase, 'death');
  assert.deepEqual(e.loot, Object.keys(chickenStats.drops));
  advance(e, 10);
  assert.equal(e.birds.length, 0);
});

test('knockout ends combat, then restores local health', () => {
  const e = encounter();
  e.hp = 3;
  e.birds[0].x = 0.5;
  advance(e, 1);
  assert.equal(e.hp, 0);
  assert.equal(e.birds.length, 0);
  advance(e, 501);
  assert.equal(e.hp, 40);
});

test('a distant chicken wanders and cannot attack outside aggro', () => {
  const e = encounter();
  advance(e, 300, {x: -10, y: 0});
  assert.ok(e.birds[0].x > 4);
  assert.equal(e.birds[0].skill, undefined);
});
