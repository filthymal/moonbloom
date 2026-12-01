// MOONBLOOM rules — the whole simulation as a PURE module (no Phaser).
// The Phaser scenes render this state and call these functions; the node
// test (test/rules.test.mjs) drives the same functions headlessly.
import {
  GRID, CROPS, CROP_ORDER, NIGHTS, NIGHT_SECONDS, START_STARLIGHT,
  CAN_BASE, CAN_SILVER, WATER_SECONDS, CHAIN_WINDOW, CHAIN_MAX,
  STAMINA_MAX, STAMINA_COST, STAMINA_REGEN, PLAYER_SPEED, DASH_MULT,
  MOTH_FIRST_NIGHT, MOTH_SPAWN_EVERY, SHARD_MIN, SHARD_MAX,
  SHOP, PLACES, tileCenter, tileIndex, phaseOfNight,
} from './config.js';

export { CROPS, CROP_ORDER, SHOP };

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed = 1234) {
  const rng = mulberry32(seed);
  const tiles = [];
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      tiles.push({ col, row, tilled: false, crop: null, sprinkler: false, sprinklerTimer: 0 });
    }
  }
  return {
    seed,
    rng,
    time: 0,
    night: 1,
    nightTime: 0,
    phase: phaseOfNight(1),
    starlight: START_STARLIGHT,
    totalEarned: 0,
    player: { x: 490, y: 620, vx: 0, vy: 0, facing: 'down', moving: false, dashCd: 0 },
    stamina: STAMINA_MAX,
    can: CAN_BASE,
    canCapacity: CAN_BASE,
    selectedSeed: 'moonpetal',
    selectedSlot: 4,
    dust: 0,
    sprinklers: 0,
    owned: {},
    tiles,
    moths: [],
    mothTimer: 8,
    cat: { x: 1080, y: 560, state: 'nap', tx: 1080, ty: 560, timer: 6, targetMoth: -1, digTimer: 18 },
    basket: [],
    shipments: [],
    chain: { count: 0, mult: 1, timer: 0 },
    stats: { planted: 0, harvested: 0, shipped: 0, mothsShooed: 0, shards: 0, bestChain: 0 },
    over: false,
    nightSummary: null,
    events: [],
  };
}

export function basketValue(state) {
  return state.basket.reduce((s, b) => s + b.value, 0);
}

export function speedOf(state) {
  let m = 1;
  if (state.owned.boots1) m += 0.25;
  if (state.owned.boots2) m += 0.25;
  if (state.stamina <= 0) m *= 0.5;
  return PLAYER_SPEED * m;
}

function emit(state, kind, tier, data = {}) {
  state.events.push({ kind, tier, ...data });
}

export function drainEvents(state) {
  const evs = state.events;
  state.events = [];
  return evs;
}

function phaseMult(state, cropType) {
  const crop = CROPS[cropType];
  if (crop.phase === state.phase) return 2;
  if (state.phase === 'Full') return 1.5;
  return 1;
}

function sellValue(state, cropType, sprinklerFed) {
  const crop = CROPS[cropType];
  let v = crop.sell;
  if (crop.phase === state.phase) v = Math.round(v * 1.5);
  if (cropType === 'nebula_berry' && sprinklerFed) v = Math.round(v * 1.5);
  if (state.owned.scythe) v = Math.round(v * 1.2);
  return v;
}

export function nearestTile(state, x, y, maxDist = 90) {
  let best = null;
  let bestD = maxDist;
  for (const t of state.tiles) {
    const c = tileCenter(t.col, t.row);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}

function nearestMoth(state, x, y, maxDist = 100) {
  let best = -1;
  let bestD = maxDist;
  state.moths.forEach((m, i) => {
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

function distTo(state, place) {
  return Math.hypot(state.player.x - place.x, state.player.y - place.y);
}

function spendStamina(state, amount) {
  state.stamina = Math.max(0, state.stamina - amount);
}

// ---- actions (called by the scene on key / click) ----

export function tillTile(state, tile) {
  if (!tile || tile.tilled) return false;
  spendStamina(state, STAMINA_COST.till);
  tile.tilled = true;
  emit(state, 'till', 'small', { x: tileCenter(tile.col, tile.row).x, y: tileCenter(tile.col, tile.row).y, text: 'Tilled' });
  return true;
}

export function plantSeed(state, tile, type = state.selectedSeed) {
  if (!tile || !tile.tilled || tile.crop) return false;
  const crop = CROPS[type];
  if (!crop || state.starlight < crop.cost) {
    emit(state, 'denied', 'small', { text: state.starlight < crop.cost ? 'Not enough ✦' : 'No seed', x: state.player.x, y: state.player.y - 30 });
    return false;
  }
  state.starlight -= crop.cost;
  spendStamina(state, STAMINA_COST.plant);
  tile.crop = { type, progress: 0, stage: 0, waterTimer: 0, sprinklerFed: false, regrew: false };
  state.stats.planted += 1;
  const c = tileCenter(tile.col, tile.row);
  emit(state, 'plant', 'small', { x: c.x, y: c.y, text: crop.name });
  return true;
}

export function waterTile(state, tile) {
  if (!tile || !tile.crop) return false;
  if (state.can <= 0) {
    emit(state, 'denied', 'small', { text: 'Can empty — refill at the moonwell', x: state.player.x, y: state.player.y - 30 });
    return false;
  }
  state.can -= 1;
  spendStamina(state, STAMINA_COST.water);
  tile.crop.waterTimer = WATER_SECONDS;
  const c = tileCenter(tile.col, tile.row);
  emit(state, 'water', 'small', { x: c.x, y: c.y, text: '💧' });
  return true;
}

export function harvestTile(state, tile) {
  if (!tile || !tile.crop || tile.crop.progress < 1) return false;
  const crop = tile.crop;
  // Bloom chain: harvests within CHAIN_WINDOW multiply up to x8.
  if (state.chain.timer > 0) state.chain.count += 1;
  else state.chain.count = 1;
  state.chain.timer = CHAIN_WINDOW;
  state.chain.mult = Math.min(state.chain.count, CHAIN_MAX);
  state.stats.bestChain = Math.max(state.stats.bestChain, state.chain.mult);
  const value = sellValue(state, crop.type, crop.sprinklerFed) * state.chain.mult;
  state.basket.push({ type: crop.type, value });
  state.stats.harvested += 1;
  spendStamina(state, STAMINA_COST.harvest);
  const c = tileCenter(tile.col, tile.row);
  emit(state, 'harvest', state.chain.mult >= 4 ? 'large' : 'medium', {
    x: c.x, y: c.y, text: `+${value}✦${state.chain.mult > 1 ? ` x${state.chain.mult}` : ''}`, amount: value,
  });
  if (crop.type === 'star_melon' && !crop.regrew) {
    crop.regrew = true;
    crop.progress = 0.6;
    crop.stage = 2;
    crop.waterTimer = 0;
    emit(state, 'regrow', 'medium', { x: c.x, y: c.y - 24, text: 'Star Melon regrows!' });
  } else {
    tile.crop = null;
  }
  return true;
}

export function quickHarvest(state) {
  let best = null;
  let bestD = 150;
  for (const t of state.tiles) {
    if (!t.crop || t.crop.progress < 1) continue;
    const c = tileCenter(t.col, t.row);
    const d = Math.hypot(c.x - state.player.x, c.y - state.player.y);
    if (d < bestD) { bestD = d; best = t; }
  }
  if (best) return harvestTile(state, best);
  return false;
}

export function useDust(state) {
  if (state.dust <= 0) return false;
  let best = null;
  let bestD = 160;
  for (const t of state.tiles) {
    if (!t.crop || t.crop.progress >= 1) continue;
    const c = tileCenter(t.col, t.row);
    const d = Math.hypot(c.x - state.player.x, c.y - state.player.y);
    if (d < bestD) { bestD = d; best = t; }
  }
  if (!best) return false;
  state.dust -= 1;
  best.crop.progress = Math.min(1, best.crop.progress + 0.5);
  best.crop.stage = Math.min(3, Math.floor(best.crop.progress * 4));
  const c = tileCenter(best.col, best.row);
  emit(state, 'dust', 'medium', { x: c.x, y: c.y, text: 'Comet Dust +50%' });
  return true;
}

export function shooMoth(state, index) {
  if (index < 0 || index >= state.moths.length) return false;
  const m = state.moths[index];
  state.moths.splice(index, 1);
  state.stats.mothsShooed += 1;
  state.starlight += 5;
  state.totalEarned += 5;
  emit(state, 'shoo', 'medium', { x: m.x, y: m.y, text: 'Shooed! +5✦' });
  return true;
}

export function shipBasket(state) {
  if (state.basket.length === 0) return false;
  const value = basketValue(state);
  state.shipments.push({ value, arrival: state.time + 1.0, x: PLACES.shrine.x, y: PLACES.shrine.y });
  state.basket = [];
  emit(state, 'ship', 'medium', { x: PLACES.shrine.x, y: PLACES.shrine.y - 40, text: `Shipping ${value}✦…` });
  return true;
}

export function refillCan(state) {
  if (state.can >= state.canCapacity) return false;
  state.can = state.canCapacity;
  emit(state, 'refill', 'small', { x: PLACES.well.x, y: PLACES.well.y - 50, text: 'Can refilled' });
  return true;
}

// Context action: SPACE / click. Resolves by what is nearest the player.
export function contextAction(state) {
  const p = state.player;
  const mi = nearestMoth(state, p.x, p.y, 100);
  if (mi >= 0) return shooMoth(state, mi);
  if (distTo(state, PLACES.shrine) < 95 && state.basket.length > 0) return shipBasket(state);
  if (distTo(state, PLACES.well) < 85) return refillCan(state);
  const tile = nearestTile(state, p.x, p.y, 85);
  if (!tile) return false;
  if (tile.crop && tile.crop.progress >= 1) {
    if (state.owned.scythe) {
      let any = false;
      for (const t of state.tiles) {
        if (Math.abs(t.col - tile.col) <= 1 && Math.abs(t.row - tile.row) <= 1) any = harvestTile(state, t) || any;
      }
      return any;
    }
    return harvestTile(state, tile);
  }
  if (tile.crop) {
    if (tile.crop.waterTimer <= 0) return waterTile(state, tile);
    return false;
  }
  if (tile.tilled) return plantSeed(state, tile);
  return tillTile(state, tile);
}

export function selectSlot(state, slot) {
  state.selectedSlot = slot;
  if (slot >= 4 && slot <= 7) state.selectedSeed = CROP_ORDER[slot - 4];
}

export function buyItem(state, id) {
  const item = SHOP.find((s) => s.id === id);
  if (!item) return { ok: false, reason: 'unknown item' };
  if (!item.repeatable && state.owned[id]) return { ok: false, reason: 'already owned' };
  if (item.needs && !state.owned[item.needs]) return { ok: false, reason: `needs ${item.needs}` };
  if (state.starlight < item.cost) return { ok: false, reason: 'not enough ✦' };
  state.starlight -= item.cost;
  switch (id) {
    case 'silver_can':
      state.owned.silver_can = true;
      state.canCapacity = CAN_SILVER;
      state.can = CAN_SILVER;
      break;
    case 'boots1': state.owned.boots1 = true; break;
    case 'boots2': state.owned.boots2 = true; break;
    case 'scythe': state.owned.scythe = true; break;
    case 'sprinkler': {
      state.sprinklers += 1;
      // Placed at once on the nearest tile to the player.
      const tile = nearestTile(state, state.player.x, state.player.y, 2000);
      if (tile) { tile.sprinkler = true; tile.sprinklerTimer = 0; }
      break;
    }
    case 'dust5': state.dust += 5; break;
    case 'lantern': state.owned.lantern = true; break;
    case 'treats':
      state.stamina = Math.min(STAMINA_MAX, state.stamina + 60);
      state.cat.digTimer = 0.5; // Luna digs at once
      break;
    default: break;
  }
  emit(state, 'buy', 'medium', { x: state.player.x, y: state.player.y - 30, text: `${item.name} bought!` });
  return { ok: true };
}

// ---- per-frame simulation ----

export function update(state, dt, input = {}) {
  if (state.over) return;
  state.time += dt;

  // --- movement ---
  const p = state.player;
  p.dashCd = Math.max(0, p.dashCd - dt);
  let dx = input.dx || 0;
  let dy = input.dy || 0;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  const dashing = input.dash && p.dashCd <= 0 && len > 0;
  if (dashing) p.dashCd = 1;
  const speed = speedOf(state) * (dashing ? DASH_MULT : 1);
  p.x = Math.max(40, Math.min(1240, p.x + dx * speed * dt));
  p.y = Math.max(150, Math.min(690, p.y + dy * speed * dt));
  p.moving = len > 0;
  if (dy < -0.3) p.facing = 'up';
  else if (dy > 0.3) p.facing = 'down';
  else if (dx < -0.3) p.facing = 'left';
  else if (dx > 0.3) p.facing = 'right';

  // --- stamina regen ---
  state.stamina = Math.min(STAMINA_MAX, state.stamina + STAMINA_REGEN * dt);

  // --- chain decay ---
  if (state.chain.timer > 0) {
    state.chain.timer -= dt;
    if (state.chain.timer <= 0) { state.chain.count = 0; state.chain.mult = 1; }
  }

  // --- crops grow only while watered ---
  for (const t of state.tiles) {
    const c = t.crop;
    if (!c || c.progress >= 1) continue;
    if (c.waterTimer > 0) {
      c.waterTimer -= dt;
      c.progress = Math.min(1, c.progress + (dt / CROPS[c.type].growSec) * phaseMult(state, c.type));
      c.stage = Math.min(3, Math.floor(c.progress * 4));
      if (c.progress >= 1) {
        const cc = tileCenter(t.col, t.row);
        emit(state, 'ripe', 'small', { x: cc.x, y: cc.y - 20, text: `${CROPS[c.type].name} ripe!` });
      }
    }
    // sprinklers water their 3x3 every 5s
    if (t.sprinkler) {
      t.sprinklerTimer -= dt;
      if (t.sprinklerTimer <= 0) {
        t.sprinklerTimer = 5;
        for (const o of state.tiles) {
          if (Math.abs(o.col - t.col) <= 1 && Math.abs(o.row - t.row) <= 1 && o.crop) {
            o.crop.waterTimer = Math.max(o.crop.waterTimer, WATER_SECONDS);
            o.crop.sprinklerFed = true;
          }
        }
        const cc = tileCenter(t.col, t.row);
        emit(state, 'sprinkler', 'small', { x: cc.x, y: cc.y, text: '💧' });
      }
    }
  }

  // --- shipments arrive (orbs float up, then credit) ---
  for (let i = state.shipments.length - 1; i >= 0; i--) {
    const s = state.shipments[i];
    if (state.time >= s.arrival) {
      state.shipments.splice(i, 1);
      state.starlight += s.value;
      state.totalEarned += s.value;
      state.stats.shipped += s.value;
      emit(state, 'credit', 'large', { x: PLACES.shrine.x, y: PLACES.shrine.y - 60, text: `+${s.value}✦`, amount: s.value });
    }
  }

  // --- moths (after Night 1; lantern repels) ---
  if (state.night >= MOTH_FIRST_NIGHT && !state.owned.lantern) {
    state.mothTimer -= dt;
    const cap = 1 + state.night;
    if (state.mothTimer <= 0 && state.moths.length < cap) {
      state.mothTimer = MOTH_SPAWN_EVERY;
      const planted = state.tiles.filter((t) => t.crop && t.crop.progress < 1);
      if (planted.length > 0) {
        const target = planted[Math.floor(state.rng() * planted.length)];
        const c = tileCenter(target.col, target.row);
        state.moths.push({ x: 640 + (state.rng() - 0.5) * 900, y: 60, tx: c.x, ty: c.y - 20, target: tileIndex(target.col, target.row), state: 'fly', timer: 0 });
        emit(state, 'moth', 'small', { x: c.x, y: c.y - 40, text: 'A Shadow Moth!' });
      }
    }
  }
  for (let i = state.moths.length - 1; i >= 0; i--) {
    const m = state.moths[i];
    if (m.state === 'fly') {
      const d = Math.hypot(m.tx - m.x, m.ty - m.y);
      const step = 90 * dt;
      if (d <= step) { m.x = m.tx; m.y = m.ty; m.state = 'nibble'; m.timer = 1.5; }
      else { m.x += ((m.tx - m.x) / d) * step; m.y += ((m.ty - m.y) / d) * step; }
    } else {
      m.timer -= dt;
      if (m.timer <= 0) {
        // Nibble: crop drops one stage.
        const t = state.tiles[m.target];
        if (t && t.crop) {
          t.crop.progress = Math.max(0, t.crop.progress - 0.34);
          t.crop.stage = Math.min(3, Math.floor(t.crop.progress * 4));
          const c = tileCenter(t.col, t.row);
          emit(state, 'nibble', 'medium', { x: c.x, y: c.y - 20, text: 'Moth nibbled!' });
        }
        state.moths.splice(i, 1);
      }
    }
  }

  // --- Luna the cat: naps, wanders, pounces moths, digs moon shards ---
  const cat = state.cat;
  cat.timer -= dt;
  if (cat.state === 'nap' && cat.timer <= 0) { cat.state = 'wander'; cat.timer = 8 + state.rng() * 6; }
  else if (cat.state === 'wander') {
    if (cat.timer <= 0) {
      cat.tx = 900 + state.rng() * 300;
      cat.ty = 480 + state.rng() * 160;
      cat.timer = 4 + state.rng() * 5;
    }
    const d = Math.hypot(cat.tx - cat.x, cat.ty - cat.y);
    if (d > 4) { cat.x += ((cat.tx - cat.x) / d) * 70 * dt; cat.y += ((cat.ty - cat.y) / d) * 70 * dt; }
    // Pounce a nearby moth.
    const mi = nearestMoth(state, cat.x, cat.y, 120);
    if (mi >= 0) {
      const m = state.moths[mi];
      state.moths.splice(mi, 1);
      state.stats.mothsShooed += 1;
      emit(state, 'pounce', 'medium', { x: m.x, y: m.y, text: 'Luna pounced a moth!' });
      cat.state = 'nap';
      cat.timer = 5;
    }
  }
  cat.digTimer -= dt;
  if (cat.digTimer <= 0) {
    cat.digTimer = 16 + state.rng() * 10;
    const amount = SHARD_MIN + Math.floor(state.rng() * (SHARD_MAX - SHARD_MIN + 1));
    state.starlight += amount;
    state.totalEarned += amount;
    state.stats.shards += amount;
    emit(state, 'shard', 'large', { x: cat.x, y: cat.y - 30, text: `Moon shard +${amount}✦`, amount });
  }

  // --- auto-refill at the moonwell ---
  if (distTo(state, PLACES.well) < 85 && state.can < state.canCapacity) {
    refillCan(state);
  }

  // --- night timer ---
  state.nightTime += dt;
  if (state.nightTime >= NIGHT_SECONDS) {
    endNight(state);
  }
}

function endNight(state) {
  const summary = {
    night: state.night,
    phase: state.phase,
    starlight: state.starlight,
    totalEarned: state.totalEarned,
    harvested: state.stats.harvested,
    shipped: state.stats.shipped,
  };
  state.nightSummary = summary;
  state.moths = [];
  state.shipments = [];
  // Unshipped basket carries over; crops keep growing next night.
  if (state.night >= NIGHTS) {
    state.over = true;
    emit(state, 'seasonEnd', 'large', { text: 'Season complete!' });
  } else {
    state.night += 1;
    state.nightTime = 0;
    state.phase = phaseOfNight(state.night);
    state.mothTimer = 8;
    emit(state, 'nightEnd', 'large', { text: `Night ${summary.night} complete` });
  }
}

export function skipToNightEnd(state) {
  state.nightTime = NIGHT_SECONDS - 0.01;
}
