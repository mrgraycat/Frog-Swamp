// How to play: what the run is for, how it levels, the controls, and what lives
// in the swamp, a page at a time so that every word of it reads at an easy size.
import { sfx } from '../sound.js';
import { replayTutorial } from '../tutorial.js';
import { fitCamera } from '../sharp.js';

const FONT = '-apple-system, system-ui, sans-serif';
const GOLD = 0xf2c230;
// The smallest size a page's words are read at. A page too long to fit its card
// at this size is spread over more sheets rather than shrunk further, so a word of
// it is never left outside the card or under the arrows at its foot.
const MIN_TEXT = 12;

// One page each: the run, the levels, the boss frog, the controls, moving and
// hiding, the food, the predators, the duck and the rival, and the gems. The
// words are kept short enough to fit the card at an easy size on a phone, and
// the layout shrinks them further if a page ever needs it, so no page runs into
// the arrows at the foot.
const PAGES = [
  {
    title: 'The swamp',
    body:
      'You are a frog in a dark swamp. Lash bugs and creatures with your tongue ' +
      'to score points and to heal.\n\n' +
      'Predators spend a life: three lives, and the run is over when they are ' +
      'gone.\n\n' +
      'Beaten creatures leave gems, spent at the pause screen on upgrades for ' +
      'the run.\n\n' +
      'Two swamps take turns: the open bog and the cypress maze. Day and night ' +
      'take turns too, and rain and mist come and go.\n\n' +
      'Hunt down the boss frog to raise the level: follow the crown arrow at ' +
      'the edge of the screen to find it. Every level sets one short goal.'
  },
  {
    title: 'Levels and the bullfrog',
    body:
      'Taking out the boss frog raises the level. It comes back ten seconds ' +
      'later, far across the swamp, bigger than the one you beat and in another ' +
      'colour.\n\n' +
      'Each level brings more predators and more food. Every bite takes a slice ' +
      'of your health, so nothing can ever take you in one hit.\n\n' +
      'Every bullfrog you take out grows you: a little bigger, a higher health ' +
      'bar at every level with no top-out, and a lash that bites harder every ' +
      'five levels. Eating and hunting heal ' +
      'you: everything you swallow or put down gives back a share of your ' +
      'health, the bigger and rarer the meal the more it gives, and enough of ' +
      'it heals you all the way back to a full bar. Your health is not refilled ' +
      'when a level ends, so heal before the next fight.\n\n' +
      'Each level also sets one short goal: finish it and you get gems at once, ' +
      'and miss it and the swamp moves on.'
  },
  {
    title: 'The boss frog',
    body:
      'Its health is counted in your own quick lashes rather than in points: ' +
      'about eight lashes to beat it at level 1, and more at every step as the ' +
      'levels climb — eleven at 20, thirteen at 50, eighteen by 200. Each level ' +
      'of Stronger lash cuts that fight by a little. A fully wound lash counts ' +
      'twice, so winding one is the fast way to beat it. Past 200 the fight never ' +
      'stops getting longer: one more lash every 40 levels, with no top-out — ' +
      'twenty at 280, twenty-five at 480, thirty at 680 — so every fight ' +
      'takes longer and every fight has more chances to slip.\n\n' +
      'Its bite takes about an eighth of your health, its lash a tenth and its ' +
      'croak a sixth. Each takes a larger share as the levels climb and then ' +
      'stops at a cap — a fifth for the bite, a sixth for the lash, just under ' +
      'a fifth for the croak — so below level 80 no blow can ever take you in ' +
      'one. It never lands two blows closer than a moment apart. A fully wound ' +
      'lash lands twice as hard.\n\n' +
      'When it crouches to leap, a gold ring closes in as the crouch ends: ' +
      'below level 30 the ring is drawn on the spot it will land on, so step ' +
      'out of it, or hop as it lands. From level 30 the ring is drawn round ' +
      'the bullfrog over the ground it can reach and it lands where you are ' +
      'when the crouch ends, so keep moving or hop; from level 50 it leaps ' +
      'where you are going, so a straight line is caught — turn or hop. Its ' +
      'landing croak is a ring that spreads out from it and hurts you only ' +
      'when the ring reaches you: hop as it comes, or step out before it ' +
      'arrives, and it misses. After every attack it is open for a moment, ' +
      'a gold ring round it: a lash that lands then counts an extra hit, and ' +
      'it waits that moment out before it moves on.\n\n' +
      'From level 5 it walks onto the land after you. From level 10 it winds ' +
      'and lashes a tongue of its own: the straight line it will fire down is ' +
      'drawn while it winds, so step off the line, dive or slip into a bush to ' +
      'be missed. If the lash catches you it holds you on its tongue and crushes ' +
      'you: a red ring closes on its feet over the pull, and if you have not ' +
      'hopped by then it chomps you for a fifth and a half of your health at ' +
      'first and three tenths by level 60 — and it chomps again every moment ' +
      'you stay held, so staying to lash it down loses. A hop breaks the grip ' +
      'at once, and the bullfrog then rests and is open for a moment. After ' +
      'every lash it charges again before the next, so you always get a moment ' +
      'to get clear. Every hit you land on it is answered at once: it turns ' +
      'and fights straight back, with half a second to read before it lands.\n\n' +
      'As the levels climb every one of its tells gets quicker: the crouch ' +
      'before a leap, the wind-up of its lash, its counter and its croak ring ' +
      'all shorten, from level 30 down to their shortest at 100 — a third of a ' +
      'second for the wind-up and the crouch, and a fifth of a second for the ' +
      'ring. The strip its tongue catches you in grows wider too, from 34 px ' +
      'each side of the line at the first levels to 50 px by level 100, and ' +
      'the ring drawn at the end of the line shows the width it catches.\n\n' +
      'From 20 it leaps twice, rests shorter and rages under half its health — ' +
      'and it can slip your lash: when its charge is ready it slides sideways ' +
      'out of the tongue\'s line, a ripple ring where it leaves, and the lash ' +
      'comes back empty; it is then open for a moment, so strike again at ' +
      'once. A lash landed while it is open, or while its tongue is out, can ' +
      'never be dodged, and its charge takes a few seconds to come back. ' +
      'From 25 it hunts you down across the whole swamp: hide under the water ' +
      'or in a bush and it walks to the spot it last saw you and waits there a ' +
      'moment, and while it hunts out of sight a red arrow at the edge of the ' +
      'screen points the way it is coming. Its chase is quicker at every ' +
      'level — level with you on the moss by 125 and faster than you ' +
      'everywhere by 150 — and past 150 it keeps closing, so running off to ' +
      'eat stops being a way to get clear. From 35 it also hops after you ' +
      'when you are beyond its leap\'s reach: it crouches as its tell, and ' +
      'lands where you are going, so a straight line is caught — turn, stop ' +
      'or hop as the crouch ends. From 30 its croak is wider, and ' +
      'from 40 it leaps three times. Its health keeps climbing every level ' +
      'and its chase never stops, while the leap and the croak stop at their ' +
      'caps and the slice its blows take stops at its cap until 80: below 80 ' +
      'a fight stays a fight and never becomes one bite.\n\n' +
      'From 80 its blows begin to grow heavier with every level: each level ' +
      'past 80 adds half a percent of your health bar to every blow — its ' +
      'bite, its lash, its croak and the chomp of its grip — so the blows ' +
      'that could never take you in one begin to. The chomp is the first blow ' +
      'that can kill you at full health, at about level 220, then its bite at ' +
      '240, its croak at 242 and its lash at 250; Iron hide still takes its ' +
      'share off every hit, so a hide buys a few dozen levels more. From 80, ' +
      'too, its landing croak scatters the flies, dragonflies and beetles it ' +
      'reaches: they dart away from it for a moment, so come healed or pay for ' +
      'the gap.\n\n' +
      'From 100 it feeds: every five seconds in which you land no lash on it, ' +
      'it takes back one lash of its health — a small gold tick on its bar ' +
      'where the bar stood before it fed — so a fight you only dodge is a ' +
      'fight you lose, and waiting is no answer. It never heals past its full ' +
      'bar, and it never feeds while you have it in its grip or while it is ' +
      'open after an attack; every lash you land starts the wait again.\n\n' +
      'Past level 100 it learns a new trick every 25 levels — a faster leap, ' +
      'a shorter rest, a faster throat, a wider croak, a faster hunt, another ' +
      'leap in a chain, or a shorter moment open after an attack — one small ' +
      'gold pip for each over its health bar, and never one that makes a blow ' +
      'land harder. From 600, with all twenty of those learned, it learns a ' +
      'second tier every 50 levels: a longer arm (its tongue catches 2 px ' +
      'wider each), a quicker eye (it leads your movement by 0.03 s more ' +
      'each), a restless charge (its dodge comes back 0.2 s sooner, ' +
      'never under 2 s), a twin croak (each leaves another ring a fifth of a ' +
      'second later at half the reach), a deep grip (its grip takes one more ' +
      'hop to break, up to three) and feeding (it takes back a lash of its ' +
      'health every second sooner, to 3 s at the least).'
  },
  {
    title: 'The controls',
    body:
      'Touch: drag the pad on the left to move. Tap the tongue button, or ' +
      'anywhere on the swamp, to lash your tongue; hold either to wind a longer ' +
      'lash. Tap the up arrows to hop, or hold them for a longer, faster hop. ' +
      'Hold the down arrows to dive.\n\n' +
      'Keys: the arrows or WASD to move, Space to lash, Shift to hop (held, to ' +
      'wind it), hold C to dive.\n\n' +
      'P or Esc pauses, M mutes, H opens this how-to, and T asks to go home. ' +
      'The pause card restarts, shows just the bars, the score and the level ' +
      '(V), turns the tutorial on or off (L), and buys a row with gems (1 to 7).'
  },
  {
    title: 'Moving and hiding',
    body:
      'The ground sets your pace: the moss is quick, the mud a little slower, ' +
      'the shallows slow and the deep water slower still.\n\n' +
      'Tap the up arrows to hop, or hold them for a longer, faster hop that ' +
      'stays in the air longer, so it crosses a channel. Nothing can bite you ' +
      'while you are over it.\n\n' +
      'Hold the down arrows to dive under the water: nothing can find you ' +
      'there, but watch the breath meter, since when it runs out you lose ' +
      'health. A bush hides you as well, and you can lash from either.\n\n' +
      'A drifting log carries you faster than you can swim, and gators cannot ' +
      'bite you while you ride. Climb onto it anywhere along its length. Steer ' +
      'along the log, and across it: its sides keep you on it. Step or hop off ' +
      'either end to drop back into the water.'
  },
  {
    title: 'The food',
    body:
      'Every creature you swallow gives back a share of your health, and any of ' +
      'them, even a fly, heals you all the way back to a full bar.\n\n' +
      'Fly: slow, easy food, a small heal.\n' +
      'Dragonfly: quick, worth more, and a little more healing.\n' +
      'Firefly: worth more again at night, a small heal.\n' +
      'Beetle: rare, and it heals far more than anything else in the swamp.\n' +
      'Mosquito: a cloud of them over the water, a point or two each, a tiny ' +
      'bite of health and a tiny heal.\n\n' +
      'A glowing white lily gives back a fifth of your health. Down to your ' +
      'last life, a golden lily gives one back.\n\n' +
      'Eating quickly chains them: every creature taken within four seconds of ' +
      'the last is worth more, up to five times. A bite breaks the chain.'
  },
  {
    title: 'The predators',
    body:
      'Hints: snakes keep to the land, so the water is safe from them. Leeches ' +
      'and gators keep to the water, so the mud and moss are safe from them.\n\n' +
      'Leech: a slow bite in the deep water.\n' +
      'Snake: fast on the land, and it bites hard. One gem when eaten.\n' +
      'Crocodile: huge, and it bites hard, but it ignores you until you are ' +
      'close. Beating one leaves gems.\n' +
      'Snapping turtle: slow, and it bites hard when it closes on you. Your ' +
      'tongue usually makes it tuck into its shell, where it cannot be hurt, ' +
      'so wait for it to come out — but not every time: a lash now and then ' +
      'lands on it. Two tongue hits take it down, leaving two gems.\n\n' +
      'Putting any of them down gives back a share of your health, the bigger ' +
      'it is the more it gives — a crocodile a tenth of the bar — and never as ' +
      'much as one of its bites takes. ' +
      'Beating the boss frog gives back a fifth of your health.\n\n' +
      'The swamp keeps pressing as the levels climb: every predator notices ' +
      'you from further off each level, a little more every level up to a ' +
      'quarter further at 63, and past 63 it keeps growing a quarter of a ' +
      'percent a level with no top-out — a crocodile that sees 163 px by day ' +
      'at 63 sees 305 px by level 500. A beaten or eaten predator comes back ' +
      'every 3 s at level 1, 2 s from 25 and 1.5 s from 75, and it keeps ' +
      'easing below that to nine tenths of a second by level 300. And from ' +
      'level 100 the boss frog\'s landing croak rouses the swamp: every ' +
      'crocodile, leech and turtle it reaches turns on you for a moment, so ' +
      'the fight at the top is the swamp\'s fight and not the bullfrog\'s ' +
      'alone.'
  },
  {
    title: 'Duck, rival and heron',
    body:
      'Heron: stands still, and only flies at you if you come right up to it, ' +
      'then stabs. Two lashes send it off, leaving three gems.\n' +
      'Duck: taking a duckling is worth a gem, but it rouses her, and she pecks ' +
      'hard before she calms and rounds up the rest.\n' +
      'Rival frog: eats the bugs before you, and keeps out of your way.'
  },
  {
    title: 'Gems and upgrades',
    body:
      'Beaten and eaten creatures leave gems: one from a snake or a duckling, ' +
      'two from a croc, turtle or duck, three from a heron, and five from the ' +
      'boss frog.\n\n' +
      'At the pause screen, for this run only: Longer reach, Faster return, ' +
      'Wider grab and Longer hop, each three levels for 8, 16 and 24 gems. ' +
      'Stronger lash is five levels, for 8, 16, 24, 36 and 48 gems — each ' +
      'level also cuts the fight with the bullfrog by a little. Iron hide is ' +
      'three levels, for 24, 36 and 48 gems: five per cent off every hit you ' +
      'take for each level, fifteen at most. The Firefly lure takes 12, 22 and ' +
      '32 gems.\n\n' +
      'The lure glows for a minute and draws food toward you. Its second level ' +
      'widens the draw, and its third slows the flies that bolt.\n\n' +
      'When a run ends you can take a heart and keep going, once, or save the ' +
      'gems you gathered for the next run.'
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
    this.cameras.main.setBackgroundColor('#0e1d15');

    // The card behind the words, and the words themselves.
    this.cardGfx = this.add.graphics().setDepth(-1);
    this.title = this.add
      .text(0, 0, 'How to play', { fontFamily: FONT, fontSize: '32px', fontStyle: '700', color: '#d9f5c5' })
      .setOrigin(0.5);
    this.heading = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '19px', fontStyle: '700', color: '#f2c230' })
      .setOrigin(0.5);
    this.body = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '15px', color: '#c8e4c0', lineSpacing: 5 })
      .setOrigin(0, 0);

    // The page dots between the arrows at the foot of the card. The arrows' own
    // circles are drawn first and their symbols over them, so a chevron is never
    // hidden behind the dark of the button it sits on.
    this.dots = this.add.graphics();
    this.arrowsGfx = this.add.graphics().setDepth(1);
    this.leftIcon = this.add.image(0, 0, 'icon-chevron-left').setDepth(2).setTint(0xd9f5c5);
    this.rightIcon = this.add.image(0, 0, 'icon-chevron-right').setDepth(2).setTint(0xd9f5c5);
    // The round close button at the top right.
    this.closeGfx = this.add.graphics();
    this.closeIcon = this.add.image(0, 0, 'icon-x').setDisplaySize(20, 20).setTint(0xeef8e8);
    // The replay button under the card: it teaches the lessons again, from a
    // fresh swamp, since a guided first run only comes once.
    this.replayGfx = this.add.graphics();
    this.replayIcon = this.add.image(0, 0, 'icon-rotate-ccw').setDisplaySize(16, 16).setTint(0xf2c230);
    this.replayText = this.add
      .text(0, 0, 'Replay tutorial', {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: '700',
        color: '#eef8e8'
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

  layout({ width: w, height: h }) {
    fitCamera(this.cameras.main, w, h);
    this.w = w;
    this.h = h;
    this.closeX = w - 40;
    this.closeY = 44;
    // The fitted words of every page are worked out again for this card's size.
    this.fitted = new Map();
    // The card takes the middle of the panel within the side margins, and its
    // words are measured from the top of it, inside its edge. It uses as much of
    // a tall phone's panel as it can, so the words of a page have room to be
    // read, and never runs into the replay button beneath it.
    const cw = Math.min(w - 32, 380);
    const ch = Math.min(h - 160, 680);
    const cx = w / 2;
    const top = Math.max(84, h / 2 - ch / 2);
    this.cardBox = { x: cx - cw / 2, y: top, w: cw, h: ch };
    this.title.setPosition(cx, 40);
    this.heading.setPosition(cx, top + 34);
    this.body.setPosition(this.cardBox.x + 22, top + 62);
    // Every page is fitted into this card first, so its sheets are known below.
    this.buildSheets(cw, ch);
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
    const rbW = Math.min(206, w - 60);
    const rbH = 40;
    this.replayBox = { x: cx - rbW / 2, y: top + ch + 30, w: rbW, h: rbH };
    this.replayIcon.setPosition(this.replayBox.x + 30, this.replayBox.y + rbH / 2);
    this.replayText
      .setPosition(this.replayBox.x + rbW / 2 + 14, this.replayBox.y + rbH / 2)
      .setFontSize(`${Math.round(15 * Math.min(1, cw / 360))}px`);

    this.drawCard();
    this.showPage();
  }

  // The card: a dark green panel, ringed in green, with a gold rule under the
  // heading and a round page dot for each page.
  drawCard() {
    const g = this.cardGfx;
    const b = this.cardBox;
    const cx = this.w / 2;
    g.clear();
    g.fillStyle(0x04100a, 0.45);
    g.fillRoundedRect(b.x - 4, b.y + 6, b.w + 8, b.h + 4, 26);
    g.fillStyle(0x102a20, 0.97);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, 22);
    g.lineStyle(2, 0x9fe3a0, 0.45);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, 22);
    g.lineStyle(2, GOLD, 0.32);
    g.lineBetween(b.x + 24, b.y + 54, b.x + b.w - 24, b.y + 54);
    // The arrows: a small round button for each that a page can be turned with.
    const ag = this.arrowsGfx;
    ag.clear();
    for (const btn of this.turnButtons) {
      ag.fillStyle(0x14382c, 0.92);
      ag.fillCircle(btn.x, btn.y, btn.r);
      ag.lineStyle(1.5, 0x9fe3a0, 0.35);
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
        dg.fillStyle(on ? GOLD : 0x9fe3a0, on ? 1 : 0.3);
        dg.fillCircle(x0 + i * step, y, on ? 4 : 3);
      }
    } else {
      const bw = 64;
      const x0 = cx - bw / 2;
      dg.fillStyle(0x9fe3a0, 0.22);
      dg.fillRoundedRect(x0, y - 2, bw, 4, 2);
      dg.fillStyle(GOLD, 0.95);
      dg.fillRoundedRect(x0, y - 2, Math.max(6, (bw * (this.page + 1)) / count), 4, 2);
    }
    // The round close button, top right.
    this.closeGfx.clear();
    this.closeGfx.fillStyle(0x1d3b33, 0.95);
    this.closeGfx.fillCircle(this.closeX, this.closeY, 22);
    this.closeGfx.lineStyle(2, 0x9fe3a0, 0.55);
    this.closeGfx.strokeCircle(this.closeX, this.closeY, 22);
    this.closeIcon.setPosition(this.closeX, this.closeY);

    // The replay button: a pill under the card, in the swamp's greens and ringed
    // in gold, so it reads as a way in rather than a note on the page.
    const rb = this.replayBox;
    this.replayGfx.clear();
    if (!rb) return;
    this.replayGfx.fillStyle(0x1d4a38, 0.95);
    this.replayGfx.fillRoundedRect(rb.x, rb.y, rb.w, rb.h, rb.h / 2);
    this.replayGfx.lineStyle(2, 0xf2c230, 0.55);
    this.replayGfx.strokeRoundedRect(rb.x, rb.y, rb.w, rb.h, rb.h / 2);
  }

  showPage() {
    const p = this.sheets[this.page];
    if (!p) return;
    this.heading.setText(p.title.toUpperCase());
    this.body
      .setText(p.body)
      .setFontSize(`${p.size}px`)
      .setWordWrapWidth(this.cardBox.w - 44);
    this.drawCard();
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
    if (Math.hypot(p.x - this.closeX, p.y - this.closeY) < 32) {
      this.close();
      return;
    }
    const hit = this.turnButtons.find((b) => Math.hypot(p.x - b.x, p.y - b.y) < b.r + 8);
    if (hit) {
      this.turn(hit.key === 'left' ? -1 : 1);
      return;
    }
    const rb = this.replayBox;
    if (rb && p.x > rb.x - 6 && p.x < rb.x + rb.w + 6 && p.y > rb.y - 6 && p.y < rb.y + rb.h + 6) {
      this.replay();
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
    this.registry.remove('gems');
    this.registry.remove('upgrades');
    this.registry.remove('lesson');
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
