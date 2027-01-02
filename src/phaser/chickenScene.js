import { createSignal } from 'solid-js';
import { getCollision, getTileId, isInTerraQuest } from 'lib/terraquest.js';
import { Encounter, distance } from './lightningChicken.js';

import { createGribnoks, loadGribnok } from './gribnokScene.js';
import { Sword } from './sword.js';

export const [inventory, setInventory] = createSignal(null);
export const [encounterHud, setEncounterHud] = createSignal(null);
const key = 'lightning-chicken';
const tilePos = p => ({ x: p.x / tileFactor, y: p.y / tileFactor });
const center = n => (n + 0.5) * tileFactor;
const poses = { idle: 0, walk: 1, charge: 2, attack: 3, hurt: 4, death: 5, normalIdle: 6, normalWalk: 7 };

export function loadChicken(scene) {
  loadGribnok(scene);
  if (!scene.textures.exists('steel-sword')) {
    scene.load.image('steel-sword', 'sprites/steel-sword.png');
  }
  if (!scene.textures.exists(key)) {
    scene.load.spritesheet(key, 'sprites/lightning-chicken.png', {
      frameWidth: 48, frameHeight: 40,
    });
  }
  if (!scene.cache.audio.exists(key)) scene.load.audio(key, 'audio/lightning-chicken.wav');
}

export function createChickenScene(scene, stand, state) {
  const fight = new Encounter();
  const s = fight.stats;
  const fx = scene.add.graphics().setDepth(2);
  const sprites = new Map();
  function makeBird() {
    const bird = scene.add.sprite(0, 0, key).setScale(factor).setVisible(false);
    stand.add(bird);
    for (const [name, index] of Object.entries(poses)) {
      bird.anims.create({
        key: name, frames: [0, 1].map(i => ({ key, frame: index * 2 + i })),
        frameRate: name === 'idle' || name === 'normalIdle' || name === 'death' ? 3 : 10,
        repeat: name === 'death' ? 0 : -1,
      });
    }
    return bird;
  }
  const sound = scene.cache.audio.exists(key) && scene.sound.add(key);
  if (sound) {
    sound.addMarker({ name: 'cluck', start: 0, duration: 0.9 });
    sound.addMarker({ name: 'charge', start: 1, duration: 0.9 });
    sound.addMarker({ name: 'zap', start: 1.9, duration: 0.6 });
  }
  scene.events.once('shutdown', () => {
    if (sound) sound.destroy();
    setInventory(null);
    setEncounterHud(null);
  });
  const play = name => {
    if (sound && state.soundOn && !scene.sound.locked) sound.play(name, { volume: 0.45 });
  };
  const open = pos => isInTerraQuest(state.e, pos) &&
    getTileId(state.e, pos) != null && !getCollision(state.e, pos);
  const gribnoks = createGribnoks(scene, stand, state, fight, fx, open);
  const pack = gribnoks.pack;
  function target(p) {
    const bird = fight.nearest(p);
    const goblin = pack.nearest(p, open);
    if (!bird || (goblin && distance(goblin, p) < distance(bird, p))) return goblin;
    return bird;
  }
  const bagKey = 'terraquest.chicken.' + our;
  let bag = {};
  try { bag = JSON.parse(localStorage.getItem(bagKey)) || {}; } catch {}
  let local, lastHud, trail = [];
  const swordKey = 'terraquest.sword.' + our;
  const sword = new Sword(localStorage.getItem(swordKey));
  const blade = scene.add.image(0, 0, 'steel-sword').setVisible(false).setDepth(1);
  let swingUntil = 0;
  function saveSword() {
    try { localStorage.setItem(swordKey, sword.equipped ? 'equipped' : 'stored'); }
    catch { state.notify('Sword saved for this session only'); }
  }
  function collect() {
    if (!local || state.editor.editing || !fight.hp || !sword.collect(tilePos(local))) return;
    saveSword();
    state.notify('Steel Sword collected! Equip it in Inventory.');
  }
  function equip() {
    if (!sword.owned) return;
    sword.toggle();
    saveSword();
  }
  function updateSword(p, t) {
    sword.place(p, open);
    if (sword.pos && distance(p, sword.pos) < 0.5) collect();
    if (sword.pos) {
      const x = center(sword.pos.x), y = center(sword.pos.y);
      fx.lineStyle(factor, 0xffdf64, 0.85).strokeEllipse(x, y + 10 * factor, 24 * factor, 7 * factor);
      blade.setVisible(true).setScale(factor).setAngle(0)
        .setPosition(x, y + 2 * factor * Math.sin(t * 4));
    } else if (sword.equipped) {
      const swing = Math.max(0, (swingUntil - t) / 0.25);
      blade.setVisible(true).setScale(factor * 0.8).setAngle(-15 + 105 * swing)
        .setPosition(center(p.x) + 12 * factor, center(p.y) - 3 * factor);
    }
    const nearby = !!fight.hp && sword.canCollect(p);
    const old = inventory();
    if (!old || old.owned !== sword.owned || old.equipped !== sword.equipped ||
      old.nearby !== nearby || old.loot !== bag) {
      setInventory({ owned: sword.owned, equipped: sword.equipped, nearby,
        collect, equip, loot: bag, damage: s.swordDamage });
    }
  }
  function swing() {
    if (!local || state.editor.editing) return;
    const p = tilePos(local);
    const m = target(p);
    if (!fight.hp || !m) return;
    const result = fight.hit(p, sword.equipped, m);
    if (!result) return;
    swingUntil = fight.time + 0.25;
    if (m.kind === 'Gribnok') pack.awaken(m);
    else play('cluck');
    if (result === 'death') {
      bag = { ...bag };
      for (const item of fight.loot) bag[item] = (bag[item] || 0) + 1;
      try { localStorage.setItem(bagKey, JSON.stringify(bag)); } catch {}
      state.notify(fight.loot.length ? 'Collected ' + fight.loot.join(', ') : (m.kind || 'Lightning Chicken') + ' defeated');
    }
  }
  function renderHud(p) {
    const m = target(p);
    const warning = pack.members.find(g => g.phase === 'attack');
    const charging = fight.birds.find(b => b.phase === 'charge');
    const data = {
      storm: fight.storm, hp: fight.hp, enemy: m?.hp, count: fight.birds.filter(b => b.hp).length,
      name: m?.kind || 'Lightning Chicken',
      warning: warning && pack.stats.attacks[warning.skill].name,
      skill: charging?.skill || '',
      ready: !!m?.hp && fight.time >= fight.ready && distance(m, p) <= s.meleeRange,
      loot: Object.entries(bag).map(([name, count]) => name + ' ×' + count).join(' · '),
    };
    const id = JSON.stringify(data);
    if (id !== lastHud) {
      lastHud = id;
      setEncounterHud({ ...data, swing });
    }
  }
  function bolt(x, y, length) {
    fx.lineStyle(4 * factor, 0x148aff, 0.7);
    const points = Array.from({ length: 10 }, (_, i) => ({
      x: x + (i ? (Math.random() - 0.5) * 12 * factor : 0), y: y - i * length / 9,
    }));
    fx.strokePoints(points);
    fx.lineStyle(factor, 0xcfffff).strokePoints(points);
  }
  function draw(bird, m, t) {
    const x = center(m.x), y = center(m.y);
    const normal = m.hp == null;
    const pose = normal ? (m.phase === 'walk' ? 'normalWalk' : 'normalIdle')
      : m.phase === 'transform' ? 'charge' : m.hurt > t ? 'hurt' : m.phase;
    const jumping = m.jump > t ? Math.sin((m.jump - t) * Math.PI / 0.38) : 0;
    bird.setPosition(x, y - jumping * 9 * factor).setFlipX(m.facing < 0);
    if (bird.depth !== m.y + 0.52) {
      bird.setDepth(m.y + 0.52);
      window.standNeedsSort = true;
    }
    if (bird.anims.currentAnim?.key !== pose) bird.play(pose);
    if (pose === 'hurt') bird.setTintFill(0xff8877);
    else if (pose === 'charge' && Math.floor(t * 9) % 2) bird.setTintFill(0x54caff);
    else bird.clearTint();
    if (m.phase === 'transform') {
      bolt(x, y, scene.cameras.main.worldView.height);
      fx.lineStyle(2 * factor, 0xcfffff).strokeCircle(x, y, tileFactor * 0.6);
    }
    if (!m.hp) return;
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + i * 2.1;
      bolt(x + Math.cos(a) * 17 * factor, bird.y + Math.sin(a) * 13 * factor, 5 * factor);
    }
    if (m.phase !== 'charge' && m.phase !== 'attack') return;
    const tx = center(m.target.x), ty = center(m.target.y);
    if (m.skill === 'dash') {
      if (m.phase === 'charge') fx.lineStyle(3 * factor, 0x55edff).lineBetween(x, y, tx, ty);
      else trail.push({ x, y, time: t });
      return;
    }
    const radius = m.radius * tileFactor;
    fx.fillStyle(0x008cff, 0.2).fillCircle(tx, ty, radius);
    fx.lineStyle(2 * factor, 0x80ffff).strokeCircle(tx, ty, radius);
    if (m.phase === 'attack') {
      if (m.skill === 'strike') bolt(tx, ty, scene.cameras.main.worldView.height);
      else for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        bolt(tx + radius * Math.cos(a), ty + radius * Math.sin(a), tileFactor / 2);
      }
    }
  }
  return (delta, player, players) => {
    local = player;
    fx.clear();
    blade.setVisible(false);
    for (const bird of sprites.values()) bird.setVisible(false);
    if (!player || !state.e || state.editor.editing) {
      gribnoks.hide();
      lastHud = null;
      setInventory(null);
      setEncounterHud(null);
      return;
    }
    const p = tilePos(player);
    const others = Object.values(players).filter(v => v !== player).map(tilePos);
    const previous = fight.hp;
    const dt = Math.min(delta / 1000, 0.05);
    const event = fight.step(dt, p, others, open);
    gribnoks.update(dt, p, others);
    if (event === 'transform') {
      play('zap');
      const count = fight.birds.filter(m => m.phase === 'transform').length;
      state.notify(count === 2 ? 'Lightning struck two chickens!' : 'Lightning struck a chicken!');
    }
    else if (event) play(event === 'charge' ? 'charge' : 'zap');
    const t = fight.time;
    updateSword(p, t);
    if (previous > fight.hp) fight.flashUntil = t + 0.2;
    if (t < fight.flashUntil) {
      fx.fillStyle(0xff6868, 2 * (fight.flashUntil - t)).fillCircle(center(p.x), center(p.y), tileFactor / 2);
    }
    if (previous && !fight.hp) state.notify('Knocked out! Recovering in 5 seconds.');
    if (fight.storm) {
      const view = scene.cameras.main.worldView;
      fx.lineStyle(factor, 0xaaddff, 0.5);
      for (let i = 0; i < 80; i++) {
        const x = view.x + ((i * 0.618 + t * 0.07) % 1) * view.width;
        const y = view.y + ((i * 0.373 + t * 1.2) % 1) * view.height;
        fx.lineBetween(x, y, x + factor * 2, y + factor * 9);
      }
      if (t % 11 < 0.18) bolt(view.centerX, view.centerY, view.height);
    }
    trail = trail.filter(point => t - point.time < 0.32);
    for (const point of trail) bolt(point.x, point.y, tileFactor / 3);
    for (const [m, bird] of sprites) {
      if (!fight.birds.includes(m)) {
        bird.destroy();
        sprites.delete(m);
      }
    }
    for (const m of fight.birds) {
      if (!sprites.has(m)) sprites.set(m, makeBird());
      draw(sprites.get(m).setVisible(true), m, t);
    }
    if (fight.storm || !fight.hp || pack.members.some(m => m.hp && distance(m, p) <= pack.stats.awareness)) renderHud(p);
    else if (lastHud) {
      lastHud = null;
      setEncounterHud(null);
    }
  };
}
