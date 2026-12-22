// The records screen: the best run's score, how long it lasted, the most gems
// gathered and the most creatures eaten in one run, kept on the device.
import { loadRecords, frogTexture } from '../scores.js';
import { FROG_PLAY_FRAME } from '../art.js';
import { rankIcon, rankName } from '../ranks.js';
import { safeBox } from '../intent.js';
import { fitCamera, offsetCamera } from '../sharp.js';
import { PAL, TEX } from '../palette.js';

const FONT = '-apple-system, system-ui, sans-serif';

// A run's time, as minutes and seconds.
function ranFor(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class RecordsScene extends Phaser.Scene {
  constructor() {
    super('Records');
  }

  create() {
    this.cameras.main.setBackgroundColor(TEX.bgDeep);
    const records = loadRecords();

    this.frog = this.add.image(0, 0, frogTexture()).setScale(2);
    this.title = this.add
      .text(0, 0, 'Records', { fontFamily: FONT, fontSize: '32px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5);

    // Four rows: the label on the left, its value in gold on the right.
    const rows = [
      ['Best Score', records.best.toLocaleString('en-US')],
      ['Longest Run', ranFor(records.longest)],
      ['Most Gems in a Run', records.gems.toLocaleString('en-US')],
      ['Most Eaten in a Run', records.eaten.toLocaleString('en-US')]
    ];
    this.rows = rows.map(([label, value]) => ({
      label: this.add
        .text(0, 0, label, { fontFamily: FONT, fontSize: '16px', color: TEX.ink2 })
        .setOrigin(0, 0.5),
      value: this.add
        .text(0, 0, value, { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: TEX.gold })
        .setOrigin(1, 0.5)
    }));

    // The best rank reached so far, under the rows: its badge and its name.
    this.rankIcon = this.add
      .image(0, 0, rankIcon(this, records.rank))
      .setDisplaySize(20, 20)
      .setTint(PAL.gold);
    this.rankText = this.add
      .text(0, 0, rankName(records.rank), {
        fontFamily: FONT,
        fontSize: '14px',
        fontStyle: '700',
        color: TEX.gold
      })
      .setOrigin(0, 0.5);

    // The round close button, top right.
    this.closeGfx = this.add.graphics();
    this.closeIcon = this.add.image(0, 0, 'icon-x').setDisplaySize(20, 20).setTint(PAL.ink);

    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.layout(this.scale.gameSize);

    this.input.on('pointerdown', this.onTap, this);
    const kb = this.input.keyboard;
    kb.on('keydown-ESC', this.close, this);
    kb.on('keydown-ENTER', this.close, this);
    kb.on('keydown-SPACE', this.close, this);
  }

  layout({ width: pw, height: ph }) {
    // The camera's own dark green fills the whole panel; the frog, the rows and
    // the close button keep inside the safe area, which the camera is shifted onto.
    const box = safeBox(pw, ph);
    fitCamera(this.cameras.main, pw, ph);
    offsetCamera(this.cameras.main, box.x, box.y);
    this.sx = box.x;
    this.sy = box.y;
    const w = box.w;
    const h = box.h;
    this.w = w;
    this.h = h;
    this.closeX = w - 40;
    this.closeY = 44;
    // The screen is one column, measured from the top: the frog, the name, the
    // four rows and the best rank. It shrinks as a whole on a short screen, so
    // no part of it ever reaches over another.
    const pad = 56;
    const avail = h - pad * 2;
    const parts = [
      ['frog', 150, 10],
      ['title', 40, 18],
      ['rows', 4 * 44, 20],
      ['rank', 22, 0]
    ];
    const need = parts.reduce((n, p) => n + p[1] + p[2], 0);
    const k = Phaser.Math.Clamp(Math.min(avail / need, w / 380), 0.5, 1.1);
    let y = pad + Math.max(0, (avail - need * k) / 2);
    const slot = {};
    for (const [key, hgt, gap] of parts) {
      slot[key] = { top: y, mid: y + (hgt * k) / 2, h: hgt * k };
      y += (hgt + gap) * k;
    }

    this.frog.setPosition(w / 2, slot.frog.mid).setScale((slot.frog.h * 0.9) / FROG_PLAY_FRAME);
    this.title.setPosition(w / 2, slot.title.mid).setFontSize(`${Math.round(30 * k)}px`);

    // A label on the left of each row and its value in gold on the right.
    const half = Math.min(w / 2 - 28, 150 * k);
    const rowH = slot.rows.h / this.rows.length;
    const size = `${Math.round(15 * k)}px`;
    this.rows.forEach((row, i) => {
      const ry = slot.rows.top + (i + 0.5) * rowH;
      row.label.setPosition(w / 2 - half, ry).setFontSize(size);
      row.value.setPosition(w / 2 + half, ry).setFontSize(size);
    });

    // The best rank, its badge and its name centred together under the rows.
    const badge = 20 * k;
    this.rankText.setFontSize(`${Math.round(13 * k)}px`);
    const total = badge + 8 * k + this.rankText.width;
    const left = w / 2 - total / 2;
    this.rankIcon.setPosition(left + badge / 2, slot.rank.mid).setDisplaySize(badge, badge);
    this.rankText.setPosition(left + badge + 8 * k, slot.rank.mid);

    this.closeGfx.clear();
    this.closeGfx.fillStyle(PAL.panelHi, 0.95);
    this.closeGfx.fillCircle(this.closeX, this.closeY, 22);
    this.closeGfx.lineStyle(2, PAL.line, 0.55);
    this.closeGfx.strokeCircle(this.closeX, this.closeY, 22);
    this.closeIcon.setPosition(this.closeX, this.closeY);
  }

  onTap(p) {
    // The close button is inside the safe area, so the tap is moved into it.
    const x = p.x - (this.sx || 0);
    const y = p.y - (this.sy || 0);
    if (Math.hypot(x - this.closeX, y - this.closeY) < 32) this.close();
  }

  close() {
    this.scene.start('Title');
  }
}
