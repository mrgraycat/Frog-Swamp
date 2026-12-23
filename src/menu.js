// The shared look of the menus around the swamp: a quiet night-bayou backdrop,
// the header bar every sub-menu wears, and a few dim fireflies that drift behind
// the cards. Everything is Graphics and bare images, redrawn only as often as it
// has to be, so every menu stays light and fast on a phone.
import { PAL, TEX } from './palette.js';
import { wash, lipPill, facePill, quietPill } from './ui.js';

const FONT = '-apple-system, system-ui, sans-serif';

// The calm bayou behind a sub-menu: the deep swamp green easing down into the
// deepest swamp shadow, with a faint teal mist wash across the top and no glare
// anywhere behind the cards, so every word and card stays crisp on the dark.
export function drawQuietBackdrop(g, w, h, wide = false) {
  g.clear();
  g.fillGradientStyle(PAL.bg, PAL.bg, PAL.bgDeep, PAL.bgDeep, 1);
  g.fillRect(0, 0, w, h);
  // The mist sits above the top edge, so only its lower arc shows as a faint
  // wash down from the top; it never brightens the middle of the page.
  wash(g, w / 2, -h * 0.05, Math.max(w, h) * (wide ? 0.52 : 0.64), PAL.line, 0.11, h * 0.36);
}

// A handful of slow, dim fireflies behind the cards: gold and frog lime, each
// on its own lazy path and its own dimming, small enough never to pull the eye
// from a word or a card.
export function drawMenuFireflies(g, w, h, t) {
  if (!g) return;
  g.clear();
  for (let i = 0; i < 5; i++) {
    const a = t * (0.09 + 0.018 * i) + i * 1.9;
    const x = w * (0.5 + 0.46 * Math.sin(a * 1.15 + i * 2.3));
    const y = h * (0.22 + 0.56 * Math.sin(a * 0.8 + i * 1.7));
    const light = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.5);
    const col = i % 2 ? PAL.cta : PAL.gold;
    g.fillStyle(col, 0.025 + 0.04 * light);
    g.fillCircle(x, y, 5 + 2 * light);
    g.fillStyle(col, 0.05 + 0.1 * light);
    g.fillCircle(x, y, 1.4 + 0.6 * light);
  }
}

// The header bar every sub-menu wears, inside the safe area: a raised Back
// pill on the left, the page's name in bold splash foam white at the centre,
// and a gold gem or best badge on the right. Nothing on the page draws over it.
export class MenuHeader {
  constructor(scene, title) {
    this.scene = scene;
    this.gfx = scene.add.graphics().setDepth(6);
    this.title = scene.add
      .text(0, 0, title, { fontFamily: FONT, fontSize: '22px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0.5)
      .setDepth(7);
    this.backText = scene.add
      .text(0, 0, 'Back', { fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: TEX.ink })
      .setOrigin(0, 0.5)
      .setDepth(7);
    this.backIcon = scene.add.image(0, 0, 'icon-chevron-left').setTint(PAL.ink).setDepth(7);
    this.badgeIcon = scene.add.image(0, 0, 'icon-gem').setTint(PAL.gold).setDepth(7);
    this.badgeText = scene.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: TEX.gold })
      .setOrigin(0, 0.5)
      .setDepth(7);
    this.k = 1;
    this.backBox = null;
    this.badgeBox = null;
  }

  // The badge's words and symbol: a chosen Lucide name such as 'trophy', a full
  // texture key such as the rank's own, or nothing for an icon alone.
  setBadge(text, icon = 'gem') {
    this.badgeText.setText(text || '');
    const key = icon.startsWith('icon-') ? icon : `icon-${icon}`;
    if (this.badgeIcon.texture.key !== key && this.scene.textures.exists(key)) {
      this.badgeIcon.setTexture(key);
    }
    this.badgeIcon.setTint(PAL.gold).setVisible(!!text || !!icon);
    return this;
  }

  // The bar takes the top of the safe area at the panel's scale: Back on the
  // left, the title centred in the room they leave, the badge on the right.
  layout(w, k = 1) {
    this.k = k;
    const h = Math.round(38 * Math.max(0.9, k));
    const top = Math.max(4, Math.round(8 * k));
    const cy = top + h / 2;
    const pad = Math.max(10, Math.round(12 * k));
    const icon = h * 0.44;
    this.backText.setFontSize(`${Math.max(12, Math.round(14 * k))}px`);
    const bw = icon + 6 + this.backText.width + 20;
    this.backBox = { x: pad, y: top, w: bw, h };
    this.backIcon.setPosition(pad + 10 + icon / 2, cy).setDisplaySize(icon, icon);
    this.backText.setPosition(pad + 10 + icon + 6, cy);
    // The badge is a quiet dark pill holding only its gold symbol and words.
    const badgeIcon = h * 0.42;
    const words = this.badgeText.text;
    this.badgeText.setFontSize(`${Math.max(11, Math.round(13 * k))}px`);
    const badgeW = badgeIcon + (words ? 5 + this.badgeText.width : 0) + 20;
    const bx = w - pad - badgeW;
    this.badgeBox = { x: bx, y: top, w: badgeW, h };
    this.badgeIcon.setPosition(bx + 10 + badgeIcon / 2, cy).setDisplaySize(badgeIcon, badgeIcon);
    this.badgeText.setPosition(bx + 10 + badgeIcon + 5, cy);
    // The title sits centred in the room between the two pills, shrunk to fit.
    const room = Math.max(96, w - pad * 2 - bw - badgeW - 24);
    const base = Math.max(17, Math.round(22 * k));
    this.title.setFontSize(`${base}px`);
    if (this.title.width > room) {
      this.title.setFontSize(`${Math.max(13, Math.floor((base * room) / this.title.width))}px`);
    }
    this.title.setPosition(w / 2, cy);
    this.draw();
  }

  draw() {
    const g = this.gfx;
    g.clear();
    const b = this.backBox;
    if (b) {
      quietPill(g, b, b.h / 2, PAL.line, 0.5);
      facePill(g, b, b.h / 2, 0.1);
    }
    const d = this.badgeBox;
    if (d) {
      lipPill(g, d, d.h / 2, 2, 0.85);
      g.fillStyle(PAL.panel, 0.95);
      g.fillRoundedRect(d.x, d.y, d.w, d.h, d.h / 2);
      facePill(g, d, d.h / 2, 0.1);
      g.lineStyle(1.5, PAL.gold, 0.55);
      g.strokeRoundedRect(d.x, d.y, d.w, d.h, d.h / 2);
    }
  }

  // True when a tap, already moved inside the safe area, is on the Back pill.
  onBack(x, y) {
    const b = this.backBox;
    return !!b && x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 8 && y < b.y + b.h + 8;
  }
}
