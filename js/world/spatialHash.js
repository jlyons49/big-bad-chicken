/**
 * Big Bad Chicken 2.5D - Dual-Scale Spatial Hash
 * Fine grid for Tiers 1-3 props; coarse grid for Tiers 4-7 structures & landmarks.
 */

export class DualSpatialHash {
  constructor(fineCellSize = 320, coarseCellSize = 2200) {
    this.fineSize = fineCellSize;
    this.coarseSize = coarseCellSize;
    this.fineMap = new Map();
    this.coarseMap = new Map();
  }

  clear() {
    this.fineMap.clear();
    this.coarseMap.clear();
  }

  _key(cx, cy) {
    // Supports cell coordinates from -1024 to +1023 safely without string allocation
    return ((cx + 1024) << 12) | (cy + 1024);
  }

  insert(item) {
    const isCoarse = item.size >= 90;
    const map = isCoarse ? this.coarseMap : this.fineMap;
    const cellSize = isCoarse ? this.coarseSize : this.fineSize;
    const cx = Math.floor(item.x / cellSize);
    const cy = Math.floor(item.y / cellSize);
    const k = this._key(cx, cy);
    item._hashKey = k;
    item._isCoarse = isCoarse;

    let bucket = map.get(k);
    if (!bucket) {
      bucket = [];
      map.set(k, bucket);
    }
    bucket.push(item);
  }

  remove(item) {
    if (item._hashKey === undefined) return;
    const map = item._isCoarse ? this.coarseMap : this.fineMap;
    const bucket = map.get(item._hashKey);
    if (!bucket) return;
    const idx = bucket.indexOf(item);
    if (idx !== -1) {
      // Swap-pop for O(1) removal
      const last = bucket.length - 1;
      if (idx !== last) {
        bucket[idx] = bucket[last];
      }
      bucket.pop();
    }
    item._hashKey = undefined;
  }

  queryRect(minX, minY, maxX, maxY, minItemSize = 0, out = []) {
    out.length = 0;

    // Fine tier query (skipped automatically when camera is zoomed out past tiny items)
    if (minItemSize < 90) {
      const pad = 120;
      const x0 = Math.floor((minX - pad) / this.fineSize);
      const x1 = Math.floor((maxX + pad) / this.fineSize);
      const y0 = Math.floor((minY - pad) / this.fineSize);
      const y1 = Math.floor((maxY + pad) / this.fineSize);
      for (let cx = x0; cx <= x1; cx++) {
        for (let cy = y0; cy <= y1; cy++) {
          const bucket = this.fineMap.get(this._key(cx, cy));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const item = bucket[i];
            if (!item.isEaten && item.size >= minItemSize) {
              out.push(item);
            }
          }
        }
      }
    }

    // Coarse tier query (generous pad so giant landmarks & Moons never pop at viewport edge)
    const cPad = 2400;
    const cx0 = Math.floor((minX - cPad) / this.coarseSize);
    const cx1 = Math.floor((maxX + cPad) / this.coarseSize);
    const cy0 = Math.floor((minY - cPad) / this.coarseSize);
    const cy1 = Math.floor((maxY + cPad) / this.coarseSize);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        const bucket = this.coarseMap.get(this._key(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (!item.isEaten && item.size >= minItemSize) {
            out.push(item);
          }
        }
      }
    }

    return out;
  }

  queryRadius(x, y, radius, out = []) {
    out.length = 0;
    const finePad = radius + 120;
    const x0 = Math.floor((x - finePad) / this.fineSize);
    const x1 = Math.floor((x + finePad) / this.fineSize);
    const y0 = Math.floor((y - finePad) / this.fineSize);
    const y1 = Math.floor((y + finePad) / this.fineSize);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const bucket = this.fineMap.get(this._key(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (!item.isEaten) out.push(item);
        }
      }
    }

    const coarsePad = radius + 2300;
    const cx0 = Math.floor((x - coarsePad) / this.coarseSize);
    const cx1 = Math.floor((x + coarsePad) / this.coarseSize);
    const cy0 = Math.floor((y - coarsePad) / this.coarseSize);
    const cy1 = Math.floor((y + coarsePad) / this.coarseSize);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        const bucket = this.coarseMap.get(this._key(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (!item.isEaten) out.push(item);
        }
      }
    }

    return out;
  }
}
