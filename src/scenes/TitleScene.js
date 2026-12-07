// The title screen: the frog, the name, the best score, and how to start.
import { isTouch } from '../intent.js';
import { loadBest } from '../scores.js';

const FONT = '-apple-system, system-ui, sans-serif';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    this.started = false;
    this.cameras.main.setBackgroundColor('#1b2a22');

    this.frog = this.add.image(0, 0, 'frog').setScale(3);
    this.title = this.add
      .text(0, 0, 'Frog Swamp', { fontFamily: FONT, fontSize: '44px', fontStyle: '700', color: '#d9f5c5' })
      .setOrigin(0.5);
    // The best score on this device, once there is one.
    const best = loadBest();
    this.best = this.add
      .text(0, 0, best > 0 ? `Best ${best}` : '', {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: '600',
        color: '#f2c230'
      })
      .setOrigin(0.5);
    this.prompt = this.add
      .text(0, 0, isTouch() ? 'Tap to start' : 'Press Space to start', {
        fontFamily: FONT,
        fontSize: '18px',
        fontStyle: '600',
        color: '#9fd4a8'
      })
      .setOrigin(0.5);
    this.hint = this.add
      .text(
        0,
        0,
        isTouch()
          ? 'Drag the pad to move. Tap the crosshair to lash your tongue, the up chevrons to hop, and hold the down chevrons to dive.'
          : 'Arrows or WASD to move. Space lashes your tongue, Shift hops, hold C to dive.',
        { fontFamily: FONT, fontSize: '14px', color: '#8fb08a', align: 'center', wordWrap: { width: 320 } }
      )
      .setOrigin(0.5);

    // RESIZE mode: the camera and the layout follow the panel's size.
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.layout(this.scale.gameSize);

    const go = () => {
      if (this.started) return;
      this.started = true;
      this.scene.start('Swamp');
    };
    this.input.keyboard.on('keydown-SPACE', go);
    this.input.keyboard.on('keydown-ENTER', go);
    this.input.on('pointerdown', go);
  }

  layout({ width: w, height: h }) {
    this.cameras.resize(w, h);
    this.frog.setPosition(w / 2, h / 2 - 120);
    this.title.setPosition(w / 2, h / 2 - 40);
    this.best.setPosition(w / 2, h / 2 - 4);
    this.prompt.setPosition(w / 2, h / 2 + 30);
    this.hint.setPosition(w / 2, h / 2 + 72);
  }
}
