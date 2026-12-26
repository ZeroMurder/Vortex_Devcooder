import { GameObject } from './types';

export interface SpatialCellInfo {
  cx: number;
  cy: number;
  count: number;
}

export class SpatialHashGrid2D {
  private cellSize = 128;
  private buckets = new Map<string, number[]>();

  configure(cellSize: number): void {
    this.cellSize = Math.max(48, cellSize);
  }

  clear(): void {
    this.buckets.clear();
  }

  insertEntity(index: number, entity: GameObject): void {
    const t = entity.transform;
    const hw = Math.abs(t.width * t.scaleX) * 0.5;
    const hh = Math.abs(t.height * t.scaleY) * 0.5;

    const minCellX = Math.floor((t.x - hw) / this.cellSize);
    const maxCellX = Math.floor((t.x + hw) / this.cellSize);
    const minCellY = Math.floor((t.y - hh) / this.cellSize);
    const maxCellY = Math.floor((t.y + hh) / this.cellSize);

    for (let cx = minCellX; cx <= maxCellX; cx++) {
      for (let cy = minCellY; cy <= maxCellY; cy++) {
        const key = `${cx}:${cy}`;
        let bucket = this.buckets.get(key);
        if (!bucket) {
          bucket = [];
          this.buckets.set(key, bucket);
        }
        bucket.push(index);
      }
    }
  }

  getCandidatePairs(entities: GameObject[], useSpatialHash: boolean): Array<[number, number]> {
    const pairs: Array<[number, number]> = [];

    if (!useSpatialHash) {
      // Brute-force O(N^2) when spatial hash optimization is disabled
      for (let i = 0; i < entities.length; i++) {
        if (!entities[i].visible || !entities[i].physics.enabled) continue;
        for (let j = i + 1; j < entities.length; j++) {
          if (!entities[j].visible || !entities[j].physics.enabled) continue;
          if (
            entities[i].physics.bodyType === 'static' &&
            entities[j].physics.bodyType === 'static'
          ) {
            continue;
          }
          pairs.push([i, j]);
        }
      }
      return pairs;
    }

    const seen = new Set<number>();
    const stride = entities.length + 1;

    for (const bucket of this.buckets.values()) {
      const len = bucket.length;
      if (len < 2) continue;
      for (let a = 0; a < len; a++) {
        const idxA = bucket[a];
        const entA = entities[idxA];
        if (!entA.visible || !entA.physics.enabled) continue;

        for (let b = a + 1; b < len; b++) {
          const idxB = bucket[b];
          const entB = entities[idxB];
          if (!entB.visible || !entB.physics.enabled) continue;
          if (entA.physics.bodyType === 'static' && entB.physics.bodyType === 'static') {
            continue;
          }

          const lo = idxA < idxB ? idxA : idxB;
          const hi = idxA < idxB ? idxB : idxA;
          const pairHash = lo * stride + hi;
          if (!seen.has(pairHash)) {
            seen.add(pairHash);
            pairs.push([lo, hi]);
          }
        }
      }
    }
    return pairs;
  }

  getActiveCells(): SpatialCellInfo[] {
    const out: SpatialCellInfo[] = [];
    for (const [key, list] of this.buckets.entries()) {
      if (list.length === 0) continue;
      const [cxStr, cyStr] = key.split(':');
      out.push({
        cx: Number(cxStr),
        cy: Number(cyStr),
        count: list.length,
      });
    }
    return out;
  }

  getCellSize(): number {
    return this.cellSize;
  }
}

export function isEntityInFrustum(
  entity: GameObject,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number
): boolean {
  const t = entity.transform;
  const spriteExtent = Math.max(Math.abs(t.width * t.scaleX), Math.abs(t.height * t.scaleY)) * 0.75;
  const lightExtent = entity.light.enabled ? entity.light.radius : 0;
  const margin = Math.max(spriteExtent, lightExtent) + 32;

  return (
    t.x + margin >= minX &&
    t.x - margin <= maxX &&
    t.y + margin >= minY &&
    t.y - margin <= maxY
  );
}
