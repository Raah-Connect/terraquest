import {
  dirs,
  equalsV,
  floorV,
  intToHex,
  jClone,
  maxV,
  minV,
  pathToTerraQuestId,
  uuidv4,
  vec2,
  vecToStr,
} from 'lib/utils.js';

export function isSpaceFormType(formType) {
  return ['tile', 'item', 'wall'].includes(formType);
}

export function generateHusk(formId, variation = 0) {
  return {
    formId,
    variation,
    offset: vec2(),
    collidable: null,
    fx: null,
  };
}

export function getHost(terraquest) {
  const id = pathToTerraQuestId(terraquest.id);
  return id.ship;
}

export function jabBySpaces(terraquest, pos, fn) {
  const id = vecToStr(pos);
  let space = terraquest.spaces[id] || {};
  if (!space.shades) space.shades = [];
  fn(space);
  terraquest.spaces[id] = space;
  return terraquest.spaces[id];
}

export function getTerraQuestBounds(terraquest) {
  return {
    topLeft: vec2(terraquest.offset),
    botRight: vec2(terraquest.offset).add(terraquest.size),
  };
}

export function clampToBounds(bounds, pos) {
  const maxPos = bounds.botRight.subtract(vec2(1));
  return minV(maxV(vec2(pos), bounds.topLeft), maxPos);
}

export function clampToTerraQuest(terraquest, pos) {
  return clampToBounds(getTerraQuestBounds(terraquest), pos);
}

export function isInTerraQuest(terraquest, pos) {
  const bounds = getTerraQuestBounds(terraquest);
  return (
    pos.x >= bounds.topLeft.x && pos.y >= bounds.topLeft.y &&
    pos.x < bounds.botRight.x && pos.y < bounds.botRight.y
  );
}

export function fillEmptySpace(terraquest, formId) {
  const form = terraquest?.skye?.[formId];
  if (!form) return;
  if (form.type !== 'tile') return;

  for (let y = 0; y < terraquest.size.y; y++) {
    for (let x = 0; x < terraquest.size.x; x++) {
      const pos = vec2(x, y).add(vec2(terraquest.offset));
      const posStr = vecToStr(pos);
      if (terraquest.spaces[posStr]?.tile) continue;
      const tile = generateHusk(formId, 0);
      tile.pos = pos;
      if (!terraquest.spaces[posStr]) {
        terraquest.spaces[posStr] = {
          tile: terraquest.stuffCounter,
          shades: [],
        };
      } else {
        terraquest.spaces[posStr].tile = terraquest.stuffCounter;
      }
      terraquest.cave[terraquest.stuffCounter] = tile;
      terraquest.stuffCounter++;
    }
  }
}

export function getEntryPos(terraquest) {
  const gate = getShade(terraquest, terraquest.gate);
  if (gate == null) {
    return vec2(terraquest.offset).add(floorV(vec2(terraquest.size).divide(vec2(2))));
  } else {
    return gate.pos;
  }
}

export function getForm(terraquest, formId) {
  return terraquest.skye[formId];
}

export function getShade(terraquest, shadeId) {
  const shade = terraquest.cave[shadeId];
  if (!shade) return null;
  return shade;
}

export function getShadeWithForm(terraquest, shadeId) {
  const shade = getShade(terraquest, shadeId);
  if (!shade) return null;
  const form = getForm(terraquest, shade.formId);
  if (!form) return null;
  return {
    ...shade,
    id: shadeId,
    form,
  };
}

export function getSpace(terraquest, pos) {
  return terraquest.spaces[vecToStr(pos)];
}

export function getTileId(terraquest, pos) {
  const id = getSpace(terraquest, pos)?.tile;
  if (id == null) return null;
  return id;
}

export function getTile(terraquest, pos) {
  const id = getSpace(terraquest, pos)?.tile;
  if (id == null) return null;
  return getShade(terraquest, id);
}

export function getTileWithForm(terraquest, pos) {
  const tileId = getTileId(terraquest, pos);
  if (tileId == null) return null;
  return getShadeWithForm(terraquest, tileId);
}

export function getShadeIds(terraquest, pos) {
  const space = getSpace(terraquest, pos);
  let shades = space?.shades || [];
  if (space?.tile != null) {
    shades = [space.tile, ...shades];
  }
  return shades;
}

export function getThingsAtPos(terraquest, pos) {
  return getShadeIds(terraquest, pos)
    .map((sid) => getShadeWithForm(terraquest, sid))
    .filter((shade) => shade);
}

export function getThingsAtPosByFormId(terraquest, pos, formId) {
  return getThingsAtPos(terraquest, pos).filter((shade) => shade.formId === formId);
}

export function getThingsAtPosByType(terraquest, pos, type) {
  return getThingsAtPos(terraquest, pos).filter((shade) => shade.form.type === type);
}

export function getWallsAtPos(terraquest, pos, formId) {
  if (formId) return getThingsAtPosByFormId(terraquest, pos, formId);
  return getThingsAtPosByType(terraquest, pos, 'wall');
}

export function getWallVariationAtPos(
  terraquest,
  pos,
  orFlags = 0,
  andFlags = 15,
  formId,
) {
  const down = getWallsAtPos(terraquest, vec2(pos).add(vec2(0, 1)), formId);
  const right = getWallsAtPos(terraquest, vec2(pos).add(vec2(1, 0)), formId);
  const up = getWallsAtPos(terraquest, vec2(pos).add(vec2(0, -1)), formId);
  const left = getWallsAtPos(terraquest, vec2(pos).add(vec2(-1, 0)), formId);
  // set flag to one if length > 0
  const d = +!!down.length;
  const r = +!!right.length;
  const u = +!!up.length;
  const l = +!!left.length;
  const flags = ((d + (r * 2) + (u * 4) + (l * 8)) | orFlags) & andFlags;
  return [0, 1, 2, 7, 3, 5, 8, 11, 4, 10, 6, 14, 9, 13, 12, 15][flags];
}

export function getIndexDepthMod(terraquest, shadeId, pos) {
  const siblings = getSpace(terraquest, pos)?.shades || []; // tile depth mod = 0
  const i = siblings.findIndex((s) => Number(s) === Number(shadeId));
  if (i === -1) return 0;
  const index = siblings.length - i; // reverse since bottom/first is most recent
  return index / 1000;
}

export function getPerm(terraquest, ship) {
  const host = getHost(terraquest);
  if (host === ship) return 'admin';
  return terraquest.perms.except[ship] || terraquest.perms.default;
}

export function hasPerm(terraquest, ship, perm) {
  return getPerm(terraquest, ship).length >= perm.length;
}

export function isThingCollidable(thing) {
  return !!(thing.collidable ?? thing.form.collidable);
}

export function getCollision(terraquest, pos) {
  const things = getThingsAtPos(terraquest, pos);
  return things.some(isThingCollidable);
}

export function getCollisionForShade(terraquest, pos) {
  if (getCollision(terraquest, pos)) return true;
  return Object.values(terraquest.players).some((player) => {
    return equalsV(pos, player.pos);
  });
}

export function delShade(terraquest, shadeId) {
  const shade = getShade(terraquest, shadeId);
  if (shade) {
    delShadeFromSpace(terraquest, shadeId, shade.pos);
    delete terraquest.cave[shadeId];
  }
}

export function delShadeFromSpace(terraquest, shadeId, pos) {
  jabBySpaces(terraquest, pos, (space) => {
    space.shades = space.shades.filter((id) => id !== Number(shadeId));
    if (space.tile == shadeId) space.tile = null;
  });
}

export function delPortal(terraquest, portalId) {
  delete terraquest.portals[portalId];
}

export function burnBridge(terraquest, portalId) {
  const portal = terraquest.portals[portalId];
  if (portal?.shadeId) {
    delShade(terraquest, portal.shadeId);
  }
  delPortal(terraquest, portalId);
}

export function extractSkyeSprites(terraquestId, skye) {
  const sprites = {};
  Object.entries(skye).forEach(([formId, form]) => {
    addFormSprites(terraquestId, sprites, form, formId);
  });
  return sprites;
}

function addFormSprites(terraquestId, sprites, form, formId, patp, config = {}) {
  form.variations.forEach((variation, i) => {
    if (variation) {
      const name = spriteName(terraquestId, formId, i, patp);
      const colorConfig = variation.tint == null
        ? {}
        : { color: variation.tint };
      const newConfig = {
        ...colorConfig,
        ...config,
      };
      if (typeof variation.sprite === 'string') {
        sprites[name] = { sprite: variation.sprite, config: newConfig };
      } else {
        sprites[name] = {
          sprite: variation.sprite.frames.slice(),
          config: newConfig,
        };
      }
    }
  });
}

function addThingSprites(terraquestId, sprites, thing, patp, config = {}) {
  addFormSprites(terraquestId, sprites, thing.form, thing.formId, patp, config);
}

export function extractPlayerSprites(terraquestId, players) {
  const sprites = {};
  Object.entries(players).forEach(([patp, player]) => {
    addThingSprites(terraquestId, sprites, player.avatar.body.thing, patp, {
      color: player.avatar.body.color,
    });
    player.avatar.things.forEach((thing) => {
      addThingSprites(terraquestId, sprites, thing, patp);
    });
  });
  return sprites;
}

export function spriteName(terraquestId, id, variation, patp = '') {
  // return terraquestId.replace(/\/(pond\/)?/g, '-') + patp + id.replace(/\//g, '-') + '_' + (variation || '0');
  return terraquestId.replace(/\//g, '-') + patp + id.replace(/\//g, '-') + '_' +
    (variation || '0');
}

export function spriteNameWithDir(
  terraquestId,
  id,
  form,
  dir = dirs.DOWN,
  patp = '',
) {
  const variation = pickVariationWithDir(form, dir);
  if (variation === null) return null;
  return spriteName(terraquestId, id, variation, patp);
}

export function pickVariationWithDir(form, dir = dirs.DOWN) {
  let variation = dirs[dir];
  const len = form.variations.length;
  if (len === 3) {
    if (variation === 3) variation = 1; // left is right flipped
  } else if (len === 2) {
    if (variation === 2) return null; // don't display
  }
  return variation % form.variations.length;
}

export function pickVariationWithIndex(form, i) {
  return pickVariationWithDir(form, dirs[i % 4]);
}

export function getVariationWithDir(form, dir = dirs.DOWN) {
  return form.variations[pickVariationWithDir(form, dir)];
}

export function getVariationWithIndex(form, i) {
  return form.variations[pickVariationWithIndex(form, i)];
}

export const specialFormIds = ['/portal', '/portal/house', '/gate'];
export function isSpecialFormId(formId) {
  return specialFormIds.includes(formId);
}

export function getSpriteTiming(sprite, defaultTiming = 1000 / 7) {
  const timing = sprite?.timing?.[0];
  return timing || defaultTiming;
}

export function getSpriteFps(sprite, defaultFps = 7) {
  const timing = sprite?.timing?.[0];
  return timing ? 1000 / timing : defaultFps;
}
