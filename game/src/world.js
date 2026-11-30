// Emberfall — world generation: pines, rocks, berry bushes, pond and clearing.
// One clear job: build the Hollow from a seed and answer "what is near here?".

import { WORLD_W, WORLD_H } from './config.js';
import { mulberry32, rangeRandom, intRandom } from './random.js';

export function generateWorld(seed) {
  const rand = mulberry32(seed);
  const nodes = [];
  const clearing = { x: WORLD_W / 2, y: WORLD_H / 2, r: 190 };

  function farFromClearing(x, y, margin) {
    const dx = x - clearing.x;
    const dy = y - clearing.y;
    return Math.hypot(dx, dy) > clearing.r + margin;
  }

  for (let i = 0; i < 150; i++) {
    const x = rangeRandom(rand, 60, WORLD_W - 60);
    const y = rangeRandom(rand, 60, WORLD_H - 60);
    if (!farFromClearing(x, y, 30)) continue;
    nodes.push({
      kind: 'tree',
      x,
      y,
      size: rangeRandom(rand, 0.85, 1.35),
      hits: 3,
      maxHits: 3,
      sway: rand() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 46; i++) {
    const x = rangeRandom(rand, 60, WORLD_W - 60);
    const y = rangeRandom(rand, 60, WORLD_H - 60);
    if (!farFromClearing(x, y, 10)) continue;
    nodes.push({
      kind: 'rock',
      x,
      y,
      size: rangeRandom(rand, 0.8, 1.3),
      hits: 3,
      maxHits: 3,
      sway: 0,
    });
  }
  for (let i = 0; i < 34; i++) {
    const x = rangeRandom(rand, 80, WORLD_W - 80);
    const y = rangeRandom(rand, 80, WORLD_H - 80);
    if (!farFromClearing(x, y, 10)) continue;
    nodes.push({
      kind: 'bush',
      x,
      y,
      size: rangeRandom(rand, 0.9, 1.25),
      hits: 2,
      maxHits: 2,
      sway: rand() * Math.PI * 2,
    });
  }

  const grassTufts = [];
  for (let i = 0; i < 420; i++) {
    grassTufts.push({
      x: rangeRandom(rand, 20, WORLD_W - 20),
      y: rangeRandom(rand, 20, WORLD_H - 20),
      s: rangeRandom(rand, 0.6, 1.4),
      tone: intRandom(rand, 0, 2),
    });
  }
  const flowers = [];
  for (let i = 0; i < 90; i++) {
    flowers.push({
      x: rangeRandom(rand, 30, WORLD_W - 30),
      y: rangeRandom(rand, 30, WORLD_H - 30),
      color: ['#e8a7c3', '#f2d06b', '#c9b8ff'][intRandom(rand, 0, 2)],
    });
  }

  return {
    seed,
    clearing,
    nodes,
    grassTufts,
    flowers,
    pond: { x: 420, y: 1420, rx: 220, ry: 130 },
    structures: [],
    pickups: [],
  };
}

export function nearestGatherable(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const node of world.nodes) {
    if (node.hits <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

export function nearestStructure(world, x, y, maxDist, kind) {
  let best = null;
  let bestDist = maxDist;
  for (const s of world.structures) {
    if (kind && s.kind !== kind) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export function isBlockedByStructure(world, x, y, radius) {
  for (const s of world.structures) {
    if (s.kind !== 'palisade') continue;
    if (Math.abs(x - s.x) < 34 + radius && Math.abs(y - s.y) < 14 + radius) return true;
  }
  return false;
}

export function clampToWorld(x, y, radius) {
  return {
    x: Math.max(radius + 8, Math.min(WORLD_W - radius - 8, x)),
    y: Math.max(radius + 8, Math.min(WORLD_H - radius - 8, y)),
  };
}
