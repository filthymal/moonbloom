// MOONBLOOM: Night Garden — all tuning numbers + layout. No Phaser here,
// so the rules module and the scenes share one source of truth.
export const GAME_W = 1280;
export const GAME_H = 720;

export const NIGHTS = 7;
export const NIGHT_SECONDS = 60;
export const START_STARLIGHT = 150;
export const GOAL_STARLIGHT = 12000;

// The 7 nights cycle New -> Waxing -> Full -> Waning -> New ... (cyclically),
// starting at Waning so Night 4 lands on the Full Moon.
export const NIGHT_PHASES = ['Waning', 'New', 'Waxing', 'Full', 'Waning', 'New', 'Waxing'];
export const PHASE_ICONS = { New: '🌑', Waxing: '🌒', Full: '🌕', Waning: '🌘' };
export const PHASE_ORDER = ['New', 'Waxing', 'Full', 'Waning'];

export const RANKS = [
  { at: 6000, name: 'Sprout Keeper' },
  { at: 12000, name: 'Moon Gardener' },
  { at: 20000, name: 'Radiant Keeper' },
];

export const GRID = {
  cols: 6,
  rows: 5,
  tile: 62,
  gap: 6,
  originX: 292,
  originY: 232,
};

export const CROPS = {
  moonpetal:    { name: 'Moonpetal',    cost: 20,  growSec: 8,  sell: 65,  phase: 'Waxing', color: 0xc9a7ff, css: '#c9a7ff', glow: '#b78cff' },
  comet_carrot: { name: 'Comet Carrot', cost: 45,  growSec: 11, sell: 130, phase: 'New',    color: 0xffb347, css: '#ffb347', glow: '#ff9d2e' },
  star_melon:   { name: 'Star Melon',   cost: 70,  growSec: 14, sell: 200, phase: 'Full',   color: 0x7dffb0, css: '#7dffb0', glow: '#4dffa0' },
  nebula_berry: { name: 'Nebula Berry', cost: 120, growSec: 17, sell: 420, phase: 'Waning', color: 0xff7ad9, css: '#ff7ad9', glow: '#ff4fd0' },
};
export const CROP_ORDER = ['moonpetal', 'comet_carrot', 'star_melon', 'nebula_berry'];
export const CROP_STAGES = ['seed', 'sprout', 'leafy', 'ripe'];

export const CAN_BASE = 6;
export const CAN_SILVER = 12;
export const WATER_SECONDS = 12; // one watering keeps a crop growing this long
export const CHAIN_WINDOW = 1.8;
export const CHAIN_MAX = 8;
export const STAMINA_MAX = 100;
export const STAMINA_COST = { till: 3, plant: 1, water: 2, harvest: 1 };
export const STAMINA_REGEN = 2; // per second
export const PLAYER_SPEED = 220;
export const DASH_MULT = 1.8;

export const MOTH_FIRST_NIGHT = 2; // moths arrive after Night 1
export const MOTH_SPAWN_EVERY = 11; // seconds
export const SHARD_MIN = 40;
export const SHARD_MAX = 120;

export const SHOP = [
  { id: 'silver_can', name: 'Silver Can', desc: 'Can holds 12 waters', cost: 350 },
  { id: 'boots1', name: 'Lunar Boots I', desc: '+25% walk speed', cost: 300 },
  { id: 'boots2', name: 'Lunar Boots II', desc: '+25% walk speed', cost: 700, needs: 'boots1' },
  { id: 'scythe', name: 'Starlight Scythe', desc: 'Harvest 3x3, +20% value', cost: 600 },
  { id: 'sprinkler', name: 'Moon Sprinkler', desc: 'Waters 3x3 every 5s, placed at once', cost: 450, repeatable: true },
  { id: 'dust5', name: 'Comet Dust x5', desc: 'Fertilizer: +50% growth (slot 8)', cost: 200, repeatable: true },
  { id: 'lantern', name: 'Firefly Lantern', desc: 'Moths stay away', cost: 400 },
  { id: 'treats', name: 'Cat Treats', desc: '+60 stamina, Luna digs at once', cost: 150, repeatable: true },
];

export const PLACES = {
  well: { x: 120, y: 300, r: 80 },
  stall: { x: 1150, y: 210, r: 90 },
  shrine: { x: 830, y: 380, r: 90 },
  cottage: { x: 1130, y: 600, r: 90 },
};

export const PALETTE = {
  sky: '#1b2340',
  grass: '#2e4a3a',
  path: '#4a3f63',
  soil: '#3a2a1e',
  wetSoil: '#241812',
  stone: '#6b6f8e',
  hudBg: 'rgba(10, 14, 32, 0.82)',
  gold: '#ffd76a',
  text: '#f4f1ff',
  dim: '#a9b0d6',
};

export function tileCenter(col, row) {
  return {
    x: GRID.originX + col * (GRID.tile + GRID.gap) + GRID.tile / 2,
    y: GRID.originY + row * (GRID.tile + GRID.gap) + GRID.tile / 2,
  };
}

export function tileIndex(col, row) {
  return row * GRID.cols + col;
}

export function phaseOfNight(night) {
  return NIGHT_PHASES[(night - 1) % NIGHT_PHASES.length];
}

export function rankFor(total) {
  let rank = { at: 0, name: 'Seedling' };
  for (const r of RANKS) if (total >= r.at) rank = r;
  return rank;
}
