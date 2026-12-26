import { ParticlePool2D } from './particlePool';
import { DynamicLighting2DRenderer } from './shadowCaster2D';
import { isEntityInFrustum, SpatialHashGrid2D } from './spatialHash';
import {
  Camera2D,
  EngineTelemetry,
  GameObject,
  OptimizationSettings,
  PostFXSettings,
  ViewportTool,
} from './types';

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  dashPressed: boolean;
}

const LAYER_ORDER: Record<GameObject['layer'], number> = {
  background: 0,
  world: 1,
  vfx: 2,
  foreground: 3,
};

export class VortexEngine2DRuntime {
  readonly particles = new ParticlePool2D();
  readonly spatialHash = new SpatialHashGrid2D();
  private lightingRenderer = new DynamicLighting2DRenderer();

  private sceneCanvas: HTMLCanvasElement;
  private sceneCtx: CanvasRenderingContext2D;
  private bloomCanvas: HTMLCanvasElement;
  private bloomCtx: CanvasRenderingContext2D;

  private emitterAccum = new Map<string, number>();
  private turretTimers = new Map<string, number>();
  private jumpLatch = false;
  private dashCooldown = 0;
  private doubleJumpReady = true;
  private portalCooldown = 0;
  private lastDt = 0.016;
  private respawnX = 0;
  private respawnY = -120;

  timeSec = 0;
  shakeAmount = 0;
  score = 0;
  crystalsCollected = 0;

  private fpsAccumTime = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private frameHistory: number[] = Array(60).fill(16.6);

  constructor() {
    this.sceneCanvas = document.createElement('canvas');
    this.bloomCanvas = document.createElement('canvas');
    const sCtx = this.sceneCanvas.getContext('2d');
    const bCtx = this.bloomCanvas.getContext('2d');
    if (!sCtx || !bCtx) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.sceneCtx = sCtx;
    this.bloomCtx = bCtx;
  }

  resetSimulationCounters(): void {
    this.particles.clear();
    this.emitterAccum.clear();
    this.turretTimers.clear();
    this.score = 0;
    this.crystalsCollected = 0;
    this.shakeAmount = 0;
    this.dashCooldown = 0;
    this.portalCooldown = 0;
    this.respawnX = 0;
    this.respawnY = -120;
  }

  triggerScreenShake(intensity = 9): void {
    this.shakeAmount = Math.min(24, Math.max(this.shakeAmount, intensity));
  }

  stepAndRender(params: {
    targetCanvas: HTMLCanvasElement;
    entities: GameObject[];
    selectedId: string | null;
    camera: Camera2D;
    gravityY: number;
    postFX: PostFXSettings;
    opt: OptimizationSettings;
    isPlaying: boolean;
    showGrid: boolean;
    showGizmos: boolean;
    activeTool: ViewportTool;
    timeScale: number;
    dtRaw: number;
    input: InputState;
    onCollectCrystal?: (total: number, score: number) => void;
  }): EngineTelemetry {
    const frameStart = performance.now();
    const {
      targetCanvas,
      entities,
      selectedId,
      camera,
      gravityY,
      postFX,
      opt,
      isPlaying,
      showGrid,
      showGizmos,
      activeTool,
      timeScale,
      dtRaw,
      input,
      onCollectCrystal,
    } = params;

    const dtClamped = Math.min(0.05, Math.max(0.001, dtRaw));
    const dt = dtClamped * (isPlaying ? timeScale : 1);
    this.lastDt = dt;
    this.timeSec += dt;

    // Decay screen shake
    if (this.shakeAmount > 0.05) {
      this.shakeAmount *= Math.pow(0.0015, dtClamped);
    } else {
      this.shakeAmount = 0;
    }

    // --- 1. PHYSICS & GAMEPLAY SIMULATION ---
    const physStart = performance.now();
    let broadphasePairs = 0;
    let narrowphaseChecks = 0;

    this.spatialHash.configure(opt.spatialCellSize);
    this.spatialHash.clear();

    if (isPlaying) {
      this.updateBehaviors(entities, dt, input);

      const substeps = Math.max(1, Math.min(4, opt.substepPhysics));
      const subDt = dt / substeps;

      for (let step = 0; step < substeps; step++) {
        // Integrate velocities & positions
        for (let i = 0; i < entities.length; i++) {
          const e = entities[i];
          if (!e.visible || !e.physics.enabled) continue;
          if (e.physics.bodyType === 'dynamic') {
            if (
              opt.sleepIdleBodies &&
              Math.abs(e.physics.vx) < 1.2 &&
              Math.abs(e.physics.vy) < 1.2 &&
              e.physics.grounded
            ) {
              e.physics.vx = 0;
            } else {
              e.physics.vy += gravityY * e.physics.gravityScale * subDt;
              // Terminal velocity clamp
              e.physics.vx = Math.max(-1400, Math.min(1400, e.physics.vx));
              e.physics.vy = Math.max(-1500, Math.min(1500, e.physics.vy));
              e.transform.x += e.physics.vx * subDt;
              e.transform.y += e.physics.vy * subDt;
            }
            e.physics.grounded = false;
          } else if (e.physics.bodyType === 'kinematic') {
            e.transform.x += e.physics.vx * subDt;
            e.transform.y += e.physics.vy * subDt;
          }
        }

        // Populate spatial hash
        this.spatialHash.clear();
        for (let i = 0; i < entities.length; i++) {
          const e = entities[i];
          if (e.visible && e.physics.enabled) {
            this.spatialHash.insertEntity(i, e);
          }
        }

        const candidatePairs = this.spatialHash.getCandidatePairs(
          entities,
          opt.spatialHashBroadphase
        );
        broadphasePairs = candidatePairs.length;

        for (let p = 0; p < candidatePairs.length; p++) {
          const [idxA, idxB] = candidatePairs[p];
          narrowphaseChecks++;
          this.resolvePairCollision(entities[idxA], entities[idxB], entities, onCollectCrystal);
        }
      }

      // Smooth Camera Follow Player if enabled
      if (camera.followPlayer) {
        const player = entities.find((e) => e.visible && e.tag === 'player');
        if (player) {
          const lerp = 1 - Math.pow(0.0018, dtClamped);
          camera.x += (player.transform.x - camera.x) * lerp;
          camera.y += (player.transform.y - 35 - camera.y) * lerp;
        }
      }
    } else {
      // Even in Edit mode, populate spatial hash so Spatial Grid Overlay works live!
      for (let i = 0; i < entities.length; i++) {
        if (entities[i].visible) {
          this.spatialHash.insertEntity(i, entities[i]);
        }
      }
      broadphasePairs = this.spatialHash.getCandidatePairs(
        entities,
        opt.spatialHashBroadphase
      ).length;
    }

    const physicsMs = performance.now() - physStart;

    // --- 2. PARTICLE EMITTERS & OBJECT POOL ---
    const partStart = performance.now();
    this.emitFromEntities(entities, dt, opt.particleObjectPool);
    this.particles.update(dt);
    const particlesMs = performance.now() - partStart;

    // --- 3. MULTI-PASS GRAPHICS PIPELINE ---
    const renderStart = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(1, targetCanvas.clientWidth);
    const cssH = Math.max(1, targetCanvas.clientHeight);
    const pixelW = Math.floor(cssW * dpr);
    const pixelH = Math.floor(cssH * dpr);

    if (targetCanvas.width !== pixelW || targetCanvas.height !== pixelH) {
      targetCanvas.width = pixelW;
      targetCanvas.height = pixelH;
    }
    if (this.sceneCanvas.width !== pixelW || this.sceneCanvas.height !== pixelH) {
      this.sceneCanvas.width = pixelW;
      this.sceneCanvas.height = pixelH;
    }

    const outCtx = targetCanvas.getContext('2d')!;
    const sCtx = this.sceneCtx;

    // Camera frustum in world units
    const shakeX = this.shakeAmount > 0 ? (Math.random() - 0.5) * 2 * this.shakeAmount : 0;
    const shakeY = this.shakeAmount > 0 ? (Math.random() - 0.5) * 2 * this.shakeAmount : 0;
    const camX = camera.x + shakeX;
    const camY = camera.y + shakeY;
    const halfWorldW = cssW / 2 / camera.zoom;
    const halfWorldH = cssH / 2 / camera.zoom;
    const minWorldX = camX - halfWorldW;
    const maxWorldX = camX + halfWorldW;
    const minWorldY = camY - halfWorldH;
    const maxWorldY = camY + halfWorldH;

    let drawCalls = 0;
    let visibleEntities = 0;
    let culledEntities = 0;
    let batchedSprites = 0;

    // Clear offscreen scene buffer
    sCtx.save();
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sCtx.fillStyle = '#08090D';
    sCtx.fillRect(0, 0, cssW, cssH);
    drawCalls++;

    // Backdrop pass (Parallax Stars + Synth Cyber Horizon)
    if (postFX.parallaxStars) {
      this.renderParallaxStars(sCtx, cssW, cssH, camX, camY);
      drawCalls++;
    }
    if (postFX.synthBackdrop) {
      this.renderSynthHorizon(sCtx, cssW, cssH, camX, camY, camera.zoom);
      drawCalls++;
    }

    // World transform on scene buffer
    sCtx.save();
    sCtx.translate(cssW * 0.5, cssH * 0.5);
    sCtx.scale(camera.zoom, camera.zoom);
    sCtx.translate(-camX, -camY);

    // Filter & batch entities
    const renderQueue: GameObject[] = [];
    for (let i = 0; i < entities.length; i++) {
      const ent = entities[i];
      if (!ent.visible) continue;
      if (opt.frustumCulling && !isEntityInFrustum(ent, minWorldX, minWorldY, maxWorldX, maxWorldY)) {
        culledEntities++;
        continue;
      }
      visibleEntities++;
      if (ent.sprite.enabled) {
        renderQueue.push(ent);
      }
    }

    if (opt.spriteBatching) {
      renderQueue.sort((a, b) => {
        const layerDiff = LAYER_ORDER[a.layer] - LAYER_ORDER[b.layer];
        if (layerDiff !== 0) return layerDiff;
        return a.sprite.shape.localeCompare(b.sprite.shape);
      });
    }

    let lastBatchKey = '';
    for (let i = 0; i < renderQueue.length; i++) {
      const ent = renderQueue[i];
      const batchKey = opt.spriteBatching ? `${ent.layer}:${ent.sprite.shape}` : ent.id;
      if (batchKey !== lastBatchKey) {
        drawCalls++;
        lastBatchKey = batchKey;
      } else {
        batchedSprites++;
      }
      this.renderEntitySprite(sCtx, ent);
    }

    // Pooled Particles Render Pass
    const pStats = this.particles.render(
      sCtx,
      minWorldX,
      minWorldY,
      maxWorldX,
      maxWorldY,
      opt.frustumCulling
    );
    drawCalls += pStats.drawCalls;

    sCtx.restore(); // exit world transform
    sCtx.restore(); // exit dpr transform

    // --- 4. DYNAMIC 2D LIGHTING & SHADOWS PASS ---
    const lightStart = performance.now();
    const effectiveCam: Camera2D = { ...camera, x: camX, y: camY };
    const lightStats = this.lightingRenderer.renderLightingPass(
      sCtx,
      pixelW,
      pixelH,
      { ...effectiveCam, zoom: camera.zoom * dpr },
      entities,
      postFX,
      opt,
      this.timeSec
    );
    drawCalls += lightStats.drawCalls;
    const lightingMs = performance.now() - lightStart;

    // --- 5. COMPOSITE TO MAIN VIEWPORT + POST-FX (BLOOM, CHROMATIC, SCANLINES, VIGNETTE) ---
    outCtx.save();
    outCtx.setTransform(1, 0, 0, 1, 0, 0);
    outCtx.clearRect(0, 0, pixelW, pixelH);
    outCtx.drawImage(this.sceneCanvas, 0, 0);
    drawCalls++;

    // Neon Bloom Pass (4x Downsampled Gaussian Offscreen Buffer)
    if (postFX.bloomEnabled && postFX.bloomIntensity > 0.02) {
      const bw = Math.max(16, Math.floor(pixelW * 0.25));
      const bh = Math.max(16, Math.floor(pixelH * 0.25));
      if (this.bloomCanvas.width !== bw || this.bloomCanvas.height !== bh) {
        this.bloomCanvas.width = bw;
        this.bloomCanvas.height = bh;
      }
      this.bloomCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.bloomCtx.clearRect(0, 0, bw, bh);
      this.bloomCtx.filter = `blur(${Math.max(2, Math.round(postFX.bloomRadius * 0.35))}px) saturate(165%)`;
      this.bloomCtx.drawImage(this.sceneCanvas, 0, 0, pixelW, pixelH, 0, 0, bw, bh);
      this.bloomCtx.filter = 'none';

      outCtx.save();
      outCtx.globalCompositeOperation = 'lighter';
      outCtx.globalAlpha = Math.min(1.35, postFX.bloomIntensity * 0.62);
      outCtx.imageSmoothingEnabled = true;
      outCtx.drawImage(this.bloomCanvas, 0, 0, bw, bh, 0, 0, pixelW, pixelH);
      outCtx.restore();
      drawCalls += 2;
    }

    // Chromatic Aberration Pass
    if (postFX.chromaticAberration && postFX.chromaticOffset > 0.2) {
      const shift = postFX.chromaticOffset * dpr;
      outCtx.save();
      outCtx.globalCompositeOperation = 'lighter';
      outCtx.globalAlpha = 0.14;
      outCtx.drawImage(this.sceneCanvas, -shift, 0);
      outCtx.drawImage(this.sceneCanvas, shift, 0);
      outCtx.restore();
      drawCalls += 2;
    }

    // Scanlines & Vignette Pass (in CSS space)
    outCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (postFX.scanlinesEnabled && postFX.scanlineIntensity > 0.01) {
      outCtx.fillStyle = `rgba(4, 6, 12, ${postFX.scanlineIntensity.toFixed(2)})`;
      for (let sy = 0; sy < cssH; sy += 4) {
        outCtx.fillRect(0, sy, cssW, 1.4);
      }
      drawCalls++;
    }

    if (postFX.vignetteEnabled && postFX.vignetteStrength > 0.02) {
      const rad = Math.max(cssW, cssH) * 0.72;
      const vig = outCtx.createRadialGradient(
        cssW * 0.5,
        cssH * 0.5,
        rad * 0.32,
        cssW * 0.5,
        cssH * 0.5,
        rad
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(4,5,9,${postFX.vignetteStrength.toFixed(2)})`);
      outCtx.fillStyle = vig;
      outCtx.fillRect(0, 0, cssW, cssH);
      drawCalls++;
    }

    // --- 6. CRISP EDITOR GIZMOS & DEBUG OVERLAYS (UNBLURRED!) ---
    outCtx.save();
    outCtx.translate(cssW * 0.5, cssH * 0.5);
    outCtx.scale(camera.zoom, camera.zoom);
    outCtx.translate(-camX, -camY);

    if (showGrid && !isPlaying) {
      this.renderWorldGrid(outCtx, minWorldX, minWorldY, maxWorldX, maxWorldY, camera.zoom);
    }

    if (opt.showSpatialGridOverlay) {
      this.renderSpatialHashOverlay(outCtx, camera.zoom);
    }

    if (opt.showColliderOverlay) {
      this.renderCollidersOverlay(outCtx, entities, camera.zoom);
    }

    if (opt.showLightBoundsOverlay || (!isPlaying && showGizmos)) {
      this.renderLightIconsOverlay(
        outCtx,
        entities,
        selectedId,
        opt.showLightBoundsOverlay,
        camera.zoom
      );
    }

    if (showGizmos && selectedId) {
      const sel = entities.find((e) => e.id === selectedId);
      if (sel && sel.visible) {
        this.renderSelectionGizmo(outCtx, sel, activeTool, camera.zoom);
      }
    }

    outCtx.restore();
    outCtx.restore();

    const totalRenderMs = performance.now() - renderStart;
    const renderMs = Math.max(0.1, totalRenderMs - lightingMs);
    const frameTimeMs = performance.now() - frameStart;

    // Rolling FPS & Sparkline History
    this.fpsAccumTime += dtClamped;
    this.fpsFrames += 1;
    if (this.fpsAccumTime >= 0.25) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccumTime);
      this.fpsAccumTime = 0;
      this.fpsFrames = 0;
    }

    this.frameHistory.push(Number(frameTimeMs.toFixed(2)));
    if (this.frameHistory.length > 60) {
      this.frameHistory.shift();
    }

    return {
      fps: this.currentFps,
      frameTimeMs: Number(frameTimeMs.toFixed(2)),
      physicsMs: Number(physicsMs.toFixed(2)),
      renderMs: Number(renderMs.toFixed(2)),
      lightingMs: Number(lightingMs.toFixed(2)),
      particlesMs: Number(particlesMs.toFixed(2)),
      totalEntities: entities.length,
      visibleEntities,
      culledEntities,
      drawCalls,
      batchedSprites,
      activeParticles: this.particles.activeCount,
      pooledCapacity: this.particles.capacity,
      broadphasePairs,
      narrowphaseChecks,
      activeSpatialCells: this.spatialHash.getActiveCells().length,
      shadowPolygons: lightStats.shadowPolygons,
      frameHistory: [...this.frameHistory],
      score: this.score,
      crystalsCollected: this.crystalsCollected,
    };
  }

  private updateBehaviors(entities: GameObject[], dt: number, input: InputState): void {
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.portalCooldown = Math.max(0, this.portalCooldown - dt);

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.visible) continue;
      const b = e.behavior;

      switch (b.type) {
        case 'platformer-player': {
          const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          const targetVx = moveDir * b.speed;
          const accel = e.physics.grounded ? 16 : 9;
          e.physics.vx += (targetVx - e.physics.vx) * Math.min(1, accel * dt);

          // ===== Лазание по лестнице: отключаем гравитацию, W/S задаёт подъём =====
          const ladder = entities.find(
            (o) =>
              o.visible &&
              o.behavior.type === 'ladder-climb' &&
              Math.abs(e.transform.x - o.transform.x) <
                (e.transform.width + o.transform.width) * 0.5 &&
              Math.abs(e.transform.y - o.transform.y) <
                (e.transform.height + o.transform.height) * 0.5
          );
          if (ladder && !input.jumpPressed) {
            e.physics.onLadder = true;
            e.physics.gravityScale = 0;
            e.physics.vy = ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * ladder.behavior.speed;
          } else if (e.physics.onLadder) {
            e.physics.onLadder = false;
            e.physics.gravityScale = 1;
            if (input.jumpPressed) {
              e.physics.vy = -b.jumpForce * 0.75;
              this.jumpLatch = true;
            }
          }

          if (e.physics.grounded) {
            this.doubleJumpReady = true;
          }

          // Jump / Double Jump
          if (input.jumpPressed && !this.jumpLatch) {
            if (e.physics.grounded) {
              e.physics.vy = -b.jumpForce;
              e.physics.grounded = false;
              this.particles.spawnBurst(
                e.transform.x,
                e.transform.y + e.transform.height * 0.45,
                'plasma-sparks',
                16,
                '#00F0FF',
                '#00FF9D'
              );
            } else if (this.doubleJumpReady) {
              e.physics.vy = -b.jumpForce * 0.88;
              this.doubleJumpReady = false;
              this.particles.spawnBurst(
                e.transform.x,
                e.transform.y + e.transform.height * 0.4,
                'supernova-burst',
                24,
                '#FF007A',
                '#00F0FF'
              );
            }
          }

          // Cyber Dash (Shift)
          if (input.dashPressed && this.dashCooldown <= 0) {
            const dashDir = moveDir !== 0 ? moveDir : e.physics.vx >= 0 ? 1 : -1;
            e.physics.vx = dashDir * b.speed * 2.75;
            e.physics.vy *= 0.25;
            this.dashCooldown = 0.65;
            this.triggerScreenShake(6);
            this.particles.spawnBurst(
              e.transform.x,
              e.transform.y,
              'supernova-burst',
              32,
              '#00F0FF',
              '#FF007A'
            );
          }

          // Respawn safety if fallen out of arena (used last checkpoint if any)
          if (e.transform.y > 950) {
            e.transform.x = this.respawnX;
            e.transform.y = this.respawnY;
            e.physics.vx = 0;
            e.physics.vy = 0;
            e.physics.onLadder = false;
            e.physics.gravityScale = 1;
            this.triggerScreenShake(8);
          }
          break;
        }

        case 'spaceship-player': {
          const ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          const iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
          e.physics.vx += ix * b.speed * 2.4 * dt;
          e.physics.vy += iy * b.speed * 2.4 * dt;
          e.physics.vx *= 1 - 1.5 * dt;
          e.physics.vy *= 1 - 1.5 * dt;
          if (Math.hypot(ix, iy) > 0.1) {
            e.transform.rotation = (Math.atan2(e.physics.vy, e.physics.vx) * 180) / Math.PI + 90;
          }
          if (input.dashPressed && this.dashCooldown <= 0) {
            e.physics.vx *= 1.9;
            e.physics.vy *= 1.9;
            this.dashCooldown = 0.6;
            this.particles.spawnBurst(e.transform.x, e.transform.y, 'supernova-burst', 30);
          }
          break;
        }

        case 'patrol-ai': {
          if (b.originX === undefined) b.originX = e.transform.x;
          if (b.originY === undefined) b.originY = e.transform.y;
          const range = Math.max(24, b.range);
          const offset = Math.sin(this.timeSec * (b.speed / range)) * range;
          const nextX = b.originX + offset;
          e.physics.vx = (nextX - e.transform.x) / Math.max(0.008, dt);
          e.transform.y = b.originY + Math.sin(this.timeSec * 3.6) * 8;
          break;
        }

        case 'sine-hover': {
          if (b.originY === undefined) b.originY = e.transform.y;
          e.transform.y = b.originY + Math.sin(this.timeSec * b.speed) * b.range;
          break;
        }

        case 'rotator': {
          e.transform.rotation = (e.transform.rotation + b.speed * dt) % 360;
          break;
        }

        case 'collectible-gem': {
          if (b.originY === undefined) b.originY = e.transform.y;
          e.transform.y = b.originY + Math.sin(this.timeSec * 3.4 + e.transform.x * 0.02) * 7;
          e.transform.rotation = Math.sin(this.timeSec * 2.2) * 10;
          break;
        }

        case 'portal-teleporter': {
          e.transform.rotation = (e.transform.rotation + b.speed * dt) % 360;
          break;
        }

        case 'orbit-light': {
          const ox = b.originX ?? 0;
          const oy = b.originY ?? 0;
          const ph = (b.phase ?? 0) + this.timeSec * b.speed;
          e.transform.x = ox + Math.cos(ph) * b.range;
          e.transform.y = oy + Math.sin(ph) * b.range;
          break;
        }

        // ===== НОВЫЕ СКРИПТЫ ПОВЕДЕНИЯ =====

        case 'moving-platform': {
          if (b.originX === undefined) b.originX = e.transform.x;
          if (b.originY === undefined) b.originY = e.transform.y;
          const prevX = e.transform.x;
          const prevY = e.transform.y;
          const offset = Math.sin(this.timeSec * (b.speed / Math.max(24, b.range))) * b.range;
          if (b.jumpForce > 0) {
            // jumpForce > 0 переключает платформу в вертикальный режим
            e.transform.y = b.originY + offset;
            e.physics.vy = (e.transform.y - prevY) / Math.max(0.008, dt);
          } else {
            e.transform.x = b.originX + offset;
            e.physics.vx = (e.transform.x - prevX) / Math.max(0.008, dt);
          }
          break;
        }

        case 'hopper-ai': {
          if (b.originX === undefined) b.originX = e.transform.x;
          if (b.originY === undefined) b.originY = e.transform.y;
          const player = entities.find((o) => o.visible && o.tag === 'player');
          if (player) {
            const dir = Math.sign(player.transform.x - e.transform.x) || 1;
            b.originX += dir * b.speed * dt * 0.45;
          }
          const hop = Math.abs(Math.sin(this.timeSec * 2.6)) * Math.max(24, b.range);
          const prevX = e.transform.x;
          e.transform.x = b.originX;
          e.transform.y = b.originY - hop;
          e.physics.vx = (e.transform.x - prevX) / Math.max(0.008, dt);
          break;
        }

        case 'chase-ai': {
          if (b.originX === undefined) b.originX = e.transform.x;
          if (b.originY === undefined) b.originY = e.transform.y;
          const player = entities.find((o) => o.visible && o.tag === 'player');
          if (player) {
            const dx = player.transform.x - e.transform.x;
            const dy = player.transform.y - e.transform.y;
            const dist = Math.hypot(dx, dy) || 1;
            const step = Math.min(dist, b.speed * dt);
            e.transform.x += (dx / dist) * step;
            e.transform.y += (dy / dist) * step;
            // Ограничение зоны охоты относительно точки спавна
            const ox = e.transform.x - b.originX;
            const oy = e.transform.y - b.originY;
            const od = Math.hypot(ox, oy);
            if (od > b.range) {
              e.transform.x = b.originX + (ox / od) * b.range;
              e.transform.y = b.originY + (oy / od) * b.range;
            }
            e.physics.vx = (dx / dist) * b.speed;
          }
          break;
        }

        case 'turret-ai': {
          const player = entities.find((o) => o.visible && o.tag === 'player');
          if (player) {
            const dx = player.transform.x - e.transform.x;
            const dy = player.transform.y - e.transform.y;
            const dist = Math.hypot(dx, dy);
            if (dist < b.range) {
              e.transform.rotation = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
              const timer = (this.turretTimers.get(e.id) ?? 0) + dt;
              if (timer >= 1 / Math.max(0.1, b.speed)) {
                this.turretTimers.set(e.id, 0);
                const dir = Math.atan2(dy, dx);
                this.particles.spawn(
                  {
                    x: e.transform.x + Math.cos(dir) * e.transform.width * 0.5,
                    y: e.transform.y + Math.sin(dir) * e.transform.height * 0.5,
                    vx: Math.cos(dir) * 520,
                    vy: Math.sin(dir) * 520,
                    size: 5,
                    life: Math.min(0.6, dist / 520),
                    gravity: 0,
                    colorStart: '#FFB800',
                    colorEnd: '#FF2E54',
                    additive: true,
                  },
                  true
                );
                this.particles.spawnBurst(
                  e.transform.x,
                  e.transform.y,
                  'plasma-sparks',
                  10,
                  '#FFB800',
                  '#FF2E54'
                );
              } else {
                this.turretTimers.set(e.id, timer);
              }
            }
          }
          break;
        }

        case 'pulse-trap': {
          e.sprite.opacity = this.isTrapActive(e) ? 1 : 0.28;
          break;
        }

        case 'crusher-trap': {
          if (b.originX === undefined) b.originX = e.transform.x;
          if (b.originY === undefined) b.originY = e.transform.y;
          const prevY = e.transform.y;
          e.transform.y = b.originY + (1 - Math.cos(this.timeSec * b.speed)) * 0.5 * b.range;
          e.physics.vy = (e.transform.y - prevY) / Math.max(0.008, dt);
          e.physics.vx = 0;
          break;
        }

        case 'checkpoint':
        case 'ladder-climb':
        default:
          break;
      }
    }

    this.jumpLatch = input.jumpPressed;
  }

  private isTrapActive(ent: GameObject): boolean {
    const cycle = Math.max(0.6, ent.behavior.range || 2.2);
    const activeWindow = Math.min(cycle * 0.85, Math.max(0.15, ent.behavior.speed || 1.1));
    return this.timeSec % cycle < activeWindow;
  }

  private resolvePairCollision(
    a: GameObject,
    b: GameObject,
    allEntities: GameObject[],
    onCollectCrystal?: (total: number, score: number) => void
  ): void {
    // Handle Sensor Triggers (Collectibles, Portals)
    if (a.physics.isSensor || b.physics.isSensor) {
      const dist = Math.hypot(a.transform.x - b.transform.x, a.transform.y - b.transform.y);
      const radSum =
        (Math.max(a.transform.width, a.transform.height) +
          Math.max(b.transform.width, b.transform.height)) *
        0.42;
      if (dist < radSum) {
        const player = a.tag === 'player' ? a : b.tag === 'player' ? b : null;
        const other = player === a ? b : a;
        if (player && other.tag === 'collectible' && other.visible) {
          other.visible = false;
          this.crystalsCollected += 1;
          this.score += 250;
          this.triggerScreenShake(4.5);
          this.particles.spawnBurst(
            other.transform.x,
            other.transform.y,
            'matrix-glint',
            42,
            '#00FF9D',
            '#00F0FF'
          );
          onCollectCrystal?.(this.crystalsCollected, this.score);
        } else if (player && other.tag === 'portal' && this.portalCooldown <= 0) {
          this.portalCooldown = 1.2;
          player.physics.vy = -520;
          this.score += 100;
          this.triggerScreenShake(7);
          this.particles.spawnBurst(
            other.transform.x,
            other.transform.y,
            'void-portal',
            52,
            '#A855F7',
            '#00F0FF'
          );
        } else if (player && other.behavior.type === 'checkpoint' && other.visible) {
          const nx = other.transform.x;
          const ny =
            other.transform.y - other.transform.height * 0.5 - player.transform.height * 0.5 - 12;
          if (Math.hypot(this.respawnX - nx, this.respawnY - ny) > 4) {
            this.respawnX = nx;
            this.respawnY = ny;
            this.score += 150;
            this.triggerScreenShake(4);
            this.particles.spawnBurst(
              other.transform.x,
              other.transform.y,
              'matrix-glint',
              30,
              '#00F0FF',
              '#00FF9D'
            );
            onCollectCrystal?.(this.crystalsCollected, this.score);
          }
        }
      }
      return;
    }

    // Standard Solid Body Collision (handles rotated static platforms too!)
    const aStatic = a.physics.bodyType !== 'dynamic';
    const bStatic = b.physics.bodyType !== 'dynamic';
    if (aStatic && bStatic) return;

    // Oriented Box check when one is a rotated static/kinematic platform
    if ((aStatic || bStatic) && (Math.abs(a.transform.rotation) > 0.5 || Math.abs(b.transform.rotation) > 0.5)) {
      const plat = aStatic ? a : b;
      const dyn = aStatic ? b : a;
      this.resolveDynamicVsOrientedBox(dyn, plat);
      return;
    }

    // Fast AABB Narrowphase
    const ax = a.transform.x;
    const ay = a.transform.y;
    const ahw = Math.abs(a.transform.width * a.transform.scaleX) * 0.5;
    const ahh = Math.abs(a.transform.height * a.transform.scaleY) * 0.5;

    const bx = b.transform.x;
    const by = b.transform.y;
    const bhw = Math.abs(b.transform.width * b.transform.scaleX) * 0.5;
    const bhh = Math.abs(b.transform.height * b.transform.scaleY) * 0.5;

    const dx = bx - ax;
    const overlapX = ahw + bhw - Math.abs(dx);
    if (overlapX <= 0) return;

    const dy = by - ay;
    const overlapY = ahh + bhh - Math.abs(dy);
    if (overlapY <= 0) return;

    // Collision Normal & Minimum Translation Vector
    let nx = 0;
    let ny = 0;
    let penetration = 0;

    if (overlapX < overlapY) {
      nx = dx < 0 ? -1 : 1;
      penetration = overlapX;
    } else {
      ny = dy < 0 ? -1 : 1;
      penetration = overlapY;
    }

    // Separate bodies
    if (aStatic) {
      b.transform.x += nx * penetration;
      b.transform.y += ny * penetration;
      if (ny < -0.5) b.physics.grounded = true;
    } else if (bStatic) {
      a.transform.x -= nx * penetration;
      a.transform.y -= ny * penetration;
      if (ny > 0.5) a.physics.grounded = true;
    } else {
      a.transform.x -= nx * penetration * 0.5;
      a.transform.y -= ny * penetration * 0.5;
      b.transform.x += nx * penetration * 0.5;
      b.transform.y += ny * penetration * 0.5;
      if (ny > 0.5) a.physics.grounded = true;
      if (ny < -0.5) b.physics.grounded = true;
    }

    // Special Gameplay Collisions: Jump Pad, Moving Platform, Hazard & Monsters
    const checkSpecial = (dyn: GameObject, other: GameObject) => {
      if (other.behavior.type === 'jump-pad') {
        dyn.physics.vy = -other.behavior.jumpForce;
        dyn.physics.grounded = false;
        this.particles.spawnBurst(
          other.transform.x,
          other.transform.y - 8,
          'matrix-glint',
          22,
          '#00FF9D',
          '#00F0FF'
        );
        if (dyn.tag === 'player') this.triggerScreenShake(5);
        return true;
      }
      // Движущаяся платформа «везёт» стоящего на ней игрока
      if (other.behavior.type === 'moving-platform' && dyn.physics.grounded) {
        dyn.transform.x += other.physics.vx * this.lastDt;
        dyn.transform.y += other.physics.vy * this.lastDt;
      }
      const activeHazard =
        other.tag === 'hazard' &&
        (other.behavior.type !== 'pulse-trap' || this.isTrapActive(other));
      if ((activeHazard || other.tag === 'enemy') && dyn.tag === 'player') {
        this.hurtPlayer(dyn, other);
        return true;
      }
      return false;
    };

    if (!aStatic && checkSpecial(a, b)) return;
    if (!bStatic && checkSpecial(b, a)) return;

    // Impulse Velocity Resolution
    const rvx = b.physics.vx - a.physics.vx;
    const rvy = b.physics.vy - a.physics.vy;
    const velAlongNormal = rvx * nx + rvy * ny;
    if (velAlongNormal > 0) return;

    const e = Math.min(1.05, Math.max(a.physics.restitution, b.physics.restitution));
    const invMassA = aStatic ? 0 : 1 / Math.max(0.1, a.physics.mass);
    const invMassB = bStatic ? 0 : 1 / Math.max(0.1, b.physics.mass);
    const invMassSum = invMassA + invMassB;
    if (invMassSum === 0) return;

    const j = (-(1 + e) * velAlongNormal) / invMassSum;
    const impulseX = j * nx;
    const impulseY = j * ny;

    if (!aStatic) {
      a.physics.vx -= impulseX * invMassA;
      a.physics.vy -= impulseY * invMassA;
    }
    if (!bStatic) {
      b.physics.vx += impulseX * invMassB;
      b.physics.vy += impulseY * invMassB;
    }

    // Subtle impact sparks on hard collisions
    if (Math.abs(velAlongNormal) > 420 && allEntities.length < 90) {
      const cx = (ax + bx) * 0.5;
      const cy = (ay + by) * 0.5;
      this.particles.spawnBurst(cx, cy, 'plasma-sparks', 8, '#00F0FF', '#FF007A');
    }
  }

  private hurtPlayer(player: GameObject, source: GameObject): void {
    player.physics.vy = -480;
    player.physics.vx = (player.transform.x < source.transform.x ? -1 : 1) * 320;
    this.triggerScreenShake(10);
    this.particles.spawnBurst(
      player.transform.x,
      player.transform.y,
      'supernova-burst',
      36,
      '#FF007A',
      '#FFB800'
    );
  }

  private resolveDynamicVsOrientedBox(dyn: GameObject, box: GameObject): void {
    const activeHazard =
      box.tag === 'hazard' && (box.behavior.type !== 'pulse-trap' || this.isTrapActive(box));
    if ((activeHazard || box.tag === 'enemy') && dyn.tag === 'player') {
      this.hurtPlayer(dyn, box);
      return;
    }
    const rad = (-box.transform.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const relX = dyn.transform.x - box.transform.x;
    const relY = dyn.transform.y - box.transform.y;

    const localX = relX * cos - relY * sin;
    const localY = relX * sin + relY * cos;

    const boxHW = Math.abs(box.transform.width * box.transform.scaleX) * 0.5;
    const boxHH = Math.abs(box.transform.height * box.transform.scaleY) * 0.5;
    const dynR = Math.max(dyn.transform.width, dyn.transform.height) * 0.46;

    const closestX = Math.max(-boxHW, Math.min(boxHW, localX));
    const closestY = Math.max(-boxHH, Math.min(boxHH, localY));

    const diffX = localX - closestX;
    const diffY = localY - closestY;
    const distSq = diffX * diffX + diffY * diffY;
    if (distSq >= dynR * dynR) return;

    const dist = Math.sqrt(distSq) || 0.001;
    const lnx = diffX / dist;
    const lny = diffY / dist;
    const pen = dynR - dist;

    // Transform normal back to world space
    const wCos = Math.cos(-rad);
    const wSin = Math.sin(-rad);
    const wnx = lnx * wCos - lny * wSin;
    const wny = lnx * wSin + lny * wCos;

    dyn.transform.x += wnx * pen;
    dyn.transform.y += wny * pen;
    if (wny < -0.45) dyn.physics.grounded = true;

    const vn = dyn.physics.vx * wnx + dyn.physics.vy * wny;
    if (vn < 0) {
      const bounce = 1 + Math.max(dyn.physics.restitution, box.physics.restitution);
      dyn.physics.vx -= bounce * vn * wnx;
      dyn.physics.vy -= bounce * vn * wny;
    }
  }

  private emitFromEntities(entities: GameObject[], dt: number, usePool: boolean): void {
    for (let i = 0; i < entities.length; i++) {
      const ent = entities[i];
      if (!ent.visible || !ent.emitter.enabled || ent.emitter.rate <= 0) continue;

      const em = ent.emitter;
      const prev = this.emitterAccum.get(ent.id) ?? 0;
      const total = prev + em.rate * dt;
      const count = Math.floor(total);
      this.emitterAccum.set(ent.id, total - count);

      if (count <= 0) continue;
      const maxSpawn = Math.min(count, 24);
      const baseRad = (em.angle * Math.PI) / 180;
      const spreadRad = (em.spread * Math.PI) / 180;

      for (let s = 0; s < maxSpawn; s++) {
        const dir = baseRad + (Math.random() - 0.5) * spreadRad;
        const spd = em.speed * (0.55 + Math.random() * 0.75);
        const jitterX = (Math.random() - 0.5) * ent.transform.width * 0.35;
        const jitterY = (Math.random() - 0.5) * ent.transform.height * 0.35;

        this.particles.spawn(
          {
            x: ent.transform.x + jitterX,
            y: ent.transform.y + jitterY,
            vx: Math.cos(dir) * spd,
            vy: Math.sin(dir) * spd,
            size: em.size * (0.7 + Math.random() * 0.6),
            life: em.life * (0.7 + Math.random() * 0.5),
            gravity: em.gravity,
            colorStart: em.colorStart,
            colorEnd: em.colorEnd,
            additive: em.additive,
          },
          usePool
        );
      }
    }
  }

  private renderParallaxStars(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    camX: number,
    camY: number
  ): void {
    ctx.save();
    for (let i = 0; i < 65; i++) {
      const depth = (i % 3) + 1;
      const parallax = 0.04 * depth;
      const sx = (((i * 197.3 - camX * parallax) % w) + w) % w;
      const sy = (((i * 131.7 - camY * parallax) % h) + h) % h;
      const twinkle = 0.35 + 0.45 * Math.sin(this.timeSec * 2.4 + i);
      ctx.fillStyle =
        i % 5 === 0
          ? `rgba(0, 240, 255, ${twinkle.toFixed(2)})`
          : i % 7 === 0
            ? `rgba(255, 0, 122, ${twinkle.toFixed(2)})`
            : `rgba(210, 225, 255, ${(twinkle * 0.7).toFixed(2)})`;
      const sz = depth === 3 ? 2.2 : 1.4;
      ctx.fillRect(sx, sy, sz, sz);
    }
    ctx.restore();
  }

  private renderSynthHorizon(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    camX: number,
    camY: number,
    zoom: number
  ): void {
    const horizonY = Math.max(h * 0.25, Math.min(h * 0.85, h * 0.56 - camY * 0.12 * zoom));
    ctx.save();

    // Subtle synthwave atmospheric horizon glow
    const grad = ctx.createLinearGradient(0, horizonY - 90, 0, h);
    grad.addColorStop(0, 'rgba(8, 9, 13, 0)');
    grad.addColorStop(0.32, 'rgba(255, 0, 122, 0.07)');
    grad.addColorStop(0.38, 'rgba(0, 240, 255, 0.11)');
    grad.addColorStop(1, 'rgba(8, 9, 13, 0.4)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, horizonY - 90, w, h - horizonY + 90);

    // Perspective cyber floor lines
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.11)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);

    const vanishX = w * 0.5 - ((camX * 0.2) % 80);
    for (let i = -12; i <= 12; i++) {
      const topX = vanishX + i * 38;
      const botX = w * 0.5 + i * 145 - ((camX * 0.55) % 145);
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(botX, h);
    }

    for (let r = 1; r <= 6; r++) {
      const ry = horizonY + Math.pow(r / 6, 1.85) * (h - horizonY);
      ctx.moveTo(0, ry);
      ctx.lineTo(w, ry);
    }
    ctx.stroke();
    ctx.restore();
  }

  private renderEntitySprite(ctx: CanvasRenderingContext2D, ent: GameObject): void {
    const { x, y, width, height, rotation, scaleX, scaleY } = ent.transform;
    const sp = ent.sprite;
    const w = width;
    const h = height;
    const hw = w * 0.5;
    const hh = h * 0.5;

    ctx.save();
    ctx.translate(x, y);
    const tilt =
      ent.tag === 'player' && ent.behavior.type === 'platformer-player'
        ? (ent.physics.vx / 450) * 8
        : 0;
    ctx.rotate(((rotation + tilt) * Math.PI) / 180);
    ctx.scale(scaleX, scaleY);
    ctx.globalAlpha = sp.opacity;

    if (sp.glowIntensity > 0.05 && !sp.wireframe) {
      ctx.shadowColor = sp.primaryColor;
      ctx.shadowBlur = 12 * sp.glowIntensity;
    }

    if (sp.wireframe) {
      ctx.strokeStyle = sp.primaryColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, w, h);
      ctx.beginPath();
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(hw, hh);
      ctx.stroke();
      ctx.restore();
      return;
    }

    switch (sp.shape) {
      case 'cyber-player': {
        // Sleek neon cyber-runner chassis
        ctx.fillStyle = '#0D121F';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, w, h, 9);
        ctx.fill();
        ctx.stroke();

        // Glowing Cyber Visor
        ctx.fillStyle = sp.primaryColor;
        const visorDir = ent.physics.vx < -10 ? -4 : ent.physics.vx > 10 ? 4 : 0;
        ctx.beginPath();
        ctx.roundRect(-hw * 0.62 + visorDir, -hh * 0.55, w * 0.64, h * 0.24, 4);
        ctx.fill();

        // Magenta Reactor Core Chest
        ctx.fillStyle = sp.secondaryColor;
        ctx.beginPath();
        ctx.arc(0, hh * 0.14, Math.min(w, h) * 0.16, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'neon-platform': {
        // Dark metallic chassis + bright neon top energy rail
        ctx.fillStyle = '#111625';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, w, h, 4);
        ctx.fill();
        ctx.stroke();

        // Top Neon Rail
        ctx.fillStyle = sp.primaryColor;
        ctx.fillRect(-hw + 2, -hh + 1, w - 4, Math.min(5, h * 0.24));

        // Tech diagonal hash ribs
        ctx.strokeStyle = 'rgba(240, 244, 255, 0.12)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const step = 28;
        for (let rx = -hw + 14; rx < hw - 10; rx += step) {
          ctx.moveTo(rx, -hh + 6);
          ctx.lineTo(rx - 8, hh - 4);
        }
        ctx.stroke();
        break;
      }

      case 'crate-phys': {
        ctx.fillStyle = '#141829';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, w, h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = sp.secondaryColor;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-hw * 0.62, -hh * 0.62, w * 0.62, h * 0.62);
        ctx.beginPath();
        ctx.moveTo(-hw * 0.62, -hh * 0.62);
        ctx.lineTo(hw * 0.62, hh * 0.62);
        ctx.moveTo(hw * 0.62, -hh * 0.62);
        ctx.lineTo(-hw * 0.62, hh * 0.62);
        ctx.stroke();
        break;
      }

      case 'drone-enemy': {
        // Winged cyber interceptor drone
        ctx.fillStyle = '#191224';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -hh);
        ctx.lineTo(hw, 0);
        ctx.lineTo(hw * 0.6, hh);
        ctx.lineTo(-hw * 0.6, hh);
        ctx.lineTo(-hw, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Scanning sensor eye
        ctx.fillStyle = sp.secondaryColor;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(hw, hh) * 0.36, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'crystal-gem': {
        ctx.fillStyle = '#0B2922';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -hh);
        ctx.lineTo(hw, 0);
        ctx.lineTo(0, hh);
        ctx.lineTo(-hw, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = sp.primaryColor;
        ctx.globalAlpha = sp.opacity * 0.65;
        ctx.beginPath();
        ctx.moveTo(0, -hh * 0.55);
        ctx.lineTo(hw * 0.45, 0);
        ctx.lineTo(0, hh * 0.55);
        ctx.lineTo(-hw * 0.45, 0);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'portal-gate': {
        const r = Math.min(hw, hh);
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = sp.secondaryColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.65);
        coreGrad.addColorStop(0, sp.secondaryColor);
        coreGrad.addColorStop(0.6, sp.primaryColor);
        coreGrad.addColorStop(1, 'rgba(8,9,13,0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'orb-core': {
        const r = Math.min(hw, hh);
        const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.45, sp.primaryColor);
        grad.addColorStop(1, 'rgba(0,0,0,0.1)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'spike-hazard': {
        ctx.fillStyle = '#240B17';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2;
        const spikes = Math.max(3, Math.floor(w / 20));
        const sw = w / spikes;
        ctx.beginPath();
        for (let s = 0; s < spikes; s++) {
          const sx = -hw + s * sw;
          ctx.moveTo(sx, hh);
          ctx.lineTo(sx + sw * 0.5, -hh);
          ctx.lineTo(sx + sw, hh);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'thruster-pad': {
        ctx.fillStyle = '#0D2622';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, w, h, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = sp.primaryColor;
        ctx.fillRect(-hw + 6, -hh - 3, w - 12, 4);
        break;
      }

      // ===== НОВЫЕ СПРАЙТЫ =====

      case 'stairs': {
        // Ступенчатый силуэт вдоль верхней кромки наклонного бокса-рампы
        const steps = Math.max(4, Math.floor(w / 22));
        const sw = w / steps;
        const riser = Math.min(12, h * 0.55);
        ctx.fillStyle = '#111625';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-hw, hh);
        ctx.lineTo(hw, hh);
        ctx.lineTo(hw, -hh);
        for (let s = steps - 1; s >= 0; s--) {
          const sx = -hw + s * sw;
          ctx.lineTo(sx + sw, -hh);
          ctx.lineTo(sx + sw, -hh + riser);
          ctx.lineTo(sx, -hh + riser);
          ctx.lineTo(sx, -hh);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светящиеся кромки ступеней
        ctx.strokeStyle = sp.secondaryColor;
        ctx.globalAlpha = sp.opacity * 0.9;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let s = 0; s < steps; s++) {
          const sx = -hw + s * sw;
          ctx.moveTo(sx + 2, -hh + 1);
          ctx.lineTo(sx + sw - 2, -hh + 1);
        }
        ctx.stroke();
        break;
      }

      case 'ladder': {
        const railX = hw * 0.68;
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-railX, -hh);
        ctx.lineTo(-railX, hh);
        ctx.moveTo(railX, -hh);
        ctx.lineTo(railX, hh);
        ctx.stroke();

        ctx.strokeStyle = sp.secondaryColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const step = 18;
        for (let ry = -hh + 10; ry < hh - 4; ry += step) {
          ctx.moveTo(-railX, ry);
          ctx.lineTo(railX, ry);
        }
        ctx.stroke();
        break;
      }

      case 'slime-monster': {
        const wobble = Math.sin(this.timeSec * 4.2 + ent.transform.x * 0.01);
        ctx.fillStyle = '#0B2922';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-hw, hh);
        ctx.quadraticCurveTo(-hw * 1.08, -hh * (0.55 + wobble * 0.12), 0, -hh);
        ctx.quadraticCurveTo(hw * 1.08, -hh * (0.55 - wobble * 0.12), hw, hh);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Глаза и блик
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-hw * 0.32, -hh * 0.1, Math.min(w, h) * 0.11, 0, Math.PI * 2);
        ctx.arc(hw * 0.32, -hh * 0.1, Math.min(w, h) * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = sp.secondaryColor;
        ctx.beginPath();
        ctx.arc(-hw * 0.32 + wobble, -hh * 0.08, Math.min(w, h) * 0.055, 0, Math.PI * 2);
        ctx.arc(hw * 0.32 + wobble, -hh * 0.08, Math.min(w, h) * 0.055, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'beast-monster': {
        ctx.fillStyle = '#2B0E1B';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-hw * 0.75, -hh * 0.45);
        ctx.lineTo(-hw, -hh); // левый рог
        ctx.lineTo(-hw * 0.35, -hh * 0.72);
        ctx.lineTo(0, -hh);
        ctx.lineTo(hw * 0.35, -hh * 0.72);
        ctx.lineTo(hw, -hh); // правый рог
        ctx.lineTo(hw * 0.75, -hh * 0.45);
        ctx.lineTo(hw * 0.9, hh * 0.35);
        ctx.lineTo(hw * 0.45, hh);
        ctx.lineTo(-hw * 0.45, hh);
        ctx.lineTo(-hw * 0.9, hh * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светящиеся глаза и клыки
        ctx.fillStyle = sp.secondaryColor;
        ctx.beginPath();
        ctx.arc(-hw * 0.28, -hh * 0.08, Math.min(w, h) * 0.1, 0, Math.PI * 2);
        ctx.arc(hw * 0.28, -hh * 0.08, Math.min(w, h) * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-hw * 0.3, hh * 0.45);
        ctx.lineTo(-hw * 0.16, hh * 0.78);
        ctx.lineTo(-hw * 0.02, hh * 0.45);
        ctx.moveTo(hw * 0.02, hh * 0.45);
        ctx.lineTo(hw * 0.16, hh * 0.78);
        ctx.lineTo(hw * 0.3, hh * 0.45);
        ctx.fill();
        break;
      }

      case 'laser-turret': {
        // Основание (ствол направлен вверх в локальных координатах, поворот задаёт turret-ai)
        ctx.fillStyle = '#1A1524';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(hw, hh) * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = sp.primaryColor;
        ctx.fillRect(-hw * 0.16, -hh * 1.25, hw * 0.32, hh * 1.35);
        ctx.strokeRect(-hw * 0.16, -hh * 1.25, hw * 0.32, hh * 1.35);

        ctx.fillStyle = sp.secondaryColor;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(hw, hh) * 0.28, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'trap-spikes': {
        const active = this.isTrapActive(ent);
        ctx.globalAlpha = sp.opacity * (active ? 1 : 0.45);
        ctx.fillStyle = '#240B17';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2;
        ctx.fillRect(-hw, hh - Math.min(6, h * 0.25), w, Math.min(6, h * 0.25));
        ctx.strokeRect(-hw, hh - Math.min(6, h * 0.25), w, Math.min(6, h * 0.25));

        const count = Math.max(3, Math.floor(w / 18));
        const sw = w / count;
        const spikeH = active ? h * 0.88 : h * 0.3;
        ctx.beginPath();
        for (let s = 0; s < count; s++) {
          const sx = -hw + s * sw;
          ctx.moveTo(sx, hh - h * 0.2);
          ctx.lineTo(sx + sw * 0.5, hh - h * 0.2 - spikeH);
          ctx.lineTo(sx + sw, hh - h * 0.2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'crusher-trap': {
        ctx.fillStyle = '#1B0F1F';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, w, h * 0.78, 4);
        ctx.fill();
        ctx.stroke();

        // Предупреждающие полосы
        ctx.strokeStyle = sp.secondaryColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let sx = -hw + 10; sx < hw - 6; sx += 18) {
          ctx.moveTo(sx, -hh + 4);
          ctx.lineTo(sx - 9, -hh + h * 0.72);
        }
        ctx.stroke();

        // Нижние зубья пресса
        const teeth = Math.max(3, Math.floor(w / 16));
        const tw = w / teeth;
        ctx.fillStyle = sp.primaryColor;
        ctx.beginPath();
        for (let t = 0; t < teeth; t++) {
          const tx = -hw + t * tw;
          ctx.moveTo(tx, -hh + h * 0.78);
          ctx.lineTo(tx + tw * 0.5, hh);
          ctx.lineTo(tx + tw, -hh + h * 0.78);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'checkpoint-flag': {
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-hw * 0.3, hh);
        ctx.lineTo(-hw * 0.3, -hh);
        ctx.stroke();

        const wave = Math.sin(this.timeSec * 5) * 3;
        ctx.fillStyle = sp.secondaryColor;
        ctx.globalAlpha = sp.opacity * 0.85;
        ctx.beginPath();
        ctx.moveTo(-hw * 0.3 + 2, -hh + 4);
        ctx.lineTo(hw, -hh + 8 + wave);
        ctx.lineTo(hw * 0.78, -hh + h * 0.34 + wave);
        ctx.lineTo(-hw * 0.3 + 2, -hh + h * 0.36);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, hh * 0.72, Math.min(hw, hh) * 0.45, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      default: {
        ctx.fillStyle = '#161924';
        ctx.strokeStyle = sp.primaryColor;
        ctx.lineWidth = 2;
        ctx.fillRect(-hw, -hh, w, h);
        ctx.strokeRect(-hw, -hh, w, h);
        break;
      }
    }

    ctx.restore();
  }

  private renderWorldGrid(
    ctx: CanvasRenderingContext2D,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    zoom: number
  ): void {
    const step = zoom < 0.55 ? 128 : 64;
    const startX = Math.floor(minX / step) * step;
    const startY = Math.floor(minY / step) * step;

    ctx.save();
    ctx.lineWidth = 1 / zoom;
    ctx.strokeStyle = 'rgba(139, 149, 178, 0.11)';
    ctx.beginPath();
    for (let gx = startX; gx <= maxX; gx += step) {
      ctx.moveTo(gx, minY);
      ctx.lineTo(gx, maxY);
    }
    for (let gy = startY; gy <= maxY; gy += step) {
      ctx.moveTo(minX, gy);
      ctx.lineTo(maxX, gy);
    }
    ctx.stroke();

    // Origin X/Y Axes
    ctx.lineWidth = 1.4 / zoom;
    ctx.strokeStyle = 'rgba(255, 0, 122, 0.35)';
    ctx.beginPath();
    ctx.moveTo(minX, 0);
    ctx.lineTo(maxX, 0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, minY);
    ctx.lineTo(0, maxY);
    ctx.stroke();
    ctx.restore();
  }

  private renderSpatialHashOverlay(ctx: CanvasRenderingContext2D, zoom: number): void {
    const cellSize = this.spatialHash.getCellSize();
    const cells = this.spatialHash.getActiveCells();

    ctx.save();
    ctx.lineWidth = 1.2 / zoom;
    ctx.font = `600 ${Math.round(11 / zoom)}px "JetBrains Mono", monospace`;

    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const wx = c.cx * cellSize;
      const wy = c.cy * cellSize;
      const alpha = Math.min(0.32, 0.07 + c.count * 0.04);

      ctx.fillStyle = `rgba(0, 255, 157, ${alpha.toFixed(2)})`;
      ctx.strokeStyle = 'rgba(0, 255, 157, 0.62)';
      ctx.fillRect(wx, wy, cellSize, cellSize);
      ctx.strokeRect(wx, wy, cellSize, cellSize);

      ctx.fillStyle = '#00FF9D';
      ctx.fillText(`#${c.count}`, wx + 6 / zoom, wy + 15 / zoom);
    }
    ctx.restore();
  }

  private renderCollidersOverlay(
    ctx: CanvasRenderingContext2D,
    entities: GameObject[],
    zoom: number
  ): void {
    ctx.save();
    ctx.lineWidth = 1.4 / zoom;

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.visible || !e.physics.enabled) continue;
      const { x, y, width, height, rotation, scaleX, scaleY } = e.transform;
      const hw = Math.abs(width * scaleX) * 0.5;
      const hh = Math.abs(height * scaleY) * 0.5;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.strokeStyle = e.physics.isSensor
        ? '#FFB800'
        : e.physics.bodyType === 'dynamic'
          ? '#00FF9D'
          : '#00F0FF';

      if (e.physics.collider === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(hw, hh), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
      }
      ctx.restore();

      // Velocity Vector
      if (e.physics.bodyType === 'dynamic' && Math.hypot(e.physics.vx, e.physics.vy) > 8) {
        ctx.strokeStyle = '#FF007A';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + e.physics.vx * 0.14, y + e.physics.vy * 0.14);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private renderLightIconsOverlay(
    ctx: CanvasRenderingContext2D,
    entities: GameObject[],
    selectedId: string | null,
    showAllBounds: boolean,
    zoom: number
  ): void {
    ctx.save();
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.visible || !e.light.enabled) continue;
      const isSel = e.id === selectedId;
      if (!isSel && !showAllBounds) continue;

      ctx.strokeStyle = e.light.color;
      ctx.globalAlpha = isSel ? 0.65 : 0.28;
      ctx.lineWidth = 1.2 / zoom;
      ctx.setLineDash([6 / zoom, 6 / zoom]);
      ctx.beginPath();
      ctx.arc(e.transform.x, e.transform.y, e.light.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  private renderSelectionGizmo(
    ctx: CanvasRenderingContext2D,
    ent: GameObject,
    tool: ViewportTool,
    zoom: number
  ): void {
    const { x, y, width, height, rotation, scaleX, scaleY } = ent.transform;
    const hw = Math.abs(width * scaleX) * 0.5;
    const hh = Math.abs(height * scaleY) * 0.5;
    const inv = 1 / zoom;

    ctx.save();
    ctx.translate(x, y);

    // Rotated selection bounding frame
    ctx.save();
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 1.6 * inv;
    ctx.strokeRect(-hw - 4 * inv, -hh - 4 * inv, (hw + 4 * inv) * 2, (hh + 4 * inv) * 2);

    // Corner scale handles
    const corners: Array<[number, number]> = [
      [-hw - 4 * inv, -hh - 4 * inv],
      [hw + 4 * inv, -hh - 4 * inv],
      [hw + 4 * inv, hh + 4 * inv],
      [-hw - 4 * inv, hh + 4 * inv],
    ];
    const hSize = (tool === 'scale' ? 8 : 5.5) * inv;
    ctx.fillStyle = tool === 'scale' ? '#FFB800' : '#08090D';
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx - hSize * 0.5, cy - hSize * 0.5, hSize, hSize);
      ctx.strokeRect(cx - hSize * 0.5, cy - hSize * 0.5, hSize, hSize);
    }

    // Rotation lollipop handle at top
    if (tool === 'rotate' || tool === 'select') {
      const rotY = -hh - 28 * inv;
      ctx.strokeStyle = '#00F0FF';
      ctx.beginPath();
      ctx.moveTo(0, -hh - 4 * inv);
      ctx.lineTo(0, rotY);
      ctx.stroke();

      ctx.fillStyle = tool === 'rotate' ? '#00F0FF' : '#0F1118';
      ctx.beginPath();
      ctx.arc(0, rotY, 6 * inv, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Axis translation arrows (World-aligned X/Y for intuitive studio dragging!)
    if (tool === 'move' || tool === 'select') {
      const axisLen = 58 * inv;

      // X Axis (Cyber Magenta)
      ctx.strokeStyle = '#FF007A';
      ctx.fillStyle = '#FF007A';
      ctx.lineWidth = 2.4 * inv;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(axisLen, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(axisLen + 8 * inv, 0);
      ctx.lineTo(axisLen - 4 * inv, -5 * inv);
      ctx.lineTo(axisLen - 4 * inv, 5 * inv);
      ctx.closePath();
      ctx.fill();

      // Y Axis (Emerald Green)
      ctx.strokeStyle = '#00FF9D';
      ctx.fillStyle = '#00FF9D';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -axisLen);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -axisLen - 8 * inv);
      ctx.lineTo(-5 * inv, -axisLen + 4 * inv);
      ctx.lineTo(5 * inv, -axisLen + 4 * inv);
      ctx.closePath();
      ctx.fill();

      // Center Free-Drag Planar Square
      ctx.fillStyle = 'rgba(0, 240, 255, 0.32)';
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 1.6 * inv;
      ctx.fillRect(-7 * inv, -7 * inv, 14 * inv, 14 * inv);
      ctx.strokeRect(-7 * inv, -7 * inv, 14 * inv, 14 * inv);
    }

    if (tool === 'rotate') {
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
      ctx.lineWidth = 2 * inv;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(hw, hh) + 22 * inv, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
