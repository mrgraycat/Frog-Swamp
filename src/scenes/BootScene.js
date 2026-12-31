// Starts the game: draws the swamp's art once, registers the icons, then shows
// the title screen.
import { makeArt, makeAnims } from '../art.js';
import { registerIcons } from '../icons.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    makeArt(this);
    makeAnims(this);
    registerIcons(this, [
      'heart',
      'bug',
      'star',
      'pause',
      'crosshair',
      'chevrons-up',
      'chevrons-down',
      'crown',
      'x',
      'sun',
      'moon',
      'gem',
      'rotate-ccw',
      'home',
      'circle-dot',
      'leaf',
      'droplets',
      'flame',
      'shield',
      'volume-2',
      'volume-x',
      'play',
      'trophy',
      'book-open',
      'graduation-cap',
      'lightbulb',
      'lock',
      'eye',
      'eye-off',
      'chevron-left',
      'chevron-right',
      'skip-forward',
      'palette',
      'settings',
      'sparkles',
      'history',
      'skull',
      'plus',
      'minus',
      'scan'
    ]);
    this.scene.start('Title');
  }
}
