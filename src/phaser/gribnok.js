import { distance } from './lightningChicken.js';

// Timing in seconds, distances in tiles.
export const gribnokStats = {
  health: 35, passiveSpeed: 1, hostileSpeed: 3, awareness: 5, aggression: 2,
  chase: 10, forget: 15, transform: 0.6, cooldown: 2, recovery: 0.4,
  groupChance: 0.25, minGroup: 2, cap: 4, spawnDelay: 60, searchDelay: 5, inspectChance: 0.45,
  attacks: {
    claw: { name: 'Claw Swipe', damage: 5, range: 1.5, warning: 0.5, cooldown: 2 },
    bite: { name: 'Savage Bite', damage: 8, range: 1.1, warning: 0.7, cooldown: 4 },
    leap: { name: 'Ambush Leap', damage: 10, range: 5, radius: 1, warning: 0.85, duration: 0.4, cooldown: 6 },
    scream: { name: 'Gribnok Scream', range: 6, warning: 0.9, cooldown: 12 },
  },
  drops: { 'Gribnok Fang': 0.15, 'Gribnok Hide': 0.4, 'Stolen Gold': 0.6, Mushroom: 0.85 },
};

const calm = m => m.phase === 'passive' || m.phase === 'alert';
const tile = m => ({ x: Math.round(m.x), y: Math.round(m.y) });

// Sample intervening tiles for both visibility and leap collision.
export function clearPath(from, to, open) {
  const steps = Math.ceil(distance(from, to) * 4);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!open(tile({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }))) return false;
  }
  return true;
}

export class GribnokPack {
  constructor(fight, stats = gribnokStats, random = Math.random) {
    this.fight = fight;
    this.stats = stats;
    this.random = random;
    this.members = [];
    this.searchAt = 0;
    this.onScream = () => {};
  }

  spawn(player, open, habitat, requested = 0) {
    const s = this.stats;
    if (this.members.length || this.fight.time < this.searchAt) return;
    this.searchAt = this.fight.time + s.searchDelay;
    const count = Math.min(s.cap, requested || (this.random() < s.groupChance
      ? s.minGroup + Math.floor(this.random() * (s.cap - s.minGroup + 1)) : 1));
    const start = this.random() * Math.PI * 2;
    for (let i = 0; i < 90 && this.members.length < count; i++) {
      const origin = this.members[0] || player;
      const angle = start + i * 2.4;
      const r = this.members.length ? 2 : 3 + i % 4;
      const pos = tile({ x: origin.x + Math.cos(angle) * r, y: origin.y + Math.sin(angle) * r });
      if (requested && !this.members.length &&
        (distance(pos, player) > s.awareness || !clearPath(player, pos, open))) continue;
      if (distance(pos, player) <= s.aggression || !open(pos) ||
        this.members.some(m => distance(m, pos) < 1) || (!requested && !habitat(pos))) continue;
      this.members.push({ ...pos, hp: s.health, phase: 'passive', facing: 1, until: 0,
        nextAttack: 0, ready: {}, hurt: 0, drops: s.drops, kind: 'Gribnok' });
    }
  }

  awaken(m, called = false) {
    if (!calm(m)) return;
    m.phase = 'transform';
    m.until = this.fight.time + this.stats.transform;
    m.lastSeen = this.fight.time;
    m.called = called;
    this.onScream();
  }

  nearest(player, open) {
    let best;
    for (const m of this.members) {
      if (!m.hp || distance(m, player) > this.stats.awareness || !clearPath(player, m, open)) continue;
      if (!best || distance(m, player) < distance(best, player)) best = m;
    }
    return best;
  }

  friends(m) {
    return this.members.filter(other => other !== m && calm(other) &&
      distance(m, other) <= this.stats.attacks.scream.range);
  }

  step(dt, player, open, inspect) {
    const now = this.fight.time;
    for (const m of this.members) {
      if (m.phase === 'death' || !this.fight.hp) continue;
      this.update(m, dt, player, open, inspect);
    }
    // Give a distant player a new encounter without leaving old packs behind.
    if (this.members.length && this.members.every(m => calm(m) &&
      distance(m, player) > this.stats.chase * 2)) {
      this.members = [];
      this.searchAt = now + this.stats.searchDelay;
    }
    if (this.members.some(m => !m.hp && now >= m.until)) {
      this.members = this.members.filter(m => m.hp || now < m.until);
      if (!this.members.length) this.searchAt = now + this.stats.spawnDelay;
    }
  }

  update(m, dt, p, open, inspect) {
    const s = this.stats, fight = this.fight, now = fight.time;
    const d = distance(m, p);
    const visible = d <= s.chase && clearPath(m, p, open);
    m.moving = false;
    m.height = 0;
    if (calm(m)) {
      if (visible && d <= s.awareness) {
        m.facing = Math.sign(p.x - m.x) || m.facing;
        m.phase = 'alert';
        if (d <= s.aggression) this.awaken(m);
        return;
      }
      m.phase = 'passive';
      if (now >= m.until) {
        m.until = now + 1.5 + this.random() * 2;
        const object = this.random() < s.inspectChance && inspect(tile(m));
        if (object) {
          m.facing = Math.sign(object.x - m.x) || m.facing;
          m.roam = null;
        } else {
          const a = this.random() * 2 * Math.PI;
          m.roam = { x: m.x + Math.cos(a), y: m.y + Math.sin(a) };
        }
      }
      if (m.roam) m.moving = fight.move(m, m.roam, dt * s.passiveSpeed, open);
      return;
    }
    if (visible) m.lastSeen = now;
    if (now - m.lastSeen >= s.forget) {
      Object.assign(m, { phase: 'passive', until: 0, skill: null, roam: null });
      return;
    }
    if (m.phase === 'transform' || m.phase === 'recovery') {
      if (now < m.until) return;
      m.phase = 'hostile';
    }
    if (m.phase === 'attack') {
      const a = s.attacks[m.skill];
      if (now < m.until) return;
      if (m.skill === 'scream') {
        this.onScream();
        for (const other of this.friends(m)) this.awaken(other, true);
      } else if (m.skill === 'leap') {
        const progress = Math.min(1, (now - m.until) / a.duration);
        const next = { x: m.start.x + (m.target.x - m.start.x) * progress,
          y: m.start.y + (m.target.y - m.start.y) * progress };
        if (clearPath(m, next, open)) {
          Object.assign(m, next);
          m.height = Math.sin(progress * Math.PI);
          if (progress < 1) return;
          if (distance(m, p) <= a.radius && visible) fight.damage(a.damage);
        }
      } else if (visible && d <= a.range && (p.x - m.x) * m.facing >= 0) {
        fight.damage(a.damage);
      }
      m.ready[m.skill] = now + a.cooldown;
      m.nextAttack = now + s.cooldown;
      m.phase = 'recovery';
      m.until = now + s.recovery;
      return;
    }
    if (!visible) return;
    m.facing = Math.sign(p.x - m.x) || m.facing;
    const available = skill => now >= (m.ready[skill] || 0) && d <= s.attacks[skill].range;
    if (now >= m.nextAttack) {
      const skill = !m.called && this.friends(m).length && available('scream') ? 'scream'
        : available('bite') && m.skill === 'claw' ? 'bite'
        : available('claw') ? 'claw' : available('leap') ? 'leap' : null;
      if (skill) {
        m.phase = 'attack';
        m.skill = skill;
        m.until = now + s.attacks[skill].warning;
        m.start = { x: m.x, y: m.y };
        m.target = { x: p.x, y: p.y };
        return;
      }
    }
    if (d > 0.8) m.moving = fight.move(m, p, dt * s.hostileSpeed, open);
  }
}
