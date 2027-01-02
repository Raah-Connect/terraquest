import { getThingsAtPos } from 'lib/terraquest.js';
import { GribnokPack } from './gribnok.js';
import { distance } from './lightningChicken.js';

const poses = ['idle', 'walk', 'transform', 'hostile', 'run', 'claw', 'bite', 'leap',
  'scream', 'hurt', 'death'];
const center = n => (n + 0.5) * tileFactor;

export function loadGribnok(scene) {
  if (!scene.textures.exists('gribnok')) {
    scene.load.spritesheet('gribnok', 'sprites/gribnok.png', { frameWidth: 48, frameHeight: 40 });
  }
  if (!scene.cache.audio.exists('gribnok')) scene.load.audio('gribnok', 'audio/gribnok.wav');
}

function nearby(world, pos, radius, pattern) {
  for (let x = pos.x - radius; x <= pos.x + radius; x++) {
    for (let y = pos.y - radius; y <= pos.y + radius; y++) {
      if (getThingsAtPos(world, { x, y }).some(item =>
        pattern.test(item.formId + ' ' + item.form?.name))) return { x, y };
    }
  }
}

function animation(m, time) {
  if (!m.hp) return 'death';
  if (m.hurt > time) return 'hurt';
  switch (m.phase) {
    case 'passive': return m.moving ? 'walk' : 'idle';
    case 'alert': return 'idle';
    case 'transform': return 'transform';
    case 'attack': return m.skill;
    default: return m.moving ? 'run' : 'hostile';
  }
}

export function createGribnoks(scene, stand, state, fight, fx, open) {
  const pack = new GribnokPack(fight);
  const sprites = new Map();
  const sound = scene.cache.audio.exists('gribnok') && scene.sound.add('gribnok');
  pack.onScream = () => {
    if (sound && state.soundOn && !scene.sound.locked && !sound.isPlaying) sound.play({ volume: 0.4 });
  };
  scene.events.once('shutdown', () => { if (sound) sound.destroy(); });
  const requested = Number(new URLSearchParams(location.search).get('gribnok'));
  const testCount = Number.isInteger(requested) && requested > 0 ? requested : 0;
  const habitat = pos => /forest|cave|underground|cavern/i.test(state.e.name || '') ||
    nearby(state.e, pos, 2, /tree|forest|cave|underground|cavern/i);
  const inspect = pos => nearby(state.e, pos, 1, /mushroom|rock|\/stone-small\b|^\/stone /i);

  function makeSprite() {
    const sprite = scene.add.sprite(0, 0, 'gribnok').setScale(factor);
    stand.add(sprite);
    poses.forEach((key, index) => sprite.anims.create({
      key, frames: [0, 1].map(i => ({ key: 'gribnok', frame: index * 2 + i })),
      frameRate: key === 'transform' ? 2 / pack.stats.transform :
        ['idle', 'death', 'hostile'].includes(key) ? 3 : 9,
      repeat: ['death', 'transform'].includes(key) ? 0 : -1,
    }));
    return sprite;
  }

  function draw(m, sprite) {
    const t = fight.time;
    const x = center(m.x), y = center(m.y);
    sprite.setVisible(true).setPosition(x, y - m.height * tileFactor).setFlipX(m.facing < 0);
    if (sprite.depth !== m.y + 0.51) {
      sprite.setDepth(m.y + 0.51);
      window.standNeedsSort = true;
    }
    const pose = animation(m, t);
    if (sprite.anims.currentAnim?.key !== pose) sprite.play(pose);
    sprite.clearTint();
    if (pose === 'hurt') sprite.setTint(0xff8899);
    if (m.phase === 'transform' && Math.floor(t * 10) % 2) sprite.setTint(0xff6666);
    if (m.phase !== 'attack') return;
    const a = pack.stats.attacks[m.skill];
    const color = m.skill === 'scream' ? 0xcc80ff : 0xff573f;
    const radius = (a.radius || a.range) * tileFactor;
    const tx = m.skill === 'leap' ? center(m.target.x) : x;
    const ty = m.skill === 'leap' ? center(m.target.y) : y;
    const progress = 1 - Math.max(0, m.until - t) / a.warning;
    fx.lineStyle(factor, color, 0.95).strokeCircle(tx, ty, radius);
    fx.fillStyle(color, 0.18).fillCircle(tx, ty, progress * radius);
    if (m.skill === 'leap') fx.lineBetween(x, y, tx, ty);
    if (m.skill === 'claw' || m.skill === 'bite') fx.lineBetween(x, y, x + m.facing * radius, y);
  }

  return {
    pack,
    hide() { for (const sprite of sprites.values()) sprite.setVisible(false); },
    update(dt, player, others) {
      if (!scene.textures.exists('gribnok')) return;
      if (fight.hp) pack.spawn(player, pos => open(pos) &&
        !others.some(p => distance(p, pos) < 1) &&
        !fight.birds.some(b => distance(b, pos) < 1), habitat, testCount);
      pack.step(dt, player, open, inspect);
      for (const [m, sprite] of sprites) {
        if (!pack.members.includes(m)) {
          sprite.destroy();
          sprites.delete(m);
        }
      }
      for (const m of pack.members) {
        if (!sprites.has(m)) sprites.set(m, makeSprite());
        draw(m, sprites.get(m));
      }
    },
  };
}
