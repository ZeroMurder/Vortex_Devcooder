export type EntityTag =
  | 'player'
  | 'platform'
  | 'enemy'
  | 'light'
  | 'emitter'
  | 'collectible'
  | 'portal'
  | 'prop'
  | 'hazard';

export type RenderLayer = 'background' | 'world' | 'vfx' | 'foreground';

export type SpriteShape =
  | 'cyber-player'
  | 'neon-platform'
  | 'drone-enemy'
  | 'crystal-gem'
  | 'portal-gate'
  | 'laser-turret'
  | 'crate-phys'
  | 'orb-core'
  | 'spike-hazard'
  | 'thruster-pad'
  // --- Новые геометрии спрайтов ---
  | 'stairs'
  | 'ladder'
  | 'slime-monster'
  | 'beast-monster'
  | 'trap-spikes'
  | 'crusher-trap'
  | 'checkpoint-flag';

export type BodyType = 'static' | 'dynamic' | 'kinematic';
export type ColliderShape = 'box' | 'circle';

export type ParticlePresetId =
  | 'plasma-sparks'
  | 'cyber-fire'
  | 'void-portal'
  | 'neon-rain'
  | 'thruster-trail'
  | 'supernova-burst'
  | 'matrix-glint';

export type BehaviorType =
  | 'none'
  | 'platformer-player'
  | 'spaceship-player'
  | 'patrol-ai'
  | 'sine-hover'
  | 'rotator'
  | 'collectible-gem'
  | 'jump-pad'
  | 'portal-teleporter'
  | 'orbit-light'
  // --- Новые скрипты поведения ---
  | 'ladder-climb'
  | 'moving-platform'
  | 'hopper-ai'
  | 'chase-ai'
  | 'turret-ai'
  | 'pulse-trap'
  | 'crusher-trap'
  | 'checkpoint';

export interface Transform2D {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  scaleX: number;
  scaleY: number;
}

export interface Sprite2D {
  enabled: boolean;
  shape: SpriteShape;
  primaryColor: string;
  secondaryColor: string;
  glowIntensity: number; // 0..2
  opacity: number; // 0..1
  wireframe: boolean;
}

export interface Physics2D {
  enabled: boolean;
  bodyType: BodyType;
  collider: ColliderShape;
  mass: number;
  vx: number;
  vy: number;
  angularVelocity: number;
  gravityScale: number;
  restitution: number; // 0..1.2
  friction: number; // 0..1
  isSensor: boolean;
  grounded?: boolean;
  onLadder?: boolean;
}

export interface Light2D {
  enabled: boolean;
  color: string;
  radius: number;
  intensity: number; // 0..2
  castShadows: boolean;
  flicker: number; // 0..1
}

export interface ParticleEmitter2D {
  enabled: boolean;
  preset: ParticlePresetId;
  rate: number; // particles per second
  speed: number;
  spread: number; // degrees 0..360
  angle: number; // base direction degrees
  size: number;
  life: number; // seconds
  gravity: number;
  colorStart: string;
  colorEnd: string;
  additive: boolean;
}

export interface Behavior2D {
  type: BehaviorType;
  speed: number;
  jumpForce: number;
  range: number;
  originX?: number;
  originY?: number;
  phase?: number;
}

export interface GameObject {
  id: string;
  name: string;
  tag: EntityTag;
  layer: RenderLayer;
  visible: boolean;
  locked: boolean;
  transform: Transform2D;
  sprite: Sprite2D;
  physics: Physics2D;
  light: Light2D;
  emitter: ParticleEmitter2D;
  behavior: Behavior2D;
}

export interface PostFXSettings {
  bloomEnabled: boolean;
  bloomIntensity: number; // 0..2
  bloomRadius: number; // 4..32
  lightingEnabled: boolean;
  ambientLight: number; // 0.05..1.0 (lower = darker neon mood)
  shadows2DEnabled: boolean;
  chromaticAberration: boolean;
  chromaticOffset: number; // 0..6 px
  scanlinesEnabled: boolean;
  scanlineIntensity: number; // 0..0.5
  vignetteEnabled: boolean;
  vignetteStrength: number; // 0..0.9
  synthBackdrop: boolean;
  parallaxStars: boolean;
}

export interface OptimizationSettings {
  frustumCulling: boolean;
  spatialHashBroadphase: boolean;
  spatialCellSize: number;
  particleObjectPool: boolean;
  spriteBatching: boolean;
  halfResLighting: boolean;
  substepPhysics: number; // 1..4
  sleepIdleBodies: boolean;
  showSpatialGridOverlay: boolean;
  showColliderOverlay: boolean;
  showLightBoundsOverlay: boolean;
}

export interface EngineTelemetry {
  fps: number;
  frameTimeMs: number;
  physicsMs: number;
  renderMs: number;
  lightingMs: number;
  particlesMs: number;
  totalEntities: number;
  visibleEntities: number;
  culledEntities: number;
  drawCalls: number;
  batchedSprites: number;
  activeParticles: number;
  pooledCapacity: number;
  broadphasePairs: number;
  narrowphaseChecks: number;
  activeSpatialCells: number;
  shadowPolygons: number;
  frameHistory: number[]; // last 60 frame times in ms
  score: number;
  crystalsCollected: number;
}

export type ViewportTool = 'select' | 'move' | 'rotate' | 'scale' | 'pan' | 'brush';

export type SimulationState = 'stopped' | 'playing' | 'paused';

export interface Camera2D {
  x: number; // world center X
  y: number; // world center Y
  zoom: number; // 0.25 .. 3.0
  followPlayer: boolean;
}

export interface EngineLogEntry {
  id: string;
  timestamp: string;
  category: 'CORE' | 'OPT' | 'GFX' | 'PHYS' | 'GAME';
  message: string;
  level: 'info' | 'success' | 'warn';
}

export interface ScenePreset {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  gravityY: number;
  camera: Camera2D;
  postFX: Partial<PostFXSettings>;
  buildEntities: () => GameObject[];
}
