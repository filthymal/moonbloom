// EndScene — the final scorecard: total ✦, rank, stats, PLAY AGAIN.
// ?shot=end stages a fixed scorecard (14,260✦, Moon Gardener).
import { GAME_W, GAME_H, RANKS } from '../config.js';
import { rankFor } from '../config.js';

const FONT = 'Georgia, serif';

export class EndScene extends Phaser.Scene {
  constructor() {
    super('End');
  }

  create(data) {
    const audio = this.registry.get('audio');
    this.cameras.main.setBackgroundColor('#1b2340');
    for (let i = 0; i < 110; i++) {
      this.add.circle(Math.random() * GAME_W, Math.random() * GAME_H, Math.random() < 0.2 ? 2 : 1, 0xffffff, 0.3 + Math.random() * 0.6);
    }
    this.add.image(1050, 130, 'moon-big').setScale(0.5).setAlpha(0.9);

    let total;
    let stats;
    let staged = false;
    if (data && data.shot) {
      staged = true;
      total = 14260;
      stats = { planted: 58, harvested: 52, shipped: 14260, mothsShooed: 9, shards: 640, bestChain: 6 };
    } else if (data && data.state) {
      total = data.state.totalEarned;
      stats = data.state.stats;
    } else {
      total = 0;
      stats = { planted: 0, harvested: 0, shipped: 0, mothsShooed: 0, shards: 0, bestChain: 0 };
    }
    const rank = rankFor(total);
    const next = RANKS.find((r) => total < r.at);

    this.add.text(640, 90, 'THE SEASON ENDS', {
      fontFamily: FONT, fontSize: '44px', color: '#ffe9a0', stroke: '#2a2a5e', strokeThickness: 6,
    }).setOrigin(0.5);
    this.add.text(640, 150, 'Seven nights under the moon — the garden glows on.',
      { fontFamily: FONT, fontSize: '19px', color: '#a9b0d6' }).setOrigin(0.5);

    const panel = this.add.rectangle(640, 390, 620, 340, 0x0a0e20, 0.92).setStrokeStyle(3, 0xffd76a);
    this.add.text(640, 260, `✦ ${total.toLocaleString('en-US')}`, {
      fontFamily: FONT, fontSize: '56px', color: '#ffd76a',
    }).setOrigin(0.5);
    this.add.text(640, 316, `Rank: ${rank.name}`, {
      fontFamily: FONT, fontSize: '28px', color: '#c9a7ff',
    }).setOrigin(0.5);
    this.add.text(640, 356, next
      ? `${(next.at - total).toLocaleString('en-US')}✦ short of ${next.name}`
      : 'The highest rank — the garden is radiant!',
      { fontFamily: FONT, fontSize: '16px', color: '#a9b0d6' }).setOrigin(0.5);

    const lines = [
      `Crops planted: ${stats.planted}`,
      `Crops harvested: ${stats.harvested}`,
      `Starlight shipped: ✦ ${stats.shipped.toLocaleString('en-US')}`,
      `Moths shooed: ${stats.mothsShooed}`,
      `Moon shards dug up by Luna: ✦ ${stats.shards.toLocaleString('en-US')}`,
      `Best Bloom Chain: x${stats.bestChain}`,
    ];
    lines.forEach((line, i) => {
      this.add.text(640, 396 + i * 25, line, {
        fontFamily: FONT, fontSize: '18px', color: '#f4f1ff',
      }).setOrigin(0.5, 0);
    });

    const again = this.add.text(640, 610, '▶  PLAY AGAIN', {
      fontFamily: FONT, fontSize: '26px', color: '#1b2340', backgroundColor: '#ffd76a',
      padding: { x: 24, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: again, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const restart = () => {
      audio.unlock();
      audio.sfx.pop();
      this.scene.start('Game');
    };
    again.on('pointerdown', restart);
    this.input.keyboard.on('keydown-SPACE', restart);
    this.input.keyboard.on('keydown-ENTER', restart);

    if (staged) {
      this.time.delayedCall(400, () => { window.__shotReady = true; });
    }
  }
}
