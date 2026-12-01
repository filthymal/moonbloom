// ShopScene — Mama Owl's Twilight Stall, over the paused GameScene.
// Buying never advances the night timer (GameScene skips its update while
// this scene is open). Click a row or press its number key; ESC / TAB /
// the CLOSE button returns to the garden.
import { SHOP, CROPS } from '../config.js';
import { buyItem } from '../rules.js';

const FONT = 'Georgia, serif';

export class ShopScene extends Phaser.Scene {
  constructor() {
    super('Shop');
  }

  create(data) {
    this.state = data.state;
    this.fromShot = !!data.fromShot;
    const audio = this.registry.get('audio');
    this.audio = audio;

    this.add.rectangle(0, 0, 1280, 720, 0x0a0e20, 0.72).setOrigin(0, 0);
    const panel = this.add.rectangle(640, 360, 760, 560, 0x141a38, 1).setStrokeStyle(3, 0xffd76a);
    this.add.text(640, 110, "🦉  Mama Owl's Twilight Stall", {
      fontFamily: FONT, fontSize: '32px', color: '#ffd76a',
    }).setOrigin(0.5);
    this.add.text(640, 148, 'The night timer is paused while you shop.',
      { fontFamily: FONT, fontSize: '15px', color: '#a9b0d6' }).setOrigin(0.5);

    this.moneyText = this.add.text(640, 178, '', {
      fontFamily: FONT, fontSize: '22px', color: '#ffe9a0',
    }).setOrigin(0.5);
    this.refreshMoney();

    this.rows = [];
    SHOP.forEach((item, i) => {
      const y = 214 + i * 44;
      const row = this.add.rectangle(640, y, 700, 40, 0x1a2044, 1)
        .setStrokeStyle(1, 0x3a3f5e).setInteractive({ useHandCursor: true });
      const name = this.add.text(310, y, `${i + 1}. ${item.name}`, {
        fontFamily: FONT, fontSize: '18px', color: '#f4f1ff',
      }).setOrigin(0, 0.5);
      const desc = this.add.text(560, y, item.desc, {
        fontFamily: FONT, fontSize: '14px', color: '#a9b0d6',
      }).setOrigin(0, 0.5);
      const price = this.add.text(950, y, `✦ ${item.cost}`, {
        fontFamily: FONT, fontSize: '18px', color: '#ffd76a',
      }).setOrigin(0.5);
      const owned = this.add.text(1020, y, '', {
        fontFamily: FONT, fontSize: '14px', color: '#7dffb0',
      }).setOrigin(0, 0.5);
      row.on('pointerdown', () => this.tryBuy(item));
      row.on('pointerover', () => row.setFillStyle(0x2a2a4e, 1));
      row.on('pointerout', () => row.setFillStyle(0x1a2044, 1));
      this.rows.push({ item, row, name, desc, price, owned });
    });
    this.refreshRows();

    const close = this.add.text(640, 590, '✕  CLOSE  (TAB / ESC)', {
      fontFamily: FONT, fontSize: '20px', color: '#1b2340', backgroundColor: '#ffd76a',
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => this.close());

    this.msg = this.add.text(640, 640, '', {
      fontFamily: FONT, fontSize: '17px', color: '#ff9ab0',
    }).setOrigin(0.5);

    this.input.keyboard.on('keydown-TAB', () => this.close());
    this.input.keyboard.on('keydown-ESC', () => this.close());
    this.input.keyboard.on('keydown-ONE', () => this.tryBuy(SHOP[0]));
    this.input.keyboard.on('keydown-TWO', () => this.tryBuy(SHOP[1]));
    this.input.keyboard.on('keydown-THREE', () => this.tryBuy(SHOP[2]));
    this.input.keyboard.on('keydown-FOUR', () => this.tryBuy(SHOP[3]));
    this.input.keyboard.on('keydown-FIVE', () => this.tryBuy(SHOP[4]));
    this.input.keyboard.on('keydown-SIX', () => this.tryBuy(SHOP[5]));
    this.input.keyboard.on('keydown-SEVEN', () => this.tryBuy(SHOP[6]));
    this.input.keyboard.on('keydown-EIGHT', () => this.tryBuy(SHOP[7]));

    if (this.fromShot) {
      this.time.delayedCall(300, () => { window.__shotReady = true; });
    }
  }

  refreshMoney() {
    this.moneyText.setText(`Your starlight: ✦ ${this.state.starlight.toLocaleString('en-US')}    ·    Dust: x${this.state.dust}    ·    Sprinklers: ${this.state.sprinklers}`);
  }

  refreshRows() {
    for (const r of this.rows) {
      const owned = !r.item.repeatable && this.state.owned[r.item.id];
      const locked = r.item.needs && !this.state.owned[r.item.needs];
      r.owned.setText(owned ? 'OWNED' : locked ? `needs ${r.item.needs}` : '');
      r.name.setColor(owned || locked ? '#6a70a0' : '#f4f1ff');
      r.price.setColor(this.state.starlight >= r.item.cost ? '#ffd76a' : '#ff5a5a');
    }
  }

  tryBuy(item) {
    const res = buyItem(this.state, item.id);
    if (res.ok) {
      this.audio.sfx.coin();
      this.msg.setColor('#7dffb0').setText(`${item.name} bought!`);
    } else {
      this.audio.sfx.denied();
      this.msg.setColor('#ff9ab0').setText(res.reason === 'not enough ✦' ? 'Not enough starlight ✦' : res.reason);
    }
    this.refreshMoney();
    this.refreshRows();
  }

  close() {
    const game = this.game.scene.getScene('Game');
    if (game) game.events.emit('shop-closed');
    this.scene.stop();
  }
}
