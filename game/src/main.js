// Emberfall — game loop and rules: days, hunger, wolves, crafting, winning.
// One clear job: own the state machine and advance it one frame at a time.

import {
  VIEW_W,
  VIEW_H,
  WORLD_W,
  WORLD_H,
  DAY_SECONDS,
  CYCLE_SECONDS,
  WIN_DAY,
  ATTACK_RANGE,
  ATTACK_ARC,
  ATTACK_COOLDOWN,
  HUNGER_DRAIN_PER_SECOND,
  NIGHT_HUNGER_MULTIPLIER,
  STARVE_DAMAGE_PER_SECOND,
  FIRE_HEAL_PER_SECOND,
  GATHER,
  RECIPES,
} from './config.js';
import { generateWorld, nearestGatherable, nearestStructure, isBlockedByStructure } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createPlayer,
  createParticles,
  burst,
  updateParticles,
  updatePlayer,
  updateWolf,
  damageWolf,
  spawnWolfPack,
  spawnPickup,
} from './entities.js';
import {
  createInventory,
  addToInventory,
  craft,
  eatBerry,
  eatMeal,
  recipeAvailable,
} from './crafting.js';
import { drawGame, daylightFactor, isNight, timeLabel } from './render.js';
import { stageShot } from './shots.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

function newGame(seed) {
  const world = generateWorld(seed);
  const player = createPlayer(world.clearing.x, world.clearing.y + 120);
  return {
    time: 0,
    day: 1,
    cycleTime: 6,
    phase: 'title',
    frozen: false,
    world,
    player,
    inv: createInventory(),
    wolves: [],
    particles: createParticles(),
    floaters: [],
    camera: { x: 0, y: 0 },
    message: '',
    messageTimer: 0,
    prompt: '',
    weather: 'clear',
    nightSpawned: false,
    stats: { gathered: 0, built: 0, wolvesBeaten: 0 },
    seed,
  };
}

let state = newGame(20261130);
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  stageShot(state, shotName);
}
window.__emberfall = state;
window.__emberfallNewGame = (seed) => {
  state = newGame(seed || 20261130);
  window.__emberfall = state;
  return state;
};

function showMessage(text, seconds) {
  state.message = text;
  state.messageTimer = seconds || 3;
}

function addFloater(x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#ffd76a', life: 1.4 });
}

function nearestFireDistance(x, y) {
  let best = Infinity;
  for (const s of state.world.structures) {
    if (s.kind !== 'campfire' && s.kind !== 'pyre') continue;
    if (!s.lit) continue;
    best = Math.min(best, Math.hypot(s.x - x, s.y - y));
  }
  return best;
}

function chopNode(node) {
  node.hits -= 1;
  audio.chop();
  burst(state.particles, node.x, node.y - 10, node.kind === 'tree' ? '#7a9a4a' : '#c9c9cf', 8, 90);
  if (node.hits <= 0) {
    const spec = GATHER[node.kind];
    for (const [kind, amount] of Object.entries(spec.yield)) {
      for (let i = 0; i < amount; i++) spawnPickup(state.world, node.x, node.y, kind, 1);
    }
    addFloater(node.x, node.y - 50, `${spec.label} — gathered!`, '#ffe9a8');
    showMessage(`${spec.label}: +${Object.values(spec.yield).join('')} gathered`, 2.5);
  } else {
    addFloater(node.x, node.y - 50, `${node.hits} more hit${node.hits === 1 ? '' : 's'}`, '#fff3d6');
  }
}

function swingAttack() {
  const p = state.player;
  if (p.swingTimer > 0) return;
  p.swingTimer = ATTACK_COOLDOWN;
  const aimX = input.mouse.x + state.camera.x;
  const aimY = input.mouse.y + state.camera.y;
  p.swingAngle = Math.atan2(aimY - p.y, aimX - p.x);
  p.angle = p.swingAngle;
  audio.swing();
  const node = nearestGatherable(state.world, p.x, p.y, ATTACK_RANGE + 26);
  if (node) {
    const ang = Math.atan2(node.y - p.y, node.x - p.x);
    let diff = Math.abs(ang - p.swingAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < ATTACK_ARC) {
      chopNode(node);
      return;
    }
  }
  let hitWolf = false;
  for (const wolf of state.wolves) {
    if (wolf.dead) continue;
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d > ATTACK_RANGE + 20) continue;
    const ang = Math.atan2(wolf.y - p.y, wolf.x - p.x);
    let diff = Math.abs(ang - p.swingAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > ATTACK_ARC) continue;
    hitWolf = true;
    const died = damageWolf(wolf, 20, p.x, p.y);
    audio.hit();
    burst(state.particles, wolf.x, wolf.y, '#8a5a6a', 10, 120);
    if (died) {
      state.stats.wolvesBeaten += 1;
      audio.wolfDie();
      addFloater(wolf.x, wolf.y - 30, 'Gloamwolf driven off!', '#ffb347');
      showMessage('A gloamwolf flees into the dark!', 2.5);
    }
  }
  if (!hitWolf && !node) {
    burst(state.particles, p.x + Math.cos(p.swingAngle) * 50, p.y + Math.sin(p.swingAngle) * 50, 'rgba(255,255,255,0.5)', 3, 40);
  }
}

function gatherWithKey() {
  const p = state.player;
  const node = nearestGatherable(state.world, p.x, p.y, 96);
  if (!node) {
    const pyre = nearestStructure(state.world, p.x, p.y, 96, 'pyre');
    if (pyre && !pyre.lit) {
      if (state.cycleTime < 8 || state.cycleTime > CYCLE_SECONDS - 8) {
        pyre.lit = true;
        state.phase = 'won';
        audio.win();
        burst(state.particles, pyre.x, pyre.y - 30, '#ffd76a', 40, 160);
        showMessage('The Signal Pyre burns!', 4);
      } else {
        showMessage('The pyre waits for dawn — light it when the sun rises', 3);
        audio.denied();
      }
      return;
    }
    showMessage('Nothing to gather here — walk to a pine, rock or berry bush', 2.5);
    return;
  }
  p.angle = Math.atan2(node.y - p.y, node.x - p.x);
  chopNode(node);
}

function tryCraft(key) {
  const entry = Object.entries(RECIPES).find(([, r]) => r.key === key);
  if (!entry) return;
  const [recipeKey] = entry;
  const result = craft(recipeKey, state.inv, state.world, state.player);
  if (result.ok) {
    audio.craft();
    if (recipeKey !== 'meal' && recipeKey !== 'torch') {
      state.stats.built += 1;
      const s = state.world.structures[state.world.structures.length - 1];
      burst(state.particles, s.x, s.y, '#ffd76a', 14, 100);
      if (recipeKey === 'campfire') audio.fireLit();
    }
    showMessage(result.reason, 2.5);
  } else {
    audio.denied();
    showMessage(result.reason, 2.5);
  }
}

function rollWeather(rand) {
  const roll = rand();
  if (roll < 0.62) return 'clear';
  if (roll < 0.82) return 'rain';
  return 'fog';
}

function update(dt) {
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  for (let i = state.floaters.length - 1; i >= 0; i--) {
    state.floaters[i].life -= dt * 0.7;
    if (state.floaters[i].life <= 0) state.floaters.splice(i, 1);
  }
  updateParticles(state.particles, dt);

  if (state.phase === 'title') {
    if (input.consumeClick() || input.anyKey) {
      audio.unlock();
      state.phase = 'playing';
      input.clearAnyKey();
      showMessage('Gather by day — build a campfire before dark', 4);
    }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (input.wasPressed('r') || input.wasPressed('R')) {
      state = newGame(Math.floor(Math.random() * 1000000));
      window.__emberfall = state;
    }
    return;
  }
  if (input.wasPressed('p') || input.wasPressed('P')) {
    state.phase = state.phase === 'paused' ? 'playing' : 'paused';
    return;
  }
  if (state.phase === 'paused') return;
  if (state.frozen) {
    updateCamera(dt);
    return;
  }

  const prevCycle = state.cycleTime;
  state.cycleTime += dt;
  if (state.cycleTime >= CYCLE_SECONDS) {
    state.cycleTime -= CYCLE_SECONDS;
    state.day += 1;
    state.nightSpawned = false;
    state.weather = rollWeather(mulberry32(state.seed + state.day * 77));
    audio.dawn();
    showMessage(`Dawn of Day ${state.day} — the wolves melt back into the pines`, 3.5);
    state.wolves = [];
  }
  if (prevCycle < DAY_SECONDS && state.cycleTime >= DAY_SECONDS && !state.nightSpawned) {
    state.nightSpawned = true;
    const count = 2 + state.day;
    const rand = mulberry32(state.seed * 31 + state.day * 101);
    const pack = spawnWolfPack(state.world, state.day, count, rand);
    state.wolves.push(...pack);
    audio.growl();
    showMessage(`Night ${state.day} — ${count} gloamwolves are hunting!`, 4);
  }

  const move = input.moveVector();
  updatePlayer(state.player, move, dt, state.world, (x, y, r) => isBlockedByStructure(state.world, x, y, r));

  const aimX = input.mouse.x + state.camera.x;
  const aimY = input.mouse.y + state.camera.y;
  if (!state.player.moving) {
    state.player.angle = Math.atan2(aimY - state.player.y, aimX - state.player.x);
  }

  if (input.consumeClick()) swingAttack();
  if (input.wasPressed('e') || input.wasPressed('E')) gatherWithKey();
  if (input.wasPressed(' ')) swingAttack();
  for (const key of ['1', '2', '3', '4', '5']) {
    if (input.wasPressed(key)) tryCraft(key);
  }
  if (input.wasPressed('f') || input.wasPressed('F')) {
    const result = eatBerry(state.inv, state.player);
    if (result.ok) audio.eat();
    else audio.denied();
    showMessage(result.reason, 2);
  }
  if (input.wasPressed('g') || input.wasPressed('G')) {
    const result = eatMeal(state.inv, state.player);
    if (result.ok) audio.eat();
    else audio.denied();
    showMessage(result.reason, 2);
  }
  if (input.wasPressed('m') || input.wasPressed('M')) {
    const muted = audio.toggleMute();
    showMessage(muted ? 'Sound muted' : 'Sound on', 1.5);
  }

  const night = isNight(state.cycleTime);
  const drain = HUNGER_DRAIN_PER_SECOND * (night ? NIGHT_HUNGER_MULTIPLIER : 1);
  state.player.hunger = Math.max(0, state.player.hunger - drain * dt);
  if (state.player.hunger <= 0) {
    state.player.health -= STARVE_DAMAGE_PER_SECOND * dt;
    if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
      addFloater(state.player.x, state.player.y - 40, 'Starving!', '#ff8c7a');
    }
  }
  if (nearestFireDistance(state.player.x, state.player.y) < 200) {
    state.player.health = Math.min(state.player.maxHealth, state.player.health + FIRE_HEAL_PER_SECOND * dt);
  }

  for (const wolf of state.wolves) {
    updateWolf(wolf, state.player, state.world, dt, (damage) => {
      state.player.health -= damage;
      state.player.hurtTimer = 0.4;
      audio.hurt();
      burst(state.particles, state.player.x, state.player.y, '#ff5a3c', 8, 110);
    });
  }
  state.wolves = state.wolves.filter((w) => !w.dead);

  for (let i = state.world.pickups.length - 1; i >= 0; i--) {
    const p = state.world.pickups[i];
    p.life -= dt;
    const d = Math.hypot(p.x - state.player.x, p.y - state.player.y);
    if (d < 120) {
      p.x += ((state.player.x - p.x) / d) * 280 * dt;
      p.y += ((state.player.y - p.y) / d) * 280 * dt;
    }
    if (d < 30) {
      addToInventory(state.inv, p.kind, p.amount);
      state.stats.gathered += p.amount;
      audio.pickup();
      addFloater(state.player.x, state.player.y - 36, `+${p.amount} ${p.kind}`, '#ffe9a8');
      state.world.pickups.splice(i, 1);
    } else if (p.life <= 0) {
      state.world.pickups.splice(i, 1);
    }
  }

  const node = nearestGatherable(state.world, state.player.x, state.player.y, 96);
  const pyre = nearestStructure(state.world, state.player.x, state.player.y, 96, 'pyre');
  if (node) {
    const spec = GATHER[node.kind];
    state.prompt = `E — ${spec.label}  (${node.hits}/${node.maxHits})   •   Click to swing`;
  } else if (pyre && !pyre.lit) {
    state.prompt = state.cycleTime < 8 || state.cycleTime > CYCLE_SECONDS - 8
      ? 'E — Light the Signal Pyre!'
      : 'The Signal Pyre waits for dawn';
  } else if (state.player.hunger < 35 && state.inv.berry > 0) {
    state.prompt = 'Hungry! Press F to eat a berry';
  } else if (!state.nightSpawned && state.cycleTime > 50 && state.world.structures.length === 0) {
    state.prompt = 'Dusk is coming — press 1 to build a Campfire (5 wood + 3 stone)';
  } else {
    state.prompt = '';
  }

  if (state.player.health <= 0) {
    state.player.health = 0;
    state.player.dead = true;
    state.phase = 'lost';
    audio.lose();
  }

  updateCamera(dt);
}

function updateCamera(dt) {
  const targetX = Math.max(0, Math.min(WORLD_W - VIEW_W, state.player.x - VIEW_W / 2));
  const targetY = Math.max(0, Math.min(WORLD_H - VIEW_H, state.player.y - VIEW_H / 2));
  const k = 1 - Math.pow(0.001, dt);
  state.camera.x += (targetX - state.camera.x) * k;
  state.camera.y += (targetY - state.camera.y) * k;
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  drawGame(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

updateCamera(1);
requestAnimationFrame(frame);
