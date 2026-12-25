// Only nearby scenery belongs in the depth sort. The images stay at their
// original world coordinates, so the frog still walks between individual
// plants. Trunks and wall colliders are separate and always stay in play.
import { TILE, COLS, ROWS } from './world.js';

const SPAN = 4 * TILE;
const WIDTH = Math.ceil(COLS * TILE / SPAN);
const HEIGHT = Math.ceil(ROWS * TILE / SPAN);

export class SceneryGrid {
  constructor(scene) {
    this.cells = Array.from({ length: WIDTH * HEIGHT }, () => ({
      images: [], reeds: [], bushes: [], pads: [], shown: false
    }));
    this.current = [];
    this.reeds = [];
    this.bushes = [];
    this.pads = [];
    for (const kind of ['scenery', 'reeds', 'bushes', 'pads']) {
      const list = kind === 'scenery' ? 'images' : kind;
      for (const item of scene[kind]) {
        if (kind === 'bushes') item.baseDepth = item.sprite.depth;
        const col = Math.max(0, Math.min(WIDTH - 1, Math.floor(item.x / SPAN)));
        const row = Math.max(0, Math.min(HEIGHT - 1, Math.floor(item.y / SPAN)));
        this.cells[row * WIDTH + col][list].push(item);
      }
    }
  }

  show(view, frog) {
    // Include the frog during fast hops, even while the camera catches up.
    // One extra cell keeps tall crowns and settling leaves on either side.
    const left = Math.max(0, Math.floor(Math.min(view.x, frog.x) / SPAN) - 1);
    const top = Math.max(0, Math.floor(Math.min(view.y, frog.y) / SPAN) - 1);
    const right = Math.min(WIDTH - 1, Math.floor(Math.max(view.right, frog.x) / SPAN) + 1);
    const bottom = Math.min(HEIGHT - 1, Math.floor(Math.max(view.bottom, frog.y) / SPAN) + 1);
    if (left === this.left && top === this.top && right === this.right && bottom === this.bottom) return;
    this.left = left;
    this.top = top;
    this.right = right;
    this.bottom = bottom;
    for (const cell of this.current) {
      if (cell.x >= left && cell.x <= right && cell.y >= top && cell.y <= bottom) continue;
      for (const image of cell.images) image.removeFromDisplayList();
      for (const reed of cell.reeds) {
        reed.sway = 0;
        reed.setRotation(reed.restRot);
      }
      for (const pad of cell.pads) {
        if (pad.depth !== 1) pad.setDepth(1);
        pad.dip = 0;
        pad.setScale(pad.base);
      }
      for (const bush of cell.bushes) {
        bush.hide = 1;
        if (bush.sprite.depth !== bush.baseDepth) bush.sprite.setDepth(bush.baseDepth);
        bush.sprite.setScale(bush.base);
        bush.sprite.setAlpha(1);
      }
      cell.shown = false;
    }
    this.current.length = this.reeds.length = this.bushes.length = this.pads.length = 0;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const cell = this.cells[y * WIDTH + x];
        if (!cell.shown) {
          for (const image of cell.images) image.addToDisplayList();
          cell.shown = true;
          cell.x = x;
          cell.y = y;
        }
        this.current.push(cell);
        this.reeds.push(...cell.reeds);
        this.bushes.push(...cell.bushes);
        this.pads.push(...cell.pads);
      }
    }
  }
}
