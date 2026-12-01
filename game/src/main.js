// MOONBLOOM: Night Garden — one Phaser.Game, window.game set.
// ?shot=start|play|shop|end stages frozen tableaux (see BootScene);
// ?seed=N fixes the run. window.__MB exposes hooks the harness / a CDP
// driver uses: state, scene, and the same actions a player can take.
import { GAME_W, GAME_H } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { GameScene } from './scenes/GameScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { EndScene } from './scenes/EndScene.js';
import {
  contextAction, quickHarvest, useDust, selectSlot, buyItem,
  skipToNightEnd, createGame,
} from './rules.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#1b2340',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [BootScene, TitleScene, GameScene, ShopScene, EndScene],
});

window.game = game;

// Test / automation hooks. The scenes fill in __MB.state and __MB.scene;
// the functions below work once a GameScene is running.
window.__MB = {
  game,
  state: null,
  scene: null,
  startGame() {
    const title = game.scene.getScene('Title');
    if (title && title.scene.isActive()) title.scene.start('Game');
  },
  newGame(seed) {
    const s = createGame(seed ?? 1234);
    game.scene.stop('Game');
    game.scene.stop('Title');
    game.scene.stop('End');
    game.scene.start('Game', { state: s });
    return s;
  },
  contextAction() { if (this.state) return contextAction(this.state); return false; },
  quickHarvest() { if (this.state) return quickHarvest(this.state); return false; },
  useDust() { if (this.state) return useDust(this.state); return false; },
  selectSlot(n) { if (this.state) selectSlot(this.state, n); },
  buy(id) { if (this.state) return buyItem(this.state, id); return { ok: false, reason: 'no state' }; },
  skipToNightEnd() { if (this.state) skipToNightEnd(this.state); },
  getState() { return this.state; },
};
