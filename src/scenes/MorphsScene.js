// The morph menu: a hundred and fifty colourings of the frog, opened from the
// title screen. A morph the device has unlocked is worn by tapping it; the locked
// ones wait under a lock, and the daily ad unlocks one of them a day.
//
// The collection is far too long for one screen, so the page is a fixed header
// over a grid that scrolls under the thumb, with a slim gold scroll bar on its
// right, a search, a filter and a sort above it, and a number on every swatch.
// It is all built from the list, so a later release can simply add more.
import { fitCamera, offsetCamera } from '../sharp.js';
import { ensureFrogFrames } from '../art.js';
import { isTouch, safeBox } from '../intent.js';
import { frogTexture, frogSkin } from '../scores.js';
import { FROG_PLAY_FRAME } from '../art.js';
import { saveSkinKey } from '../skins.js';
import {
  MORPHS,
  FAMILIES,
  familyOf,
  morphNumber,
  unlockedMorphs,
  unlockedCount,
  dailyOffer,
  dailyAdUsed,
  unlockDailyMorph,
  allUnlocked,
  completeCelebrationDue,
  markCompleteCelebrated
} from '../morphs.js';
import { requestReward, onRewardMoment } from '../rewards.js';
import { sfx } from '../sound.js';
import { haptic } from '../haptic.js';
import { PAL, TEX } from '../palette.js';
import { glow, glowPill, cardPill, lipPill, facePill } from '../ui.js';
import { MenuHeader, drawQuietBackdrop, drawMenuFireflies } from '../menu.js';

const FONT = '-apple-system, system-ui, sans-serif';
const GOLD = PAL.gold;
// The grid's columns: a tall panel fits five to a row, a wide one six.
const COLS_TALL = 5;
const COLS_WIDE = 6;
// Room kept over the first row and under the last inside the scroll window:
// the first swatch's halo is never clipped at rest, and the last row can scroll
// clear of the foot.
const PAD_TOP = 12;
const PAD_BOTTOM = 18;
// How far a finger may drift between down and up and still count as a tap: a
// thumb resting on a swatch wobbles a few pixels, and the grid must never
// shift out from under it before the tap is done.
const TAP_SLOP = 12;

// The sort orders, in the order the pill cycles them.
const SORTS = [
  { key: 'no', label: 'Number' },
  { key: 'unlocked', label: 'Unlocked' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'family', label: 'Family' },
  { key: 'az', label: 'A–Z' }
];

// How long it is until the day turns over on the device, as "5h 12m" or "12m".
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

    // The scroll viewport's clip: in Phaser 4 a mask is a filter, so a hidden
    // shape of a rounded rect, drawn in the viewport's own place, is rendered as
    // the mask of the swatches, the numbers and the edge fades together, cutting
    // all three cleanly at the window's rounded corners. It is drawn again only
    // as the panel is laid out.
    this.viewMask = this.add.graphics().setVisible(false);

    // The number texts are made up front and reused as the list scrolls, so a
    // hundred and fifty swatches need no texts of their own. They share one
    // container that wears the viewport's mask, so a number is cut at its edge
    // exactly as the swatch above it is.
    this.numLayer = this.add
      .container(0, 0)
      .enableFilters()
      .setDepth(1.4);
    this.numMaskCtrl = this.numLayer.filters.internal.addMask(this.viewMask);
    this.numMaskCtrl.autoUpdate = false;
    this.numPool = [];
    this.numUsed = 0;
    this.growNumPool(40);

    // What the device has, and what it is wearing, read once as the page opens.
    this.unlocked = new Set(unlockedMorphs());
    this.picked = frogSkin();
    this.wornKey = this.picked.key;
    this.offer = dailyOffer();
    this.sel = Math.max(0, MORPHS.findIndex((m) => m.key === this.picked.key));
    // The page's own state: which sort, which filter, what is searched for, and
    // where the grid is scrolled to.
    this.sortKey = 'no';
    this.filter = 'all';
    this.query = '';
    this.scroll = 0;
    this.scrollTo = 0;
    this.drag = null;
    this.barDrag = null;
    this.visible = [];
    this.revealKey = '';
    // True while the reveal card is the celebration of the full collection.
    this.revealDone = false;

    this.backGfx = this.add.graphics().setDepth(-2);
    this.flyGfx = this.add.graphics().setDepth(-0.4);
    // The scroll viewport's own dark card, behind the swatches and inside the
    // header toolbar, so the list sits in a place of its own.
    this.viewGfx = this.add.graphics().setDepth(0.8);
    this.swatchGfx = this.add.graphics().setDepth(1);
    this.swatchGfx.enableFilters();
    this.swatchMaskCtrl = this.swatchGfx.filters.internal.addMask(this.viewMask);
    this.swatchMaskCtrl.autoUpdate = false;
    this.cardGfx = this.add.graphics().setDepth(1.6);
    this.barGfx = this.add.graphics().setDepth(3);
    // The soft bands at the window's top and bottom, over the swatches and their
    // numbers, so a row dissolves out of sight instead of being cut off. They
    // wear the same rounded mask as the list, so a band follows the window's
    // corners rather than squaring them off while it fades.
    this.fadeGfx = this.add.graphics().setDepth(2.5);
    this.fadeGfx.enableFilters();
    this.fadeMaskCtrl = this.fadeGfx.filters.internal.addMask(this.viewMask);
    this.fadeMaskCtrl.autoUpdate = false;
    // The viewport's own teal rim, drawn over the swatches and the fades alike,
    // so all four rounded corners stay crisp and unbroken while the list scrolls.
    this.rimGfx = this.add.graphics().setDepth(2.8);
    this.pulseGfx = this.add.graphics().setDepth(2);
    this.revealGfx = this.add.graphics().setDepth(20);

    // The header every sub-menu wears: Back on the left, Morphs centred and
    // the number unlocked as a gold badge on the right.
    this.header = new MenuHeader(this, 'Morphs');
    this.header.setBadge('', 'sparkles');

    // The frog as it will be worn, at the top of the page.
    this.frog = this.add.image(0, 0, frogTexture()).setDepth(2);
    // The picked morph, by number and name, and the state it is in.
    this.headNum = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(2);
    this.headName = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '17px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(2);
    this.headHook = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '10px', fontStyle: '600', color: TEX.ink2 })
      .setOrigin(0.5)
      .setDepth(2);
    this.headStars = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '11px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(2);
    this.progress = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '700', color: TEX.ink2 })
      .setOrigin(0.5)
      .setDepth(2);
    this.dailyLine = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '11px', fontStyle: '600', color: TEX.ink3 })
      .setOrigin(0.5)
      .setDepth(2);
    // The one line of controls above the grid: search, filters and sort.
    this.searchText = this.add
      .text(0, 0, 'Search name or number', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '600',
        color: TEX.ink3
      })
      .setOrigin(0, 0.5)
      .setDepth(2);
    this.filterText = this.add
      .text(0, 0, 'All', { fontFamily: FONT, fontSize: '12px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(2);
    this.sortText = this.add
      .text(0, 0, 'Number', { fontFamily: FONT, fontSize: '12px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(2);
    this.countText = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '11px', fontStyle: '600', color: TEX.ink3 })
      .setOrigin(1, 0.5)
      .setDepth(2);
    this.watchText = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: TEX.inkGold })
      .setOrigin(0.5)
      .setDepth(2);
    this.watchIcon = this.add.image(0, 0, 'icon-play').setTint(PAL.inkGold).setDepth(2).setVisible(false);
    this.spark = this.add.image(0, 0, 'icon-sparkles').setDisplaySize(16, 16).setTint(GOLD).setDepth(3).setVisible(false);
    // The family the grid is showing, over the grid's top edge.
    this.bandText = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '11px', fontStyle: '700', color: TEX.ink3 })
      .setOrigin(0, 0.5)
      .setDepth(2);
    this.hint = this.add
      .text(0, 0, this.touch ? 'Tap to wear · drag to scroll' : 'Drag or use arrow keys · Enter wears · Esc closes', {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: '600',
        color: TEX.ink3
      })
      .setOrigin(0.5)
      .setDepth(2);
    this.empty = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '600', color: TEX.ink2, align: 'center' })
      .setOrigin(0.5)
      .setDepth(2)
      .setVisible(false);
    this.clearText = this.add
      .text(0, 0, 'Clear', { fontFamily: FONT, fontSize: '12px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(2)
      .setVisible(false);

    // The reveal card, over everything: a gold ribbon, the number, the frog in
    // the new morph, its name, and the two ways on.
    this.revealDim = this.add
      .rectangle(0, 0, 10, 10, PAL.bgDeep, 0.72)
      .setOrigin(0)
      .setDepth(18)
      .setVisible(false);
    this.revealTitle = this.add
      .text(0, 0, 'MORPH UNLOCKED', {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: '700',
        color: TEX.inkGold
      })
      .setOrigin(0.5)
      .setDepth(21)
      .setVisible(false);
    this.revealNum = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(21)
      .setVisible(false);
    this.revealFrog = this.add.image(0, 0, frogTexture()).setDepth(21).setVisible(false);
    this.revealName = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '22px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(21)
      .setVisible(false);
    this.revealFamily = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '11px', fontStyle: '600', color: TEX.ink3 })
      .setOrigin(0.5)
      .setDepth(21)
      .setVisible(false);
    // The words the full collection says under its family, telling the player
    // to keep an eye out for the morphs still to come.
    this.revealNote = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '600', color: TEX.ink2, align: 'center' })
      .setOrigin(0.5)
      .setDepth(21)
      .setVisible(false);
    this.revealWear = this.add
      .text(0, 0, 'Wear It', { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: TEX.inkGold })
      .setOrigin(0.5)
      .setDepth(22)
      .setVisible(false);
    this.revealClose = this.add
      .image(0, 0, 'icon-x')
      .setDisplaySize(16, 16)
      .setTint(PAL.ink)
      .setDepth(22)
      .setVisible(false);
    this.revealBox = null;
    this.revealWearBox = null;
    this.revealCloseBox = null;

    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      this.input.off('pointerdown', this.onDown, this);
      this.input.off('pointermove', this.onMove, this);
      this.input.off('pointerup', this.onUp, this);
      this.input.off('pointerupoutside', this.cancelDrag, this);
      this.input.off('pointercancel', this.cancelDrag, this);
      this.input.off('wheel', this.onWheel, this);
    });
    this.layout(this.scale.gameSize);

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    // A finger lifted off the page, or a touch taken away: the grid lets go
    // of it rather than keeping a drag that never ends.
    this.input.on('pointerupoutside', this.cancelDrag, this);
    this.input.on('pointercancel', this.cancelDrag, this);
    this.input.on('wheel', this.onWheel, this);
    const kb = this.input.keyboard;
    kb.on('keydown-ESC', this.onEscape, this);
    kb.on('keydown-P', this.onEscape, this);
    kb.on('keydown-LEFT', () => this.move(-1, 0), this);
    kb.on('keydown-A', () => this.move(-1, 0), this);
    kb.on('keydown-RIGHT', () => this.move(1, 0), this);
    kb.on('keydown-D', () => this.move(1, 0), this);
    kb.on('keydown-UP', () => this.move(0, -1), this);
    kb.on('keydown-W', () => this.move(0, -1), this);
    kb.on('keydown-DOWN', () => this.move(0, 1), this);
    kb.on('keydown-S', () => this.move(0, 1), this);
    kb.on('keydown-PAGE_UP', () => this.page(-1), this);
    kb.on('keydown-PAGE_DOWN', () => this.page(1), this);
    kb.on('keydown-HOME', () => this.move(-MORPHS.length, 0), this);
    kb.on('keydown-END', () => this.move(MORPHS.length, 0), this);
    kb.on('keydown-ENTER', this.choose, this);
    kb.on('keydown-SPACE', this.choose, this);
    kb.on('keydown-F', this.cycleFilter, this);
    kb.on('keydown-O', this.cycleSort, this);
    // The key that brings the search up on a keyboard.
    kb.on('keydown-SLASH', this.focusSearch, this);

    // The phone's own keyboard, in a field laid over the search pill. It is only
    // in the page while this scene is open.
    this.makeSearchField();

    this.rebuild();
    onRewardMoment(() => {
      this.say('Bonus!');
      sfx.chime();
    });
    // A device that already has every morph (from before this release, or from
    // the tester's switch) is congratulated once, the first time the page is
    // opened: the card celebrates the most recently unlocked morph, and the
    // completion is remembered so it is never said twice.
    if (completeCelebrationDue()) {
      const keys = unlockedMorphs();
      const last = MORPHS.find((m) => m.key === keys[keys.length - 1]) || MORPHS[MORPHS.length - 1];
      const i = this.visible.findIndex((m) => m.key === last.key);
      if (i >= 0) {
        this.sel = i;
        this.scrollIntoView(i);
        this.applyScroll();
        this.drawSwatches();
      }
      markCompleteCelebrated();
      this.showReveal(last, true);
    }
  }

  // The search field: one input, styled in the page's own colours, over the
  // canvas. iOS gives it the phone's keyboard (and dictation) for free, and the
  // grid narrows as it is typed into.
  makeSearchField() {
    const el = document.createElement('input');
    el.type = 'search';
    el.setAttribute('autocomplete', 'off');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('autocapitalize', 'characters');
    el.setAttribute('spellcheck', 'false');
    el.setAttribute('enterkeyhint', 'search');
    el.setAttribute('aria-label', 'Search Morphs by Name or Number');
    // The field is laid out at sixteen pixels, which is what iOS needs so the
    // page is not zoomed in on when the keyboard opens, and scaled down to the
    // pill's twelve by placeSearchField. It is transparent: the pill and its
    // magnifier are drawn on the canvas beneath it, and only the words typed
    // are the field's own.
    el.style.cssText = [
      'position:fixed',
      'z-index:6',
      'display:none',
      'box-sizing:border-box',
      'margin:0',
      'border:none',
      'border-radius:999px',
      'background:transparent',
      'color:#e5faf4',
      'caret-color:#e5faf4',
      'font:600 16px -apple-system,system-ui,sans-serif',
      'padding:0 16px 0 35px',
      'outline:none',
      '-webkit-appearance:none',
      'appearance:none',
      'user-select:text',
      '-webkit-user-select:text',
      'pointer-events:auto'
    ].join(';');
    el.addEventListener('input', () => {
      this.query = el.value || '';
      this.scrollTo = 0;
      this.rebuild();
    });
    el.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        el.blur();
        ev.stopPropagation();
        return;
      }
      // What is typed into the field is the field's own: the grid does not
      // move under it with the arrow keys, nor filter nor sort under it.
      if (ev.key !== 'Escape' && ev.key !== 'Tab') ev.stopPropagation();
    });
    document.body.appendChild(el);
    this.searchInput = el;
    this.placeSearchField();
    this.events.once('shutdown', () => {
      el.remove();
      this.searchInput = null;
    });
  }

  // Where the search field sits, in the page's own pixels, whenever the page is
  // laid out: right over the drawn pill, inside the safe area.
  placeSearchField() {
    const el = this.searchInput;
    if (!el) return;
    if (!this.searchBox || this.revealKey) {
      if (document.activeElement === el) el.blur();
      el.style.display = 'none';
      return;
    }
    const b = this.searchBox;
    // Laid out at sixteen pixels and scaled to twelve, so the phone does not
    // zoom the page in as the keyboard opens; the box it covers is the drawn
    // pill, in the page's own pixels inside the safe area.
    const k = 16 / 12;
    el.style.display = 'block';
    el.style.left = `${Math.round((this.sx || 0) + b.x)}px`;
    el.style.top = `${Math.round((this.sy || 0) + b.y)}px`;
    el.style.width = `${Math.round(b.w * k)}px`;
    el.style.height = `${Math.round(b.h * k)}px`;
    el.style.transformOrigin = '0 0';
    el.style.transform = `scale(${1 / k})`;
  }

  focusSearch() {
    const el = this.searchInput;
    if (!el) return;
    if (el.style.display === 'none') return;
    el.focus();
  }

  // ---- the list -------------------------------------------------------------

  // The list the grid is showing: filtered, searched and sorted. Everything on
  // the page is read from this, so a search of one morph looks as right as the
  // whole hundred and fifty.
  rebuild() {
    const q = (this.query || '').trim().toLowerCase();
    const digits = q.replace(/[^0-9]/g, '');
    const wantNo = digits ? parseInt(digits, 10) : 0;
    let list = MORPHS.filter((m) => {
      if (this.filter === 'unlocked' && !this.unlocked.has(m.key)) return false;
      if (this.filter === 'locked' && this.unlocked.has(m.key)) return false;
      if (!q) return true;
      if (wantNo && (m.no === wantNo || String(m.no).padStart(3, '0') === digits)) return true;
      if (m.name.toLowerCase().includes(q)) return true;
      if (m.family.toLowerCase().includes(q)) return true;
      if (m.tier.toLowerCase().includes(q)) return true;
      return false;
    });
    const byNo = (a, b) => a.no - b.no;
    if (this.sortKey === 'unlocked') {
      list = list.sort((a, b) => {
        const ua = this.unlocked.has(a.key) ? 0 : 1;
        const ub = this.unlocked.has(b.key) ? 0 : 1;
        return ua - ub || byNo(a, b);
      });
    } else if (this.sortKey === 'rarity') {
      list = list.sort((a, b) => b.stars - a.stars || byNo(a, b));
    } else if (this.sortKey === 'family') {
      list = list.sort((a, b) => byNo(a, b));
    } else if (this.sortKey === 'az') {
      list = list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list = list.sort(byNo);
    }
    this.visible = list;
    this.applyScroll(true);
    this.drawAll();
  }

  // Where each swatch is, from the list and the current scroll. The grid is a
  // fixed window: rows are laid out from its top, less the scroll.
  applyScroll(force = false) {
    const n = this.visible.length;
    if (!this.grid) return;
    if (force) this.scroll = this.scrollTo = Math.min(this.scroll, this.maxScroll());
    // While a finger drags the grid it is left where the finger pulled it, past
    // either end: the rows are drawn past the edge and spring back when it is
    // lifted. Only a grid not being dragged is held inside its ends.
    if (!this.drag) this.scroll = Phaser.Math.Clamp(this.scroll, 0, this.maxScroll());
    this.cellX = [];
    this.cellY = [];
    const cols = this.cols || COLS_TALL;
    const cell = this.cellSize || 60;
    const left = this.grid.x + (this.grid.w - cols * cell) / 2 + cell / 2;
    // Twelve pixels of room at the top of the list keep the halo round the
    // first swatch whole at rest; eighteen under the last let the final row
    // scroll completely clear of the window's foot.
    const top = this.grid.y + PAD_TOP + cell / 2;
    for (let i = 0; i < n; i++) {
      this.cellX.push(left + (i % cols) * cell);
      this.cellY.push(top + Math.floor(i / cols) * cell - this.scroll);
    }
  }

  maxScroll() {
    const cols = this.cols || COLS_TALL;
    const cell = this.cellSize || 60;
    if (!this.grid) return 0;
    const rows = Math.ceil(this.visible.length / cols);
    return Math.max(0, rows * cell + PAD_TOP + PAD_BOTTOM - this.grid.h);
  }

  // ---- layout ---------------------------------------------------------------

  layout({ width: pw, height: ph }) {
    const box = safeBox(pw, ph);
    fitCamera(this.cameras.main, pw, ph);
    offsetCamera(this.cameras.main, box.x, box.y);
    this.sx = box.x;
    this.sy = box.y;
    this.w = box.w;
    this.h = box.h;

    const w = box.w;
    const h = box.h;
    const wide = w > h * 1.06;
    const pad = wide ? 22 : 16;
    // Upright the daily line and its pill keep the band at the foot, where the
    // column has no room for them; sideways they move into the left column under
    // the frog, so the grid owns the whole height on the right.
    const footH = wide ? 0 : Math.max(96, Math.min(124, h * 0.19));

    // The calm bayou, and the header every sub-menu wears: Back on the left,
    // Morphs centred and the number unlocked as a gold badge on the right.
    const bg = this.backGfx;
    drawQuietBackdrop(bg, w, h, wide);
    this.header.setBadge(`${this.unlocked.size} / ${MORPHS.length}`, 'sparkles');
    const hk = Phaser.Math.Clamp(Math.min(w / 400, h / 700), 0.8, 1.1);
    this.header.layout(w, hk);
    const headerBottom = this.header.backBox
      ? this.header.backBox.y + this.header.backBox.h
      : 46;
    const rowH = 26;

    if (wide) {
      // Sideways: the frog, its words and the daily line down the left, and the
      // fixed toolbar over the scrolling viewport on the right. Nothing in the
      // list can reach the toolbar above it or the panel's foot below it.
      const leftW = Math.min(220, w * 0.32);
      const cxL = pad + leftW / 2;
      const frogH = Phaser.Math.Clamp(h * 0.26, 62, 112);
      const lineH = 19;
      const dailyY = h - pad - 58;
      const colRoom = dailyY - 30 - headerBottom;
      const need = frogH + lineH * 4.9;
      let y = headerBottom + 12 + Math.max(0, (colRoom - need) / 2);
      this.frog.setScale(frogH / FROG_PLAY_FRAME).setPosition(cxL, y + frogH / 2);
      y += frogH + 6;
      this.headNum.setPosition(cxL, y).setFontSize('13px');
      y += 16;
      this.headName.setPosition(cxL, y).setFontSize('17px');
      y += 22;
      this.hookSize = 10.5;
      this.headHook.setPosition(cxL, y).setFontSize('10.5px');
      y += 16;
      this.headStars.setPosition(cxL, y).setFontSize('12px');
      y += 17;
      this.progress.setPosition(cxL, y).setFontSize('12px');
      this.headRoom = leftW - 8;
      const gx = pad + leftW + 16;
      // The family's line, then the search row, then the viewport: three fixed
      // bands, each measured from the one above, so the toolbar never moves and
      // the viewport takes whatever height the panel has left.
      const band = headerBottom + 16;
      const row = band + 32;
      const top = row + rowH / 2 + 12;
      this.grid = { x: gx, y: top, w: w - gx - pad - 16, h: Math.max(60, h - pad - top) };
      this.bandY = band;
      this.rowY = row;
      this.colX = cxL;
    } else {
      // Upright: the frog and its words centred under the header, then the
      // family's line, the search row and the viewport down the middle, with
      // the daily line and its pill in their band at the foot. The selected frog
      // takes the largest showcase stage the column allows, with its own
      // signature hook said under its name.
      const frogH = Phaser.Math.Clamp(Math.min(h * 0.16, w * 0.3), 58, 108);
      const headH = frogH + 96 * hk;
      const headTop = headerBottom + 6;
      this.frog.setScale(frogH / FROG_PLAY_FRAME).setPosition(w / 2, headTop + frogH / 2);
      this.headNum.setPosition(w / 2, headTop + frogH + 10 * hk);
      this.headName.setPosition(w / 2, headTop + frogH + 27 * hk);
      this.hookSize = Math.max(9.5, 10.5 * hk);
      this.headHook.setPosition(w / 2, headTop + frogH + 45 * hk).setFontSize(`${this.hookSize}px`);
      this.headStars.setPosition(w / 2, headTop + frogH + 62 * hk);
      this.progress.setPosition(w / 2, headTop + frogH + 80 * hk);
      this.headRoom = w - pad * 2 - 8;
      const band = headTop + headH + 4;
      const row = band + 32;
      const top = row + rowH / 2 + 12;
      const bottom = h - footH - 6;
      this.grid = { x: pad, y: top, w: w - pad * 2 - 14, h: Math.max(60, bottom - top) };
      this.bandY = band;
      this.rowY = row;
    }

    // The one line of controls, above the grid: the search pill takes the room,
    // with the filter and the sort beside it. On a narrow panel the three are
    // measured so they always end inside the grid's own width: the search keeps a
    // working width, and the two small pills give way before it can be cut off.
    const rowY = this.rowY;
    let sortW = Phaser.Math.Clamp(w * 0.24, 76, 104);
    let filterW = Phaser.Math.Clamp(w * 0.18, 58, 72);
    const minSearch = Math.min(130, Math.max(84, this.grid.w * 0.34));
    const gaps = 16;
    if (sortW + filterW + gaps + minSearch > this.grid.w) {
      const room = Math.max(60, this.grid.w - gaps - minSearch);
      const was = sortW + filterW;
      sortW = Math.max(56, (sortW / was) * room);
      filterW = Math.max(46, (filterW / was) * room);
    }
    const searchW = Math.max(60, this.grid.w - sortW - filterW - gaps);
    const rowX = this.grid.x;
    this.searchBox = { x: rowX, y: rowY - rowH / 2, w: searchW, h: rowH };
    this.filterBox = { x: rowX + searchW + 8, y: rowY - rowH / 2, w: filterW, h: rowH };
    this.sortBox = { x: rowX + searchW + 8 + filterW + 8, y: rowY - rowH / 2, w: sortW, h: rowH };
    // The words shrink to their own pill, so a narrow one still reads cleanly.
    this.searchText.setPosition(this.searchBox.x + 26, rowY).setFontSize('12px');
    this.filterText.setPosition(this.filterBox.x + filterW / 2, rowY).setFontSize('12px');
    this.sortText.setPosition(this.sortBox.x + sortW / 2, rowY).setFontSize('12px');
    for (const [label, box] of [
      [this.filterText, this.filterBox],
      [this.sortText, this.sortBox]
    ]) {
      const room = box.w - 12;
      if (label.width > room) {
        label.setFontSize(`${Math.max(9, Math.floor((12 * room) / Math.max(1, label.width)))}px`);
      }
    }
    // How many are shown and how many are unlocked, at the right end of the
    // family's own line, on the fixed toolbar above the viewport.
    this.countText.setPosition(this.grid.x + this.grid.w, this.bandY);

    // The columns and the cell: five to a row upright, six sideways, sized so a
    // row is never so small a thumb cannot find it and never so big the numbers
    // crowd. The window's own padding is left out of the size the rows are held
    // in, so a full row always fits inside the viewport.
    const cols = wide ? COLS_WIDE : COLS_TALL;
    const cellH = Math.max(44, Math.min(74, (this.grid.h - PAD_TOP - PAD_BOTTOM) / 4.2));
    this.cols = cols;
    this.cellSize = Math.min(cellH, this.grid.w / cols);
    this.swatchR = Phaser.Math.Clamp(this.cellSize * 0.28, 8, 20);
    // The number labels grow to cover every row the window can show, with a
    // row or two beyond, so a tall or wide panel never loses its numbers.
    this.growNumPool(this.cols * (Math.ceil(this.grid.h / this.cellSize) + 3));

    // The scrolling viewport's own card, behind the swatches: a quiet inset of
    // the deepest card, so the list sits in a place of its own under the fixed
    // toolbar, on both shapes of panel. Its rim is drawn on a layer above the
    // swatches and the fades alike, so the rounded corners stay crisp.
    const vg = this.viewGfx;
    vg.clear();
    vg.fillStyle(PAL.panelLo, 0.55);
    vg.fillRoundedRect(this.grid.x, this.grid.y, this.grid.w, this.grid.h, 16);
    const rim = this.rimGfx;
    rim.clear();
    rim.lineStyle(1, PAL.line, 0.25);
    rim.strokeRoundedRect(this.grid.x, this.grid.y, this.grid.w, this.grid.h, 16);

    // The mask is the viewport's exact inner round, so every swatch, halo,
    // number and edge fade inside the list is cut cleanly at its edges and
    // nothing can ever show behind the toolbar above or past the foot below.
    // It is drawn again only as the panel is laid out, never every frame.
    const m = this.viewMask;
    m.clear();
    m.fillStyle(0xffffff, 1);
    m.fillRoundedRect(this.grid.x, this.grid.y, this.grid.w, this.grid.h, 16);
    for (const ctrl of [this.swatchMaskCtrl, this.numMaskCtrl, this.fadeMaskCtrl]) {
      if (ctrl) ctrl.needsUpdate = true;
    }

    // The family's own line, on the fixed toolbar under the header, cut to the
    // room the count on its right leaves it.
    this.bandText.setPosition(this.grid.x, this.bandY).setFontSize('11px');
    this.hint
      .setPosition(this.grid.x + this.grid.w / 2, this.grid.y + this.grid.h + 26)
      .setFontSize('11px')
      .setVisible(!this.touch);

    // The foot: the daily line and the ad pill. Sideways they stand under the
    // left column's words, at its foot, so the grid keeps the whole height of
    // the right side; upright they keep the band at the page's foot.
    const footX = wide ? this.colX : w / 2;
    const footY = wide ? h - pad - 58 : h - footH + 20;
    const footMaxW = wide ? Math.min(this.grid.x - pad * 2 - 8, 260) : Math.min(w - pad * 2, 300);
    this.dailyLine
      .setPosition(footX, footY)
      .setFontSize('11px')
      .setWordWrapWidth(Math.max(90, footMaxW));
    this.dailySlotMid = footY;
    this.dailyX = footX;
    this.watchSlot = {
      top: footY + 18,
      mid: footY + 40,
      h: 34,
      k: 1,
      maxW: Math.max(120, footMaxW),
      x: footX
    };

    // Below the header the page settles into the deepest swamp shadow: the
    // bayou's green eases down into it over its own band, so there is no seam
    // under the fixed toolbar, and the swatches and the numbers stand on one
    // calm dark ground. Ease into it in thin strips, the alpha rising from
    // nothing to solid, so there is no line where it begins.
    const bandH = 58;
    const steps = 18;
    for (let i = 0; i < steps; i++) {
      const a = i / (steps - 1);
      const y0 = headerBottom - 10 + (bandH * i) / steps;
      const y1 = headerBottom - 10 + (bandH * (i + 1)) / steps;
      bg.fillStyle(PAL.bgDeep, a);
      bg.fillRect(0, y0, w, y1 - y0);
    }
    bg.fillStyle(PAL.bgDeep, 1);
    bg.fillRect(0, headerBottom - 10 + bandH, w, h - (headerBottom - 10 + bandH));

    // The empty-search words and its Clear pill sit in the middle of the grid.
    const cx = this.grid.x + this.grid.w / 2;
    const cy = this.grid.y + this.grid.h / 2;
    this.empty.setPosition(cx, cy - 14);
    this.clearBox = { x: cx - 38, y: cy + 8, w: 76, h: 26 };
    this.clearText.setPosition(cx, cy + 21);

    this.applyScroll(true);
    this.placeSearchField();
    this.drawAll();
    this.layoutReveal();
    this.drawReveal();
  }

  // The reveal card's own layout: a panel down the middle of the safe area. The
  // celebration card gives the note its room, so the frog is a little smaller
  // and the words sit clear above the gold pill at any height of card.
  layoutReveal() {
    if (!this.revealKey) return;
    const morph = MORPHS.find((m) => m.key === this.revealKey);
    if (!morph) return;
    const w = this.w;
    const h = this.h;
    const cw = Math.min(w - 36, 320);
    const ch = Math.min(h - 80, 400);
    const cx = w / 2;
    const top = (h - ch) / 2;
    const k = Math.min(1, cw / 320);
    this.revealBox = { x: cx - cw / 2, y: top, w: cw, h: ch };
    this.revealDim.setPosition(0, 0).setSize(w, h);
    this.revealTitle.setPosition(cx, top + 26);
    this.revealNum.setPosition(cx, top + 48);
    const t = Math.min(1, ch / 400);
    if (this.revealDone) {
      const frogH = Math.min(ch * 0.28, 110 * t);
      this.revealFrogSize = frogH;
      this.revealFrog
        .setTexture(`${morph.prefix}frog-hero`)
        .setDisplaySize(frogH, frogH)
        .setPosition(cx, top + 60 + frogH / 2);
      this.revealName.setPosition(cx, top + ch - 170 * t).setFontSize(`${Math.max(15, Math.round(22 * t))}px`);
      this.revealFamily.setPosition(cx, top + ch - 143 * t);
      this.revealNote.setPosition(cx, top + ch - 110 * t).setWordWrapWidth(Math.max(120, cw - 56));
      const bw = Math.min(cw - 44, 190);
      const bh = 42;
      this.revealWearBox = { x: cx - bw / 2, y: top + ch - 76 * t, w: bw, h: bh };
      this.revealWear
        .setPosition(cx, top + ch - 76 * t + bh / 2)
        .setFontSize(`${Math.max(12, Math.round(15 * k))}px`);
    } else {
      const frogH = Math.min(ch * 0.4, 140);
      this.revealFrogSize = frogH;
      this.revealFrog
        .setTexture(`${morph.prefix}frog-hero`)
        .setDisplaySize(frogH, frogH)
        .setPosition(cx, top + 60 + frogH / 2);
      this.revealName.setPosition(cx, top + ch - 132).setFontSize('22px');
      this.revealFamily.setPosition(cx, top + ch - 110);
      const bw = Math.min(cw - 44, 190);
      const bh = 44;
      this.revealWearBox = { x: cx - bw / 2, y: top + ch - 92, w: bw, h: bh };
      this.revealWear
        .setPosition(cx, top + ch - 92 + bh / 2)
        .setFontSize('15px');
    }
    this.revealCloseBox = { x: cx + cw / 2 - 30, y: top + 30 };
    this.revealClose.setPosition(cx + cw / 2 - 30, top + 30);
  }

  // ---- drawing --------------------------------------------------------------

  drawAll() {
    // The controls over the grid and the watch pill at its foot share one layer,
    // and the daily line draws both of them together, so nothing is ever left
    // drawn under the pill when only it changes.
    this.drawSwatches();
    this.drawDaily();
    this.drawReveal();
  }

  // The three pills over the grid, and the counter under it. Each is a dark
  // card with a dark lip and a light face; the one in use — the search being
  // typed into, a filter or a sort that is not the default — takes the raised
  // selected card, a lighter midnight bayou water with a splash cyan rim.
  drawControls() {
    const g = this.cardGfx;
    g.clear();
    if (!this.searchBox) return;
    const pill = (box, live) => {
      cardPill(g, box, box.h / 2, live ? PAL.panelHi : PAL.panelLo, live ? PAL.lineHi : PAL.line, live ? 0.9 : 0.45);
    };
    const b = this.searchBox;
    pill(b, !!this.query);
    // The magnifier, drawn because the icon is only ever wanted here.
    const mx = b.x + 15;
    const my = b.y + b.h / 2;
    g.lineStyle(1.6, this.query ? PAL.lineHi : PAL.ink3, 0.9);
    g.strokeCircle(mx, my - 1, 4.2);
    g.lineBetween(mx + 3, my + 2.2, mx + 6, my + 5.2);
    // With the field over the pill, the words being typed are the field's own;
    // the drawn words are only the placeholder, while the search is empty.
    this.searchText
      .setText(this.query || 'Search name or number')
      .setColor(this.query ? TEX.ink : TEX.ink3)
      .setVisible(!this.query);
    if (this.query && this.searchInput && this.searchInput.value !== this.query) {
      this.searchInput.value = this.query;
    }
    pill(this.filterBox, this.filter !== 'all');
    this.filterText.setText(
      this.filter === 'all' ? 'All' : this.filter === 'unlocked' ? 'Mine' : 'Locked'
    );
    pill(this.sortBox, this.sortKey !== 'no');
    const sort = SORTS.find((s) => s.key === this.sortKey) || SORTS[0];
    this.sortText.setText(sort.label);
    const shown = this.visible.length;
    const total = MORPHS.length;
    const count = this.unlocked.size;
    this.countText.setText(
      shown === total
        ? `${count} of ${total} Unlocked`
        : `${shown} of ${total} Shown · ${count} Unlocked`
    );
    this.searchText.setColor(this.query ? TEX.ink : TEX.ink3);
    // The header's gold badge keeps the same count as the line under the grid.
    if (this.header && this.w) {
      this.header.setBadge(`${count} / ${total}`, 'sparkles');
      this.header.layout(this.w, this.header.k || 1);
    }
  }

  // The grid: a number and a swatch per morph, the swatch ringed by its tier and
  // dimmed under a lock until it is unlocked. Only the rows inside the window are
  // drawn, so a long list scrolls as cheaply as a short one.
  drawSwatches() {
    const g = this.swatchGfx;
    g.clear();
    this.empty.setVisible(false);
    this.clearText.setVisible(false);
    this.numUsed = 0;
    if (!this.grid || !this.cellY) return;
    const r = this.swatchR;
    const top = this.grid.y;
    const bottom = this.grid.y + this.grid.h;
    const now = this.time.now || 0;
    const reveal = this.revealKey && now - (this.revealAt || 0) < 900 ? this.revealKey : '';
    // Rows are drawn whole at full strength even as they pass the window's edge;
    // the mask in layout() cuts them cleanly there. Fading a row's thin rims
    // and numbers with alpha made them shimmer as they scrolled, which read as a
    // flickering outline, so the rows keep their colour and only the window
    // changes what is seen of them.
    // A row is drawn while any part of it is still inside the window, and the
    // clip layer cuts it at the window's top edge: a row leaving the top is seen
    // sliding up out of the page, and one arriving is seen coming down into it,
    // rather than blinking away the moment its middle reaches the edge.
    const rowH = this.cellSize || 60;
    let lastFamily = '';
    let band = '';
    this.visible.forEach((morph, i) => {
      const x = this.cellX[i];
      const y = this.cellY[i];
      if (y < top - rowH || y > bottom + rowH) return;
      if (morph.family !== lastFamily) {
        lastFamily = morph.family;
        band = morph.family;
      }
      const a = 1;
      const earned = this.unlocked.has(morph.key);
      const worn = morph.key === this.wornKey;
      const sel = morph.key === (this.visible[this.sel] || {}).key;
      const rr = worn ? r * 1.1 : r;
      // Every swatch stands in its own dark card, and the one worn or picked
      // takes the raised selected card: a lighter midnight bayou water with a
      // crisp splash cyan rim. The cards are square with soft corners, sized
      // to hold the swatch and its ring with a little room, so a whole row
      // reads as a grid of its own.
      const card = Math.max(34, (this.cellSize || 60) * 0.72);
      if (worn || sel) {
        g.fillStyle(PAL.panelHi, 0.96);
        g.fillRoundedRect(x - card / 2, y - card / 2, card, card, 12);
        g.lineStyle(1.6, PAL.lineHi, 0.85);
        g.strokeRoundedRect(x - card / 2, y - card / 2, card, card, 12);
      } else {
        g.fillStyle(PAL.panel, 0.9);
        g.fillRoundedRect(x - card / 2, y - card / 2, card, card, 12);
        g.lineStyle(1.2, PAL.line, 0.35);
        g.strokeRoundedRect(x - card / 2, y - card / 2, card, card, 12);
      }
      if (worn) glow(g, x, y, r * 2.1, PAL.gold, 0.6 * a);
      if (reveal === morph.key) {
        const t = (now - this.revealAt) / 900;
        for (let q = 0; q < 2; q++) {
          const rt = t - q * 0.2;
          if (rt <= 0) continue;
          g.lineStyle(3 - q, GOLD, (1 - rt) * 0.9 * a);
          g.strokeCircle(x, y, r * (1.2 + rt * 1.7));
        }
        glow(g, x, y, r * (1.7 + 0.4 * (1 - t)), PAL.goldGlow, 0.75 * (1 - t) * a);
      }
      // The tier's rim: a colour a player learns to read.
      const rim = [PAL.line, 0x9fd8a8, 0x7ac8d8, 0xc09ae0, 0xd8a83a, 0xffe08a][morph.stars] || PAL.line;
      g.fillStyle(PAL.panelLo, 0.95 * a);
      g.fillCircle(x, y, rr + 2);
      if (earned) {
        g.fillStyle(morph.pal.body, a);
        g.fillCircle(x, y, rr);
        g.fillStyle(morph.pal.light, 0.85 * a);
        g.fillCircle(x - rr * 0.3, y - rr * 0.32, rr * 0.22);
        g.fillCircle(x + rr * 0.34, y + rr * 0.26, rr * 0.17);
        g.fillStyle(morph.pal.dark, 0.55 * a);
        g.fillCircle(x - rr * 0.22, y + rr * 0.44, rr * 0.16);
      } else {
        g.fillStyle(morph.pal.body, 0.4 * a);
        g.fillCircle(x, y, rr);
        g.fillStyle(PAL.bgDeep, 0.34 * a);
        g.fillCircle(x, y, rr);
        g.fillStyle(morph.pal.dark, 0.3 * a);
        g.fillCircle(x - rr * 0.22, y + rr * 0.44, rr * 0.16);
      }
      g.lineStyle(worn ? 3 : 1.6, worn ? GOLD : rim, (worn ? 0.95 : earned ? 0.75 : 0.5) * a);
      g.strokeCircle(x, y, rr + (worn ? 3 : 0));
      if (sel) {
        g.lineStyle(1.6, PAL.lineHi, 0.95 * a);
        g.strokeCircle(x, y, rr + 7);
      }
      // A lock for what is still to come, in the corner of its swatch.
      if (!earned) {
        g.fillStyle(PAL.bgDeep, 0.8 * a);
        g.fillCircle(x + rr * 0.72, y + rr * 0.72, rr * 0.42);
        g.lineStyle(1.2, PAL.ink3, 0.95 * a);
        g.strokeCircle(x + rr * 0.72, y + rr * 0.62, rr * 0.14);
        g.fillStyle(PAL.ink3, 0.95 * a);
        g.fillRoundedRect(
          x + rr * 0.72 - rr * 0.2,
          y + rr * 0.72 - rr * 0.04,
          rr * 0.4,
          rr * 0.28,
          1
        );
      }
      // The number under every swatch, gold for the one picked.
      this.drawCellNumber(morph, x, y + rr + 11, sel, a);
    });
    this.drawCellNumbers();
    // The family the top of the window is in. The line is cut to the room the
    // header leaves it — between the Back pill's side and the header's centred
    // title — with an ellipsis, so a long family name never runs under the title
    // on a narrow panel.
    const first = this.visible[this.firstRowIndex()];
    const bandName = first ? first.family : '';
    const fam = FAMILIES.find((f) => f.name === bandName);
    const bandWords = fam ? `#${String(fam.from).padStart(3, '0')}–#${String(fam.to).padStart(3, '0')} · ${fam.name}` : '';
    // The room the line has is what the count on its right leaves it, and the
    // page's own margin on its left: the header's title is on a line of its own
    // far above, so it never takes room from this one. The words are cut back from
    // the whole line, one letter at a time, until the line with its ellipsis fits:
    // each try starts again from the full line, so a letter really is lost each
    // time and the cutting always ends.
    const countLeft = this.countText.x - this.countText.width - 12;
    const bandRoom = Math.max(40, countLeft - this.grid.x);
    this.bandText.setText(bandWords);
    if (this.bandText.width > bandRoom && bandWords.length > 1) {
      let cut = bandWords.length;
      while (cut > 1) {
        cut -= 1;
        this.bandText.setText(`${bandWords.slice(0, cut).trimEnd()}…`);
        if (this.bandText.width <= bandRoom) break;
      }
    }
    // Nothing matched: say so, and give a way back.
    if (!this.visible.length) {
      this.empty
        .setText(this.query ? `No morph matches “${this.query}”` : 'No morphs here yet')
        .setVisible(true);
      const back = !!(this.query || this.filter !== 'all');
      this.clearText.setVisible(back);
      if (back && this.clearBox) {
        // Clearing the search and the filter resets the grid: a red-eye crimson
        // outline with its words light on the dark.
        const b = this.clearBox;
        g.fillStyle(PAL.bgDeep, 0.95);
        g.fillRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
        g.lineStyle(2, PAL.danger, 0.9);
        g.strokeRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
      }
    }
    // The picked morph, by number and name, at the top of the page. A morph that
    // is not the player's yet is shown as a black silhouette, so its shape is
    // seen without giving its colours away, with its number, name and rarity
    // under it; one that is theirs is drawn in its colours, gold-ringed when it
    // is the one being worn.
    const picked = this.visible[this.sel] || MORPHS[this.sel] || MORPHS[0];
    if (picked) {
      const got = this.unlocked.has(picked.key);
      if (this.headerKey !== picked.key) {
        ensureFrogFrames(this, picked);
        this.frog.setTexture(`${picked.prefix}frog`);
        this.headerKey = picked.key;
      }
      if (got) this.frog.clearTint();
      else this.frog.setTint(0x05090a);
      this.frog.setAlpha(got ? 1 : 0.94);
      this.headNum.setText(morphNumber(picked));
      this.headName.setText(picked.name);
      this.headHook.setText(picked.hook || '');
      this.fitHook();
      this.headStars
        .setText('★'.repeat(picked.stars))
        .setColor(picked.key === this.wornKey ? TEX.gold : got ? TEX.mint : TEX.ink3);
    }
    this.drawScrollBar();
    this.drawFade();
  }

  // The signature hook is a whole line in a narrow column: it shrinks to the
  // room the panel leaves it rather than ever running past the edge.
  fitHook() {
    const t = this.headHook;
    const room = this.headRoom || this.w - 32;
    const size = this.hookSize || 10.5;
    t.setFontSize(`${size}px`);
    if (room > 20 && t.width > room) {
      t.setFontSize(`${Math.max(7.5, Math.floor((size * room) / Math.max(1, t.width)))}px`);
    }
  }

  // The window's edges: one soft band of the viewport's own deepest card at the
  // top and one at the bottom, opaque at the exact edge of the window and clear
  // a short way in, drawn over the swatches and their numbers. They sit flush
  // inside the window the mask cuts, so nothing is ever seen past the fade and no
  // stripe is left floating: the top band is put away while the list is at its
  // very top, and the bottom band while it is scrolled all the way down.
  drawFade() {
    const g = this.fadeGfx;
    if (!g) return;
    g.clear();
    if (!this.grid) return;
    const { x, y, w, h } = this.grid;
    const fade = 24;
    const steps = 16;
    const max = this.maxScroll();
    // The top band, only while there is list above the window's top edge.
    if (this.scroll > 2) {
      for (let i = 0; i < steps; i++) {
        const a = 1 - i / steps;
        const y0 = y + (fade * i) / steps;
        const y1 = y + (fade * (i + 1)) / steps;
        g.fillStyle(PAL.panelLo, a);
        g.fillRect(x, y0, w, y1 - y0);
      }
    }
    // The bottom band, only while there is list below the window's foot.
    if (this.scroll < max - 2) {
      for (let i = 0; i < steps; i++) {
        const a = 1 - i / steps;
        const y0 = y + h - (fade * (i + 1)) / steps;
        const y1 = y + h - (fade * i) / steps;
        g.fillStyle(PAL.panelLo, a);
        g.fillRect(x, y0, w, y1 - y0);
      }
    }
  }

  // The number labels are pooled and grown to fit the window: a tall or wide
  // panel can show more swatches than the pool was first made for, so it grows
  // to hold every row the viewport can show and no number is ever lost.
  growNumPool(n) {
    while (this.numPool.length < n) {
      const t = this.add
        .text(0, 0, '', { fontFamily: FONT, fontSize: '9px', fontStyle: '700', color: TEX.ink3 })
        .setOrigin(0.5)
        .setVisible(false);
      this.numLayer.add(t);
      this.numPool.push(t);
    }
  }

  // The numbers are drawn as small texts, made once and reused as the list
  // scrolls, so a hundred and fifty of them cost nothing. Each fades with the
  // swatch above it as the row leaves the window.
  drawCellNumber(morph, x, y, sel, alpha = 1) {
    const pool = this.numPool || [];
    const t = pool[this.numUsed];
    if (!t) return;
    this.numUsed += 1;
    t.setVisible(true)
      .setAlpha(Phaser.Math.Clamp(alpha, 0.06, 1))
      .setPosition(x, y)
      .setText(String(morph.no).padStart(3, '0'))
      .setColor(sel ? TEX.gold : this.unlocked.has(morph.key) ? TEX.ink2 : TEX.ink3);
  }

  drawCellNumbers() {
    const pool = this.numPool || [];
    for (let i = this.numUsed || 0; i < pool.length; i++) pool[i].setVisible(false);
  }

  // Which row is at the top of the window, so the band reads the family there.
  firstRowIndex() {
    const cols = this.cols || COLS_TALL;
    const cell = this.cellSize || 60;
    return Math.max(0, Math.floor(this.scroll / cell) * cols);
  }

  // The slim scroll bar in the gutter right of the window: a four-pixel track
  // and a bright thumb whose length is the share of the list on screen. It keeps
  // clear of the tiles by the gutter's own width and brightens while it is used.
  drawScrollBar() {
    const g = this.barGfx;
    g.clear();
    if (!this.grid) return;
    const max = this.maxScroll();
    const trackW = 4;
    const trackX = this.grid.x + this.grid.w + 8;
    const trackY = this.grid.y + 10;
    const trackH = Math.max(20, this.grid.h - 20);
    this.track = { x: trackX, y: trackY, w: trackW, h: trackH };
    if (max <= 0) {
      this.thumb = null;
      return;
    }
    const total = Math.max(
      1,
      Math.ceil(this.visible.length / (this.cols || COLS_TALL)) * (this.cellSize || 60) +
        PAD_TOP +
        PAD_BOTTOM
    );
    const share = Math.min(1, this.grid.h / total);
    const thumbH = Math.max(24, trackH * share);
    const t = max > 0 ? this.scroll / max : 0;
    const thumbY = trackY + (trackH - thumbH) * t;
    this.thumb = { x: trackX, y: thumbY, w: trackW, h: thumbH };
    const active = (this.time.now || 0) - (this.barUsedAt || 0) < 1200 || this.drag || this.barDrag;
    g.fillStyle(PAL.line, 0.2);
    g.fillRoundedRect(trackX, trackY, trackW, trackH, trackW / 2);
    g.fillStyle(active ? GOLD : PAL.lineHi, active ? 0.95 : 0.7);
    g.fillRoundedRect(trackX, thumbY, trackW, thumbH, trackW / 2);
  }

  // The daily line at the foot: today's morph by ad, or when it comes back. It
  // stands at the page's centre upright, and under the left column sideways.
  drawDaily() {
    const g = this.pulseGfx;
    g.clear();
    const offer = this.offer;
    const all = allUnlocked();
    let line;
    if (offer) line = "Today's Morph: Watch an Ad to Unlock One";
    else if (all) line = 'Every morph in the swamp is yours';
    else if (dailyAdUsed()) line = `Next Daily Morph in ${resetIn()}`;
    else line = 'Come Back Tomorrow for Another Morph';
    this.dailyLine.setText(line).setColor(offer ? TEX.ink2 : TEX.ink3);
    this.spark.setVisible(offer);
    if (offer && this.dailyLine.width) {
      const size = 14;
      const cx = this.dailyX == null ? this.w / 2 : this.dailyX;
      const sx = cx - this.dailyLine.width / 2 - size * 0.6;
      glow(g, sx, this.dailySlotMid, size * 1.2, PAL.gold, 0.55);
      this.spark.setDisplaySize(size, size).setPosition(sx, this.dailySlotMid);
    }
    // The pill shares its layer with the controls over the grid, so the layer is
    // cleared and both are drawn again whenever the pill changes — watching the
    // ad, or the moment after it — and the old pill is never left sitting under
    // the new one.
    this.drawControls();
    this.drawWatch(offer, all);
  }

  // The ad pill at the foot of the page — or, once every morph is owned, a
  // quiet pill that says where the next ones will come from. While the ad can
  // be watched it is the one bright frog foot orange button of the page, with
  // its words dark on it; the quiet pill is the deepest inset card with a
  // crisp teal border.
  drawWatch(offer, all) {
    const live = offer && !this.busy;
    const words = this.busy
      ? 'Watching Ad…'
      : offer
        ? 'Watch Ad to Unlock'
        : all
          ? 'New Morphs in Updates and Events'
          : 'Come Back Tomorrow';
    const g = this.cardGfx;
    const slot = this.watchSlot;
    if (!slot) return;
    this.watchText.setText(words);
    this.watchText.setFontSize(`${Math.max(12, Math.round(14 * slot.k))}px`);
    const icon = slot.h * 0.4;
    // The words are shrunk to fit the pill, so a longer line never runs past
    // it, wherever the panel is narrow.
    const room = slot.maxW - (live ? icon + 9 : 0) - 40;
    const size = parseFloat(this.watchText.style.fontSize) || 14;
    if (room > 0 && this.watchText.width > room) {
      this.watchText.setFontSize(`${Math.max(10, Math.floor((size * room) / this.watchText.width))}px`);
    }
    const group = this.watchText.width + (live ? icon + 9 : 0);
    const w = Math.min(slot.maxW, Math.max(group + 40, 176));
    const h = slot.h;
    const midX = slot.x == null ? this.w / 2 : slot.x;
    const x = midX - w / 2;
    const y = slot.top;
    this.watchBox = { x, y, w, h };
    const x0 = midX - group / 2;
    this.watchIcon.setVisible(live);
    this.watchText.setOrigin(live ? 0 : 0.5, 0.5);
    if (live) {
      this.watchIcon.setDisplaySize(icon, icon).setPosition(x0 + icon / 2, y + h / 2);
      this.watchText.setPosition(x0 + icon + 9, y + h / 2);
    } else {
      this.watchText.setPosition(midX, y + h / 2);
    }
    const box = { x, y, w, h };
    if (live) {
      glowPill(g, box, h / 2, PAL.specialGlow, 0.35);
      lipPill(g, box, h / 2, 3, 0.85);
      g.fillStyle(PAL.special, 0.97);
      g.fillRoundedRect(x, y, w, h, h / 2);
      g.fillStyle(PAL.specialHi, 0.3);
      g.fillRoundedRect(x + 4, y + 3, w - 8, h * 0.4, h * 0.2);
      facePill(g, box, h / 2, 0.14);
      g.lineStyle(1.8, PAL.specialHi, 0.85);
      g.strokeRoundedRect(x, y, w, h, h / 2);
    } else {
      cardPill(g, box, h / 2, PAL.panelLo, PAL.line, 0.45);
    }
    this.watchText.setColor(live ? TEX.inkGold : TEX.ink2);
    this.watchIcon.setTint(PAL.inkGold);
  }

  // The reveal card: the panel, the ribbon and the colours of the new morph.
  drawReveal() {
    const g = this.revealGfx;
    g.clear();
    const on = !!this.revealKey;
    const done = on && this.revealDone;
    this.revealDim.setVisible(on);
    for (const t of [this.revealTitle, this.revealNum, this.revealFrog, this.revealName, this.revealFamily, this.revealNote, this.revealWear, this.revealClose]) {
      t.setVisible(on);
    }
    if (!on) return;
    const morph = MORPHS.find((m) => m.key === this.revealKey);
    const b = this.revealBox;
    if (!morph || !b) return;
    const k = Math.min(1, b.w / 320);
    g.fillStyle(PAL.bgDeep, 0.6);
    g.fillRoundedRect(b.x - 4, b.y + 8, b.w + 8, b.h + 4, 26 * k);
    g.fillStyle(PAL.panel, 0.99);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, 22 * k);
    const goldCard = done || morph.stars >= 6;
    g.lineStyle(1.6, goldCard ? GOLD : PAL.line, goldCard ? 0.9 : 0.45);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, 22 * k);
    // The ribbon across the top, gold so its dark words read on it in every
    // morph, and lighter still for the full collection and for a special.
    const rw = Math.min(b.w - 40, 210 * k);
    g.fillStyle(PAL.gold, 1);
    g.fillRoundedRect(b.x + (b.w - rw) / 2, b.y - 11, rw, 24, 12);
    g.lineStyle(1.4, PAL.goldHi, 0.8);
    g.strokeRoundedRect(b.x + (b.w - rw) / 2, b.y - 11, rw, 24, 12);
    // The spotlight behind the frog, in the morph's own colour.
    glow(g, b.x + b.w / 2, this.revealFrog.y, this.revealFrog.displayHeight * 0.62, morph.pal.eyeAura || PAL.gold, 0.45);
    glow(g, b.x + b.w / 2, this.revealFrog.y, this.revealFrog.displayHeight * 0.4, PAL.mint, 0.25);
    if (done) {
      // The full collection wears an extra gold ring of light round its frog.
      glow(g, b.x + b.w / 2, this.revealFrog.y, this.revealFrog.displayHeight * 0.8, PAL.gold, 0.42);
    }
    // The three colours it is made of, as a paint strip under the name.
    const stripW = Math.min(b.w - 80, 120 * k);
    const stripY = b.y + b.h - 52;
    const sw = stripW / 3;
    [morph.pal.body, morph.pal.dark, morph.pal.light].forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillCircle(b.x + b.w / 2 - stripW / 2 + sw * (i + 0.5), stripY, 5);
      g.lineStyle(1, PAL.bgDeep, 0.5);
      g.strokeCircle(b.x + b.w / 2 - stripW / 2 + sw * (i + 0.5), stripY, 5);
    });
    // The round close button, top right of the card.
    g.fillStyle(PAL.panelHi, 0.95);
    g.fillCircle(this.revealCloseBox.x, this.revealCloseBox.y, 15);
    g.lineStyle(1.5, PAL.line, 0.5);
    g.strokeCircle(this.revealCloseBox.x, this.revealCloseBox.y, 15);
    // The frog lime pill that wears it.
    const wb = this.revealWearBox;
    glowPill(g, wb, wb.h / 2, PAL.ctaGlow, 0.4);
    g.fillStyle(PAL.cta, 1);
    g.fillRoundedRect(wb.x, wb.y, wb.w, wb.h, wb.h / 2);
    g.fillStyle(PAL.ctaHi, 0.3);
    g.fillRoundedRect(wb.x + 4, wb.y + 3, wb.w - 8, wb.h * 0.4, wb.h * 0.2);
    g.lineStyle(2, PAL.ctaHi, 0.85);
    g.strokeRoundedRect(wb.x, wb.y, wb.w, wb.h, wb.h / 2);
    // A quiet tag for a special.
    if (morph.stars >= 6) {
      this.revealNum.setText(`${morphNumber(morph)} · Special`).setColor(TEX.gold);
    } else {
      this.revealNum.setText(morphNumber(morph)).setColor(TEX.gold);
    }
    // The full collection says so in gold, and says where the next morphs will
    // come from; any other card carries only what the morph is.
    this.revealTitle.setText(done ? `ALL ${MORPHS.length} UNLOCKED` : 'MORPH UNLOCKED');
    if (done) {
      this.revealNote
        .setText('Every morph is yours — keep an eye out for new morphs in updates and events.')
        .setVisible(true)
        .setPosition(b.x + b.w / 2, b.y + b.h - 110 * Math.min(1, b.h / 400))
        .setFontSize(`${Math.max(11, Math.round(12 * k))}px`);
    } else {
      this.revealNote.setVisible(false);
    }
    this.revealTitle.setPosition(b.x + b.w / 2, b.y + 2);
    this.revealFamily.setText(`${morph.family} · ${'★'.repeat(morph.stars)}`);
    this.revealName.setText(morph.name);
  }

  // ---- the page's life ------------------------------------------------------

  update() {
    const now = this.time.now || 0;
    // A drag or a key can leave the grid somewhere between two places; it eases
    // into the row it was sent to rather than jumping.
    if (!this.drag && Math.abs(this.scroll - this.scrollTo) > 0.4) {
      this.scroll += (this.scrollTo - this.scroll) * 0.35;
      this.applyScroll();
      this.drawSwatches();
    }
    const fg = this.flyGfx;
    if (fg) drawMenuFireflies(fg, this.w, this.h, now / 1000);
    if (this.barUsedAt && now - this.barUsedAt > 1200 && !this.barDrag) {
      this.barUsedAt = 0;
      this.drawScrollBar();
    }
    if (this.revealKey && now - (this.revealAt || 0) < 900) this.drawSwatches();
  }

  // ---- the ways in ---------------------------------------------------------

  onDown(p) {
    const q = this.local(p);
    // A tap on the page itself puts the phone's keyboard away; a tap on the
    // search pill is the field's own, and the field is laid over it.
    if (
      this.searchInput &&
      document.activeElement === this.searchInput &&
      !this.inBox(q.x, q.y, this.searchBox, 4)
    ) {
      this.searchInput.blur();
    }
    if (this.revealKey) {
      // The card is the only thing a tap answers while it is up.
      if (this.inBox(q.x, q.y, this.revealWearBox, 4)) {
        this.wearRevealed();
        return;
      }
      if (Math.hypot(q.x - this.revealCloseBox.x, q.y - this.revealCloseBox.y) < 28) {
        this.closeReveal();
        return;
      }
      return;
    }
    if (this.header && this.header.onBack(q.x, q.y)) {
      this.close();
      return;
    }
    if (this.inBox(q.x, q.y, this.watchBox, 6)) {
      this.watch();
      return;
    }
    if (this.inBox(q.x, q.y, this.filterBox, 2)) {
      this.cycleFilter();
      return;
    }
    if (this.inBox(q.x, q.y, this.sortBox, 2)) {
      this.cycleSort();
      return;
    }
    if (this.inBox(q.x, q.y, this.searchBox, 2)) {
      this.focusSearch();
      return;
    }
    // The Clear pill is only drawn while the empty state is showing; a morph
    // grid that is not empty must never have its middle tiles swallowed by it.
    if (!this.visible.length && (this.query || this.filter !== 'all') && this.clearBox && this.inBox(q.x, q.y, this.clearBox, 6)) {
      this.query = '';
      if (this.searchInput) this.searchInput.value = '';
      this.filter = 'all';
      this.rebuild();
      return;
    }
    // The scroll bar's thumb or track.
    if (this.thumb && q.x > this.track.x - 12 && q.x < this.track.x + 18 && q.y > this.grid.y && q.y < this.grid.y + this.grid.h) {
      const t = this.thumb;
      if (q.y >= t.y && q.y <= t.y + t.h) {
        this.barDrag = { offset: q.y - t.y };
      } else {
        this.scrollTo = this.scrollFromY(q.y - t.h / 2);
      }
      this.barUsedAt = this.time.now || 0;
      return;
    }
    // A tap in the grid: drag it, or pick what is under it.
    if (q.x >= this.grid.x - 6 && q.x <= this.grid.x + this.grid.w + 6 && q.y >= this.grid.y - 6 && q.y <= this.grid.y + this.grid.h + 6) {
      this.drag = { x: q.x, y: q.y, start: this.scroll, moved: 0, scrolling: false, at: this.time.now || 0 };
      return;
    }
  }

  onMove(p) {
    const q = this.local(p);
    if (this.barDrag && this.thumb) {
      this.scrollTo = this.scrollFromY(q.y - this.barDrag.offset);
      this.scroll = this.scrollTo;
      this.applyScroll();
      this.drawSwatches();
      this.barUsedAt = this.time.now || 0;
      return;
    }
    if (this.drag) {
      // The whole way the finger has moved, not only how far it has slid up
      // or down, so a wobble sideways still counts as a drag.
      const moved = Math.hypot(q.x - this.drag.x, q.y - this.drag.y);
      this.drag.moved = Math.max(this.drag.moved, moved);
      // A tap can drift a few pixels under a thumb: the grid only starts to
      // scroll once the finger has truly dragged past the slop, and begins
      // from where it crossed, so no row ever jumps out from under it.
      if (!this.drag.scrolling) {
        if (this.drag.moved < TAP_SLOP) return;
        this.drag.scrolling = true;
        this.drag.y = q.y;
        this.drag.start = this.scroll;
      }
      const dy = q.y - this.drag.y;
      this.scroll = Phaser.Math.Clamp(this.drag.start - dy, -30, this.maxScroll() + 30);
      this.applyScroll();
      this.drawSwatches();
      this.barUsedAt = this.time.now || 0;
    }
  }

  onUp(p) {
    const q = this.local(p);
    if (this.barDrag) {
      this.barDrag = null;
      this.barUsedAt = this.time.now || 0;
      return;
    }
    if (!this.drag) return;
    const drag = this.drag;
    this.drag = null;
    // A tap, not a drag: pick the morph under the finger.
    if (drag.moved < TAP_SLOP) {
      const i = this.cellAt(q.x, q.y);
      if (i >= 0) this.pick(i);
      return;
    }
    // A drag: settle into the list, and spring back if it was pulled past an end.
    this.scrollTo = Phaser.Math.Clamp(this.scroll, 0, this.maxScroll());
    this.barUsedAt = this.time.now || 0;
  }

  // The finger was lifted off the page or the touch taken away: let go of the
  // drag and settle the list, so no drag is left open and the rows never stay
  // pulled past an end.
  cancelDrag() {
    if (this.drag) {
      this.drag = null;
      this.scrollTo = Phaser.Math.Clamp(this.scroll, 0, this.maxScroll());
      this.barUsedAt = this.time.now || 0;
    }
    this.barDrag = null;
  }

  onWheel(p, over, dx, dy) {
    if (this.revealKey) return;
    const step = (dy || 0) * 0.6;
    this.scrollTo = Phaser.Math.Clamp(this.scrollTo + step, 0, this.maxScroll());
    this.barUsedAt = this.time.now || 0;
  }

  onEscape() {
    if (this.revealKey) {
      this.closeReveal();
      return;
    }
    this.close();
  }

  local(p) {
    return { x: p.x - (this.sx || 0), y: p.y - (this.sy || 0), id: p.id };
  }

  inBox(x, y, box, pad = 0) {
    return !!box && x > box.x - pad && x < box.x + box.w + pad && y > box.y - pad && y < box.y + box.h + pad;
  }

  scrollFromY(thumbTop) {
    const max = this.maxScroll();
    const trackH = this.grid.h;
    const thumbH = this.thumb ? this.thumb.h : 24;
    const t = Phaser.Math.Clamp((thumbTop - this.grid.y) / Math.max(1, trackH - thumbH), 0, 1);
    return t * max;
  }

  // The morph under a point, as an index into the list the grid is showing.
  // A tap anywhere on a tile's card or the number under it counts, not only on
  // the swatch's own round, and the closest tile wins where two touch, so a
  // tap between two rows still picks one of them cleanly rather than nothing.
  cellAt(x, y) {
    if (!this.cellX || !this.grid) return -1;
    // Only what the window shows can be tapped: a row above or below it is
    // cut away by the mask and must never answer a tap.
    if (x < this.grid.x || x > this.grid.x + this.grid.w || y < this.grid.y || y > this.grid.y + this.grid.h) return -1;
    const cellW = this.cellSize || 60;
    const card = Math.max(34, cellW * 0.72);
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < this.cellX.length; i++) {
      const cx = this.cellX[i];
      const cy = this.cellY[i];
      if (Math.abs(x - cx) > cellW / 2) continue;
      // The square card and the number under it: a little above the card's
      // top and down past its foot, where the number is drawn.
      if (y < cy - card / 2 - 4 || y > cy + card / 2 + 16) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  // ---- picking, sorting, filtering -----------------------------------------

  cycleFilter() {
    if (this.revealKey) return;
    this.filter = this.filter === 'all' ? 'unlocked' : this.filter === 'unlocked' ? 'locked' : 'all';
    this.scrollTo = 0;
    sfx.tap();
    this.rebuild();
  }

  cycleSort() {
    if (this.revealKey) return;
    const i = SORTS.findIndex((s) => s.key === this.sortKey);
    this.sortKey = SORTS[(i + 1) % SORTS.length].key;
    this.scrollTo = 0;
    sfx.tap();
    this.rebuild();
  }

  // A swatch is picked: an unlocked morph is worn at once, a locked one only
  // says what it is.
  pick(i) {
    const morph = this.visible[i];
    if (!morph) return;
    this.sel = i;
    if (this.unlocked.has(morph.key)) {
      this.wear(morph);
    } else {
      sfx.tap();
      if (this.offer) this.say("Watch today's ad to unlock one");
    }
    this.drawSwatches();
  }

  // Wearing a morph: its frames are baked the first time it is worn, then saved
  // as the frog's colour and shown on the page and in the swamp. The header is
  // told what it is wearing as well, so it never redraws the frog from a morph
  // it has already moved on from.
  wear(morph) {
    ensureFrogFrames(this, morph);
    saveSkinKey(morph.key);
    this.picked = morph;
    this.wornKey = morph.key;
    this.headerKey = morph.key;
    this.frog.setTexture(`${morph.prefix}frog`);
    this.frog.clearTint();
    this.frog.setAlpha(1);
    this.headNum.setText(morphNumber(morph));
    this.headName.setText(morph.name);
    this.headHook.setText(morph.hook || '');
    this.fitHook();
    this.headStars.setText('★'.repeat(morph.stars)).setColor(TEX.gold);
    sfx.gem();
    this.drawSwatches();
  }

  choose() {
    if (this.busy) return;
    if (this.revealKey) {
      this.wearRevealed();
      return;
    }
    this.pick(this.sel);
  }

  // Arrow keys walk the list; moving past an edge scrolls the grid with it.
  move(dx, dy) {
    if (this.busy || this.revealKey) return;
    const cols = this.cols || COLS_TALL;
    const n = this.visible.length;
    if (!n) return;
    let i = this.sel + dx + dy * cols;
    i = Phaser.Math.Clamp(i, 0, n - 1);
    this.sel = i;
    sfx.tap();
    this.scrollIntoView(i);
    this.drawSwatches();
  }

  page(dir) {
    if (this.busy || this.revealKey) return;
    const cols = this.cols || COLS_TALL;
    const rows = Math.max(1, Math.floor(this.grid.h / (this.cellSize || 60)));
    this.move(0, dir * rows);
  }

  scrollIntoView(i) {
    const cell = this.cellSize || 60;
    const y = Math.floor(i / (this.cols || COLS_TALL)) * cell;
    const top = this.scroll;
    const bottom = this.scroll + this.grid.h - cell;
    if (y < top) this.scrollTo = y;
    else if (y > bottom) this.scrollTo = y - this.grid.h + cell;
    this.scrollTo = Phaser.Math.Clamp(this.scrollTo, 0, this.maxScroll());
  }

  // ---- the ad, and the card -------------------------------------------------

  // Watch today's ad: one of the locked morphs is drawn at random and unlocked
  // when the reward comes back — never one already owned — and the card shows
  // what it was, with its number, with a way to wear it or to go back.
  watch() {
    if (this.busy || this.revealKey) return;
    if (!this.offer) {
      sfx.tap();
      return;
    }
    this.busy = true;
    this.drawDaily();
    requestReward('morph').then((won) => {
      this.busy = false;
      if (!won) {
        if (!this.closed) this.drawDaily();
        return;
      }
      const got = unlockDailyMorph();
      if (!got || this.closed) return;
      this.unlocked.add(got.key);
      this.offer = dailyOffer();
      // The last morph of the set: the card becomes the celebration of the
      // whole collection, remembered at this size so it is said once.
      const done = allUnlocked() && completeCelebrationDue();
      if (done) markCompleteCelebrated();
      this.showReveal(got, done);
    });
  }

  // The card: everything the page needs to say about the new morph — or, when
  // it is the last of the collection, the celebration of every morph.
  showReveal(morph, done = false) {
    this.revealKey = morph.key;
    this.revealDone = !!done;
    this.revealAt = this.time.now || 0;
    // The field is in the page's own pixels over the canvas, so it is put away
    // while the card is up.
    if (this.searchInput) {
      this.searchInput.blur();
      this.searchInput.style.display = 'none';
    }
    this.revealDim.setSize(this.w, this.h);
    this.layoutReveal();
    this.drawReveal();
    ensureFrogFrames(this, morph);
    // Setting a new texture resets a picture's own scale, so the card sizes the
    // frog again after the new morph's frames are there.
    const size = this.revealFrogSize || 140;
    this.revealFrog
      .setTexture(`${morph.prefix}frog-hero`)
      .setDisplaySize(size, size);
    this.revealName.setText(morph.name);
    this.revealFamily.setText(`${morph.family} · ${'★'.repeat(morph.stars)}`);
    sfx.gem();
    haptic('chime');
    this.time.delayedCall(160, () => {
      if (!this.closed && this.revealKey) sfx.chime();
    });
    if (done) {
      this.time.delayedCall(420, () => {
        if (!this.closed && this.revealKey) sfx.chime();
      });
    }
  }

  wearRevealed() {
    const morph = MORPHS.find((m) => m.key === this.revealKey);
    if (!morph) return;
    this.wear(morph);
    this.closeReveal();
  }

  // Closing the card: the morph stays the player's, and the page is left where it
  // was, with the new swatch revealed and its number counted.
  closeReveal() {
    if (!this.revealKey) return;
    const key = this.revealKey;
    this.revealKey = '';
    this.revealDone = false;
    this.drawReveal();
    sfx.tap();
    const i = this.visible.findIndex((m) => m.key === key);
    if (i >= 0) {
      this.sel = i;
      this.scrollIntoView(i);
    }
    this.applyScroll();
    this.rebuild();
    this.placeSearchField();
  }

  // A word said at the foot of the page for a moment.
  say(words) {
    if (this.closed) return;
    this.dailyLine.setText(words).setColor(TEX.gold);
    this.time.delayedCall(1800, () => {
      if (!this.closed) this.drawDaily();
    });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.scene.start('Title');
  }
}
