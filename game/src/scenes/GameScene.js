// GameScene — renders the rules state and drives it from input. Also stages
// the frozen ?shot=play / ?shot=shop tableaux.
import {
  GAME_W, GAME_H, GRID, CROPS, CROP_ORDER, PLACES, PALETTE,
  tileCenter, tileIndex, phaseOfNight,
} from '../config.js';
import {
  createGame, update as rulesUpdate, drainEvents, contextAction,
  quickHarvest, useDust, selectSlot, basketValue, shipBasket,
} from '../rules.js';
import { createHud } from '../hud.js';
import { createFx } from '../fx.js';

const FONT = 'Georgia, serif';

// Frozen tableau for ?shot=play: Night 4 FULL MOON, crops at every stage
// incl. ripe glowing, Nara holding the can at the grid's front edge,
// BLOOM CHAIN x4, basket 5 = 990✦, a moth mid-flutter, Luna awake.
export function stagePlayState() {
  const s = createGame(42);
  s.night = 4;
  s.phase = 'Full';
  s.nightTime = 30;
  s.starlight = 3240;
  s.totalEarned = 3240;
  s.chain = { count: 4, mult: 4, timer: 1.5 };
  s.basket = [
    { type: 'star_melon', value: 300 },
    { type: 'nebula_berry', value: 210 },
    { type: 'comet_carrot', value: 195 },
    { type: 'moonpetal', value: 130 },
    { type: 'moonpetal', value: 155 },
  ]; // 990✦
  s.stats.shipped = 2250;
  const plan = [
    ['moonpetal', 0.15], ['comet_carrot', 0.45], ['star_melon', 0.75], ['nebula_berry', 1],
    ['moonpetal', 1], ['comet_carrot', 0.3], ['star_melon', 0.55], ['nebula_berry', 0.9],
    ['moonpetal', 0.7], ['comet_carrot', 1], ['star_melon', 0.2], ['nebula_berry', 0.6],
  ];
  s.tiles.forEach((t, i) => {
    if (i < plan.length) {
      const [type, progress] = plan[i];
      t.tilled = true;
      t.crop = {
        type, progress, stage: Math.min(3, Math.floor(progress * 4)),
        waterTimer: progress < 1 ? 8 : 0, sprinklerFed: false, regrew: false,
      };
    } else if (i < 16) {
      t.tilled = true;
    }
  });
  s.tiles[13].sprinkler = true;
  s.player = { x: 490, y: 612, vx: 0, vy: 0, facing: 'up', moving: false, dashCd: 0 };
  s.moths = [{ x: 620, y: 300, tx: 560, ty: 340, target: 8, state: 'fly', timer: 0 }];
  s.cat = { x: 1010, y: 540, state: 'wander', tx: 1010, ty: 540, timer: 5, targetMoth: -1, digTimer: 20 };
  s.can = 4;
  return s;
}

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create(data) {
    this.audio = this.registry.get('audio');
    this.frozen = !!(data && data.shot);
    this.shotMode = data && data.shot;
    this.state = (data && data.state) || (this.shotMode ? stagePlayState() : createGame(this.registry.get('seed')));
    window.__MB = window.__MB || {};
    window.__MB.state = this.state;
    window.__MB.scene = this;
    this.shopOpen = false;
    this.summaryOpen = false;
    this.moveTarget = null;

    const s = this.state;
    this.cameras.main.setBackgroundColor(PALETTE.sky);

    // starfield
    for (let i = 0; i < 110; i++) {
      this.add.circle(Math.random() * GAME_W, Math.random() * 200, Math.random() < 0.15 ? 2 : 1, 0xffffff, 0.3 + Math.random() * 0.6);
    }
    // moon
    this.add.image(90, 90, 'moon-big').setScale(0.55).setAlpha(0.9);
    // garden grass + path
    this.add.rectangle(240, 200, 1020, 500, 0x2e4a3a, 1).setOrigin(0, 0);
    this.add.rectangle(700, 200, 60, 500, 0x4a3f63, 1).setOrigin(0, 0);
    this.add.rectangle(240, 580, 1020, 40, 0x4a3f63, 1).setOrigin(0, 0);

    // places
    this.add.image(PLACES.well.x, PLACES.well.y, 'well');
    this.add.image(PLACES.stall.x, PLACES.stall.y, 'stall');
    this.add.image(PLACES.shrine.x, PLACES.shrine.y, 'shrine');
    this.add.image(PLACES.cottage.x, PLACES.cottage.y, 'cottage');
    this.add.text(PLACES.well.x, PLACES.well.y + 66, 'Moonwell', { fontFamily: FONT, fontSize: '14px', color: '#a9b0d6' }).setOrigin(0.5, 0);
    this.add.text(PLACES.stall.x, PLACES.stall.y + 70, "Mama Owl's Stall  [TAB]", { fontFamily: FONT, fontSize: '14px', color: '#a9b0d6' }).setOrigin(0.5, 0);
    this.add.text(PLACES.shrine.x, PLACES.shrine.y + 76, 'Moon Shrine — ship here', { fontFamily: FONT, fontSize: '14px', color: '#a9b0d6' }).setOrigin(0.5, 0);
    this.add.text(PLACES.cottage.x, PLACES.cottage.y + 60, 'Luna’s cottage', { fontFamily: FONT, fontSize: '14px', color: '#a9b0d6' }).setOrigin(0.5, 0);

    // grid tiles + crops + sprinkler markers
    this.tileImgs = [];
    this.cropImgs = [];
    this.sprinklerImgs = [];
    for (const t of s.tiles) {
      const c = tileCenter(t.col, t.row);
      const tileImg = this.add.image(c.x, c.y, 'tile-grass').setDepth(2);
      const cropImg = this.add.image(c.x, c.y - 4, 'crop-moonpetal-0').setDepth(3).setVisible(false);
      const sprImg = this.add.image(c.x + 20, c.y + 20, 'icon-can').setDepth(4).setScale(0.5).setVisible(false);
      this.tileImgs.push(tileImg);
      this.cropImgs.push(cropImg);
      this.sprinklerImgs.push(sprImg);
    }

    // player, moths, cat
    this.playerImg = this.add.image(s.player.x, s.player.y, 'nara-down').setDepth(10);
    this.mothImgs = [];
    for (let i = 0; i < 8; i++) {
      this.mothImgs.push(this.add.image(-100, -100, 'moth').setDepth(9).setVisible(false));
    }
    this.catImg = this.add.image(s.cat.x, s.cat.y, 'cat').setDepth(9);
    this.catLabel = this.add.text(s.cat.x, s.cat.y - 30, 'Luna', { fontFamily: FONT, fontSize: '13px', color: '#f4f1ff' }).setOrigin(0.5).setDepth(9);

    this.fx = createFx(this);
    this.fx.fireflies(26);
    this.hud = createHud(this, this.audio);

    // input
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT,SPACE,TAB,R,M,ONE,TWO,THREE,FOUR,FIVE,SIX,SEVEN,EIGHT');
    this.input.keyboard.addCapture(['SPACE', 'TAB', 'UP', 'DOWN']);
    this.input.keyboard.on('keydown-SPACE', () => this.doContext());
    this.input.keyboard.on('keydown-R', () => { if (!this.blocked()) { quickHarvest(s); this.audio.sfx.pop(); } });
    this.input.keyboard.on('keydown-TAB', () => this.openShop());
    this.input.keyboard.on('keydown-M', () => this.audio.toggleMute());
    this.input.keyboard.on('keydown-ONE', () => selectSlot(s, 1));
    this.input.keyboard.on('keydown-TWO', () => selectSlot(s, 2));
    this.input.keyboard.on('keydown-THREE', () => selectSlot(s, 3));
    this.input.keyboard.on('keydown-FOUR', () => selectSlot(s, 4));
    this.input.keyboard.on('keydown-FIVE', () => selectSlot(s, 5));
    this.input.keyboard.on('keydown-SIX', () => selectSlot(s, 6));
    this.input.keyboard.on('keydown-SEVEN', () => selectSlot(s, 7));
    this.input.keyboard.on('keydown-EIGHT', () => { if (!this.blocked()) useDust(s); });
    this.input.on('pointerdown', (p) => {
      if (this.blocked()) return;
      this.audio.unlock();
      const d = Math.hypot(p.x - s.player.x, p.y - s.player.y);
      if (d < 110) this.doContext();
      else this.moveTarget = { x: p.x, y: Math.max(150, p.y) };
    });

    // night summary overlay (hidden until a night ends)
    this.summary = this.add.container(0, 0).setDepth(95).setVisible(false);
    const panel = this.add.rectangle(640, 360, 560, 300, 0x0a0e20, 0.96).setStrokeStyle(2, 0xffd76a);
    this.summaryTitle = this.add.text(640, 250, '', { fontFamily: FONT, fontSize: '30px', color: '#ffd76a' }).setOrigin(0.5);
    this.summaryBody = this.add.text(640, 320, '', { fontFamily: FONT, fontSize: '19px', color: '#f4f1ff', align: 'center', lineSpacing: 10 }).setOrigin(0.5, 0);
    const cont = this.add.text(640, 470, '▶  CONTINUE TO THE NEXT NIGHT', {
      fontFamily: FONT, fontSize: '22px', color: '#1b2340', backgroundColor: '#ffd76a', padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    cont.on('pointerdown', () => {
      this.audio.sfx.pop();
      this.summary.setVisible(false);
      this.summaryOpen = false;
    });
    this.summary.add([panel, this.summaryTitle, this.summaryBody, cont]);

    if (this.frozen) {
      this.refreshVisuals(0);
      this.hud.update(s);
      if (this.shotMode === 'shop') {
        this.time.delayedCall(200, () => this.openShop(true));
      } else {
        this.time.delayedCall(300, () => { window.__shotReady = true; });
      }
    }
  }

  blocked() {
    return this.frozen || this.shopOpen || this.summaryOpen;
  }

  doContext() {
    if (this.blocked()) return;
    const before = this.state.basket.length;
    contextAction(this.state);
    this.audio.sfx.pop();
    if (this.state.basket.length < before) this.audio.sfx.shimmer();
  }

  openShop(fromShot = false) {
    if (this.frozen && !fromShot) return;
    if (this.shopOpen || this.summaryOpen) return;
    this.shopOpen = true;
    this.scene.launch('Shop', { state: this.state, fromShot });
    this.events.once('shop-closed', () => { this.shopOpen = false; });
  }

  showSummary() {
    const sum = this.state.nightSummary;
    if (!sum) return;
    this.summaryTitle.setText(`Night ${sum.night} complete — ${sum.phase} Moon`);
    this.summaryBody.setText(
      `Starlight held: ✦ ${sum.starlight.toLocaleString('en-US')}\n` +
      `Season total: ✦ ${sum.totalEarned.toLocaleString('en-US')} / 12,000✦\n` +
      `Crops harvested: ${sum.harvested}   ·   Shipped: ✦ ${sum.shipped.toLocaleString('en-US')}\n\n` +
      `Next night: ${phaseOfNight(this.state.night)} Moon — ` +
      `${CROP_ORDER.filter((t) => CROPS[t].phase === phaseOfNight(this.state.night)).map((t) => CROPS[t].name).join(', ')} favored`,
    );
    this.summary.setVisible(true);
    this.summaryOpen = true;
  }

  refreshVisuals(time) {
    const s = this.state;
    s.tiles.forEach((t, i) => {
      const c = tileCenter(t.col, t.row);
      const tileImg = this.tileImgs[i];
      const cropImg = this.cropImgs[i];
      const sprImg = this.sprinklerImgs[i];
      if (!t.tilled) tileImg.setTexture('tile-grass');
      else if (t.crop && t.crop.waterTimer > 0) tileImg.setTexture('tile-wet');
      else tileImg.setTexture('tile-soil');
      if (t.crop) {
        cropImg.setTexture(`crop-${t.crop.type}-${t.crop.stage}`).setVisible(true);
        if (t.crop.stage === 3) {
          const pulse = 1 + Math.sin(time / 260 + i) * 0.08;
          cropImg.setScale(pulse);
        } else cropImg.setScale(1);
      } else cropImg.setVisible(false);
      sprImg.setVisible(!!t.sprinkler);
    });
    // player
    const p = s.player;
    this.playerImg.setPosition(p.x, p.y);
    const tex = p.facing === 'up' ? 'nara-up' : p.facing === 'down' ? 'nara-down' : 'nara-side';
    this.playerImg.setTexture(tex);
    this.playerImg.setFlipX(p.facing === 'left');
    // moths
    this.mothImgs.forEach((img, i) => {
      const m = s.moths[i];
      if (!m) { img.setVisible(false); return; }
      img.setVisible(true).setPosition(m.x, m.y);
      img.setAngle(Math.sin(time / 90 + i * 2) * 14);
    });
    // cat
    this.catImg.setPosition(s.cat.x, s.cat.y);
    this.catLabel.setPosition(s.cat.x, s.cat.y - 30);
    this.catLabel.setText(s.cat.state === 'nap' ? 'Luna (napping)' : 'Luna');
    this.catImg.setFlipX(s.cat.x < 1000);
  }

  handleEvent(ev) {
    this.fx.feedback(ev);
    const a = this.audio.sfx;
    switch (ev.kind) {
      case 'water': case 'sprinkler': case 'refill': a.splash(); break;
      case 'plant': case 'ripe': case 'regrow': a.pop(); break;
      case 'till': a.thud(); break;
      case 'harvest': a.chime(ev.amount ? Math.min(8, Math.max(1, Math.round(ev.amount / 100))) : 1); this.fx.burst(ev.x, ev.y, 'particle-star', 12, 0xffd76a); break;
      case 'credit': a.shimmer(); this.fx.burst(ev.x, ev.y, 'orb', 8, 0xffe9a0); break;
      case 'shoo': a.shoo(); break;
      case 'pounce': a.mew(); break;
      case 'shard': a.coin(); this.fx.burst(ev.x, ev.y, 'shard', 6, 0x9fe8ff); break;
      case 'buy': a.coin(); break;
      case 'denied': a.denied(); break;
      case 'nibble': a.thud(); break;
      case 'ship': {
        a.shimmer();
        for (let i = 0; i < 3; i++) {
          const orb = this.add.image(PLACES.shrine.x + (i - 1) * 18, PLACES.shrine.y - 30, 'orb').setDepth(20);
          this.tweens.add({
            targets: orb, y: PLACES.shrine.y - 170, alpha: 0, duration: 1000,
            delay: i * 120, ease: 'Cubic.easeOut', onComplete: () => orb.destroy(),
          });
        }
        break;
      }
      case 'moth': a.hoot(); break;
      default: break;
    }
    if (ev.kind === 'nightEnd') this.showSummary();
    if (ev.kind === 'seasonEnd') {
      this.time.delayedCall(900, () => this.scene.start('End', { state: this.state }));
    }
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.1);
    this.fx.update(dt);
    this.refreshVisuals(time);
    this.hud.update(this.state);
    if (this.frozen || this.shopOpen || this.summaryOpen) return;
    if (this.fx.inHitStop()) return;

    const k = this.keys;
    let dx = 0;
    let dy = 0;
    if (k.A.isDown || k.LEFT.isDown) dx -= 1;
    if (k.D.isDown || k.RIGHT.isDown) dx += 1;
    if (k.W.isDown || k.UP.isDown) dy -= 1;
    if (k.S.isDown || k.DOWN.isDown) dy += 1;
    if (dx === 0 && dy === 0 && this.moveTarget) {
      const p = this.state.player;
      const d = Math.hypot(this.moveTarget.x - p.x, this.moveTarget.y - p.y);
      if (d < 10) this.moveTarget = null;
      else {
        dx = (this.moveTarget.x - p.x) / d;
        dy = (this.moveTarget.y - p.y) / d;
      }
    } else if (dx !== 0 || dy !== 0) {
      this.moveTarget = null;
    }
    const dash = k.SHIFT.isDown;
    rulesUpdate(this.state, dt, { dx, dy, dash });
    for (const ev of drainEvents(this.state)) this.handleEvent(ev);
    if (this.state.over && !this.summaryOpen) {
      // seasonEnd event already routes to EndScene after a beat
    }
  }
}
