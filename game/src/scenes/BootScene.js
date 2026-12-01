// BootScene — bakes every texture once, then routes: ?shot=start|play|shop|end
// stages that frozen tableau, otherwise the title screen.
import { bakeTextures } from '../textures.js';
import { createAudio } from '../audio.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    bakeTextures(this);
    const audio = createAudio();
    this.registry.set('audio', audio);
    const params = new URLSearchParams(window.location.search);
    const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
    this.registry.set('seed', Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296));
    this.registry.set('shot', params.get('shot') || '');
    const shot = this.registry.get('shot');
    if (shot === 'start') this.scene.start('Title', { shot: true });
    else if (shot === 'play') this.scene.start('Game', { shot: 'play' });
    else if (shot === 'shop') this.scene.start('Game', { shot: 'shop' });
    else if (shot === 'end') this.scene.start('End', { shot: true });
    else this.scene.start('Title');
  }
}
