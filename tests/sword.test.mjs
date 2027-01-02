import test from 'node:test';
import assert from 'node:assert/strict';
import { Sword } from '../src/phaser/sword.js';
import { Encounter } from '../src/phaser/lightningChicken.js';

const player = {x: 0, y: 0};
test('pickup respects obstacles, range and ownership', () => {
  const sword = new Sword();
  sword.toggle();
  assert.equal(sword.equipped, false);
  sword.place(player, pos => pos.x < 0);
  assert.deepEqual(sword.pos, {x: -1, y: 0});
  assert.equal(sword.collect({x: 5, y: 0}), false);
  assert.equal(sword.collect(player), true);
  assert.equal(sword.collect(player), false);
  sword.place(player, () => true);
  assert.equal(sword.pos, null);
});

test('restored sword changes melee damage only while equipped', () => {
  const sword = new Sword('equipped');
  const fight = new Encounter();
  fight.birds.push({...player, hp: 40});
  fight.hit(player, sword.equipped);
  assert.equal(fight.birds[0].hp, 24);
  sword.toggle();
  fight.time = 1;
  fight.hit(player, sword.equipped);
  assert.equal(fight.birds[0].hp, 14);
});
