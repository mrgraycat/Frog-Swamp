// The records screen: the best run's score, how long it lasted, the most gems
// gathered and the most creatures eaten in one run, kept on the device.
import { loadRecords, frogTexture } from '../scores.js';
import { FROG_PLAY_FRAME } from '../art.js';
import { rankIcon, rankName } from '../ranks.js';
import { safeBox } from '../intent.js';
import { fitCamera, offsetCamera } from '../sharp.js';
import { PAL, TEX } from '../palette.js';
import { cardPill } from '../ui.js';
import { MenuHeader, drawQuietBackdrop, drawMenuFireflies } from '../menu.js';

const FONT = '-apple-system, system-ui, sans-serif';
const LINE = PAL.line;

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

    this.backGfx = this.add.graphics().setDepth(-2);
    this.flyGfx = this.add.graphics().setDepth(-0.6);
    this.cardGfx = this.add.graphics().setDepth(0);
    // The header every sub-menu wears: Back on the left, Records centred and
    // the rank reached so far as a gold badge on the right.
    this.header = new MenuHeader(this, 'Records');
    this.header.setBadge(rankName(records.rank), rankIcon(this, records.rank));

    this.frog = this.add.image(0, 0, frogTexture()).setScale(2);

    // Four rows in one dark card: the label on the left and its value in gold
    // on the right, divided by faint teal rules.
    const rows = [
      ['Best Score', records.best.toLocaleString('en-US')],
      ['Longest Run', ranFor(records.longest)],
      ['Most Gems in a Run', records.gems.toLocaleString('en-US')],
      ['Most Eaten in a Run', records.eaten.toLocaleString('en-US')]
    ];
    this.rows = rows.map(([label, value]) => ({
      label: this.add
        .text(0, 0, label, { fontFamily: FONT, fontSize: '16px', color: TEX.ink2 })
        .setOrigin(0, 0.5)
        .setDepth(1),
      value: this.add
        .text(0, 0, value, { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: TEX.gold })
        .setOrigin(1, 0.5)
        .setDepth(1)
    }));

    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.layout(this.scale.gameSize);

    this.input.on('pointerdown', this.onTap, this);
    const kb = this.input.keyboard;
    kb.on('keydown-ESC', this.close, this);
    kb.on('keydown-ENTER', this.close, this);
    kb.on('keydown-SPACE', this.close, this);
    kb.on('keydown-BACKSPACE', this.close, this);
  }

  layout({ width: pw, height: ph }) {
    // The camera's own deepest swamp shadow fills the whole panel; the header,
    // the frog and the card of records keep inside the safe area, which the
    // camera is shifted onto.
    const box = safeBox(pw, ph);
    fitCamera(this.cameras.main, pw, ph);
    offsetCamera(this.cameras.main, box.x, box.y);
    this.sx = box.x;
    this.sy = box.y;
    const w = box.w;
    const h = box.h;
    this.w = w;
    this.h = h;

    // The calm bayou behind everything, darker through the middle where the
    // words and the card stand.
    drawQuietBackdrop(this.backGfx, w, h, w > h * 1.06);
    const k = Phaser.Math.Clamp(Math.min(w / 400, h / 700), 0.6, 1.15);
    this.cardK = k;
    this.header.layout(w, Math.min(1, k));
    const top = this.header.backBox ? this.header.backBox.y + this.header.backBox.h + 10 : 56;

    // One column down the middle under the header: the frog and the card of
    // records. It shrinks as a whole on a short screen, so nothing reaches
    // over anything else.
    const pad = 20;
    const avail = h - top - pad;
    const rowsH = 4 * 46;
    const parts = [
      ['frog', 118, 8],
      ['card', rowsH + 28, 0]
    ];
    const need = parts.reduce((n, p) => n + p[1] + p[2], 0);
    const fit = Phaser.Math.Clamp(Math.min(avail / need, w / 380), 0.5, 1.1);
    let y = top + Math.max(0, (avail - need * fit) / 2);
    const slot = {};
    for (const [key, hgt, gap] of parts) {
      slot[key] = { top: y, mid: y + (hgt * fit) / 2, h: hgt * fit };
      y += (hgt + gap) * fit;
    }

    this.frog.setPosition(w / 2, slot.frog.mid).setScale((slot.frog.h * 0.92) / FROG_PLAY_FRAME);

    // The card of four rows, on a dark midnight bayou water panel with a crisp
    // teal border; every row keeps the same padding at both ends.
    const half = Math.min(w / 2 - 28, 158 * fit);
    const rowH = slot.card.h / this.rows.length;
    const cw = Math.min(w - 48, 2 * half + 56 * fit);
    this.cardBox = { x: w / 2 - cw / 2, y: slot.card.top, w: cw, h: slot.card.h };
    this.drawCard();
    const size = `${Math.max(14, Math.round(16 * fit))}px`;
    this.rows.forEach((row, i) => {
      const ry = slot.card.top + (i + 0.5) * rowH;
      row.label.setPosition(w / 2 - half, ry).setFontSize(size);
      row.value.setPosition(w / 2 + half, ry).setFontSize(size);
    });
  }

  // The card of records: a dark panel, raised with a dark lip and a faint
  // light face, a crisp teal border, and a faint rule between its rows.
  drawCard() {
    const g = this.cardGfx;
    g.clear();
    const b = this.cardBox;
    if (!b) return;
    const k = this.cardK || 1;
    cardPill(g, b, 20, PAL.panel, LINE, 0.38);
    if (this.rows.length > 1) {
      g.lineStyle(1, LINE, 0.3);
      const rowH = b.h / this.rows.length;
      for (let i = 1; i < this.rows.length; i++) {
        const ly = b.y + i * rowH;
        g.lineBetween(b.x + 18 * k, ly, b.x + b.w - 18 * k, ly);
      }
    }
  }

  update() {
    // A few slow, dim fireflies drift behind the card, so the page feels alive
    // while every word and number on it stays crisp.
    drawMenuFireflies(this.flyGfx, this.w, this.h, (this.time.now || 0) / 1000);
  }

  onTap(p) {
    // The Back pill is inside the safe area, so the tap is moved into it.
    const x = p.x - (this.sx || 0);
    const y = p.y - (this.sy || 0);
    if (this.header.onBack(x, y)) this.close();
  }

  close() {
    this.scene.start('Title');
  }
}
