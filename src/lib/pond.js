import { createMemo, createSignal } from 'solid-js';
import { produce, reconcile } from 'solid-js/store';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import * as api from 'lib/api.js';
import {
  clampToTerraQuest,
  delPortal,
  delShade,
  delShadeFromSpace,
  fillEmptySpace,
  generateHusk,
  getCollision,
  getCollisionForShade,
  getEntryPos,
  getForm,
  getShade,
  getShadeWithForm,
  getThingsAtPos,
  getThingsAtPosByFormId,
  getTileId,
  isInTerraQuest,
  isSpaceFormType,
  jabBySpaces,
} from 'lib/terraquest.js';
import { jClone, terraquestIdToPath, vec2, vecToStr } from 'lib/utils.js';
import { applyEffect, getEffectsByComp, trig } from 'lib/effects.js';
import { filterGoal, getPool } from 'lib/pool.js';

function getTerraQuestGrid(terraquest) {
  const grid = [];
  for (let i = terraquest.offset.x; i < terraquest.offset.x + terraquest.size.x; i++) {
    const col = [];
    grid.push(col);
    for (let j = terraquest.offset.y; j < terraquest.offset.y + terraquest.size.y; j++) {
      const space = terraquest.spaces[[i, j].join(',')];
      if (space) {
        col.push(jClone(space));
      } else {
        col.push({
          tile: undefined,
          shades: [],
        });
      }
    }
  }
  return grid;
}

export class Pond { // we use a class so we can put it inside a store without getting proxied
  constructor(id, options = {}) {
    this.id = id;
    [this.isNew, this.$isNew] = createSignal(false);
    [this.error, this.$error] = createSignal();
    options = {
      ...options,
      onErr: () => window.dispatchEvent(new PondEvent('err', null, id)),
      onNew: () => this.$isNew(true),
      onNewGrits: (grits) => {
        grits.forEach((grit) => {
          console.log('dispatching pond grit event', grit);
          window.dispatchEvent(new PondEvent('grit', grit, id));
        });
      },
      onUnpredictedGrits: (grits) => {
        grits.forEach((grit) => {
          window.dispatchEvent(new PondEvent('unpredictedGrit', grit, id));
        });
      },
      onNewFakeGrits: (grits) => {
        grits.forEach((grit) =>
          window.dispatchEvent(new PondEvent('fakeGrit', grit, id))
        );
      },
      onNewRoars: (roars) => {
        roars.forEach((roar) =>
          window.dispatchEvent(new PondEvent('roar', roar, id))
        );
      },
      onFuture: () => {
        this.$error('future');
        window.dispatchEvent(new PondEvent('error', 'future', id));
      },
      onUnavailable: () => {
        this.$error('unavailable');
        window.dispatchEvent(new PondEvent('error', 'unavailable', id));
      },
      onKicked: () => {
        this.$error('kicked');
        window.dispatchEvent(new PondEvent('error', 'kicked', id));
      },
      preFilters,
      filters,
    };
    const wash = (update, grits, ...args) => {
      update((terraquest) => {
        if (!terraquest?.id) return { ...terraquest, id };
        return terraquest;
      });
      washTerraQuest(update, grits, ...args);
    };
    const hydrate = (rock) => {
      if (rock) rock.id = id;
      return js.terraquest(rock);
    };
    const apiSendWave = (...args) => {
      return api.sendPondWave(id, ...args);
    };
    this._ = getPool(wash, hydrate, apiSendWave, options);
    this.$ = this._.$;

    // this._grid = createMemo(() => {
    //   if (!this.ether) return null;
    //   if (!this.ether.offset) return null;
    //   return getTerraQuestGrid(this.ether);
    // });
    this.sub = null;
    this.subscribe();
  }

  get terraquest() {
    return this._.real;
  }

  get ether() {
    return this._.fake;
  }

  // get grid() {
  //   return this._grid();
  // }

  get new() {
    return this.isNew();
  }

  get future() {
    return this.error() === 'future';
  }

  get unavailable() {
    return this.error() === 'unavailable';
  }

  markNotNew() {
    this.$isNew(false);
  }

  // returns true/false whether we attempted to send the wave or not
  // returns false if stir was judged to be unworthy (e.g. placing a duplicate item)
  sendWave(type, arg, batch = true) {
    return this._.sendWave(type, arg, batch);
  }

  // this one gets weird because of the awaits
  // the idea is for it to be idempotent
  async subscribe() {
    if (this.sub === null) {
      const onPondErr = () => {};
      const onPondQuit = () => {};
      this.sub = api.subscribeToPool(
        this.id,
        this._.onRes.bind(this._),
        onPondErr,
        onPondQuit,
      );
      return this.sub;
    } else {
      const oldSub = await this.sub;
      if (this.sub && !api.api.outstandingSubscriptions.has(oldSub)) {
        this.sub = null;
        return this.subscribe();
      }
    }
  }

  async unsubscribe() {
    const sub = await this.sub;
    if (sub !== null) {
      api.api.unsubscribe(sub);
      this.sub = null;
    }
  }

  destroy() {
    return this.unsubscribe();
  }
}

const pondGrits = {
  'set-name': (terraquest, arg) => {
    terraquest.name = arg.name;
  },
  'set-back': (terraquest, arg) => {
    terraquest.back = arg;
  },
  'set-autoconfirm-dinks': (terraquest, arg) => {
    terraquest.autoconfirmDinks = arg.confirm;
  },
  'size-terraquest': (terraquest, arg) => {
    terraquest.offset = arg.offset;
    terraquest.size = arg.size;
    Object.values(terraquest.players).forEach((player) => {
      const newPos = clampToTerraQuest(terraquest, player.pos);
      player.pos.x = newPos.x;
      player.pos.y = newPos.y;
    });
    fillEmptySpace(terraquest, '/grass');
  },
  'add-form': (terraquest, arg) => {
    const { formId, form } = arg;
    terraquest.skye[formId] = form;
  },
  'del-form': (terraquest, arg) => {
    const { formId } = arg;
    const form = getForm(terraquest, formId);
    Object.entries(terraquest.cave).forEach(([shadeId, shade]) => {
      if (shade.formId === formId) delShade(terraquest, Number(shadeId));
    });
    if (!form || form.type === 'tile') {
      Object.entries(terraquest.spaces).forEach(([pos, space]) => {
        if (space.tile && space.tile.formId === formId) {
          space.tile = null;
        }
      });
    }
    delete terraquest.skye[formId];
  },
  'add-shade': (terraquest, arg) => {
    const { pos, formId, variation } = arg;
    // commented out quitting on out-of-bounds because theoretically this could happen
    // and the backend allows it, so this would give us invalid state
    // if (pos.x < terraquest.offset.x || pos.y < terraquest.offset.y) return;
    // if (
    //   pos.x >= terraquest.offset.x + terraquest.size.x ||
    //   pos.y >= terraquest.offset.y + terraquest.size.y
    // ) return;
    const formType = getForm(terraquest, formId)?.type;
    const newHusk = generateHusk(formId, variation);
    if (formType === 'tile') {
      jabBySpaces(terraquest, pos, (space) => space.tile = terraquest.stuffCounter);
    } else if (formType == 'wall' || formType == 'item') {
      jabBySpaces(
        terraquest,
        pos,
        (space) => space.shades.unshift(terraquest.stuffCounter),
      );
    } else return;
    terraquest.cave[terraquest.stuffCounter] = {
      pos,
      ...newHusk,
    };
    terraquest.stuffCounter++;
  },
  'del-shade': (terraquest, arg) => {
    delShade(terraquest, arg.shadeId);
  },
  'move-shade': (terraquest, arg) => {
    const { shadeId, pos } = arg;
    const shade = getShade(terraquest, shadeId);
    if (shade) {
      const formType = getForm(terraquest, shade.formId)?.type;
      const oldPos = shade.pos;
      delShadeFromSpace(terraquest, shadeId, oldPos);
      if (formType === 'tile') {
        jabBySpaces(terraquest, pos, (space) => space.tile = shadeId);
      } else if (formType == 'wall' || formType == 'item') {
        jabBySpaces(terraquest, pos, (space) => space.shades.unshift(shadeId));
      } else return;
      shade.pos = pos;
    }
  },
  'cycle-shade': (terraquest, arg) => {
    const { shadeId, amount } = arg;
    const shade = getShade(terraquest, shadeId);
    if (shade) {
      const form = getForm(terraquest, shade.formId);
      if (form) {
        shade.variation = (shade.variation + amount) % form.variations.length;
      }
    }
  },
  'set-shade-var': (terraquest, arg) => {
    const { shadeId, variation } = arg;
    const shade = getShade(terraquest, shadeId);
    if (shade) {
      const form = getForm(terraquest, shade.formId);
      if (form) {
        shade.variation = variation % form.variations.length;
      }
    }
  },
  'set-shade-fx': (terraquest, arg) => {
    const { shadeId, fx } = arg;
    const shade = getShade(terraquest, shadeId);
    if (shade) {
      shade.fx = fx;
    }
  },
  'set-shade-effect': (terraquest, arg) => {
    const { shadeId, trigger, effect } = arg;
    const shade = getShade(terraquest, shadeId);
    if (shade) {
      const fx = shade.fx || [];
      const index = fx.findIndex((eff) => isEqual(eff.root, trigger));
      if (index === -1) {
        if (effect != null) fx.push({ root: trigger, effect });
      } else {
        if (effect == null) {
          fx.splice(index, 1);
        } else {
          fx[index] = { root: trigger, effect };
        }
      }
      shade.fx = fx;
    }
  },
  'set-shade-collidable': (terraquest, arg) => {
    const { shadeId, collidable } = arg;
    const shade = getShade(terraquest, shadeId);
    if (shade) {
      shade.collidable = collidable;
    }
  },
  'set-shade-form-id': (terraquest, arg) => {
    const { shadeId, formId } = arg;
    const shade = getShade(terraquest, shadeId);
    if (shade) {
      const newHusk = generateHusk(formId, 0);
      terraquest.cave[shadeId] = {
        pos: shade.pos,
        ...newHusk,
      };
    }
  },
  'set-default-perm': (terraquest, arg) => {
    const { perm } = arg;
    terraquest.perms.default = perm;
  },
  'set-player-perm': (terraquest, arg) => {
    const { ship, perm } = arg;
    terraquest.perms.except[ship] = perm;
  },
  'del-player-perm': (terraquest, arg) => {
    const { ship } = arg;
    delete terraquest.perms.except[ship];
  },
  'set-gate': (terraquest, arg) => {
    terraquest.gate = arg.gate;
  },
  'set-lunk': (terraquest, arg) => {
    terraquest.lunk = arg.lunk;
  },
  'add-dink': (terraquest, arg) => {
    const { portalId } = arg;
    terraquest.dinks[portalId] = true;
  },
  'del-dink': (terraquest, arg) => {
    const { portalId } = arg;
    delete terraquest.dinks[portalId];
  },
  'add-portal': (terraquest, arg) => {
    terraquest.portals[terraquest.stuffCounter] = {
      outlet: null,
      for: arg.for,
      at: arg.at,
      pending: true,
    };
    terraquest.stuffCounter++;
  },
  'del-portal': (terraquest, arg) => {
    delPortal(terraquest, arg.portalId);
  },
  'set-portal-outlet': (terraquest, arg) => {
    const { portalId, outlet } = arg;
    const portal = terraquest.portals[portalId];
    if (portal) {
      portal.outlet = outlet;
    }
  },
  'confirm-portal': (terraquest, arg) => {
    const { portalId } = arg;
    const portal = terraquest.portals[portalId];
    if (portal && portal.at != null) {
      portal.pending = false;
    }
  },
  'revive-portal': (terraquest, arg) => {
    const { portalId } = arg;
    const portal = terraquest.portals[portalId];
    if (portal && portal.at == null) {
      portal.pending = true;
    }
  },
  'portal-confirmed': (terraquest, arg) => {
    const portal = terraquest.portals[arg.from];
    if (portal) {
      portal.at = arg.at;
      portal.pending = false;
    }
  },
  'portal-discarded': (terraquest, arg) => {
    const portal = terraquest.portals[arg.from];
    if (portal) {
      portal.at = null;
      portal.pending = false;
    }
  },
  'chat': (terraquest, arg) => {
    terraquest.chats.unshift(arg);
    terraquest.chats = terraquest.chats.slice(0, 20);
  },
  'move': (terraquest, arg) => {
    const player = terraquest.players[arg.ship];
    if (player) {
      player.pos.x = arg.pos.x;
      player.pos.y = arg.pos.y;
    }
  },
  'face': (terraquest, arg) => {
    const player = terraquest.players[arg.ship];
    if (player) {
      player.dir = arg.dir;
    }
  },
  'set-avatar': (terraquest, arg) => {
    const player = terraquest.players[arg.ship];
    if (player) {
      player.avatar = arg.avatar;
    }
  },
  'add-port-offer': (terraquest, arg) => {
    const { ship, from } = arg;
    terraquest.portOffers[ship] = from;
  },
  'nil-port-offer': (terraquest, arg) => {
    const { ship } = arg;
    terraquest.portOffers[ship] = null;
  },
  'del-port-offer': (terraquest, arg) => {
    const { ship } = arg;
    delete terraquest.portOffers[ship];
  },
  'add-port-req': (terraquest, arg) => {
    const { ship, from, avatar } = arg;
    if (typeof from === 'number') {
      terraquest.portReqs[ship] = { from, avatar };
    }
  },
  'del-port-req': (terraquest, arg) => {
    const { ship } = arg;
    delete terraquest.portReqs[ship];
  },
  'add-port-rec': (terraquest, arg) => {
    const { from, ship } = arg;
    if (!terraquest.portRecs[from]) {
      terraquest.portRecs[from] = [];
    }
    if (!terraquest.portRecs[from].includes(ship)) {
      terraquest.portRecs[from].push(ship);
    }
  },
  'del-port-rec': (terraquest, arg) => {
    const { from, ship } = arg;
    if (!terraquest.portRecs[from]) {
      return;
    }
    terraquest.portRecs[from] = terraquest.portRecs[from].filter((s) => s !== ship);
  },
  'del-port-recs': (terraquest, from) => {
    delete terraquest.portRecs[from];
  },
  'add-player': (terraquest, arg) => {
    terraquest.players[arg.ship] = arg.player;
  },
  'del-player': (terraquest, arg) => {
    delete terraquest.players[arg.ship];
  },
  'add-invite': (terraquest, arg) => {
    const { id, name, till } = arg;
    terraquest.invites[arg.id] = { name, till };
  },
  'del-invite': (terraquest, arg) => {
    delete terraquest.invites[arg.id];
  },
};

export function washTerraQuest(update, grits, src, wen) {
  if (src && wen) {
    update(produce((terraquest) => {
      if (terraquest && terraquest.players[src]) {
        terraquest.players[src].wake = wen ? new Date(wen) : null;
      }
    }));
  }
  grits.forEach((grit) => {
    update(_washTerraQuest(grit));
  });
}

export function _washTerraQuest(grit) {
  grit = cloneDeep(grit);
  // console.log('washing a terraquest with grit', JSON.stringify(grit, null, 2))
  switch (grit.type) {
    case 'noop':
    case 'wake':
      return produce((terraquest) => js.terraquest(terraquest));
    case 'del-terraquest':
      return null;
    case 'set-terraquest':
      return reconcile((terraquest) => {
        const newTerraQuest = {
          id: terraquest?.id,
          ...grit.arg,
        };
        return js.terraquest(newTerraQuest);
      });
    case 'ping-player':
      return produce((terraquest) => js.terraquest(terraquest));
    default:
      return produce((terraquest) => {
        if (pondGrits[grit.type]) {
          if (terraquest) {
            pondGrits[grit.type](terraquest, grit.arg);
            js.terraquest(terraquest);
          } else {
            console.warn(
              `Could not apply grit of type: ${grit.type} to ${terraquest} terraquest`,
            );
          }
        } else {
          console.warn(`Could not process grit of type: ${grit.type}`);
        }
      });
  }
}

export class PondEvent extends Event {
  constructor(name, event, id, options = {}) {
    super(`pond-${name}` + (event?.type ? '-' + event.type : ''), options);
    this[name] = event;
    this.terraquestId = id;
  }
}

// These pre-filter goals which the ship might allow
// but which we don't want to send
// returns false if goal is rejected
// otherwise, returns the goal (possibly modified)
const preFilters = {
  'add-shade': (terraquest, goal) => {
    const { pos, formId, variation } = goal.arg;
    if (!isInTerraQuest(terraquest, pos)) return false;
    const dupsOfForm = getThingsAtPosByFormId(terraquest, pos, formId)
      .filter((thing) =>
        thing.form.type === 'wall' || thing.variation === variation
      );
    if (dupsOfForm.length === 0) {
      return goal;
    }
    return false;
  },
};

// These simulate the filters on the ship
// returns either
// Array<grit>
//   or
// {
//   roars: Array<roar>, // side-effects
//   grits: Array<grit>, // what grits does this translate to?
//   goals: Array<goal>, // what sub-goals does this trigger?
// }
const filters = {
  'atomic': (terraquest, goal, top) => {
    const { goals: argGoals } = goal.arg;
    let roars = [], grits = [], goals = [];
    for (const goal of argGoals) {
      const res = filterGoal(filters, terraquest, goal, top);
      if (res.roars.length + res.grits.length + res.goals.length === 0) {
        return [];
      }
      roars = [...roars, ...res.roars];
      grits = [...grits, ...res.grits];
      goals = [...goals, ...res.goals];
    }
    // if (depth > 0) {
    goals = [{
      type: 'atomic',
      arg: {
        // depth: depth - 1,
        goals,
      },
    }];
    // }
    return { roars, grits, goals };
  },
  'grit': (terraquest, goal) => {
    return [goal.arg.grit];
  },
  'add-shade': (terraquest, goal) => {
    const { pos, formId, isGate } = goal.arg;
    const formType = getForm(terraquest, formId)?.type;
    if (!isSpaceFormType(formType)) return [];
    goal.arg.pos = clampToTerraQuest(terraquest, pos);
    const goals = [];
    if (isGate) {
      goals.push({ type: 'set-gate', arg: { gate: terraquest.stuffCounter } });
    }
    if (formType === 'tile') {
      const tileId = getTileId(terraquest, goal.arg.pos);
      if (tileId != null) {
        goals.push({
          type: 'del-shade',
          arg: { shadeId: tileId },
        });
      }
    }
    return {
      roars: [],
      grits: [goal],
      goals,
    };
  },
  'del-shade': (terraquest, goal) => {
    const { shadeId } = goal.arg;
    const goals = [];
    if (shadeId === terraquest.gate) {
      goals.push({ type: 'set-gate', arg: { gate: null } });
    }
    return { roars: [], grits: [goal], goals };
  },
  'move-shade': (terraquest, goal) => {
    const { pos, shadeId, collide, smooth } = goal.arg;
    const shade = getShade(terraquest, shadeId);
    const formType = getForm(terraquest, shade?.formId)?.type;
    if (!isSpaceFormType(formType)) return [];
    goal.arg.pos = clampToTerraQuest(terraquest, pos);
    if (goal.arg.pos.equals(shade.pos)) return [];

    if (collide && getCollisionForShade(terraquest, goal.arg.pos)) {
      return {
        roars: [],
        grits: [],
        goals: pullTriggerAtPos(
          terraquest,
          our,
          trig('bump'),
          goal.arg.pos,
          shadeId,
        ),
      };
    }
    const grits = [goal];
    const trigger = trig('move', shade.pos, goal.arg.pos, collide, smooth);
    const leave = pullTriggerAtPos(terraquest, our, trigger, shade.pos, shadeId);
    const step = pullTriggerAtPos(terraquest, our, trigger, goal.arg.pos, shadeId);
    const goals = [...leave, ...step];
    if (formType === 'tile') {
      const tileId = getTileId(terraquest, goal.arg.pos);
      if (tileId != null) {
        goals.unshift({
          type: 'del-shade',
          arg: { shadeId: tileId },
        });
      }
    }
    return { roars: [], grits, goals };
  },
  'create-bridge': (terraquest, goal) => {
    const { shade, trigger, portal } = goal.arg;
    const shadeExists = typeof shade !== 'object';
    const portalExists = typeof portal !== 'object';
    let shadeId, portalId;
    let goals = [];
    shadeId = Number(shadeExists ? shade : terraquest.stuffCounter);
    if (portalExists) {
      portalId = Number(portal);
    } else {
      portalId = Number(terraquest.stuffCounter);
      if (!shadeExists) portalId++;
    }
    if (!shadeExists) {
      goals.push({
        type: 'add-shade',
        arg: shade,
      });
    }
    if (!portalExists) {
      goals.push({
        type: 'add-portal',
        arg: {
          for: portal,
          at: null,
        },
      });
    }
    goals = [
      ...goals,
      {
        type: 'set-shade-effect',
        arg: {
          shadeId,
          trigger,
          effect: {
            type: 'port',
            arg: portalId,
          },
        },
      },
      {
        type: 'set-portal-outlet',
        arg: {
          portalId,
          outlet: shadeId,
        },
      },
    ];
    return {
      roars: [],
      grits: [],
      goals,
    };
  },
  'move-to-entry': (terraquest, goal) => {
    return [{
      type: 'move',
      arg: {
        ship: our,
        pos: getEntryPos(terraquest),
        collide: false,
        smooth: false,
      },
    }];
  },
  'send-chat': (terraquest, goal) => {
    return [{
      type: 'chat',
      arg: {
        from: goal.arg.from,
        at: Date.now(),
        text: goal.arg.text,
      },
    }];
  },
  'move': (terraquest, goal) => {
    const { ship, pos, collide, smooth } = goal.arg;
    const player = terraquest.players[ship];
    if (!player) return [];
    const newPos = clampToTerraQuest(terraquest, pos);
    if (newPos.equals(player.pos)) return [];
    goal.arg.pos = newPos;
    if (collide && getCollision(terraquest, newPos)) {
      return {
        roars: [],
        grits: [],
        goals: pullTriggerAtPos(terraquest, ship, trig('bump'), newPos),
      };
    }
    const grits = [goal];
    const trigger = trig('move', player.pos, newPos, collide, smooth);
    const leave = pullTriggerAtPos(terraquest, ship, trigger, player.pos);
    const step = pullTriggerAtPos(terraquest, ship, trigger, newPos);
    const goals = [...leave, ...step];
    return { roars: [], grits, goals };
  },
  'add-port-offer': (terraquest, goal) => {
    const { ship, from } = goal.arg;
    const portal = terraquest.portals?.[from];
    if (!portal || !portal.at) return [];
    return {
      roars: [{
        type: 'port-offer',
        arg: {
          ship,
          from,
          for: terraquestIdToPath(portal.for),
          at: portal.at,
        },
      }],
      grits: [goal],
      goals: [],
    };
  },
  'click': (terraquest, goal) => {
    return {
      roars: [],
      grits: [],
      goals: pullTriggerOnShade(terraquest, our, trig('click'), goal.arg.shadeId),
    };
  },
  'interact': (terraquest, goal) => {
    return {
      roars: [],
      grits: [],
      goals: pullTriggerOnShade(terraquest, our, trig('interact'), goal.arg.shadeId),
    };
  },
  'tell': (terraquest, goal) => {
    return {
      roars: [],
      grits: [],
      goals: pullTriggerOnShade(
        terraquest,
        our,
        trig('tell', goal.arg.msg),
        goal.arg.shadeId,
      ),
    };
  },
  'pull-trigger': (terraquest, goal) => {
    return {
      roars: [],
      grits: [],
      goals: pullTriggerOnShade(
        terraquest,
        our,
        goal.arg.trigger,
        goal.arg.shadeId,
        goal.arg.initId,
      ),
    };
  },
  'apply-effect': (terraquest, goal) => {
    const res = applyEffect({
      terraquest,
      ship: our,
      trigger: goal.arg.trigger,
      shadeId: goal.arg.shadeId,
      initId: goal.arg.initId,
    }, goal.arg.effect);
    return {
      ...res,
      grits: [],
    };
  },
};

// returns a list of goals
function pullTriggerAtPos(terraquest, ship, trigger, pos, initId) {
  const comps = getThingsAtPos(terraquest, pos);
  return pullTriggerOnComps(terraquest, ship, trigger, comps, initId);
}

// returns a list of goals
function pullTriggerOnShade(terraquest, ship, trigger, shadeId, initId) {
  const comp = getShadeWithForm(terraquest, shadeId);
  if (!comp) return [];
  return pullTriggerOnComps(terraquest, ship, trigger, [comp], initId);
}

// returns a list of goals
function pullTriggerOnComps(terraquest, ship, trigger, comps, initId) {
  return comps.map((comp) => {
    return getEffectsByComp(terraquest, comp, trigger, { ship, initId }).map(
      (effect) => {
        return {
          type: 'apply-effect',
          arg: {
            effect,
            shadeId: comp.id,
            trigger,
            initId,
          },
        };
      },
    );
  }).flat();
}

// We mutate everything I guess!
const js = {
  terraquest(terraquest) {
    // this.deepVec2(terraquest)
    if (terraquest) {
      terraquest.chats.forEach(this.chat.bind(this));
      Object.values(terraquest.players).forEach(this.player.bind(this));
    }
    return terraquest;
  },
  chat(chat) {
    chat.at = new Date(chat.at);
  },
  player(player) {
    player.wake = player.wake ? new Date(player.wake) : null;
  },
  deepVec2(obj) {
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const value = obj[key];
        // Recursively iterate through nested objects and arrays
        if (typeof value === 'object' && value !== null) {
          if (
            Object.keys(value).sort().join() == 'x,y' &&
            value.constructor.name == 'Object'
          ) {
            obj[key] = this.vec2(value);
          } else {
            this.deepVec2(value);
          }
        }
      }
    }
  },
  vec2(vec) {
    return vec2(vec.x, vec.y);
  },
};
