// Emberfall — inventory, recipes and building.
// One clear job: hold what Wren carries, spend it on recipes, place what she builds.

import { RECIPES, COST } from './config.js';
import { nearestStructure } from './world.js';

export function createInventory() {
  return { wood: 0, stone: 0, berry: 0, meal: 0 };
}

export function addToInventory(inv, kind, amount) {
  inv[kind] = (inv[kind] || 0) + amount;
}

export function canAfford(inv, cost) {
  for (const key of Object.keys(cost)) {
    if ((inv[key] || 0) < cost[key]) return false;
  }
  return true;
}

export function spendInventory(inv, cost) {
  for (const key of Object.keys(cost)) {
    inv[key] -= cost[key];
  }
}

export function recipeAvailable(recipeKey, inv, world, player) {
  const recipe = RECIPES[recipeKey];
  if (!recipe) return { ok: false, reason: 'No such recipe' };
  if (!canAfford(inv, recipe.cost)) return { ok: false, reason: 'Not enough resources' };
  if (recipe.needsFire) {
    const fire = nearestStructure(world, player.x, player.y, 170, 'campfire');
    if (!fire) return { ok: false, reason: 'Needs a campfire nearby' };
  }
  if (recipeKey === 'campfire' || recipeKey === 'pyre') {
    const other = nearestStructure(world, player.x, player.y, 90);
    if (other) return { ok: false, reason: 'Too close to another build' };
  }
  return { ok: true, reason: '' };
}

export function craft(recipeKey, inv, world, player) {
  const recipe = RECIPES[recipeKey];
  const check = recipeAvailable(recipeKey, inv, world, player);
  if (!check.ok) return check;
  spendInventory(inv, recipe.cost);
  if (recipeKey === 'meal') {
    addToInventory(inv, 'meal', 1);
    return { ok: true, reason: 'Cooked a meal' };
  }
  if (recipeKey === 'torch') {
    player.torches += 1;
    return { ok: true, reason: 'Lit a torch' };
  }
  const angle = player.angle;
  const px = player.x + Math.cos(angle) * 52;
  const py = player.y + Math.sin(angle) * 52;
  world.structures.push({
    kind: recipeKey,
    x: px,
    y: py,
    lit: recipeKey === 'campfire' || recipeKey === 'pyre',
    flame: Math.random() * Math.PI * 2,
    builtAt: 0,
  });
  return { ok: true, reason: `Built a ${recipe.name}` };
}

export function eatBerry(inv, player) {
  if ((inv.berry || 0) <= 0) return { ok: false, reason: 'No berries to eat' };
  inv.berry -= 1;
  player.hunger = Math.min(player.maxHunger, player.hunger + COST.berryFood);
  return { ok: true, reason: 'Ate a berry  (+20 hunger)' };
}

export function eatMeal(inv, player) {
  if ((inv.meal || 0) <= 0) return { ok: false, reason: 'No meals to eat' };
  inv.meal -= 1;
  player.hunger = Math.min(player.maxHunger, player.hunger + COST.mealFood);
  player.health = Math.min(player.maxHealth, player.health + COST.mealHeal);
  return { ok: true, reason: 'Ate a cooked meal  (+55 hunger, +15 health)' };
}

export function inventoryCount(inv) {
  return inv.wood + inv.stone + inv.berry + inv.meal;
}
