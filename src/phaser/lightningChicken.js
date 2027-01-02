// Distances are tiles, speeds are tiles/second and all timers use seconds.
export const chickenStats = {
  health: 40, lightningDamage: 8, contactDamage: 3,
  cooldown: 5, charge: 1.2, contactCooldown: 1,
  baseSpeed: 1.6, speedMultiplier: 1.5, dashSpeed: 12,
  aggro: 6, strikeRadius: 1.15, burstRadius: 2.6, contactRadius: 0.72,
  playerHealth: 40, meleeDamage: 10, swordDamage: 16, meleeRange: 1.75, meleeCooldown: 0.65,
  firstStorm: 60, clearDuration: 240, stormDuration: 75, flockSize: 5, doubleStrikeChance: 0.5, transformTime: 0.7,
  drops: { 'Lightning Feather': 0.08, 'Charged Egg': 0.3, 'Raw Chicken': 0.85 },
};

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Encounter {
  constructor(stats = chickenStats, random = Math.random) {
    this.stats = stats;
    this.random = random;
    this.weatherTime = stats.firstStorm;
    this.storm = false;
    this.birds = [];
    this.populate = true;
    this.hp = stats.playerHealth;
    this.time = 0;
    this.ready = this.vulnerable = 0;
  }

  populateFlock(player, open) {
    // Try nearby tiles first. A finite search also handles small, enclosed maps.
    const start = this.random() * Math.PI * 2;
    for (const r of [4, 3, 2, 5, 1, 6]) {
      for (let i = 0; i < 8 * r; i++) {
        if (this.birds.length >= this.stats.flockSize) return;
        const angle = start + i * 2.4;
        const x = Math.round(player.x + Math.cos(angle) * r);
        const y = Math.round(player.y + Math.sin(angle) * r);
        const pos = { x, y };
        if (distance(pos, player) < 0.8 || !open(pos) ||
          this.birds.some(b => distance(pos, b) < 1)) continue;
        this.birds.push({ x, y, facing: 1, phase: 'idle', until: 0, jump: 0 });
      }
    }
  }

  nearest(player) {
    let closest;
    for (const bird of this.birds) {
      if (!bird.hp || bird.phase === 'transform') continue;
      if (!closest || distance(bird, player) < distance(closest, player)) closest = bird;
    }
    return closest;
  }

  weather(dt, player, open) {
    if (this.populate) {
      this.populateFlock(player, open);
      this.populate = false;
    }
    this.weatherTime -= dt;
    if (this.weatherTime > 0) return;
    this.storm = !this.storm;
    const s = this.stats;
    this.weatherTime = this.storm ? s.stormDuration : s.clearDuration;
    if (!this.storm) {
      // Reset survivors between storms so hostile birds cannot accumulate.
      for (const m of this.birds) {
        if (m.hp) Object.assign(m, { hp: undefined, phase: 'idle', until: 0, jump: 0 });
      }
      this.populate = true;
      return;
    }
    const candidates = this.birds.filter(m => m.hp == null &&
      open({ x: Math.round(m.x), y: Math.round(m.y) }));
    const count = this.random() < s.doubleStrikeChance ? 2 : 1;
    for (let i = 0; i < count && candidates.length; i++) {
      const [m] = candidates.splice(Math.floor(this.random() * candidates.length), 1);
      Object.assign(m, { hp: s.health, phase: 'transform', until: this.time + s.transformTime,
        jump: 0, hurt: 0, nextAttack: this.time + s.transformTime + 1 + i * 0.6,
        next: 'strike', roam: null });
    }
    if (this.birds.some(m => m.phase === 'transform')) return 'transform';
  }

  hit(player, swordEquipped = false, m = this.nearest(player)) {
    const s = this.stats;
    if (!m?.hp || this.time < this.ready || distance(m, player) > s.meleeRange) return;
    this.ready = this.time + s.meleeCooldown;
    m.hp = Math.max(0, m.hp - (swordEquipped ? s.swordDamage : s.meleeDamage));
    m.hurt = this.time + 0.2;
    if (m.hp) return 'hurt';
    m.phase = 'death';
    m.until = this.time + 0.75;
    const drops = m.drops ?? s.drops;
    this.loot = Object.keys(drops).filter(name => this.random() < drops[name]);
    return 'death';
  }

  damage(amount) {
    if (this.time < this.vulnerable) return;
    this.vulnerable = this.time + this.stats.contactCooldown;
    this.hp = Math.max(0, this.hp - amount);
    if (!this.hp) {
      this.birds = this.birds.filter(m => !m.hp);
      this.populate = true;
      this.recover = this.time + 5;
    }
  }

  step(dt, player, others, open) {
    this.time += dt;
    const now = this.time, s = this.stats;
    if (!this.hp) {
      if (now >= this.recover) this.hp = s.playerHealth;
      return;
    }
    let event = this.weather(dt, player, open);
    for (const m of this.birds) {
      if (!this.hp) break;
      const cue = this.updateBird(m, dt, player, others, open);
      event ||= cue;
    }
    if (this.birds.some(m => m.phase === 'death' && now >= m.until)) {
      this.birds = this.birds.filter(m => m.phase !== 'death' || now < m.until);
    }
    return event;
  }

  updateBird(m, dt, player, others, open) {
    const now = this.time, s = this.stats;
    if (m.phase === 'death') return;
    if (m.phase === 'transform') {
      if (now < m.until) return;
      m.phase = 'idle';
    }
    if (!m.hp) {
      if (now >= m.until) {
        const angle = this.random() * Math.PI * 2;
        m.roam = { x: m.x + Math.cos(angle), y: m.y + Math.sin(angle) };
        m.until = now + 1 + this.random() * 2;
      }
      m.phase = this.move(m, m.roam, s.baseSpeed * dt, open) ? 'walk' : 'idle';
      return;
    }
    const d = distance(m, player);
    if (m.phase === 'charge') {
      if (now < m.until) return;
      m.phase = 'attack';
      m.nextAttack = now + s.cooldown;
      m.until = now + (m.skill === 'dash' ? distance(m, m.target) / s.dashSpeed : 0.36);
      if (m.skill !== 'dash' && distance(m.target, player) <= m.radius) {
        this.damage(s.lightningDamage);
      }
      return m.skill;
    }
    if (m.phase === 'attack') {
      if (m.skill === 'dash' && !m.connected && d <= s.contactRadius) {
        this.damage(s.lightningDamage);
        m.connected = true;
      }
      if (now < m.until) {
        if (m.skill === 'dash') this.move(m, m.target, s.dashSpeed * dt, open);
        return;
      }
      m.phase = 'idle';
      m.until = 0;
    }
    if (d <= s.aggro && now >= m.nextAttack) {
      const surrounded = d <= s.burstRadius &&
        others.some(p => distance(m, p) <= s.burstRadius);
      m.skill = surrounded ? 'burst' : m.next;
      if (!surrounded) m.next = m.next === 'strike' ? 'dash' : 'strike';
      m.radius = surrounded ? s.burstRadius : s.strikeRadius;
      const target = surrounded ? m : player;
      m.target = { x: target.x, y: target.y };
      m.connected = false;
      m.phase = 'charge';
      m.until = now + s.charge;
      return 'charge';
    }
    if (d <= s.contactRadius) this.damage(s.contactDamage);
    if (!this.hp) return;
    if (d > s.aggro && now >= m.until) {
      const angle = this.random() * 2 * Math.PI;
      m.roam = { x: m.x + Math.cos(angle), y: m.y + Math.sin(angle) };
      m.until = now + 1 + this.random() * 2;
    }
    const speed = s.baseSpeed * s.speedMultiplier;
    const moving = d <= s.aggro
      ? d > 0.55 && this.move(m, player, speed * dt, open)
      : m.roam && this.move(m, m.roam, speed * dt * 0.5, open);
    m.phase = moving ? 'walk' : 'idle';
    if (moving && m.jump < now && this.random() < dt * 0.55) m.jump = now + 0.38;
  }

  move(m, target, step, open) {
    const d = distance(m, target);
    if (d < 0.001) return false;
    const scale = Math.min(1, step / d);
    const x = m.x + (target.x - m.x) * scale;
    const y = m.y + (target.y - m.y) * scale;
    if (!open({ x: Math.round(x), y: Math.round(y) })) return false;
    if (x !== m.x) m.facing = Math.sign(x - m.x);
    m.x = x;
    m.y = y;
    return true;
  }
}
