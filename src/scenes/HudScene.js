// The HUD: health, score, a minimap, the pause and run summary screens, and
// the on-screen controls. Keys and touch both write the same intent.
import { intent, isTouch, controlLayout, uiScale, onPauseButton, onControl, safeBox } from '../intent.js';
import { WORLD_W, COLS, ROWS, TILE, HOP_WALL, frogScale } from '../world.js';
import { pickCoachSlot } from '../coach.js';
import { UPGRADES, upgradeCost, LURE_LABEL, LURE_COST, LURE_MAX_TIME } from '../upgrades.js';
import { rankName, rankIcon } from '../ranks.js';
import { sfx, isMuted, setMuted } from '../sound.js';
import { haptic } from '../haptic.js';
import { frogTexture } from '../scores.js';
import { FROG_PLAY_FRAME, ensureFrogFrames } from '../art.js';
import { saveSkinKey } from '../skins.js';
import { morphNumber, MORPHS } from '../morphs.js';
import { barsOnly, setBarsOnly, zoomStep, ZOOM_STEPS, DEFAULT_ZOOM } from '../settings.js';
import { onRewardMoment } from '../rewards.js';
import { adsEnabled, offerRunSummaryAd } from '../ads.js';
import { resetRunRegistry } from '../run.js';
import { nextRunGems } from '../bonus.js';
import { fitCamera, offsetCamera } from '../sharp.js';
import { tutorialOn, BOSS_LESSON } from '../tutorial.js';
import { tipsEnabled, setTipsEnabled } from '../tips.js';
import { BOSS_BOON_MAX, BOSS_BOON2_MAX, bossLashes } from '../creatures.js';
import { PAL, TEX } from '../palette.js';
import { glow, glowPill, lipPill, facePill, ctaPill, quietPill } from '../ui.js';

// The minimap's square, small enough to leave the swamp the screen while it is
// still a map of what is close by.
const MAP = 96;
// The health bar's length, always the same however much health the frog has.
const HEALTH_W = 180;
// What a run is for, said when a swamp starts or the bullfrog comes back.
const QUEST = 'Eat bugs to heal.\nFollow the gold arrow, then take out the boss frog to raise its level.';
// Said at the start of the day's swamp, which is the same one for everyone.
const DAILY = 'Daily Swamp: the same swamp for everyone today.\nFollow the gold arrow, then take out the boss frog to raise its level.';
const SWATCH = { deep: 0x2a5560, shallow: 0x3c6d63, mud: 0x584734, moss: 0x4c5f30 };
const JOY_R = 46;
// A press on the swamp that travels this far, this soon after it landed, is a
// floating pad under the thumb rather than an aimed lash: a quick tap and a held
// lash stay exactly the lash they have always been.
const PAD_SLIDE = 16;
const PAD_SLIDE_MS = 220;
// How long the run summary stands before anything on it answers. The frog dies
// with a thumb still on the lash, hop or dive button, and letting go of that is
// never a new run: the summary is read for a moment first.
const SUMMARY_LOCK = 1200;
const FONT = '-apple-system, system-ui, sans-serif';

const inCircle = (p, x, y, r) => Math.hypot(p.x - x, p.y - y) < r;

function centerSettingContent(button, icon, label, ui) {
  const iconSize = 14 * ui;
  const gap = 6 * ui;
  const contentW = iconSize + gap + label.width;
  const left = button.x + (button.w - contentW) / 2;
  const y = button.y + button.h / 2;
  icon.setPosition(left + iconSize / 2, y).setDisplaySize(iconSize, iconSize);
  label.setOrigin(0, 0.5).setPosition(left + iconSize + gap, y);
}

// Whether the run summary is ready to answer: a moment after the frog dies.
function summaryReady(st, now) {
  return !!st && st.over && now - (st.overAt || 0) >= SUMMARY_LOCK;
}

// A run's time survived, as minutes and seconds, for the summary.
function ranFor(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class HudScene extends Phaser.Scene {
  constructor() {
    super('Hud');
  }

  create() {
    this.touch = isTouch();
    // Whether the screen shows all of the swamp's readings or only the health
    // bars, the score and the level, which is a matter of taste and is kept on
    // the device.
    this.lite = barsOnly();
    // The panel's own size for the controls and the readings, and the band it
    // keeps at the foot: the layout sets all three for the panel in hand.
    this.ui = 1;
    this.bandH = 0;
    this.overlay = false;
    this.mapSize = MAP;
    this.joy = { x: 0, y: 0 };
    this.joyId = null;
    this.diveId = null;
    // The floating pad: a press on the swamp that slides becomes a pad under the
    // thumb, and fades away when the finger lifts. Nothing is drawn until the
    // slide is seen, so a tap is never a pad.
    this.padTry = null;
    this.padFloat = null;
    this.padFade = 0;
    // The pointer holding the tongue button down, and whether the lash was held
    // on the frame before: letting it go sends the lash out. The hop works the
    // same way: held down it winds, and letting it go leaps.
    this.lashId = null;
    this.fireHeld = false;
    this.hopId = null;
    this.hopHeld = false;
    // True while the right mouse button is winding a hop: it is the mouse's
    // hop, so letting it go hops and never touches the finger controls.
    this.hopRight = false;

    this.bars = this.add.graphics();
    // The low-health warning: the edges of the playfield glow red, under the
    // readings and over the swamp.
    this.lowGfx = this.add.graphics().setDepth(-0.5);
    this.lowPhase = 0;
    this.bossBar = this.add.graphics();
    this.bossLv = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '700',
        color: TEX.gold,
        stroke: TEX.bgDeep,
        strokeThickness: 3
      })
      .setOrigin(1, 0)
      .setVisible(false);
    // The bullfrog's level in a gold badge beside its bar, and the frog's
    // health in numbers on its bar: both bars are written in the same health
    // points, so the frog sees its full bar climb as it levels and the
    // bullfrog's climb with it. With the readings put away the numbers are put
    // away too, and only the bars, the score and the badge stand.
    this.bossBadgeGfx = this.add.graphics();
    this.bossBadge = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '11px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setVisible(false);
    this.healthNum = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: '700',
        color: TEX.ink,
        stroke: TEX.bgDeep,
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.healthKey = '';
    this.healthMax = 0;
    this.bossKey = '';
    this.badgeKey = '';
    // What to do, said for a few seconds when a swamp starts or the bullfrog
    // comes back, and an arrow that points the way to the bullfrog.
    this.tip = this.add
      .text(0, 0, QUEST, {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: '700',
        color: TEX.ink,
        stroke: TEX.bgDeep,
        strokeThickness: 4,
        align: 'center',
        wordWrap: { width: 320 }
      })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.guide = this.add.graphics().setDepth(5);
    this.guideIcon = this.add
      .image(0, 0, 'icon-crown')
      .setDisplaySize(20, 20)
      .setTint(PAL.gold)
      .setDepth(6)
      .setVisible(false);
    // The guided first run's lesson: a card near the top of the playfield, said
    // one line at a time until each lesson has been done.
    this.lessonGfx = this.add.graphics().setDepth(13);
    this.lessonText = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '14px',
        fontStyle: '700',
        color: TEX.ink,
        align: 'center'
      })
      .setOrigin(0.5, 0)
      .setDepth(14)
      .setVisible(false);
    this.tipTime = 0;
    // A line the swamp said before this HUD was built is said once the run has
    // begun, after the line that says what the run is for, so the first thing the
    // player reads is never a line that has no context.
    if (this.pendingTip) {
      const { text, seconds } = this.pendingTip;
      this.pendingTip = null;
      this.time.delayedCall(2600, () => this.say(text, seconds));
    }
    this.runState = null;
    this.bossRef = null;
    this.dots = this.add.graphics().setDepth(2);
    this.mapGfx = this.add.graphics();
    // The old ruins' walls, over the map's ground and under its dots, drawn
    // only when the place is one with stone in it.
    this.mapWalls = this.add.graphics().setDepth(1);
    this.mapTerrain = null;
    this.band = this.add.rectangle(0, 0, 10, 10, PAL.panelLo, 1).setOrigin(0).setDepth(-1);
    // The view's three buttons, hung on the map's left edge: nearer, farther, and
    // back to the standard view. They are drawn as the swamp's own controls are,
    // in its palette and line weight, so they read as part of the picture.
    this.viewStep = zoomStep();
    this.viewR = 0;
    this.zoomGfx = this.add.graphics();
    // The symbols are the plainest they can be at this size — a plus and a minus
    // read at once on a phone, where the little marks inside a magnifier do not —
    // and the third is the mark of the whole view, for putting it back.
    this.zoomInIcon = this.add.image(0, 0, 'icon-plus').setTint(PAL.ink).setVisible(false);
    this.zoomOutIcon = this.add.image(0, 0, 'icon-minus').setTint(PAL.ink).setVisible(false);
    this.zoomResetIcon = this.add.image(0, 0, 'icon-scan').setTint(PAL.ink).setVisible(false);
    this.ctrl = this.add.graphics();
    this.dim = this.add.rectangle(0, 0, 10, 10, PAL.bgDeep, 0.78).setOrigin(0).setVisible(false).setDepth(10);
    // The pause panel: a card behind the upgrade menu, drawn over the dim.
    this.menuGfx = this.add.graphics().setDepth(10);

    this.heartIcon = this.add.image(0, 0, 'icon-heart').setDisplaySize(20, 20).setTint(PAL.danger);
    this.bugIcon = this.add.image(0, 0, 'icon-bug').setDisplaySize(20, 20).setTint(PAL.gold);
    this.score = this.add
      .text(0, 0, '0', {
        fontFamily: FONT,
        fontSize: '18px',
        fontStyle: '700',
        color: TEX.ink,
        stroke: TEX.bgDeep,
        strokeThickness: 3
      })
      .setOrigin(0, 0.5);
    // The chain multiplier sits beside the score while a chain holds.
    this.chainText = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '14px',
        fontStyle: '700',
        color: TEX.gold,
        stroke: TEX.bgDeep,
        strokeThickness: 3
      })
      .setOrigin(0, 0.5)
      .setVisible(false);
    this.chainShown = false;
    this.best = this.add
      .text(0, 0, 'Best 0', {
        fontFamily: FONT,
        fontSize: '14px',
        fontStyle: '600',
        color: TEX.ink2,
        stroke: TEX.bgDeep,
        strokeThickness: 3
      })
      .setOrigin(0, 0.5);
    this.phaseIcon = this.add.image(0, 0, 'icon-sun').setDisplaySize(20, 20).setTint(PAL.gold);
    // Lives left: a heart for each, drawn dim once spent.
    this.lives = [0, 1, 2].map(() => this.add.image(0, 0, 'icon-heart').setDisplaySize(18, 18).setTint(PAL.danger));
    // The gems gathered this run, on the line under the lives: the same cut gold
    // stone the pause card counts with, beside a bold count in gator gold edged
    // in deep swamp shadow, so the count is read over water and mud alike.
    this.gemHudIcon = this.add.image(0, 0, 'gem-gold').setDisplaySize(20, 20);
    this.gemHudText = this.add
      .text(0, 0, '0', {
        fontFamily: FONT,
        fontSize: '18px',
        fontStyle: '700',
        color: TEX.gold,
        stroke: TEX.bgDeep,
        strokeThickness: 3
      })
      .setOrigin(0, 0.5);
    this.gemHudCount = 0;
    this.gemHudBase = 1;
    this.gemHudPop = null;
    this.pauseIcon = this.add.image(0, 0, 'icon-pause').setDisplaySize(24, 24).setTint(PAL.ink).setDepth(12);
    // The sound toggle sits beside the pause button.
    this.soundIcon = this.add
      .image(0, 0, 'icon-volume-2')
      .setDisplaySize(22, 22)
      .setTint(PAL.ink)
      .setDepth(12);
    this.tongueIcon = this.add
      .image(0, 0, 'icon-crosshair')
      .setDisplaySize(30, 30)
      .setTint(PAL.ink)
      .setVisible(this.touch);
    this.hopIcon = this.add
      .image(0, 0, 'icon-chevrons-up')
      .setDisplaySize(24, 24)
      .setTint(PAL.ink)
      .setVisible(this.touch);
    this.diveIcon = this.add
      .image(0, 0, 'icon-chevrons-down')
      .setDisplaySize(24, 24)
      .setTint(PAL.ink)
      .setVisible(this.touch);
    this.msgTitle = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '36px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.msgSub = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '18px',
        color: TEX.ink2,
        align: 'center',
        wordWrap: { width: 320 },
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    // The swamp's challenge, on a compact card across the pause card: the
    // Challenge label over what this level asks for on the left, how far the run
    // has got with it and the gems it pays on the right. It is said briefly at
    // the foot of the screen when it is picked, and read here after that, so the
    // playfield is never taken up by it.
    this.goalHead = this.add
      .text(0, 0, 'Challenge', {
        fontFamily: FONT,
        fontSize: '10px',
        fontStyle: '700',
        color: TEX.ink2,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);
    this.goalLine = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '600',
        color: TEX.goldHi,
        align: 'left',
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);
    this.goalProgress = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '700',
        color: TEX.ink2,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(1, 0.5)
      .setDepth(11)
      .setVisible(false);
    this.goalGemIcon = this.add.image(0, 0, 'gem-gold').setDepth(11).setVisible(false);
    this.goalGemText = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '700',
        color: TEX.gold,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);
    // The HUD display and tutorial settings, each in their own pill at the foot
    // of the pause card. Turning the tutorial on also enables strategy tips.
    this.viewBtn = { x: 0, y: 0, w: 0, h: 0 };
    this.viewGfx = this.add.graphics().setDepth(11);
    this.viewIcon = this.add.image(0, 0, 'icon-eye').setDepth(12).setVisible(false);
    this.viewLabel = this.add
      .text(0, 0, 'HUD On', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '700',
        color: TEX.ink,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.tutBtn = { x: 0, y: 0, w: 0, h: 0 };
    this.tutIcon = this.add.image(0, 0, 'icon-graduation-cap').setDepth(12).setVisible(false);
    this.tutLabel = this.add
      .text(0, 0, 'Tutorial On', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '700',
        color: TEX.ink,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.tipsBtn = { x: 0, y: 0, w: 0, h: 0 };
    this.tipsIcon = this.add.image(0, 0, 'icon-lightbulb').setDepth(12).setVisible(false);
    this.tipsLabel = this.add
      .text(0, 0, 'Tips On', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '700',
        color: TEX.ink,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    // The one button at the foot of the pause card: Resume, the card's bright
    // frog lime button, centred across it. The way home sits with the utility
    // buttons at the card's top-left, and the X alone at its top-right, so the
    // foot carries nothing but the way back to the run.
    this.resumeBtn = { x: 0, y: 0, w: 0, h: 0 };
    this.resumeIcon = this.add.image(0, 0, 'icon-play').setTint(PAL.inkGold).setDepth(12).setVisible(false);
    this.resumeText = this.add
      .text(0, 0, 'Resume', {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: '700',
        color: TEX.inkGold,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    // The challenge of the swamp is said at the foot of the screen when it is
    // picked, and read on the pause card after that, so nothing of it stays on
    // the playfield. The run summary, which takes the place of the game-over text: the frog,
    // the run's score and the best, the run's tallies, then two buttons.
    this.sumGfx = this.add.graphics().setDepth(11);
    this.sumFrog = this.add.image(0, 0, frogTexture()).setDepth(11).setVisible(false);
    // The run's rank: a round badge with its symbol, and its name under it.
    this.sumBadge = this.add.graphics().setDepth(11);
    this.sumBadgeIcon = this.add
      .image(0, 0, 'icon-star')
      .setDisplaySize(22, 22)
      .setTint(PAL.gold)
      .setDepth(11)
      .setVisible(false);
    this.sumRank = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.sumScore = this.add
      .text(0, 0, '0', { fontFamily: FONT, fontSize: '54px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.sumBest = this.add
      .text(0, 0, 'Best 0', { fontFamily: FONT, fontSize: '17px', fontStyle: '600', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.sumNew = this.add
      .text(0, 0, 'New Best', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    // The bullfrog level the run climbed to, said under the best score so the
    // final score tells how far the run got as well as what it earned.
    this.sumLevel = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: TEX.ink2 })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    // A run that reached a rank the device had never reached earns its skin, and
    // the summary says so under the new-best line.
    this.sumSkin = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.sumRows = ['Gems Collected', 'Creatures Eaten', 'Time Survived'].map((label) => ({
      label: this.add
        .text(0, 0, label, { fontFamily: FONT, fontSize: '16px', color: TEX.ink2 })
        .setOrigin(0, 0.5)
        .setDepth(11)
        .setVisible(false),
      value: this.add
        .text(0, 0, '0', { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: TEX.ink })
        .setOrigin(1, 0.5)
        .setDepth(11)
        .setVisible(false)
    }));
    this.sumButtons = [];
    this.retryIcon = this.add.image(0, 0, 'icon-rotate-ccw').setTint(PAL.inkGold).setDepth(12).setVisible(false);
    this.titleIcon = this.add.image(0, 0, 'icon-home').setTint(PAL.ink2).setDepth(12).setVisible(false);
    // The optional reward on the run summary, one at a time: the offer in gold,
    // and "No thanks" beside it. It is answered by these two taps alone, so no
    // card of its own ever stops the run to ask.
    this.rewardGfx = this.add.graphics().setDepth(11);
    this.rewardBtn = { x: 0, y: 0, w: 0, h: 0 };
    this.noThanksBtn = { x: 0, y: 0, w: 0, h: 0 };
    this.rewardText = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.inkGold })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
    this.noThanks = this.add
      .text(0, 0, 'No Thanks', { fontFamily: FONT, fontSize: '12px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
    // The pop-up for the special morph a long run's gift ad unlocks: the number,
    // the frog in the new morph, its name and rarity, a gold Wear it and an X.
    // It sits over the summary until it is answered, and the page behind it
    // answers nothing.
    this.giftGfx = this.add.graphics().setDepth(30).setVisible(false);
    this.giftTitle = this.add
      .text(0, 0, 'MORPH UNLOCKED', { fontFamily: FONT, fontSize: '11px', fontStyle: '700', color: TEX.inkGold })
      .setOrigin(0.5)
      .setDepth(32)
      .setVisible(false);
    this.giftNum = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0.5)
      .setDepth(32)
      .setVisible(false);
    this.giftFrog = this.add.image(0, 0, frogTexture()).setDepth(32).setVisible(false);
    this.giftName = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '22px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(32)
      .setVisible(false);
    this.giftFamily = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '11px', fontStyle: '600', color: TEX.ink3 })
      .setOrigin(0.5)
      .setDepth(32)
      .setVisible(false);
    // The words the full collection says under its family, when a long run's
    // gift is the one that completes every morph.
    this.giftNote = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '600', color: TEX.ink2, align: 'center' })
      .setOrigin(0.5)
      .setDepth(32)
      .setVisible(false);
    this.giftWear = this.add
      .text(0, 0, 'Wear It', { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: TEX.inkGold })
      .setOrigin(0.5)
      .setDepth(32)
      .setVisible(false);
    this.giftClose = this.add.image(0, 0, 'icon-x').setDisplaySize(16, 16).setTint(PAL.ink).setDepth(32).setVisible(false);
    this.giftBox = null;
    this.giftWearBox = null;
    this.giftCloseBox = null;
    // A line flashed over the middle of the screen, for what has just happened
    // and would be lost in the tip at the foot: a heart given back is news the
    // player must see, and the tip's line belongs to the guided first run.
    this.flashText = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '20px',
        fontStyle: '700',
        color: TEX.gold,
        stroke: TEX.bgDeep,
        strokeThickness: 4,
        align: 'center'
      })
      .setOrigin(0.5)
      .setDepth(13)
      .setVisible(false);
    this.flashTween = null;
    // The score is counted up to what it has become, so a gain is seen growing
    // rather than only appearing; the summary counts its score the same way.
    this.scoreShown = 0;
    this.scoreTarget = 0;
    this.scoreTween = null;
    this.sumShown = 0;
    this.sumWasShown = false;
    this.sumTween = null;
    this.scoreTextShown = '';
    this.bestTextShown = '';
    this.phaseNight = null;
    this.sumBadgeKey = null;
    this.chainValue = 0;
    this.viewKey = '';
    // The mark of a tap: the button pushed in, over the card, for a moment.
    this.pressGfx = this.add.graphics().setDepth(14);
    this.pressTimer = null;
    // The guided first run's skip button: a small round button on the lesson
    // card that passes the step being taught, so every lesson can be skipped.
    // Its symbol sits over the mark of the press, on the same layer.
    this.skipBtn = null;
    this.skipIcon = this.add
      .image(0, 0, 'icon-skip-forward')
      .setTint(PAL.ink)
      .setDepth(14)
      .setVisible(false);
    // The lesson card's back button: the same round gold-rimmed button beside
    // the skip one, going back a lesson so a line that went by too fast can be
    // read again. The first lesson has none before it.
    this.backBtn = null;
    this.backIcon = this.add
      .image(0, 0, 'icon-chevron-left')
      .setTint(PAL.ink)
      .setDepth(14)
      .setVisible(false);
    // The lesson card's own badge: the cap symbol in a gold-rimmed round on the
    // card's left end, so the card reads at a glance as the tutorial speaking.
    // A new lesson springs in from its edge, so the change is seen.
    this.lessonBadge = this.add
      .image(0, 0, 'icon-graduation-cap')
      .setTint(PAL.goldHi)
      .setDepth(14)
      .setVisible(false);
    this.lessonShown = '';
    // The coach card's own state: a swamp tip said in the same card, the gold
    // flash and breathing glow that draw a missed lesson back, the slide out
    // upward when a card is done, and the ring round the control a lesson is
    // about. One card is on the screen at a time; a lesson beats a tip.
    this.tipCard = '';
    this.tipCardUntil = 0;
    this.cardKey = '';
    this.cardLayout = null;
    this.cardPrev = null;
    this.cardExit = 0;
    this.cardFlash = 0;
    this.cardPulse = 0;
    this.cardNextPulse = 0;
    this.coachRect = null;
    this.ringGfx = this.add.graphics().setDepth(12.5);
    // The width and the size the lesson's words were last wrapped and set at:
    // setting them again redraws the text on its canvas, so they are only set
    // when the card has really changed.
    this.lessonWrap = 0;
    this.lessonFont = 0;
    // The gems a reward saved, counted up in the offer's own pill as soon as it
    // is given, and the moment that count stops being shown.
    this.gemShown = 0;
    this.gemFlashUntil = 0;
    this.gemFlash = 0;
    // The offer on the summary, and when the one now standing appeared: a fresh
    // offer takes the place of the one just answered, in the same spot, so its
    // buttons wait a moment before they take a tap.
    this.offerKindSeen = null;
    this.offerAt = 0;
    // Set while the summary's interstitial is open, so a second tap cannot
    // start another run underneath it. Stays false when ads are off.
    this.summaryBreak = false;
    this.sumK = 1;
    // Everything the run summary draws, so the whole of it can be drawn quieter
    // for the moment after the frog dies, while none of it answers yet.
    this.sumParts = [
      this.sumGfx,
      this.sumFrog,
      this.sumBadge,
      this.sumBadgeIcon,
      this.sumRank,
      this.sumScore,
      this.sumBest,
      this.sumLevel,
      this.sumNew,
      this.sumSkin,
      this.retryIcon,
      this.titleIcon,
      this.rewardGfx,
      this.rewardText,
      this.noThanks,
      ...this.sumRows.flatMap((row) => [row.label, row.value])
    ];
    this.sumAlpha = 1;
    // The moment a reward is given is said in the tip, so nothing of it stands
    // on the screen but the offer itself.
    onRewardMoment(() => {
      this.say('Bonus!', 2);
      sfx.chime();
    });

    // The pause screen's upgrade menu: the gem count, then a row per upgrade
    // with its gems of levels and what the next one costs. The count is read with
    // the same cut gold stone the rows take their price in.
    this.gemIcon = this.add.image(0, 0, 'gem-gold').setDisplaySize(20, 20);
    this.gemIcon.setDepth(11).setVisible(false);
    this.gemLine = this.add
      .text(0, 0, '0', { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);
    this.pips = this.add.graphics().setDepth(11);
    // The card's three utility buttons: how to play, restart and the way home,
    // in a neat row at its top-left, and the way out alone in its top-right
    // corner, so a tap meant to close the card can never land on Home. Restart
    // and Home end the run, so each asks before it goes.
    this.helpBtn = { x: 0, y: 0, r: 0 };
    this.helpIcon = this.add
      .image(0, 0, 'icon-book-open')
      .setTint(PAL.ink2)
      .setDepth(12)
      .setVisible(false);
    this.restartBtn = { x: 0, y: 0, r: 0 };
    this.restartIcon = this.add
      .image(0, 0, 'icon-rotate-ccw')
      .setTint(PAL.ink2)
      .setDepth(12)
      .setVisible(false);
    this.exitBtn = { x: 0, y: 0, r: 0 };
    this.exitIcon = this.add
      .image(0, 0, 'icon-x')
      .setTint(PAL.ink2)
      .setDepth(12)
      .setVisible(false);
    // Beside how to play and the restart, the way home: the start screen, where
    // the frog's skin is picked. It ends the run, so it asks before it goes.
    this.homeBtn = { x: 0, y: 0, r: 0 };
    this.homeIcon = this.add.image(0, 0, 'icon-home').setTint(PAL.ink2).setDepth(12).setVisible(false);
    this.confirming = false;
    // Which of the card's two ends asked: 'restart' the run again, or 'title' the
    // start screen.
    this.confirmKind = 'restart';
    this.confirmGfx = this.add.graphics().setDepth(12);
    this.confirmTitle = this.add
      .text(0, 0, 'Restart the run?', {
        fontFamily: FONT,
        fontSize: '26px',
        fontStyle: '700',
        color: TEX.ink
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
    this.confirmSub = this.add
      .text(0, 0, 'This swamp starts again from the beginning.', {
        fontFamily: FONT,
        fontSize: '14px',
        color: TEX.ink2,
        align: 'center'
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
    this.confirmButtons = [];
    this.confirmYes = this.add
      .text(0, 0, 'Restart', {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: '700',
        color: TEX.inkGold,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
    this.confirmNo = this.add
      .text(0, 0, 'Cancel', {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: '700',
        color: TEX.ink,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
    // The heading of the rows, on the left of its own row with the gem badge at
    // the right of it, so the card reads from the top down without a row of its
    // own taking up the middle.
    this.section = this.add
      .text(0, 0, 'Spend Gems', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '700',
        color: TEX.ink2,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);
    // The tongue upgrades, the hop and Iron hide, each on its own row. Every
    // track now carries five levels, like the stronger lash always did; the
    // firefly lure is not a track at all but one light bought again and again,
    // so it has a strip of its own under the rows.
    this.rows = UPGRADES.map((u) => ({
      key: u.key,
      max: u.max,
      y: 0,
      label: this.add
        .text(0, 0, u.label, {
          fontFamily: FONT,
          fontSize: '16px',
          color: TEX.ink,
          padding: { left: 0, right: 0, top: 2, bottom: 5 }
        })
        .setOrigin(0, 0.5)
        .setDepth(11)
        .setVisible(false),
      cost: this.add
        .text(0, 0, '', {
          fontFamily: FONT,
          fontSize: '14px',
          fontStyle: '600',
          color: TEX.gold,
          padding: { left: 0, right: 0, top: 2, bottom: 5 }
        })
        .setOrigin(1, 0.5)
        .setDepth(11)
        .setVisible(false)
    }));
    // The firefly lure: one light, bought again and again at one price, so it
    // has no pips and is never "Max". Its strip holds a gold flame, its name,
    // the price and a burn bar that drains as its minutes are spent, ringed in
    // gold like the challenge's panel so it reads as something other than one
    // more row.
    this.lureBox = { x: 0, y: 0, w: 0, h: 0 };
    this.lureBar = { x: 0, y: 0, w: 0, h: 0 };
    this.lureIcon = this.add
      .image(0, 0, 'icon-flame')
      .setTint(PAL.special)
      .setDepth(11)
      .setVisible(false);
    this.lureLabel = this.add
      .text(0, 0, LURE_LABEL, {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: '700',
        color: TEX.ink,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);
    this.lureCost = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '14px',
        fontStyle: '600',
        color: TEX.gold,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(1, 0.5)
      .setDepth(11)
      .setVisible(false);
    this.lureTime = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '700',
        color: TEX.goldHi,
        padding: { left: 0, right: 0, top: 2, bottom: 5 }
      })
      .setOrigin(1, 0.5)
      .setDepth(11)
      .setVisible(false);

    const kb = this.input.keyboard;
    kb.addCapture('SPACE,UP,DOWN,LEFT,RIGHT');
    this.cursors = kb.createCursorKeys();
    this.wasd = kb.addKeys('W,A,S,D');
    this.keyP = kb.addKey('P');
    this.keyEsc = kb.addKey('ESC');
    this.keyR = kb.addKey('R');
    this.keyEnter = kb.addKey('ENTER');
    this.key1 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE);
    this.key2 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO);
    this.key3 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE);
    this.key4 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR);
    this.key5 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.FIVE);
    this.key6 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SIX);
    this.key7 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SEVEN);
    this.key8 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.EIGHT);
    this.keyDive = kb.addKey('C');
    this.keyMute = kb.addKey('M');
    this.keyHelp = kb.addKey('H');
    this.keyTitle = kb.addKey('T');
    this.keyView = kb.addKey('V');
    this.keyTips = kb.addKey('I');
    // + and − step the view by the map, from the keys as from its buttons.
    this.keyZoomIn = kb.addKey(Phaser.Input.Keyboard.KeyCodes.PLUS);
    this.keyZoomOut = kb.addKey(Phaser.Input.Keyboard.KeyCodes.MINUS);
    this.keyLesson = kb.addKey('L');
    // K skips the lesson being taught, as the skip button on its card does, and
    // J goes back to the one before it.
    this.keySkip = kb.addKey('K');
    this.keyBack = kb.addKey('J');
    // The optional reward of the run summary is answered from the keyboard as by
    // a tap: yes, or no thanks.
    this.keyNo = kb.addKey('N');

    // The right mouse button hops, so the browser's own menu never stands over
    // the swamp when it is pressed: the game is played with the mouse alone.
    if (this.input.mouse) this.input.mouse.disableContextMenu();
    // The taps are read in the safe area's box, so the same handlers answer a
    // finger lifted on the page and one lifted off it: the controls are never
    // left held down by a finger the page no longer sees.
    this.onPointerDown = (p) => this.onDown(this.local(p));
    this.onPointerMove = (p) => this.onMove(this.local(p));
    this.onPointerUp = (p) => this.onUp(this.local(p));
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointerupoutside', this.onPointerUp, this);
    this.input.on('pointercancel', this.onPointerUp, this);
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      this.input.off('pointerdown', this.onPointerDown, this);
      this.input.off('pointermove', this.onPointerMove, this);
      this.input.off('pointerup', this.onPointerUp, this);
      this.input.off('pointerupoutside', this.onPointerUp, this);
      this.input.off('pointercancel', this.onPointerUp, this);
    });
    this.layout(this.scale.gameSize);
  }

  // A tap arrives in the page's own pixels, and everything this screen lays out —
  // the readings, the minimap, the pause card, the controls — sits inside the safe
  // area, so the tap is moved into that box before it is answered. The camera is
  // shifted onto the same box, so what is pressed is what was drawn there.
  local(p) {
    return { x: p.x - (this.sx || 0), y: p.y - (this.sy || 0), id: p.id, button: p.button };
  }

  // The view's buttons, drawn as the swamp's own controls are: a translucent dark
  // disc and a pale rim for each, with its symbol on it. The one that cannot go
  // further — the nearer at the closest step, the farther at the widest — is drawn
  // quiet, and so is the reset when the view is already the standard one, so the
  // cluster always says at a glance where the view stands.
  drawView(show) {
    const g = this.zoomGfx;
    const viewKey = `${show ? 1 : 0}|${this.viewR}|${this.viewResetR}|${this.viewStep}|${this.viewX}|${this.viewInY}|${this.viewOutY}|${this.viewResetY}`;
    if (viewKey === this.viewKey) return;
    this.viewKey = viewKey;
    g.clear();
    const r = this.viewR;
    const rr = this.viewResetR;
    const last = ZOOM_STEPS.length - 1;
    const parts = [
      { y: this.viewInY, r, glyph: r * 1.15, icon: this.zoomInIcon, quiet: this.viewStep >= last },
      { y: this.viewOutY, r, glyph: r * 1.15, icon: this.zoomOutIcon, quiet: this.viewStep <= 0 },
      {
        y: this.viewResetY,
        r: rr,
        glyph: rr * 1.45,
        icon: this.zoomResetIcon,
        quiet: this.viewStep === DEFAULT_ZOOM
      }
    ];
    this.zoomGfx.setVisible(!!show && !!r);
    for (const part of parts) {
      part.icon.setVisible(!!show && !!r);
      if (!show || !r) continue;
      g.fillStyle(PAL.panelLo, 0.45);
      g.fillCircle(this.viewX, part.y, part.r);
      g.lineStyle(1.6, PAL.line, part.quiet ? 0.35 : 0.5);
      g.strokeCircle(this.viewX, part.y, part.r);
      part.icon
        .setPosition(this.viewX, part.y)
        .setDisplaySize(part.glyph, part.glyph)
        .setAlpha(part.quiet ? 0.38 : 1);
    }
  }

  // A point on one of the view's buttons, or null: 'in' nearer, 'out' farther, or
  // 'reset' back to the standard view. The swamp asks this before it takes a tap
  // for a lash, so a press on them is theirs alone.
  onZoom(x, y) {
    const r = this.viewR;
    if (!r) return null;
    const far = r + 6;
    if (Math.hypot(x - this.viewX, y - this.viewInY) < far) return 'in';
    if (Math.hypot(x - this.viewX, y - this.viewOutY) < far) return 'out';
    if (Math.hypot(x - this.viewX, y - this.viewResetY) < (this.viewResetR || r) + 6) return 'reset';
    return null;
  }

  // One press of a view button: nearer, farther, or back to the standard view. The
  // swamp keeps the step and eases the camera to it; a press that cannot move the
  // view answers with nothing at all, so the ends hold however hard they are tapped.
  stepView(kind) {
    const last = ZOOM_STEPS.length - 1;
    const from = this.viewStep;
    let to = from;
    if (kind === 'in') to = Math.min(last, from + 1);
    else if (kind === 'out') to = Math.max(0, from - 1);
    else to = DEFAULT_ZOOM;
    if (to === from) return;
    this.viewStep = to;
    const swamp = this.scene.get('Swamp');
    if (swamp && swamp.setViewStep) swamp.setViewStep(to);
    const y = kind === 'in' ? this.viewInY : kind === 'out' ? this.viewOutY : this.viewResetY;
    const r = kind === 'reset' ? this.viewResetR : this.viewR;
    this.press({ x: this.viewX, y, r }, PAL.panelHi, PAL.lineHi, true);
    sfx.tap();
    haptic('tick');
    this.flash(`Zoom ${to + 1} of ${last + 1}`, 1.2);
  }

  layout({ width: pw, height: ph }) {
    // The picture fills the whole panel, so the swamp is drawn behind the status
    // bar and the home indicator; the readings, the cards and the controls keep
    // inside the safe area, which the camera is shifted onto. The panel's own size
    // is kept for the few things that belong to the screen rather than to the
    // safe part of it, such as the dim under the cards and the low-health glow.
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
    // The panel's own size for the controls and the readings: a tablet gets a
    // bigger pad, bigger buttons and bigger words, and a phone gets exactly what
    // it has always had.
    const ui = uiScale(w, h);
    this.ui = ui;
    const controls = this.touch ? controlLayout(w, h) : null;
    const band = controls ? controls.band : 0;
    this.bandH = band;
    this.overlay = !!(controls && controls.overlay);
    this.mapSize = MAP * ui;
    // The map is drawn again at the new size, since the swamp itself is the same
    // one it was: a tablet's map is the bigger for its bigger screen.
    this.mapTerrain = null;
    // The readings at the top left, in one column, sized to the panel. Every
    // icon and every word in the corner starts on the same left edge — the heart
    // and the health bar, the bug and the score, the day, the best and the lives
    // — so the corner reads straight down the screen instead of stepping in and
    // out of line.
    const ink = 16 * ui;
    this.heartIcon.setOrigin(0, 0.5).setPosition(ink, 26 * ui).setDisplaySize(20 * ui, 20 * ui);
    this.bugIcon.setOrigin(0, 0.5).setPosition(ink, 58 * ui).setDisplaySize(20 * ui, 20 * ui);
    this.score.setPosition(ink + 28 * ui, 58 * ui).setFontSize(`${Math.round(18 * ui)}px`);
    this.phaseIcon.setOrigin(0, 0.5).setPosition(ink, 90 * ui).setDisplaySize(20 * ui, 20 * ui);
    this.best.setPosition(ink, 122 * ui).setFontSize(`${Math.round(14 * ui)}px`);
    this.chainText.setFontSize(`${Math.round(14 * ui)}px`);
    this.lives.forEach((h, i) => {
      h.setOrigin(0, 0.5)
        .setPosition(ink + i * 22 * ui, 146 * ui)
        .setDisplaySize(18 * ui, 18 * ui);
    });
    // The gem count under the lives keeps the column's left edge, the stone at
    // the ink and the count at the same gap the bug's score has, so it reads
    // straight down and never shifts as the number grows.
    if (this.gemHudPop) {
      this.gemHudPop.stop();
      this.gemHudPop = null;
    }
    this.gemHudIcon.setOrigin(0, 0.5).setPosition(ink, 178 * ui).setDisplaySize(20 * ui, 20 * ui);
    this.gemHudText
      .setScale(1)
      .setPosition(ink + 28 * ui, 178 * ui)
      .setFontSize(`${Math.round(18 * ui)}px`);
    this.gemHudBase = this.gemHudIcon.scaleX;
    this.mapX = w - 16 * ui - this.mapSize;
    this.mapY = 72 * ui;
    // With the map put away, the bullfrog's bar rises to the top of the panel,
    // in the corner the map had, rather than hanging in the middle of the view.
    // It keeps below the pause and sound buttons, so it reaches over neither.
    this.bossY = this.lite ? 64 * ui : this.mapY + this.mapSize + 10 * ui;
    this.bossLv.setFontSize(`${Math.max(10, Math.round(11 * ui))}px`);
    this.bossBadge.setFontSize(`${Math.max(10, Math.round(11 * ui))}px`);
    this.healthNum.setFontSize(`${Math.max(10, Math.round(11 * ui))}px`);
    this.healthKey = '';
    this.bossKey = '';
    this.badgeKey = '';
    const tipY = controls && controls.overlay ? controls.joyY - controls.joyR - 30 * ui : h - band - 46 * ui;
    if (controls && controls.overlay && w > h) {
      // Sideways the tip sits in the gap between the pad and the buttons.
      const left = controls.joyX + controls.joyR + 12;
      const countdownLeft = this.mapX - 190 * ui;
      const right = Math.min(controls.diveX - controls.btnR - 12, countdownLeft - 8);
      const room = Math.max(96, right - left);
      this.tip.setWordWrapWidth(room).setPosition(left + room / 2, tipY);
    } else {
      this.tip.setWordWrapWidth(Math.min(w - 40, 340 * ui)).setPosition(w / 2, tipY);
    }
    this.tip.setFontSize(`${Math.max(12, Math.round(12.5 * ui))}px`);
    // The flashed line sits over the middle of the swamp, above the controls and
    // clear of the tip and of the guided first run's lesson, which is at the foot.
    this.flashText
      .setPosition(w / 2, (h - band) / 2)
      .setFontSize(`${Math.round(Phaser.Math.Clamp(w / 19, 15, 24) * Math.min(1.3, ui))}px`)
      .setWordWrapWidth(Math.min(w - 48, 360));
    // The map is drawn slightly transparent, so the swamp shows through it: it is
    // a hint of where things are, not a screen of its own.
    this.mapGfx.setAlpha(0.78).setPosition(this.mapX, this.mapY);
    this.mapWalls.setAlpha(0.92).setPosition(this.mapX, this.mapY);
    this.pauseX = w - 36 * ui;
    this.pauseY = 36 * ui;
    this.pauseIcon.setPosition(this.pauseX, this.pauseY).setDisplaySize(24 * ui, 24 * ui);
    this.soundX = w - 82 * ui;
    this.soundY = 36 * ui;
    this.soundIcon.setPosition(this.soundX, this.soundY).setDisplaySize(22 * ui, 22 * ui);
    // The view's buttons stand down the map's left edge, on the same band as the
    // map itself: the nearer and the farther at the top and the way back to the
    // standard view under them, smaller because it is reached for far less. They
    // are sized from the map, so a short panel that shrinks the map shrinks them
    // with it and they never reach over it. With the readings put away the map is
    // gone and the bullfrog's bar has taken that corner, so they step aside: the
    // same column, moved to the screen's right edge and dropped below the bar's
    // own line, out of its way and clear of the badge.
    this.viewR = Math.max(9, Math.min(14 * ui, this.mapSize * 0.17));
    const resetR = Math.max(7, Math.round(this.viewR * 0.72));
    this.viewResetR = resetR;
    const gapA = Math.max(3, Math.round(3 * ui));
    const gapB = Math.max(5, Math.round(5 * ui));
    const viewH = this.viewR * 4 + gapA + gapB + resetR * 2;
    this.viewX = this.lite ? w - 16 * ui - this.viewR : this.mapX - 8 * ui - this.viewR;
    let viewY = this.lite
      ? this.bossY + 34 * ui
      : this.mapY + Math.max(2 * ui, (this.mapSize - viewH) / 2);
    this.viewInY = viewY + this.viewR;
    viewY += this.viewR * 2 + gapA;
    this.viewOutY = viewY + this.viewR;
    viewY += this.viewR * 2 + gapB;
    this.viewResetY = viewY + resetR;
    // The controls float on the swamp in both shapes of panel: the pad in the
    // lower-left corner and the lash, hop and dive in a row along the lower
    // right, so the swamp fills the panel and more of it is seen. The buttons
    // stand apart far enough that the ring of dots a wound-up button draws round
    // itself (16 px past the button) never reaches the button beside it.
    const c = controls || {
      btnR: 32,
      joyR: 48,
      joyX: 60,
      joyY: h - 95,
      tongueX: w - 40,
      hopX: w - 110,
      diveX: w - 180,
      tongueY: h - 95,
      hopY: h - 95,
      diveY: h - 95
    };
    this.btnR = c.btnR;
    this.joyR = c.joyR;
    this.joyX = c.joyX;
    this.joyY = c.joyY;
    this.tongueX = c.tongueX;
    this.tongueY = c.tongueY;
    this.hopX = c.hopX;
    this.hopY = c.hopY;
    this.diveX = c.diveX;
    this.diveY = c.diveY;
    this.tongueIcon
      .setPosition(this.tongueX, this.tongueY)
      .setDisplaySize(this.btnR * 0.9, this.btnR * 0.9);
    this.hopIcon.setPosition(this.hopX, this.hopY).setDisplaySize(this.btnR * 0.75, this.btnR * 0.75);
    this.diveIcon.setPosition(this.diveX, this.diveY).setDisplaySize(this.btnR * 0.75, this.btnR * 0.75);
    this.band.setPosition(0, h - band);
    this.band.width = w;
    this.band.height = band;
    this.band.setVisible(band > 0);
    // The dim under the cards belongs to the whole screen: while the run is
    // paused or over, nothing of the swamp shows above the island or below the
    // home indicator either.
    this.dim.setPosition(this.fx, this.fy);
    this.dim.width = pw;
    this.dim.height = ph;
    this.w = w;
    this.h = h;
    // The coach card is measured again for the new panel.
    this.cardKey = '';
    this.placeTexts();
    this.layoutSummary();
    // The question's words are sized from the card that holds them, so a screen
    // measured again makes them again.
    this.confirmLabel = null;
  }

  // The pause panel: a card down the middle of the playfield, clear of the touch
  // band. It holds the title, the gem count and a card per upgrade. Its parts
  // are measured in turn from the top of the card, and the whole of it shrinks
  // on a short screen, so no line of it ever reaches another.
  placeTexts() {
    const { w, h } = this;
    const cx = w / 2;
    // The card is the panel's own size: a tablet's card is wider, so its rows
    // and its words have the room a thumb and an eye need at that size.
    const area = h - this.bandH;
    const bw = Math.min(w - 36, 360 * this.ui);
    // The column of the card, measured from its top: the title, the gem chip,
    // the challenge, the rows to buy, the lure's light, the hint, and the
    // screen setting at the foot. Every part sits inside the card, and every
    // part is spaced from the one before it with room for the glow round the
    // challenge and the lure, so no two boxes ever touch; the card is sized from
    // them.
    const need = 618;
    // The card never reaches the top row of the HUD: the pause and the sound sit
    // in the top-right corner, and the card's own way out sits at its top-right,
    // so the card starts below them and its column shrinks to fit under that,
    // however short the screen is.
    const TOP = 72;
    // On a short panel — a phone held sideways, above all — the card starts at the
    // very top of the area instead, since there is no room to keep it under the
    // corner buttons, and its column shrinks until its foot is inside the panel.
    const short = area < 460;
    const top0 = short ? 8 : TOP;
    // Upright, the controls float over the swamp at the foot of the panel, so
    // the card keeps above them: they are still seen under the dim, and nothing
    // of the card ever reaches over them.
    const upright = this.overlay && this.touch && w <= h;
    const topArea = upright ? Math.min(area, this.joyY - this.joyR - 8) : area;
    // The card fills what the panel can give it, at the panel's own size: a
    // tablet's card is the bigger for its bigger screen, and a phone's is exactly
    // what it has always been. The floor of the scale is low enough that the card
    // always comes back inside a short panel rather than running off its foot.
    const fitK = (baseNeed) => {
      let kk = Phaser.Math.Clamp((area - top0 - 8) / baseNeed, 0.3, this.ui || 1);
      if (upright) kk = Phaser.Math.Clamp(Math.min(kk, (topArea - top0 - 8) / baseNeed), 0.3, this.ui || 1);
      return kk;
    };
    let k = fitK(need);
    // The card's top-left corner holds its three utility buttons in a neat row —
    // 32 to 34 pixels across with an 8 pixel gap — and its top-right corner the
    // one X alone, so a tap meant to close the card can never land on Home. A
    // tap meant to start the run again or go home asks first either way.
    const rowAt = (kk) => {
      const hr = Math.max(16, Math.round(16 * kk));
      const step = hr * 2 + Math.max(7, Math.round(8 * kk));
      const helpX = cx - bw / 2 + 30 * kk;
      const restartX = helpX + step;
      const homeX = restartX + step;
      return {
        hr,
        help: { x: helpX, r: hr },
        restart: { x: restartX, r: hr },
        home: { x: homeX, r: hr },
        exit: { x: cx + bw / 2 - 30 * kk, r: hr }
      };
    };
    // The title is measured at its full size against the row: when it would come
    // within 14 pixels of the icons — a narrow portrait phone, above all — it
    // drops below the row instead, centred across the card, with the subtitle
    // and the rest of the column under it. The card grows by the room the stacked
    // header needs and shrinks to fit the screen as before.
    this.msgTitle.setText('Paused');
    const fitTitle = (kk, stackedMode) => {
      this.msgTitle.setFontSize(`${Math.round(30 * kk)}px`);
      const room = stackedMode ? Math.max(80 * kk, bw - 48 * kk) : Math.max(60 * kk, bw - 188 * kk);
      if (this.msgTitle.width > room) {
        const tsize = parseFloat(this.msgTitle.style.fontSize) || 30 * kk;
        this.msgTitle.setFontSize(`${Math.max(14, Math.floor((tsize * room) / this.msgTitle.width))}px`);
      }
    };
    const subSizeFor = (kk) => Math.max(11, Math.round(13 * kk));
    const headerFor = (kk, row) => {
      const titleTop = 30 * kk + row.hr + 9 * kk;
      const titleH = this.msgTitle.height;
      const subSize = subSizeFor(kk);
      this.msgSub.setFontSize(`${subSize}px`).setWordWrapWidth(Math.max(80, bw - 40 * kk));
      const subH = Math.max(this.msgSub.height || 0, Math.ceil(subSize * 1.3) + 7);
      const subTop = titleTop + titleH + 2 * kk;
      const headBottom = subTop + subH;
      return {
        titleTop,
        titleH,
        subTop,
        subH,
        headBottom,
        shift: Math.max(0, headBottom + 16 * kk - 80 * kk),
        rule: headBottom + 7 * kk
      };
    };
    let btns = rowAt(k);
    this.msgTitle.setFontSize(`${Math.round(30 * k)}px`);
    const naturalW = this.msgTitle.width;
    const stacked =
      cx - naturalW / 2 - (btns.home.x + btns.hr) < 14 * k ||
      btns.exit.x - btns.hr - (cx + naturalW / 2) < 14 * k;
    let head = null;
    if (stacked) {
      for (let i = 0; i < 4; i++) {
        btns = rowAt(k);
        fitTitle(k, true);
        head = headerFor(k, btns);
        const want = fitK(need + head.shift / k);
        if (Math.abs(want - k) < 0.001) break;
        k = want;
      }
      btns = rowAt(k);
      fitTitle(k, true);
      head = headerFor(k, btns);
    } else {
      fitTitle(k, false);
    }
    const shift = stacked ? head.shift : 0;
    const bh = need * k + shift;
    // The card is centred in what the panel gives it, and never reaches past the
    // foot of that area: on a short panel it starts at the top instead of below
    // the corner buttons, and its own foot stays inside the picture.
    const top = Phaser.Math.Clamp(topArea / 2 - bh / 2, top0, Math.max(top0, topArea - bh - 2));
    this.menuK = k;
    this.menuBox = { x: cx - bw / 2, y: top, w: bw, h: bh };
    const rowY = top + 30 * k;
    this.helpBtn = { x: btns.help.x, y: rowY, r: btns.hr };
    this.helpIcon.setPosition(this.helpBtn.x, this.helpBtn.y).setDisplaySize(18 * k, 18 * k);
    this.restartBtn = { x: btns.restart.x, y: rowY, r: btns.hr };
    this.restartIcon.setPosition(this.restartBtn.x, this.restartBtn.y).setDisplaySize(18 * k, 18 * k);
    this.homeBtn = { x: btns.home.x, y: rowY, r: btns.hr };
    this.homeIcon.setPosition(this.homeBtn.x, this.homeBtn.y).setDisplaySize(17 * k, 17 * k);
    this.exitBtn = { x: btns.exit.x, y: rowY, r: btns.hr };
    this.exitIcon.setPosition(this.exitBtn.x, this.exitBtn.y).setDisplaySize(16 * k, 16 * k);
    // The header in its two forms: beside the icon row on a wide card, or centred
    // below it on a narrow one — the subtitle tucked under the title, and the
    // gold rule sitting between the header and the column beneath it.
    if (stacked) {
      this.msgTitle.setPosition(cx, top + head.titleTop + head.titleH / 2);
      this.msgSub.setPosition(cx, top + head.subTop + head.subH / 2);
      this.pauseRuleY = top + head.rule;
    } else {
      this.msgSub.setFontSize(`${subSizeFor(k)}px`).setWordWrapWidth(Math.max(80, bw - 40 * k));
      this.msgTitle.setPosition(cx, rowY);
      this.msgSub.setPosition(cx, top + 54 * k);
      this.pauseRuleY = top + 70 * k;
    }
    // The challenge of this swamp, on a compact card across the pause card: the
    // Challenge label and what it asks for on the left, how far the run has got
    // with it and its gems on the right, so the whole of it is read at a glance
    // and takes barely half the height it did.
    const gx = cx - bw / 2 + 14 * k;
    const gy = top + 80 * k + shift;
    const gw = bw - 28 * k;
    const gh = 52 * k;
    this.goalBox = { x: gx, y: gy, w: gw, h: gh };
    this.goalHead
      .setOrigin(0, 0.5)
      .setPosition(gx + 12 * k, gy + 11 * k)
      .setFontSize(`${Math.max(9, Math.round(10 * k))}px`)
      .setLetterSpacing(Math.max(1, 1.6 * k));
    const rightW = 62 * k;
    const leftW = Math.max(60 * k, gw - 24 * k - rightW);
    this.goalLine
      .setOrigin(0, 0.5)
      .setPosition(gx + 12 * k, gy + 31 * k)
      .setFontSize(`${Math.max(10, Math.round(12 * k))}px`)
      .setWordWrapWidth(leftW);
    this.goalProgress.setPosition(gx + gw - 12 * k, gy + 12 * k).setFontSize(`${Math.max(10, Math.round(12 * k))}px`);
    this.goalReward = { x: gx + gw - 12 * k - 50 * k, y: gy + 26 * k, w: 50 * k, h: 22 * k };
    this.goalGemIcon
      .setPosition(this.goalReward.x + 13 * k, this.goalReward.y + this.goalReward.h / 2)
      .setDisplaySize(12 * k, 12 * k);
    this.goalGemText
      .setPosition(this.goalReward.x + 22 * k, this.goalReward.y + this.goalReward.h / 2)
      .setFontSize(`${Math.max(10, Math.round(12 * k))}px`);
    // The gem count and the Spend Gems heading share one row: the heading at
    // the left of the card and the gem badge at its right, so no row of its own
    // takes up the middle of the card.
    const sy = top + 154 * k + shift;
    this.section
      .setOrigin(0, 0.5)
      .setPosition(cx - bw / 2 + 22 * k, sy)
      .setFontSize(`${Math.max(10, Math.round(12 * k))}px`)
      .setLetterSpacing(Math.max(1, 1.8 * k));
    const badgeW = 40 * k;
    this.gemBadge = { x: cx + bw / 2 - 22 * k - badgeW, y: sy - 11 * k, w: badgeW, h: 22 * k };
    this.gemIcon.setPosition(this.gemBadge.x + 14 * k, sy).setDisplaySize(13 * k, 13 * k);
    this.gemLine
      .setOrigin(1, 0.5)
      .setPosition(this.gemBadge.x + badgeW - 8 * k, sy)
      .setFontSize(`${Math.max(11, Math.round(13 * k))}px`);
    this.pipX = cx + 10 * k;
    // The rows fill the card between the section and the lure's strip, seven of
    // them now, each still tall enough for a thumb to find it: the band spreads
    // a little further so the pitch keeps its room.
    const first = top + 188 * k + shift;
    const last = top + 410 * k + shift;
    this.rowGap = (last - first) / Math.max(1, this.rows.length - 1);
    this.rows.forEach((row, i) => {
      row.y = first + i * this.rowGap;
      row.label.setPosition(this.menuBox.x + 22 * k, row.y).setFontSize(`${Math.round(16 * k)}px`);
      row.cost.setPosition(this.menuBox.x + bw - 22 * k, row.y).setFontSize(`${Math.round(14 * k)}px`);
    });
    // The firefly lure's strip, under the rows and clear of the glow round it:
    // its name and its price on the first line, its burn bar and the time left
    // on the second. The bar is as wide as the strip at this screen's size,
    // with room at its right for "Not lit", so no word ever runs into it.
    const lbx = this.menuBox.x + 14 * k;
    const lby = top + 432 * k + shift;
    const lbw = bw - 28 * k;
    const lbh = 54 * k;
    this.lureBox = { x: lbx, y: lby, w: lbw, h: lbh };
    this.lureIcon.setPosition(lbx + 22 * k, lby + 17 * k).setDisplaySize(16 * k, 16 * k);
    this.lureLabel.setPosition(lbx + 36 * k, lby + 17 * k).setFontSize(`${Math.round(15 * k)}px`);
    this.lureCost.setPosition(lbx + lbw - 14 * k, lby + 17 * k).setFontSize(`${Math.round(14 * k)}px`);
    const barH = Math.max(4, 8 * k);
    this.lureBar = {
      x: lbx + 14 * k,
      y: lby + 40 * k - barH / 2,
      w: lbw - 28 * k - 50 * k,
      h: barH
    };
    this.lureTime
      .setPosition(lbx + lbw - 14 * k, lby + 40 * k)
      .setFontSize(`${Math.max(10, Math.round(12 * k))}px`);
    // Three compact setting pills: the HUD, the guided tutorial and strategy
    // tips. The row stays inside the card even on a narrow phone.
    const gap = 6 * k;
    const pw = Math.min(112 * k, (bw - 32 * k - gap * 2) / 3);
    const ph = 34 * k;
    const px = cx - (pw * 1.5 + gap);
    const ty = top + 504 * k + shift;
    this.viewBtn = { x: px, y: ty, w: pw, h: ph };
    this.tutBtn = { x: px + pw + gap, y: ty, w: pw, h: ph };
    this.tipsBtn = { x: px + (pw + gap) * 2, y: ty, w: pw, h: ph };
    const settingFont = `${Math.max(9, Math.round(11 * k))}px`;
    for (const [button, icon, label] of [
      [this.viewBtn, this.viewIcon, this.viewLabel],
      [this.tutBtn, this.tutIcon, this.tutLabel],
      [this.tipsBtn, this.tipsIcon, this.tipsLabel]
    ]) {
      label.setFontSize(settingFont);
      centerSettingContent(button, icon, label, k);
    }
    // The card's foot below the settings: Resume, the one bright frog lime
    // button, centred across the card and wide enough to take a thumb, with
    // generous room above it and clear of the card's rim below.
    const wbtnW = Math.min(260 * k, bw - 40 * k);
    const wbtnH = 44 * k;
    const wbtnY = top + 558 * k + shift;
    this.resumeBtn = { x: cx - wbtnW / 2, y: wbtnY, w: wbtnW, h: wbtnH };
    const wIcon = wbtnH * 0.38;
    const wfs = `${Math.max(12, Math.round(16 * k))}px`;
    this.resumeText.setFontSize(wfs);
    const rw = wIcon + 8 * k + this.resumeText.width;
    const rx = cx - rw / 2;
    this.resumeIcon.setPosition(rx + wIcon / 2, wbtnY + wbtnH / 2).setDisplaySize(wIcon, wIcon);
    this.resumeText.setPosition(rx + wIcon + 8 * k + this.resumeText.width / 2, wbtnY + wbtnH / 2);

    // The card that asks before the run is started again, over the pause card.
    const cbw = Math.min(w - 48, 320);
    const cbh = 220 * k;
    const ctop = area / 2 - cbh / 2;
    this.confirmBox = { x: cx - cbw / 2, y: ctop, w: cbw, h: cbh };
    this.confirmTitle.setPosition(cx, ctop + 44 * k).setFontSize(`${Math.round(26 * k)}px`);
    this.confirmSub
      .setPosition(cx, ctop + 96 * k)
      .setFontSize(`${Math.round(14 * k)}px`)
      .setWordWrapWidth(cbw - 48 * k);
    const btnW = Math.min(120 * k, (cbw - 60) / 2);
    const btnH = 44 * k;
    const btnY = ctop + cbh - 44 * k;
    this.confirmButtons = [
      { key: 'restart', x: cx - btnW / 2 - 8 * k, y: btnY, w: btnW, h: btnH },
      { key: 'cancel', x: cx + btnW / 2 + 8 * k, y: btnY, w: btnW, h: btnH }
    ];
    this.confirmYes
      .setPosition(this.confirmButtons[0].x, btnY)
      .setFontSize(`${Math.round(16 * k)}px`);
    this.confirmNo
      .setPosition(this.confirmButtons[1].x, btnY)
      .setFontSize(`${Math.round(16 * k)}px`);
  }

  // The pause card: a dark midnight bayou water frame raised over the dim
  // deepest swamp shadow, with a crisp splash cyan border and a gold rule under
  // the header. The challenge is one compact card, the upgrade rows and the
  // firefly lure the player can buy right now stand out in brighter water with
  // crisp teal rims, the ones it cannot yet afford stay muted on the deepest
  // card, and the one bright button at the foot says Resume in frog lime.
  drawPauseMenu(menu, st) {
    const g = this.menuGfx;
    g.clear();
    if (!menu) return;
    const b = this.menuBox;
    const k = this.menuK || 1;
    const cx = this.w / 2;
    g.fillStyle(PAL.bgDeep, 0.5);
    g.fillRoundedRect(b.x - 4, b.y + 8, b.w + 8, b.h + 4, 28 * k);
    g.fillStyle(PAL.panel, 0.98);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, 24 * k);
    facePill(g, b, 24 * k, 0.14);
    g.lineStyle(1.8, PAL.lineHi, 0.55);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, 24 * k);
    g.lineStyle(1.5, PAL.gold, 0.35);
    const ruleY = this.pauseRuleY !== undefined ? this.pauseRuleY : b.y + 70 * k;
    g.lineBetween(b.x + 24 * k, ruleY, b.x + b.w - 24 * k, ruleY);
    // The gem badge at the right end of the Spend Gems row: a tight chip that
    // hugs the cut gold stone and the count, so the chip leaves no empty gap
    // after the number and always ends at the same edge of the card.
    const gb = this.gemBadge;
    if (gb) {
      if (st) {
        const gemsText = st.gems.toLocaleString('en-US');
        if (this.gemLine.text !== gemsText) this.gemLine.setText(gemsText);
      }
      const iconW = 13 * k;
      const w = 16 * k + iconW + 5 * k + this.gemLine.width;
      const h = gb.h;
      const right = gb.x + gb.w;
      const x = right - w;
      const y = gb.y;
      this.gemBadge = { x, y, w, h };
      this.gemIcon.setPosition(x + 8 * k + iconW / 2, y + h / 2).setDisplaySize(iconW, iconW);
      this.gemLine.setPosition(x + w - 8 * k, y + h / 2);
      g.fillStyle(PAL.panelLo, 0.95);
      g.fillRoundedRect(x, y, w, h, h / 2);
      g.lineStyle(1.4, PAL.line, 0.5);
      g.strokeRoundedRect(x, y, w, h, h / 2);
    }
    // A dark card per upgrade row, sized to the gap between rows. One the
    // player can buy right now stands out in brighter midnight bayou water with
    // a crisp splash cyan rim, so what is tappable is seen at a glance; one it
    // cannot be bought yet stays muted on the deepest card at a little over
    // half its strength, so it never competes with it.
    const rh = Math.min(46, (this.rowGap || 46) - 6 * k);
    const up = st && st.upgrades ? st.upgrades : null;
    for (let i = 0; i < this.rows.length; i++) {
      const row = this.rows[i];
      const box = { x: b.x + 14 * k, y: row.y - rh / 2, w: b.w - 28 * k, h: rh };
      const level = up ? up[row.key] || 0 : 0;
      const afford = !!st && level < row.max && st.gems >= upgradeCost(level, row.key);
      lipPill(g, box, 14, 2, 0.8);
      if (afford) {
        g.fillStyle(PAL.panelHi, 0.96);
        g.fillRoundedRect(box.x, box.y, box.w, box.h, 14);
        facePill(g, box, 14, 0.14);
        g.lineStyle(2.8, PAL.line, 0.4);
        g.strokeRoundedRect(box.x, box.y, box.w, box.h, 14);
        g.lineStyle(1.4, PAL.lineHi, 0.9);
        g.strokeRoundedRect(box.x, box.y, box.w, box.h, 14);
      } else {
        g.fillStyle(PAL.panelLo, 0.55);
        g.fillRoundedRect(box.x, box.y, box.w, box.h, 14);
        facePill(g, box, 14, 0.05);
        g.lineStyle(1.2, PAL.line, 0.3);
        g.strokeRoundedRect(box.x, box.y, box.w, box.h, 14);
      }
    }
    // The card's four small round buttons: how to play, the restart and the way
    // home in a neat row at its top-left, and the way out alone in its top-right
    // corner, which no tap of a restart or home can reach by mistake. The way
    // out closes the menu and the run goes on, ringed in splash cyan; the
    // restart and the way home end the run, ringed in red-eye crimson.
    for (const btn of [this.helpBtn, this.restartBtn, this.homeBtn, this.exitBtn]) {
      const reset = btn === this.restartBtn || btn === this.homeBtn;
      const out = btn === this.exitBtn;
      if (out) glow(g, btn.x, btn.y, btn.r * 1.8, PAL.lineHi, 0.35);
      if (reset) glow(g, btn.x, btn.y, btn.r * 1.7, PAL.danger, 0.3);
      g.fillStyle(PAL.panelLo, 0.96);
      g.fillCircle(btn.x, btn.y, btn.r);
      g.lineStyle(reset ? 2 : 1.6, reset ? PAL.danger : out ? PAL.lineHi : PAL.line, reset || out ? 0.95 : 0.55);
      g.strokeCircle(btn.x, btn.y, btn.r);
    }
    // The challenge's card: one compact panel across the card, ringed in gold
    // with a soft glow, so the goal reads as what this swamp asks for and not
    // as one more row to buy. Its reward sits in a small gold gem pill at its
    // right end.
    if (this.goalHead.visible && this.goalBox) {
      const box = this.goalBox;
      glowPill(g, box, 14, PAL.gold, 0.25);
      lipPill(g, box, 14, 2, 0.8);
      g.fillStyle(PAL.panelHi, 0.96);
      g.fillRoundedRect(box.x, box.y, box.w, box.h, 14);
      facePill(g, box, 14, 0.12);
      g.lineStyle(1.8, PAL.gold, 0.65);
      g.strokeRoundedRect(box.x, box.y, box.w, box.h, 14);
      const rw = this.goalReward;
      if (rw) {
        g.fillStyle(PAL.gold, 0.14);
        g.fillRoundedRect(rw.x, rw.y, rw.w, rw.h, rw.h / 2);
        g.lineStyle(1.3, PAL.gold, 0.65);
        g.strokeRoundedRect(rw.x, rw.y, rw.w, rw.h, rw.h / 2);
      }
    }
    // The two settings above the foot: each is crisp in brighter water with a
    // splash cyan rim when it is turned on, and quiet on the deepest card when
    // it is not, so the card says at a glance how the run is set.
    for (const vb of [this.viewBtn, this.tutBtn, this.tipsBtn]) {
      if (!vb || !vb.w) continue;
      const on = vb === this.viewBtn ? !this.lite : vb === this.tutBtn ? tutorialOn() : tipsEnabled();
      if (on) {
        lipPill(g, vb, vb.h / 2, 2, 0.8);
        g.fillStyle(PAL.panelHi, 0.96);
        g.fillRoundedRect(vb.x, vb.y, vb.w, vb.h, vb.h / 2);
        facePill(g, vb, vb.h / 2, 0.12);
        g.lineStyle(2.6, PAL.line, 0.4);
        g.strokeRoundedRect(vb.x, vb.y, vb.w, vb.h, vb.h / 2);
        g.lineStyle(1.4, PAL.lineHi, 0.9);
        g.strokeRoundedRect(vb.x, vb.y, vb.w, vb.h, vb.h / 2);
      } else {
        quietPill(g, vb, vb.h / 2, PAL.line, 0.3);
      }
    }
    // The firefly lure's strip, under the rows: one light bought again and
    // again, so it reads as something other than a row of levels. While it can
    // be bought right now it stands out in brighter midnight bayou water with a
    // crisp splash cyan rim; otherwise it stays muted on the deepest card.
    const lb = this.lureBox;
    if (lb && lb.h) {
      const full = !!st && st.lureTime >= LURE_MAX_TIME;
      const afford = !!st && !full && st.gems >= LURE_COST;
      lipPill(g, lb, 14, 2, 0.8);
      if (afford) {
        glowPill(g, lb, 14, PAL.specialGlow, 0.18);
        g.fillStyle(PAL.panelHi, 0.96);
        g.fillRoundedRect(lb.x, lb.y, lb.w, lb.h, 14);
        facePill(g, lb, 14, 0.12);
        g.lineStyle(2.8, PAL.line, 0.4);
        g.strokeRoundedRect(lb.x, lb.y, lb.w, lb.h, 14);
        g.lineStyle(1.4, PAL.lineHi, 0.9);
        g.strokeRoundedRect(lb.x, lb.y, lb.w, lb.h, 14);
      } else {
        g.fillStyle(PAL.panelLo, 0.55);
        g.fillRoundedRect(lb.x, lb.y, lb.w, lb.h, 14);
        facePill(g, lb, 14, 0.05);
        g.lineStyle(1.2, PAL.line, 0.3);
        g.strokeRoundedRect(lb.x, lb.y, lb.w, lb.h, 14);
      }
    }
    // The foot: Resume alone, the one bright frog lime button of the card.
    if (this.resumeBtn.w) ctaPill(g, this.resumeBtn, this.resumeBtn.h / 2, false);
  }

  // The card that asks before the run is started again: a dark midnight bayou
  // water frame with a crisp splash cyan border, raised over the dim, with the
  // primary answer in bright frog lime and Cancel quiet beside it.
  drawConfirm(show) {
    const g = this.confirmGfx;
    g.clear();
    if (!show) return;
    const b = this.confirmBox;
    const k = this.menuK || 1;
    g.fillStyle(PAL.bgDeep, 0.55);
    g.fillRoundedRect(b.x - 4, b.y + 8, b.w + 8, b.h + 4, 28 * k);
    g.fillStyle(PAL.panel, 0.99);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, 24 * k);
    facePill(g, b, 24 * k, 0.14);
    g.lineStyle(1.8, PAL.lineHi, 0.55);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, 24 * k);
    g.lineStyle(2, PAL.gold, 0.35);
    g.lineBetween(b.x + 24 * k, b.y + 66 * k, b.x + b.w - 24 * k, b.y + 66 * k);
    // Restarting the run or going back to the start screen is the primary
    // answer: the one bright frog lime button, with its words dark on it.
    // Cancel stays quiet on the deepest inset card, with its words light.
    for (const btn of this.confirmButtons) {
      const primary = btn.key === 'restart';
      const box = { x: btn.x - btn.w / 2, y: btn.y - btn.h / 2, w: btn.w, h: btn.h };
      if (primary) ctaPill(g, box, box.h / 2, false);
      else quietPill(g, box, box.h / 2, PAL.line, 0.5);
    }
  }

  // The run summary stacked down the middle of the panel, whole above the band
  // the touch controls sit in: the frog, the rank, the score and the best, the
  // tallies, then two pill buttons. Its parts are measured in turn from the top
  // and the whole column shrinks on a short screen, so none sits on another.
  layoutSummary() {
    const { w, h } = this;
    // Upright, the controls float over the swamp at the foot of the panel, so
    // the summary keeps above them and they are still seen under the dim.
    const floor = this.overlay && this.touch && w <= h ? Math.min(h, this.joyY - this.joyR - 8) : h;
    const area = Math.min(h - this.bandH, floor);
    const cx = w / 2;
    const parts = [
      ['frog', 120, 8],
      ['badge', 44, 4],
      ['rank', 16, 2],
      ['score', 54, 4],
      ['best', 20, 4],
      ['level', 18, 4],
      ['new', 16, 4],
      ['skin', 16, 10],
      ['rows', 96, 18],
      ['reward', 48, 8],
      ['buttons', 52, 0]
    ];
    const need = parts.reduce((n, p) => n + p[1] + p[2], 0);
    // The summary starts below the readings at the top of the screen — the health
    // bar and the lives — so its frog never reaches over them, and its whole
    // column is scaled to fit between that line and the band the touch controls
    // sit in, so every part of it stays inside the panel.
    const TOP = 70;
    const room = Math.max(120, area - TOP - 6);
    // The column is as wide as the panel can take: a tablet's summary is the
    // bigger for the bigger screen, and a phone's is exactly as it was.
    const ui = this.ui || 1;
    const k = Phaser.Math.Clamp(Math.min(room / need, (w / 380) * ui), 0.4, 1.15 * ui);
    this.sumK = k;
    let y = Math.max(TOP, area / 2 - (need * k) / 2);
    const sumTop = y;
    const slot = {};
    for (const [key, hgt, gap] of parts) {
      slot[key] = { top: y, mid: y + (hgt * k) / 2, h: hgt * k };
      y += (hgt + gap) * k;
    }
    // The modal frame behind the whole summary: a dark midnight bayou water
    // panel with a crisp splash cyan border, kept inside the panel's own height.
    const boxW = Math.min(w - 24 * k, 372 * k);
    const boxY = Math.max(0, sumTop - 12 * k);
    const boxH = Math.min(area - boxY, y - sumTop + 24 * k);
    this.sumBox = { x: cx - boxW / 2, y: boxY, w: boxW, h: Math.max(80 * k, boxH) };

    // The frog at the top, drawn at the size its band has for it.
    const frogScale = (slot.frog.h * 0.92) / FROG_PLAY_FRAME;
    this.sumFrog.setPosition(cx, slot.frog.mid).setScale(frogScale);
    // The rank's badge, with its name in small gold under it.
    this.badgeR = slot.badge.h * 0.45;
    this.badgeY = slot.badge.mid;
    const icon = this.badgeR * 1.1;
    this.sumBadgeIcon.setPosition(cx, this.badgeY).setDisplaySize(icon, icon);
    this.sumRank.setPosition(cx, slot.rank.mid).setFontSize(`${Math.round(13 * k)}px`);
    // The score in large type, the best under it, and the new-best line.
    this.sumScore.setPosition(cx, slot.score.mid).setFontSize(`${Math.round(40 * k)}px`);
    this.sumBest.setPosition(cx, slot.best.mid).setFontSize(`${Math.round(16 * k)}px`);
    this.sumLevel.setPosition(cx, slot.level.mid).setFontSize(`${Math.round(14 * k)}px`);
    this.sumNew.setPosition(cx, slot.new.mid).setFontSize(`${Math.round(12 * k)}px`);
    this.sumSkin
      .setPosition(cx, slot.skin.mid)
      .setFontSize(`${Math.round(12 * k)}px`)
      .setWordWrapWidth(Math.min(w - 56, 320));

    // A label on the left of each row and its number on the right.
    const half = Math.min(w / 2 - 28, 150 * k);
    const rowH = slot.rows.h / this.sumRows.length;
    const size = `${Math.round(15 * k)}px`;
    this.sumRows.forEach((row, i) => {
      const ry = slot.rows.top + (i + 0.5) * rowH;
      row.label.setPosition(cx - half, ry).setFontSize(size);
      row.value.setPosition(cx + half, ry).setFontSize(size);
    });

    // The optional reward, above the two pills: the offer in orange, and "No
    // Thanks" beside it, side by side and clear of both. The offer's words are a
    // whole sentence, so the row gives it most of the width, and both its words
    // and the whole row are kept inside the card's own frame rather than reaching
    // past its edge on a short panel.
    const noW = Math.min(96 * k, (w - 40) / 3.4);
    const rgap = 10 * k;
    const offerW = Math.min(320 * k, w - 28 - noW - rgap);
    const rowW = offerW + rgap + noW;
    // The frame is measured before the row, so the row can be held inside it:
    // a narrow summary card narrows the row rather than the row reaching out. The
    // card keeps a floor of its own, so a short panel's card is still a card the
    // reward row stands inside with room at both ends.
    const fw = Phaser.Math.Clamp(rowW + 36 * k, 300, w - 24 * k);
    const rowFit = Math.min(1, (fw - 24 * k) / Math.max(1, rowW));
    const fitOffer = offerW * rowFit;
    const fitNo = noW * rowFit;
    const fitGap = rgap * rowFit;
    const fitRow = fitOffer + fitGap + fitNo;
    const rx = cx - fitRow / 2;
    const rh = Math.min(42 * k, slot.reward.h * 0.86);
    const ry = slot.reward.mid - rh / 2;
    this.rewardBtn = { x: rx, y: ry, w: fitOffer, h: rh };
    this.noThanksBtn = { x: rx + fitOffer + fitGap, y: ry, w: fitNo, h: rh };
    this.rewardSize = Math.max(9, Math.round(12 * k));
    this.rewardLabel = '';
    this.rewardText
      .setPosition(rx + fitOffer / 2, ry + rh / 2)
      .setFontSize(`${this.rewardSize}px`);
    this.noThanks
      .setPosition(rx + fitOffer + fitGap + fitNo / 2, ry + rh / 2)
      .setFontSize(`${Math.max(9, Math.round(11 * k))}px`);
    // The summary's own frame, wide enough to hold the reward row and never wider
    // than the panel allows.
    this.sumBox = { x: cx - fw / 2, y: boxY, w: fw, h: Math.max(80 * k, boxH) };

    // The two pills side by side, with their symbols drawn on them.
    const bw = Math.min(150 * k, (w - 96) / 2);
    const bh = Math.min(52 * k, slot.buttons.h * 0.9);
    const gap = 16 * k;
    const by = slot.buttons.mid;
    this.sumButtons = [
      { key: 'retry', x: cx - bw / 2 - gap / 2, y: by, w: bw, h: bh },
      { key: 'title', x: cx + bw / 2 + gap / 2, y: by, w: bw, h: bh }
    ];
    const s = bh * 0.55;
    this.retryIcon.setPosition(this.sumButtons[0].x, by).setDisplaySize(s, s);
    this.titleIcon.setPosition(this.sumButtons[1].x, by).setDisplaySize(s, s);
    this.drawSummary();
  }

  // The two pills: Retry in frog lime and the way home in a quiet panel.
  drawSummary() {
    this.sumGfx.clear();
    const box = this.sumBox;
    if (box) {
      this.sumGfx.fillStyle(PAL.bgDeep, 0.45);
      this.sumGfx.fillRoundedRect(box.x - 4, box.y + 6, box.w + 8, box.h + 4, 26);
      this.sumGfx.fillStyle(PAL.panel, 0.94);
      this.sumGfx.fillRoundedRect(box.x, box.y, box.w, box.h, 22);
      facePill(this.sumGfx, box, 22, 0.14);
      this.sumGfx.lineStyle(1.8, PAL.lineHi, 0.55);
      this.sumGfx.strokeRoundedRect(box.x, box.y, box.w, box.h, 22);
    }
    // The rank's badge: a green disc ringed in gold, like the rest of the game.
    this.sumBadge.clear();
    const r = this.badgeR || 20;
    this.sumBadge.fillStyle(PAL.panelHi, 0.95);
    this.sumBadge.fillCircle(this.w / 2, this.badgeY || 0, r);
    this.sumBadge.lineStyle(2, PAL.gold, 0.85);
    this.sumBadge.strokeCircle(this.w / 2, this.badgeY || 0, r);
    // The way on, Retry, in frog lime with a glow, and the way home quiet
    // beside it, so trying again is plainly the one to reach for.
    // Retry is the one bright frog lime button of the summary; the way home
    // is quiet beside it on the deepest card with a subtle crimson outline.
    for (const b of this.sumButtons) {
      const primary = b.key === 'retry';
      const box = { x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h };
      const rad = b.h / 2;
      if (primary) ctaPill(this.sumGfx, box, rad, false);
      else quietPill(this.sumGfx, box, rad, PAL.danger, 0.55);
    }
  }

  update(time, delta) {
    const swamp = this.scene.get('Swamp');
    const st = swamp.ready ? swamp.state : null;
    const over = !!st && st.over;
    const paused = !!st && st.paused;
    const playing = !!st && !over && !paused;
    this.sayQuest(swamp, st, delta);

    // Read the one-press keys every frame, so a press made while paused does not linger.
    const fire = Phaser.Input.Keyboard.JustDown(this.cursors.space);
    const esc = Phaser.Input.Keyboard.JustDown(this.keyEsc);
    const pause = Phaser.Input.Keyboard.JustDown(this.keyP) || esc;
    const retry = Phaser.Input.Keyboard.JustDown(this.keyR) || Phaser.Input.Keyboard.JustDown(this.keyEnter);
    // The view's keys are read every frame, so a press made while paused is never
    // carried into the run when it resumes.
    const zoomIn = Phaser.Input.Keyboard.JustDown(this.keyZoomIn);
    const zoomOut = Phaser.Input.Keyboard.JustDown(this.keyZoomOut);
    const tipsKey = Phaser.Input.Keyboard.JustDown(this.keyTips);
    const buy = [
      Phaser.Input.Keyboard.JustDown(this.key1),
      Phaser.Input.Keyboard.JustDown(this.key2),
      Phaser.Input.Keyboard.JustDown(this.key3),
      Phaser.Input.Keyboard.JustDown(this.key4),
      Phaser.Input.Keyboard.JustDown(this.key5),
      Phaser.Input.Keyboard.JustDown(this.key6),
      Phaser.Input.Keyboard.JustDown(this.key7),
      Phaser.Input.Keyboard.JustDown(this.key8)
    ];

    if (pause) this.togglePause();
    if (Phaser.Input.Keyboard.JustDown(this.keyMute)) this.toggleSound();
    // How to play opens from the pause card by key as by a tap, and the run is
    // left paused where it was.
    if (paused && !this.confirming && Phaser.Input.Keyboard.JustDown(this.keyHelp)) {
      sfx.tap();
      this.scene.start('Instructions', { from: 'Hud' });
      return;
    }
    // V switches the HUD displays, L turns the tutorial on or off and I toggles
    // strategy tips, just as their pills on the pause card do.
    if (paused && !this.confirming && Phaser.Input.Keyboard.JustDown(this.keyView)) this.toggleView();
    if (paused && !this.confirming && Phaser.Input.Keyboard.JustDown(this.keyLesson)) this.toggleTutorial(swamp);
    if (paused && !this.confirming && tipsKey) this.toggleTips(swamp);
    // The run summary's ways on, once it is ready to answer: escape for the
    // title, Space, Enter or R to try the swamp again, and N to turn down a
    // reward. For a moment after the frog dies none of them is read, so a key
    // still held from the run is never taken as a new run, and while a reward is
    // being given none of them is read either, so the moment is never thrown away.
    const ready = summaryReady(st, this.time.now);
    const busy = !!swamp.rewarding || !!this.summaryBreak;
    // A fresh offer stands where the last one was answered, so for a moment it
    // takes no answer at all: a thumb double-tapping "No thanks" never declines
    // the offer that has just replaced it.
    const fresh = this.offerFresh();
    const offer = ready && !busy && !fresh ? swamp.offerKind() : null;
    const no = Phaser.Input.Keyboard.JustDown(this.keyNo);
    if (ready && !busy && esc) this.toTitle();
    else if (offer && no) {
      sfx.tap();
      swamp.declineOffer();
      // The next offer takes this one's place in the same spot, so it waits a
      // moment before it takes an answer of its own.
      this.offerAt = this.time.now || 0;
    } else if (offer && (retry || fire)) {
      sfx.tap();
      swamp.takeOffer();
    } else if (ready && !busy && (retry || fire)) this.restart();
    // The restart button asks before it starts the swamp again, from the keyboard
    // as from a tap, so a key pressed by mistake cannot lose the run.
    if (paused && (retry || fire)) {
      if (this.confirming) {
        this.confirming = false;
        if (this.confirmKind === 'title') this.toTitle();
        else this.restart();
      } else {
        this.confirming = true;
        this.confirmKind = 'restart';
      }
    }
    // T asks the way back to the start screen, as the round home button on the
    // pause card does, so the frog's skin can be picked again.
    if (paused && !this.confirming && Phaser.Input.Keyboard.JustDown(this.keyTitle)) {
      this.confirming = true;
      this.confirmKind = 'title';
      sfx.tap();
    }
    if (paused && !this.confirming) {
      // The seven rows are the upgrades, bought with 1 to 7; the firefly lure's
      // strip under them is key 8.
      buy.forEach((on, i) => {
        if (!on) return;
        if (i < this.rows.length) this.buyRow(swamp, i);
        else swamp.buyLure();
      });
    }

    if (playing) {
      const k = this.cursors;
      const w = this.wasd;
      let x = (k.right.isDown || w.D.isDown ? 1 : 0) - (k.left.isDown || w.A.isDown ? 1 : 0) + this.joy.x;
      let y = (k.down.isDown || w.S.isDown ? 1 : 0) - (k.up.isDown || w.W.isDown ? 1 : 0) + this.joy.y;
      const len = Math.hypot(x, y);
      if (len > 1) {
        x /= len;
        y /= len;
      }
      intent.move.x = x;
      intent.move.y = y;
      // The lash winds up while Space or the tongue button is held, and goes out
      // when it is let go, so both hands do the same thing.
      const held = k.space.isDown || this.lashId !== null;
      if (this.fireHeld && !held) intent.fire = true;
      this.fireHeld = held;
      intent.charge = held;
      // The hop winds up while Shift or the hop button is held, and leaps when
      // it is let go, so a tap of either is the quick hop it always was.
      const jump = k.shift.isDown || this.hopId !== null;
      if (this.hopHeld && !jump) intent.hop = true;
      this.hopHeld = jump;
      intent.hopCharge = jump;
      intent.dive = this.keyDive.isDown || this.diveId !== null;
      // K skips the lesson being taught, as its skip button does, and J goes
      // back to the lesson before, as the card's back button does.
      if (this.skipBtn && Phaser.Input.Keyboard.JustDown(this.keySkip)) this.skipLesson(swamp);
      if (this.backBtn && Phaser.Input.Keyboard.JustDown(this.keyBack)) this.backLesson(swamp);
      // + and − step the view of the swamp, as the buttons by the map do.
      if (zoomIn) this.stepView('in');
      else if (zoomOut) this.stepView('out');
    } else {
      intent.move.x = 0;
      intent.move.y = 0;
      intent.dive = false;
      intent.charge = false;
      intent.hopCharge = false;
      this.fireHeld = false;
      this.hopHeld = false;
    }

    this.render(swamp, st, over, paused, delta);
  }

  // A gem gained or spent pops the count a touch — out to a fifth again and
  // straight back — so the corner says a gem has come or gone without taking
  // the eye off the frog.
  popGemHud() {
    if (this.gemHudPop) this.gemHudPop.stop();
    const apply = (s) => {
      this.gemHudIcon.setScale(this.gemHudBase * s);
      this.gemHudText.setScale(s);
    };
    this.gemHudPop = this.tweens.addCounter({
      from: 1,
      to: 1.22,
      duration: 80,
      yoyo: true,
      ease: 'Quad.easeOut',
      onUpdate: (tw) => apply(tw.getValue()),
      onComplete: () => {
        apply(1);
        this.gemHudPop = null;
      }
    });
  }

  render(swamp, st, over, paused, delta = 16) {
    // In the spare screen the player asked for, only the fight and the run's
    // own numbers stand: the frog's health and breath, the score, the bullfrog's
    // level and its health, with the controls. Everything else is put away, and
    // the swamp gets the rest of the screen.
    const lite = this.lite;
    this.bars.clear();
    // Nothing is drawn behind the readouts: a plate at the top left took up more
    // of the swamp than it gave back, and it hid what the frog was swimming
    // under. Each line is edged in a dark stroke instead, so it reads over the
    // palest water and the brightest shallows with nothing behind it.
    // The bars and the lives belong to the run, not to its summary: the run is
    // over, so the health, the breath and the lives are put away and the summary
    // has the top of the screen to itself.
    if (st && !over) {
      // The bar is always the same length, and the frog's health fills that much
      // of it: a frog with more health of its own loses a smaller part of the
      // bar to the same bite, and the bar never grows past its place. Its place
      // and its length are the panel's own size, so a tablet's reads at the size
      // a screen that big needs.
      const ui = this.ui || 1;
      // The bar starts where the score's number does, on the line below the
      // heart: the heart and the bug are the same size and the same gap from
      // their words, so the two rows read down one edge.
      const barX = 44 * ui;
      const barY = 18 * ui;
      const barH = 16 * ui;
      const barW = HEALTH_W * ui;
      const max = st.maxHealth || 100;
      const health = Phaser.Math.Clamp(st.health / max, 0, 1);
      this.bars.fillStyle(PAL.bgDeep, 0.6);
      this.bars.fillRoundedRect(barX, barY, barW, barH, 6 * ui);
      this.bars.fillStyle(health > 0.4 ? PAL.mint : PAL.healthLow, 1);
      this.bars.fillRect(barX, barY, barW * health, barH);
      // The breath meter shows under the health bar while the frog is under.
      if (st.breath < 99.5) {
        const breathY = barY + barH + 2 * ui;
        this.bars.fillStyle(PAL.bgDeep, 0.6);
        this.bars.fillRoundedRect(barX, breathY, barW, 8 * ui, 4 * ui);
        this.bars.fillStyle(PAL.cyan, 1);
        this.bars.fillRect(barX, breathY, barW * (st.breath / 100), 8 * ui);
      }
      // The frog's health in numbers on its bar: what is left over the full,
      // so the full is seen climbing as the frog levels. With the readings put
      // away the bar stays as it was, with no numbers on it.
      if (!this.lite) {
        const hp = Math.max(0, Math.ceil(st.health));
        const text = `${hp} / ${max}`;
        const base = Math.max(10, Math.round(11 * ui));
        const room = Math.max(40, barW - 16 * ui);
        const key = `${text}|${base}|${Math.round(room)}`;
        if (key !== this.healthKey) {
          this.healthKey = key;
          this.healthNum.setText(text).setFontSize(`${base}px`);
          if (this.healthNum.width > room) {
            this.healthNum.setFontSize(
              `${Math.max(9, Math.floor((base * room) / this.healthNum.width))}px`
            );
          }
        }
        this.healthNum.setPosition(barX + barW / 2, barY + barH / 2).setVisible(true);
        if (max > this.healthMax && this.healthMax > 0) {
          // A new level: the full bar has risen, so the numbers pop once and
          // flash gold, as the score does when it grows.
          this.tweens.killTweensOf(this.healthNum);
          this.healthNum.setColor(TEX.goldHi).setScale(1.18);
          this.tweens.add({
            targets: this.healthNum,
            scale: 1,
            duration: 320,
            ease: 'Back.easeOut',
            onComplete: () => this.healthNum.setColor(TEX.ink)
          });
        }
      }
      this.healthMax = max;
    }
    if (!st || over || this.lite) this.healthNum.setVisible(false);

    this.bossBar.clear();
    this.bossBadgeGfx.clear();
    const boss = swamp.boss;
    // The bullfrog's bar sits under the minimap while it is alive. It is always
    // the same length, like the frog's own: the boss has more health at every
    // level, so a tongue hit takes a smaller part of the bar and it never grows.
    // The bar and the badge beside it are the panel's own size, whether the
    // bullfrog is out or the time until the next one is counted.
    const ui = this.ui || 1;
    // Its level sits in a gold badge beside its bar, on any shape of panel and
    // with the map put away too: the level is the fight, and the map is only
    // the swamp around it. The badge grows with its number, so any level — a
    // thousand or beyond — fits it and never runs off the panel.
    const level = boss && !boss.dead ? boss.level : st && !over ? st.bossLevel : 0;
    if (level > 0 && st && !over) {
      const badge = `Lv ${level}`;
      const base = Math.max(10, Math.round(11 * ui));
      const padX = 8 * ui;
      const room = Math.max(48, this.mapX - 16 * ui);
      const key = `${badge}|${base}|${Math.round(room)}`;
      if (key !== this.badgeKey) {
        this.badgeKey = key;
        this.bossBadge.setText(badge).setFontSize(`${base}px`);
        if (this.bossBadge.width + padX * 2 > room) {
          this.bossBadge.setFontSize(
            `${Math.max(9, Math.floor((base * (room - padX * 2)) / this.bossBadge.width))}px`
          );
        }
      }
      const bh = 16 * ui;
      const bw = this.bossBadge.width + padX * 2;
      const bx = this.mapX - 8 * ui - bw;
      const by = this.bossY + 5 * ui - bh / 2;
      this.bossBadge.setPosition(bx + bw / 2, by + bh / 2).setVisible(true);
      this.bossBadgeGfx.fillStyle(PAL.bgDeep, 0.75);
      this.bossBadgeGfx.fillRoundedRect(bx, by, bw, bh, bh / 2);
      this.bossBadgeGfx.lineStyle(1.5, PAL.gold, 0.85);
      this.bossBadgeGfx.strokeRoundedRect(bx, by, bw, bh, bh / 2);
    } else {
      this.bossBadge.setVisible(false);
    }
    if (boss && !boss.dead) {
      const max = boss.maxHp || boss.def.hp;
      const health = Phaser.Math.Clamp(boss.hp / max, 0, 1);
      this.bossBar.fillStyle(PAL.bgDeep, 0.6);
      this.bossBar.fillRoundedRect(this.mapX, this.bossY, this.mapSize, 10 * ui, 4 * ui);
      this.bossBar.fillStyle(PAL.boss, 1);
      this.bossBar.fillRect(this.mapX, this.bossY, this.mapSize * health, 10 * ui);
      // The feed (10i): a small gold tick on its bar shows the lash of health it
      // took back, standing where the bar was before it fed and fading as the
      // moment passes, so the frog sees that leaving it alone is losing ground.
      if ((boss.feedTick || 0) > 0 && boss.lashHp > 0) {
        const before = Phaser.Math.Clamp((boss.hp - boss.lashHp) / max, 0, 1);
        const x = this.mapX + this.mapSize * before;
        const a = Phaser.Math.Clamp((boss.feedTick || 0) / 0.8, 0, 1);
        this.bossBar.fillStyle(PAL.goldHi, 0.9 * a);
        this.bossBar.fillRect(
          Phaser.Math.Clamp(x - 1.5 * ui, this.mapX, this.mapX + this.mapSize - 3 * ui),
          this.bossY - 2 * ui,
          3 * ui,
          14 * ui
        );
      }
      // The boons it has learned, one small gold pip for each: the twenty of the
      // first tier (gold) and then the second tier's (a paler gold), all of them
      // fit the width of the bar — the first twenty keep the room they always
      // had, and past that the pips sit closer together so the row still fits.
      const taught = swamp.registry ? swamp.registry.get('bossBoons') : null;
      const total = BOSS_BOON_MAX + BOSS_BOON2_MAX;
      const boons = Array.isArray(taught) ? Math.min(taught.length, total) : 0;
      if (boons > 0) {
        const gap = this.mapSize / Math.max(BOSS_BOON_MAX, boons);
        const r = Math.max(1.2, gap * 0.38);
        for (let i = 0; i < boons; i++) {
          this.bossBar.fillStyle(i < BOSS_BOON_MAX ? PAL.gold : PAL.goldHi, 0.95);
          this.bossBar.fillCircle(this.mapX + gap * (i + 0.5), this.bossY - 7 * ui, r);
        }
      }
      // Under its bar the line reads Boss and the health it has left over its
      // full, both in the frog's own health points: a quick lash of the fight
      // is worth a tenth of the frog's full bar, so the bullfrog's health is
      // read on the same scale as the frog's own and is seen to climb with
      // every level. With the readings put away the numbers are put away too.
      const lash = (st && st.upgrades && st.upgrades.bite) || 0;
      const lashes = bossLashes(boss.level, lash);
      const fullPts = Math.max(1, Math.round((lashes * ((st && st.maxHealth) || 100)) / 10));
      const leftPts = Math.max(0, Math.round(fullPts * health));
      const text = this.lite ? 'Boss' : `Boss ${leftPts.toLocaleString('en-US')} / ${fullPts.toLocaleString('en-US')}`;
      const base = Math.max(10, Math.round(11 * ui));
      const key = `${text}|${base}|${Math.round(this.mapSize)}`;
      if (key !== this.bossKey) {
        this.bossKey = key;
        this.bossLv.setText(text).setFontSize(`${base}px`);
        if (this.bossLv.width > this.mapSize) {
          this.bossLv.setFontSize(
            `${Math.max(9, Math.floor((base * this.mapSize) / this.bossLv.width))}px`
          );
        }
      }
      this.bossLv
        .setPosition(this.mapX + this.mapSize, this.bossY + 10 * ui + 4 * ui)
        .setVisible(true);
    } else if (st && !over) {
      // While it is away, the time until the next level starts, so the frog knows
      // how long it has to regain its health.
      const text = `Next Level in ${Math.ceil(swamp.bossTimer)}s`;
      const base = Math.max(10, Math.round(11 * ui));
      const key = `${text}|${base}|${Math.round(this.mapSize)}`;
      if (key !== this.bossKey) {
        this.bossKey = key;
        this.bossLv.setText(text).setFontSize(`${base}px`);
        if (this.bossLv.width > this.mapSize) {
          this.bossLv.setFontSize(
            `${Math.max(9, Math.floor((base * this.mapSize) / this.bossLv.width))}px`
          );
        }
      }
      this.bossLv
        .setPosition(this.mapX + this.mapSize, this.bossY + 10 * ui + 4 * ui)
        .setVisible(true);
    } else {
      this.bossLv.setVisible(false);
    }

    // The score counts up to what it is now, and gives a small pop when it
    // grows, so every point won is seen arriving.
    const scoreTo = st ? st.score : 0;
    if (scoreTo !== this.scoreTarget) {
      const from = scoreTo < this.scoreShown ? scoreTo : this.scoreShown;
      this.scoreShown = from;
      this.scoreTarget = scoreTo;
      if (this.scoreTween) {
        this.scoreTween.stop();
        this.scoreTween = null;
      }
      if (from !== scoreTo) {
        this.scoreTween = this.tweens.addCounter({
          from,
          to: scoreTo,
          duration: Math.min(420, 140 + Math.abs(scoreTo - from) * 0.3),
          ease: 'Cubic.easeOut',
          onUpdate: (tw) => {
            this.scoreShown = Math.round(tw.getValue());
          },
          onComplete: () => {
            this.scoreShown = scoreTo;
            this.scoreTween = null;
          }
        });
        this.tweens.killTweensOf(this.score);
        this.score.setScale(1.1);
        this.tweens.add({ targets: this.score, scale: 1, duration: 180, ease: 'Back.easeOut' });
      }
    }
    // The text only changes when the number does. Every setText redraws a
    // canvas, and the score is repainted on every render otherwise.
    const scoreText = Math.round(this.scoreShown).toLocaleString('en-US');
    if (scoreText !== this.scoreTextShown) {
      this.scoreTextShown = scoreText;
      this.score.setText(scoreText);
    }
    const lives = swamp.registry.get('lives') || 0;
    this.lives.forEach((h, i) => h.setAlpha(i < lives ? 1 : 0.2));
    // The gems gathered this run: the word is only set when the count changes,
    // so the corner is not redrawn every frame, and a gem gained or spent pops
    // it a touch so the change is felt at once.
    if (st) {
      const gems = st.gems || 0;
      if (gems !== this.gemHudCount) {
        this.gemHudCount = gems;
        this.gemHudText.setText(gems.toLocaleString('en-US'));
        if (!lite && !over) this.popGemHud();
      }
    }
    // The lesson of the guided first run, which is put away while the run is
    // paused or over.
    const lesson = over || paused ? '' : swamp.lessonHint || '';
    // What to do for a few seconds, and an arrow to the bullfrog while it is
    // out of view: the tutorial uses its animated crown marker, while a steady
    // gold arrow keeps the boss findable during ordinary play.
    const tipUp = !!(this.tipCard && (this.time.now || 0) < this.tipCardUntil);
    this.tip.setVisible(this.tipTime > 0 && !over && !paused && !lesson && !tipUp);
    // The readings the player can put away: the best, the phase, the lives and
    // the minimap all go in the spare screen, while the score, the frog's health,
    // the bullfrog's level and its bar stay — the run's own numbers and the
    // fight, which the frog still needs to read.
    this.score.setVisible(true);
    this.best.setVisible(!lite);
    this.phaseIcon.setVisible(!lite);
    // The gem count is a reading of the run, like the lives, so it is put away
    // with the bars while the summary stands instead of it.
    this.gemHudIcon.setVisible(!lite && !over);
    this.gemHudText.setVisible(!lite && !over);
    // The lives and the heart of the health bar are the run's, so they go with
    // the bars while the summary stands instead of it.
    this.lives.forEach((h) => h.setVisible(!lite && !over));
    this.heartIcon.setVisible(!over);
    this.mapGfx.setVisible(!lite);
    this.mapWalls.setVisible(!lite);
    this.guide.clear();
    this.guideIcon.setVisible(false);
    // The boss guide stays available during normal play. The tutorial keeps its
    // animated crown treatment; outside that lesson the pointer is a steady gold
    // arrow, so it helps without competing with play.
    const swampLive = this.scene.isActive('Swamp');
    const tutorialGuide = swamp.lesson === BOSS_LESSON;
    if (
      boss &&
      !boss.dead &&
      !over &&
      !paused &&
      swampLive &&
      !Phaser.Geom.Rectangle.Contains(swamp.cameras.main.worldView, boss.sprite.x, boss.sprite.y)
    ) {
      const a = Math.atan2(boss.sprite.y - swamp.frog.y, boss.sprite.x - swamp.frog.x);
      const gu = this.ui || 1;
      const viewH = this.h - this.bandH;
      const cx = this.w / 2;
      const cy = viewH / 2;
      const r = Math.min(this.w, viewH) / 2 - 48 * gu;
      let x = cx + Math.cos(a) * r;
      let y = cy + Math.sin(a) * r;
      // The arrow keeps clear of the readings at the top, the touch controls at
      // the foot and the coach card, so it is never hidden by them.
      let topHud = 0;
      let floor = viewH;
      for (const o of this.coachObstacles()) {
        if (o.kind === 'hud') topHud = Math.max(topHud, o.y + o.h);
        else if (o.kind === 'controls') floor = Math.min(floor, o.y);
      }
      const pad = 22 * gu;
      x = Math.max(30 * gu, Math.min(this.w - 30 * gu, x));
      y = Math.max(topHud + 30 * gu, Math.min(floor - 30 * gu, y));
      const card = this.coachRect;
      if (card && x > card.x - pad && x < card.x + card.w + pad && y > card.y - pad && y < card.y + pad + card.h) {
        // Push the arrow to the far side of the card from the view's middle, so
        // a card at the top sends it below and one at the foot sends it up.
        y = card.y + card.h / 2 > cy ? card.y - pad : card.y + card.h + pad;
        y = Math.max(topHud + 30 * gu, Math.min(floor - 30 * gu, y));
      }
      const g = this.guide;
      const dirX = Math.cos(a);
      const dirY = Math.sin(a);
      if (tutorialGuide) {
        // Keep the animated marker for the one lesson that teaches the boss.
        const hunting = !!boss.hunter;
        const tone = hunting ? PAL.boss : PAL.gold;
        const hi = hunting ? 0xffd0d0 : PAL.goldHi;
        const mark = hunting ? 'icon-skull' : 'icon-crown';
        const t = (this.time.now || 0) / 1000;
        const bob = Math.sin(t * ((Math.PI * 2) / 0.75)) * 5 * gu;
        const ax = x + dirX * bob;
        const ay = y + dirY * bob;
        const breathe = 0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / 0.95));
        g.fillStyle(PAL.goldGlow, 0.08 + 0.1 * breathe);
        g.fillCircle(ax, ay, 34 * gu);
        g.fillStyle(tone, 0.1 + 0.12 * breathe);
        g.fillCircle(ax, ay, 22 * gu);
        const ring = (t / 0.95) % 1;
        g.lineStyle(2.4 * gu, tone, 0.6 * (1 - ring));
        g.strokeCircle(ax, ay, (17 + 20 * ring) * gu);
        for (let i = 0; i < 2; i++) {
          const u = (t / 1.1 + i * 0.5) % 1;
          const p = 0.46 + 0.5 * u;
          const px = cx + (ax - cx) * p;
          const py = cy + (ay - cy) * p;
          if (card && px > card.x && px < card.x + card.w && py > card.y && py < card.y + card.h) continue;
          const wing = 0.72;
          const back = (9 + 3 * u) * gu;
          g.lineStyle(3.2 * gu, tone, 0.25 + 0.55 * u);
          g.beginPath();
          g.moveTo(px - Math.cos(a - wing) * back, py - Math.sin(a - wing) * back);
          g.lineTo(px, py);
          g.lineTo(px - Math.cos(a + wing) * back, py - Math.sin(a + wing) * back);
          g.strokePath();
        }
        g.fillStyle(tone, hunting ? 0.98 : 0.95);
        g.fillTriangle(
          ax + dirX * 19 * gu,
          ay + dirY * 19 * gu,
          ax + Math.cos(a + 2.45) * 16 * gu,
          ay + Math.sin(a + 2.45) * 16 * gu,
          ax + Math.cos(a - 2.45) * 16 * gu,
          ay + Math.sin(a - 2.45) * 16 * gu
        );
        g.fillStyle(hi, 0.9);
        g.fillTriangle(
          ax + dirX * 13 * gu,
          ay + dirY * 13 * gu,
          ax + Math.cos(a + 2.45) * 7.5 * gu,
          ay + Math.sin(a + 2.45) * 7.5 * gu,
          ax + Math.cos(a - 2.45) * 7.5 * gu,
          ay + Math.sin(a - 2.45) * 7.5 * gu
        );
        if (this.guideIcon.texture.key !== mark) this.guideIcon.setTexture(mark);
        this.guideIcon
          .setTint(tone)
          .setPosition(ax - dirX * 24 * gu, ay - dirY * 24 * gu)
          .setDisplaySize(22 * gu, 22 * gu)
          .setVisible(true);
      } else {
        // Keep the regular crown-and-arrow marker for normal play: gold and
        // steady rather than pulsing like the tutorial guide.
        const hunting = !!boss.hunter;
        const tone = hunting ? PAL.boss : PAL.gold;
        const mark = hunting ? 'icon-skull' : 'icon-crown';
        g.fillStyle(tone, hunting ? 0.95 : 0.85);
        g.fillTriangle(
          x + Math.cos(a) * 15 * gu,
          y + Math.sin(a) * 15 * gu,
          x + Math.cos(a + 2.5) * 12 * gu,
          y + Math.sin(a + 2.5) * 12 * gu,
          x + Math.cos(a - 2.5) * 12 * gu,
          y + Math.sin(a - 2.5) * 12 * gu
        );
        if (this.guideIcon.texture.key !== mark) this.guideIcon.setTexture(mark);
        this.guideIcon
          .setTint(tone)
          .setPosition(x - Math.cos(a) * 20 * gu, y - Math.sin(a) * 20 * gu)
          .setDisplaySize(18 * gu, 18 * gu)
          .setVisible(true);
      }
    }
    const chain = !lite && st && st.chain > 1 ? st.chain : 0;
    if (chain) {
      // The chain multiplier holds beside the score, and fades when it lapses.
      if (!this.chainShown || this.chainValue !== chain) {
        this.tweens.killTweensOf(this.chainText);
        this.chainValue = chain;
        this.chainText.setText(`×${chain}`).setVisible(true).setAlpha(1);
      }
      this.chainShown = true;
      this.chainText.setPosition(this.score.x + this.score.width + 2 * (this.ui || 1), 58 * (this.ui || 1));
    } else if (this.chainShown) {
      this.chainShown = false;
      this.tweens.add({
        targets: this.chainText,
        alpha: 0,
        duration: 400,
        onComplete: () => this.chainText.setVisible(false)
      });
    }
    // A Daily Swamp shows the day's own best to beat, so the day's run reads as
    // its own while it is played and its best is seen going up.
    const bestText = st && st.daily
      ? `Best Today ${st.dailyBest.toLocaleString('en-US')}`
      : `Best ${(st ? st.best : 0).toLocaleString('en-US')}`;
    if (bestText !== this.bestTextShown) {
      this.bestTextShown = bestText;
      this.best.setText(bestText);
    }
    if (st) {
      const night = st.phase === 'night';
      if (this.phaseNight !== night) {
        this.phaseNight = night;
        this.phaseIcon
          .setTexture(night ? 'icon-moon' : 'icon-sun')
          .setDisplaySize(20 * (this.ui || 1), 20 * (this.ui || 1));
        this.phaseIcon.setTint(night ? PAL.lineHi : PAL.gold);
      }
    }

    this.dots.clear();
    if (!lite && st && swamp.terrain !== this.mapTerrain) {
      this.drawMap(swamp.terrain, swamp.universe);
      this.drawWalls(swamp);
    } else if (!lite && st && swamp.wallsDirty) {
      this.drawWalls(swamp);
    }
    if (swamp && swamp.wallsDirty) swamp.wallsDirty = false;
    if (!lite && st) {
      const gu = this.ui || 1;
      const sx = this.mapSize / WORLD_W;
      const dot = (x, y, r, color) => {
        this.dots.fillStyle(color, 1);
        this.dots.fillCircle(this.mapX + x * sx, this.mapY + y * sx, r * gu);
      };
      // The map is a small map of what matters close by, not of the whole swamp:
      // the frog, the bullfrog, and the predators that can hurt it, within a
      // little more than a screen of it. Mist closes that range in further. The
      // food, the fireflies and the creatures that cannot bite are left off, so
      // the map stays quiet enough to read at a glance.
      const near = st.rain > 0.05 ? 3200 - 2600 * st.rain : 2200;
      const nearSq = near * near;
      const fx = swamp.frog.x;
      const fy = swamp.frog.y;
      for (const c of swamp.creatures) {
        if (c.dead) continue;
        const kind = c.kind;
        if (kind !== 'gator' && kind !== 'snake' && kind !== 'heron' && kind !== 'turtle' && kind !== 'bullfrog') {
          continue;
        }
        const dx = c.sprite.x - fx;
        const dy = c.sprite.y - fy;
        if (dx * dx + dy * dy > nearSq) continue;
        if (kind === 'gator') dot(c.sprite.x, c.sprite.y, 2.6, PAL.danger);
        else if (kind === 'snake') dot(c.sprite.x, c.sprite.y, 1.9, PAL.healthLow);
        else if (kind === 'heron') dot(c.sprite.x, c.sprite.y, 2, PAL.ink);
        else if (kind === 'turtle') dot(c.sprite.x, c.sprite.y, 1.9, 0x6b7a3a);
        else dot(c.sprite.x, c.sprite.y, 3.2, PAL.gold);
      }
      dot(fx, fy, 3.2, PAL.ink);
    }

    // The floating pad fades away once the finger that made it has lifted.
    if (this.padFloat && this.padFloat.id === null) {
      this.padFade = Math.max(0, (this.padFade || 0) - delta / 140);
      if (this.padFade <= 0) this.padFloat = null;
    }
    this.ctrl.clear();
    const under = !!st && st.diving;
    if (this.touch) {
      const r = this.btnR || 32;
      const joy = this.joyR || 48;
      // While the floating pad is being held the corner pad's knob rests at its
      // middle, so one thumb is never shown on two pads at once.
      const held = this.padFloat && this.padFloat.id !== null;
      this.ctrl.lineStyle(2, PAL.line, 0.5);
      this.ctrl.fillStyle(PAL.panelLo, 0.45);
      this.ctrl.fillCircle(this.joyX, this.joyY, joy);
      this.ctrl.strokeCircle(this.joyX, this.joyY, joy);
      this.ctrl.fillStyle(PAL.line, 0.5);
      this.ctrl.fillCircle(
        this.joyX + (held ? 0 : this.joy.x) * joy * 0.78,
        this.joyY + (held ? 0 : this.joy.y) * joy * 0.78,
        joy * 0.35
      );
      // The floating pad, under the thumb that slid on the swamp: the corner
      // pad's own disc and knob, in the same water and the same rim.
      if (this.padFloat) {
        const fx = this.padFloat.x;
        const fy = this.padFloat.y;
        const a = this.padFade || 0;
        this.ctrl.lineStyle(2, PAL.line, 0.5 * a);
        this.ctrl.fillStyle(PAL.panelLo, 0.45 * a);
        this.ctrl.fillCircle(fx, fy, joy);
        this.ctrl.strokeCircle(fx, fy, joy);
        this.ctrl.fillStyle(PAL.line, 0.5 * a);
        this.ctrl.fillCircle(
          fx + (this.padFloat.kx || 0) * joy * 0.78,
          fy + (this.padFloat.ky || 0) * joy * 0.78,
          joy * 0.35
        );
        // The buttons below keep the same rim the corner pad was given.
        this.ctrl.lineStyle(2, PAL.line, 0.5);
      }
      this.ctrl.fillStyle(PAL.panelLo, 0.45);
      this.ctrl.fillCircle(this.tongueX, this.tongueY, r + 5);
      this.ctrl.strokeCircle(this.tongueX, this.tongueY, r + 5);
      this.ctrl.fillCircle(this.hopX, this.hopY, r);
      this.ctrl.strokeCircle(this.hopX, this.hopY, r);
      this.ctrl.fillStyle(under ? 0x3f8fbf : PAL.panelLo, 0.45);
      this.ctrl.fillCircle(this.diveX, this.diveY, r);
      this.ctrl.strokeCircle(this.diveX, this.diveY, r);
      // The wound lash shows on the tongue button: a warm glow filling it, and a
      // ring of ten dots round it that lights up as the tongue winds back. Like
      // the guard's, the ring only shows while the button is held, so the idle
      // buttons stay clean.
      const wound = st ? st.charge || 0 : 0;
      if (wound > 0) {
        this.ctrl.fillStyle(PAL.gold, 0.16 + 0.3 * wound);
        this.ctrl.fillCircle(this.tongueX, this.tongueY, (r + 5) * (0.5 + 0.5 * wound));
        const lit = Math.round(wound * 10);
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
          const x = this.tongueX + Math.cos(a) * (r + 13);
          const y = this.tongueY + Math.sin(a) * (r + 13);
          this.ctrl.fillStyle(i < lit ? PAL.gold : PAL.line, i < lit ? 1 : 0.26);
          this.ctrl.fillCircle(x, y, i < lit ? 2.8 : 1.8);
        }
      }
      this.tongueIcon.setTint(wound > 0.99 ? PAL.gold : PAL.ink);
      // The hop winds the same way on its own button: a glow filling it, and the
      // same ring of ten dots that lights up as the leap is wound, shown only
      // while the button is held.
      const leap = st ? st.hopCharge || 0 : 0;
      if (leap > 0) {
        this.ctrl.fillStyle(PAL.gold, 0.14 + 0.3 * leap);
        this.ctrl.fillCircle(this.hopX, this.hopY, r * (0.5 + 0.5 * leap));
        const jlit = Math.round(leap * 10);
        // In the old ruins the dots from the sixth on light in the gold of a
        // loaded hop only once the wind is past the wall mark, and the dots
        // before it in the mint of a plain hop, so the load that clears a low
        // stone wall is seen on the button itself.
        const wall = !!(swamp && swamp.walls);
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
          const x = this.hopX + Math.cos(a) * (r + 12);
          const y = this.hopY + Math.sin(a) * (r + 12);
          const on = i < jlit;
          const gold = !wall || (on && i >= 6 && leap >= HOP_WALL);
          this.ctrl.fillStyle(on ? (gold ? PAL.gold : PAL.mint) : PAL.line, on ? 1 : 0.26);
          this.ctrl.fillCircle(x, y, on ? 2.8 : 1.8);
        }
      }
      this.hopIcon.setTint(leap > 0.99 ? PAL.gold : PAL.ink);
      // The crouch guard shows on the dive button: a gold glow filling it and
      // a ring of dots lighting as it charges up, the shield symbol on it.
      // Once spent, the dots come back in cool cyan as it winds down, so all
      // of them lit means it can guard again. Diving keeps the blue button.
      const guard = st ? st.guard || 0 : 0;
      const spent = !!st && !!st.guardSpent;
      const guarding = guard > 0 && !spent;
      if (guarding) {
        this.ctrl.fillStyle(PAL.gold, 0.14 + 0.3 * guard);
        this.ctrl.fillCircle(this.diveX, this.diveY, r * (0.5 + 0.5 * guard));
      }
      const gdots = 10;
      const glit = spent ? Math.round((1 - guard) * gdots) : Math.round(guard * gdots);
      for (let i = 0; i < gdots; i++) {
        if (!spent && !guarding) break;
        const a = -Math.PI / 2 + (i / gdots) * Math.PI * 2;
        const x = this.diveX + Math.cos(a) * (r + 12);
        const y = this.diveY + Math.sin(a) * (r + 12);
        const on = i < glit;
        this.ctrl.fillStyle(on ? (spent ? PAL.cyan : PAL.gold) : PAL.line, on ? 1 : 0.26);
        this.ctrl.fillCircle(x, y, on ? 2.8 : 1.8);
      }
      const diveKey = guarding ? 'icon-shield' : 'icon-chevrons-down';
      if (this.diveIcon.texture.key !== diveKey) this.diveIcon.setTexture(diveKey);
      this.diveIcon.setTint(guarding ? PAL.gold : PAL.ink);
    }

    // The low-health warning, over the swamp and under the readings.
    this.drawLowHealth(st, over, paused, delta);

    // The pause screen's text sits over the dim; a dead frog leaves the run
    // summary there instead.
    const show = over || paused;
    this.dim.setVisible(show);
    // While it is being asked, the pause card is put away and only the question
    // stands, so there is no row to tap by mistake.
    const ask = paused && this.confirming;
    const menu = paused && !!st && !ask;
    this.msgTitle.setVisible(paused && !ask);
    this.msgSub.setVisible(paused && !ask);
    if (paused) {
      // The place the run is in, tucked right under Paused in soft bayou cyan,
      // so the universe dealt is always known by its name and never squeezed
      // in at the foot of the card.
      const uni = swamp && swamp.universe && swamp.universe.name ? `Universe · ${swamp.universe.name}` : '';
      if (this.msgTitle.text !== 'Paused') this.msgTitle.setText('Paused');
      if (this.msgSub.text !== uni) this.msgSub.setText(uni);
    }
    this.renderSummary(st, over);
    this.renderGift();
    // The optional reward of the summary, over its two pills: the offer and the
    // way to say no, each once in a run.
    this.renderReward(swamp, st, over);
    // Until the summary is ready to answer it is drawn quieter, so a thumb still
    // letting go of a button can see that nothing of it is a way on yet.
    const sumAlpha = !over || summaryReady(st, this.time.now) ? 1 : 0.4;
    if (sumAlpha !== this.sumAlpha) {
      this.sumAlpha = sumAlpha;
      for (const part of this.sumParts) part.setAlpha(sumAlpha);
    }
    // The offer is drawn dimmer while its reward is being given, so the "Bonus!"
    // moment reads as the answer on its way: nothing on the summary is pressed
    // twice while it waits.
    const offerAlpha = sumAlpha * (over && swamp.rewarding ? 0.55 : 1);
    this.rewardGfx.setAlpha(offerAlpha);
    this.rewardText.setAlpha(offerAlpha);
    this.noThanks.setAlpha(offerAlpha);

    // The challenge of this swamp and the setting of what the screen shows are
    // read before the card is drawn, so the challenge's panel is sized to the
    // words it is holding on this frame.
    this.drawGoal(menu, swamp, st);
    // The upgrade menu: its gem count, the pips of each level and its cost.
    this.drawPauseMenu(menu, st);
    this.gemIcon.setVisible(menu);
    this.gemLine.setVisible(menu);
    this.section.setVisible(menu);
    this.restartIcon.setVisible(menu);
    this.helpIcon.setVisible(menu);
    this.homeIcon.setVisible(menu);
    this.exitIcon.setVisible(menu);
    this.viewIcon.setVisible(menu);
    this.viewLabel.setVisible(menu);
    this.tutIcon.setVisible(menu);
    this.tutLabel.setVisible(menu);
    this.tipsIcon.setVisible(menu);
    this.tipsLabel.setVisible(menu);
    this.resumeIcon.setVisible(menu);
    this.resumeText.setVisible(menu);
    if (menu) {
      const viewOn = !this.lite;
      const tutOn = tutorialOn();
      const tipsOn = tipsEnabled();
      const viewText = viewOn ? 'HUD On' : 'HUD Off';
      if (this.viewLabel.text !== viewText) this.viewLabel.setText(viewText);
      this.viewLabel.setColor(viewOn ? TEX.ink : TEX.ink2);
      const eyeKey = viewOn ? 'icon-eye' : 'icon-eye-off';
      if (this.viewIcon.texture.key !== eyeKey) this.viewIcon.setTexture(eyeKey);
      this.viewIcon.setTint(viewOn ? PAL.ink : PAL.ink2);
      const tutText = tutOn ? 'Tutorial On' : 'Tutorial Off';
      if (this.tutLabel.text !== tutText) this.tutLabel.setText(tutText);
      this.tutLabel.setColor(tutOn ? TEX.ink : TEX.ink2);
      this.tutIcon.setTint(tutOn ? PAL.ink : PAL.ink2);
      const tipsText = tipsOn ? 'Tips On' : 'Tips Off';
      if (this.tipsLabel.text !== tipsText) this.tipsLabel.setText(tipsText);
      this.tipsLabel.setColor(tipsOn ? TEX.ink : TEX.ink2);
      this.tipsIcon.setTint(tipsOn ? PAL.ink : PAL.ink2);
      centerSettingContent(this.viewBtn, this.viewIcon, this.viewLabel, this.ui || 1);
      centerSettingContent(this.tutBtn, this.tutIcon, this.tutLabel, this.ui || 1);
      centerSettingContent(this.tipsBtn, this.tipsIcon, this.tipsLabel, this.ui || 1);
    }
    this.pips.clear();
    this.rows.forEach((row) => {
      row.label.setVisible(menu);
      row.cost.setVisible(menu);
    });
    this.lureIcon.setVisible(menu);
    this.lureLabel.setVisible(menu);
    this.lureCost.setVisible(menu);
    this.lureTime.setVisible(menu);
    // The question, over where the card was, with its two buttons.
    this.drawConfirm(ask);
    this.confirmTitle.setVisible(ask);
    this.confirmSub.setVisible(ask);
    this.confirmYes.setVisible(ask);
    this.confirmNo.setVisible(ask);
    if (ask) {
      // The question says which of the card's two ends it was asked from: the run
      // started again, or the start screen. The words are only remade when the
      // question changes, so a standing question costs nothing to draw.
      const home = this.confirmKind === 'title';
      const label = home ? 'start screen' : 'restart';
      if (this.confirmLabel !== label) {
        this.confirmLabel = label;
        this.confirmTitle.setText(home ? 'Back to the start screen?' : 'Restart the run?');
        this.confirmSub.setText(
          home
            ? 'This run ends, and the frog goes back to the start screen.'
            : 'This swamp starts again from the beginning.'
        );
        // The question's words and the gold button's are both shrunk to fit what
        // they stand in, so neither ever reaches past an edge.
        const k = this.menuK || 1;
        const cbw = this.confirmBox ? this.confirmBox.w : 320;
        const tbase = Math.max(11, Math.round(26 * k));
        this.confirmTitle.setFontSize(`${tbase}px`);
        if (this.confirmTitle.width > cbw - 40) {
          this.confirmTitle.setFontSize(
            `${Math.max(10, Math.floor((tbase * (cbw - 40)) / this.confirmTitle.width))}px`
          );
        }
        this.confirmYes.setText(home ? 'Start Screen' : 'Restart');
        const base = Math.max(9, Math.round(16 * k));
        const room = this.confirmButtons[0].w - 14;
        this.confirmYes.setFontSize(`${base}px`);
        if (this.confirmYes.width > room) {
          this.confirmYes.setFontSize(`${Math.max(8, Math.floor((base * room) / this.confirmYes.width))}px`);
        }
      }
    }
    if (menu) {
      this.rows.forEach((row) => {
        // Every row carries the most levels its own track has, five like the
        // stronger lash's: five level gems are drawn smaller and closer together,
        // so no row ever reaches its price on any screen.
        const level = st.upgrades[row.key];
        const max = row.max;
        const u = this.menuK || 1;
        // The room the level gems have is what is left between the row's name and
        // the small gem before its price.
        const room = Math.max(0, row.cost.x - row.cost.width - 22 * u - this.pipX);
        const rad = Math.min(7 * u, room / Math.max(1, 2 * max));
        const gap = max > 1 ? Math.min(24 * u, (room - 2 * rad) / (max - 1)) : 0;
        for (let j = 0; j < max; j++) {
          const px = this.pipX + j * gap;
          // Each level is a little cut gem like the ones the swamp drops: the ones
          // bought burn frog lime with a glint, the ones still to buy are only
          // rimmed, so a track is read at a glance.
          const d = rad * 1.1;
          const hw = d * 0.78;
          if (j < level) {
            this.pips.fillStyle(PAL.cta, 1);
            this.pips.fillTriangle(px, row.y - d, px + hw, row.y, px, row.y + d);
            this.pips.fillStyle(PAL.ctaLo, 1);
            this.pips.fillTriangle(px, row.y - d, px - hw, row.y, px, row.y + d);
            this.pips.fillStyle(0xffffff, 0.6);
            this.pips.fillCircle(px + d * 0.16, row.y - d * 0.34, rad * 0.24);
          } else {
            this.pips.lineStyle(1.3, PAL.line, 0.45);
            this.pips.lineBetween(px, row.y - d, px + hw, row.y);
            this.pips.lineBetween(px + hw, row.y, px, row.y + d);
            this.pips.lineBetween(px, row.y + d, px - hw, row.y);
            this.pips.lineBetween(px - hw, row.y, px, row.y - d);
          }
        }
        const cost = upgradeCost(level, row.key);
        const maxed = level >= max;
        const afford = !maxed && st.gems >= cost;
        // A small gold gem before the price says at a glance what it is paid in.
        if (!maxed) {
          const gx = row.cost.x - row.cost.width - 6 * u;
          const gy = row.y;
          const gd = 4.2 * u;
          this.pips.fillStyle(PAL.gold, 1);
          this.pips.fillTriangle(gx, gy - gd, gx + gd * 0.78, gy, gx, gy + gd);
          this.pips.fillStyle(PAL.goldLo, 1);
          this.pips.fillTriangle(gx, gy - gd, gx - gd * 0.78, gy, gx, gy + gd);
          this.pips.lineStyle(0.9, PAL.bgDeep, 0.45);
          this.pips.lineBetween(gx, gy - gd, gx + gd * 0.78, gy);
          this.pips.lineBetween(gx + gd * 0.78, gy, gx, gy + gd);
          this.pips.lineBetween(gx, gy + gd, gx - gd * 0.78, gy);
          this.pips.lineBetween(gx - gd * 0.78, gy, gx, gy - gd);
        }
        const costText = maxed ? 'Max' : `${cost} gems`;
        if (row.cost.text !== costText) row.cost.setText(costText);
        // What can be bought right now is said bright in gator gold, and what
        // cannot yet waits dimmer, so a row that is tappable is seen at once.
        row.cost.setColor(maxed ? TEX.ink2 : TEX.gold).setAlpha(afford ? 1 : maxed ? 0.7 : 0.5);
        row.label.setAlpha(afford ? 1 : 0.55);
      });
      // The firefly lure: one light bought again and again, so its strip reads
      // the minutes banked rather than a row of pips. The gold bar drains as
      // the minutes are spent, an empty track says the lure is out, and "Full"
      // says the three minutes are banked, so the one price that never rises
      // is read at a glance.
      const lit = st.lureTime > 0;
      const full = st.lureTime >= LURE_MAX_TIME;
      const bar = this.lureBar;
      this.pips.fillStyle(PAL.bgDeep, 0.85);
      this.pips.fillRoundedRect(bar.x, bar.y, bar.w, bar.h, bar.h / 2);
      if (lit) {
        const part = Phaser.Math.Clamp(st.lureTime / LURE_MAX_TIME, 0, 1);
        this.pips.fillStyle(PAL.gold, 1);
        this.pips.fillRoundedRect(bar.x, bar.y, Math.max(bar.h, bar.w * part), bar.h, bar.h / 2);
        this.pips.fillStyle(PAL.goldHi, 0.4);
        this.pips.fillRoundedRect(
          bar.x + 2,
          bar.y + 1.5,
          Math.max(0, bar.w * part - 4),
          Math.max(1, bar.h * 0.32),
          bar.h * 0.16
        );
      }
      this.pips.lineStyle(1.5, PAL.gold, lit ? 0.75 : 0.35);
      this.pips.strokeRoundedRect(bar.x, bar.y, bar.w, bar.h, bar.h / 2);
      const afford = !full && st.gems >= LURE_COST;
      const lureTimeText = lit ? ranFor(Math.ceil(st.lureTime)) : 'Not lit';
      if (this.lureTime.text !== lureTimeText) this.lureTime.setText(lureTimeText);
      this.lureTime.setColor(lit ? TEX.goldHi : TEX.ink3);
      const lureCostText = full ? 'Full' : `${LURE_COST} gems`;
      if (this.lureCost.text !== lureCostText) this.lureCost.setText(lureCostText);
      // The price is said bright in gator gold while the lure can be bought,
      // and dimmer while it cannot, so what is tappable is seen at once.
      this.lureCost.setColor(afford ? TEX.gold : full ? TEX.ink2 : TEX.gold).setAlpha(afford || full ? 1 : 0.5);
      this.lureIcon.setTint(lit || afford ? PAL.special : PAL.ink3);
      this.lureIcon.setAlpha(lit || afford ? 1 : 0.55);
      this.lureLabel.setAlpha(afford ? 1 : 0.7);
    }
    // The guided first run's lesson, or a swamp tip, in the coach card: put away
    // while the run is paused or over, so nothing it says stands over the cards.
    this.drawCoach(lesson, delta, over || paused);
    // The gold ring round the control the lesson being taught is about.
    this.drawCoachRing(lesson ? swamp.lessonControl || '' : '');
    // The view's buttons stand on the map corner while the swamp is being played,
    // and go with the tip and the lesson card when a card takes the screen.
    this.drawView(!!st && !over && !paused);
  }

  // A swamp tip, said once in the coach card for a few seconds: it never asks
  // anything, and a tap on it puts it away.
  coachTip(text, seconds = 7) {
    if (!text) return;
    this.tipCard = text;
    this.tipCardUntil = (this.time.now || 0) + seconds * 1000;
  }

  // True while a tip card is standing, or a card is still sliding away, so the
  // swamp's next tip waits for it.
  coachBusy() {
    const now = this.time.now || 0;
    return !!(this.tipCard && now < this.tipCardUntil) || this.cardExit > 0;
  }

  // True when a point is on a tip card, which a tap puts away: the swamp never
  // takes that tap as a lash.
  onCoachCard(x, y) {
    const r = this.coachRect;
    if (!r || !this.cardPrev || this.cardPrev.kind !== 'tip') return false;
    if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) return false;
    this.tipCard = '';
    this.tipCardUntil = 0;
    return true;
  }

  // The rectangles the coach card must keep clear of, in the safe box's own
  // coordinates: the readings and the map at the top, the bullfrog's bar, the
  // frog at the centre of the view and the touch controls at the foot. They are
  // measured from where those things are actually drawn, so every shape of
  // panel — a notched phone, a tablet, a phone on its side — is covered.
  coachObstacles() {
    const w = this.w;
    const h = this.h;
    const ui = this.ui || 1;
    const lite = this.lite;
    const out = [];
    const add = (kind, x, y, cw, ch) => out.push({ kind, x, y, w: cw, h: ch });
    // The readings down the top-left corner.
    add('hud', 6 * ui, 6 * ui, 232 * ui, 46 * ui);
    const scoreW = Math.max(120 * ui, 44 * ui + this.score.width + 12 * ui);
    add('hud', 6 * ui, 46 * ui, scoreW, 26 * ui);
    if (!lite) {
      add('hud', 6 * ui, 76 * ui, 44 * ui, 28 * ui);
      add('hud', 6 * ui, 108 * ui, Math.max(90 * ui, 16 * ui + this.best.width + 10 * ui), 26 * ui);
      add('hud', 6 * ui, 134 * ui, 104 * ui, 26 * ui);
      add('hud', 6 * ui, 164 * ui, Math.max(80 * ui, 44 * ui + this.gemHudText.width + 10 * ui), 28 * ui);
    }
    // The pause and sound buttons in the top-right corner.
    add('hud', w - 110 * ui, 6 * ui, 106 * ui, 60 * ui);
    // The minimap and the view buttons beside it.
    if (!lite) add('hud', this.mapX - 6 * ui, this.mapY - 6 * ui, this.mapSize + 12 * ui, this.mapSize + 12 * ui);
    const zt = Math.min(this.viewInY - this.viewR, this.viewOutY - this.viewR, this.viewResetY - this.viewResetR) - 6 * ui;
    const zb = Math.max(this.viewInY + this.viewR, this.viewOutY + this.viewR, this.viewResetY + this.viewResetR) + 6 * ui;
    add('hud', this.viewX - this.viewR - 6 * ui, zt, this.viewR * 2 + 12 * ui, zb - zt);
    // The bullfrog's bar, its level badge and the line under it.
    add('hud', this.mapX - 60 * ui, this.bossY - 14 * ui, this.mapSize + 66 * ui, 46 * ui);
    // The frog at the centre of the view, as big as it is at the run's level.
    const sw = this.scene.get('Swamp');
    const lv = (sw && sw.state && sw.state.bossLevel) || 1;
    const fs = frogScale(lv);
    const cx = w / 2;
    const cy = (h - (this.bandH || 0)) / 2;
    add('frog', cx - 46 * fs * ui, cy - 38 * fs * ui, 92 * fs * ui, 76 * fs * ui);
    // The touch controls, with the ring a wound-up button draws round itself.
    if (this.touch) {
      const pad = this.joyR + 18 * ui;
      add('controls', this.joyX - pad, this.joyY - pad, pad * 2, pad * 2);
      const b = this.btnR + 18 * ui;
      add('controls', this.tongueX - b, this.tongueY - b, b * 2, b * 2);
      add('controls', this.hopX - b, this.hopY - b, b * 2, b * 2);
      add('controls', this.diveX - b, this.diveY - b, b * 2, b * 2);
    }
    return out;
  }

  // The room the words have on a card: the badge at the left end and, on a
  // lesson, the skip button at the right — with the back button beside it
  // whenever there is a lesson before this one — and a little air round all.
  coachChrome(ui, badge, btnR, skip, back = false) {
    const buttons = skip ? (back ? 2 : 1) : 0;
    return {
      left: 11 * ui + badge + 8 * ui,
      right: buttons ? 11 * ui + 10 * ui + buttons * btnR * 2 + (buttons - 1) * 6 * ui : 11 * ui + 8 * ui
    };
  }

  // Measures the coach card for a line and picks its slot: the font steps down
  // from 16 to 12 until the card fits a free slot, and the words wrap to the
  // card's width, so a lesson is never hidden and never covers anything.
  measureCoach(text, kind) {
    const ui = this.ui || 1;
    const w = this.w;
    const h = this.h;
    const maxW = Math.min(w - 24 * ui, 420 * ui);
    const badge = 26 * ui;
    const btnR = 15 * ui;
    const skip = kind === 'lesson';
    const sw0 = this.scene.get('Swamp');
    const back = skip && !!(sw0 && sw0.lesson > 0);
    const chrome = this.coachChrome(ui, badge, btnR, skip, back);
    const obstacles = this.coachObstacles();
    const t = this.lessonText;
    if (t.text !== text) t.setText(text);
    // The size chosen is the largest that keeps the card to two lines, or, when
    // no size can, the largest that keeps it to three: a big card reading four
    // or five lines is a block on the screen rather than a line of help.
    let two = null;
    let three = null;
    let any = null;
    for (const base of [16, 14, 13, 12]) {
      const font = Math.max(11, Math.round(base * ui));
      t.setFontSize(`${font}px`);
      let cardW = maxW;
      let cardH = 0;
      let wrap = 0;
      let slot = null;
      for (let pass = 0; pass < 2; pass++) {
        wrap = Math.max(40, cardW - chrome.left - chrome.right);
        t.setWordWrapWidth(wrap);
        const textH = t.height;
        cardH = Math.max(textH + 22 * ui, 2 * btnR + 12 * ui, badge + 14 * ui);
        slot = pickCoachSlot({ w, h, ui, cardW, cardH, obstacles });
        if (!slot) break;
        if (slot.w >= cardW - 0.5) break;
        cardW = slot.w;
      }
      if (!slot) continue;
      const textH = t.height;
      const lines = Math.max(1, Math.round(textH / (font * 1.112)));
      const cand = { font, wrap, textH, slot, badge, btnR, skip, back, kind, text, chrome };
      if (!any) any = cand;
      if (!two && lines <= 2) two = cand;
      if (!three && lines <= 3) three = cand;
    }
    let chosen = two || three || any;
    if (!chosen) {
      // Nowhere fits at any size — an extremely small panel: the card takes the
      // place that covers the least, and is still said rather than hidden.
      const font = Math.max(11, Math.round(12 * ui));
      t.setFontSize(`${font}px`);
      const wrap = Math.max(40, maxW - chrome.left - chrome.right);
      t.setWordWrapWidth(wrap);
      const textH = t.height;
      const cardH = Math.max(textH + 22 * ui, 2 * btnR + 12 * ui, badge + 14 * ui);
      let topBottom = 0;
      let controlsTop = h;
      for (const o of obstacles) {
        if (o.kind === 'hud') topBottom = Math.max(topBottom, o.y + o.h);
        if (o.kind === 'controls') controlsTop = Math.min(controlsTop, o.y);
      }
      const cands = [
        topBottom + 10 * ui,
        6 * ui,
        controlsTop - 10 * ui - cardH
      ];
      let best = null;
      let bestScore = Infinity;
      for (const cy of cands) {
        const y = Math.max(4 * ui, Math.min(cy, h - 8 * ui - cardH));
        const r = { x: (w - maxW) / 2, y, w: maxW, h: cardH };
        let score = 0;
        for (const o of obstacles) {
          const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
          const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
          if (ox > 0 && oy > 0) score += ox * oy * (o.kind === 'frog' ? 4 : 1);
        }
        if (score < bestScore) {
          bestScore = score;
          best = r;
        }
      }
      chosen = {
        font,
        wrap,
        textH,
        slot: { slot: 'fallback', ...best },
        badge,
        btnR,
        skip,
        back,
        kind,
        text,
        chrome
      };
    }
    // The words are left set as the chosen card has them, so the frame that
    // draws it does not have to size and wrap them again.
    t.setFontSize(`${chosen.font}px`);
    t.setWordWrapWidth(chosen.wrap);
    this.lessonFont = chosen.font;
    this.lessonWrap = chosen.wrap;
    return chosen;
  }

  // The coach card: the guided first run's lesson, or a swamp tip, said in one
  // short card. It sits where the slot picker found room — under the top HUD by
  // default, between the corners sideways, above the controls on a very short
  // panel — and never covers the readings, the frog or the controls. The card
  // is opaque with a breathing gold rim, flashes and slides in from above, and
  // pulses again every few seconds while it waits so a glance missed the first
  // time is drawn back. A lesson has a skip button and a gold ring on the
  // control it teaches; a tip has neither and a tap puts it away.
  drawCoach(lesson, delta = 16, instant = false) {
    const now = this.time.now || 0;
    if (this.tipCard && now >= this.tipCardUntil) this.tipCard = '';
    const tip = lesson || instant ? '' : this.tipCard;
    const text = lesson || tip;
    const kind = lesson ? 'lesson' : tip ? 'tip' : '';
    const ui = this.ui || 1;

    // Put away, or sliding out upward once the card is done.
    if (!text) {
      this.skipBtn = null;
      this.backBtn = null;
      this.backIcon.setVisible(false);
      this.coachRect = null;
      if (instant || !this.cardPrev || this.cardExit <= 0) {
        this.cardExit = 0;
        this.hideCoach();
        return;
      }
      this.cardExit = Math.max(0, this.cardExit - delta / 240);
      if (this.cardExit <= 0) {
        this.hideCoach();
        return;
      }
      this.paintCoach(this.cardPrev, 1 - this.cardExit, this.cardExit, true);
      return;
    }

    // A new card springs in from above with a gold flash, and its glow pulses
    // again every few seconds while it waits.
    const sw = this.scene.get('Swamp');
    const lv = (sw && sw.state && sw.state.bossLevel) || 1;
    // The lesson number is part of the key, so stepping back or forward to
    // another line measures the card again, with or without the back button.
    const lessonNo = sw ? sw.lesson : -1;
    const key = `${kind}|${text}|${lessonNo}|${this.w}x${this.h}|${Math.round(ui * 100)}|${this.lite ? 1 : 0}|${lv}`;
    if (key !== this.cardKey) {
      this.cardKey = key;
      this.cardLayout = this.measureCoach(text, kind);
      this.cardPrev = { text, kind, layout: this.cardLayout };
      this.cardK = 1;
      this.cardExit = 0;
      this.cardFlash = 1;
      this.cardPulse = 0;
      this.cardNextPulse = now + 4000;
      if (this.lessonShown !== text) {
        this.lessonShown = text;
        haptic('card');
      }
    }
    this.cardExit = 0;
    this.cardK = Math.max(0, (this.cardK || 0) - delta / 320);
    this.cardFlash = Math.max(0, this.cardFlash - delta / 520);
    this.cardPulse = Math.max(0, this.cardPulse - delta / 700);
    if (now >= this.cardNextPulse) {
      this.cardNextPulse = now + 4000;
      this.cardPulse = 1;
    }
    const ease = 1 - Math.pow(1 - (1 - this.cardK), 3);
    this.paintCoach(this.cardPrev, 1 - ease, Math.min(1, 0.2 + 0.8 * ease), false);
  }

  // The card is off the screen: its panel, words, badge and skip button go.
  hideCoach() {
    this.lessonGfx.clear();
    this.lessonGfx.setAlpha(1);
    this.lessonText.setVisible(false).setAlpha(1);
    this.lessonBadge.setVisible(false).setAlpha(1);
    this.skipIcon.setVisible(false).setAlpha(1);
    this.skipBtn = null;
    this.backIcon.setVisible(false).setAlpha(1);
    this.backBtn = null;
    this.coachRect = null;
    this.cardPrev = null;
    this.cardKey = '';
    this.lessonShown = '';
  }

  // Draws the card: `rise` is 0 when it stands in its slot and 1 when it is a
  // card's height above it, and `alpha` fades the whole of it as it moves.
  paintCoach(prev, rise, alpha, exiting) {
    const now = this.time.now || 0;
    const ui = this.ui || 1;
    const L = prev.layout;
    const s = L.slot;
    const x = s.x;
    const w = s.w;
    const h = s.h;
    // In the top band the card comes down from above the panel's edge; in the
    // other slots it only drops a little into place, so it never crosses the
    // readings it was placed clear of.
    const travel = s.slot === 'band' ? h + 16 * ui : 10 * ui;
    const top = s.y - rise * travel;
    const mid = top + h / 2;
    const g = this.lessonGfx;
    g.clear();
    const box = { x, y: top, w, h };
    const breathe = 0.5 + 0.5 * Math.sin((now / 1000) * ((Math.PI * 2) / 1.6));
    const glowPower = 0.18 + 0.14 * breathe + 0.34 * this.cardFlash + 0.26 * this.cardPulse;
    g.fillStyle(PAL.bgDeep, 0.55);
    g.fillRoundedRect(x, top + 4 * ui, w, h, 13 * ui);
    glowPill(g, box, 13 * ui, PAL.goldGlow, glowPower);
    // An opaque panel with a lit top edge and a thick gold rim, so it never
    // blends into the water behind it.
    g.fillStyle(PAL.panel, 1);
    g.fillRoundedRect(x, top, w, h, 13 * ui);
    g.fillStyle(PAL.panelHi, 0.95);
    g.fillRoundedRect(x + 3 * ui, top + 3 * ui, w - 6 * ui, Math.min(h * 0.42, 24 * ui), 11 * ui);
    g.lineStyle(2.4 * ui, PAL.gold, 0.8 + 0.18 * this.cardFlash);
    g.strokeRoundedRect(x, top, w, h, 13 * ui);
    if (this.cardFlash > 0.01) {
      g.lineStyle(1.6 * ui, PAL.goldHi, 0.5 * this.cardFlash);
      g.strokeRoundedRect(x + 2.5 * ui, top + 2.5 * ui, w - 5 * ui, h - 5 * ui, 11 * ui);
    }
    // The badge at the left end: the cap for a lesson, a lightbulb for a tip.
    const badge = L.badge;
    const badgeX = x + 11 * ui + badge / 2;
    const icon = prev.kind === 'tip' ? 'icon-lightbulb' : 'icon-graduation-cap';
    if (this.lessonBadge.texture.key !== icon) this.lessonBadge.setTexture(icon);
    this.lessonBadge
      .setVisible(true)
      .setPosition(badgeX, mid)
      .setDisplaySize(badge * 0.62, badge * 0.62)
      .setAlpha(alpha);
    g.fillStyle(PAL.panelHi, 0.95);
    g.fillCircle(badgeX, mid, badge / 2);
    g.lineStyle(1.8 * ui, PAL.gold, 0.8);
    g.strokeCircle(badgeX, mid, badge / 2);
    // The words between the badge and the skip button, re-wrapped and resized
    // only when the card has changed.
    const t = this.lessonText;
    if (t.text !== prev.text) t.setText(prev.text);
    if (this.lessonFont !== L.font) {
      this.lessonFont = L.font;
      t.setFontSize(`${L.font}px`);
    }
    if (this.lessonWrap !== L.wrap) {
      this.lessonWrap = L.wrap;
      t.setWordWrapWidth(L.wrap);
    }
    const skip = prev.kind === 'lesson' && !exiting;
    const back = skip && !!L.back;
    const textL = x + L.chrome.left;
    const textR = x + w - L.chrome.right;
    t.setPosition((textL + textR) / 2, top + (h - t.height) / 2)
      .setVisible(true)
      .setAlpha(alpha);
    // The skip button: a small round button rimmed in gold, apart from the
    // words it sits beside, so it reads as something to press. The back button
    // is its twin on the left, so the two speak for themselves as a pair.
    if (skip) {
      const btnR = L.btnR;
      const btnX = x + w - 11 * ui - btnR;
      this.skipBtn = { x: btnX, y: mid, r: btnR };
      this.skipIcon
        .setVisible(true)
        .setPosition(btnX, mid)
        .setDisplaySize(btnR * 1.15, btnR * 1.15)
        .setAlpha(alpha);
      g.fillStyle(PAL.panelHi, 0.95);
      g.fillCircle(btnX, mid, btnR);
      g.lineStyle(1.6 * ui, PAL.gold, 0.65);
      g.strokeCircle(btnX, mid, btnR);
      if (back) {
        const backX = btnX - btnR * 2 - 6 * ui;
        this.backBtn = { x: backX, y: mid, r: btnR };
        this.backIcon
          .setVisible(true)
          .setPosition(backX, mid)
          .setDisplaySize(btnR * 1.15, btnR * 1.15)
          .setAlpha(alpha);
        g.fillStyle(PAL.panelHi, 0.95);
        g.fillCircle(backX, mid, btnR);
        g.lineStyle(1.6 * ui, PAL.gold, 0.65);
        g.strokeCircle(backX, mid, btnR);
      } else {
        this.backBtn = null;
        this.backIcon.setVisible(false);
      }
    } else {
      this.skipBtn = null;
      this.skipIcon.setVisible(false);
      this.backBtn = null;
      this.backIcon.setVisible(false);
    }
    this.lessonGfx.setAlpha(alpha);
    this.coachRect = exiting ? null : { x, y: top, w, h };
  }

  // The gold ring round the control a lesson teaches, pulsing while the lesson
  // waits: the pad, the lash button, the hop arrows, the dive chevron or the
  // pause button.
  drawCoachRing(control) {
    const g = this.ringGfx;
    g.clear();
    if (!control) return;
    if (!this.touch && control !== 'pause') return;
    const ui = this.ui || 1;
    const t = (this.time.now || 0) / 1000;
    const pulse = 0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / 1.15));
    let x = 0;
    let y = 0;
    let r = 0;
    if (control === 'pad') {
      // The ring follows the floating pad while one is up, and otherwise points
      // at the corner pad it has always rung.
      const pad = this.padFloat && this.padFloat.id !== null ? this.padFloat : null;
      x = pad ? pad.x : this.joyX;
      y = pad ? pad.y : this.joyY;
      r = this.joyR + 4 * ui;
    } else if (control === 'tongue') {
      x = this.tongueX;
      y = this.tongueY;
      r = this.btnR + 9 * ui;
    } else if (control === 'hop') {
      x = this.hopX;
      y = this.hopY;
      r = this.btnR + 4 * ui;
    } else if (control === 'dive') {
      x = this.diveX;
      y = this.diveY;
      r = this.btnR + 4 * ui;
    } else if (control === 'pause') {
      x = this.pauseX;
      y = this.pauseY;
      r = 24 * ui;
    } else {
      return;
    }
    const rr = r + (1.5 + 2.5 * pulse) * ui;
    g.lineStyle(7 * ui, PAL.goldGlow, 0.08 + 0.08 * pulse);
    g.strokeCircle(x, y, rr + 2 * ui);
    g.lineStyle(2.6 * ui, PAL.gold, 0.55 + 0.4 * pulse);
    g.strokeCircle(x, y, rr);
    g.lineStyle(1.4 * ui, PAL.goldHi, 0.25 + 0.3 * pulse);
    g.strokeCircle(x, y, r + 1 * ui);
  }

  // The swamp's challenge, read on the compact card of the pause card: what this
  // level asks for on the left, and how far the run has got with it and what it
  // pays on the right. It is said once at the foot of the screen when it is
  // picked, and it never stands on the playfield.
  drawGoal(menu, swamp, st) {
    const info = menu && st ? swamp.challengeInfo() : null;
    this.goalHead.setVisible(!!info);
    this.goalLine.setVisible(!!info);
    this.goalProgress.setVisible(!!info && !!info.progress);
    this.goalGemIcon.setVisible(!!info);
    this.goalGemText.setVisible(!!info);
    if (!info) return;
    if (this.goalLine.text !== info.text) this.goalLine.setText(info.text);
    const progText = info.progress || '';
    if (this.goalProgress.text !== progText) this.goalProgress.setText(progText);
    const gemsText = String(info.gems);
    if (this.goalGemText.text !== gemsText) this.goalGemText.setText(gemsText);
  }

  // The low-health warning: under a quarter of its health the screen edges glow
  // red and pulse slowly, and the heart beside the health bar beats, so a run that
  // is nearly over is felt before it ends. It eases away the moment the frog eats
  // or heals back above the quarter, and it never comes on paused or over.
  drawLowHealth(st, over, paused, delta) {
    const g = this.lowGfx;
    g.clear();
    const low = !!st && !over && !paused && st.health > 0 && st.health < (st.maxHealth || 100) * 0.25;
    const base = 20 * ((this.chrome || this.ui) || 1);
    if (!low) {
      this.lowPhase = 0;
      this.heartIcon.setDisplaySize(base, base);
      return;
    }
    // The pulse is slow: one full beat every two seconds.
    this.lowPhase = (this.lowPhase + (delta / 1000) * Math.PI) % (Math.PI * 2);
    const pulse = 0.5 - 0.5 * Math.cos(this.lowPhase);
    // The heart beside the health bar beats with the same slow pulse.
    const beat = 1 + 0.32 * pulse;
    this.heartIcon.setDisplaySize(base * beat, base * beat);
    // The edges of the playfield glow red, fading in to nothing over the water.
    // They are the screen's own edges, so they reach the island and the home
    // indicator as the picture does, rather than stopping at the safe area.
    const fx = this.fx || 0;
    const fy = this.fy || 0;
    const w = this.fw || this.w;
    const area = this.fh || this.h;
    const depth = Math.min(w, area) * 0.17;
    const alpha = 0.42 + 0.42 * pulse;
    const bands = 8;
    for (let i = 0; i < bands; i++) {
      const width = depth * ((i + 1) / bands);
      g.fillStyle(PAL.danger, (alpha / bands) * Math.pow(1 - i / bands, 1.25));
      g.fillRect(fx, fy, w, width);
      g.fillRect(fx, fy + area - width, w, width);
      g.fillRect(fx, fy, width, area);
      g.fillRect(fx + w - width, fy, width, area);
    }
  }

  // The run summary: the frog, the score in large type with the best under it,
  // a line when the run beat the best, and what the run gathered and lasted.
  renderSummary(st, over) {
    const shown = over && !!st;
    this.sumGfx.setVisible(shown);
    this.sumFrog.setVisible(shown);
    this.sumBadge.setVisible(shown);
    this.sumBadgeIcon.setVisible(shown);
    this.sumRank.setVisible(shown);
    this.sumScore.setVisible(shown);
    this.sumBest.setVisible(shown);
    this.sumLevel.setVisible(shown);
    this.retryIcon.setVisible(shown);
    this.titleIcon.setVisible(shown);
    this.sumRows.forEach((row) => {
      row.label.setVisible(shown);
      row.value.setVisible(shown);
    });
    // A Daily Swamp marks the day's own best beaten, and the run that beat it.
    const daily = !!(st && st.daily);
    const freshDaily = daily && !!st.newDaily;
    this.sumNew.setVisible(shown && (st.newBest || freshDaily));
    if (shown) {
      const newText = freshDaily ? 'New Daily Best' : 'New Best';
      if (this.sumNew.text !== newText) this.sumNew.setText(newText);
    }
    // A skin the run unlocked by reaching a rank for the first time, and the
    // universe the run was played in, said under the score.
    const swamp = this.scene.get('Swamp');
    const uniName = swamp && swamp.universe && swamp.universe.name ? swamp.universe.name : '';
    this.sumSkin.setVisible(shown && (!!st.newSkin || !!uniName));
    if (shown) {
      const skinText = st.newSkin ? `New Skin: ${st.newSkin}${uniName ? ' · ' + uniName : ''}` : uniName;
      if (this.sumSkin.text !== skinText) this.sumSkin.setText(skinText);
    }
    if (!shown) {
      this.sumWasShown = false;
      if (this.sumTween) {
        this.sumTween.stop();
        this.sumTween = null;
      }
      return;
    }
    // The summary's score counts up from nothing, so the run's score is seen
    // being counted out as its badge and its best are read.
    if (!this.sumWasShown) {
      this.sumWasShown = true;
      this.sumShown = 0;
      if (this.sumTween) this.sumTween.stop();
      const to = st.score;
      this.sumTween = this.tweens.addCounter({
        from: 0,
        to,
        duration: Math.min(900, 500 + to * 0.05),
        ease: 'Cubic.easeOut',
        onUpdate: (tw) => {
          this.sumShown = Math.round(tw.getValue());
          if (this.sumScore.visible) this.sumScore.setText(this.sumShown.toLocaleString('en-US'));
        },
        onComplete: () => {
          this.sumShown = to;
          this.sumTween = null;
          if (this.sumScore.visible) this.sumScore.setText(to.toLocaleString('en-US'));
        }
      });
    }
    // The rank the run earned, as a badge and its name in gold capitals.
    const rank = st.rank || 0;
    const rankKey = rankIcon(this, rank);
    if (this.sumBadgeKey !== rankKey) {
      this.sumBadgeKey = rankKey;
      this.sumBadgeIcon.setTexture(rankKey);
    }
    const size = (this.badgeR || 20) * 1.1;
    this.sumBadgeIcon.setDisplaySize(size, size);
    const put = (obj, text) => {
      if (obj.text !== text) obj.setText(text);
    };
    put(this.sumRank, rankName(rank));
    put(this.sumScore, Math.min(this.sumShown, st.score).toLocaleString('en-US'));
    put(
      this.sumBest,
      daily ? `Today's Best ${st.dailyBest.toLocaleString('en-US')}` : `Best ${st.best.toLocaleString('en-US')}`
    );
    put(this.sumLevel, `Level ${st.bossLevel || 1} Reached`);
    put(this.sumRows[0].value, st.gemsFound.toLocaleString('en-US'));
    put(this.sumRows[1].value, st.eaten.toLocaleString('en-US'));
    put(this.sumRows[2].value, ranFor(st.runTime));
  }

  // The pop-up for the special morph a long run's gift ad has unlocked. It sits
  // over everything, with the frog in the new morph, its number, its name and
  // its rarity, a gold Wear it that wears it and an X that closes it back to the
  // summary. Nothing behind it answers while it stands. When the gift is the
  // last of the collection, the pop-up is the celebration of every morph.
  renderGift() {
    const swamp = this.scene.get('Swamp');
    const got = swamp && swamp.giftMorph;
    const on = !!got;
    const done = on && !!swamp.giftDone;
    for (const t of [
      this.giftGfx,
      this.giftTitle,
      this.giftNum,
      this.giftFrog,
      this.giftName,
      this.giftFamily,
      this.giftNote,
      this.giftWear,
      this.giftClose
    ]) {
      t.setVisible(on);
    }
    if (!on) return;
    const { w, h } = this;
    const cw = Math.min(w - 40, 300);
    const ch = Math.min(h - 150, 320);
    const cx = w / 2;
    const top = (h - ch) / 2;
    const b = { x: cx - cw / 2, y: top, w: cw, h: ch };
    this.giftBox = b;
    const t = Math.min(1, ch / 320);
    this.giftWearBox = { x: cx - 84, y: top + ch - 76 * t, w: 168, h: 42 };
    this.giftCloseBox = { x: cx + cw / 2 - 28, y: top + 28 };
    const g = this.giftGfx;
    g.clear();
    g.fillStyle(PAL.bgDeep, 0.78);
    g.fillRect(0, 0, w, h);
    g.fillStyle(PAL.bgDeep, 0.6);
    g.fillRoundedRect(b.x - 4, b.y + 8, b.w + 8, b.h + 4, 26);
    g.fillStyle(PAL.panel, 0.99);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, 22);
    facePill(g, b, 22, 0.14);
    g.lineStyle(1.8, PAL.lineHi, 0.55);
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, 22);
    g.fillStyle(PAL.gold, 1);
    g.fillRoundedRect(cx - 96, b.y - 11, 192, 24, 12);
    g.lineStyle(1.4, PAL.goldHi, 0.8);
    g.strokeRoundedRect(cx - 96, b.y - 11, 192, 24, 12);
    g.fillStyle(PAL.panelLo, 0.96);
    g.fillCircle(this.giftCloseBox.x, this.giftCloseBox.y, 15);
    g.lineStyle(1.5, PAL.line, 0.5);
    g.strokeCircle(this.giftCloseBox.x, this.giftCloseBox.y, 15);
    const wb = this.giftWearBox;
    ctaPill(g, wb, wb.h / 2, false);
    const k = Math.min(1, cw / 300);
    this.giftTitle
      .setText(done ? `ALL ${MORPHS.length} UNLOCKED` : 'MORPH UNLOCKED')
      .setPosition(cx, b.y + 2)
      .setFontSize(`${Math.max(10, Math.round(11 * k))}px`);
    if (got.stars >= 6) this.giftNum.setText(`${morphNumber(got)} · Special`);
    else this.giftNum.setText(morphNumber(got));
    this.giftNum.setPosition(cx, b.y + 26).setFontSize(`${Math.max(11, Math.round(13 * k))}px`);
    // Bake the new morph's frames the first time it is shown, so the pop-up
    // shows the animal it really is.
    ensureFrogFrames(this, got);
    const key = `${got.prefix}frog`;
    if (this.giftFrog.texture.key !== key) this.giftFrog.setTexture(key);
    if (done) {
      // The full collection: the frog a little smaller, the note under the
      // family and the gold pill at the foot, so the words have room.
      const size = Math.min(ch * 0.25, 90 * t);
      this.giftFrog.setDisplaySize(size, size).setPosition(cx, b.y + 48 + size / 2);
      this.giftName
        .setText(got.name)
        .setPosition(cx, b.y + ch - 170 * t)
        .setFontSize(`${Math.max(14, Math.round(20 * k))}px`);
      this.giftFamily
        .setPosition(cx, b.y + ch - 143 * t)
        .setText(`${got.family} · ${'★'.repeat(got.stars)}`);
      this.giftNote
        .setText('Every morph is yours — keep an eye out for new morphs in updates and events.')
        .setVisible(true)
        .setPosition(cx, b.y + ch - 110 * t)
        .setWordWrapWidth(Math.max(120, cw - 48))
        .setFontSize(`${Math.max(11, Math.round(12 * k))}px`);
    } else {
      const size = Math.min(ch * 0.4, 120);
      this.giftFrog.setDisplaySize(size, size).setPosition(cx, b.y + 48 + size / 2);
      this.giftName
        .setText(got.name)
        .setPosition(cx, b.y + ch - 114)
        .setFontSize(`${Math.max(16, Math.round(22 * k))}px`);
      this.giftFamily
        .setPosition(cx, b.y + ch - 90)
        .setText(`${got.family} · ${'★'.repeat(got.stars)}`);
      this.giftNote.setVisible(false);
    }
    this.giftWear
      .setPosition(cx, wb.y + wb.h / 2)
      .setFontSize(`${Math.max(12, Math.round(15 * k))}px`);
    this.giftClose.setPosition(this.giftCloseBox.x, this.giftCloseBox.y);
  }

  // the run back or the gems it gathered saved for the next run, with "No thanks"
  // beside it. Only these two buttons answer it, and a tap anywhere else on the
  // summary is never taken as a yes. While the reward is asked for the pill says
  // "Bonus!" and waits, and once the gems are saved it counts them up in gold.
  renderReward(swamp, st, over) {
    const kind = over && st ? swamp.offerKind() : null;
    // The reward being asked for right now. While it is on its way the offer is
    // not a button: it is drawn as the wait it is, and saying no waits with it.
    const busy = !!kind && !!swamp.rewarding;
    // The gems of a reward just given, counted up in the pill where the offer
    // stood, so a reward is seen being given and not only said.
    const counting = !kind && over && (this.gemFlashUntil || 0) > (this.time.now || 0);
    const show = !!kind || counting;
    const gold = !!kind && !busy;
    this.rewardGfx.setVisible(show);
    this.rewardText.setVisible(show);
    this.noThanks.setVisible(show && !!kind && !busy);
    if (!show) return;
    const b = this.rewardBtn;
    const n = this.noThanksBtn;
    const g = this.rewardGfx;
    g.clear();
    // The offer: frog foot orange with its words dark on it, a soft glow behind
    // it while it is orange, and the swamp's own panels while the reward is
    // being given or counted, so the wait and the count read as news rather than
    // as buttons.
    if (gold) glowPill(g, b, b.h / 2, PAL.specialGlow, 0.35);
    lipPill(g, b, b.h / 2, 3, 0.85);
    g.fillStyle(gold ? PAL.special : PAL.panelHi, 1);
    g.fillRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    if (gold) {
      g.fillStyle(PAL.specialHi, 0.3);
      g.fillRoundedRect(b.x + 4, b.y + 3, b.w - 8, b.h * 0.4, b.h * 0.2);
      facePill(g, b, b.h / 2, 0.14);
      g.lineStyle(2, PAL.specialHi, 0.85);
    } else {
      facePill(g, b, b.h / 2, 0.1);
      g.lineStyle(1.6, PAL.line, 0.5);
    }
    g.strokeRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    // Saying no: the quietest card, so it is there and plainly not the offer.
    if (kind) quietPill(g, n, n.h / 2, PAL.line, 0.45);
    // What the pill says: the heart given back, the gems this run gathered saved
    // for the next run, the wait while that is on its way, or the gems counted
    // up as they are saved. The words are drawn only when they change, and
    // shrunk to fit the pill.
    const label = busy
      ? 'Bonus!'
      : counting
        ? `+${Math.round(this.gemShown)} gems for the next run`
        : kind === 'revive'
          ? 'Watch Ad to Revive'
          : kind === 'morph'
            ? 'Watch Ad: Special Morph Gift'
            : `Watch Ad: Start Next Run with ${nextRunGems(st.gemsFound)} Gems`;
    if (label !== this.rewardLabel) {
      this.rewardLabel = label;
      const base = this.rewardSize || 12;
      const color = gold ? TEX.inkGold : counting ? TEX.gold : TEX.ink;
      this.rewardText.setColor(color).setText(label).setFontSize(`${base}px`);
      const room = b.w - 18;
      if (room > 0 && this.rewardText.width > room) {
        this.rewardText.setFontSize(`${Math.max(8, Math.floor((base * room) / this.rewardText.width))}px`);
      }
    }
  }

  // A new swamp, or the bullfrog back a level higher, says what to do for a
  // few seconds, so the goal is always out in the open.
  sayQuest(swamp, st, delta) {
    if (!st) return;
    const boss = swamp.boss || null;
    if (st !== this.runState) {
      this.runState = st;
      this.tipTime = 7;
      // A Daily Swamp is the same swamp for everyone today, and says so.
      this.tip.setText(swamp.daily ? DAILY : QUEST);
    } else if (boss && boss !== this.bossRef) {
      this.tipTime = 7;
      this.tip.setText(swamp.daily ? DAILY : QUEST);
    }
    this.bossRef = boss;
    if (this.tipTime > 0) this.tipTime -= Math.min(delta / 1000, 0.05);
  }

  // A line of the swamp's own, said in the tip for a few seconds: what has just
  // happened, such as a lily found or a life given back. The swamp can say a line
  // before this HUD is built, so it is kept until the tip exists and said then.
  say(text, seconds = 5) {
    if (!this.tip) {
      this.pendingTip = { text, seconds };
      return;
    }
    this.tip.setText(text);
    this.tipTime = seconds;
  }

  // A line flashed over the middle of the screen for a couple of seconds: the tip
  // at the foot gives way to the guided first run's lesson, so the news of a
  // reward must be said here, where the eye already is.
  flash(text, seconds = 2) {
    const t = this.flashText;
    if (!t) return;
    if (this.flashTween) this.flashTween.remove();
    this.tweens.killTweensOf(t);
    t.setVisible(true).setAlpha(1).setText(text).setColor(TEX.gold);
    this.flashTween = this.tweens.add({
      targets: t,
      alpha: 0,
      delay: seconds * 1000,
      duration: 350,
      onComplete: () => t.setVisible(false)
    });
  }

  // The gems a reward saved for the next run, counted up to their number in the
  // offer's own pill, where the offer stood a moment before: the count is what
  // shows the reward being given, and it is flashed gold to be seen.
  flashGems(n) {
    const total = Math.max(0, Math.round(n || 0));
    this.gemShown = 0;
    this.gemFlash = total;
    this.gemFlashUntil = (this.time.now || 0) + 2000;
    this.tweens.addCounter({
      from: 0,
      to: total,
      duration: 700,
      ease: 'Cubic.easeOut',
      onUpdate: (tw) => {
        this.gemShown = tw.getValue();
      }
    });
  }

  // The swamp's terrain as a small map. Redrawn only when a new swamp starts.
  //
  // A map cell is barely more than a pixel wide, so one cell at a time reads as a
  // field of speckles rather than as a map. The cells are gathered into blocks of
  // two by two instead, each block taking the average of the four cells in it, and
  // the blocks are then softened against their neighbours — the same softening the
  // swamp's own ground gets, at the map's own scale — so the red basin reads as
  // coolant pools among the dust and the open bog as water opening out. Each
  // block is drawn a hair over its share, so no seam of background shows between.
  drawMap(terrain, universe) {
    this.mapTerrain = terrain;
    const size = this.mapSize || MAP;
    const BLK = 2;
    const nb = Math.ceil(COLS / BLK);
    const span = size / nb;
    // A universe brings the map its own colours, so the minimap is drawn in the
    // place's own ground and water; every other place keeps the swamp's.
    const SW = (universe && universe.map) || SWATCH;
    this.mapGfx.clear();
    let src = new Float32Array(nb * nb * 3);
    for (let by = 0; by < nb; by++) {
      for (let bx = 0; bx < nb; bx++) {
        let red = 0;
        let green = 0;
        let blue = 0;
        let n = 0;
        for (let k = 0; k < BLK; k++) {
          for (let j = 0; j < BLK; j++) {
            const r = by * BLK + k;
            const c = bx * BLK + j;
            if (r >= ROWS || c >= COLS) continue;
            const col = SW[terrain[r][c]] || SWATCH[terrain[r][c]];
            red += (col >> 16) & 255;
            green += (col >> 8) & 255;
            blue += col & 255;
            n++;
          }
        }
        const i = (by * nb + bx) * 3;
        src[i] = red / n;
        src[i + 1] = green / n;
        src[i + 2] = blue / n;
      }
    }
    let dst = new Float32Array(src.length);
    for (let pass = 0; pass < 2; pass++) {
      for (let by = 0; by < nb; by++) {
        for (let bx = 0; bx < nb; bx++) {
          let red = 0;
          let green = 0;
          let blue = 0;
          let n = 0;
          for (let k = -1; k <= 1; k++) {
            const r = by + k < 0 ? 0 : by + k > nb - 1 ? nb - 1 : by + k;
            for (let j = -1; j <= 1; j++) {
              const c = bx + j < 0 ? 0 : bx + j > nb - 1 ? nb - 1 : bx + j;
              const w = k === 0 && j === 0 ? 4 : k === 0 || j === 0 ? 2 : 1;
              const i = (r * nb + c) * 3;
              red += src[i] * w;
              green += src[i + 1] * w;
              blue += src[i + 2] * w;
              n += w;
            }
          }
          const o = (by * nb + bx) * 3;
          dst[o] = red / n;
          dst[o + 1] = green / n;
          dst[o + 2] = blue / n;
        }
      }
      const swap = src;
      src = dst;
      dst = swap;
    }
    for (let by = 0; by < nb; by++) {
      for (let bx = 0; bx < nb; bx++) {
        const i = (by * nb + bx) * 3;
        const col =
          (Math.round(src[i]) << 16) | (Math.round(src[i + 1]) << 8) | Math.round(src[i + 2]);
        this.mapGfx.fillStyle(col, 1);
        this.mapGfx.fillRect(bx * span, by * span, span + 0.7, span + 0.7);
      }
    }
  }

  // The old ruins' stone walls, drawn over the map's ground and under its
  // creature dots: every wall cell in the map's own iron grey, so the stone
  // reads as the old ruins the frog is walking through, and each moving gate's
  // slab as it stands in its cyan, so an open gate is a gap and a shut one a bar.
  drawWalls(swamp) {
    const g = this.mapWalls;
    if (!g) return;
    g.clear();
    const walls = swamp && swamp.walls;
    if (!walls) return;
    const size = this.mapSize || MAP;
    const sx = size / WORLD_W;
    const sy = size / (ROWS * TILE);
    const SW = (swamp.universe && swamp.universe.map) || {};
    const col = SW.wall !== undefined ? SW.wall : 0x8a8f78;
    const cw = TILE * sx;
    const ch = TILE * sy;
    g.fillStyle(col, 0.95);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (walls.cell[r * COLS + c] !== 1) continue;
        g.fillRect(c * cw, r * ch, cw + 0.5, ch + 0.5);
      }
    }
    // Its moving gates: each slab is drawn where it stands right now, in the
    // warm gold of a gate, so a closed gate is a bright bar across its doorway
    // and an open one leaves the gap it tucks away from.
    const gateCol = SW.gate !== undefined ? SW.gate : 0xe0c86a;
    g.fillStyle(gateCol, 0.95);
    for (const gate of walls.gates || []) {
      if (!gate || gate.w <= 0 || gate.h <= 0) continue;
      g.fillRect(gate.x * sx, gate.y * sy, gate.w * sx + 0.4, gate.h * sy + 0.4);
    }
  }

  // Whether the offer standing on the summary has only just appeared. An offer
  // that is answered is replaced by the next one in the very same spot, so for a
  // moment the reward buttons take no answer: a thumb double-tapping "No thanks"
  // never declines the offer that has just taken its place.
  offerFresh() {
    const swamp = this.scene.get('Swamp');
    const kind = swamp.ready ? swamp.offerKind() : null;
    if (kind !== this.offerKindSeen) {
      this.offerKindSeen = kind;
      this.offerAt = this.time.now || 0;
    }
    return (this.time.now || 0) - (this.offerAt || 0) < 600;
  }

  // True when a point is on the lesson's skip button, so the swamp never takes
  // a tap on it as a lash.
  onLessonSkip(x, y) {
    const b = this.skipBtn;
    return !!b && Math.hypot(x - b.x, y - b.y) < b.r + 8;
  }

  // Skipping the lesson being taught, from its skip button or from K: the next
  // one is said at once, exactly as if this one had been done, so nothing is
  // reset and nothing is lost.
  skipLesson(swamp) {
    if (!swamp || !swamp.skipLesson) return;
    if (this.skipBtn) this.press(this.skipBtn, PAL.panelHi, PAL.lineHi, true);
    swamp.skipLesson();
  }

  // True when a point is on the lesson card's back button, so the swamp never
  // takes a tap on it as a lash.
  onLessonBack(x, y) {
    const b = this.backBtn;
    return !!b && Math.hypot(x - b.x, y - b.y) < b.r + 8;
  }

  // Going back to the lesson before this one, from its back button or from J:
  // it is said again at once, so a line that went by too fast is read a second
  // time and the run itself carries on untouched.
  backLesson(swamp) {
    if (!swamp || !swamp.previousLesson) return;
    if (this.backBtn) this.press(this.backBtn, PAL.panelHi, PAL.lineHi, true);
    swamp.previousLesson();
  }

  // A tap on a button is marked at once: the pill or the circle pushed in, in
  // its own pressed colours, for a moment, so the finger sees it land. A box is
  // {x, y, w, h} from its corner, a round button {x, y, r} from its middle.
  press(box, color = PAL.panelLo, edge = PAL.lineHi, circle = false) {
    const g = this.pressGfx;
    if (!g || !box) return;
    g.clear();
    g.fillStyle(color, 0.95);
    g.lineStyle(1.8, edge, 0.7);
    if (circle) {
      const r = Math.max(4, box.r - 2);
      g.fillCircle(box.x, box.y, r);
      g.strokeCircle(box.x, box.y, r);
    } else {
      const d = Math.min(3, box.h * 0.12);
      g.fillRoundedRect(box.x + d, box.y + d * 0.7, box.w - d * 2, box.h - d * 1.4, Math.max(4, box.h / 2 - d));
      g.strokeRoundedRect(box.x + d, box.y + d * 0.7, box.w - d * 2, box.h - d * 1.4, Math.max(4, box.h / 2 - d));
    }
    if (this.pressTimer) this.pressTimer.remove();
    this.pressTimer = this.time.delayedCall(120, () => g.clear());
  }

  onDown(p) {
    const swamp = this.scene.get('Swamp');
    if (!swamp.ready) return;
    // The right mouse button anywhere on the page winds a hop and leaps when it
    // is let go, as Shift does on a keyboard, so the game is played with the
    // mouse alone: its left button lashes and its right one hops.
    if (p.button === 2) {
      const run = swamp.state;
      if (run && !run.paused && !run.over) {
        this.hopId = p.id;
        this.hopRight = true;
      }
      return;
    }
    // The morph pop-up stands over everything: only its Wear it and its X answer,
    // and nothing behind it does while it is up.
    if (swamp.giftMorph) {
      const got = swamp.giftMorph;
      const wb = this.giftWearBox;
      if (wb && p.x > wb.x - 4 && p.x < wb.x + wb.w + 4 && p.y > wb.y - 4 && p.y < wb.y + wb.h + 4) {
        this.press(wb, PAL.ctaLo, PAL.ctaHi);
        saveSkinKey(got.key);
        swamp.giftMorph = null;
        this.renderGift();
        this.flash(`Wearing ${got.name}`, 2);
        sfx.gem();
        return;
      }
      const cb = this.giftCloseBox;
      if (cb && Math.hypot(p.x - cb.x, p.y - cb.y) < 30) {
        swamp.giftMorph = null;
        this.renderGift();
        sfx.tap();
      }
      return;
    }
    // The point is already inside the safe area, which is where the whole of this
    // screen is laid out, so the pause button and the controls are read there.
    // While the card is up, a tap where the pause button sits is swallowed with
    // the rest of the dimmed page: only Resume and the card's own X go back to
    // the run, so a thumb near the corner never ends the pause by mistake.
    if (onPauseButton(p.x, p.y, this.w, this.h)) {
      const run = swamp.state;
      if (!run || !run.paused) this.togglePause();
      return;
    }
    // The sound toggle works at any time, paused or not.
    if (Math.hypot(p.x - this.soundX, p.y - this.soundY) < 26 * (this.ui || 1)) {
      this.toggleSound();
      return;
    }
    // The lesson's skip button passes the step being taught at once, and the
    // swamp never takes a tap on it as a lash. A tap on a tip card puts it away
    // in the same way.
    if (this.backBtn && this.onLessonBack(p.x, p.y)) {
      this.backLesson(swamp);
      return;
    }
    if (this.skipBtn && this.onLessonSkip(p.x, p.y)) {
      this.skipLesson(swamp);
      return;
    }
    if (this.onCoachCard(p.x, p.y)) return;
    const st = swamp.state;
    // The view's buttons answer while the swamp is being played, and nowhere else:
    // over the pause card or the run summary they are put away with the rest.
    if (!st.over && !st.paused) {
      const view = this.onZoom(p.x, p.y);
      if (view) {
        this.stepView(view);
        return;
      }
    }
    if (st.over) {
      // The interstitial between runs has the screen. The summary answers again
      // when that placement is over and the next run has been asked to start.
      if (this.summaryBreak) return;
      // For a moment after the frog dies the summary answers nothing at all: a
      // thumb is still letting go of the lash, the hop or the dive, and that let
      // go must never be taken as a new run.
      if (!summaryReady(st, this.time.now)) return;
      // The summary's two pills try the swamp again or go back to the title.
      const on = this.sumButtons.find(
        (b) => Math.abs(p.x - b.x) < b.w / 2 + 6 && Math.abs(p.y - b.y) < b.h / 2 + 6
      );
      // An optional reward standing on the summary, or being asked for right now:
      // only its own two buttons and the two pills answer. While the reward is
      // being given, Retry and Home wait too, so the moment it is waiting for is
      // never thrown away by a thumb on the summary.
      const kind = swamp.offerKind();
      const busy = !!swamp.rewarding;
      // An offer that has only just taken the place of the one answered takes
      // no answer itself for a moment, so a thumb still on "No thanks" never
      // declines the offer that replaced it.
      const fresh = this.offerFresh();
      if (kind || busy) {
        const r = this.rewardBtn;
        const n = this.noThanksBtn;
        if (r && p.x > r.x - 4 && p.x < r.x + r.w + 4 && p.y > r.y - 4 && p.y < r.y + r.h + 4) {
          if (!busy && !fresh) {
            this.press(r, PAL.specialLo, PAL.specialHi);
            sfx.tap();
            swamp.takeOffer();
          }
          return;
        }
        if (n && p.x > n.x - 4 && p.x < n.x + n.w + 4 && p.y > n.y - 4 && p.y < n.y + n.h + 4) {
          if (!busy && !fresh) {
            this.press(n, PAL.panelHi, PAL.lineHi);
            sfx.tap();
            swamp.declineOffer();
            // The next offer takes this one's place in the same spot, and it
            // waits a moment before it takes any answer of its own.
            this.offerAt = this.time.now || 0;
          }
          return;
        }
        if (on && on.key === 'title' && !busy) {
          this.press({ x: on.x - on.w / 2, y: on.y - on.h / 2, w: on.w, h: on.h }, PAL.panelLo, PAL.lineHi);
          this.toTitle();
        } else if (on && !busy) {
          this.press({ x: on.x - on.w / 2, y: on.y - on.h / 2, w: on.w, h: on.h }, PAL.ctaLo, PAL.ctaHi);
          this.restart();
        }
        return;
      }
      // With no reward on the summary, its two pills are the ways on, and so is
      // anywhere else above the band the touch controls sit in: a thumb still
      // coming off the lash, the hop or the dive never starts a new run.
      if (on) {
        if (on.key === 'title') {
          this.press({ x: on.x - on.w / 2, y: on.y - on.h / 2, w: on.w, h: on.h }, PAL.panelLo, PAL.lineHi);
          this.toTitle();
        } else {
          this.press({ x: on.x - on.w / 2, y: on.y - on.h / 2, w: on.w, h: on.h }, PAL.ctaLo, PAL.ctaHi);
          this.restart();
        }
        return;
      }
      if (this.touch && onControl(p.x, p.y, this.w, this.h)) return;
      this.restart();
      return;
    }
    if (st.paused) {
      // While the question stands, only its own button starts the run again: any
      // other tap puts the question away, safe.
      if (this.confirming) {
        const on = this.confirmButtons.find(
          (b) => Math.abs(p.x - b.x) < b.w / 2 + 4 && Math.abs(p.y - b.y) < b.h / 2 + 4
        );
        const wasHome = this.confirmKind === 'title';
        this.confirming = false;
        if (on && on.key === 'restart') {
          this.press({ x: on.x - on.w / 2, y: on.y - on.h / 2, w: on.w, h: on.h }, PAL.ctaLo, PAL.ctaHi);
          if (wasHome) this.toTitle();
          else this.restart();
        } else if (on) {
          this.press({ x: on.x - on.w / 2, y: on.y - on.h / 2, w: on.w, h: on.h }, PAL.panelLo, PAL.line);
        }
        return;
      }
      // The button at the foot of the card: Resume closes the card and the run
      // goes on where it was. With the X alone at the card's top-right, they
      // are the only two touch controls that go back to the run.
      const rb = this.resumeBtn;
      if (rb && rb.w && p.x > rb.x - 6 && p.x < rb.x + rb.w + 6 && p.y > rb.y - 6 && p.y < rb.y + rb.h + 6) {
        this.press(rb, PAL.ctaLo, PAL.ctaHi);
        sfx.tap();
        this.togglePause();
        return;
      }
      // The card's four round buttons: the X alone at its top-right, which
      // closes the menu and the run goes on where it was, and how to play, the
      // restart and the way home in a neat row at its top-left. The nearest ring
      // the tap falls inside answers it, so none takes another's taps. The run
      // ends on the way home, so it asks first as the restart does.
      const rings = [
        { btn: this.exitBtn, key: 'exit', pad: 10 },
        { btn: this.helpBtn, key: 'help', pad: 8 },
        { btn: this.restartBtn, key: 'restart', pad: 8 },
        { btn: this.homeBtn, key: 'home', pad: 8 }
      ];
      let hit = null;
      let hitD = Infinity;
      for (const ring of rings) {
        const d = Math.hypot(p.x - ring.btn.x, p.y - ring.btn.y);
        if (d < ring.btn.r + ring.pad && d < hitD) {
          hitD = d;
          hit = ring.key;
        }
      }
      if (hit === 'exit') {
        this.press(this.exitBtn, PAL.panelHi, PAL.lineHi, true);
        this.togglePause();
        return;
      }
      if (hit === 'home') {
        this.press(this.homeBtn, PAL.panelHi, PAL.danger, true);
        this.confirming = true;
        this.confirmKind = 'title';
        sfx.tap();
        return;
      }
      if (hit === 'restart') {
        this.press(this.restartBtn, PAL.panelHi, PAL.danger, true);
        this.confirming = true;
        this.confirmKind = 'restart';
        sfx.tap();
        return;
      }
      // How to play opens the instructions, with the swamp left as it is.
      if (hit === 'help') {
        this.press(this.helpBtn, PAL.panelHi, PAL.lineHi, true);
        sfx.tap();
        this.scene.start('Instructions');
        return;
      }
      // The HUD displays setting: all of the readings, or only the bars and the score.
      const vb = this.viewBtn;
      if (vb.w && p.x > vb.x - 6 && p.x < vb.x + vb.w + 6 && p.y > vb.y - 6 && p.y < vb.y + vb.h + 6) {
        this.press(vb, PAL.panelHi, PAL.lineHi);
        this.toggleView();
        return;
      }
      // The tutorial setting: the guided first run taught, or turned off.
      const tb = this.tutBtn;
      if (tb.w && p.x > tb.x - 6 && p.x < tb.x + tb.w + 6 && p.y > tb.y - 6 && p.y < tb.y + tb.h + 6) {
        this.press(tb, PAL.panelHi, PAL.lineHi);
        this.toggleTutorial(swamp);
        return;
      }
      // The strategy tips are a separate preference from the guided lessons.
      const tipBtn = this.tipsBtn;
      if (tipBtn.w && p.x > tipBtn.x - 6 && p.x < tipBtn.x + tipBtn.w + 6 && p.y > tipBtn.y - 6 && p.y < tipBtn.y + tipBtn.h + 6) {
        this.press(tipBtn, PAL.panelHi, PAL.lineHi);
        this.toggleTips(swamp);
        return;
      }
      // The firefly lure's strip is one big tap target under the rows, so a
      // thumb can light the lure again and again without finding a small row.
      const lb = this.lureBox;
      if (
        lb.h &&
        p.x > lb.x - 6 &&
        p.x < lb.x + lb.w + 6 &&
        p.y > lb.y - 6 &&
        p.y < lb.y + lb.h + 6
      ) {
        swamp.buyLure();
        return;
      }
      const row = this.rows.find(
        (r) => Math.abs(p.y - r.y) < (this.rowGap || 46) / 2 && Math.abs(p.x - this.w / 2) < 170
      );
      if (row) this.buyRow(swamp, this.rows.indexOf(row));
      // Every other tap is swallowed, on the dim scrim as on any empty space of
      // the card: the card is never put away by a thumb that meant something
      // else, so only Resume and the X go back to the run.
      return;
    }
    if (!this.touch) return;
    const r = this.btnR || 32;
    if (inCircle(p, this.diveX, this.diveY, r * 1.3)) {
      this.diveId = p.id;
    } else if (inCircle(p, this.tongueX, this.tongueY, (r + 5) * 1.3)) {
      // Held down it winds the lash back; letting it go lashes out.
      this.lashId = p.id;
    } else if (inCircle(p, this.hopX, this.hopY, r * 1.2)) {
      // Held down it winds the hop; letting it go leaps.
      this.hopId = p.id;
    } else if (inCircle(p, this.joyX, this.joyY, (this.joyR || 48) * 1.15)) {
      this.joyId = p.id;
      this.moveJoy(p);
    } else {
      // A press anywhere else on the swamp may become the floating pad: it is
      // only noted here, and made if the finger slides.
      this.padTry = { id: p.id, x: p.x, y: p.y, at: this.time.now || 0 };
    }
  }

  onMove(p) {
    if (p.id === this.joyId) this.moveJoy(p);
    else if (this.padTry && p.id === this.padTry.id) this.tryPad(p);
  }

  // A finger that has travelled far enough, quickly enough, after landing on the
  // swamp is moving the frog and not aiming a lash: the floating pad is made
  // under it, the lash it started is put away, and the finger drives the frog.
  tryPad(p) {
    const t = this.padTry;
    if (!t) return;
    if ((this.time.now || 0) - t.at > PAD_SLIDE_MS) {
      this.padTry = null;
      return;
    }
    if (Math.hypot(p.x - t.x, p.y - t.y) < PAD_SLIDE) return;
    this.padTry = null;
    this.padFloat = { id: p.id, x: t.x, y: t.y, kx: 0, ky: 0 };
    this.padFade = 1;
    this.joyId = p.id;
    this.moveJoy(p);
    const swamp = this.scene.get('Swamp');
    if (swamp && swamp.dropAim) swamp.dropAim(p.id);
  }

  // The HUD displays setting: all of the swamp's readings, or only its health
  // bars, its score and the level, which gives the swamp itself more of the
  // screen. It is kept on the device, so it is the same the next time the game
  // is opened.
  // The screen is measured again at once, so the bullfrog's bar moves with the
  // map as it is put away, and the map is drawn afresh when it comes back.
  toggleView() {
    this.lite = !this.lite;
    setBarsOnly(this.lite);
    this.mapTerrain = null;
    this.layout(this.scale.gameSize);
    this.viewLabel.setText(this.lite ? 'HUD Off' : 'HUD On');
    this.viewIcon.setTexture(this.lite ? 'icon-eye-off' : 'icon-eye');
    sfx.tap();
  }

  // Buying one row of the pause menu: an upgrade. The lure is not a row but
  // its own strip, and is bought straight from the swamp.
  buyRow(swamp, i) {
    const row = this.rows[i];
    if (!row) return;
    swamp.buyUpgrade(row.key);
  }

  // Turning the tutorial on or off from the pause card: the same setting as the
  // title screen's, and it takes hold at once in the run that is paused.
  toggleTutorial(swamp) {
    const on = !tutorialOn();
    this.tutLabel.setText(on ? 'Tutorial On' : 'Tutorial Off');
    if (swamp && swamp.ready) swamp.setTutorialNow(on);
    sfx.tap();
  }

  // Strategy tips are optional and independent of the lesson cards. Turning them
  // on waits a few seconds after Resume; turning them off dismisses a tip at once.
  toggleTips(swamp) {
    const on = !tipsEnabled();
    setTipsEnabled(on);
    this.tipsLabel.setText(on ? 'Tips On' : 'Tips Off');
    this.tipsLabel.setColor(on ? TEX.ink : TEX.ink2);
    this.tipsIcon.setTint(on ? PAL.ink : PAL.ink2);
    if (swamp && on) swamp.tipNextAt = Math.max(swamp.tipNextAt, swamp.tipClock + 5);
    if (!on) {
      this.tipCard = '';
      this.tipCardUntil = 0;
      this.cardKey = '';
    }
    sfx.tap();
  }

  onUp(p) {
    // The right mouse button is the hop: letting it go leaps with the wind it
    // gathered, and it never touches the finger controls the left button holds.
    if (p.button === 2) {
      if (this.hopRight && p.id === this.hopId) {
        this.hopId = null;
        this.hopRight = false;
        const st = this.scene.get('Swamp').state;
        if (st && !st.paused && !st.over) intent.hop = true;
      }
      return;
    }
    if (p.id === this.diveId) this.diveId = null;
    // Letting the tongue button go lashes out, however quickly it was tapped,
    // unless the run is paused or over.
    if (p.id === this.lashId) {
      this.lashId = null;
      const st = this.scene.get('Swamp').state;
      if (st && !st.paused && !st.over) intent.fire = true;
    }
    if (p.id === this.joyId) {
      this.joyId = null;
      this.joy = { x: 0, y: 0 };
      // A floating pad lets go with the finger that made it: it stays where it
      // was made and fades away there.
      if (this.padFloat && this.padFloat.id === p.id) this.padFloat.id = null;
    }
    if (this.padTry && p.id === this.padTry.id) this.padTry = null;
    // Letting the hop button go leaps with whatever wind it gathered, however
    // quickly it was tapped, unless the run is paused or over. The right mouse
    // button's own hop is let go above, so it is never ended here as well.
    if (!this.hopRight && p.id === this.hopId) {
      this.hopId = null;
      const st = this.scene.get('Swamp').state;
      if (st && !st.paused && !st.over) intent.hop = true;
    }
  }

  // A finger that was on a control when the phone turned, or when an ad took
  // the screen, is no longer on it: every control lets go of its pointer, so
  // none is left held down and the frog is never sent on a hop or a lash it
  // did not ask for.
  releasePointers() {
    this.joyId = this.lashId = this.hopId = this.diveId = null;
    this.joy = { x: 0, y: 0 };
    this.padTry = null;
    if (this.padFloat) this.padFloat.id = null;
    this.fireHeld = false;
    this.hopHeld = false;
    this.hopRight = false;
  }

  moveJoy(p) {
    // A finger that made the floating pad steers from where it landed; the
    // corner pad steers from its own middle.
    const pad = this.padFloat && this.padFloat.id === p.id ? this.padFloat : null;
    const ax = pad ? pad.x : this.joyX;
    const ay = pad ? pad.y : this.joyY;
    const dx = p.x - ax;
    const dy = p.y - ay;
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, len / JOY_R) / len;
    this.joy = { x: dx * k, y: dy * k };
    if (pad) {
      pad.kx = this.joy.x;
      pad.ky = this.joy.y;
    }
  }

  togglePause() {
    const swamp = this.scene.get('Swamp');
    const st = swamp.ready ? swamp.state : null;
    if (!st || st.over) return;
    st.paused = !st.paused;
    sfx.tap();
    if (st.paused) this.scene.pause('Swamp');
    else this.scene.resume('Swamp');
    this.joy = { x: 0, y: 0 };
    this.joyId = null;
    this.diveId = null;
    this.lashId = null;
    this.hopId = null;
    this.hopRight = false;
    this.padTry = null;
    if (this.padFloat) this.padFloat.id = null;
    // The question is put away with the pause, however it is closed.
    this.confirming = false;
  }

  // The swamp started again, from the pause card or from the run summary: both
  // begin a new run, so nothing of the one before is carried over — not the lives
  // it had left, its gems, the tongue it bought or the bullfrog's level. Only the
  // day's swamp is kept as it is, since its flag and its seed are the swamp's
  // own: a Daily Swamp restarted is still the day's.
  restart() {
    const swamp = this.scene.get('Swamp');
    const over = !!(swamp && swamp.ready && swamp.state && swamp.state.over);
    const go = () => {
      resetRunRegistry(this.registry);
      // The run started again is started as the title screen starts one: if the
      // lessons are still on it is taught in the Open Bog for every life, and if
      // they are done or off it is dealt a fresh place on every life spent.
      this.registry.set('tutorialRun', tutorialOn());
      swamp.scene.restart();
    };
    // With ads off this is the same immediate restart as before. With ads on,
    // the one interstitial sits in this break, after the summary and before the
    // next run, and never during play. Revive does not come through here.
    if (over && adsEnabled()) {
      if (this.summaryBreak) return;
      this.summaryBreak = true;
      offerRunSummaryAd(() => {
        this.summaryBreak = false;
        go();
      });
      return;
    }
    go();
  }

  // Sound on or off, shown on the speaker by the pause button.
  toggleSound() {
    setMuted(!isMuted());
    this.soundIcon.setTexture(isMuted() ? 'icon-volume-x' : 'icon-volume-2');
    if (!isMuted()) sfx.tap();
  }

  // Back to the title screen: the swamp hands over and the HUD goes with it,
  // so the title shows alone. Starting from it launches the HUD again. It is
  // reached from the run summary and from the pause card's way home, where the
  // swamp was paused, so a paused swamp is let go before it is handed over.
  toTitle() {
    const swamp = this.scene.get('Swamp');
    if (swamp && swamp.state && swamp.state.paused) {
      swamp.state.paused = false;
      this.scene.resume('Swamp');
    }
    swamp.scene.start('Title');
    this.scene.stop();
  }
}
