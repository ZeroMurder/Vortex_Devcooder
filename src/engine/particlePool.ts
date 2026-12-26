import { ParticlePresetId } from './types';

export const MAX_POOLED_PARTICLES = 4500;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(num)) return [0, 240, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export interface SpawnParticleParams {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  gravity: number;
  colorStart: string;
  colorEnd: string;
  additive: boolean;
}

/**
 * Zero-GC Structure-of-Arrays (SoA) 2D Particle Pool
 * Pre-allocates typed buffers once at boot so 0 heap objects are created per frame.
 */
export class ParticlePool2D {
  readonly capacity = MAX_POOLED_PARTICLES;
  activeCount = 0;
  private cursor = 0;

  readonly active = new Uint8Array(MAX_POOLED_PARTICLES);
  readonly additive = new Uint8Array(MAX_POOLED_PARTICLES);
  readonly x = new Float32Array(MAX_POOLED_PARTICLES);
  readonly y = new Float32Array(MAX_POOLED_PARTICLES);
  readonly vx = new Float32Array(MAX_POOLED_PARTICLES);
  readonly vy = new Float32Array(MAX_POOLED_PARTICLES);
  readonly size = new Float32Array(MAX_POOLED_PARTICLES);
  readonly life = new Float32Array(MAX_POOLED_PARTICLES);
  readonly maxLife = new Float32Array(MAX_POOLED_PARTICLES);
  readonly gravity = new Float32Array(MAX_POOLED_PARTICLES);

  readonly r1 = new Uint8Array(MAX_POOLED_PARTICLES);
  readonly g1 = new Uint8Array(MAX_POOLED_PARTICLES);
  readonly b1 = new Uint8Array(MAX_POOLED_PARTICLES);
  readonly r2 = new Uint8Array(MAX_POOLED_PARTICLES);
  readonly g2 = new Uint8Array(MAX_POOLED_PARTICLES);
  readonly b2 = new Uint8Array(MAX_POOLED_PARTICLES);

  clear(): void {
    this.active.fill(0);
    this.activeCount = 0;
    this.cursor = 0;
  }

  spawn(params: SpawnParticleParams, usePool = true): void {
    const cap = usePool ? this.capacity : 900;
    let idx = -1;

    // Fast ring-buffer lookup in pre-allocated typed array
    for (let step = 0; step < cap; step++) {
      const candidate = (this.cursor + step) % cap;
      if (this.active[candidate] === 0) {
        idx = candidate;
        this.cursor = (candidate + 1) % cap;
        break;
      }
    }

    // Overwrite oldest slot if full
    if (idx === -1) {
      idx = this.cursor % cap;
      this.cursor = (this.cursor + 1) % cap;
    } else {
      this.activeCount++;
    }

    const [sr, sg, sb] = hexToRgb(params.colorStart);
    const [er, eg, eb] = hexToRgb(params.colorEnd);

    this.active[idx] = 1;
    this.additive[idx] = params.additive ? 1 : 0;
    this.x[idx] = params.x;
    this.y[idx] = params.y;
    this.vx[idx] = params.vx;
    this.vy[idx] = params.vy;
    this.size[idx] = params.size;
    this.life[idx] = params.life;
    this.maxLife[idx] = Math.max(0.05, params.life);
    this.gravity[idx] = params.gravity;
    this.r1[idx] = sr;
    this.g1[idx] = sg;
    this.b1[idx] = sb;
    this.r2[idx] = er;
    this.g2[idx] = eg;
    this.b2[idx] = eb;
  }

  spawnBurst(
    x: number,
    y: number,
    preset: ParticlePresetId,
    count = 36,
    customColorStart?: string,
    customColorEnd?: string
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      if (preset === 'supernova-burst') {
        const spd = 90 + Math.random() * 340;
        this.spawn({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          size: 3 + Math.random() * 5.5,
          life: 0.45 + Math.random() * 0.65,
          gravity: 40,
          colorStart: customColorStart ?? '#00F0FF',
          colorEnd: customColorEnd ?? '#FF007A',
          additive: true,
        });
      } else if (preset === 'cyber-fire') {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
        const spd = 60 + Math.random() * 160;
        this.spawn({
          x: x + (Math.random() - 0.5) * 20,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 4 + Math.random() * 6,
          life: 0.35 + Math.random() * 0.55,
          gravity: -120,
          colorStart: customColorStart ?? '#FF007A',
          colorEnd: customColorEnd ?? '#FFB800',
          additive: true,
        });
      } else if (preset === 'void-portal') {
        const r = 24 + Math.random() * 32;
        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r;
        this.spawn({
          x: px,
          y: py,
          vx: -Math.sin(angle) * 95 - Math.cos(angle) * 35,
          vy: Math.cos(angle) * 95 - Math.sin(angle) * 35,
          size: 3 + Math.random() * 4,
          life: 0.6 + Math.random() * 0.5,
          gravity: 0,
          colorStart: customColorStart ?? '#A855F7',
          colorEnd: customColorEnd ?? '#00F0FF',
          additive: true,
        });
      } else if (preset === 'matrix-glint') {
        const spd = 50 + Math.random() * 210;
        this.spawn({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          size: 2.5 + Math.random() * 4,
          life: 0.4 + Math.random() * 0.5,
          gravity: 160,
          colorStart: customColorStart ?? '#00FF9D',
          colorEnd: customColorEnd ?? '#00F0FF',
          additive: true,
        });
      } else {
        const spd = 70 + Math.random() * 240;
        this.spawn({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          size: 2.5 + Math.random() * 4.5,
          life: 0.35 + Math.random() * 0.55,
          gravity: 240,
          colorStart: customColorStart ?? '#00F0FF',
          colorEnd: customColorEnd ?? '#FF007A',
          additive: true,
        });
      }
    }
  }

  update(dt: number): void {
    let alive = 0;
    const drag = Math.max(0.85, 1 - dt * 0.9);
    for (let i = 0; i < this.capacity; i++) {
      if (this.active[i] === 0) continue;
      const nextLife = this.life[i] - dt;
      if (nextLife <= 0) {
        this.active[i] = 0;
        continue;
      }
      this.life[i] = nextLife;
      this.vy[i] += this.gravity[i] * dt;
      this.vx[i] *= drag;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
      alive++;
    }
    this.activeCount = alive;
  }

  render(
    ctx: CanvasRenderingContext2D,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    frustumCull: boolean
  ): { drawn: number; drawCalls: number } {
    let drawn = 0;
    let drawCalls = 0;

    // Pass 1: Standard blend particles
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < this.capacity; i++) {
      if (this.active[i] === 0 || this.additive[i] === 1) continue;
      const px = this.x[i];
      const py = this.y[i];
      if (frustumCull && (px < minX - 24 || px > maxX + 24 || py < minY - 24 || py > maxY + 24)) {
        continue;
      }
      const t = 1 - this.life[i] / this.maxLife[i];
      const alpha = Math.max(0, 1 - t);
      const r = Math.round(this.r1[i] + (this.r2[i] - this.r1[i]) * t);
      const g = Math.round(this.g1[i] + (this.g2[i] - this.g1[i]) * t);
      const b = Math.round(this.b1[i] + (this.b2[i] - this.b1[i]) * t);
      const sz = this.size[i] * (1 - t * 0.55);

      ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
      ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
      drawn++;
    }
    if (drawn > 0) drawCalls++;

    // Pass 2: Batched additive neon glow particles
    let additiveDrawn = 0;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.capacity; i++) {
      if (this.active[i] === 0 || this.additive[i] === 0) continue;
      const px = this.x[i];
      const py = this.y[i];
      if (frustumCull && (px < minX - 30 || px > maxX + 30 || py < minY - 30 || py > maxY + 30)) {
        continue;
      }
      const t = 1 - this.life[i] / this.maxLife[i];
      const alpha = Math.max(0, 1 - t * t);
      const r = Math.round(this.r1[i] + (this.r2[i] - this.r1[i]) * t);
      const g = Math.round(this.g1[i] + (this.g2[i] - this.g1[i]) * t);
      const b = Math.round(this.b1[i] + (this.b2[i] - this.b1[i]) * t);
      const sz = this.size[i] * (1 - t * 0.45);

      // Core hot pixel + outer neon halo
      ctx.fillStyle = `rgba(${r},${g},${b},${(alpha * 0.42).toFixed(2)})`;
      ctx.fillRect(px - sz, py - sz, sz * 2, sz * 2);

      ctx.fillStyle = `rgba(${Math.min(255, r + 80)},${Math.min(255, g + 80)},${Math.min(255, b + 80)},${alpha.toFixed(2)})`;
      ctx.fillRect(px - sz * 0.45, py - sz * 0.45, sz * 0.9, sz * 0.9);

      drawn++;
      additiveDrawn++;
    }
    if (additiveDrawn > 0) drawCalls++;
    ctx.restore();

    return { drawn, drawCalls };
  }
}
