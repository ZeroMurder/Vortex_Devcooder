import { Camera2D, GameObject, OptimizationSettings, PostFXSettings } from './types';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(num)) return `rgba(0,240,255,${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

interface Vec2 {
  x: number;
  y: number;
}

function getEntityCorners(ent: GameObject): [Vec2, Vec2, Vec2, Vec2] {
  const { x, y, width, height, rotation, scaleX, scaleY } = ent.transform;
  const hw = Math.abs(width * scaleX) * 0.5;
  const hh = Math.abs(height * scaleY) * 0.5;
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const local: [Vec2, Vec2, Vec2, Vec2] = [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ];

  return local.map((p) => ({
    x: x + p.x * cos - p.y * sin,
    y: y + p.x * sin + p.y * cos,
  })) as [Vec2, Vec2, Vec2, Vec2];
}

export class DynamicLighting2DRenderer {
  private lightmapCanvas: HTMLCanvasElement;
  private lightmapCtx: CanvasRenderingContext2D;
  private scratchCanvas: HTMLCanvasElement;
  private scratchCtx: CanvasRenderingContext2D;

  constructor() {
    this.lightmapCanvas = document.createElement('canvas');
    this.scratchCanvas = document.createElement('canvas');
    const lCtx = this.lightmapCanvas.getContext('2d');
    const sCtx = this.scratchCanvas.getContext('2d');
    if (!lCtx || !sCtx) {
      throw new Error('Failed to initialize 2D lighting buffers');
    }
    this.lightmapCtx = lCtx;
    this.scratchCtx = sCtx;
  }

  renderLightingPass(
    targetCtx: CanvasRenderingContext2D,
    viewportW: number,
    viewportH: number,
    camera: Camera2D,
    entities: GameObject[],
    postFX: PostFXSettings,
    opt: OptimizationSettings,
    timeSec: number
  ): { shadowPolygons: number; drawCalls: number } {
    if (!postFX.lightingEnabled || viewportW <= 0 || viewportH <= 0) {
      return { shadowPolygons: 0, drawCalls: 0 };
    }

    const scale = opt.halfResLighting ? 0.5 : 1.0;
    const bufW = Math.max(1, Math.floor(viewportW * scale));
    const bufH = Math.max(1, Math.floor(viewportH * scale));

    if (this.lightmapCanvas.width !== bufW || this.lightmapCanvas.height !== bufH) {
      this.lightmapCanvas.width = bufW;
      this.lightmapCanvas.height = bufH;
      this.scratchCanvas.width = bufW;
      this.scratchCanvas.height = bufH;
    }

    const lCtx = this.lightmapCtx;
    const sCtx = this.scratchCtx;
    let shadowPolygons = 0;
    let drawCalls = 0;

    // 1. Fill ambient base illumination
    const amb = Math.max(0.04, Math.min(1, postFX.ambientLight));
    const ambR = Math.round(amb * 225);
    const ambG = Math.round(amb * 232);
    const ambB = Math.round(Math.min(255, amb * 255 + 14));

    lCtx.save();
    lCtx.setTransform(1, 0, 0, 1, 0, 0);
    lCtx.globalCompositeOperation = 'source-over';
    lCtx.fillStyle = `rgb(${ambR}, ${ambG}, ${ambB})`;
    lCtx.fillRect(0, 0, bufW, bufH);
    drawCalls++;

    // Gather shadow-occluding geometry
    const occluders: Array<{ ent: GameObject; corners: [Vec2, Vec2, Vec2, Vec2] }> = [];
    if (postFX.shadows2DEnabled) {
      for (let i = 0; i < entities.length; i++) {
        const e = entities[i];
        if (!e.visible || !e.sprite.enabled) continue;
        if (e.tag === 'platform' || e.tag === 'prop' || e.tag === 'hazard') {
          occluders.push({ ent: e, corners: getEntityCorners(e) });
        }
      }
    }

    const worldToBufferX = (wx: number) => ((wx - camera.x) * camera.zoom + viewportW * 0.5) * scale;
    const worldToBufferY = (wy: number) => ((wy - camera.y) * camera.zoom + viewportH * 0.5) * scale;

    // 2. Render each active Light2D
    for (let i = 0; i < entities.length; i++) {
      const ent = entities[i];
      if (!ent.visible || !ent.light.enabled) continue;
      const light = ent.light;
      if (light.radius <= 4 || light.intensity <= 0.01) continue;

      const flickerFactor =
        light.flicker > 0
          ? 1 -
            light.flicker *
              0.22 *
              (0.5 + 0.5 * Math.sin(timeSec * 17.3 + i * 3.1) * Math.cos(timeSec * 29.7 + i))
          : 1;

      const lx = worldToBufferX(ent.transform.x);
      const ly = worldToBufferY(ent.transform.y);
      const screenRadius = light.radius * camera.zoom * scale * flickerFactor;

      // Frustum check in buffer space
      if (
        lx + screenRadius < 0 ||
        lx - screenRadius > bufW ||
        ly + screenRadius < 0 ||
        ly - screenRadius > bufH
      ) {
        continue;
      }

      const effectiveIntensity = Math.min(1.6, light.intensity * flickerFactor);
      const castShadows = postFX.shadows2DEnabled && light.castShadows && occluders.length > 0;

      if (!castShadows) {
        // Direct radial additive light onto lightmap
        lCtx.globalCompositeOperation = 'lighter';
        const grad = lCtx.createRadialGradient(lx, ly, screenRadius * 0.03, lx, ly, screenRadius);
        grad.addColorStop(0, hexToRgba(light.color, Math.min(1, effectiveIntensity * 0.95)));
        grad.addColorStop(0.42, hexToRgba(light.color, Math.min(1, effectiveIntensity * 0.48)));
        grad.addColorStop(1, hexToRgba(light.color, 0));
        lCtx.fillStyle = grad;
        lCtx.beginPath();
        lCtx.arc(lx, ly, screenRadius, 0, Math.PI * 2);
        lCtx.fill();
        drawCalls++;
      } else {
        // Render light to scratch buffer, carve extruded 2D shadow volumes, then composite!
        sCtx.setTransform(1, 0, 0, 1, 0, 0);
        sCtx.clearRect(0, 0, bufW, bufH);
        sCtx.globalCompositeOperation = 'source-over';

        const grad = sCtx.createRadialGradient(lx, ly, screenRadius * 0.03, lx, ly, screenRadius);
        grad.addColorStop(0, hexToRgba(light.color, Math.min(1, effectiveIntensity * 0.96)));
        grad.addColorStop(0.45, hexToRgba(light.color, Math.min(1, effectiveIntensity * 0.5)));
        grad.addColorStop(1, hexToRgba(light.color, 0));
        sCtx.fillStyle = grad;
        sCtx.beginPath();
        sCtx.arc(lx, ly, screenRadius, 0, Math.PI * 2);
        sCtx.fill();

        // Carve 2D Shadow Volumes from back-facing edges of occluders
        sCtx.globalCompositeOperation = 'destination-out';
        sCtx.fillStyle = 'rgba(0,0,0,0.94)';
        const extrudeDist = light.radius * 2.2;

        const wxLight = ent.transform.x;
        const wyLight = ent.transform.y;

        for (let o = 0; o < occluders.length; o++) {
          const occ = occluders[o];
          if (occ.ent.id === ent.id) continue;

          const dxCenter = occ.ent.transform.x - wxLight;
          const dyCenter = occ.ent.transform.y - wyLight;
          const maxDim =
            Math.max(occ.ent.transform.width, occ.ent.transform.height) * 0.75 + light.radius;
          if (dxCenter * dxCenter + dyCenter * dyCenter > maxDim * maxDim) continue;

          const c = occ.corners;
          sCtx.beginPath();
          let hasShadowEdge = false;

          for (let edge = 0; edge < 4; edge++) {
            const p1 = c[edge];
            const p2 = c[(edge + 1) % 4];
            const edgeX = p2.x - p1.x;
            const edgeY = p2.y - p1.y;
            // Outward normal for clockwise corners in Y-down screen space: (edgeY, -edgeX)
            const nx = edgeY;
            const ny = -edgeX;
            const toEdgeX = p1.x - wxLight;
            const toEdgeY = p1.y - wyLight;

            // Back-facing relative to light -> extrude shadow quad behind the platform!
            if (nx * toEdgeX + ny * toEdgeY > 0) {
              const len1 = Math.hypot(p1.x - wxLight, p1.y - wyLight) || 1;
              const len2 = Math.hypot(p2.x - wxLight, p2.y - wyLight) || 1;

              const f1x = p1.x + ((p1.x - wxLight) / len1) * extrudeDist;
              const f1y = p1.y + ((p1.y - wyLight) / len1) * extrudeDist;
              const f2x = p2.x + ((p2.x - wxLight) / len2) * extrudeDist;
              const f2y = p2.y + ((p2.y - wyLight) / len2) * extrudeDist;

              sCtx.moveTo(worldToBufferX(p1.x), worldToBufferY(p1.y));
              sCtx.lineTo(worldToBufferX(p2.x), worldToBufferY(p2.y));
              sCtx.lineTo(worldToBufferX(f2x), worldToBufferY(f2y));
              sCtx.lineTo(worldToBufferX(f1x), worldToBufferY(f1y));
              sCtx.closePath();
              hasShadowEdge = true;
              shadowPolygons++;
            }
          }

          if (hasShadowEdge) {
            sCtx.fill();
          }
        }

        // Accumulate shadowed light onto lightmap
        lCtx.globalCompositeOperation = 'lighter';
        lCtx.drawImage(this.scratchCanvas, 0, 0);
        drawCalls += 2;
      }
    }

    lCtx.restore();

    // 3. Multiply lightmap onto main scene + subtle volumetric glow boost
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.globalCompositeOperation = 'multiply';
    targetCtx.drawImage(this.lightmapCanvas, 0, 0, bufW, bufH, 0, 0, viewportW, viewportH);

    // Subtle atmospheric neon scatter
    targetCtx.globalCompositeOperation = 'lighter';
    targetCtx.globalAlpha = 0.22;
    targetCtx.drawImage(this.lightmapCanvas, 0, 0, bufW, bufH, 0, 0, viewportW, viewportH);
    targetCtx.restore();
    drawCalls += 2;

    return { shadowPolygons, drawCalls };
  }
}
