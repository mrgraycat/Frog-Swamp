// The history screen: the last ten finished runs, newest first. Each shows its
// score in gold on the right, its rank's badge, the level it reached, the gems
// gathered and the time survived on the left, with a new best marked. Only a run
// summary writes here.
import { loadHistory, frogTexture } from '../scores.js';
import { FROG_PLAY_FRAME } from '../art.js';
import { rankIcon } from '../ranks.js';
import { safeBox } from '../intent.js';
import { fitCamera, offsetCamera } from '../sharp.js';
import { PAL, TEX } from '../palette.js';

const FONT = '-apple-system, system-ui, sans-serif';
const GOLD = PAL.gold;
const CARD = PAL.panel;
const LINE = PAL.line;
const KEEP = 10;

// A run's time, as minutes and seconds.
function ranFor(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class HistoryScene extends Phaser.Scene {
  constructor() {
    super('History');
  }

  create() {
    this.cameras.main.setBackgroundColor(TEX.bgDeep);
    const entries = loadHistory().slice(0, KEEP);

    this.frog = this.add.image(0, 0, frogTexture()).setScale(2);
    this.title = this.add
      .text(0, 0, 'History', { fontFamily: FONT, fontSize: '32px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5);

    // A card of the last ten runs, newest first.
    this.cardGfx = this.add.graphics();

    // A row for each run: the rank's small badge, the level it reached, the gems
    // it gathered and the time it survived on the left, its score in gold on the
    // right, and under its score the mark of a new best, or the universe the run
    // was played in when it was not one.
    this.rows = entries.map((e) => ({
      best: e.best,
      universe: e.universe,
      badge: this.add.image(0, 0, rankIcon(this, e.rank)).setTint(GOLD),
      info: this.add
        .text(0, 0, `Lv ${e.level} · ${e.gems.toLocaleString('en-US')} gems · ${ranFor(e.time)}`, {
          fontFamily: FONT,
          fontSize: '14px',
          color: TEX.ink2,
          // The line drops below its own height (the tail of the g in gems), so
          // the canvas keeps a little room under the letters and none of them is
          // ever cut off along the bottom.
          padding: { top: 3, bottom: 3 }
        })
        .setOrigin(0, 0.5),
      score: this.add
        .text(0, 0, e.score.toLocaleString('en-US'), { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: TEX.gold })
        .setOrigin(1, 0.5),
      mark: this.add
        .text(0, 0, e.best ? 'New Best' : e.universe || '', {
          fontFamily: FONT,
          fontSize: '11px',
          fontStyle: '700',
          color: e.best ? TEX.gold : TEX.ink3
        })
        .setOrigin(1, 0.5)
    }));
    this.empty = this.add
      .text(0, 0, 'No runs yet', {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: '600',
        color: TEX.ink2,
        // The tail of the y under the line is kept in the canvas too.
        padding: { top: 3, bottom: 3 }
      })
      .setOrigin(0.5)
      .setVisible(!entries.length);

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
    // The camera's own dark green fills the whole panel; the frog, the card of
    // runs and the close button keep inside the safe area, which the camera is
    // shifted onto.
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
    // The screen is one column down the middle: the frog, the word History and a
    // card of the runs, within the side margins and above the touch controls
    // band. It shrinks as a whole on a short screen, so no part of it ever
    // reaches over another.
    const pad = 24;
    const avail = h - pad * 2;
    const rows = Math.max(1, this.rows.length);
    const parts = [
      ['frog', 130, 10],
      ['title', 40, 16],
      ['card', rows * 42 + 24, 0]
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
    const cw = Math.min(w - pad * 2, 360);
    this.cardBox = { x: w / 2 - cw / 2, y: slot.card.top, w: cw, h: slot.card.h };
    this.cardK = k;
    this.drawCard();
    this.closeGfx.clear();
    this.closeGfx.fillStyle(PAL.panelHi, 0.95);
    this.closeGfx.fillCircle(this.closeX, this.closeY, 22);
    this.closeGfx.lineStyle(2, PAL.line, 0.55);
    this.closeGfx.strokeCircle(this.closeX, this.closeY, 22);
    this.closeIcon.setPosition(this.closeX, this.closeY);
    this.empty.setPosition(w / 2, slot.card.mid).setFontSize(`${Math.round(15 * k)}px`);
    if (!this.rows.length) return;

    const half = Math.min(cw / 2 - 18 * k, 158 * k);
    const rowH = slot.card.h / this.rows.length;
    const badgeS = Math.max(14, 18 * k);
    const size = `${Math.round(15 * k)}px`;
    this.rows.forEach((row, i) => {
      const ry = slot.card.top + (i + 0.5) * rowH;
      row.badge.setPosition(w / 2 - half + badgeS / 2, ry).setDisplaySize(badgeS, badgeS);
      // Under the score goes the mark of a new best, or the universe the run
      // was played in when it was not one: the score rises a little to make
      // room for either, and stays centred on the row when neither is there.
      const tag = !!row.best || !!row.universe;
      row.score.setPosition(w / 2 + half, ry - (tag ? 7 * k : 0)).setFontSize(size);
      row.mark
        .setPosition(w / 2 + half, ry + 10 * k)
        .setFontSize(`${Math.max(9, Math.round(10 * k))}px`)
        .setVisible(tag);
      // The run's own line: the level it reached, its gems and its time. On a
      // narrow panel the line shrinks to the room left before the score, so it
      // never runs under the number on the right.
      const infoX = w / 2 - half + badgeS + 8 * k;
      row.info.setPosition(infoX, ry);
      let px = Math.round(14 * k);
      row.info.setFontSize(`${px}px`);
      const room = w / 2 + half - row.score.width - 6 * k - infoX;
      if (room > 0 && row.info.width > room) {
        px = Math.max(8, Math.floor((px * room) / row.info.width));
        row.info.setFontSize(`${px}px`);
      }
    });
  }

  // The card of runs: a dark green panel ringed in green, with a faint rule
  // between its rows.
  drawCard() {
    const g = this.cardGfx;
    g.clear();
    const b = this.cardBox;
    if (!b) return;
    const k = this.cardK || 1;
    g.fillStyle(PAL.bgDeep, 0.45);
    g.fillRoundedRect(b.x - 4, b.y + 6, b.w + 8, b.h + 4, 22);
    g.fillStyle(CARD, 0.95);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, 18);
    g.lineStyle(1.5, LINE, 0.28);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, 18);
    if (this.rows.length > 1) {
      g.lineStyle(1, LINE, 0.12);
      const rowH = b.h / this.rows.length;
      for (let i = 1; i < this.rows.length; i++) {
        const ly = b.y + i * rowH;
        g.lineBetween(b.x + 16 * k, ly, b.x + b.w - 16 * k, ly);
      }
    }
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
