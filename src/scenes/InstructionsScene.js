// How to play: what the run is for, how it levels, the controls, and what lives
// in the swamp, a page at a time so that every word of it reads at an easy size.
import { sfx } from '../sound.js';
import { replayTutorial } from '../tutorial.js';
import { BEGIN_GEMS } from '../upgrades.js';
import { fitCamera, offsetCamera } from '../sharp.js';
import { safeBox } from '../intent.js';
import { PAL, TEX } from '../palette.js';
import { cardPill, ctaPill } from '../ui.js';
import { MenuHeader, drawQuietBackdrop, drawMenuFireflies } from '../menu.js';

const FONT = '-apple-system, system-ui, sans-serif';
const GOLD = PAL.gold;
// The smallest size a page's words are read at. A page too long to fit its card
// at this size is spread over more sheets rather than shrunk further, so a word of
// it is never left outside the card or under the arrows at its foot.
const MIN_TEXT = 12;

// A short page each, in plain words a young player can follow and start with at
// once: quick start, moving and hopping, the tongue, the swamp, the predators,
// the boss frog, and gems and upgrades. Every page is kept short enough to fit
// the card at an easy size, and the layout shrinks it or spreads it over more
// sheets if a page ever needs it, so no page runs into the arrows at the foot.
const PAGES = [
  {
    title: 'Quick Start',
    body:
      'You are a frog in a dark swamp.\n\n' +
      'Lash bugs with your tongue: eating them heals you and scores points.\n\n' +
      'Three lives. Lose all three and the run is over.\n\n' +
      'Beaten creatures drop gems. Spend them in the pause menu.\n\n' +
      'Follow the crown arrow to the boss frog. Beat it to reach the next ' +
      'level.'
  },
  {
    title: 'Move, Hop and Dive',
    body:
      'Drag the pad to move — or press and slide anywhere on the swamp and the ' +
      'pad comes up under your thumb. Keyboard: arrow keys or WASD.\n\n' +
      'Tap the up arrows to hop (Shift or the right mouse button on a ' +
      'computer). Hold them for a longer hop that clears water. In the ruins, ' +
      'hold until the ring turns gold and the leap clears an ancient wall.\n\n' +
      'Hold the down arrows (C on a keyboard) to dive under water. Nothing can see ' +
      'you there, but your breath runs out, so come up for air.\n\n' +
      'On land, hold the down arrows (C) to crouch and guard: bites are turned ' +
      'away while it holds. It only guards while it charges up, then it winds ' +
      'down, and it must wind all the way down before it can guard again.\n\n' +
      'The ground sets your pace: moss is fastest, then mud, then the ' +
      'shallows, then the deep water.\n\n' +
      'The three small buttons by the map change what you see: nearer, farther, ' +
      'and back to the usual view (+ and − on a keyboard).\n\n' +
      'P or Esc pauses. M mutes. H opens this page. K skips a lesson. T goes ' +
      'back to the title.'
  },
  {
    title: 'Your Tongue',
    body:
      'Tap the tongue button, or anywhere on the swamp, to lash (Space or the ' +
      'left mouse button on a computer).\n\n' +
      'Hold it to wind a long lash: it reaches further and hits harder. A ' +
      'fully wound lash hits twice as hard.\n\n' +
      'Eat quickly: every creature you eat within four seconds of the last is ' +
      'worth more, up to five times. A bite breaks the chain.\n\n' +
      'Eat to heal. A bigger meal heals more.'
  },
  {
    title: 'The Swamp',
    body:
      'A white lily heals you. On your last life, the golden lily gives a life ' +
      'back.\n\n' +
      'A bush hides you, and so does diving. Lash from either.\n\n' +
      'Climb onto a drifting log and you ride faster: gators cannot bite you ' +
      'on it. Hop or step off the ends to get back in the water.\n\n' +
      'Every bug you eat heals you a little. Dragonflies, fireflies and ' +
      'beetles are worth more.\n\n' +
      'Every swamp is a place of its own: the open bog, the red basin and ' +
      'more. Day and night take turns, and so do clear air and rain.\n\n' +
      'Every level sets one short goal. Finish it for gems.'
  },
  {
    title: 'The Predators',
    body:
      'Gators and leeches live in the water. Snakes live on land. Herons and ' +
      'ducks live in the shallows.\n\n' +
      'Gators are big and bite hard: stay in the mud and moss.\n\n' +
      'Leeches are slow. Snakes are fast and bite hard.\n\n' +
      'A turtle keeps coming slowly. Your tongue mostly makes it tuck into its ' +
      'shell: wait for it to come out, then hit it again.\n\n' +
      'A heron stands still. Get close and it flies at you: two lashes send ' +
      'it off.\n\n' +
      'Take a duckling and the duck comes for you.\n\n' +
      'On land, hold the crouch guard to turn a bite away; it winds down ' +
      'after it fills.\n\n' +
      'Put a predator down and you heal a little.'
  },
  {
    title: 'The Boss Frog',
    body:
      'The boss frog is big and mean, but it warns you before it moves.\n\n' +
      'It crouches to leap: a gold ring shows where. Step out of the ring ' +
      'before it lands, or hop away as it lands! From level 30 it lands where ' +
      'you are, so keep moving or hop. From 50 it lands where you are going, ' +
      'so turn or hop.\n\n' +
      'After an attack it rests for a moment with a gold ring round it. Lash ' +
      'it then!\n\n' +
      'When it winds up its tongue, a line shows where it will fire: step off ' +
      'the line, hop or dive.\n\n' +
      'If it grabs you, hop to break free.\n\n' +
      'When it hunts, hide in the water or in a bush. A red arrow shows the ' +
      'way it is coming.\n\n' +
      'Hit it again while it is open. Do not stop: past level 100 it heals ' +
      'when you wait, and every level it gets faster and hits harder.'
  },
  {
    title: 'Gems and Upgrades',
    body:
      'Beaten creatures leave gems: one from a snake or a duckling, two from a ' +
      'gator, a turtle or the duck, three from a heron, five from the boss ' +
      'frog.\n\n' +
      `Every run starts with ${BEGIN_GEMS} gems: enough for the first level ` +
      'of any upgrade.\n\n' +
      'Spend gems in the pause menu, for this run only:\n' +
      'Longer Reach, Faster Return, Wider Grab, Longer Hop: five levels each.\n' +
      'Stronger Lash, to beat the boss frog faster: five levels.\n' +
      'Iron Hide, to take less from every bite: five levels.\n' +
      'Swift Feet, to walk and swim faster: five levels.\n' +
      'Firefly Lure: 12 gems lights it for a minute, again and again, up to ' +
      'three minutes.\n\n' +
      'When your run ends, take the heart and keep going, once, or save your ' +
      'gems for the next run.'
  }
];

// A sentence ends at a full stop, a question mark or an exclamation mark with
// its space after it. A decimal point has no space after it, so it never ends one.
function splitSentences(text) {
  const out = [];
  const re = /[.!?]\s+/g;
  let start = 0;
  let m;
  while ((m = re.exec(text))) {
    out.push(text.slice(start, m.index + 1));
    start = m.index + m[0].length;
  }
  if (start < text.length) out.push(text.slice(start));
  return out;
}

export class InstructionsScene extends Phaser.Scene {
  constructor() {
    super('Instructions');
  }

  // Opened from the pause card or from the title screen, and back to whichever
  // of them asked for it.
  init(data) {
    this.from = (data && data.from) || 'Hud';
  }

  create() {
    this.page = 0;
    this.sheets = [];
    this.cameras.main.setBackgroundColor(TEX.bgDeep);

    // The quiet bayou and a few dim fireflies behind the card, so the page
    // feels alive while every word on the card stays crisp.
    this.backGfx = this.add.graphics().setDepth(-2);
    this.flyGfx = this.add.graphics().setDepth(-1.5);
    // The card behind the words, and the words themselves.
    this.cardGfx = this.add.graphics().setDepth(-1);
    this.header = new MenuHeader(this, 'How to Play');
    this.header.setBadge('', 'book-open');
    this.heading = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '19px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5);
    this.body = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '15px', color: TEX.ink, lineSpacing: 5 })
      .setOrigin(0, 0);

    // The page dots between the arrows at the foot of the card. The arrows' own
    // circles are drawn first and their symbols over them, so a chevron is never
    // hidden behind the dark of the button it sits on.
    this.dots = this.add.graphics();
    this.arrowsGfx = this.add.graphics().setDepth(1);
    this.leftIcon = this.add.image(0, 0, 'icon-chevron-left').setDepth(2).setTint(PAL.ink2);
    this.rightIcon = this.add.image(0, 0, 'icon-chevron-right').setDepth(2).setTint(PAL.ink2);
    // The replay button under the card: it teaches the lessons again, from a
    // fresh swamp, since a guided first run only comes once.
    this.replayGfx = this.add.graphics();
    this.replayIcon = this.add.image(0, 0, 'icon-rotate-ccw').setDisplaySize(16, 16).setTint(PAL.inkGold);
    this.replayText = this.add
      .text(0, 0, 'Replay Tutorial', {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: '700',
        color: TEX.inkGold
      })
      .setOrigin(0.5);

    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.layout(this.scale.gameSize);

    this.input.on('pointerdown', this.onTap, this);
    const kb = this.input.keyboard;
    kb.on('keydown-LEFT', () => this.turn(-1), this);
    kb.on('keydown-RIGHT', () => this.turn(1), this);
    // R replays the lessons, as the button under the card does.
    kb.on('keydown-R', this.replay, this);
    kb.on('keydown-ESC', this.close, this);
    kb.on('keydown-ENTER', this.close, this);
    kb.on('keydown-SPACE', this.close, this);
  }

  layout({ width: pw, height: ph }) {
    // The camera's own deepest swamp shadow fills the whole panel; the header,
    // the card, the words, the arrows and the replay button keep inside the
    // safe area, which the camera is shifted onto.
    const box = safeBox(pw, ph);
    fitCamera(this.cameras.main, pw, ph);
    offsetCamera(this.cameras.main, box.x, box.y);
    this.sx = box.x;
    this.sy = box.y;
    const w = box.w;
    const h = box.h;
    this.w = w;
    this.h = h;
    // The fitted words of every page are worked out again for this card's size.
    this.fitted = new Map();
    drawQuietBackdrop(this.backGfx, w, h, w > h * 1.06);
    // The card takes the middle of the panel within the side margins, and its
    // words are measured from the top of it, inside its edge. It uses as much
    // of a tall phone's panel as it can, so the words of a page have room to
    // be read, and never runs into the replay button beneath it.
    const cw = Math.min(w - 32, 380);
    const ch = Math.min(h - 160, 680);
    const cx = w / 2;
    const top = Math.max(64, h / 2 - ch / 2);
    this.cardBox = { x: cx - cw / 2, y: top, w: cw, h: ch };
    this.heading.setPosition(cx, top + 34);
    this.body.setPosition(this.cardBox.x + 22, top + 62);
    // Every page is fitted into this card first, so its sheets are known below.
    this.buildSheets(cw, ch);
    this.header.layout(w, Math.min(1, cw / 360));
    // The arrows either side of the page dots, above the foot of the card. They
    // stand far enough apart for the dots to sit between them, and each chevron is
    // placed from its own button, so a symbol always sits on the button it turns
    // the page with and is never left behind by it.
    const r = 22;
    const y = top + ch - 32;
    this.turnButtons = [
      { key: 'left', x: cx - 64, y, r },
      { key: 'right', x: cx + 64, y, r }
    ];
    const size = 22;
    for (const btn of this.turnButtons) {
      const icon = btn.key === 'left' ? this.leftIcon : this.rightIcon;
      icon.setPosition(btn.x, btn.y).setDisplaySize(size, size);
    }

    // The replay button under the card, so the lessons can be asked for again.
    // Its symbol and its words are centred together in the one bright pill.
    const rbW = Math.min(206, w - 60);
    const rbH = 40;
    this.replayBox = { x: cx - rbW / 2, y: top + ch + 30, w: rbW, h: rbH };
    const fs = `${Math.round(15 * Math.min(1, cw / 360))}px`;
    this.replayText.setFontSize(fs);
    const icon = 16;
    const group = icon + 8 + this.replayText.width;
    const rx0 = cx - group / 2;
    this.replayIcon.setPosition(rx0 + icon / 2, this.replayBox.y + rbH / 2);
    this.replayText.setPosition(rx0 + icon + 8 + this.replayText.width / 2, this.replayBox.y + rbH / 2);

    this.drawCard();
    this.showPage();
  }

  // The card: a dark midnight bayou water panel, raised with a dark lip and a
  // faint light face, a crisp teal border, a gold rule under the heading, a
  // round page dot for each page and a small round arrow either side. Under the
  // card the one bright button of the page replays the lessons.
  drawCard() {
    const g = this.cardGfx;
    const b = this.cardBox;
    if (!b) return;
    const cx = this.w / 2;
    g.clear();
    cardPill(g, b, 22, PAL.panel, PAL.line, 0.45);
    g.lineStyle(2, PAL.gold, 0.38);
    g.lineBetween(b.x + 24, b.y + 54, b.x + b.w - 24, b.y + 54);
    // The arrows: a small round button for each that a page can be turned with.
    const ag = this.arrowsGfx;
    ag.clear();
    for (const btn of this.turnButtons) {
      ag.fillStyle(PAL.panelLo, 0.96);
      ag.fillCircle(btn.x, btn.y, btn.r);
      ag.lineStyle(1.5, PAL.line, 0.5);
      ag.strokeCircle(btn.x, btn.y, btn.r);
    }
    this.leftIcon.setAlpha(this.page > 0 ? 1 : 0.25);
    this.rightIcon.setAlpha(this.page < this.sheets.length - 1 ? 1 : 0.25);
    // The arrows either side of the page marker, which sits between them on the
    // foot of the card. A short how-to is marked with a dot for each sheet, the
    // one being read lit in gold; one spread over many sheets is marked with a
    // short bar filled as far as the reader has got, since that many dots would
    // only run together.
    const dg = this.dots;
    dg.clear();
    const count = this.sheets.length;
    const y = this.turnButtons[0].y;
    if (count <= 9) {
      const step = Math.min(14, 44 / count);
      const x0 = cx - ((count - 1) * step) / 2;
      for (let i = 0; i < count; i++) {
        const on = i === this.page;
        dg.fillStyle(on ? GOLD : PAL.line, on ? 1 : 0.35);
        dg.fillCircle(x0 + i * step, y, on ? 4 : 3);
      }
    } else {
      const bw = 64;
      const x0 = cx - bw / 2;
      dg.fillStyle(PAL.line, 0.35);
      dg.fillRoundedRect(x0, y - 2, bw, 4, 2);
      dg.fillStyle(GOLD, 0.95);
      dg.fillRoundedRect(x0, y - 2, Math.max(6, (bw * (this.page + 1)) / count), 4, 2);
    }

    // The replay button: the one bright frog lime pill of the page, with its
    // words dark on it, so it reads as the way in it is.
    const rb = this.replayBox;
    this.replayGfx.clear();
    if (!rb) return;
    ctaPill(this.replayGfx, rb, rb.h / 2, false);
    this.replayText.setColor(TEX.inkGold);
    this.replayIcon.setTint(PAL.inkGold);
  }

  showPage() {
    const p = this.sheets[this.page];
    if (!p) return;
    this.heading.setText(p.title);
    this.body
      .setText(p.body)
      .setFontSize(`${p.size}px`)
      .setWordWrapWidth(this.cardBox.w - 44);
    this.drawCard();
    // The header's gold badge says which sheet of the how-to is being read.
    if (this.header && this.sheets.length) {
      this.header.setBadge(`${this.page + 1} / ${this.sheets.length}`, 'book-open');
      this.header.layout(this.w || 0, this.header.k || 1);
    }
  }

  // Fits every page into the card: a page is read at the easy size if its words
  // all stand above the foot of the card, and one too long for that at the
  // smallest size is spread over as many sheets as it needs, so no line of any
  // page ever reaches the arrows or runs past the card's edge, whatever the
  // panel's size or how long a page has grown.
  buildSheets(cw, ch) {
    const wrap = cw - 44;
    // The room the words have: from their top, under the heading, to a little
    // above the arrows at the foot (they are 22 px across, 32 px up from it).
    const room = ch - 62 - 54 - 8;
    const key = `${Math.round(wrap)}:${Math.round(room)}`;
    if (!this.fitted) this.fitted = new Map();
    let sheets = this.fitted.get(key);
    if (!sheets) {
      sheets = [];
      const ease = Math.min(15, 15 * Math.min(1, cw / 360));
      for (const p of PAGES) {
        let size = ease;
        const whole = this.measure(p.body, size, wrap);
        if (whole > room) {
          // The height of the words follows their size, so the fitting size is
          // worked out in one step and only nudged down from there.
          size = Math.max(MIN_TEXT, Math.floor(((size * room) / whole) * 2) / 2);
          while (this.measure(p.body, size, wrap) > room && size > MIN_TEXT) {
            size -= 0.5;
          }
        }
        if (this.measure(p.body, size, wrap) <= room) {
          sheets.push({ title: p.title, body: p.body, size });
        } else {
          for (const body of this.splitBody(p.body, size, wrap, room)) {
            sheets.push({ title: p.title, body, size });
          }
        }
      }
      this.fitted.set(key, sheets);
    }
    this.sheets = sheets;
    this.page = Math.min(this.page, Math.max(0, sheets.length - 1));
  }

  // The height the words take in the card at a size, measured from the same
  // font and the same wrap they are drawn with.
  measure(text, size, wrap) {
    this.body.setText(text).setFontSize(`${size}px`).setWordWrapWidth(wrap);
    return this.body.height;
  }

  // A page too long for one sheet is broken at its own breaks — first by
  // paragraph, then by line, then by sentence, and only as a last resort by
  // word — and packed into sheets that each fit the room, so every sheet ends
  // where the writing does and none is ever cut short.
  splitBody(text, size, wrap, room) {
    const fits = (t) => this.measure(t, size, wrap) <= room;
    const atoms = [];
    const paras = text.split('\n\n');
    for (let i = 0; i < paras.length; i++) {
      const psep = i ? '\n\n' : '';
      const para = paras[i];
      if (fits(para)) {
        atoms.push({ sep: psep, text: para });
        continue;
      }
      const lines = para.split('\n');
      for (let j = 0; j < lines.length; j++) {
        const lsep = j ? '\n' : psep;
        const line = lines[j];
        if (fits(line)) {
          atoms.push({ sep: lsep, text: line });
          continue;
        }
        const sents = splitSentences(line);
        for (let k = 0; k < sents.length; k++) {
          const ssep = k ? ' ' : lsep;
          const sent = sents[k];
          if (fits(sent)) {
            atoms.push({ sep: ssep, text: sent });
            continue;
          }
          const words = sent.split(' ');
          for (let n = 0; n < words.length; n++) {
            atoms.push({ sep: n ? ' ' : ssep, text: words[n] });
          }
        }
      }
    }
    const out = [];
    let cur = '';
    for (const a of atoms) {
      const next = cur ? cur + a.sep + a.text : a.text;
      if (!cur || fits(next)) cur = next;
      else {
        out.push(cur);
        cur = a.text;
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  turn(step) {
    const next = Phaser.Math.Clamp(this.page + step, 0, this.sheets.length - 1);
    if (next === this.page) return;
    this.page = next;
    sfx.tap();
    this.showPage();
  }

  onTap(p) {
    // Everything on this screen is inside the safe area, so the tap is moved into
    // that box before it is answered.
    const x = p.x - (this.sx || 0);
    const y = p.y - (this.sy || 0);
    if (this.header && this.header.onBack(x, y)) {
      this.close();
      return;
    }
    const hit = this.turnButtons.find((b) => Math.hypot(x - b.x, y - b.y) < b.r + 8);
    if (hit) {
      this.turn(hit.key === 'left' ? -1 : 1);
      return;
    }
    const rb = this.replayBox;
    if (rb && x > rb.x - 6 && x < rb.x + rb.w + 6 && y > rb.y - 6 && y < rb.y + rb.h + 6) {
      this.replay();
    }
  }

  update() {
    // A few slow, dim fireflies drift behind the card, so the page feels alive
    // while every word on the card stays crisp.
    if (this.w && this.h) {
      drawMenuFireflies(this.flyGfx, this.w, this.h, (this.time.now || 0) / 1000);
    }
  }

  // The lessons again from the first: the guided first run is asked for, and it
  // is taught from a fresh swamp, so the run these pages were opened from is
  // given up along with its score, its gems and the bullfrog's level.
  replay() {
    sfx.tap();
    replayTutorial();
    this.registry.set('lives', 3);
    this.registry.set('bossLevel', 1);
    this.registry.remove('score');
    this.registry.set('gems', BEGIN_GEMS);
    this.registry.remove('upgrades');
    this.registry.remove('lesson');
    this.registry.remove('runTotals');
    // The run is taught from the first lesson, in the Open Bog for every life
    // while the lessons are being learned, however the last run ended.
    this.registry.set('tutorialRun', true);
    // The lessons are taught in a swamp of the player's own, never in a Daily
    // Swamp, whose seed would be left over from the day.
    this.registry.remove('daily');
    this.registry.remove('seed');
    this.scene.start('Swamp');
  }

  // Back to wherever they were opened from: the pause card, with the swamp still
  // paused where it was left, or the title screen.
  close() {
    sfx.tap();
    this.scene.start(this.from === 'Title' ? 'Title' : 'Hud');
  }
}
