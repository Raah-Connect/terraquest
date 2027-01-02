import { distance } from './lightningChicken.js';

export class Sword {
  constructor(saved) {
    this.owned = saved === 'stored' || saved === 'equipped';
    this.equipped = saved === 'equipped';
  }

  place(player, open) {
    if (this.owned || this.pos) return;
    const x = Math.round(player.x), y = Math.round(player.y);
    this.pos = [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 },
      { x, y: y - 1 }, { x, y }].find(open);
  }

  canCollect(player) {
    return !this.owned && !!this.pos && distance(player, this.pos) <= 1.5;
  }

  collect(player) {
    if (!this.canCollect(player)) return false;
    this.owned = true;
    this.pos = null;
    return true;
  }

  toggle() {
    if (this.owned) this.equipped = !this.equipped;
  }
}
