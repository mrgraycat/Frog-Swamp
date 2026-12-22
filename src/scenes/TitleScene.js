// The title screen: the frog on its lily pad, the name, the best run, the frog's
// skins and the way into the swamp. Every part is placed from measured slots, so
// nothing ever reaches over anything else, and the whole screen is laid out again
// at whatever shape the panel has: a tall phone, a short one, or a wide one.
import { isTouch, safeBox } from '../intent.js';
import { loadRecords, frogHeroTexture } from '../scores.js';
import { FROG_HERO_FRAME, ensureFrogFrames } from '../art.js';
import { SKINS, chosenSkin, saveSkinKey } from '../skins.js';
import { dailyOffer, MORPHS, morphNumber } from '../morphs.js';
import { rankIcon, rankName } from '../ranks.js';
import { dailySeed, dailyBest } from '../daily.js';
import { tutorialOn, setTutorial } from '../tutorial.js';
import { fitCamera, offsetCamera } from '../sharp.js';
import { sfx } from '../sound.js';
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
import { glow, glowPill, shadowPill } from '../ui.js';

const FONT = '-apple-system, system-ui, sans-serif';
const GOLD = PAL.gold;
const MINT = PAL.mint;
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
    // How a run starts: taught one thing at a time, or straight into the
    // hunting. It is the same flag the guided first run reads, so choosing it
    // here is choosing whether the next run teaches at all.
    this.lessonsOn = tutorialOn();
    this.cameras.main.setBackgroundColor(TEX.bgDeep);

    // The backdrop: a deep green wash, lit behind the frog, with the darkest
    // reeds at the foot so the words always stand on the calmest part of the
    // screen, and a few fireflies drifting in the dark behind it all.
    this.backGfx = this.add.graphics().setDepth(-2);
    this.flyGfx = this.add.graphics().setDepth(-0.4);
    this.haloGfx = this.add.graphics().setDepth(-1);
    this.padGfx = this.add.graphics().setDepth(1);
    this.cardGfx = this.add.graphics().setDepth(1);
    this.buttonGfx = this.add.graphics().setDepth(3);
    // The start-with-gems ad pill has a layer of its own, so it is drawn afresh
    // when its words change, and the pill of the offer is never left behind.
    this.adGemsGfx = this.add.graphics().setDepth(3);
    // The morphs pill's halo, behind the pill and under the words, so it can
    // breathe on its own while the day's morph is still to be watched for.
    this.morphGlowGfx = this.add.graphics().setDepth(2.5);
    if (dailyOffer()) {
      this.morphGlowGfx.setAlpha(0.5);
      this.tweens.add({
        targets: this.morphGlowGfx,
        alpha: 1,
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    } else {
      this.morphGlowGfx.setAlpha(0.85);
    }

    // The frog, floating gently over its pad.
    this.frog = this.add.image(0, 0, frogHeroTexture()).setDepth(2);
    this.bob = 0;
    this.tweens.add({ targets: this, bob: 1, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // The name and one line of what the run is for.
    this.title = this.add
      .text(0, 0, 'Swamp Boss Frog', {
        fontFamily: FONT,
        fontSize: '44px',
        fontStyle: '700',
        color: TEX.ink,
        stroke: TEX.bgDeep,
        strokeThickness: 6
      })
      .setOrigin(0.5);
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

    // The way in: one gold pill, with the day's swamp and the records beside it.
    this.startIcon = this.add.image(0, 0, 'icon-play').setTint(PAL.inkGold).setDepth(4);
    this.start = this.add
      .text(0, 0, 'Start Hunting', { fontFamily: FONT, fontSize: '19px', fontStyle: '700', color: TEX.inkGold })
      .setOrigin(0, 0.5)
      .setDepth(4);
    this.dailyIcon = this.add.image(0, 0, 'icon-sun').setTint(PAL.mint).setDepth(2);
    this.dailyName = this.add
      .text(0, 0, 'Daily Swamp', { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0, 0.5)
      .setDepth(2);
    this.dailyBest = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '600', color: TEX.ink3 })
      .setOrigin(0.5)
      .setDepth(2);
    this.recordsIcon = this.add.image(0, 0, 'icon-trophy').setTint(PAL.gold).setDepth(2);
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

    // How a run starts: a two-way switch, the choice in mint and the other plain.
    this.tutHead = this.add
      .text(0, 0, 'Tutorial', { fontFamily: FONT, fontSize: '11px', fontStyle: '700', color: TEX.ink3 })
      .setOrigin(0.5);
    this.tutWith = this.add
      .text(0, 0, 'On', { fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(2);
    this.tutSkip = this.add
      .text(0, 0, 'Off', { fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: TEX.ink2 })
      .setOrigin(0.5)
      .setDepth(2);

    // The how-to-play pill in the top-left corner: a small raised card over the
    // dark, clear enough to be found at a glance without pulling the eye.
    this.helpIcon = this.add.image(0, 0, 'icon-book-open').setTint(PAL.ink2).setDepth(4);
    this.helpText = this.add
      .text(0, 0, 'How to Play', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0, 0.5)
      .setDepth(4);

    // The way into the morph menu: a raised card in the top-right corner, with
    // the palette symbol and a gold spark while today's morph is still to unlock.
    this.morphIcon = this.add.image(0, 0, 'icon-palette').setTint(PAL.ink2).setDepth(4);
    this.morphText = this.add
      .text(0, 0, 'Morphs', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0, 0.5)
      .setDepth(4);

    // The ad that adds gems as the run begins: a swamp-green pill under the gold
    // one, with the gem symbol and the bonus gems it gives, asked once and then
    // the run begins at once with them on top of the gems every run starts with.
    this.adGemsIcon = this.add.image(0, 0, 'icon-gem').setTint(GOLD).setDepth(3);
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
    this.dailyBest.setText(`Today ${dailyBest().toLocaleString('en-US')}`);
    // The day's best is read again as the day turns over, and whenever the
    // screen wakes: a Daily Swamp finished after midnight belongs to the day
    // before, so it must not keep saying what it said a moment ago.
    const refreshDaily = () => {
      this.dailyBest.setText(`Today ${dailyBest().toLocaleString('en-US')}`);
    };
    this.time.addEvent({ delay: 60000, loop: true, callback: refreshDaily });
    this.events.on('wake', refreshDaily);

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
    this.levelTimer = null;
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
          this.registry.set('upgrades', { reach: 5, return: 5, grab: 5, bite: 5, hop: 5, hide: 5 });
        }
      }
      this.scene.start('Swamp');
    };
    // The Daily Swamp: the same swamp for everyone today, dealt from the day's
    // date, with a best score of its own that the day wipes clean.
    const goDaily = () => {
      if (this.started) return;
      this.started = true;
      sfx.tap();
      this.registry.set('lives', 3);
      this.registry.set('bossLevel', 1);
      this.registry.set('reviveUsed', false);
      this.registry.remove('score');
      this.registry.set('gems', BEGIN_GEMS);
      this.registry.remove('upgrades');
      // The lessons are taught in a swamp of the player's own, not in the day's,
      // and the day's swamp is never taught whichever universe it is dealt.
      if (this.registry.get('lesson') !== undefined) this.registry.remove('lesson');
      this.registry.remove('tutorialRun');
      this.registry.remove('bossBoons');
      this.registry.set('daily', true);
      this.registry.set('seed', dailySeed());
      this.scene.start('Swamp');
    };
    this.input.keyboard.on('keydown-SPACE', () => go());
    this.input.keyboard.on('keydown-ENTER', () => go());
    this.input.keyboard.on('keydown-D', () => goDaily());
    // The ad that starts the run with a pouch of gems: watched once, then the
    // run begins straight away with the gems saved for it, like any bonus gems.
    const goGems = () => {
      if (this.started || this.rewarding) return;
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
    this.input.keyboard.on('keydown-T', () => {
      if (this.started) return;
      this.setLessons(!this.lessonsOn);
    });
    this.input.keyboard.on('keydown-H', () => {
      if (this.started) return;
      this.started = true;
      sfx.tap();
      this.scene.start('Instructions', { from: 'Title' });
    });
    this.input.keyboard.on('keydown-M', () => {
      if (this.started) return;
      this.started = true;
      sfx.tap();
      this.scene.start('Morphs');
    });
    this.input.keyboard.on('keydown-Y', () => {
      if (this.started) return;
      this.started = true;
      sfx.tap();
      this.scene.start('History');
    });
    // A tap on any control does its one thing; a tap anywhere else starts the hunt.
    this.input.on('pointerdown', (tap) => {
      // Everything on this screen is laid out inside the safe area, so a tap is
      // moved into that box before it is answered. The camera is shifted onto the
      // same box, so what is pressed is what was drawn there.
      const p = { x: tap.x - (this.sx || 0), y: tap.y - (this.sy || 0) };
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
      if (this.onMorphs(p.x, p.y)) {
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
      if (this.onDaily(p.x, p.y)) {
        goDaily();
        return;
      }
      if (this.onAdGems(p.x, p.y)) {
        goGems();
        return;
      }
      if (this.onTutorial(p.x, p.y)) {
        this.setLessons(!this.lessonsOn);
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
          this.frog.setTexture(`${skin.prefix}frog-hero`);
          sfx.gem();
        } else {
          sfx.tap();
        }
        this.drawSwatches();
        return;
      }
      // The best card is also the way into the level picker, in the preview
      // only: a second tap quick on the first opens it, and a single tap still
      // starts the hunt, a moment on so the second tap can say it was the
      // picker. In the published game a tap on it just starts the run.
      if (this.onBest(p.x, p.y)) {
        if (!this.preview) {
          go();
          return;
        }
        const now = this.time.now;
        if (this.levelTapAt && now - this.levelTapAt < 420) {
          this.levelTapAt = 0;
          if (this.levelTimer) {
            this.levelTimer.remove();
            this.levelTimer = null;
          }
          this.openLevelPicker();
          return;
        }
        this.levelTapAt = now;
        this.levelTimer = this.time.delayedCall(300, () => {
          this.levelTimer = null;
          this.levelTapAt = 0;
          go();
        });
        return;
      }
      // A tap on no control starts the hunt: the start pill is pushed in for a
      // moment, and the tap is heard at once, before the swamp opens.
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
    });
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
    // A few fireflies drift in the dark behind the title, so the screen is
    // never quite still while it is looked at.
    this.drawFireflies();
    // The frog floats gently over its pad.
    if (this.frogY !== undefined) this.frog.y = this.frogY - 5 * this.bob;
  }

  // A handful of fireflies drift slowly over the dark behind the title: gold
  // and mint, each with its own path and its own dimming, small enough never to
  // pull the eye from the frog.
  drawFireflies() {
    const g = this.flyGfx;
    if (!g) return;
    g.clear();
    const { w, h } = this;
    const t = (this.time.now || 0) / 1000;
    for (let i = 0; i < 6; i++) {
      const a = t * (0.13 + 0.025 * i) + i * 1.9;
      const x = w * (0.5 + 0.44 * Math.sin(a * 1.25 + i * 2.1));
      const y = h * (0.3 + 0.28 * Math.sin(a * 0.85 + i * 1.3));
      const light = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.3);
      g.fillStyle(i % 2 ? PAL.mint : PAL.gold, 0.05 + 0.08 * light);
      g.fillCircle(x, y, 5 + 3 * light);
      g.fillStyle(i % 2 ? PAL.mint : PAL.gold, 0.14 + 0.24 * light);
      g.fillCircle(x, y, 1.4 + 0.9 * light);
    }
  }

  // True when a point is on the how-to-play pill in the corner.
  onHelp(x, y) {
    const b = this.helpBox;
    return !!b && x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6;
  }

  // True when a point is on the morphs pill in the other corner.
  onMorphs(x, y) {
    const b = this.morphBox;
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

  // True when a point is on the Daily Swamp card.
  onDaily(x, y) {
    const b = this.dailyBox;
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

  // True when a point is on either half of the tutorial switch.
  onTutorial(x, y) {
    if (!this.tutBoxes) return false;
    return this.tutBoxes.some((b) => x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6);
  }

  setLessons(on) {
    if (this.lessonsOn === on) return;
    this.lessonsOn = on;
    sfx.tap();
    setTutorial(on);
    this.drawTutorial();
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
    this.drawBackdrop();
    if (w > h * 1.06) this.layoutWide(w, h);
    else this.layoutColumn(w, h);
    this.drawHero();
    this.drawBest();
    this.drawCards();
    this.drawButtons();
    this.drawTutorial();
    this.drawSwatches();
    this.drawHelp();
    this.drawMorphs();
    this.drawAdGems();
    this.drawHistory();
    // The tip sits under the corner pills, so it never covers the ways into the
    // how-to or the morphs.
    this.tip.setPosition(w / 2, 64);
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
      ['skinName', 16, 12],
      ['start', 56, 10],
      ['adGems', 42, 8],
      ['pair', 62, 10],
      ['history', 42, 10],
      ['tutHead', 14, 2],
      ['tutorial', 38, 0]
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
    this.placeMorphs(w - pad, pad, k);
    this.placeHero(w / 2, slot.hero, k);
    this.placeTitle(w / 2, slot.title, slot.tag, k, w - pad * 2);
    this.placeBest(w / 2, slot.best, k, w - pad * 2);
    this.placeSkins(w / 2, slot.skinHead, slot.swatches, slot.skinName, k, w - pad * 2);
    this.placeStart(w / 2, slot.start, k, w - pad * 2);
    this.placeAdGems(w / 2, slot.adGems, k, w - pad * 2);
    this.placePair(w / 2, slot.pair, k, w - pad * 2);
    this.placeHistory(w / 2, slot.history, k, w - pad * 2);
    this.placeTutorial(w / 2, slot.tutHead, slot.tutorial, k, w - pad * 2);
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
    this.placeMorphs(w - pad, pad, 0.9);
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

    // Right column: the skins, the way in, the pair and the switch.
    const rightParts = [
      ['skinHead', 14, 2],
      ['swatches', 40, 2],
      ['skinName', 16, 12],
      ['start', 56, 10],
      ['adGems', 42, 8],
      ['pair', 58, 10],
      ['history', 42, 8],
      ['tutHead', 14, 2],
      ['tutorial', 38, 0]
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
    this.placeTutorial(rightX, rs.tutHead, rs.tutorial, rk, colW);
  }

  // The frog on its lily pad, inside a soft gold halo.
  placeHero(cx, s) {
    this.frogY = s.mid;
    this.frog.setPosition(cx, s.mid).setScale((s.h * 0.98) / FROG_HERO_FRAME);
    this.halo = { x: cx, y: s.mid - s.h * 0.02, r: s.h * 0.47 };
    this.pad = { x: cx, y: s.mid + s.h * 0.28, w: s.h * 0.82, h: s.h * 0.2 };
  }

  // The name and the one line under it, both fitted to the column.
  placeTitle(cx, sTitle, sTag, k, maxW) {
    const size = Math.max(26, Math.round(44 * k));
    this.title.setPosition(cx, sTitle.mid).setFontSize(`${size}px`);
    if (this.title.width > maxW - 12) {
      this.title.setFontSize(`${Math.max(22, Math.floor((size * (maxW - 12)) / this.title.width))}px`);
    }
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

  // The two rounded cards beside each other under the gold pill: the day's
  // swamp and the records, each with its symbol, so both are found at a glance.
  placePair(cx, s, k, maxW) {
    const gap = 12 * k;
    const w = Math.min((maxW - gap) / 2, 186 * k);
    const h = s.h;
    this.dailyBox = { x: cx - gap / 2 - w, y: s.top, w, h };
    this.recordsBox = { x: cx + gap / 2, y: s.top, w, h };
    const iconS = Math.max(17, 20 * k);
    const nameSize = `${Math.max(13, Math.round(15 * k))}px`;
    const subSize = `${Math.max(11, Math.round(12 * k))}px`;
    // The day's swamp: its symbol and name on one line, today's best under.
    const d = this.dailyBox;
    this.dailyName.setFontSize(nameSize).setLetterSpacing(0.2);
    const dw = iconS + 6 * k + this.dailyName.width;
    const dx0 = d.x + d.w / 2 - dw / 2;
    this.dailyIcon.setPosition(dx0 + iconS / 2, d.y + h * 0.36).setDisplaySize(iconS, iconS);
    this.dailyName.setPosition(dx0 + iconS + 6 * k, d.y + h * 0.36).setOrigin(0, 0.5);
    this.dailyBest.setPosition(d.x + d.w / 2, d.y + h * 0.74).setFontSize(subSize);
    // The records: its symbol and name centred on the card.
    const rc = this.recordsBox;
    this.records.setFontSize(nameSize);
    const rw = iconS + 6 * k + this.records.width;
    const rx0 = rc.x + rc.w / 2 - rw / 2;
    this.recordsIcon.setPosition(rx0 + iconS / 2, rc.y + h / 2).setDisplaySize(iconS, iconS);
    this.records.setPosition(rx0 + iconS + 6 * k, rc.y + h / 2).setOrigin(0, 0.5);
  }

  // The history pill under the two cards, centred on the column.
  placeHistory(cx, s, k, maxW) {
    const h = s.h;
    this.historyText.setFontSize(`${Math.max(12, Math.round(13 * k))}px`);
    const icon = h * 0.44;
    const w = Math.min(maxW, 180 * k);
    this.historyBox = { x: cx - w / 2, y: s.top, w, h };
    const group = icon + 8 + this.historyText.width;
    const x0 = cx - group / 2;
    this.historyIcon.setPosition(x0 + icon / 2, s.mid).setDisplaySize(icon, icon);
    this.historyText.setPosition(x0 + icon + 8, s.mid);
  }

  placeTutorial(cx, sHead, sRow, k, maxW) {
    this.tutHead.setPosition(cx, sHead.mid).setFontSize(`${Math.max(11, Math.round(11 * k))}px`).setLetterSpacing(1.8);
    const w = Math.min(maxW, 220 * k);
    const h = sRow.h;
    const half = w / 2;
    this.tutBoxes = [
      { key: 'with', x: cx - half, y: sRow.top, w: half, h },
      { key: 'skip', x: cx, y: sRow.top, w: half, h }
    ];
    const fs = `${Math.max(12, Math.round(14 * k))}px`;
    this.tutWith.setPosition(cx - half / 2, sRow.mid).setFontSize(fs);
    this.tutSkip.setPosition(cx + half / 2, sRow.mid).setFontSize(fs);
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

  // The morphs pill in the top-right corner, its right edge on the side margin.
  placeMorphs(right, y, k) {
    const h = Math.round(36 * Math.max(0.85, k));
    this.morphText.setFontSize(`${Math.max(12, Math.round(13 * k))}px`);
    const icon = h * 0.46;
    const w = icon + 8 + this.morphText.width + 26;
    const x = right - w;
    this.morphBox = { x, y, w, h };
    this.morphIcon.setPosition(x + 13 + icon / 2, y + h / 2).setDisplaySize(icon, icon);
    this.morphText.setPosition(x + 13 + icon + 8, y + h / 2);
  }

  // The backdrop: deep green, lit behind the frog, with the darkest reeds at the
  // foot so the words always stand on the calmest part of the screen.
  drawBackdrop() {
    const { w, h } = this;
    const g = this.backGfx;
    g.clear();
    // The backdrop is the screen's own, not the safe area's: the gradient runs
    // from the top of the panel to the bottom of it, under the island and the
    // home indicator, so no strip of another colour is ever left at an edge.
    const fx = this.fx || 0;
    const fy = this.fy || 0;
    const fw = this.fw || w;
    const fh = this.fh || h;
    g.fillGradientStyle(PAL.bgLift, PAL.bgLift, PAL.bgDeep, PAL.bgDeep, 1);
    g.fillRect(fx, fy, fw, fh);
    g.fillStyle(PAL.mint, 0.06);
    g.fillCircle(w / 2, h * 0.26, Math.max(w, h) * 0.42);
    g.fillStyle(PAL.bgDeep, 0.45);
    for (let i = 0; i < 9; i++) {
      const x = (i / 8) * w;
      g.fillTriangle(x - 3, h, x + 3, h, x + (i % 2 ? 12 : -9), h - 34 - (i % 3) * 22);
    }
  }

  // The frog's halo and the lily pad under it. The halo is a warm gold glow and
  // a mint one inside it, so the frog is the brightest thing on the screen and
  // the eye lands on it first.
  drawHero() {
    const halo = this.halo;
    const pad = this.pad;
    const g = this.haloGfx;
    g.clear();
    glow(g, halo.x, halo.y, halo.r * 1.4, PAL.gold, 0.6);
    glow(g, halo.x, halo.y, halo.r * 1.08, PAL.mint, 0.38);
    g.lineStyle(2, GOLD, 0.5);
    g.strokeCircle(halo.x, halo.y, halo.r);
    const p = this.padGfx;
    p.clear();
    p.fillStyle(PAL.mintLo, 1);
    p.fillEllipse(pad.x, pad.y, pad.w, pad.h);
    p.lineStyle(2, PAL.mint, 0.55);
    p.strokeEllipse(pad.x, pad.y, pad.w, pad.h);
    p.fillStyle(PAL.bgDeep, 0.4);
    p.fillEllipse(pad.x, pad.y + 2, pad.w * 0.5, pad.h * 0.7);
  }

  // The best run's chip: quiet until there is a best, gold once there is.
  drawBest() {
    const b = this.bestBox;
    const g = this.cardGfx;
    g.clear();
    if (!b) return;
    if (this.hasBest) glowPill(g, b, b.h / 2, PAL.gold, 0.25);
    g.fillStyle(PAL.panelLo, 0.92);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    g.lineStyle(1.5, this.hasBest ? GOLD : LINE, this.hasBest ? 0.75 : 0.22);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
  }

  // The two rounded cards beside each other: the day's swamp and the records.
  drawCards() {
    const g = this.cardGfx;
    for (const c of [this.dailyBox, this.recordsBox]) {
      if (!c) continue;
      g.fillStyle(CARD, 0.95);
      g.fillRoundedRect(c.x, c.y, c.w, c.h, 16);
      g.lineStyle(1.5, LINE, 0.45);
      g.strokeRoundedRect(c.x, c.y, c.w, c.h, 16);
    }
  }

  // The gold start pill: the one bright thing on the title, so it wears a soft
  // gold glow, a shadow beneath it, a gold that runs from dark at its foot to
  // bright at its top and a small highlight along its top. A tap pushes it in.
  drawButtons() {
    const sb = this.startBox;
    const g = this.buttonGfx;
    g.clear();
    if (!sb) return;
    const r = sb.h / 2;
    const pressed = this.pressKind === 'start';
    if (!pressed) glowPill(g, sb, r, PAL.goldGlow, 0.4);
    shadowPill(g, sb, r, pressed ? 1 : 3, pressed ? 0.35 : 0.55);
    const d = pressed ? 2 : 0;
    const s = { x: sb.x + d, y: sb.y + d, w: sb.w - d * 2, h: sb.h - d * 2 };
    g.fillStyle(pressed ? PAL.goldLo : PAL.gold, 1);
    g.fillRoundedRect(s.x, s.y, s.w, s.h, s.h / 2);
    if (!pressed) {
      g.fillStyle(PAL.goldHi, 0.28);
      g.fillRoundedRect(s.x + 4, s.y + 3, s.w - 8, s.h * 0.4, s.h * 0.2);
      g.lineStyle(2, PAL.goldHi, 0.75);
      g.strokeRoundedRect(s.x, s.y, s.w, s.h, s.h / 2);
    }
  }

  // The tutorial switch: the chosen side in mint, the other plain.
  drawTutorial() {
    if (!this.tutBoxes) return;
    const g = this.cardGfx;
    const [a, b] = this.tutBoxes;
    g.fillStyle(PAL.panelLo, 0.95);
    g.fillRoundedRect(a.x, a.y, a.w + b.w, a.h, a.h / 2);
    g.lineStyle(1.5, LINE, 0.4);
    g.strokeRoundedRect(a.x, a.y, a.w + b.w, a.h, a.h / 2);
    for (const box of this.tutBoxes) {
      const on = box.key === 'with' ? this.lessonsOn : !this.lessonsOn;
      if (!on) continue;
      g.fillStyle(MINT, 0.2);
      g.fillRoundedRect(box.x + 3, box.y + 3, box.w - 6, box.h - 6, (box.h - 6) / 2);
      g.lineStyle(1.5, MINT, 0.9);
      g.strokeRoundedRect(box.x + 3, box.y + 3, box.w - 6, box.h - 6, (box.h - 6) / 2);
    }
    this.tutWith.setColor(this.lessonsOn ? TEX.ink : TEX.ink2);
    this.tutSkip.setColor(this.lessonsOn ? TEX.ink2 : TEX.ink);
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
          g.fillStyle(PAL.goldHi, 1);
          g.fillCircle(x, y - rr * 0.79, rr * 0.09);
        }
      }
      g.lineStyle(on ? 3 : 1.5, on ? GOLD : LINE, on ? 0.95 : earned ? 0.45 : 0.18);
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

  // The how-to-play pill: raised over the dark and ringed in the line, so it is
  // found at a glance without pulling the eye from the start pill.
  drawHelp() {
    const b = this.helpBox;
    const g = this.buttonGfx;
    if (!b) return;
    g.fillStyle(PAL.panelHi, 0.95);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    g.lineStyle(1.6, LINE, 0.6);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
  }

  // The history pill: quiet too, under the two cards.
  drawHistory() {
    const b = this.historyBox;
    const g = this.buttonGfx;
    if (!b) return;
    g.fillStyle(PAL.panelLo, 0.95);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    g.lineStyle(1.5, LINE, 0.38);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
  }

  // The morphs pill in the other corner: raised like the how-to-play pill, with
  // a warm gold halo around it so the way into the morphs is seen at once — a
  // quiet one always, wider and brighter (and breathing, from create) while the
  // day's morph is still waiting to be watched for, with a gold spark then.
  drawMorphs() {
    const b = this.morphBox;
    const g = this.buttonGfx;
    const halo = this.morphGlowGfx;
    if (!b) return;
    const offer = dailyOffer();
    if (halo) {
      halo.clear();
      // Soft rings of gold, each a little further out and fainter, so the halo
      // is a real glow around the pill and never a hard edge.
      const rings = offer ? [5, 10, 15, 20] : [4, 8, 12];
      const base = offer ? 0.2 : 0.08;
      for (let i = rings.length - 1; i >= 0; i--) {
        const grow = rings[i];
        halo.fillStyle(PAL.goldGlow, base * (1 - i / (rings.length + 1)));
        halo.fillRoundedRect(b.x - grow, b.y - grow, b.w + grow * 2, b.h + grow * 2, b.h / 2 + grow);
      }
    }
    g.fillStyle(PAL.panelHi, 0.95);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    g.lineStyle(1.6, offer ? PAL.gold : LINE, offer ? 0.9 : 0.6);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    if (offer) {
      glow(g, b.x + b.w - 11, b.y + 11, 12, PAL.gold, 0.65);
      g.fillStyle(GOLD, 1);
      g.fillCircle(b.x + b.w - 11, b.y + 11, 4.4);
    }
  }

  // The start-with-gems ad pill: a quiet card, so it never pulls the eye from
  // the start pill, with its words and gem symbol centred together, and lit
  // gold while the reward is being given or waited for, in the very pill it
  // always was.
  drawAdGems() {
    const slot = this.adGemsSlot;
    if (slot) this.placeAdGems(slot.cx, slot.s, slot.k, slot.maxW);
    const b = this.adGemsBox;
    const g = this.adGemsGfx;
    g.clear();
    if (!b) return;
    const box = { x: b.x, y: b.y, w: b.w, h: b.h };
    if (this.rewarding) glowPill(g, box, b.h / 2, PAL.goldGlow, 0.3);
    g.fillStyle(PAL.bgDeep, 0.35);
    g.fillRoundedRect(b.x, b.y + 3, b.w, b.h, b.h / 2);
    g.fillStyle(this.rewarding ? PAL.panelHi : PAL.panelLo, 0.95);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    g.lineStyle(1.5, this.rewarding ? PAL.gold : LINE, this.rewarding ? 0.75 : 0.42);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    this.adGemsText.setColor(this.rewarding ? TEX.gold : TEX.ink);
  }
}
