// The morph menu: the thirty ad-unlocked frog morphs, opened from the title
// screen. A morph the device has unlocked is worn by tapping it; the locked ones
// wait under a lock, and one of them is the daily unlockable morph, unlocked by
// watching an ad — one new morph that way a day, never a second.
import { fitCamera, offsetCamera } from '../sharp.js';
import { isTouch, safeBox } from '../intent.js';
import { frogTexture, frogSkin } from '../scores.js';
import { FROG_PLAY_FRAME } from '../art.js';
import { saveSkinKey } from '../skins.js';
import {
  MORPHS,
  unlockedMorphs,
  dailyOffer,
  dailyAdUsed,
  unlockDailyMorph
} from '../morphs.js';
import { requestReward, onRewardMoment } from '../rewards.js';
import { sfx } from '../sound.js';
import { haptic } from '../haptics.js';
import { PAL, TEX } from '../palette.js';
import { glow, glowPill } from '../ui.js';

const FONT = '-apple-system, system-ui, sans-serif';
const GOLD = PAL.gold;
const LINE = PAL.line;
const COLS_TALL = 5;
const COLS_WIDE = 6;

// How long it is until the day turns over on the device, as "5h 12m" or "12m":
// the daily morph comes back when the date does, at local midnight.
function resetIn() {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const mins = Math.max(1, Math.ceil((end.getTime() - now.getTime()) / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export class MorphsScene extends Phaser.Scene {
  constructor() {
    super('Morphs');
  }

  create() {
    this.closed = false;
    this.busy = false;
    this.touch = isTouch();
    this.cameras.main.setBackgroundColor(TEX.bgDeep);

    this.swatchGfx = this.add.graphics().setDepth(1);
    this.cardGfx = this.add.graphics().setDepth(1);
    this.closeGfx = this.add.graphics().setDepth(2);
    // A soft pulse behind the watch button while today's morph is on offer, and
    // a few fireflies drifting in the dark behind the grid.
    this.pulseGfx = this.add.graphics().setDepth(2);
    this.flyGfx = this.add.graphics().setDepth(-0.4);
    this.barGfx = this.add.graphics().setDepth(1);
    // The reveal of a morph just unlocked: rings of gold spreading from its
    // swatch, and a pop, for a moment, so the surprise is seen landing.
    this.revealI = -1;
    this.revealAt = 0;
    this.minuteSeen = -1;

    // The frog as it will be worn, above the grid.
    this.frog = this.add.image(0, 0, frogTexture()).setDepth(2);
    this.title = this.add
      .text(0, 0, 'Morphs', { fontFamily: FONT, fontSize: '32px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(2);

    // The swatches: one round swatch per morph, greyed under a lock until it
    // is unlocked. The spark beside the daily line says today's ad is on offer.
    this.locks = MORPHS.map(() =>
      this.add.image(0, 0, 'icon-lock').setDisplaySize(14, 14).setTint(PAL.ink3).setDepth(2).setVisible(false)
    );
    this.spark = this.add.image(0, 0, 'icon-sparkles').setDisplaySize(18, 18).setTint(GOLD).setDepth(3).setVisible(false);

    this.info = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(2);
    // How many morphs the device has unlocked, over a bar that fills with them,
    // so the collection is seen almost complete at a glance.
    this.progress = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '700', color: TEX.ink2 })
      .setOrigin(0.5)
      .setDepth(2);
    this.dailyLine = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '600', color: TEX.ink2 })
      .setOrigin(0.5)
      .setDepth(2);
    this.hint = this.add
      .text(0, 0, this.touch ? 'Tap a morph to wear it' : 'Arrows pick · Enter wears · Esc closes', {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: '600',
        color: TEX.ink3
      })
      .setOrigin(0.5)
      .setDepth(2);

    // The ad button: a gold pill to watch today's ad, quiet when there is no
    // morph left to unlock today.
    this.watchIcon = this.add.image(0, 0, 'icon-play').setTint(PAL.inkGold).setDepth(3).setVisible(false);
    this.watchText = this.add
      .text(0, 0, 'Watch ad', { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: TEX.inkGold })
      .setOrigin(0, 0.5)
      .setDepth(3);

    // The round close button, top right, like the records screen's.
    this.closeIcon = this.add.image(0, 0, 'icon-x').setDisplaySize(20, 20).setTint(PAL.ink).setDepth(3);

    this.tip = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false);
    // The moment behind an ad is said here, in this screen's own tip.
    onRewardMoment(() => {
      this.say('Bonus!');
      sfx.chime();
    });

    // What the device owns and wears is read once as the menu opens, so moving
    // round the swatches and wearing one never touches storage: every tap and key
    // answers at once.
    this.picked = frogSkin();
    this.unlocked = new Set(unlockedMorphs());
    this.wornKey = this.picked.key;
    this.offer = dailyOffer();
    this.sel = Math.max(0, MORPHS.indexOf(this.picked));

    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.layout(this.scale.gameSize);

    this.input.on('pointerdown', this.onTap, this);
    const kb = this.input.keyboard;
    kb.on('keydown-ESC', this.close, this);
    kb.on('keydown-P', this.close, this);
    kb.on('keydown-LEFT', () => this.move(-1, 0));
    kb.on('keydown-A', () => this.move(-1, 0));
    kb.on('keydown-RIGHT', () => this.move(1, 0));
    kb.on('keydown-D', () => this.move(1, 0));
    kb.on('keydown-UP', () => this.move(0, -1));
    kb.on('keydown-W', () => this.move(0, -1));
    kb.on('keydown-DOWN', () => this.move(0, 1));
    kb.on('keydown-S', () => this.move(0, 1));
    kb.on('keydown-ENTER', this.choose, this);
    kb.on('keydown-SPACE', this.choose, this);
  }

  say(words) {
    if (this.closed) return;
    this.tip.setText(words).setVisible(true).setAlpha(1);
    if (this.tipTween) this.tipTween.stop();
    this.tipTween = this.tweens.add({
      targets: this.tip,
      alpha: 0,
      delay: 1300,
      duration: 500,
      onComplete: () => this.tip.setVisible(false)
    });
  }

  // The whole screen: a single column on a tall panel with five swatches to a
  // row, or the frog and the words on the left and six to a row on a wide one.
  layout(gameSize) {
    // The camera's own dark green fills the whole panel; the frog, the swatches,
    // the words and the close button keep inside the safe area, which the camera
    // is shifted onto.
    const box = safeBox(gameSize.width, gameSize.height);
    fitCamera(this.cameras.main, gameSize.width, gameSize.height);
    offsetCamera(this.cameras.main, box.x, box.y);
    this.sx = box.x;
    this.sy = box.y;
    const w = box.w;
    const h = box.h;
    this.w = w;
    this.h = h;
    this.closeX = w - 40;
    this.closeY = 44;
    this.tip.setPosition(w / 2, 26);
    if (w > h * 1.06) this.layoutWide(w, h);
    else this.layoutColumn(w, h);
    this.placeClose();
    this.drawSwatches();
  }

  layoutColumn(w, h) {
    const pad = 18;
    const top = 58;
    const bot = 14;
    const avail = h - top - bot;
    const cols = COLS_TALL;
    const rows = Math.ceil(MORPHS.length / cols);
    const cell = Math.min(Math.min(w - pad * 2, 380) / cols, 72);
    const gridH = cell * rows;
    const parts = [
      ['frog', 104, 6],
      ['title', 38, 6],
      ['progress', 28, 8],
      ['grid', gridH, 10],
      ['info', 18, 4],
      ['daily', 16, 8],
      ['watch', 50, 8],
      ['hint', 16, 0]
    ];
    const need = parts.reduce((n, p) => n + p[1] + p[2], 0);
    const k = Phaser.Math.Clamp(avail / need, 0.45, 1);
    let y = top + Math.max(0, (avail - need * k) / 2);
    const slot = {};
    for (const [key, hgt, gap] of parts) {
      slot[key] = { top: y, mid: y + (hgt * k) / 2, h: hgt * k };
      y += (hgt + gap) * k;
    }
    this.frog.setPosition(w / 2, slot.frog.mid).setScale((slot.frog.h * 0.95) / FROG_PLAY_FRAME);
    this.title.setPosition(w / 2, slot.title.mid).setFontSize(`${Math.max(22, Math.round(30 * k))}px`);
    this.placeGrid(w / 2, slot.grid, cols, Math.min(w - pad * 2, 380));
    this.progressSlot = { cx: w / 2, mid: slot.progress.mid, k, maxW: w - pad * 2 };
    this.infoSlot = { cx: w / 2, mid: slot.info.mid, k, maxW: w - pad * 2 };
    this.dailySlot = { cx: w / 2, mid: slot.daily.mid, k, maxW: w - pad * 2 };
    this.watchSlot = { cx: w / 2, s: slot.watch, k, maxW: Math.min(w - pad * 2, 300) };
    this.hintSlot = { cx: w / 2, mid: slot.hint.mid, k, maxW: w - pad * 2 };
  }

  layoutWide(w, h) {
    const pad = 20;
    const gap = 18;
    const leftW = Math.min(210, (w - pad * 2) * 0.36);
    const rightW = w - pad * 2 - leftW - gap;
    const leftX = pad + leftW / 2;
    const rightX = pad + leftW + gap + rightW / 2;
    const top = 58;
    const avail = h - top - 14;
    const cols = COLS_WIDE;
    const rows = Math.ceil(MORPHS.length / cols);
    const cell = Math.min(rightW / cols, avail / rows, 66);
    const gridH = cell * rows;
    const gridSlot = { top: top + Math.max(0, (avail - gridH) / 2), mid: 0, h: gridH };
    this.placeGrid(rightX, gridSlot, cols, rightW);
    const parts = [
      ['frog', 110, 6],
      ['title', 36, 6],
      ['progress', 28, 8],
      ['info', 18, 4],
      ['daily', 16, 8],
      ['watch', 46, 8],
      ['hint', 16, 0]
    ];
    const need = parts.reduce((n, p) => n + p[1] + p[2], 0);
    const k = Phaser.Math.Clamp(avail / need, 0.45, 1);
    let y = top + Math.max(0, (avail - need * k) / 2);
    const slot = {};
    for (const [key, hgt, g] of parts) {
      slot[key] = { top: y, mid: y + (hgt * k) / 2, h: hgt * k };
      y += (hgt + g) * k;
    }
    this.frog.setPosition(leftX, slot.frog.mid).setScale((slot.frog.h * 0.95) / FROG_PLAY_FRAME);
    this.title.setPosition(leftX, slot.title.mid).setFontSize(`${Math.max(20, Math.round(28 * k))}px`);
    this.infoSlot = { cx: leftX, mid: slot.info.mid, k, maxW: leftW };
    this.progressSlot = { cx: leftX, mid: slot.progress.mid, k, maxW: leftW };
    this.dailySlot = { cx: leftX, mid: slot.daily.mid, k, maxW: leftW };
    this.watchSlot = { cx: leftX, s: slot.watch, k, maxW: leftW };
    this.hintSlot = { cx: leftX, mid: slot.hint.mid, k, maxW: leftW };
  }

  // The swatches in rows: the grid is centred on cx, with the cell kept at the
  // panel's own scale so it never reaches past the column it was given.
  placeGrid(cx, s, cols, maxW) {
    const rows = Math.ceil(MORPHS.length / cols);
    const cell = Math.min(maxW / cols, s.h / rows);
    this.cols = cols;
    this.swatchR = Phaser.Math.Clamp(cell * 0.32, 8, 22);
    this.cellXs = [];
    this.cellYs = [];
    const gx = cx - (cell * cols) / 2 + cell / 2;
    const top = s.mid ? s.mid - (cell * rows) / 2 : s.top;
    for (let i = 0; i < MORPHS.length; i++) {
      this.cellXs.push(gx + (i % cols) * cell);
      this.cellYs.push(top + (Math.floor(i / cols) + 0.5) * cell);
    }
  }

  placeClose() {
    this.closeGfx.clear();
    this.closeGfx.fillStyle(PAL.panelHi, 0.95);
    this.closeGfx.fillCircle(this.closeX, this.closeY, 22);
    this.closeGfx.lineStyle(2, PAL.line, 0.55);
    this.closeGfx.strokeCircle(this.closeX, this.closeY, 22);
    this.closeIcon.setPosition(this.closeX, this.closeY);
  }

  // The swatches for every morph: a round swatch in its colours once unlocked,
  // and until then a whisper of its own colour under the dark and a lock, so the
  // one waiting is wanted. The worn morph is larger and ringed with a gold glow,
  // the picked one with a white ring. The frog stands in a warm spotlight above
  // them all.
  drawSwatches() {
    if (!this.cellXs) return;
    const g = this.swatchGfx;
    const r = this.swatchR;
    g.clear();
    const offer = this.offer;
    const wornKey = this.wornKey;
    const now = this.time.now || 0;
    const reveal = this.revealI >= 0 && now - this.revealAt < 800;
    // A warm spotlight behind the frog, so it is the one bright thing above the grid.
    const fx = this.frog.x;
    const fy = this.frog.y;
    const fr = Math.max(50, this.frog.displayHeight * 0.95);
    glow(g, fx, fy, fr, PAL.gold, 0.55);
    glow(g, fx, fy, fr * 0.72, PAL.mint, 0.35);
    MORPHS.forEach((morph, i) => {
      const x = this.cellXs[i];
      const y = this.cellYs[i];
      const earned = this.unlocked.has(morph.key);
      const worn = morph.key === wornKey;
      const sel = i === this.sel;
      const rr = worn ? r * 1.14 : r;
      if (worn) glow(g, x, y, r * 2.2, PAL.gold, 0.65);
      if (reveal && i === this.revealI) {
        // The rings of a reveal spread out of its swatch and fade as they go,
        // so the new morph is seen arriving and not only found there.
        const t = (now - this.revealAt) / 800;
        for (let q = 0; q < 2; q++) {
          const rt = t - q * 0.22;
          if (rt <= 0) continue;
          g.lineStyle(3 - q, PAL.gold, (1 - rt) * 0.9);
          g.strokeCircle(x, y, r * (1.2 + rt * 1.8));
        }
        glow(g, x, y, r * (1.8 + 0.5 * (1 - t)), PAL.goldGlow, 0.8 * (1 - t));
      }
      g.fillStyle(PAL.panelLo, 0.95);
      g.fillCircle(x, y, rr + 2);
      if (earned) {
        g.fillStyle(morph.pal.body, 1);
        g.fillCircle(x, y, rr);
        g.fillStyle(morph.pal.light, 0.85);
        g.fillCircle(x - rr * 0.3, y - rr * 0.32, rr * 0.22);
        g.fillCircle(x + rr * 0.34, y + rr * 0.26, rr * 0.17);
        g.fillStyle(morph.pal.dark, 0.5);
        g.fillCircle(x - rr * 0.22, y + rr * 0.44, rr * 0.16);
      } else {
        // A locked morph shows a whisper of its own colour: dark enough to read
        // as still to come, bright enough to be wanted.
        g.fillStyle(morph.pal.body, 0.42);
        g.fillCircle(x, y, rr);
        g.fillStyle(PAL.bgDeep, 0.3);
        g.fillCircle(x, y, rr);
        g.fillStyle(morph.pal.light, 0.22);
        g.fillCircle(x - rr * 0.3, y - rr * 0.32, rr * 0.22);
        g.fillStyle(morph.pal.dark, 0.28);
        g.fillCircle(x - rr * 0.22, y + rr * 0.44, rr * 0.16);
      }
      if (worn) {
        g.lineStyle(3, GOLD, 0.95);
        g.strokeCircle(x, y, rr + 3);
        g.lineStyle(1.5, PAL.goldHi, 0.55);
        g.strokeCircle(x, y, rr + 6);
      }
      if (sel) {
        g.lineStyle(2, PAL.ink, 0.9);
        g.strokeCircle(x, y, rr + 8);
      }
    });
    const lockS = Math.max(10, r * 0.9);
    this.locks.forEach((lock, i) => {
      const earned = this.unlocked.has(MORPHS[i].key);
      lock
        .setDisplaySize(lockS, lockS)
        .setTint(earned ? PAL.ink3 : PAL.ink2)
        .setAlpha(earned ? 1 : 0.8)
        .setVisible(!earned)
        .setPosition(this.cellXs[i] + r * 0.78, this.cellYs[i] + r * 0.78);
    });

    // The name of the picked morph under the grid, in gold when it can be worn.
    const picked = MORPHS[this.sel] || MORPHS[0];
    const got = this.unlocked.has(picked.key);
    if (this.infoSlot) {
      const { cx, mid, k, maxW } = this.infoSlot;
      const words = picked.key === wornKey
        ? `${picked.name.toUpperCase()} · WORN`
        : got
          ? picked.name.toUpperCase()
          : `${picked.name.toUpperCase()} · LOCKED`;
      this.info.setText(words).setColor(got ? TEX.gold : TEX.ink2).setPosition(cx, mid);
      this.fitText(this.info, Math.max(11, Math.round(14 * k)), maxW);
    }
    // The collection's progress: how many of the thirty are unlocked, over a bar
    // that fills as they are, so nearly complete is seen at a glance.
    const count = this.unlocked.size;
    const total = MORPHS.length;
    if (this.progressSlot) {
      const { cx, mid, k, maxW } = this.progressSlot;
      const all = count >= total;
      const words = all ? 'Every morph unlocked' : `${count} of ${total} unlocked`;
      this.progress
        .setText(words)
        .setColor(all ? TEX.gold : TEX.ink2)
        .setPosition(cx, mid - 6 * k);
      this.fitText(this.progress, Math.max(10, Math.round(12 * k)), maxW);
      const bw = Math.min(maxW, 210 * k);
      const bh = Math.max(3, 5 * k);
      const x0 = cx - bw / 2;
      const y0 = mid + 4 * k;
      this.barGfx.clear();
      this.barGfx.fillStyle(PAL.panelLo, 0.95);
      this.barGfx.fillRoundedRect(x0, y0, bw, bh, bh / 2);
      if (count > 0) {
        this.barGfx.fillStyle(all ? PAL.gold : PAL.mint, 1);
        this.barGfx.fillRoundedRect(x0, y0, Math.max(bh, (bw * count) / total), bh, bh / 2);
      }
      this.barGfx.lineStyle(1, all ? PAL.goldHi : PAL.line, 0.55);
      this.barGfx.strokeRoundedRect(x0, y0, bw, bh, bh / 2);
    }
    this.spark.setVisible(false);
    if (this.dailySlot) {
      const { cx, mid, k, maxW } = this.dailySlot;
      let line;
      if (offer) line = "Today's morph: one random locked morph";
      else if (dailyAdUsed()) line = `Next daily morph in ${resetIn()}`;
      else line = 'Every morph in the swamp is yours';
      this.dailyLine.setText(line).setColor(offer ? TEX.ink2 : TEX.ink3).setPosition(cx, mid);
      this.fitText(this.dailyLine, Math.max(10, Math.round(12 * k)), maxW - (offer ? 22 * k : 0));
      if (offer) {
        const size = Math.max(12, Math.round(15 * k));
        const sx = cx - this.dailyLine.width / 2 - size * 0.65;
        glow(g, sx, mid, size * 1.3, PAL.gold, 0.6);
        this.spark
          .setDisplaySize(size, size)
          .setVisible(true)
          .setPosition(sx, mid);
      }
    }
    if (this.hintSlot) {
      const { cx, mid, k, maxW } = this.hintSlot;
      this.hint.setPosition(cx, mid);
      this.fitText(this.hint, Math.max(10, Math.round(11 * k)), maxW);
    }
    this.drawWatch(offer);
  }

  // The page breathes while it is looked at: a soft gold pulse behind the watch
  // button while today's morph is on offer, fireflies drifting in the dark behind
  // the grid, the rings of a reveal still spreading, and the countdown to the
  // next day's morph read again each minute.
  update() {
    const now = this.time.now || 0;
    const fg = this.flyGfx;
    if (fg) {
      fg.clear();
      const t = now / 1000;
      const w = this.w || 0;
      const h = this.h || 0;
      for (let i = 0; i < 5; i++) {
        const a = t * (0.14 + 0.03 * i) + i * 1.7;
        const x = w * (0.5 + 0.46 * Math.sin(a * 1.2 + i * 2));
        const y = h * (0.3 + 0.32 * Math.sin(a * 0.9 + i * 1.4));
        const light = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.1);
        fg.fillStyle(i % 2 ? PAL.mint : PAL.gold, 0.05 + 0.08 * light);
        fg.fillCircle(x, y, 4.5 + 2.5 * light);
        fg.fillStyle(i % 2 ? PAL.mint : PAL.gold, 0.14 + 0.24 * light);
        fg.fillCircle(x, y, 1.3 + 0.8 * light);
      }
    }
    const pg = this.pulseGfx;
    if (pg) {
      pg.clear();
      if (this.offer && !this.busy && this.watchBox) {
        const pulse = 0.55 + 0.45 * Math.sin((now / 1000) * 2.4);
        glowPill(pg, this.watchBox, this.watchBox.h / 2, PAL.goldGlow, 0.4 * pulse);
      }
    }
    if (this.revealI >= 0) {
      if (now - this.revealAt < 800) this.drawSwatches();
      else this.revealI = -1;
    }
    const m = Math.floor(Date.now() / 60000);
    if (m !== this.minuteSeen) {
      const first = this.minuteSeen < 0;
      this.minuteSeen = m;
      if (!first) this.drawSwatches();
    }
  }

  // A word or a line shrunk to fit its slot, never smaller than a readable size.
  fitText(text, size, maxW) {
    text.setFontSize(`${size}px`);
    if (text.width > maxW && text.width > 0) {
      text.setFontSize(`${Math.max(9, Math.floor((size * maxW) / text.width))}px`);
    }
  }

  // The ad button: gold with a soft glow and a highlight while today's morph can
  // be unlocked, a quiet card when there is none left to unlock today.
  drawWatch(offer) {
    const live = offer && !this.busy;
    const words = this.busy
      ? 'Watching ad…'
      : offer
        ? 'Watch ad to unlock'
        : dailyAdUsed()
          ? 'Come back tomorrow'
          : 'All morphs unlocked';
    this.watchText.setText(words);
    const g = this.cardGfx;
    g.clear();
    const slot = this.watchSlot;
    if (!slot) return;
    const { cx, s, k, maxW } = slot;
    this.watchText.setFontSize(`${Math.max(12, Math.round(15 * k))}px`);
    const hasIcon = live;
    const icon = s.h * 0.36;
    const room = maxW - (hasIcon ? icon + 10 * k : 0) - 30 * k;
    if (this.watchText.width > room && room > 0) {
      const size = parseFloat(this.watchText.style.fontSize) || 14;
      this.watchText.setFontSize(`${Math.max(10, Math.floor((size * room) / this.watchText.width))}px`);
    }
    const group = this.watchText.width + (hasIcon ? icon + 10 * k : 0);
    const w = Math.min(maxW, Math.max(group + 44 * k, 190 * k));
    const h = s.h;
    const x = cx - w / 2;
    const y = s.top;
    this.watchBox = { x, y, w, h };
    const x0 = cx - group / 2;
    this.watchIcon.setVisible(hasIcon);
    this.watchText.setOrigin(hasIcon ? 0 : 0.5, 0.5);
    if (hasIcon) {
      this.watchIcon.setDisplaySize(icon, icon).setPosition(x0 + icon / 2, s.mid);
      this.watchText.setPosition(x0 + icon + 10 * k, s.mid);
    } else {
      this.watchText.setPosition(cx, s.mid);
    }
    const box = { x, y, w, h };
    if (live) glowPill(g, box, h / 2, PAL.goldGlow, 0.35);
    g.fillStyle(PAL.bgDeep, 0.45);
    g.fillRoundedRect(x, y + 3, w, h, h / 2);
    g.fillStyle(live ? GOLD : PAL.panelHi, 1);
    g.fillRoundedRect(x, y, w, h, h / 2);
    if (live) {
      g.fillStyle(PAL.goldHi, 0.28);
      g.fillRoundedRect(x + 4, y + 3, w - 8, h * 0.4, h * 0.2);
    }
    g.lineStyle(2, live ? PAL.goldHi : PAL.line, live ? 0.8 : 0.4);
    g.strokeRoundedRect(x, y, w, h, h / 2);
    this.watchIcon.setTint(PAL.inkGold);
    this.watchText.setColor(live ? TEX.inkGold : TEX.ink2);
  }

  // The morph under a point, or -1 when the point is between the swatches.
  swatchAt(x, y) {
    if (!this.cellXs) return -1;
    return this.cellXs.findIndex(
      (sx, i) => Math.hypot(x - sx, y - this.cellYs[i]) < this.swatchR + 8
    );
  }

  onWatch(x, y) {
    const b = this.watchBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  onTap(p) {
    // Everything on this screen is inside the safe area, so the tap is moved into
    // that box before it is answered.
    const x = p.x - (this.sx || 0);
    const y = p.y - (this.sy || 0);
    if (Math.hypot(x - this.closeX, y - this.closeY) < 32) {
      this.close();
      return;
    }
    if (this.onWatch(x, y)) {
      this.watch();
      return;
    }
    const i = this.swatchAt(x, y);
    if (i >= 0) this.pick(i);
  }

  // A swatch is picked: an unlocked morph is worn at once, a locked one only
  // says what it is. The ad for the day's random locked morph is the button.
  pick(i) {
    const morph = MORPHS[i];
    if (!morph) return;
    this.sel = i;
    if (this.unlocked.has(morph.key)) {
      saveSkinKey(morph.key);
      this.picked = morph;
      this.wornKey = morph.key;
      this.frog.setTexture(`${morph.prefix}frog`);
      sfx.gem();
    } else {
      sfx.tap();
      if (this.offer) this.say("Watch today's ad to unlock one");
    }
    this.drawSwatches();
  }

  choose() {
    if (this.busy) return;
    this.pick(this.sel);
  }

  move(dx, dy) {
    if (this.busy) return;
    const cols = this.cols || COLS_TALL;
    const n = MORPHS.length;
    let i = this.sel + dx + dy * cols;
    i = ((i % n) + n) % n;
    this.sel = i;
    sfx.tap();
    this.drawSwatches();
  }

  // Watch today's ad: one of the locked morphs is drawn at random and unlocked
  // when the reward comes back, and worn straight away; nothing is unlocked if
  // it is turned down. With no ad left to watch today, the button only leads
  // back to the start screen.
  watch() {
    if (this.busy) return;
    if (!this.offer) {
      sfx.tap();
      this.close();
      return;
    }
    this.busy = true;
    this.drawSwatches();
    requestReward('morph').then((won) => {
      this.busy = false;
      if (!won) {
        if (!this.closed) this.drawSwatches();
        return;
      }
      const got = unlockDailyMorph();
      if (!got || this.closed) return;
      saveSkinKey(got.key);
      this.unlocked.add(got.key);
      this.offer = dailyOffer();
      this.picked = got;
      this.wornKey = got.key;
      this.sel = MORPHS.indexOf(got);
      this.frog.setTexture(`${got.prefix}frog`);
      // The new morph is not just worn: rings of gold spread from its swatch and
      // it pops, with a gold line and a chime, so the surprise is felt landing.
      this.revealI = this.sel;
      this.revealAt = this.time.now || 0;
      sfx.gem();
      this.time.delayedCall(110, () => {
        if (!this.closed) sfx.chime();
      });
      haptic('chime');
      this.say(`New morph: ${got.name}`);
      this.drawSwatches();
    });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.scene.start('Title');
  }
}
