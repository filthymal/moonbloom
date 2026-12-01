// MOONBLOOM HUD — anchored top bar + hotbar + meters, refreshed by diffing
// the rules state (only changed texts are re-set). No Phaser logic lives in
// the rules module; this is the only file that knows the HUD layout.
import {
  GAME_W, NIGHTS, NIGHT_PHASES, PHASE_ICONS, CROPS, CROP_ORDER,
  RANKS, GOAL_STARLIGHT, STAMINA_MAX, rankFor,
} from './config.js';
import { basketValue } from './rules.js';

const FONT = 'Georgia, serif';

export function createHud(scene, audio) {
  const g = scene.add;
  const depth = 80;

  // --- top bar ---
  const bar = g.rectangle(0, 0, GAME_W, 64, 0x0a0e20, 0.82).setOrigin(0, 0).setDepth(depth);
  g.rectangle(0, 64, GAME_W, 2, 0x3a3f5e, 1).setOrigin(0, 0).setDepth(depth);

  const nightText = g.text(16, 8, '', { fontFamily: FONT, fontSize: '22px', color: '#f4f1ff' }).setDepth(depth);
  const phaseText = g.text(16, 34, '', { fontFamily: FONT, fontSize: '15px', color: '#a9b0d6' }).setDepth(depth);
  const starText = g.text(300, 8, '', { fontFamily: FONT, fontSize: '24px', color: '#ffd76a' }).setDepth(depth);
  const goalText = g.text(300, 36, '', { fontFamily: FONT, fontSize: '13px', color: '#a9b0d6' }).setDepth(depth);

  // season goal bar with rank markers
  const goalBarBg = g.rectangle(640, 18, 260, 12, 0x2a2a4e, 1).setDepth(depth);
  const goalBar = g.rectangle(640, 18, 0, 12, 0xffd76a, 1).setOrigin(0, 0.5).setDepth(depth);
  const goalBarX = 640 - 130;
  goalBar.setPosition(goalBarX, 18);
  const rankMarks = RANKS.map((r) => {
    const x = goalBarX + (r.at / 20000) * 260;
    g.rectangle(x, 18, 2, 18, 0xffffff, 0.9).setDepth(depth);
    return g.text(x, 34, r.name, { fontFamily: FONT, fontSize: '10px', color: '#a9b0d6' })
      .setOrigin(0.5, 0).setDepth(depth);
  });

  // 7-night phase calendar strip
  const calX = 860;
  const calCells = NIGHT_PHASES.map((ph, i) => {
    const x = calX + i * 46;
    const cell = g.rectangle(x, 26, 40, 40, 0x1a2044, 0.9).setDepth(depth);
    g.rectangle(x, 26, 40, 40, 0x000000, 0).setStrokeStyle(1, 0x3a3f5e).setDepth(depth);
    const icon = g.text(x, 14, PHASE_ICONS[ph], { fontSize: '18px' }).setOrigin(0.5, 0).setDepth(depth);
    const n = g.text(x, 36, `N${i + 1}`, { fontFamily: FONT, fontSize: '10px', color: '#a9b0d6' })
      .setOrigin(0.5, 0).setDepth(depth);
    return { cell, icon, n, phase: ph };
  });

  // mute button
  const muteBtn = g.text(1230, 20, '🔊', { fontSize: '22px' }).setOrigin(0.5).setDepth(depth)
    .setInteractive({ useHandCursor: true });
  muteBtn.on('pointerdown', () => {
    const m = audio.toggleMute();
    muteBtn.setText(m ? '🔇' : '🔊');
  });

  // --- stamina bar (bottom-left) ---
  const stamBg = g.rectangle(16, 676, 180, 12, 0x2a2a4e, 1).setOrigin(0, 0.5).setDepth(depth);
  const stamBar = g.rectangle(16, 676, 180, 12, 0x7dffb0, 1).setOrigin(0, 0.5).setDepth(depth);
  const stamText = g.text(16, 688, '', { fontFamily: FONT, fontSize: '12px', color: '#a9b0d6' }).setDepth(depth);

  // --- can meter + basket chip (bottom-left, next to stamina) ---
  const canText = g.text(210, 676, '', { fontFamily: FONT, fontSize: '16px', color: '#7fd4ff' })
    .setOrigin(0, 0.5).setDepth(depth);
  const basketText = g.text(210, 696, '', { fontFamily: FONT, fontSize: '14px', color: '#ffe9a0' })
    .setOrigin(0, 0.5).setDepth(depth);

  // --- chain meter (right edge, under the calendar) ---
  const chainText = g.text(1264, 92, '', { fontFamily: FONT, fontSize: '20px', color: '#ff7ad9' })
    .setOrigin(1, 0).setDepth(depth);

  // --- hotbar (bottom-center): 1 hoe, 2 can, 3 scythe, 4-7 seeds, 8 dust ---
  const hotSlots = [];
  const hotX0 = 400;
  const hotY = 668;
  const slotDefs = [
    { slot: 1, label: 'Hoe', key: 'icon-hoe', sub: '' },
    { slot: 2, label: 'Can', key: 'icon-can', sub: '' },
    { slot: 3, label: 'Scythe', key: 'icon-scythe', sub: '' },
    { slot: 4, label: CROPS.moonpetal.name, key: 'crop-moonpetal-3', sub: '20✦' },
    { slot: 5, label: CROPS.comet_carrot.name, key: 'crop-comet_carrot-3', sub: '45✦' },
    { slot: 6, label: CROPS.star_melon.name, key: 'crop-star_melon-3', sub: '70✦' },
    { slot: 7, label: CROPS.nebula_berry.name, key: 'crop-nebula_berry-3', sub: '120✦' },
    { slot: 8, label: 'Comet Dust', key: 'icon-dust', sub: '' },
  ];
  slotDefs.forEach((def, i) => {
    const x = hotX0 + i * 58;
    const bg = g.rectangle(x, hotY, 52, 44, 0x0a0e20, 0.85).setDepth(depth);
    const frame = g.rectangle(x, hotY, 52, 44, 0x000000, 0).setStrokeStyle(1, 0x3a3f5e).setDepth(depth);
    const icon = g.image(x, hotY - 4, def.key).setDepth(depth).setScale(0.62);
    const num = g.text(x - 22, hotY - 20, String(def.slot), { fontFamily: FONT, fontSize: '11px', color: '#a9b0d6' }).setDepth(depth);
    const sub = g.text(x, hotY + 12, def.sub, { fontFamily: FONT, fontSize: '10px', color: '#ffd76a' })
      .setOrigin(0.5, 0).setDepth(depth);
    hotSlots.push({ bg, frame, icon, num, sub, slot: def.slot });
  });

  // --- shop hint (top-right, under the calendar) ---
  const hintText = g.text(1264, 118, 'TAB — Twilight Stall (shop) · R — quick harvest · SHIFT — dash',
    { fontFamily: FONT, fontSize: '13px', color: '#a9b0d6' }).setOrigin(1, 0).setDepth(depth);

  const cache = {};
  function setText(obj, key, value) {
    if (cache[key] !== value) {
      cache[key] = value;
      obj.setText(value);
    }
  }

  function update(state) {
    const phase = state.phase;
    const favored = CROP_ORDER.filter((t) => CROPS[t].phase === phase).map((t) => CROPS[t].name);
    setText(nightText, 'night', `NIGHT ${state.night}/${NIGHTS}  ${PHASE_ICONS[phase]} ${phase} Moon`);
    setText(phaseText, 'phase', phase === 'Full'
      ? 'Full Moon — all crops 1.5x, no moths'
      : `Favored: ${favored.join(', ')} 2x growth, +50% sell`);
    setText(starText, 'star', `✦ ${state.starlight.toLocaleString('en-US')}`);
    setText(goalText, 'goal', `Season ${state.totalEarned.toLocaleString('en-US')} / ${GOAL_STARLIGHT.toLocaleString('en-US')}✦`);
    const frac = Math.min(1, state.totalEarned / 20000);
    goalBar.width = 260 * frac;

    calCells.forEach((c, i) => {
      const tonight = i === state.night - 1;
      c.cell.setFillStyle(tonight ? 0x8a6a2a : 0x1a2044, tonight ? 1 : 0.9);
      c.cell.setStrokeStyle(tonight ? 2 : 1, tonight ? 0xffd76a : 0x3a3f5e);
    });

    const stamFrac = state.stamina / STAMINA_MAX;
    stamBar.width = 180 * stamFrac;
    stamBar.setFillStyle(stamFrac <= 0 ? 0xff5a5a : 0x7dffb0, 1);
    setText(stamText, 'stam', state.stamina <= 0 ? 'Exhausted — slow!' : `Stamina ${Math.round(state.stamina)}`);

    setText(canText, 'can', `🪣 ${state.can}/${state.canCapacity} water`);
    setText(basketText, 'basket', `🧺 Basket ${state.basket.length} · ${basketValue(state)}✦ — ship at the shrine`);
    setText(chainText, 'chain', state.chain.mult > 1 ? `BLOOM CHAIN x${state.chain.mult}` : '');

    hotSlots.forEach((s) => {
      const selected = s.slot === state.selectedSlot;
      s.frame.setStrokeStyle(selected ? 3 : 1, selected ? 0xffd76a : 0x3a3f5e);
      s.bg.setFillStyle(selected ? 0x2a2a4e : 0x0a0e20, 0.9);
      if (s.slot === 8) s.sub.setText(state.dust > 0 ? `x${state.dust}` : '');
    });
  }

  return { update };
}
