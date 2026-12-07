// The HUD: health, score, alert stars, a minimap, the pause and game-over
// screens, and the on-screen controls. Keys and touch both write the same intent.
import { intent, isTouch, CONTROL_BAND, onPauseButton } from '../intent.js';
import { WORLD_W, COLS, ROWS } from '../world.js';
import { UPGRADES, MAX_LEVEL, upgradeCost } from '../upgrades.js';

const MAP = 120;
const SWATCH = { deep: 0x1d4a55, shallow: 0x3f7a6e, mud: 0x5a4632, moss: 0x4f6b2e };
const JOY_R = 46;
const FONT = '-apple-system, system-ui, sans-serif';

const inCircle = (p, x, y, r) => Math.hypot(p.x - x, p.y - y) < r;

export class HudScene extends Phaser.Scene {
  constructor() {
    super('Hud');
  }

  create() {
    this.touch = isTouch();
    this.joy = { x: 0, y: 0 };
    this.joyId = null;
    this.diveId = null;
    this.menu = false;

    this.bars = this.add.graphics();
    this.bossBar = this.add.graphics();
    this.dots = this.add.graphics().setDepth(2);
    this.mapGfx = this.add.graphics();
    this.mapTerrain = null;
    this.band = this.add.rectangle(0, 0, 10, 10, 0x10201a, 1).setOrigin(0).setDepth(-1);
    this.ctrl = this.add.graphics();
    this.dim = this.add.rectangle(0, 0, 10, 10, 0x06100b, 0.6).setOrigin(0).setVisible(false).setDepth(10);

    this.heartIcon = this.add.image(0, 0, 'icon-heart').setDisplaySize(20, 20).setTint(0xff6b6b);
    this.bugIcon = this.add.image(0, 0, 'icon-bug').setDisplaySize(20, 20).setTint(0xf2c230);
    this.score = this.add
      .text(0, 0, '0', { fontFamily: FONT, fontSize: '18px', fontStyle: '700', color: '#eef8e8' })
      .setOrigin(0, 0.5);
    this.best = this.add
      .text(0, 0, 'Best 0', { fontFamily: FONT, fontSize: '14px', fontStyle: '600', color: '#9fd4a8' })
      .setOrigin(0, 0.5);
    this.stars = [];
    for (let i = 0; i < 5; i++) {
      this.stars.push(this.add.image(0, 0, 'icon-star').setDisplaySize(18, 18).setTint(0xf2a23a));
    }
    this.phaseIcon = this.add.image(0, 0, 'icon-sun').setDisplaySize(20, 20).setTint(0xf6e27a);
    this.pauseIcon = this.add.image(0, 0, 'icon-pause').setDisplaySize(24, 24).setTint(0xeef8e8).setDepth(12);
    this.tongueIcon = this.add
      .image(0, 0, 'icon-crosshair')
      .setDisplaySize(30, 30)
      .setTint(0xeef8e8)
      .setVisible(this.touch);
    this.hopIcon = this.add
      .image(0, 0, 'icon-chevrons-up')
      .setDisplaySize(24, 24)
      .setTint(0xeef8e8)
      .setVisible(this.touch);
    this.diveIcon = this.add
      .image(0, 0, 'icon-chevrons-down')
      .setDisplaySize(24, 24)
      .setTint(0xeef8e8)
      .setVisible(this.touch);
    this.msgTitle = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '36px', fontStyle: '700', color: '#eef8e8' })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.msgSub = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '18px',
        color: '#b7d9b0',
        align: 'center',
        wordWrap: { width: 320 }
      })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);
    this.banner = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '20px', fontStyle: '700', color: '#f2c230' })
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);

    // The pause screen's upgrade menu: the gem count, then a row per upgrade
    // with its pips of levels and what the next one costs.
    this.gemIcon = this.add.image(0, 0, 'icon-gem').setDisplaySize(18, 18).setTint(0x7ef0c0);
    this.gemIcon.setDepth(11).setVisible(false);
    this.gemLine = this.add
      .text(0, 0, '0', { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: '#eef8e8' })
      .setOrigin(0, 0.5)
      .setDepth(11)
      .setVisible(false);
    this.pips = this.add.graphics().setDepth(11);
    this.rows = UPGRADES.map((u) => ({
      key: u.key,
      y: 0,
      label: this.add
        .text(0, 0, u.label, { fontFamily: FONT, fontSize: '16px', color: '#b7d9b0' })
        .setOrigin(0, 0.5)
        .setDepth(11)
        .setVisible(false),
      cost: this.add
        .text(0, 0, '', { fontFamily: FONT, fontSize: '14px', fontStyle: '600', color: '#f2c230' })
        .setOrigin(1, 0.5)
        .setDepth(11)
        .setVisible(false)
    }));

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
    this.keyDive = kb.addKey('C');

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.layout(this.scale.gameSize);
  }

  layout({ width: w, height: h }) {
    this.cameras.resize(w, h);
    const band = this.touch ? CONTROL_BAND : 0;
    this.heartIcon.setPosition(26, 26);
    this.bugIcon.setPosition(26, 58);
    this.score.setPosition(44, 58);
    this.best.setPosition(26, 154);
    this.stars.forEach((s, i) => s.setPosition(26 + i * 22, 90));
    this.phaseIcon.setPosition(26, 122);
    this.mapX = w - 16 - MAP;
    this.mapY = 72;
    this.mapGfx.setPosition(this.mapX, this.mapY);
    this.pauseX = w - 36;
    this.pauseY = 36;
    this.pauseIcon.setPosition(this.pauseX, this.pauseY);
    this.joyX = 84;
    this.joyY = h - band / 2;
    this.tongueX = w - 58;
    this.tongueY = h - band / 2;
    this.hopX = w - 132;
    this.hopY = h - band / 2;
    this.diveX = w - 206;
    this.diveY = h - band / 2;
    this.tongueIcon.setPosition(this.tongueX, this.tongueY);
    this.hopIcon.setPosition(this.hopX, this.hopY);
    this.diveIcon.setPosition(this.diveX, this.diveY);
    this.band.setPosition(0, h - band);
    this.band.width = w;
    this.band.height = band;
    this.dim.width = w;
    this.dim.height = h;
    this.w = w;
    this.h = h;
    this.placeTexts();
  }

  // The middle of the screen: the game-over text, or the pause screen's menu
  // with the gem count and a row of pips for each upgrade.
  placeTexts() {
    const { w, h } = this;
    const menu = this.menu;
    this.msgTitle.setPosition(w / 2, menu ? h / 2 - 150 : h / 2 - 16);
    this.msgSub.setPosition(w / 2, menu ? h / 2 + 100 : h / 2 + 24);
    this.banner.setPosition(w / 2, h / 2 + 64);
    this.gemIcon.setPosition(w / 2 - 40, h / 2 - 100);
    this.gemLine.setPosition(w / 2 - 22, h / 2 - 100);
    this.rows.forEach((row, i) => {
      row.y = h / 2 - 52 + i * 44;
      row.label.setPosition(w / 2 - 165, row.y);
      row.cost.setPosition(w / 2 + 165, row.y);
    });
  }

  update() {
    const swamp = this.scene.get('Swamp');
    const st = swamp.ready ? swamp.state : null;
    const over = !!st && st.over;
    const paused = !!st && st.paused;
    const playing = !!st && !over && !paused;

    // The pause screen's menu takes over the middle of the screen.
    if (paused !== this.menu) {
      this.menu = paused;
      this.placeTexts();
    }

    // Read the one-press keys every frame, so a press made while paused does not linger.
    const fire = Phaser.Input.Keyboard.JustDown(this.cursors.space);
    const hop = Phaser.Input.Keyboard.JustDown(this.cursors.shift);
    const pause = Phaser.Input.Keyboard.JustDown(this.keyP) || Phaser.Input.Keyboard.JustDown(this.keyEsc);
    const retry = Phaser.Input.Keyboard.JustDown(this.keyR) || Phaser.Input.Keyboard.JustDown(this.keyEnter);
    const buy = [
      Phaser.Input.Keyboard.JustDown(this.key1),
      Phaser.Input.Keyboard.JustDown(this.key2),
      Phaser.Input.Keyboard.JustDown(this.key3)
    ];

    if (pause) this.togglePause();
    if (over && (retry || fire)) this.restart();
    if (paused) buy.forEach((on, i) => on && swamp.buyUpgrade(this.rows[i].key));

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
      if (fire) intent.fire = true;
      if (hop) intent.hop = true;
      intent.dive = this.keyDive.isDown || this.diveId !== null;
    } else {
      intent.move.x = 0;
      intent.move.y = 0;
      intent.dive = false;
    }

    this.render(swamp, st, over, paused);
  }

  render(swamp, st, over, paused) {
    this.bars.clear();
    if (st) {
      this.bars.fillStyle(0x0b1a10, 0.6);
      this.bars.fillRoundedRect(46, 18, 180, 16, 6);
      this.bars.fillStyle(st.health > 40 ? 0x7ed957 : 0xf2a23a, 1);
      this.bars.fillRect(46, 18, 180 * (st.health / 100), 16);
      // The breath meter shows under the health bar while the frog is under.
      if (st.breath < 99.5) {
        this.bars.fillStyle(0x0b1a10, 0.6);
        this.bars.fillRoundedRect(46, 36, 180, 8, 4);
        this.bars.fillStyle(0x6fd0e0, 1);
        this.bars.fillRect(46, 36, 180 * (st.breath / 100), 8);
      }
    }

    this.bossBar.clear();
    const boss = swamp.boss;
    if (boss && !boss.dead) {
      const w = this.scale.gameSize.width;
      const bw = Math.min(300, w * 0.4);
      const bx = w / 2 - bw / 2;
      this.bossBar.fillStyle(0x0b1a10, 0.6);
      this.bossBar.fillRoundedRect(bx, 18, bw, 14, 6);
      this.bossBar.fillStyle(0xc0462e, 1);
      this.bossBar.fillRect(bx, 18, bw * (boss.hp / boss.def.hp), 14);
    }

    this.score.setText(String(st ? st.score : 0));
    this.best.setText(`Best ${st ? st.best : 0}`);
    const alert = st ? Math.min(5, Math.floor(st.heat / 20)) : 0;
    this.stars.forEach((s, i) => s.setAlpha(i < alert ? 1 : 0.2));
    if (st) {
      const night = st.phase === 'night';
      this.phaseIcon.setTexture(night ? 'icon-moon' : 'icon-sun').setDisplaySize(20, 20);
      this.phaseIcon.setTint(night ? 0xb9c8ff : 0xf6e27a);
    }

    this.dots.clear();
    if (st && swamp.terrain !== this.mapTerrain) this.drawMap(swamp.terrain);
    if (st) {
      const sx = MAP / WORLD_W;
      const dot = (x, y, r, color) => {
        this.dots.fillStyle(color, 1);
        this.dots.fillCircle(this.mapX + x * sx, this.mapY + y * sx, r);
      };
      // Mist hides the far swamp: only creatures near the frog still show.
      const sight = 4000 - 3400 * st.rain;
      for (const c of swamp.creatures) {
        if (c.dead) continue;
        if (Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, swamp.frog.x, swamp.frog.y) > sight) {
          continue;
        }
        if (c.kind === 'gator') dot(c.sprite.x, c.sprite.y, 3, 0xff5555);
        else if (c.kind === 'snake') dot(c.sprite.x, c.sprite.y, 2, 0xf2a23a);
        else if (c.kind === 'firefly') dot(c.sprite.x, c.sprite.y, 1.5, 0xfff27a);
      }
      dot(swamp.frog.x, swamp.frog.y, 3.5, 0xffffff);
    }

    this.ctrl.clear();
    const under = !!st && st.diving;
    if (this.touch) {
      this.ctrl.lineStyle(2, 0x9fe3a0, 0.5);
      this.ctrl.fillStyle(0x1d3b33, 0.45);
      this.ctrl.fillCircle(this.joyX, this.joyY, 60);
      this.ctrl.strokeCircle(this.joyX, this.joyY, 60);
      this.ctrl.fillStyle(0x9fe3a0, 0.5);
      this.ctrl.fillCircle(this.joyX + this.joy.x * JOY_R, this.joyY + this.joy.y * JOY_R, 20);
      this.ctrl.fillStyle(0x1d3b33, 0.45);
      this.ctrl.fillCircle(this.tongueX, this.tongueY, 38);
      this.ctrl.strokeCircle(this.tongueX, this.tongueY, 38);
      this.ctrl.fillCircle(this.hopX, this.hopY, 32);
      this.ctrl.strokeCircle(this.hopX, this.hopY, 32);
      this.ctrl.fillStyle(under ? 0x3f8fbf : 0x1d3b33, 0.45);
      this.ctrl.fillCircle(this.diveX, this.diveY, 32);
      this.ctrl.strokeCircle(this.diveX, this.diveY, 32);
    }

    const show = over || paused;
    this.dim.setVisible(show);
    this.msgTitle.setVisible(show);
    this.msgSub.setVisible(show);
    if (over) {
      this.msgTitle.setText('Swallowed whole');
      this.msgSub.setText(this.touch ? 'Tap to try again' : 'Press R or Enter to try again');
    } else if (paused) {
      this.msgTitle.setText('Paused');
      this.msgSub.setText(
        this.touch
          ? 'Tap a row to buy an upgrade. Tap elsewhere to resume.'
          : 'Press 1, 2 or 3 to buy an upgrade. P resumes.'
      );
    }
    // A run that beat the stored best says so under the game-over screen.
    const fresh = over && !!st && st.newBest;
    this.banner.setVisible(fresh);
    if (fresh) this.banner.setText(`New best: ${st.score}`);

    // The upgrade menu: its gem count, the pips of each level and its cost.
    const menu = paused && !!st;
    this.gemIcon.setVisible(menu);
    this.gemLine.setVisible(menu);
    this.pips.clear();
    this.rows.forEach((row) => {
      row.label.setVisible(menu);
      row.cost.setVisible(menu);
    });
    if (menu) {
      this.gemLine.setText(String(st.gems));
      this.rows.forEach((row) => {
        const level = st.upgrades[row.key];
        for (let j = 0; j < MAX_LEVEL; j++) {
          this.pips.fillStyle(j < level ? 0x7ef0c0 : 0x2d4a42, 1);
          this.pips.fillCircle(this.w / 2 + 52 + j * 20, row.y, 6);
        }
        const cost = upgradeCost(level);
        row.cost.setText(level >= MAX_LEVEL ? 'Max' : `${cost} gems`);
        row.cost.setAlpha(level >= MAX_LEVEL || st.gems >= cost ? 1 : 0.45);
      });
    }
  }

  // The swamp's terrain as a small map. Redrawn only when a new swamp starts.
  drawMap(terrain) {
    this.mapTerrain = terrain;
    const s = MAP / COLS;
    this.mapGfx.clear();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        this.mapGfx.fillStyle(SWATCH[terrain[r][c]], 1);
        this.mapGfx.fillRect(c * s, r * s, s, s);
      }
    }
  }

  onDown(p) {
    const swamp = this.scene.get('Swamp');
    if (!swamp.ready) return;
    if (onPauseButton(p.x, p.y, this.scale.gameSize.width)) {
      this.togglePause();
      return;
    }
    const st = swamp.state;
    if (st.over) {
      this.restart();
      return;
    }
    if (st.paused) {
      const row = this.rows.find((r) => Math.abs(p.y - r.y) < 22 && Math.abs(p.x - this.w / 2) < 170);
      if (row) swamp.buyUpgrade(row.key);
      else this.togglePause();
      return;
    }
    if (!this.touch) return;
    if (inCircle(p, this.diveX, this.diveY, 40)) {
      this.diveId = p.id;
    } else if (inCircle(p, this.tongueX, this.tongueY, 44)) {
      intent.fire = true;
    } else if (inCircle(p, this.hopX, this.hopY, 36)) {
      intent.hop = true;
    } else if (inCircle(p, this.joyX, this.joyY, 68)) {
      this.joyId = p.id;
      this.moveJoy(p);
    }
  }

  onMove(p) {
    if (p.id === this.joyId) this.moveJoy(p);
  }

  onUp(p) {
    if (p.id === this.diveId) this.diveId = null;
    if (p.id === this.joyId) {
      this.joyId = null;
      this.joy = { x: 0, y: 0 };
    }
  }

  moveJoy(p) {
    const dx = p.x - this.joyX;
    const dy = p.y - this.joyY;
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, len / JOY_R) / len;
    this.joy = { x: dx * k, y: dy * k };
  }

  togglePause() {
    const swamp = this.scene.get('Swamp');
    const st = swamp.ready ? swamp.state : null;
    if (!st || st.over) return;
    st.paused = !st.paused;
    if (st.paused) this.scene.pause('Swamp');
    else this.scene.resume('Swamp');
    this.joy = { x: 0, y: 0 };
    this.joyId = null;
    this.diveId = null;
  }

  restart() {
    this.scene.get('Swamp').scene.restart();
  }
}
