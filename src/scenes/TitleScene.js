// The title screen: the frog on its lily pad, the name, the best run, the frog's
// skins and the way into the swamp. Every part is placed from measured slots, so
// nothing ever reaches over anything else, and the whole screen is laid out again
// at whatever shape the panel has: a tall phone, a short one, or a wide one.
import { isTouch, safeBox } from '../intent.js';
import { loadRecords, frogHeroTexture } from '../scores.js';
import { FROG_HERO_FRAME, ensureFrogFrames, drawThroatPulse } from '../art.js';
import { accGap, accStateAt, accStyleOf, newAccBeat, newWingBeat, wingGap, wingStateAt, wingStyleOf } from '../flutter.js';
import { SKINS, chosenSkin, saveSkinKey } from '../skins.js';
import { dailyOffer, MORPHS, morphNumber, unlockedCount } from '../morphs.js';
import { rankIcon, rankName } from '../ranks.js';
import { tutorialOn, setTutorial } from '../tutorial.js';
import { barsOnly, setBarsOnly, hapticsOn, setHapticsOn, hapticsSupported } from '../settings.js';
import { haptic } from '../haptic.js';
import { fitCamera, offsetCamera } from '../sharp.js';
import { sfx, isMuted, setMuted } from '../sound.js';
import { addBonusGems, START_GEMS } from '../bonus.js';
import { BEGIN_GEMS } from '../upgrades.js';
import { requestReward, onRewardMoment } from '../rewards.js';
import {
  isPreview,
  testMorphsOn,
  toggleTestMorphs,
  testUniverse,
  cycleTestUniverse,
  unlockTestMorph
} from '../preview.js';
import { UNIVERSES } from '../universes.js';
import { PAL, TEX } from '../palette.js';
import {
  glow,
  glowPill,
  wash,
  cardPill,
  quietPill,
  ctaPill,
  lipPill,
  facePill
} from '../ui.js';

const FONT = '-apple-system, system-ui, sans-serif';
const GOLD = PAL.gold;
const CARD = PAL.panel;
const LINE = PAL.line;

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    this.started = false;
    this.starting = false;
    this.pressKind = null;
    this.rewarding = false;
    this.touch = isTouch();
    // The settings card, its parts and its rows: it is built when it is opened
    // and destroyed when it is closed, so nothing of it stands behind the title.
    this.settingsOpen = false;
    this.settingsParts = null;
    this.settingsBoxes = null;
    this.settingsPanel = null;
    this.settingsClose = null;
    this.cameras.main.setBackgroundColor(TEX.bgDeep);

    // The backdrop: a deep green wash, lit behind the frog, with the darkest
    // reeds at the foot so the words always stand on the calmest part of the
    // screen, and a few fireflies drifting in the dark behind it all.
    this.backGfx = this.add.graphics().setDepth(-2);
    // The drifting teal mist and the shimmering water sit over the backdrop and
    // under the frog, so the lower half of the bayou is alive but never loud.
    this.mistGfx = this.add.graphics().setDepth(-0.6);
    // The fireflies are laid in two depths: the far ones, larger and dimmer, in
    // their own layer behind the near ones, so the drift has real depth.
    this.farFlyGfx = this.add.graphics().setDepth(-0.9);
    this.flyGfx = this.add.graphics().setDepth(-0.4);
    // The two slow ripple rings around the lily pad, drawn over the water and
    // under the frog.
    this.rippleGfx = this.add.graphics().setDepth(0.6);
    // A faint pair of alligator eyes, far out in the side water behind the
    // mist, that watches for a blink every twelve to eighteen seconds.
    this.eyesGfx = this.add.graphics().setDepth(-1.1);
    this.haloGfx = this.add.graphics().setDepth(-1);
    this.padGfx = this.add.graphics().setDepth(1);
    this.cardGfx = this.add.graphics().setDepth(1);
    this.buttonGfx = this.add.graphics().setDepth(3);
    // The start-with-gems ad pill has a layer of its own, so it is drawn afresh
    // when its words change, and the pill of the offer is never left behind.
    this.adGemsGfx = this.add.graphics().setDepth(3);

    // The frog, floating gently over its pad.
    this.frog = this.add.image(0, 0, frogHeroTexture()).setDepth(2);
    // The hero frame showing right now, so the blink and the wing flutter only
    // swap the texture when the frame really changes.
    this.heroKey = this.frog.texture.key;
    this.bob = 0;
    this.tweens.add({ targets: this, bob: 1, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // The faint throat pulse the breathing frog shows under its chin, on a layer
    // just over the frog, and when its eyes next close for a blink.
    this.throatGfx = this.add.graphics().setDepth(2.1);
    this.blinkUntil = 0;
    this.nextBlinkAt = (this.time.now || 0) + Phaser.Math.Between(3000, 6000);
    // The alligator that watches from the side water: nothing is shown until
    // the timer says its twelve to eighteen seconds have gone by.
    this.eyes = null;
    this.nextEyesAt = (this.time.now || 0) + Phaser.Math.Between(12000, 18000);

    // The name and one line of what the run is for. A soft warm highlight
    // stands a hair above the name, and the name itself carries a stronger
    // weight, a crisp deep-shadow outline and its own dark shadow, so the logo
    // reads as carved metal on the dark bayou water.
    this.titleLight = this.add
      .text(0, 0, 'Swamp Boss Frog', {
        fontFamily: FONT,
        fontSize: '44px',
        fontStyle: '800',
        color: TEX.goldHi
      })
      .setOrigin(0.5)
      .setAlpha(0.3);
    this.title = this.add
      .text(0, 0, 'Swamp Boss Frog', {
        fontFamily: FONT,
        fontSize: '44px',
        fontStyle: '800',
        color: TEX.ink,
        stroke: TEX.bgDeep,
        strokeThickness: 8
      })
      .setOrigin(0.5);
    this.title.setShadow(0, 3, TEX.bgDeep, 8, true, true);
    this.tag = this.add
      .text(0, 0, 'Eat, hide, and take down the boss frog.', {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: '600',
        color: TEX.ink2,
        align: 'center'
      })
      .setOrigin(0.5);

    // The best run so far, with the rank it earned.
    const records = loadRecords();
    this.hasBest = records.best > 0;
    this.bestBadge = this.add
      .image(0, 0, rankIcon(this, records.rank))
      .setTint(GOLD)
      .setDepth(2)
      .setVisible(this.hasBest);
    this.best = this.add
      .text(0, 0, this.hasBest ? `Best ${records.best.toLocaleString('en-US')}` : 'No run yet', {
        fontFamily: FONT,
        fontSize: '17px',
        fontStyle: '700',
        color: this.hasBest ? TEX.gold : TEX.ink2
      })
      .setOrigin(0, 0.5)
      .setDepth(2);

    // The frog's skins: one for each rank the device has ever reached, with the
    // ones not earned yet greyed under a lock. They are cosmetic: no skin changes
    // how the frog moves, bites or lasts.
    this.bestRank = records.rank;
    this.chosen = chosenSkin(this.bestRank);
    this.picked = SKINS.indexOf(this.chosen);
    // A winged morph on the lily pad gives the same gentle flutter it gives in
    // the swamp: its wings lift for a moment now and then and settle back. A
    // morph with physical accessories gives the same tiny swish, ripple or bob
    // on its own beat. A skin has neither, so it never starts a beat.
    this.wingStyle = wingStyleOf(this.chosen && this.chosen.pal);
    this.wingBeat = null;
    this.nextWingAt = (this.time.now || 0) + Phaser.Math.Between(1200, 2400);
    this.accStyle = accStyleOf(this.chosen && this.chosen.pal);
    this.accBeat = null;
    this.nextAccAt = (this.time.now || 0) + Phaser.Math.Between(1200, 2400);
    // The morph the tester's stepper stands on: the one the frog is wearing now
    // when it wears a morph, and the first of them when it does not.
    this.morphPick = this.chosen && this.chosen.morph
      ? Math.max(0, MORPHS.findIndex((m) => m.key === this.chosen.key))
      : 0;
    this.skinHead = this.add
      .text(0, 0, 'Your Frog', { fontFamily: FONT, fontSize: '11px', fontStyle: '700', color: TEX.ink3 })
      .setOrigin(0.5);
    this.swatchGfx = this.add.graphics().setDepth(1);
    this.skinHead = this.skinHead.setDepth(2);
    this.locks = SKINS.map(() =>
      this.add.image(0, 0, 'icon-lock').setDisplaySize(13, 13).setTint(PAL.ink3).setDepth(2).setVisible(false)
    );
    this.skinName = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(2);

    // The way in: one frog lime pill, with the day's swamp and the records
    // beside it.
    this.startIcon = this.add.image(0, 0, 'icon-play').setTint(PAL.inkGold).setDepth(4);
    this.start = this.add
      .text(0, 0, 'Start Hunting', { fontFamily: FONT, fontSize: '19px', fontStyle: '700', color: TEX.inkGold })
      .setOrigin(0, 0.5)
      .setDepth(4);
    // The morphs card is a quiet card in midnight bayou water, with the
    // palette and its name on the main line, and under it how many are owned
    // and whether the day's free morph is ready.
    this.morphCardIcon = this.add.image(0, 0, 'icon-palette').setTint(PAL.ink2).setDepth(2);
    this.morphCardText = this.add
      .text(0, 0, 'Morphs', { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0, 0.5)
      .setDepth(2);
    this.morphCardSub = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '600', color: TEX.ink2 })
      .setOrigin(0.5)
      .setDepth(2);
    this.recordsIcon = this.add.image(0, 0, 'icon-trophy').setTint(PAL.ink2).setDepth(2);
    this.records = this.add
      .text(0, 0, 'Records', { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0, 0.5)
      .setDepth(2);
    // A pill under the two cards: the last ten runs and how they have been going.
    this.historyIcon = this.add.image(0, 0, 'icon-history').setTint(PAL.ink2).setDepth(4);
    this.historyText = this.add
      .text(0, 0, 'History', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0, 0.5)
      .setDepth(4);

    // The how-to-play pill in the top-left corner: a small raised card over the
    // dark, clear enough to be found at a glance without pulling the eye.
    this.helpIcon = this.add.image(0, 0, 'icon-book-open').setTint(PAL.ink2).setDepth(4);
    this.helpText = this.add
      .text(0, 0, 'How to Play', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0, 0.5)
      .setDepth(4);

    // The settings pill in the top-right corner, the same quiet card as the
    // how-to-play pill: every setting the device keeps is one tap away.
    this.settingsIcon = this.add.image(0, 0, 'icon-settings').setTint(PAL.ink2).setDepth(4);
    this.settingsText = this.add
      .text(0, 0, 'Settings', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0, 0.5)
      .setDepth(4);

    // The ad that adds gems as the run begins: a dark card like the rest, with
    // a crisp gator gold border, gold diamond and light words, and a subtle
    // gold wash inside, so it is seen without competing with the start pill.
    this.adGemsIcon = this.add.image(0, 0, 'icon-gem').setTint(PAL.gold).setDepth(3);
    this.adGemsText = this.add
      .text(0, 0, `Watch Ad: ${START_GEMS} Bonus Gems`, {
        fontFamily: FONT,
        fontSize: '14px',
        fontStyle: '700',
        color: TEX.ink
      })
      .setOrigin(0, 0.5)
      .setDepth(3);
    // The "Bonus!" moment of the ad, said at the top of the screen.
    this.tip = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false);
    onRewardMoment(() => {
      this.say('Bonus!');
      sfx.chime();
    });

    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.layout(this.scale.gameSize);
    this.drawSwatches();
    // The day's free morph is read again as the day turns over, and whenever
    // the screen wakes: a morph unlocked after midnight belongs to the day
    // before, so the card must not keep saying what it said a moment ago.
    const refreshDaily = () => {
      if (!this.started) this.layout(this.scale.gameSize);
    };
    this.time.addEvent({ delay: 60000, loop: true, callback: refreshDaily });
    this.events.on('wake', refreshDaily);
    // The listener goes with the screen, so coming back to the title never
    // leaves one behind for every visit.
    this.events.once('shutdown', () => this.events.off('wake', refreshDaily));

    // A test level, to try a fight at a level without playing up to it: the level
    // picker behind two quick taps on the best card sets it. It is the tester's
    // own — it answers only in the preview build (preview.js), so the published
    // game always starts a plain run at level one, whatever a device has stored.
    // The picker's choice is kept on the device so the next preview opens at the
    // same level (picking 1 sets it back). A link can ask for it too, but the
    // preview serves the page from its own path and drops the query, so the
    // picker is the way in. The title says at the top which level is in force,
    // and a plain run — level 1 with the shop as it is — is untouched.
    this.preview = isPreview();
    const query = `${window.location.search || ''}&${window.location.hash || ''}`;
    const asked = this.preview ? /[?&#]level=(\d+)/.exec(query) : null;
    let kept = 0;
    let keptMax = false;
    try {
      kept = this.preview ? Number(localStorage.getItem('frog-swamp-test-level')) || 0 : 0;
      // A level kept from the picker is maxed unless the toggle was turned off.
      keptMax = localStorage.getItem('frog-swamp-test-maxed') !== '0';
    } catch {
      kept = 0;
      keptMax = true;
    }
    this.startLevel = asked
      ? Math.max(1, Math.min(1000, Number(asked[1]) || 1))
      : kept > 1
        ? Math.min(1000, Math.floor(kept))
        : 0;
    this.startMaxed = this.preview && (asked ? /[?&#]maxed=1/.test(query) : keptMax);
    this.picking = false;
    this.levelTapAt = 0;
    this.showTest();

    const go = (silent = false) => {
      if (this.started) return;
      this.started = true;
      if (!silent) sfx.tap();
      // A fresh run from the title: three lives, and the bullfrog back at level one.
      this.registry.set('lives', 3);
      this.registry.set('bossLevel', 1);
      this.registry.set('reviveUsed', false);
      this.registry.remove('score');
      this.registry.set('gems', BEGIN_GEMS);
      this.registry.remove('upgrades');
      // A fresh run teaches from the first lesson, if the lessons are still to be
      // learned at all.
      this.registry.remove('lesson');
      this.registry.remove('runTotals');
      // A run started with the lessons on is taught in the Open Bog for every
      // life while they are still being learned: the run remembers here that
      // it was started that way, and never changes it as it goes.
      this.registry.set('tutorialRun', tutorialOn());
      // The bullfrog's boons are the run's: a fresh run meets a bullfrog that
      // has learned none of them.
      this.registry.remove('bossBoons');
      this.registry.remove('daily');
      // A test level from the picker: the run begins there, with no lesson in
      // its way, every track of the shop bought when it is maxed, and a hundred
      // gems in the pouch so the firefly lure — or anything else — can be bought
      // at the pause screen if it is wanted. The lure is not lit for the run:
      // it drifts through the fight and gets in the way of it. A run that
      // begins at a test level is never taught, so it is dealt the place its
      // own chance gives it from the first life.
      if (this.startLevel > 1) {
        this.registry.set('bossLevel', this.startLevel);
        this.registry.set('lesson', -1);
        this.registry.set('tutorialRun', false);
        this.registry.set('gems', 100);
        if (this.startMaxed) {
          this.registry.set('upgrades', { reach: 5, return: 5, grab: 5, bite: 5, hop: 5, hide: 5, swift: 5 });
        }
      }
      this.scene.start('Swamp');
    };
    this.input.keyboard.on('keydown-SPACE', () => {
      if (!this.settingsOpen) go();
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      if (!this.settingsOpen) go();
    });
    // The settings card is put away by Escape, as its close button does.
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.settingsOpen) this.closeSettings();
    });
    // The ad that starts the run with a pouch of gems: watched once, then the
    // run begins straight away with the gems saved for it, like any bonus gems.
    const goGems = () => {
      if (this.started || this.rewarding || this.settingsOpen) return;
      this.rewarding = true;
      sfx.tap();
      this.drawAdGems();
      requestReward('startgems').then((won) => {
        this.rewarding = false;
        if (won && !this.started) addBonusGems(START_GEMS);
        if (this.started) return;
        if (won) go();
        else this.drawAdGems();
      });
    };
    this.input.keyboard.on('keydown-A', goGems);
    this.input.keyboard.on('keydown-H', () => {
      if (this.started || this.settingsOpen) return;
      this.started = true;
      sfx.tap();
      this.scene.start('Instructions', { from: 'Title' });
    });
    this.input.keyboard.on('keydown-M', () => {
      if (this.started || this.settingsOpen) return;
      this.started = true;
      sfx.tap();
      this.scene.start('Morphs');
    });
    this.input.keyboard.on('keydown-Y', () => {
      if (this.started || this.settingsOpen) return;
      this.started = true;
      sfx.tap();
      this.scene.start('History');
    });
    // A tap on a control does its one thing. Only the Start Game pill and the
    // Watch Ad pill begin a run: a tap anywhere else does nothing at all.
    this.input.on('pointerdown', (tap) => {
      // Everything on this screen is laid out inside the safe area, so a tap is
      // moved into that box before it is answered. The camera is shifted onto the
      // same box, so what is pressed is what was drawn there.
      const p = { x: tap.x - (this.sx || 0), y: tap.y - (this.sy || 0) };
      // The settings card is up: only its own rows, its close and a tap outside
      // it answer, so nothing behind it is ever started by mistake.
      if (this.settingsOpen) {
        this.onSettingsTap(p.x, p.y);
        return;
      }
      // The level picker is up: its own buttons answer, and nothing else does.
      if (this.picking) {
        this.onPick(p.x, p.y);
        return;
      }
      if (this.onHelp(p.x, p.y)) {
        this.started = true;
        sfx.tap();
        this.scene.start('Instructions', { from: 'Title' });
        return;
      }
      if (this.onSettings(p.x, p.y)) {
        sfx.tap();
        this.openSettings();
        return;
      }
      if (this.onMorphCard(p.x, p.y)) {
        this.started = true;
        sfx.tap();
        this.scene.start('Morphs');
        return;
      }
      if (this.onRecords(p.x, p.y)) {
        this.started = true;
        sfx.tap();
        this.scene.start('Records');
        return;
      }
      if (this.onHistory(p.x, p.y)) {
        this.started = true;
        sfx.tap();
        this.scene.start('History');
        return;
      }
      if (this.onAdGems(p.x, p.y)) {
        goGems();
        return;
      }
      // The Start Game pill begins the run: it is pushed in for a moment, and
      // the tap is heard at once, before the swamp opens.
      if (this.onStart(p.x, p.y)) {
        if (this.starting) return;
        this.starting = true;
        this.pressKind = 'start';
        this.drawButtons();
        sfx.tap();
        this.time.delayedCall(90, () => {
          this.starting = false;
          this.pressKind = null;
          go(true);
        });
        return;
      }
      const index = this.swatchAt(p.x, p.y);
      if (index >= 0) {
        const skin = SKINS[index];
        this.picked = index;
        // A skin the device has not earned is not worn: the picker says which
        // rank it waits for, and the frog keeps the skin it already has.
        if (skin.rank <= this.bestRank) {
          saveSkinKey(skin.key);
          this.chosen = skin;
          this.showHero(`${skin.prefix}frog-hero`);
          this.blinkUntil = 0;
          this.nextBlinkAt = (this.time.now || 0) + Phaser.Math.Between(3000, 6000);
          // The rank skins have no wings or physical add-ons: the lily pad's
          // flutter waits for the next morph it is asked to wear.
          this.wingStyle = wingStyleOf(skin.pal);
          this.wingBeat = null;
          this.nextWingAt = (this.time.now || 0) + Phaser.Math.Between(1200, 2400);
          this.accStyle = accStyleOf(skin.pal);
          this.accBeat = null;
          this.nextAccAt = (this.time.now || 0) + Phaser.Math.Between(1200, 2400);
          sfx.gem();
        } else {
          sfx.tap();
        }
        this.drawSwatches();
        return;
      }
      // The best card is also the way into the level picker, in the preview
      // only: two quick taps on it open it. A single tap does nothing at all,
      // since only the Start Game pill and the gems ad begin a run.
      if (this.onBest(p.x, p.y)) {
        if (!this.preview) return;
        const now = this.time.now;
        if (this.levelTapAt && now - this.levelTapAt < 420) {
          this.levelTapAt = 0;
          this.openLevelPicker();
          return;
        }
        this.levelTapAt = now;
      }
    });
  }

  // True when a point is on the Start Game pill.
  onStart(x, y) {
    const b = this.startBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  // True when a point is on the best card: two quick taps on it open the level
  // picker.
  onBest(x, y) {
    const b = this.bestBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  // The level picker: the levels to start a run at, and the shop bought whole,
  // so a fight at a level can be tried at once. Its choice is kept on the
  // device (picking 1 sets it back to a plain run) and the title says which one
  // is in force.
  openLevelPicker() {
    if (!this.preview || this.picking) return;
    this.picking = true;
    sfx.tap();
    const { width, height } = this.scale.gameSize;
    // The picker is laid out inside the safe area like the rest of the screen, and
    // its dim covers the whole panel, so no strip of the title shows at an edge.
    const box = safeBox(width, height);
    const w = box.w;
    const h = box.h;
    const k = Phaser.Math.Clamp(Math.min(w / 400, h / 700), 0.6, 1.1);
    const parts = [];
    const g = this.add.graphics().setDepth(20);
    g.fillStyle(PAL.bgDeep, 0.82);
    g.fillRect(this.fx || -box.x, this.fy || -box.y, width, height);
    const bw = Math.min(w - 32, 340 * k);
    const cols = 5;
    // The level grid's two rows, then the shop, the morph switch, the universe,
    // the level stepper, the morph stepper and the way out: eight rows in all.
    const rows = 2 + 6;
    const bh = (64 + rows * 44 + 30) * k;
    const bx = (w - bw) / 2;
    const by = (h - bh) / 2;
    g.fillStyle(PAL.panel, 0.97);
    g.fillRoundedRect(bx, by, bw, bh, 20);
    g.lineStyle(1.5, PAL.line, 0.45);
    g.strokeRoundedRect(bx, by, bw, bh, 20);
    parts.push(g);
    const text = (words, x, y, size, color) =>
      this.add
        .text(x, y, words, {
          fontFamily: FONT,
          fontSize: `${Math.round(size * k)}px`,
          fontStyle: '700',
          color
        })
        .setOrigin(0.5)
        .setDepth(21);
    parts.push(text('Start at Level', w / 2, by + 32 * k, 16, TEX.ink2));
    const levels = [1, 10, 20, 30, 50, 75, 100, 125, 150, 200];
    const boxes = [];
    const pw = (bw - 20 * k - (cols - 1) * 8 * k) / cols;
    const ph = 34 * k;
    const pill = (x, y, width, on) =>
      this.add
        .graphics()
        .setDepth(21)
        .fillStyle(on ? PAL.gold : PAL.panelHi, 0.95)
        .fillRoundedRect(x - width / 2, y - ph / 2, width, ph, ph / 2);
    levels.forEach((lv, i) => {
      const cx = bx + 10 * k + (i % cols) * (pw + 8 * k) + pw / 2;
      const cy = by + 70 * k + Math.floor(i / cols) * 44 * k;
      const on = this.startLevel <= 1 ? lv === 1 : lv === this.startLevel;
      parts.push(pill(cx, cy, pw, on));
      parts.push(text(String(lv), cx, cy, 14, on ? TEX.inkGold : TEX.ink));
      boxes.push({ kind: 'level', level: lv, x: cx, y: cy, w: pw, h: ph });
    });
    const my = by + 70 * k + 2 * 44 * k + 10 * k;
    const mw = bw - 20 * k;
    parts.push(pill(bx + bw / 2, my, mw, this.startMaxed));
    parts.push(text(`Shop Maxed: ${this.startMaxed ? 'On' : 'Off'}`, bx + bw / 2, my, 14, this.startMaxed ? TEX.inkGold : TEX.ink));
    boxes.push({ kind: 'maxed', x: bx + bw / 2, y: my, w: mw, h: ph });
    // The tester's morph switch, in the picker only (so the published game never
    // sees it): all of the hundred and fifty unlocked to try, or all locked again.
    const morphY = my + 44 * k;
    const morphOn = testMorphsOn();
    parts.push(pill(bx + bw / 2, morphY, mw, morphOn));
    parts.push(
      text(
        morphOn ? `All ${MORPHS.length} Morphs Unlocked` : `Unlock All ${MORPHS.length} Morphs`,
        bx + bw / 2,
        morphY,
        14,
        morphOn ? TEX.inkGold : TEX.ink
      )
    );
    boxes.push({ kind: 'morphs', x: bx + bw / 2, y: morphY, w: mw, h: ph });
    // The universe to deal: the random deal, then each place in turn, so a run
    // can be started in any universe and seen in it at once.
    const uniY = morphY + 44 * k;
    const uniKey = testUniverse();
    const uniName = uniKey ? (UNIVERSES.find((u) => u.key === uniKey) || {}).name : '';
    parts.push(pill(bx + bw / 2, uniY, mw, !!uniKey));
    parts.push(text(`Universe: ${uniName || 'Random'}`, bx + bw / 2, uniY, 14, uniKey ? TEX.inkGold : TEX.ink));
    boxes.push({ kind: 'universe', x: bx + bw / 2, y: uniY, w: mw, h: ph });
    // The stepper rows: a level to start at, from the first to the thousandth,
    // and a morph to unlock and wear, from the first to the last. Each has a
    // minus and a plus either side of its value, and the value itself takes the
    // choice: the level closes the picker with it kept, and the morph wears its
    // own on the title and in the run that follows.
    const stepW = 46 * k;
    const stepGap = 6 * k;
    const midW = mw - 2 * (stepW + stepGap);
    const stepRow = (y, words, minusKind, goKind, plusKind) => {
      const lx = bx + 10 * k + stepW / 2;
      const rx = bx + bw - 10 * k - stepW / 2;
      const cx = bx + bw / 2;
      parts.push(pill(lx, y, stepW, false));
      parts.push(pill(cx, y, midW, false));
      parts.push(pill(rx, y, stepW, false));
      const icon = (x, name) =>
        this.add.image(x, y, `icon-${name}`).setDisplaySize(18 * k, 18 * k).setTint(PAL.gold).setDepth(21);
      parts.push(icon(lx, 'minus'), icon(rx, 'plus'));
      const label = text(words, cx, y, 14, TEX.ink);
      // A long name shrinks to the room left between the two buttons, so no
      // word of it ever runs under either one.
      const room = midW - 10 * k;
      if (label.width > room) label.setFontSize(`${Math.max(9, Math.floor((14 * k * room) / label.width))}px`);
      parts.push(label);
      boxes.push({ kind: minusKind, x: lx, y, w: stepW, h: ph });
      boxes.push({ kind: goKind, x: cx, y, w: midW, h: ph });
      boxes.push({ kind: plusKind, x: rx, y, w: stepW, h: ph });
    };
    const levelY = uniY + 44 * k;
    stepRow(levelY, `Level ${this.pickerLevel()}`, 'level-', 'levelGo', 'level+');
    const morphStepY = levelY + 44 * k;
    const pick = MORPHS[this.morphPick] || MORPHS[0];
    stepRow(morphStepY, `${morphNumber(pick)} · ${pick.name}`, 'morph-', 'morphGo', 'morph+');
    const cw = 130 * k;
    const cy2 = morphStepY + 44 * k;
    parts.push(pill(bx + bw / 2, cy2, cw, false));
    parts.push(text('Close', bx + bw / 2, cy2, 14, TEX.ink));
    boxes.push({ kind: 'close', x: bx + bw / 2, y: cy2, w: cw, h: ph });
    this.pickParts = parts;
    this.pickBoxes = boxes;
  }

  onPick(x, y) {
    const hit = (this.pickBoxes || []).find((b) => Math.abs(x - b.x) <= b.w / 2 + 4 && Math.abs(y - b.y) <= b.h / 2 + 4);
    if (!hit) return;
    sfx.tap();
    if (hit.kind === 'close') {
      this.closeLevelPicker();
      this.showTest();
      return;
    }
    // The tester's own choices: the universe to deal, the morph to unlock and
    // wear. Each takes hold at the next run started.
    if (hit.kind === 'universe') {
      cycleTestUniverse();
      this.refreshPicker();
      return;
    }
    if (hit.kind === 'morph-') {
      this.morphPick = (this.morphPick - 1 + MORPHS.length) % MORPHS.length;
      this.refreshPicker();
      return;
    }
    if (hit.kind === 'morph+') {
      this.morphPick = (this.morphPick + 1) % MORPHS.length;
      this.refreshPicker();
      return;
    }
    if (hit.kind === 'morphGo') {
      // The morph is unlocked and worn: its frames are baked for the title's
      // frog and the run, then the title is drawn again with the frog in its
      // new colours and the next run begins wearing it.
      const m = MORPHS[this.morphPick];
      if (m) {
        ensureFrogFrames(this, m);
        unlockTestMorph(m.key);
        saveSkinKey(m.key);
      }
      this.closeLevelPicker();
      this.scene.restart();
      return;
    }
    if (hit.kind === 'level-') {
      this.setPickerLevel(this.pickerLevel() - 1);
      this.refreshPicker();
      return;
    }
    if (hit.kind === 'level+') {
      this.setPickerLevel(this.pickerLevel() + 1);
      this.refreshPicker();
      return;
    }
    if (hit.kind === 'levelGo') {
      this.saveTestLevel();
      this.closeLevelPicker();
      this.showTest();
      return;
    }
    if (hit.kind === 'maxed') this.startMaxed = !this.startMaxed;
    else if (hit.kind === 'morphs') toggleTestMorphs();
    else {
      this.startLevel = hit.level;
      // A level picked from the picker starts the run with the shop maxed —
      // every jewel purchase bought — and the toggle can turn it off after.
      this.startMaxed = hit.level > 1;
    }
    this.saveTestLevel();
    if (hit.kind === 'maxed' || hit.kind === 'morphs') {
      // The toggles keep the picker up, so their labels read their new state at
      // once.
      this.refreshPicker();
      return;
    }
    this.closeLevelPicker();
    this.showTest();
  }

  // The level the picker shows: the run starts at the first while none is set.
  pickerLevel() {
    return this.startLevel > 1 ? this.startLevel : 1;
  }

  // Step the picker's level to another one a run can start at, and keep it on
  // the device as the level grid does. Any level above the first starts with
  // the shop maxed, and the first is a plain run.
  setPickerLevel(level) {
    const lv = Math.max(1, Math.min(1000, Math.floor(Number(level)) || 1));
    this.startLevel = lv > 1 ? lv : 0;
    this.startMaxed = lv > 1;
    this.saveTestLevel();
  }

  // Keep the picker's level and shop on the device, so the next preview opens
  // at the same level: the first level is a plain run, and clears what was kept.
  saveTestLevel() {
    try {
      if (this.startLevel > 1) localStorage.setItem('frog-swamp-test-level', String(this.startLevel));
      else localStorage.removeItem('frog-swamp-test-level');
      if (this.startMaxed) localStorage.setItem('frog-swamp-test-maxed', '1');
      else localStorage.setItem('frog-swamp-test-maxed', '0');
    } catch {
      // Storage is unavailable: the choice holds for this visit only.
    }
  }

  // The picker is drawn again with its new choice, kept up in the same place,
  // so whatever changed is read at once and the rows answer again.
  refreshPicker() {
    this.closeLevelPicker();
    this.openLevelPicker();
  }

  closeLevelPicker() {
    this.picking = false;
    this.pickBoxes = null;
    for (const part of this.pickParts || []) part.destroy();
    this.pickParts = null;
  }

  // The test level, said quietly at the top of the title while one is asked
  // for: it is empty for a plain run.
  showTest() {
    if (this.preview && this.startLevel > 1) {
      this.tip
        .setText(`Starting at Level ${this.startLevel}${this.startMaxed ? ' · Shop Maxed' : ''} · 100 gems`)
        .setVisible(true)
        .setAlpha(1);
    } else if (this.tip.text && this.tip.text.startsWith('Starting at Level')) {
      this.tip.setVisible(false).setAlpha(0);
    }
  }

  update() {
    const now = this.time.now || 0;
    const t = now / 1000;
    // The mist drifts across the lower water, the water shimmers, the fireflies
    // float in two depths behind the title, the ripples spread from the pad and
    // the alligator keeps its own long watch: the screen is never quite still
    // while it is looked at.
    this.drawMist(t);
    this.drawFireflies(t);
    this.drawRipples(now);
    this.drawEyes(now);
    // The frog floats gently over its pad, breathing slowly where it sits: it
    // swells a little wider and flatter on the inhale, its throat pulses faintly
    // under the front chin, and now and then it closes its eyes for a moment.
    if (this.frogY !== undefined) {
      this.frog.y = this.frogY - 5 * this.bob;
      const inhale = 0.5 + 0.5 * Math.sin(t * 2.2);
      const swell = 0.025 * inhale;
      const s = this.frogBaseScale || 1;
      this.frog.setScale(s * (1 + swell), s * (1 - swell));
      this.pulseThroat(inhale);
      this.blinkFrog(now);
    }
  }

  // The faint throat pulse of the breathing frog, tucked between the eyes and
  // behind the snout tip, in the colours of the skin or morph it is wearing.
  pulseThroat(inhale) {
    const g = this.throatGfx;
    if (!g) return;
    g.clear();
    if (!this.chosen) return;
    const unit = (FROG_HERO_FRAME / 100) * (this.frogBaseScale || 0);
    drawThroatPulse(g, this.chosen.pal, this.frog.x, this.frog.y, -Math.PI / 2, unit, inhale);
  }

  // Shows one of the hero frames on the lily pad: its open eyes, a blink or its
  // wings lifted mid-beat, swapping the texture only when the frame really changes.
  showHero(key) {
    if (!key || key === this.heroKey || !this.textures.exists(key)) return;
    this.heroKey = key;
    this.frog.setTexture(key);
  }

  // A blink every three to six seconds, and on a winged morph a gentle flutter
  // now and then: the hero's closed-eye frame for a moment, or the wings lifted
  // a few degrees on their lily pad, then back to the open-eyed rest frame.
  blinkFrog(now) {
    const pre = (this.chosen && this.chosen.prefix) || '';
    const openKey = `${pre}frog-hero`;
    const blinkKey = `${pre}frog-hero-blink`;
    if (this.blinkUntil && now >= this.blinkUntil) this.blinkUntil = 0;
    if (!this.blinkUntil && now >= this.nextBlinkAt) {
      this.nextBlinkAt = now + Phaser.Math.Between(3000, 6000);
      if (this.textures.exists(blinkKey)) this.blinkUntil = now + 130;
    }
    if (this.blinkUntil) {
      this.showHero(blinkKey);
      return;
    }
    if (this.wingStyle) {
      if (this.wingBeat && now >= this.wingBeat.end) this.wingBeat = null;
      if (!this.wingBeat && now >= this.nextWingAt) {
        this.wingBeat = newWingBeat(this.wingStyle, now);
        this.nextWingAt = now + wingGap(this.wingStyle);
      }
      const state = wingStateAt(this.wingBeat, now);
      const wingKey = state ? `${pre}frog-hero-wing-${state}` : '';
      if (wingKey && this.textures.exists(wingKey)) {
        this.showHero(wingKey);
        return;
      }
    }
    if (this.accStyle) {
      if (this.accBeat && now >= this.accBeat.end) this.accBeat = null;
      if (!this.accBeat && now >= this.nextAccAt) {
        this.accBeat = newAccBeat(this.accStyle, now);
        this.nextAccAt = now + accGap(this.accStyle);
      }
      const state = accStateAt(this.accBeat, now);
      const accKey = state ? `${pre}frog-hero-acc-${state}` : '';
      if (accKey && this.textures.exists(accKey)) {
        this.showHero(accKey);
        return;
      }
    }
    this.showHero(openKey);
  }

  // Slow horizontal wisps of teal mist and faint shimmer lines in the lower
  // half of the bayou: mist at 6-10% alpha and shimmer at 5-8%, each on its own
  // lazy drift and dimming, so the water breathes without touching a word.
  drawMist(t) {
    const g = this.mistGfx;
    if (!g) return;
    g.clear();
    const { w, h } = this;
    for (let i = 0; i < 4; i++) {
      const x = w * (0.12 + 0.26 * i + 0.05 * Math.sin(t * 0.17 + i * 1.9));
      const y = h * (0.58 + 0.1 * i);
      const light = 0.5 + 0.5 * Math.sin(t * 0.45 + i * 1.7);
      const power = 0.06 + 0.04 * light;
      const rx = w * (0.16 + 0.03 * i);
      const ry = 10 + 3 * (i % 3);
      // Three nested ellipses make one soft wisp: their alphas add up to the
      // wisp's own power at its centre and fade to nothing at its ends.
      g.fillStyle(PAL.line, power * 0.2);
      g.fillEllipse(x, y, rx * 2, ry * 2);
      g.fillStyle(PAL.line, power * 0.34);
      g.fillEllipse(x, y, rx * 1.3, ry * 1.3);
      g.fillStyle(PAL.line, power * 0.46);
      g.fillEllipse(x, y, rx * 0.72, ry * 0.72);
    }
    for (let i = 0; i < 5; i++) {
      const y = h * (0.64 + 0.07 * i);
      const sway = Math.sin(t * 0.3 + i * 1.3) * w * 0.04;
      const length = w * (0.14 + 0.04 * (i % 3));
      const x = w * (0.1 + 0.2 * i) + sway;
      const alpha = 0.05 + 0.03 * (0.5 + 0.5 * Math.sin(t * 0.55 + i * 2.1));
      g.lineStyle(1, PAL.lineHi, alpha);
      g.lineBetween(x, y, x + length, y);
    }
  }

  // Sixteen fireflies drift lazily over the dark behind the title, in two
  // depths: eight far ones, larger and dimmer on their own layer, and eight
  // near ones over them. Gold and frog lime take turns, each with a soft outer
  // halo and its own slow pulse, small enough never to pull the eye from the
  // frog.
  drawFireflies(t) {
    const near = this.flyGfx;
    if (!near) return;
    const far = this.farFlyGfx;
    if (far) far.clear();
    near.clear();
    const { w, h } = this;
    for (let i = 0; i < 16; i++) {
      const isFar = i % 2 === 1 && far;
      const g = isFar ? far : near;
      const lane = Math.floor(i / 2);
      const speed = 0.09 + 0.013 * lane;
      const a = t * speed + i * 1.37;
      const x = w * (0.5 + 0.44 * Math.sin(a * 0.7 + i * 2.1));
      const y = h * (
        isFar
          ? 0.24 + 0.2 * (0.5 + 0.5 * Math.sin(a * 0.45 + i))
          : 0.3 + 0.27 * Math.sin(a * 0.6 + i * 1.3)
      );
      const light = 0.5 + 0.5 * Math.sin(t * (isFar ? 0.75 : 1.15) + i * 2.3);
      const col = i % 4 < 2 ? PAL.gold : PAL.mint;
      const haloR = isFar ? 8 + 3 * light : 5 + 2 * light;
      const haloA = isFar ? 0.03 + 0.04 * light : 0.05 + 0.07 * light;
      // A soft outer halo in two steps, then the speck itself.
      g.fillStyle(col, haloA * 0.4);
      g.fillCircle(x, y, haloR);
      g.fillStyle(col, haloA * 0.9);
      g.fillCircle(x, y, haloR * 0.5);
      g.fillStyle(col, 0.18 + 0.36 * light);
      g.fillCircle(x, y, isFar ? 1.4 + 0.5 * light : 1.2 + 0.6 * light);
    }
  }

  // Two slow water-ripple rings spread from the lily pad and fade from a
  // quarter alpha to nothing, so the water around the pad is never flat.
  drawRipples(now) {
    const g = this.rippleGfx;
    if (!g) return;
    g.clear();
    const pad = this.pad;
    if (!pad) return;
    const period = 4400;
    for (let i = 0; i < 2; i++) {
      const phase = ((now + (i * period) / 2) % period) / period;
      const grow = 1 + phase * 0.75;
      g.lineStyle(Math.max(1, 2 - phase), PAL.lineHi, 0.25 * (1 - phase));
      g.strokeEllipse(pad.x, pad.y, pad.w * grow, pad.h * grow);
    }
  }

  // The alligator's watch: every twelve to eighteen seconds a tiny pair of
  // faint gator gold eyes fades in low at one side of the swamp, blinks once in
  // the dark water behind the mist and fades away again.
  drawEyes(now) {
    if (!this.eyes && now >= this.nextEyesAt) this.startEyes(now);
    const g = this.eyesGfx;
    if (!g) return;
    g.clear();
    const e = this.eyes;
    if (!e || e.a <= 0.005) return;
    const alpha = e.a * 0.35 * e.blink;
    for (const side of [-1, 1]) {
      const x = e.x + side * e.gap;
      const y = e.y;
      // A dim glint around each eye, the gold of the eye, and the dark slit
      // of its pupil over it.
      g.fillStyle(PAL.gold, alpha * 0.16);
      g.fillCircle(x, y, e.gap * 0.9);
      g.fillStyle(PAL.gold, alpha);
      g.fillEllipse(x, y, e.gap * 1.4, e.gap * 0.9);
      g.fillStyle(PAL.bgDeep, Math.min(1, alpha * 2.6));
      g.fillEllipse(x, y, e.gap * 0.34, e.gap * 0.74);
    }
  }

  startEyes(now) {
    this.nextEyesAt = now + Phaser.Math.Between(12000, 18000);
    const { w, h } = this;
    const side = Math.random() < 0.5 ? 0 : 1;
    const e = {
      a: 0,
      blink: 1,
      x: w * (side ? 0.86 : 0.14),
      y: h * (0.6 + Math.random() * 0.12),
      gap: Math.max(6, Math.min(w, h) * 0.016)
    };
    this.eyes = e;
    const gone = () => {
      if (this.eyes === e) this.eyes = null;
    };
    this.tweens.add({
      targets: e,
      a: 1,
      duration: 900,
      ease: 'Sine.easeOut',
      onComplete: () => {
        if (this.eyes !== e) return;
        // One blink: the eyes close and open in a heartbeat.
        this.tweens.add({
          targets: e,
          blink: 0.06,
          duration: 90,
          yoyo: true,
          onComplete: () => {
            if (this.eyes !== e) return;
            this.tweens.add({
              targets: e,
              a: 0,
              delay: 650,
              duration: 1100,
              ease: 'Sine.easeIn',
              onComplete: gone
            });
          }
        });
      }
    });
  }

  // True when a point is on the how-to-play pill in the corner.
  onHelp(x, y) {
    const b = this.helpBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  // True when a point is on the settings pill in the other corner.
  onSettings(x, y) {
    const b = this.settingsBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  // True when a point is on the morphs card beside the records.
  onMorphCard(x, y) {
    const b = this.morphCardBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  // True when a point is on the records card.
  onRecords(x, y) {
    const b = this.recordsBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  // True when a point is on the history pill under the two cards.
  onHistory(x, y) {
    const b = this.historyBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  // True when a point is on the start-with-gems ad pill under the gold one.
  onAdGems(x, y) {
    const b = this.adGemsBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  // The "Bonus!" moment of an ad, flashed at the top of the screen.
  say(words) {
    if (this.started) return;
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

  // The settings card: a dimmed scrim over the whole panel and one midnight
  // bayou card in the middle of the safe area, a row for each setting the
  // device keeps. Every row is a quiet pill with its name and where it stands,
  // so a tap anywhere on it turns the setting to its other side at once.
  openSettings() {
    if (this.settingsOpen) return;
    this.settingsOpen = true;
    this.buildSettings();
  }

  closeSettings() {
    if (!this.settingsOpen) return;
    this.settingsOpen = false;
    this.settingsBoxes = null;
    this.settingsPanel = null;
    this.settingsClose = null;
    for (const part of this.settingsParts || []) part.destroy();
    this.settingsParts = null;
  }

  // The rows the card shows: sound, haptics where the device plays them, the
  // guided first run's lessons, and the HUD's readings. Each is read from the
  // device's own setting, so the card never says anything the game does not do.
  settingsRows() {
    const rows = [{ key: 'sound', label: 'Sound', value: isMuted() ? 'Off' : 'On', on: !isMuted() }];
    if (isTouch() && hapticsSupported()) {
      rows.push({ key: 'haptics', label: 'Haptics', value: hapticsOn() ? 'On' : 'Off', on: hapticsOn() });
    }
    rows.push({ key: 'tutorial', label: 'Tutorial', value: tutorialOn() ? 'On' : 'Off', on: tutorialOn() });
    rows.push({ key: 'hud', label: 'HUD Display', value: barsOnly() ? 'Minimal' : 'Full', on: !barsOnly() });
    return rows;
  }

  // The card itself: its scrim over the whole panel, its midnight bayou water
  // panel with a crisp splash cyan border and its round close button, and one
  // quiet row for each setting, its name on the left and its state on the
  // right. Everything of it is drawn on layers of its own, so it is made and
  // destroyed whole.
  buildSettings() {
    for (const part of this.settingsParts || []) part.destroy();
    const parts = [];
    this.settingsParts = parts;
    const boxes = [];
    this.settingsBoxes = boxes;
    const w = this.w;
    const h = this.h;
    const k = Phaser.Math.Clamp(Math.min(w / 400, h / 700), 0.8, 1.1);
    const rows = this.settingsRows();
    const rowH = Math.round(44 * k);
    const gap = Math.round(10 * k);
    const bw = Math.min(w - 36, 340 * k);
    const bh = Math.round(66 * k) + rows.length * (rowH + gap);
    const bx = (w - bw) / 2;
    const by = Math.max(10, (h - bh) / 2);
    this.settingsPanel = { x: bx, y: by, w: bw, h: bh };
    const g = this.add.graphics().setDepth(20);
    // The scrim dims the whole panel, over everything the title says, so the
    // card holds the eye and everything behind it is out of reach.
    g.fillStyle(PAL.bgDeep, 0.78);
    g.fillRect(this.fx || 0, this.fy || 0, this.fw || w, this.fh || h);
    // The panel: midnight bayou water, round, with a crisp splash cyan rim.
    g.fillStyle(PAL.panel, 0.98);
    g.fillRoundedRect(bx, by, bw, bh, 20);
    g.lineStyle(1.8, PAL.lineHi, 0.9);
    g.strokeRoundedRect(bx, by, bw, bh, 20);
    parts.push(g);
    const word = (words, x, y, size, color) =>
      this.add
        .text(x, y, words, {
          fontFamily: FONT,
          fontSize: `${Math.round(size * k)}px`,
          fontStyle: '700',
          color
        })
        .setDepth(21);
    parts.push(word('Settings', w / 2, by + 30 * k, 18, TEX.gold).setOrigin(0.5));
    // The close button: a small round button in the card's top-right corner,
    // with a cross symbol on it, so the card is also put away by a tap.
    const cr = Math.round(15 * k);
    const close = { x: bx + bw - 12 * k - cr, y: by + 30 * k, r: cr };
    this.settingsClose = close;
    g.fillStyle(PAL.panelHi, 0.95);
    g.fillCircle(close.x, close.y, cr);
    g.lineStyle(1.5, PAL.lineHi, 0.75);
    g.strokeCircle(close.x, close.y, cr);
    parts.push(
      this.add.image(close.x, close.y, 'icon-x').setDisplaySize(cr * 1.1, cr * 1.1).setTint(PAL.ink).setDepth(22)
    );
    let y = by + 58 * k;
    for (const row of rows) {
      const box = { x: bx + 14 * k, y, w: bw - 28 * k, h: rowH };
      g.fillStyle(PAL.panelLo, 0.95);
      g.fillRoundedRect(box.x, box.y, box.w, box.h, rowH / 2);
      g.lineStyle(1.5, PAL.line, row.on ? 0.55 : 0.35);
      g.strokeRoundedRect(box.x, box.y, box.w, box.h, rowH / 2);
      parts.push(word(row.label, box.x + 16 * k, box.y + rowH / 2, 14, TEX.ink).setOrigin(0, 0.5));
      parts.push(
        word(row.value, box.x + box.w - 16 * k, box.y + rowH / 2, 14, row.on ? TEX.ink : TEX.ink2).setOrigin(1, 0.5)
      );
      boxes.push({ key: row.key, x: box.x, y: box.y, w: box.w, h: box.h });
      y += rowH + gap;
    }
  }

  // A tap on the settings card: its close button or a tap outside the card
  // puts it away, and a tap anywhere on a row turns that setting.
  onSettingsTap(x, y) {
    const c = this.settingsClose;
    if (c && Math.hypot(x - c.x, y - c.y) < c.r + 8) {
      sfx.tap();
      this.closeSettings();
      return;
    }
    const row = (this.settingsBoxes || []).find(
      (b) => x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 4 && y < b.y + b.h + 4
    );
    if (row) {
      this.toggleSetting(row.key);
      return;
    }
    const p = this.settingsPanel;
    if (!p || x < p.x || x > p.x + p.w || y < p.y || y > p.y + p.h) {
      sfx.tap();
      this.closeSettings();
    }
  }

  // One setting turned to its other side, kept on the device as it always was:
  // sound hushed or heard, haptics felt or not, the lessons taught or done,
  // and the HUD all its readings or only the bars. The card is drawn again at
  // once, so it always says where the setting stands.
  toggleSetting(key) {
    if (key === 'sound') {
      const muted = isMuted();
      // Turning the sound off is answered before it hushes, and turning it
      // back on is heard at once.
      if (!muted) sfx.tap();
      setMuted(!muted);
      if (muted) sfx.tap();
    } else if (key === 'haptics') {
      sfx.tap();
      setHapticsOn(!hapticsOn());
      // A tick is felt the moment they are turned on, so the switch answers
      // in the hand as well as on the screen.
      if (hapticsOn()) haptic('tick');
    } else if (key === 'tutorial') {
      sfx.tap();
      setTutorial(!tutorialOn());
    } else if (key === 'hud') {
      sfx.tap();
      setBarsOnly(!barsOnly());
    }
    this.buildSettings();
  }

  // The skin under a point, or -1 when the point falls between the swatches.
  swatchAt(x, y) {
    if (!this.swatchXs) return -1;
    return this.swatchXs.findIndex((sx) => Math.hypot(x - sx, y - this.swatchY) < this.swatchR + 12);
  }

  // The whole screen: a single column on a tall panel, two columns on a wide
  // one. Every part is measured from a slot, so no part can reach another.
  layout({ width: pw, height: ph }) {
    // The backdrop fills the whole panel, so the title's dark green reaches the
    // island and the home indicator; the words, the cards and the pills keep
    // inside the safe area, which the camera is shifted onto.
    const box = safeBox(pw, ph);
    fitCamera(this.cameras.main, pw, ph);
    offsetCamera(this.cameras.main, box.x, box.y);
    this.sx = box.x;
    this.sy = box.y;
    this.fx = -box.x;
    this.fy = -box.y;
    this.fw = pw;
    this.fh = ph;
    const w = box.w;
    const h = box.h;
    this.w = w;
    this.h = h;
    if (w > h * 1.06) this.layoutWide(w, h);
    else this.layoutColumn(w, h);
    // The backdrop is drawn once the frog has its place, so its soft teal glow
    // can sit right behind the emblem.
    this.drawBackdrop();
    this.drawHero();
    this.drawBest();
    this.drawCards();
    this.drawButtons();
    this.drawSwatches();
    this.drawHelp();
    this.drawSettings();
    this.drawAdGems();
    this.drawHistory();
    // The tip sits under the corner pills, so it never covers the ways into the
    // how-to or the settings.
    this.tip.setPosition(w / 2, 64);
    // The settings card is laid out again for the new shape of the panel, so it
    // stays in the middle of the safe area and never overflows it.
    if (this.settingsOpen) this.buildSettings();
  }

  // A tall (or nearly square) panel: one column down the middle.
  layoutColumn(w, h) {
    const pad = 16;
    const top = 60;
    const bot = 14;
    const avail = h - top - bot;
    const parts = [
      ['hero', 164, 2],
      ['title', 48, 0],
      ['tag', 40, 8],
      ['best', 38, 10],
      ['skinHead', 14, 2],
      ['swatches', 40, 2],
      ['skinName', 16, 18],
      ['start', 56, 14],
      ['adGems', 42, 12],
      ['pair', 54, 12],
      ['history', 54, 0]
    ];
    const need = parts.reduce((n, p) => n + p[1] + p[2], 0);
    // The column is kept a readable size on a short screen, and only shrinks
    // further when it truly has to. Anything below the panel's foot is not drawn.
    const k = Phaser.Math.Clamp(avail / need, 0.5, 1);
    const total = need * k;
    let y = top + Math.max(0, (avail - total) / 2);
    const slot = {};
    for (const [key, hgt, gap] of parts) {
      slot[key] = { top: y, mid: y + (hgt * k) / 2, h: hgt * k };
      y += (hgt + gap) * k;
    }
    this.placeHelp(pad, pad, k);
    this.placeSettings(w - pad, pad, k);
    this.placeHero(w / 2, slot.hero, k);
    this.placeTitle(w / 2, slot.title, slot.tag, k, w - pad * 2);
    this.placeBest(w / 2, slot.best, k, w - pad * 2);
    this.placeSkins(w / 2, slot.skinHead, slot.swatches, slot.skinName, k, w - pad * 2);
    this.placeStart(w / 2, slot.start, k, w - pad * 2);
    this.placeAdGems(w / 2, slot.adGems, k, w - pad * 2);
    this.placePair(w / 2, slot.pair, k, w - pad * 2);
    this.placeHistory(w / 2, slot.history, k, w - pad * 2);
  }

  // A wide panel (a tablet or a phone on its side): the frog and the name on
  // the left, everything to choose on the right, so both columns have room.
  layoutWide(w, h) {
    const pad = 20;
    const gap = 26;
    const colW = Math.min((w - gap) / 2, 340);
    const leftX = w / 2 - colW / 2 - gap / 2;
    const rightX = w / 2 + colW / 2 + gap / 2;
    this.placeHelp(pad, pad, 0.9);
    this.placeSettings(w - pad, pad, 0.9);
    const startY = this.helpBox.y + this.helpBox.h + 12;
    const avail = h - startY - pad;

    // Left column: the frog, the name, the tagline and the best run.
    const leftParts = [
      ['hero', 170, 4],
      ['title', 46, 0],
      ['tag', 42, 10],
      ['best', 38, 0]
    ];
    const lNeed = leftParts.reduce((n, p) => n + p[1] + p[2], 0);
    const lk = Phaser.Math.Clamp(avail / lNeed, 0.5, 1);
    let y = startY + Math.max(0, (avail - lNeed * lk) / 2);
    const ls = {};
    for (const [key, hgt, g] of leftParts) {
      ls[key] = { top: y, mid: y + (hgt * lk) / 2, h: hgt * lk };
      y += (hgt + g) * lk;
    }
    this.placeHero(leftX, ls.hero, lk);
    this.placeTitle(leftX, ls.title, ls.tag, lk, colW);
    this.placeBest(leftX, ls.best, lk, colW);

    // Right column: the skins, the way in, the pair and the history.
    const rightParts = [
      ['skinHead', 14, 2],
      ['swatches', 40, 2],
      ['skinName', 16, 16],
      ['start', 56, 14],
      ['adGems', 42, 12],
      ['pair', 54, 12],
      ['history', 54, 0]
    ];
    const rNeed = rightParts.reduce((n, p) => n + p[1] + p[2], 0);
    const rk = Phaser.Math.Clamp(avail / rNeed, 0.5, 1);
    y = startY + Math.max(0, (avail - rNeed * rk) / 2);
    const rs = {};
    for (const [key, hgt, g] of rightParts) {
      rs[key] = { top: y, mid: y + (hgt * rk) / 2, h: hgt * rk };
      y += (hgt + g) * rk;
    }
    this.placeSkins(rightX, rs.skinHead, rs.swatches, rs.skinName, rk, colW);
    this.placeStart(rightX, rs.start, rk, colW);
    this.placeAdGems(rightX, rs.adGems, rk, colW);
    this.placePair(rightX, rs.pair, rk, colW);
    this.placeHistory(rightX, rs.history, rk, colW);
  }

  // The frog on its lily pad, inside a soft gold halo.
  placeHero(cx, s) {
    this.frogY = s.mid;
    this.frogBaseScale = (s.h * 0.98) / FROG_HERO_FRAME;
    this.frog.setPosition(cx, s.mid).setScale(this.frogBaseScale);
    this.halo = { x: cx, y: s.mid - s.h * 0.02, r: s.h * 0.47 };
    this.pad = { x: cx, y: s.mid + s.h * 0.28, w: s.h * 0.82, h: s.h * 0.2 };
  }

  // The name and the one line under it, both fitted to the column, with the
  // warm highlight set a hair above the name.
  placeTitle(cx, sTitle, sTag, k, maxW) {
    let size = Math.max(26, Math.round(44 * k));
    this.title.setFontSize(`${size}px`);
    if (this.title.width > maxW - 12) {
      size = Math.max(22, Math.floor((size * (maxW - 12)) / this.title.width));
      this.title.setFontSize(`${size}px`);
    }
    this.title.setPosition(cx, sTitle.mid);
    this.titleLight
      .setPosition(cx, sTitle.mid - Math.max(1, size * 0.045))
      .setFontSize(`${size}px`);
    this.tag
      .setPosition(cx, sTag.mid)
      .setFontSize(`${Math.max(13, Math.round(15 * k))}px`)
      .setWordWrapWidth(Math.min(maxW, 320));
  }

  placeBest(cx, s, k, maxW) {
    this.best.setFontSize(`${Math.max(14, Math.round(17 * k))}px`);
    const badge = 18 * k;
    // The rank's badge is only stood beside the best when there is a best: with
    // none yet the words alone are centred in the chip.
    const badgeW = this.hasBest ? badge + 8 * k : 0;
    const w = Math.min(maxW, Math.max(this.best.width + badgeW + 46 * k, 168));
    const h = s.h;
    this.bestBox = { x: cx - w / 2, y: s.top, w, h };
    const group = badgeW + this.best.width;
    const x0 = cx - group / 2;
    this.bestBadge.setPosition(x0 + badge / 2, s.mid).setDisplaySize(badge, badge);
    this.best.setPosition(x0 + badgeW, s.mid);
  }

  placeSkins(cx, sHead, sRow, sName, k, maxW) {
    this.skinHead.setPosition(cx, sHead.mid).setFontSize(`${Math.max(11, Math.round(11 * k))}px`).setLetterSpacing(1.8);
    this.swatchR = Math.max(12, 15 * k);
    this.swatchY = sRow.mid;
    const step = Math.min(50 * k, (maxW - 24) / SKINS.length);
    this.swatchXs = SKINS.map((_, i) => cx + (i - (SKINS.length - 1) / 2) * step);
    this.skinName.setPosition(cx, sName.mid).setFontSize(`${Math.max(11, Math.round(12 * k))}px`).setLetterSpacing(1);
  }

  placeStart(cx, s, k, maxW) {
    const w = Math.min(maxW, 296 * k);
    this.startBox = { x: cx - w / 2, y: s.top, w, h: s.h };
    this.start.setFontSize(`${Math.max(16, Math.round(19 * k))}px`);
    const icon = s.h * 0.36;
    const group = icon + 10 * k + this.start.width;
    const x0 = cx - group / 2;
    this.startIcon.setPosition(x0 + icon / 2, s.mid).setDisplaySize(icon, icon);
    this.start.setPosition(x0 + icon + 10 * k, s.mid);
  }

  // The start-with-gems ad pill under the gold one: the gem symbol and its
  // words centred together, and while it waits for the ad the words say
  // "Bonus!" in the same pill, lit gold, so nothing of the offer is left behind.
  placeAdGems(cx, s, k, maxW) {
    this.adGemsSlot = { cx, s, k, maxW };
    const offer = `Watch Ad: ${START_GEMS} Bonus Gems`;
    const label = this.rewarding ? 'Bonus!' : offer;
    const icon = s.h * 0.42;
    // The offer's own words set the pill's width, so the pill holds its place
    // when its words become the bonus, and nothing jumps under the thumb.
    this.adGemsText.setFontSize(`${Math.max(12, Math.round(14 * k))}px`).setText(offer);
    const room = maxW - icon - 8 * k - 30 * k;
    if (room > 0 && this.adGemsText.width > room) {
      const size = parseFloat(this.adGemsText.style.fontSize) || 13;
      this.adGemsText.setFontSize(`${Math.max(10, Math.floor((size * room) / this.adGemsText.width))}px`);
    }
    const size = this.adGemsText.style.fontSize;
    const w = Math.min(maxW, Math.max(icon + 8 * k + this.adGemsText.width + 44 * k, 210 * k));
    this.adGemsBox = { x: cx - w / 2, y: s.top, w, h: s.h };
    this.adGemsText.setText(label).setFontSize(size);
    const group = icon + 8 * k + this.adGemsText.width;
    const x0 = cx - group / 2;
    this.adGemsIcon.setVisible(true).setDisplaySize(icon, icon).setPosition(x0 + icon / 2, s.mid);
    this.adGemsText.setOrigin(0, 0.5).setPosition(x0 + icon + 8 * k, s.mid);
  }

  // The two rounded cards beside each other under the gold pill: the morphs
  // and the records, each with its symbol, so both are found at a glance. The
  // morphs card also says how many are owned and, while the day's free morph
  // waits, that it is ready.
  placePair(cx, s, k, maxW) {
    const gap = 12 * k;
    const w = Math.min((maxW - gap) / 2, 186 * k);
    const h = s.h;
    this.morphCardBox = { x: cx - gap / 2 - w, y: s.top, w, h };
    this.recordsBox = { x: cx + gap / 2, y: s.top, w, h };
    const iconS = Math.max(17, 20 * k);
    const nameSize = `${Math.max(13, Math.round(15 * k))}px`;
    const subSize = `${Math.max(11, Math.round(12 * k))}px`;
    // The morphs: its palette symbol and name on one line, with the count of
    // what is owned and whether the day's free morph is ready under it.
    const m = this.morphCardBox;
    const offer = dailyOffer();
    const count = unlockedCount();
    const all = count >= MORPHS.length;
    const sub = offer
      ? `${count} / ${MORPHS.length} · Free Morph Ready`
      : all
        ? `${count} / ${MORPHS.length} · All Unlocked`
        : `${count} / ${MORPHS.length}`;
    this.morphCardText.setFontSize(nameSize).setLetterSpacing(0.2);
    const mw = iconS + 6 * k + this.morphCardText.width;
    const mx0 = m.x + m.w / 2 - mw / 2;
    this.morphCardIcon
      .setPosition(mx0 + iconS / 2, m.y + h * 0.36)
      .setDisplaySize(iconS, iconS)
      .setTint(offer ? PAL.goldHi : PAL.ink2);
    this.morphCardText.setPosition(mx0 + iconS + 6 * k, m.y + h * 0.36).setOrigin(0, 0.5);
    // The words under it shrink to their own card, so a long line is never cut
    // off at its sides.
    this.morphCardSub.setPosition(m.x + m.w / 2, m.y + h * 0.74).setFontSize(subSize);
    this.morphCardSub.setText(sub).setColor(offer ? TEX.gold : TEX.ink2);
    const room = m.w - 16 * k;
    if (this.morphCardSub.width > room) {
      const size = parseFloat(this.morphCardSub.style.fontSize) || 12;
      this.morphCardSub.setFontSize(`${Math.max(9, Math.floor((size * room) / this.morphCardSub.width))}px`);
    }
    // The records: its symbol and name centred on the card.
    const rc = this.recordsBox;
    this.records.setFontSize(nameSize);
    const rw = iconS + 6 * k + this.records.width;
    const rx0 = rc.x + rc.w / 2 - rw / 2;
    this.recordsIcon.setPosition(rx0 + iconS / 2, rc.y + h / 2).setDisplaySize(iconS, iconS);
    this.records.setPosition(rx0 + iconS + 6 * k, rc.y + h / 2).setOrigin(0, 0.5);
  }

  // The history pill under the two cards, the same width and height as the
  // pair so Morphs, Records and History sit in one balanced grid.
  placeHistory(cx, s, k, maxW) {
    const h = s.h;
    const gap = 12 * k;
    const w = Math.min(maxW, 2 * Math.min((maxW - gap) / 2, 186 * k) + gap);
    this.historyText.setFontSize(`${Math.max(12, Math.round(13 * k))}px`);
    const icon = h * 0.38;
    this.historyBox = { x: cx - w / 2, y: s.top, w, h };
    const group = icon + 8 + this.historyText.width;
    const x0 = cx - group / 2;
    this.historyIcon.setPosition(x0 + icon / 2, s.mid).setDisplaySize(icon, icon);
    this.historyText.setPosition(x0 + icon + 8, s.mid);
  }

  // The how-to-play pill in the top-left corner, clear of the column.
  placeHelp(x, y, k) {
    const h = Math.round(36 * Math.max(0.85, k));
    this.helpText.setFontSize(`${Math.max(12, Math.round(13 * k))}px`);
    const icon = h * 0.46;
    const w = icon + 8 + this.helpText.width + 26;
    this.helpBox = { x, y, w, h };
    this.helpIcon.setPosition(x + 13 + icon / 2, y + h / 2).setDisplaySize(icon, icon);
    this.helpText.setPosition(x + 13 + icon + 8, y + h / 2);
  }

  // The settings pill in the top-right corner, its right edge on the side
  // margin, the same height and quiet chip as the how-to-play pill beside it.
  placeSettings(right, y, k) {
    const h = Math.round(36 * Math.max(0.85, k));
    this.settingsText.setFontSize(`${Math.max(12, Math.round(13 * k))}px`);
    const icon = h * 0.46;
    const w = icon + 8 + this.settingsText.width + 26;
    const x = right - w;
    this.settingsBox = { x, y, w, h };
    this.settingsIcon.setPosition(x + 13 + icon / 2, y + h / 2).setDisplaySize(icon, icon);
    this.settingsText.setPosition(x + 13 + icon + 8, y + h / 2);
  }

  // The backdrop: the lush night bayou of the app icon and the intro video.
  // The top glows midnight bayou water and eases into deep swamp green
  // through the middle, then down into the deepest swamp shadow at the foot;
  // a faint teal moonlit mist sits behind the frog; dark cypress boughs hang
  // in the top corners; cattails, reeds and grass frame the bottom corners;
  // the center of the screen stays calm and dark for every word and card.
  drawBackdrop() {
    const { w, h } = this;
    const g = this.backGfx;
    g.clear();
    // The backdrop is the whole panel's, not the safe area's, so the gradient
    // reaches under the status bar and the home indicator too.
    const fx = this.fx || 0;
    const fy = this.fy || 0;
    const fw = this.fw || w;
    const fh = this.fh || h;
    // Three bands that meet without a seam: the teal top eases to deep swamp
    // green, that green holds through the middle where the words stand, and
    // the foot deepens to the outer-edge shadow.
    const topH = fh * 0.28;
    const footH = fh * 0.26;
    g.fillGradientStyle(PAL.panel, PAL.panel, PAL.bg, PAL.bg, 1);
    g.fillRect(fx, fy, fw, topH);
    g.fillStyle(PAL.bg, 1);
    g.fillRect(fx, fy + topH, fw, fh - topH - footH);
    g.fillGradientStyle(PAL.bg, PAL.bg, PAL.bgDeep, PAL.bgDeep, 1);
    g.fillRect(fx, fy + fh - footH, fw, footH);
    // A soft wash of teal moonlight behind the frog, about 16% at its centre,
    // so the emblem is lit from within the mist and the rest stays dark.
    const cx = this.halo ? this.halo.x : w / 2;
    const cy = this.halo ? this.halo.y : h * 0.3;
    const mistR = Math.max(180, Math.min(fw, fh) * 0.42);
    wash(g, cx, cy, mistR, PAL.line, 0.16, mistR * 0.88);
    // The outer-edge framing: hanging cypress in the top corners and curved
    // cattails, reeds and grass along the bottom corners, all in the deepest
    // swamp shadow and only as far in as the outer edges allow.
    const cornerW = Math.min(fw * 0.26, 150);
    const cornerH = Math.min(fh * 0.22, 190);
    this.drawCypress(g, fx, fy, cornerW, cornerH, 1);
    this.drawCypress(g, fx + fw, fy, cornerW, cornerH, -1);
    const reedW = Math.min(fw * 0.24, 136);
    const reedH = Math.min(fh * 0.24, 150);
    this.drawReeds(g, fx, fy + fh, reedW, reedH, 1);
    this.drawReeds(g, fx + fw, fy + fh, reedW, reedH, -1);
  }

  // A dark cypress bough hanging in a top corner: a heavy limb curving in from
  // the corner, its flat dark leaves, and strands of moss dropping from it, in
  // the deepest swamp shadow so it reads as a silhouette against the lit top
  // of the bayou. It stays inside its corner box and never reaches the middle.
  drawCypress(g, x, top, cw, ch, dir) {
    const X = (u) => x + dir * u * cw;
    const Y = (v) => top + v * ch;
    // The soft canopy behind the bough, so the corner is filled like a shape
    // of the night rather than cut off by the frame.
    g.fillStyle(PAL.bgDeep, 0.92);
    g.fillEllipse(X(0.12), Y(0.04), cw * 0.9, ch * 0.34);
    // The bough: three tapering limbs bending down towards the bayou.
    const limbs = [
      [0.0, 0.02, 0.58, 0.18, 9],
      [0.34, 0.12, 0.82, 0.4, 6],
      [0.58, 0.28, 0.98, 0.58, 3.6]
    ];
    for (const [u0, v0, u1, v1, thick] of limbs) {
      g.lineStyle(thick, PAL.bgDeep, 0.98);
      g.lineBetween(X(u0), Y(v0), X(u1), Y(v1));
    }
    // The leaves: flat dark ellipses clustered along the bough.
    for (let i = 0; i < 7; i++) {
      const u = 0.3 + i * 0.095;
      const v = 0.1 + (i % 3) * 0.11;
      g.fillStyle(PAL.bgDeep, 0.94);
      g.fillEllipse(X(u), Y(v), cw * 0.28, ch * 0.09, 10);
    }
    // The hanging moss: fine strands dropping from the bough, each a thin
    // line with a small dark teardrop at its tip.
    for (let i = 0; i < 9; i++) {
      const u = 0.24 + i * 0.08;
      const v = 0.16 + (i % 3) * 0.07;
      const drop = ch * (0.22 + 0.09 * ((i * 5) % 4));
      const sx = X(u);
      const sy = Y(v);
      g.lineStyle(Math.max(1, 2.2 - (i % 3) * 0.4), PAL.bgDeep, 0.9);
      g.lineBetween(sx, sy, sx - dir * 2.5, sy + drop);
      g.fillStyle(PAL.bgDeep, 0.94);
      g.fillEllipse(sx - dir * 2.5, sy + drop + 3, 4.5, 11, 8);
    }
  }

  // Dark cattails, reeds and swamp grass crowding along a bottom corner: a
  // low bank of shadow at the very edge, grass blades fanning from it, then
  // curved stems with their cattail heads and arching leaves. It stays inside
  // its corner box and never reaches the middle.
  drawReeds(g, x, bottom, cw, ch, dir) {
    const X = (u) => x + dir * u * cw;
    const Y = (v) => bottom - v * ch;
    // The low bank of shadow at the edge, so the reeds grow out of land.
    g.fillStyle(PAL.bgDeep, 0.9);
    g.fillEllipse(X(0.18), bottom + ch * 0.18, cw * 1.5, ch * 0.62);
    // Swamp grass: short blades fanning from the corner, the nearer ones
    // taller and darker, feathering off towards the open water.
    for (let i = 0; i < 12; i++) {
      const u = (i / 11) * cw * 0.96;
      const hgt = ch * (0.2 + 0.5 * Math.sin((i / 11) * Math.PI));
      const lean = dir * (6 + (i % 3) * 5);
      g.fillStyle(PAL.bgDeep, 0.72 + 0.22 * (1 - i / 12));
      g.fillTriangle(X(u) - 3, bottom, X(u) + 3, bottom, X(u) + lean, Y(hgt / ch));
    }
    // The cattails: four stems bending in over the water, each crowned with a
    // seed head and carrying one long leaf that arches away from it.
    for (let i = 0; i < 4; i++) {
      const base = X(cw * (0.14 + i * 0.2));
      const height = ch * (0.52 + 0.12 * (i % 2));
      const tipX = base + dir * cw * (0.05 + 0.07 * i);
      const tipY = bottom - height;
      const midX = (base + tipX) / 2 + dir * cw * 0.05;
      const midY = (bottom + tipY) / 2;
      g.lineStyle(3, PAL.bgDeep, 0.95);
      g.lineBetween(base, bottom, midX, midY);
      g.lineBetween(midX, midY, tipX, tipY);
      g.fillStyle(PAL.bgDeep, 0.97);
      g.fillEllipse(tipX, tipY - ch * 0.08, 9, Math.max(16, ch * 0.19), 12);
      g.lineStyle(2, PAL.bgDeep, 0.82);
      g.lineBetween(midX, midY, midX + dir * cw * 0.16, bottom - height * 0.6);
    }
  }

  // The frog's halo, its notched lily pad and the water round it. The halo is
  // a warm gold glow with a frog lime one inside it, so the frog is the
  // brightest thing on the screen and the eye lands on it first. The pad is a
  // dark lily pad with a notch, a fresh frog lime rim and subtle veins.
  drawHero() {
    const halo = this.halo;
    const pad = this.pad;
    const g = this.haloGfx;
    g.clear();
    if (halo) {
      glow(g, halo.x, halo.y, halo.r * 1.4, PAL.gold, 0.6);
      glow(g, halo.x, halo.y, halo.r * 1.08, PAL.mint, 0.38);
      g.lineStyle(2, GOLD, 0.5);
      g.strokeCircle(halo.x, halo.y, halo.r);
    }
    const p = this.padGfx;
    p.clear();
    if (!pad) return;
    // A soft dark trough under the leaf, so it sits on the water rather than
    // floating over it as a flat sticker.
    p.fillStyle(PAL.bgDeep, 0.35);
    p.fillEllipse(pad.x, pad.y + pad.h * 0.12, pad.w * 0.72, pad.h * 0.46);
    // The lily pad with a wedge cut towards the front: an ellipse traced from
    // one side of the notch, round the far rim, back to the other side, and
    // closed through the middle of the leaf.
    const steps = 36;
    const from = Math.PI * 0.38;
    const to = Math.PI * 2.06;
    p.fillStyle(PAL.ctaLo, 1);
    p.beginPath();
    p.moveTo(pad.x, pad.y);
    for (let i = 0; i <= steps; i++) {
      const a = from + ((to - from) * i) / steps;
      p.lineTo(pad.x + Math.cos(a) * pad.w * 0.5, pad.y + Math.sin(a) * pad.h * 0.5);
    }
    p.closePath();
    p.fillPath();
    // Subtle veins radiating from the heart of the leaf, stopping short of its
    // rim so the dark pad stays soft and flat behind the frog.
    p.lineStyle(Math.max(1, pad.h * 0.03), PAL.mint, 0.22);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.44 + (i * Math.PI * 2) / 8;
      p.lineBetween(
        pad.x + Math.cos(a) * pad.w * 0.06,
        pad.y + Math.sin(a) * pad.h * 0.06,
        pad.x + Math.cos(a) * pad.w * 0.4,
        pad.y + Math.sin(a) * pad.h * 0.4
      );
    }
    // The fresh rim highlight along the edge of the leaf, in frog lime.
    p.lineStyle(2.2, PAL.mint, 0.62);
    p.beginPath();
    p.moveTo(pad.x, pad.y);
    for (let i = 0; i <= steps; i++) {
      const a = from + ((to - from) * i) / steps;
      p.lineTo(pad.x + Math.cos(a) * pad.w * 0.5, pad.y + Math.sin(a) * pad.h * 0.5);
    }
    p.closePath();
    p.strokePath();
    // A soft contact shadow on the leaf under the frog, so it sits on the pad
    // rather than hovering a hair above it.
    if (this.frogY !== undefined) {
      const sy = pad.y - pad.h * 0.12;
      p.fillStyle(PAL.bgDeep, 0.28);
      p.fillEllipse(pad.x, sy, pad.w * 0.6, pad.h * 0.7);
      p.fillStyle(PAL.bgDeep, 0.2);
      p.fillEllipse(pad.x, sy - pad.h * 0.04, pad.w * 0.42, pad.h * 0.46);
    }
  }

  // The best run's chip: a raised dark card, gold rimmed once there is a best
  // and quiet before that.
  drawBest() {
    const b = this.bestBox;
    const g = this.cardGfx;
    g.clear();
    if (!b) return;
    if (this.hasBest) cardPill(g, b, b.h / 2, PAL.panelLo, GOLD, 0.7);
    else cardPill(g, b, b.h / 2, PAL.panelLo, LINE, 0.35);
  }

  // The two cards beside each other: both the same dark midnight bayou water
  // card. The morphs card rings in gator gold, with a soft glow and a gold dot,
  // while the day's free morph waits to be watched for, and keeps a clean teal
  // border once it is claimed; the records card stays quiet beside it. Neither
  // is filled bright, so the start pill is the only solid bright thing here.
  drawCards() {
    const g = this.cardGfx;
    const m = this.morphCardBox;
    if (m) {
      if (dailyOffer()) {
        glowPill(g, m, 16, PAL.gold, 0.28);
        cardPill(g, m, 16, PAL.panel, GOLD, 0.9);
        glow(g, m.x + m.w - 14, m.y + 14, 10, PAL.gold, 0.55);
        g.fillStyle(GOLD, 1);
        g.fillCircle(m.x + m.w - 14, m.y + 14, 3.4);
      } else {
        cardPill(g, m, 16, PAL.panel, PAL.line, 0.5);
      }
    }
    const r = this.recordsBox;
    if (r) cardPill(g, r, 16, PAL.panel, LINE, 0.4);
  }

  // The frog lime start pill: the one solid bright thing on the title. It
  // wears a soft lime glow, a shadow beneath it, a lime that runs from bright
  // at its top to lily pad green at its foot, a light rim and a small
  // highlight along its top. A tap pushes it in, flat, in lily pad green with
  // its words light on it.
  drawButtons() {
    const sb = this.startBox;
    const g = this.buttonGfx;
    g.clear();
    if (!sb) return;
    const pressed = this.pressKind === 'start';
    ctaPill(g, sb, sb.h / 2, pressed);
    this.start.setColor(pressed ? TEX.ink : TEX.inkGold);
    this.startIcon.setTint(pressed ? PAL.ink : PAL.inkGold);
  }

  // A round swatch for each skin, with its pattern mark, ringed in gold when
  // worn and greyed under a lock until its rank has been reached.
  drawSwatches() {
    if (!this.swatchXs) return;
    const chosen = this.chosen || chosenSkin(this.bestRank);
    const worn = SKINS[this.picked];
    const g = this.swatchGfx;
    const r = this.swatchR || 14;
    g.clear();
    SKINS.forEach((skin, i) => {
      const x = this.swatchXs[i];
      const y = this.swatchY;
      const earned = skin.rank <= this.bestRank;
      const on = skin === worn;
      // The worn skin is a little larger and ringed in a soft gold glow, so the
      // choice is plain at a glance.
      const rr = on ? r * 1.1 : r;
      if (on) glow(g, x, y, r * 1.9, PAL.gold, 0.55);
      g.fillStyle(PAL.panelLo, 0.95);
      g.fillCircle(x, y, rr + 2);
      g.fillStyle(earned ? skin.pal.body : PAL.panelHi, 1);
      g.fillCircle(x, y, rr);
      if (earned) {
        g.fillStyle(skin.pal.light, 0.85);
        g.fillCircle(x - rr * 0.3, y - rr * 0.32, rr * 0.22);
        g.fillStyle(skin.pal.accent || skin.pal.light, 0.9);
        g.fillCircle(x + rr * 0.34, y + rr * 0.26, rr * 0.17);
        g.fillStyle(skin.pal.dark, 0.5);
        g.fillCircle(x - rr * 0.22, y + rr * 0.44, rr * 0.16);
        if (skin.pal.crown) {
          // The Swamp Boss's crown sits on its swatch, so the top skin shows
          // even in the picker.
          g.fillStyle(skin.pal.mark || GOLD, 1);
          g.fillRoundedRect(x - rr * 0.44, y - rr * 0.9, rr * 0.88, rr * 0.22, rr * 0.1);
          for (let c = 0; c < 3; c++) {
            const px = x - rr * 0.32 + c * rr * 0.32;
            g.fillTriangle(px - rr * 0.14, y - rr * 0.88, px + rr * 0.14, y - rr * 0.88, px, y - rr * 1.2);
          }
          g.fillStyle(skin.pal.ruby || PAL.goldHi, 1);
          g.fillCircle(x, y - rr * 0.79, rr * 0.09);
        }
      }
      g.lineStyle(on ? 3 : 1.5, on ? GOLD : LINE, on ? 0.95 : earned ? 0.45 : 0.35);
      g.strokeCircle(x, y, on ? rr + 4 : rr + 2);
    });
    this.locks.forEach((lock, i) => {
      lock.setVisible(SKINS[i].rank > this.bestRank).setPosition(this.swatchXs[i], this.swatchY);
    });
    if (worn) {
      this.skinName
        .setText(worn.rank <= this.bestRank ? worn.name : `${rankName(worn.rank)} Needed`)
        .setColor(worn.rank <= this.bestRank ? TEX.gold : TEX.ink2);
    } else {
      // No rank skin is ringed while a morph is worn: the frog's name says it.
      this.skinName.setText(chosen.name).setColor(TEX.gold);
    }
  }

  // The how-to-play pill in the top-left corner: a quiet dark chip with a
  // crisp teal border and a light face, clear of the column and found at a
  // glance without pulling the eye from the start pill.
  drawHelp() {
    const b = this.helpBox;
    const g = this.buttonGfx;
    if (!b) return;
    quietPill(g, b, b.h / 2, LINE, 0.5);
  }

  // The history pill under the two cards: quiet too, the same dark track and
  // crisp teal border, so it sits in the grid without competing with the
  // cards above it.
  drawHistory() {
    const b = this.historyBox;
    const g = this.buttonGfx;
    if (!b) return;
    quietPill(g, b, b.h / 2, LINE, 0.45);
  }

  // The settings pill in the other corner: the same quiet dark chip as the
  // how-to-play pill, with its gear symbol, so every setting of the device is
  // found at once without pulling the eye from the start pill.
  drawSettings() {
    const b = this.settingsBox;
    const g = this.buttonGfx;
    if (!b) return;
    quietPill(g, b, b.h / 2, LINE, 0.45);
  }

  // The start-with-gems ad pill: a dark midnight bayou water card like the
  // rest, ringed in gator gold, with a gold gem and light words, and a subtle
  // gold wash inside so it is seen without competing with the start pill.
  // While the reward is being given or waited for, the same pill glows softly,
  // as the active thing it is.
  drawAdGems() {
    const slot = this.adGemsSlot;
    if (slot) this.placeAdGems(slot.cx, slot.s, slot.k, slot.maxW);
    const b = this.adGemsBox;
    const g = this.adGemsGfx;
    g.clear();
    if (!b) return;
    const r = b.h / 2;
    lipPill(g, b, r, 3, 0.85);
    if (this.rewarding) glow(g, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.52, PAL.gold, 0.25);
    g.fillStyle(PAL.panel, 0.96);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, r);
    // A faint gold wash across the top, like the card's own rim light.
    g.fillStyle(PAL.gold, 0.1);
    g.fillRoundedRect(b.x + 3, b.y + 3, b.w - 6, b.h * 0.42, r * 0.7);
    facePill(g, b, r, 0.12);
    g.lineStyle(1.5, GOLD, this.rewarding ? 0.95 : 0.75);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, r);
    this.adGemsText.setColor(TEX.ink);
    this.adGemsIcon.setTint(this.rewarding ? PAL.goldHi : PAL.gold);
  }
}
