// Node test for the pure rules module (game/src/rules.js).
// Run: node test/rules.test.mjs   (from game/)
import {
  createGame, update, drainEvents, tillTile, plantSeed, waterTile,
  harvestTile, contextAction, quickHarvest, buyItem, shipBasket,
  refillCan, selectSlot, useDust, basketValue, skipToNightEnd, speedOf,
} from '../src/rules.js';
import { CROPS, tileCenter } from '../src/config.js';

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed += 1; console.log(`ok   ${name}`); }
  else { failed += 1; console.log(`FAIL ${name} ${extra}`); }
}
function step(state, seconds, input = {}) {
  const n = Math.ceil(seconds * 60);
  for (let i = 0; i < n; i++) update(state, 1 / 60, input);
  drainEvents(state);
}

const tile = (s, col, row) => s.tiles[row * 6 + col];

// --- 1. till -> plant -> water -> ripe in 8s (unfavored) -> harvest -> ship -> credit ---
{
  const s = createGame(7);
  const t = tile(s, 0, 0);
  check('till bare ground', tillTile(s, t) && t.tilled);
  check('plant moonpetal costs 20', plantSeed(s, t, 'moonpetal') && s.starlight === 130);
  check('water sets timer', waterTile(s, t) && t.crop.waterTimer > 0);
  step(s, 4);
  check('not ripe at 4s unfavored', t.crop.progress < 1, `progress=${t.crop.progress}`);
  step(s, 4.2);
  check('ripe at ~8s unfavored', t.crop && t.crop.progress >= 1, `progress=${t.crop?.progress}`);
  check('harvest fills basket', harvestTile(s, t) && s.basket.length === 1);
  const before = s.starlight;
  check('ship empties basket', shipBasket(s) && s.basket.length === 0);
  step(s, 1.2);
  check('shipment credits starlight', s.starlight > before, `before=${before} after=${s.starlight}`);
  check('totalEarned tracks', s.totalEarned > 0);
}

// --- 2. phase bonus: favored phase grows 2x and sells +50% ---
{
  const s = createGame(7);
  s.night = 3; s.phase = 'Waxing'; // moonpetal favored
  const t = tile(s, 1, 0);
  tillTile(s, t); plantSeed(s, t, 'moonpetal'); waterTile(s, t);
  step(s, 4.2);
  check('favored phase ripe in ~4s (2x)', t.crop && t.crop.progress >= 1, `progress=${t.crop?.progress}`);
  harvestTile(s, t);
  // moonpetal sell 65 * 1.5 favored = 98 (rounded), chain x1
  check('favored sell +50%', s.basket[0].value === Math.round(65 * 1.5), `value=${s.basket[0]?.value}`);
}

// --- 3. Full Moon: everything grows 1.5x ---
{
  const s = createGame(7);
  s.night = 4; s.phase = 'Full';
  const t = tile(s, 0, 0);
  tillTile(s, t); plantSeed(s, t, 'comet_carrot'); waterTile(s, t); // grow 11s, unfavored
  step(s, 7.5);
  check('full moon 1.5x growth', t.crop && t.crop.progress >= 1, `progress=${t.crop?.progress}`);
}

// --- 4. can empties + refills ---
{
  const s = createGame(7);
  const t = tile(s, 0, 0);
  tillTile(s, t); plantSeed(s, t, 'moonpetal');
  for (let i = 0; i < 6; i++) { t.crop.waterTimer = 0; waterTile(s, t); }
  check('can empty after 6 waters', s.can === 0);
  check('watering with empty can fails', waterTile(s, t) === false);
  check('refill restores 6', refillCan(s) && s.can === 6);
}

// --- 5. moth nibble drops a crop one stage ---
{
  const s = createGame(7);
  s.night = 2; s.phase = 'New';
  const t = tile(s, 2, 0);
  tillTile(s, t); plantSeed(s, t, 'moonpetal');
  t.crop.progress = 0.6; t.crop.stage = 2;
  s.moths.push({ x: 400, y: 300, tx: 400, ty: 300, target: 2, state: 'nibble', timer: 0.1 });
  step(s, 0.5);
  check('moth nibbled crop back', t.crop.progress < 0.6 - 0.2, `progress=${t.crop.progress}`);
  check('moth left after nibbling', s.moths.length === 0);
}

// --- 6. star melon regrows once at 60% ---
{
  const s = createGame(7);
  const t = tile(s, 0, 0);
  tillTile(s, t); plantSeed(s, t, 'star_melon');
  t.crop.progress = 1; t.crop.stage = 3;
  harvestTile(s, t);
  check('melon regrows after first harvest', t.crop && t.crop.regrew && Math.abs(t.crop.progress - 0.6) < 0.001, `progress=${t.crop?.progress}`);
  t.crop.progress = 1; t.crop.stage = 3;
  harvestTile(s, t);
  check('melon gone after second harvest', t.crop === null);
}

// --- 7. shop buys ---
{
  const s = createGame(7);
  s.starlight = 10000;
  check('boots2 needs boots1', buyItem(s, 'boots2').ok === false);
  check('buy silver can', buyItem(s, 'silver_can').ok && s.canCapacity === 12 && s.can === 12);
  check('buy boots1 then boots2', buyItem(s, 'boots1').ok && buyItem(s, 'boots2').ok);
  check('buy lantern', buyItem(s, 'lantern').ok && s.owned.lantern === true);
  check('buy dust x5', buyItem(s, 'dust5').ok && s.dust === 5);
  check('buy scythe once only', buyItem(s, 'scythe').ok && buyItem(s, 'scythe').ok === false);
  check('buy treats adds stamina', (() => { s.stamina = 20; buyItem(s, 'treats'); return s.stamina === 80; })());
  check('broke buy fails', (() => { s.starlight = 10; return buyItem(s, 'scythe').ok === false; })());
}

// --- 8. bloom chain multiplies up to x8 ---
{
  const s = createGame(7);
  s.starlight = 10000;
  for (let i = 0; i < 3; i++) {
    const t = tile(s, i, 0);
    tillTile(s, t); plantSeed(s, t, 'moonpetal');
    t.crop.progress = 1; t.crop.stage = 3;
  }
  harvestTile(s, tile(s, 0, 0));
  harvestTile(s, tile(s, 1, 0));
  harvestTile(s, tile(s, 2, 0));
  check('chain x3 on third quick harvest', s.chain.mult === 3, `mult=${s.chain.mult}`);
  check('chain values multiply', s.basket[2].value === s.basket[0].value * 3, `${s.basket[2]?.value} vs ${s.basket[0]?.value}`);
  step(s, 2);
  check('chain resets after window', s.chain.mult === 1);
}

// --- 9. context action: till -> plant -> water -> harvest via SPACE ---
{
  const s = createGame(7);
  const c = tileCenter(0, 0);
  s.player.x = c.x; s.player.y = c.y;
  selectSlot(s, 4); // moonpetal
  check('context tills', contextAction(s) && tile(s, 0, 0).tilled);
  check('context plants', contextAction(s) && tile(s, 0, 0).crop);
  check('context waters', contextAction(s) && tile(s, 0, 0).crop.waterTimer > 0);
  tile(s, 0, 0).crop.progress = 1;
  check('context harvests ripe', contextAction(s) && s.basket.length === 1);
}

// --- 10. dust fertilizer + quick harvest ---
{
  const s = createGame(7);
  s.starlight = 10000;
  buyItem(s, 'dust5');
  const t = tile(s, 0, 0);
  tillTile(s, t); plantSeed(s, t, 'moonpetal');
  const c = tileCenter(0, 0);
  s.player.x = c.x; s.player.y = c.y;
  check('dust adds +50% progress', useDust(s) && Math.abs(t.crop.progress - 0.5) < 0.001);
  t.crop.progress = 1;
  check('R quick-harvests nearest ripe', quickHarvest(s) && s.basket.length === 1);
}

// --- 11. 7-night cycle reaches the final scorecard ---
{
  const s = createGame(7);
  for (let night = 1; night <= 7; night++) {
    check(`night ${night} phase is ${s.phase}`, typeof s.phase === 'string');
    skipToNightEnd(s);
    step(s, 0.2);
    if (night < 7) {
      check(`advanced to night ${night + 1}`, s.night === night + 1 && s.nightSummary && s.nightSummary.night === night, `night=${s.night}`);
    }
  }
  check('season over after night 7', s.over === true);
  check('final summary kept', s.nightSummary && s.nightSummary.night === 7);
}

// --- 12. stamina costs + slow when empty ---
{
  const s = createGame(7);
  const t = tile(s, 0, 0);
  s.stamina = 2;
  tillTile(s, t);
  check('till costs 3 stamina, floors at 0', s.stamina === 0);
  check('empty stamina halves speed', speedOf(s) === 110, `speed=${speedOf(s)}`);
  s.stamina = 100;
  check('full stamina full speed', speedOf(s) === 220, `speed=${speedOf(s)}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
