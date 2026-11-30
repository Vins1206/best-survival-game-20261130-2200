// Emberfall — tuning, recipes and world constants.
// One clear job: every number the game balances on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;
export const WORLD_H = 1800;

export const DAY_SECONDS = 78;
export const NIGHT_SECONDS = 48;
export const CYCLE_SECONDS = DAY_SECONDS + NIGHT_SECONDS;
export const WIN_DAY = 4;

export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 16;
export const WOLF_SPEED = 178;
export const WOLF_RADIUS = 17;
export const ATTACK_RANGE = 74;
export const ATTACK_ARC = 1.9;
export const ATTACK_COOLDOWN = 0.42;

export const HUNGER_DRAIN_PER_SECOND = 0.42;
export const NIGHT_HUNGER_MULTIPLIER = 1.5;
export const STARVE_DAMAGE_PER_SECOND = 2.0;
export const FIRE_HEAL_PER_SECOND = 1.2;
export const WOLF_BITE_DAMAGE = 12;
export const WOLF_BITE_COOLDOWN = 0.9;

export const CAMPFIRE_LIGHT_RADIUS = 230;
export const LANTERN_LIGHT_RADIUS = 150;
export const TORCH_LIGHT_RADIUS = 110;
export const WOLF_FIRE_AVOID_RADIUS = 150;

export const RECIPES = {
  campfire: {
    key: '1',
    name: 'Campfire',
    cost: { wood: 5, stone: 3 },
    hint: '1 Campfire (5 wood + 3 stone)',
  },
  torch: {
    key: '2',
    name: 'Torch',
    cost: { wood: 2, berry: 1 },
    hint: '2 Torch (2 wood + 1 berry)',
  },
  palisade: {
    key: '3',
    name: 'Palisade',
    cost: { wood: 4 },
    hint: '3 Palisade (4 wood)',
  },
  meal: {
    key: '4',
    name: 'Cooked Meal',
    cost: { berry: 2 },
    needsFire: true,
    hint: '4 Meal (2 berries, at a fire)',
  },
  pyre: {
    key: '5',
    name: 'Signal Pyre',
    cost: { wood: 10, stone: 6 },
    hint: '5 Signal Pyre (10 wood + 6 stone)',
  },
};

export const GATHER = {
  tree: { hits: 3, yield: { wood: 2 }, label: 'Chop Pine' },
  rock: { hits: 3, yield: { stone: 2 }, label: 'Mine Stone' },
  bush: { hits: 2, yield: { berry: 3 }, label: 'Pick Berries' },
};

export const COST = {
  berryFood: 20,
  mealFood: 55,
  mealHeal: 15,
};

export const COLORS = {
  grassDay: '#5d8a4a',
  grassNight: '#2c4636',
  dirt: '#8a6b46',
  pine: '#2e5d33',
  pineDark: '#234826',
  trunk: '#6b4a2b',
  rock: '#8d8d94',
  berry: '#c94f6d',
  water: '#4d7ea8',
  playerCloak: '#d97b2f',
  playerHood: '#b85c1e',
  wolf: '#3a3348',
  wolfEye: '#ffb347',
  fireCore: '#ffd76a',
  fireMid: '#ff8c2e',
  fireEdge: '#e5481e',
};
