// TitleScene — big moon, glowing beds, the 3-step pitch, the goal board,
// and START. SPACE / click starts.
import { GAME_W, GAME_H, GOAL_STARLIGHT, RANKS, CROPS, CROP_ORDER } from '../config.js';

const FONT = 'Georgia, serif';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(data) {
    const audio = this.registry.get('audio');
    this.cameras.main.setBackgroundColor('#1b2340');

    // starfield
    for (let i = 0; i < 90; i++) {
      this.add.circle(Math.random() * GAME_W, Math.random() * 420, Math.random() < 0.2 ? 2 : 1, 0xffffff, 0.3 + Math.random() * 0.6);
    }
    this.add.image(1050, 150, 'moon-big').setAlpha(0.95);

    this.add.text(640, 120, 'MOONBLOOM', {
      fontFamily: FONT, fontSize: '84px', color: '#ffe9a0', stroke: '#2a2a5e', strokeThickness: 8,
    }).setOrigin(0.5).setDepth(10);
    this.add.text(640, 200, 'N i g h t   G a r d e n', {
      fontFamily: FONT, fontSize: '30px', color: '#c9a7ff',
    }).setOrigin(0.5).setDepth(10);

    // glowing beds strip under the title
    for (let i = 0; i < 6; i++) {
      const x = 400 + i * 96;
      this.add.image(x, 300, 'tile-soil');
      const type = CROP_ORDER[i % CROP_ORDER.length];
      const stage = i % 4;
      this.add.image(x, 292, `crop-${type}-${stage}`);
    }

    const pitch = [
      '1 · Plant glowing moon-crops under the Moon Phase Wheel',
      '2 · Water, shoo moths, chain harvests — ship at the Moon Shrine',
      '3 · Earn 12,000✦ before the 7-night season ends',
    ];
    pitch.forEach((line, i) => {
      this.add.text(640, 380 + i * 34, line, {
        fontFamily: FONT, fontSize: '21px', color: '#f4f1ff',
      }).setOrigin(0.5).setDepth(10);
    });

    // goal board
    const board = this.add.rectangle(640, 540, 560, 74, 0x0a0e20, 0.85).setDepth(10);
    board.setStrokeStyle(2, 0xffd76a);
    this.add.text(640, 516, `SEASON GOAL  ✦ ${GOAL_STARLIGHT.toLocaleString('en-US')}`, {
      fontFamily: FONT, fontSize: '22px', color: '#ffd76a',
    }).setOrigin(0.5).setDepth(11);
    this.add.text(640, 548, RANKS.map((r) => `${r.at.toLocaleString('en-US')}✦ ${r.name}`).join('   ·   '), {
      fontFamily: FONT, fontSize: '16px', color: '#a9b0d6',
    }).setOrigin(0.5).setDepth(11);

    const start = this.add.text(640, 640, '▶  START THE SEASON', {
      fontFamily: FONT, fontSize: '30px', color: '#1b2340', backgroundColor: '#ffd76a',
      padding: { x: 26, y: 12 },
    }).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: start, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const begin = () => {
      audio.unlock();
      audio.sfx.pop();
      this.scene.start('Game');
    };
    start.on('pointerdown', begin);
    this.input.keyboard.on('keydown-SPACE', begin);
    this.input.keyboard.on('keydown-ENTER', begin);
    this.input.on('pointerdown', (p) => {
      if (p.y < 600) begin();
    });

    if (data && data.shot) {
      this.time.delayedCall(400, () => { window.__shotReady = true; });
    }
  }
}
