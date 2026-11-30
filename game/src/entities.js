// Emberfall — the living things: Wren the lantern-keeper, gloamwolves, particles.
// One clear job: create them, move them, hurt them, and say when they are gone.

import {
  PLAYER_SPEED,
  PLAYER_RADIUS,
  WOLF_SPEED,
  WOLF_RADIUS,
  WOLF_BITE_DAMAGE,
  WOLF_BITE_COOLDOWN,
  WORLD_W,
  WORLD_H,
} from './config.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    radius: PLAYER_RADIUS,
    angle: -Math.PI / 2,
    health: 100,
    maxHealth: 100,
    hunger: 100,
    maxHunger: 100,
    torches: 0,
    swingTimer: 0,
    swingAngle: 0,
    hurtTimer: 0,
    walkPhase: 0,
    moving: false,
    dead: false,
  };
}

export function createWolf(x, y, day) {
  return {
    x,
    y,
    radius: WOLF_RADIUS,
    health: 30 + day * 6,
    maxHealth: 30 + day * 6,
    speed: WOLF_SPEED + day * 4,
    biteTimer: 0,
    angle: 0,
    howlTimer: 0,
    flash: 0,
    dead: false,
    state: 'hunt',
  };
}

export function spawnWolfPack(world, day, count, rand) {
  const wolves = [];
  for (let i = 0; i < count; i++) {
    const edge = Math.floor(rand() * 4);
    let x;
    let y;
    if (edge === 0) { x = rand() * WORLD_W; y = 40; }
    else if (edge === 1) { x = rand() * WORLD_W; y = WORLD_H - 40; }
    else if (edge === 2) { x = 40; y = rand() * WORLD_H; }
    else { x = WORLD_W - 40; y = rand() * WORLD_H; }
    wolves.push(createWolf(x, y, day));
  }
  return wolves;
}

export function updatePlayer(player, move, dt, world, blocked) {
  const nx = player.x + move.x * PLAYER_SPEED * dt;
  const ny = player.y + move.y * PLAYER_SPEED * dt;
  player.moving = move.x !== 0 || move.y !== 0;
  if (player.moving) {
    player.walkPhase += dt * 11;
    player.angle = Math.atan2(move.y, move.x);
  }
  const clampedX = Math.max(24, Math.min(WORLD_W - 24, nx));
  const clampedY = Math.max(24, Math.min(WORLD_H - 24, ny));
  if (!blocked(clampedX, player.y, player.radius)) player.x = clampedX;
  if (!blocked(player.x, clampedY, player.radius)) player.y = clampedY;
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.hurtTimer > 0) player.hurtTimer -= dt;
}

function nearestFire(world, x, y) {
  let best = Infinity;
  for (const s of world.structures) {
    if (s.kind !== 'campfire' && s.kind !== 'pyre') continue;
    if (!s.lit) continue;
    best = Math.min(best, Math.hypot(s.x - x, s.y - y));
  }
  return best;
}

export function updateWolf(wolf, player, world, dt, onBite) {
  if (wolf.dead) return;
  if (wolf.flash > 0) wolf.flash -= dt;
  if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
  if (wolf.howlTimer > 0) wolf.howlTimer -= dt;

  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const dist = Math.hypot(dx, dy) || 1;
  const fireDist = nearestFire(world, wolf.x, wolf.y);

  if (fireDist < 150 && dist > 120) {
    wolf.state = 'flee';
  } else if (dist < 260) {
    wolf.state = 'hunt';
  }

  let mx = 0;
  let my = 0;
  if (wolf.state === 'flee') {
    mx = -dx / dist;
    my = -dy / dist;
  } else {
    mx = dx / dist;
    my = dy / dist;
  }
  wolf.x += mx * wolf.speed * dt;
  wolf.y += my * wolf.speed * dt;
  wolf.x = Math.max(24, Math.min(WORLD_W - 24, wolf.x));
  wolf.y = Math.max(24, Math.min(WORLD_H - 24, wolf.y));
  wolf.angle = Math.atan2(my, mx);

  if (dist < wolf.radius + player.radius + 6 && wolf.biteTimer <= 0) {
    wolf.biteTimer = WOLF_BITE_COOLDOWN;
    onBite(WOLF_BITE_DAMAGE);
  }
}

export function damageWolf(wolf, amount, fromX, fromY) {
  wolf.health -= amount;
  wolf.flash = 0.15;
  const dx = wolf.x - fromX;
  const dy = wolf.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  wolf.x += (dx / d) * 26;
  wolf.y += (dy / d) * 26;
  if (wolf.health <= 0) wolf.dead = true;
  return wolf.dead;
}

export function createParticles() {
  return [];
}

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function spawnPickup(world, x, y, kind, amount) {
  world.pickups.push({
    x: x + (Math.random() - 0.5) * 36,
    y: y + (Math.random() - 0.5) * 36,
    kind,
    amount,
    bob: Math.random() * Math.PI * 2,
    life: 25,
  });
}
