// Emberfall — screenshot staging: real renders of the real game, posed by query.
// One clear job: given ?shot=<name>, set up a true game state worth photographing.
// The game still renders and simulates itself; staging only chooses the moment.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H } from './config.js';
import { createWolf } from './entities.js';
import { nearestGatherable } from './world.js';

function placePlayer(state, x, y) {
  state.player.x = x;
  state.player.y = y;
  state.player.angle = -Math.PI / 2;
  state.camera.x = Math.max(0, Math.min(WORLD_W - VIEW_W, x - VIEW_W / 2));
  state.camera.y = Math.max(0, Math.min(WORLD_H - VIEW_H, y - VIEW_H / 2));
}

function addStructure(state, kind, x, y, lit) {
  state.world.structures.push({
    kind,
    x,
    y,
    lit: lit !== false,
    flame: Math.random() * Math.PI * 2,
    builtAt: 0,
  });
}

function addWolves(state, spots) {
  for (const [dx, dy] of spots) {
    const wolf = createWolf(state.player.x + dx, state.player.y + dy, state.day);
    wolf.angle = Math.atan2(state.player.y - wolf.y, state.player.x - wolf.x);
    state.wolves.push(wolf);
  }
}

export function stageShot(state, name) {
  const c = state.world.clearing;
  state.phase = 'playing';
  state.frozen = true;
  state.weather = 'clear';
  if (name === 'cover') {
    state.day = 1;
    state.cycleTime = 79;
    state.inv = { wood: 14, stone: 9, berry: 6, meal: 2 };
    state.player.health = 82;
    state.player.hunger = 64;
    state.player.torches = 1;
    placePlayer(state, c.x - 40, c.y + 60);
    addStructure(state, 'campfire', c.x + 60, c.y + 20, true);
    addStructure(state, 'palisade', c.x - 150, c.y - 40, true);
    addStructure(state, 'palisade', c.x + 170, c.y + 110, true);
    addStructure(state, 'pyre', c.x + 240, c.y - 90, false);
    addWolves(state, [[-260, -120], [300, -60], [180, 220], [-320, 140]]);
    state.prompt = 'Night falls — hold the firelight!';
    state.stats.gathered = 21;
    state.stats.built = 4;
  } else if (name === 'day') {
    state.day = 1;
    state.cycleTime = 12;
    state.inv = { wood: 6, stone: 4, berry: 3, meal: 0 };
    state.player.health = 100;
    state.player.hunger = 88;
    const tree = nearestGatherable(state.world, c.x + 300, c.y - 100, 900);
    const tx = tree ? tree.x : c.x + 300;
    const ty = tree ? tree.y : c.y - 100;
    if (tree) tree.hits = 1;
    placePlayer(state, tx - 70, ty + 40);
    state.player.angle = Math.atan2(ty - state.player.y, tx - state.player.x);
    addStructure(state, 'campfire', c.x - 60, c.y + 90, true);
    state.prompt = 'E — Chop Pine';
    state.stats.gathered = 13;
    state.stats.built = 1;
    state.floaters.push({ x: tx, y: ty - 60, text: '+2 Wood', color: '#ffd76a', life: 1 });
  } else if (name === 'night') {
    state.day = 2;
    state.cycleTime = 96;
    state.weather = 'rain';
    state.inv = { wood: 8, stone: 5, berry: 2, meal: 1 };
    state.player.health = 64;
    state.player.hunger = 38;
    state.player.torches = 2;
    placePlayer(state, c.x - 20, c.y + 40);
    addStructure(state, 'campfire', c.x + 70, c.y - 10, true);
    addStructure(state, 'palisade', c.x - 170, c.y + 30, true);
    addStructure(state, 'palisade', c.x + 190, c.y + 120, true);
    addWolves(state, [[-190, -90], [220, 40], [-120, 200], [280, -140], [60, -240]]);
    state.prompt = 'The pack is closing in — swing with Click!';
    state.stats.gathered = 34;
    state.stats.built = 3;
    state.stats.wolvesBeaten = 2;
  } else if (name === 'build') {
    state.day = 3;
    state.cycleTime = 20;
    state.weather = 'fog';
    state.inv = { wood: 12, stone: 8, berry: 5, meal: 1 };
    state.player.health = 92;
    state.player.hunger = 71;
    state.player.torches = 1;
    placePlayer(state, c.x - 120, c.y + 110);
    addStructure(state, 'campfire', c.x - 40, c.y + 40, true);
    addStructure(state, 'palisade', c.x - 220, c.y - 30, true);
    addStructure(state, 'palisade', c.x + 140, c.y + 150, true);
    addStructure(state, 'pyre', c.x + 120, c.y - 70, false);
    state.prompt = 'The Signal Pyre stands — light it at dawn (E)';
    state.stats.gathered = 48;
    state.stats.built = 6;
    state.stats.wolvesBeaten = 4;
  } else {
    state.frozen = false;
  }
}

export const SHOT_NAMES = ['cover', 'day', 'night', 'build'];
