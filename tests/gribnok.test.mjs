import test from 'node:test';
import assert from 'node:assert/strict';
import { Encounter } from '../src/phaser/lightningChicken.js';
import { GribnokPack, gribnokStats, clearPath } from '../src/phaser/gribnok.js';

const open = () => true;
const origin = { x: 0, y: 0 };
const at = x => ({ x, y: 0 });
function setup(count = 1) {
  const fight = new Encounter();
  const pack = new GribnokPack(fight, gribnokStats, () => 0);
  pack.spawn(origin, open, open, count);
  const [m] = pack.members;
  Object.assign(m, origin);
  function tick(t, p = at(1), free = open, inspect = () => null) {
    fight.time = t;
    pack.step(0.05, p, free, inspect);
  }
  return { fight, pack, m, tick };
}

test('habitat, terrain, group limits and independent weather', () => {
  const fight = new Encounter();
  const pack = new GribnokPack(fight, gribnokStats, () => 0);
  pack.spawn(origin, open, () => false);
  assert.equal(pack.members.length, 0);
  fight.time = 6;
  pack.spawn(origin, () => false, open);
  assert.equal(pack.members.length, 0);
  fight.time = 12;
  pack.spawn(origin, open, open);
  assert.equal(pack.members.length, 2);
  assert.ok(pack.members.every(m => Math.hypot(m.x, m.y) > 2));
  assert.equal(fight.storm, false);
  const { pack: capped } = setup(99);
  capped.spawn(origin, open, open, 99);
  assert.equal(capped.members.length, 4);
});

test('inspects objects, wanders, watches and transforms before attacking', () => {
  const { fight, m, tick } = setup();
  tick(0, at(7), open, () => at(-1));
  assert.equal(m.facing, -1);
  assert.equal(m.x, 0);
  tick(2, at(7));
  assert.equal(m.x, 0.05);
  tick(3, at(-4));
  assert.equal(m.phase, 'alert');
  assert.equal(m.x, 0.05);
  tick(4);
  assert.equal(m.phase, 'transform');
  tick(4.59);
  assert.equal(m.phase, 'transform');
  tick(4.61);
  assert.equal(m.skill, 'claw');
  assert.equal(fight.hp, 40);
  tick(5.12);
  assert.equal(fight.hp, 35);
  assert.equal(m.phase, 'recovery');
  tick(7);
  assert.equal(m.phase, 'hostile');
  tick(7.13);
  assert.equal(m.skill, 'bite');
  tick(7.84);
  assert.equal(fight.hp, 27);
});

test('dodge a swipe and leap by moving during the warning', () => {
  const { fight, m, tick } = setup();
  tick(0);
  tick(0.61);
  tick(1.12, at(4));
  tick(3.13, at(4));
  assert.equal(m.skill, 'leap');
  tick(4.15, at(7));
  assert.ok(m.height > 0);
  tick(4.4, at(7));
  assert.equal(fight.hp, 40);
  assert.equal(m.x, 4);
});

test('leap hits once, blocked line of sight breaks pursuit after 15 seconds', () => {
  const { fight, m, tick } = setup();
  tick(0);
  tick(0.61, at(3));
  tick(1.9, at(3));
  assert.equal(fight.hp, 30);
  const wall = pos => pos.x !== 4;
  assert.equal(clearPath(m, at(6), wall), false);
  tick(16, at(6), wall);
  assert.equal(m.phase, 'hostile');
  tick(17, at(6), wall);
  assert.equal(m.phase, 'passive');
  assert.equal(m.x, 3);
});

test('scream alerts existing neighbors once without chaining', () => {
  const { pack, m, tick } = setup(3);
  const [, near, far] = pack.members;
  Object.assign(near, at(-5));
  Object.assign(far, at(-10));
  tick(0);
  tick(0.61);
  assert.equal(m.skill, 'scream');
  assert.equal(near.phase, 'passive');
  tick(1.52);
  assert.equal(near.phase, 'transform');
  tick(2.2);
  assert.equal(near.called, true);
  assert.notEqual(near.skill, 'scream');
  assert.equal(far.phase, 'passive');
  assert.equal(pack.members.length, 3);
});

test('shared melee, four independent rolls, corpse removal and respawn delay', () => {
  const { fight, m, pack, tick } = setup();
  const rolls = [0.16, 0.39, 0.61, 0.84];
  fight.random = () => rolls.shift();
  assert.equal(fight.hit(at(1), true, m), 'hurt');
  pack.awaken(m);
  assert.equal(m.phase, 'transform');
  assert.equal(fight.hit(at(1), true, m), undefined);
  fight.time = 1;
  fight.hit(at(1), true, m);
  fight.time = 2;
  assert.equal(fight.hit(at(1), true, m), 'death');
  assert.deepEqual(fight.loot, ['Gribnok Hide', 'Mushroom']);
  assert.equal(rolls.length, 0);
  tick(3);
  pack.spawn(origin, open, open);
  assert.equal(pack.members.length, 0);
});
