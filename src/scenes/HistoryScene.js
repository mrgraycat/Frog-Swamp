// The history screen: the last ten finished runs, newest first. Each shows its
// rank's badge, the level it reached, the gems gathered and the time survived on
// the left, its score in gold on the right, with a new best marked. Only a run
// summary writes here.
import { loadHistory, loadRecords, frogTexture } from '../scores.js';
import { FROG_PLAY_FRAME } from '../art.js';
import { rankIcon } from '../ranks.js';
import { safeBox } from '../intent.js';
import { fitCamera, offsetCamera } from '../sharp.js';
import { PAL, TEX } from '../palette.js';
import { cardPill } from '../ui.js';
import { MenuHeader, drawQuietBackdrop, drawMenuFireflies } from '../menu.js';

const FONT = '-apple-system, system-ui, sans-serif';
const GOLD = PAL.gold;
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
    const records = loadRecords();

    this.backGfx = this.add.graphics().setDepth(-2);
    this.flyGfx = this.add.graphics().setDepth(-0.6);
    this.cardGfx = this.add.graphics().setDepth(0);
    // The header every sub-menu wears: Back on the left, History centred and
    // the best score as a gold badge on the right.
    this.header = new MenuHeader(this, 'History');
    this.header.setBadge(
      records.best > 0 ? `Best ${records.best.toLocaleString('en-US')}` : 'No Runs',
      'trophy'
    );

    this.frog = this.add.image(0, 0, frogTexture()).setScale(2);

    // A row for each run: the rank's small badge, the level it reached, the
    // gems it gathered and the time it survived on the left, its score in gold
    // on the right, and under its score the mark of a new best, or the universe
    // the run was played in when it was not one.
    this.rows = entries.map((e) => ({
      best: e.best,
      universe: e.universe,
      badge: this.add.image(0, 0, rankIcon(this, e.rank)).setTint(GOLD).setDepth(1),
      info: this.add
        .text(0, 0, `Lv ${e.level} · ${e.gems.toLocaleString('en-US')} gems · ${ranFor(e.time)}`, {
          fontFamily: FONT,
          fontSize: '14px',
          color: TEX.ink2,
          // The line drops below its own height (the tail of the g in gems),
          // so the canvas keeps a little room under the letters and none of
          // them is ever cut off along the bottom.
          padding: { top: 3, bottom: 3 }
        })
        .setOrigin(0, 0.5)
        .setDepth(1),
      score: this.add
        .text(0, 0, e.score.toLocaleString('en-US'), {
          fontFamily: FONT,
          fontSize: '15px',
          fontStyle: '700',
          color: TEX.gold
        })
        .setOrigin(1, 0.5)
        .setDepth(1),
      mark: this.add
        .text(0, 0, e.best ? 'New Best' : e.universe || '', {
          fontFamily: FONT,
          fontSize: '11px',
          fontStyle: '700',
          color: e.best ? TEX.gold : TEX.ink3
        })
        .setOrigin(1, 0.5)
        .setDepth(1)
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
      .setDepth(1)
      .setVisible(!entries.length);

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
    // the frog and the card of runs keep inside the safe area, which the camera
    // is shifted onto.
    const box = safeBox(pw, ph);
    fitCamera(this.cameras.main, pw, ph);
    offsetCamera(this.cameras.main, box.x, box.y);
    this.sx = box.x;
    this.sy = box.y;
    const w = box.w;
    const h = box.h;
    this.w = w;
    this.h = h;

    drawQuietBackdrop(this.backGfx, w, h, w > h * 1.06);
    const k = Phaser.Math.Clamp(Math.min(w / 400, h / 700), 0.6, 1.15);
    this.cardK = k;
    this.header.layout(w, Math.min(1, k));
    const top = this.header.backBox ? this.header.backBox.y + this.header.backBox.h + 10 : 56;

    // One column down the middle under the header: the frog and the card of
    // runs, within the side margins and shrunk as a whole on a short screen.
    const pad = 20;
    const avail = h - top - pad;
    const rows = Math.max(1, this.rows.length);
    const parts = [
      ['frog', 112, 8],
      ['card', rows * 42 + 24, 0]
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
    const cw = Math.min(w - pad * 2, 360);
    this.cardBox = { x: w / 2 - cw / 2, y: slot.card.top, w: cw, h: slot.card.h };
    this.drawCard();
    this.empty.setPosition(w / 2, slot.card.mid).setFontSize(`${Math.round(15 * fit)}px`);
    if (!this.rows.length) return;

    const rk = fit;
    const half = Math.min(cw / 2 - 18 * rk, 158 * rk);
    const rowH = slot.card.h / this.rows.length;
    const badgeS = Math.max(14, 18 * rk);
    const size = `${Math.round(15 * rk)}px`;
    this.rows.forEach((row, i) => {
      const ry = slot.card.top + (i + 0.5) * rowH;
      row.badge.setPosition(w / 2 - half + badgeS / 2, ry).setDisplaySize(badgeS, badgeS);
      // Under the score goes the mark of a new best, or the universe the run
      // was played in when it was not one: the score rises a little to make
      // room for either, and stays centred on the row when neither is there.
      const tag = !!row.best || !!row.universe;
      row.score.setPosition(w / 2 + half, ry - (tag ? 7 * rk : 0)).setFontSize(size);
      row.mark
        .setPosition(w / 2 + half, ry + 10 * rk)
        .setFontSize(`${Math.max(9, Math.round(10 * rk))}px`)
        .setVisible(tag);
      // The run's own line: the level it reached, its gems and its time. On a
      // narrow panel the line shrinks to the room left before the score — or
      // before the mark under it, when that is the wider of the two — so it never
      // runs under the number on the right nor under the universe below it.
      const infoX = w / 2 - half + badgeS + 8 * rk;
      row.info.setPosition(infoX, ry);
      let px = Math.round(14 * rk);
      row.info.setFontSize(`${px}px`);
      const rightHalf = Math.max(row.score.width, tag ? row.mark.width : 0);
      const room = w / 2 + half - rightHalf - 6 * rk - infoX;
      if (room > 0 && row.info.width > room) {
        px = Math.max(8, Math.floor((px * room) / row.info.width));
        row.info.setFontSize(`${px}px`);
      }
    });
  }

  // The card of runs: a dark panel, raised with a dark lip and a faint light
  // face, a crisp teal border, and a faint rule between every pair of rows.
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
        g.lineBetween(b.x + 16 * k, ly, b.x + b.w - 16 * k, ly);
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
