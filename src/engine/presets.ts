import {
  GameObject,
  OptimizationSettings,
  ParticlePresetId,
  PostFXSettings,
  ScenePreset,
} from './types';

let uidCounter = 100;
export function nextEntityId(prefix = 'ent'): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export const DEFAULT_POST_FX: PostFXSettings = {
  bloomEnabled: true,
  bloomIntensity: 0.85,
  bloomRadius: 14,
  lightingEnabled: true,
  ambientLight: 0.34,
  shadows2DEnabled: true,
  chromaticAberration: true,
  chromaticOffset: 2.0,
  scanlinesEnabled: true,
  scanlineIntensity: 0.14,
  vignetteEnabled: true,
  vignetteStrength: 0.52,
  synthBackdrop: true,
  parallaxStars: true,
};

export const DEFAULT_OPTIMIZATION: OptimizationSettings = {
  frustumCulling: true,
  spatialHashBroadphase: true,
  spatialCellSize: 128,
  particleObjectPool: true,
  spriteBatching: true,
  halfResLighting: true,
  substepPhysics: 2,
  sleepIdleBodies: true,
  showSpatialGridOverlay: false,
  showColliderOverlay: false,
  showLightBoundsOverlay: false,
};

export type PrefabKind =
  | 'player'
  | 'platform'
  | 'crate'
  | 'light'
  | 'emitter'
  | 'drone'
  | 'crystal'
  | 'jumppad'
  | 'portal'
  | 'hazard'
  // --- Новые префабы ---
  | 'stairs'
  | 'ladder'
  | 'moving'
  | 'slime'
  | 'chaser'
  | 'turret'
  | 'pulseSpikes'
  | 'crusher'
  | 'checkpoint';

export interface PrefabMeta {
  kind: PrefabKind;
  label: string;
  shortDesc: string;
  accent: string;
}

export const PREFAB_CATALOG: PrefabMeta[] = [
  { kind: 'player', label: 'Кибер-Игрок', shortDesc: 'Управление WASD + Рывок', accent: '#00F0FF' },
  { kind: 'platform', label: 'Неон-Платформа', shortDesc: 'Статика + 2D Тень', accent: '#38BDF8' },
  { kind: 'crate', label: 'Физ. Куб', shortDesc: 'Динамическое тело', accent: '#FF007A' },
  { kind: 'light', label: '2D Источник Света', shortDesc: 'Raycast-тени + цвет', accent: '#FFB800' },
  { kind: 'emitter', label: 'Эмиттер Частиц', shortDesc: 'Zero-GC генератор VFX', accent: '#A855F7' },
  { kind: 'drone', label: 'Дрон-Патруль ИИ', shortDesc: 'ИИ патрулирования', accent: '#FF3366' },
  { kind: 'crystal', label: 'Энерго-Кристалл', shortDesc: 'Бонус + всплеск', accent: '#00FF9D' },
  { kind: 'jumppad', label: 'Импульс-Батут', shortDesc: 'Вертикальный буст', accent: '#00F0FF' },
  { kind: 'portal', label: 'Врата Бездны', shortDesc: 'Вихрь частиц + телепорт', accent: '#C084FC' },
  { kind: 'hazard', label: 'Лазер-Ловушка', shortDesc: 'Опасный триггер', accent: '#FF2E54' },
  { kind: 'stairs', label: 'Неон-Лестница', shortDesc: 'Ступени + наклонная рампа', accent: '#38BDF8' },
  { kind: 'ladder', label: 'Штурмовая Лестница', shortDesc: 'Лазание по W / S', accent: '#00FF9D' },
  { kind: 'moving', label: 'Движ. Платформа', shortDesc: 'Кинематика + перевозка', accent: '#00F0FF' },
  { kind: 'slime', label: 'Слайм-Монстр', shortDesc: 'Прыгающий ИИ-враг', accent: '#00FF9D' },
  { kind: 'chaser', label: 'Монстр-Охотник', shortDesc: 'Преследует игрока', accent: '#FF3366' },
  { kind: 'turret', label: 'Лазерная Турель', shortDesc: 'Наводится и стреляет', accent: '#FFB800' },
  { kind: 'pulseSpikes', label: 'Пульс-Шипы', shortDesc: 'Ловушка с интервалом', accent: '#FF2E54' },
  { kind: 'crusher', label: 'Пресс-Ловушка', shortDesc: 'Движущийся блок-удар', accent: '#FF007A' },
  { kind: 'checkpoint', label: 'Чекпоинт', shortDesc: 'Точка возрождения', accent: '#00F0FF' },
];

export interface VFXCardItem {
  id: ParticlePresetId;
  name: string;
  subtitle: string;
  colorStart: string;
  colorEnd: string;
  burstCount: number;
}

export const VFX_LIBRARY: VFXCardItem[] = [
  {
    id: 'supernova-burst',
    name: 'Сверхновая Призма',
    subtitle: 'Радиальный неоновый взрыв (Additive)',
    colorStart: '#00F0FF',
    colorEnd: '#FF007A',
    burstCount: 72,
  },
  {
    id: 'cyber-fire',
    name: 'Кибер-Плазма',
    subtitle: 'Восходящий поток пламени реактора',
    colorStart: '#FF007A',
    colorEnd: '#FFB800',
    burstCount: 56,
  },
  {
    id: 'void-portal',
    name: 'Квантовый Вихрь',
    subtitle: 'Орбитальная сингулярность частиц',
    colorStart: '#A855F7',
    colorEnd: '#00F0FF',
    burstCount: 64,
  },
  {
    id: 'matrix-glint',
    name: 'Изумрудный Импульс',
    subtitle: 'Каскад энергетических осколков',
    colorStart: '#00FF9D',
    colorEnd: '#00F0FF',
    burstCount: 58,
  },
  {
    id: 'plasma-sparks',
    name: 'Дуговой Разряд',
    subtitle: 'Высокоскоростные баллистические искры',
    colorStart: '#38BDF8',
    colorEnd: '#FF007A',
    burstCount: 54,
  },
];

function createBaseObject(partial: Partial<GameObject> & { name: string }): GameObject {
  return {
    id: partial.id ?? nextEntityId(),
    name: partial.name,
    tag: partial.tag ?? 'prop',
    layer: partial.layer ?? 'world',
    visible: partial.visible ?? true,
    locked: partial.locked ?? false,
    transform: {
      x: 0,
      y: 0,
      width: 64,
      height: 64,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      ...partial.transform,
    },
    sprite: {
      enabled: true,
      shape: 'crate-phys',
      primaryColor: '#00F0FF',
      secondaryColor: '#FF007A',
      glowIntensity: 1.0,
      opacity: 1,
      wireframe: false,
      ...partial.sprite,
    },
    physics: {
      enabled: false,
      bodyType: 'static',
      collider: 'box',
      mass: 1,
      vx: 0,
      vy: 0,
      angularVelocity: 0,
      gravityScale: 1,
      restitution: 0.25,
      friction: 0.4,
      isSensor: false,
      ...partial.physics,
    },
    light: {
      enabled: false,
      color: '#00F0FF',
      radius: 260,
      intensity: 1.0,
      castShadows: true,
      flicker: 0,
      ...partial.light,
    },
    emitter: {
      enabled: false,
      preset: 'plasma-sparks',
      rate: 28,
      speed: 120,
      spread: 140,
      angle: -90,
      size: 4,
      life: 0.65,
      gravity: 80,
      colorStart: '#00F0FF',
      colorEnd: '#FF007A',
      additive: true,
      ...partial.emitter,
    },
    behavior: {
      type: 'none',
      speed: 260,
      jumpForce: 540,
      range: 180,
      ...partial.behavior,
    },
  };
}

export function createPrefabEntity(kind: PrefabKind, x = 0, y = 0): GameObject {
  switch (kind) {
    case 'player':
      return createBaseObject({
        name: 'Кибер-Герой V4',
        tag: 'player',
        layer: 'world',
        transform: { x, y, width: 42, height: 52, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'cyber-player',
          primaryColor: '#00F0FF',
          secondaryColor: '#FF007A',
          glowIntensity: 1.35,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'dynamic',
          collider: 'box',
          mass: 1.2,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 1,
          restitution: 0.05,
          friction: 0.65,
          isSensor: false,
        },
        light: {
          enabled: true,
          color: '#00F0FF',
          radius: 310,
          intensity: 0.95,
          castShadows: true,
          flicker: 0.04,
        },
        emitter: {
          enabled: true,
          preset: 'thruster-trail',
          rate: 22,
          speed: 45,
          spread: 70,
          angle: 90,
          size: 3.5,
          life: 0.35,
          gravity: -20,
          colorStart: '#00F0FF',
          colorEnd: '#FF007A',
          additive: true,
        },
        behavior: {
          type: 'platformer-player',
          speed: 310,
          jumpForce: 580,
          range: 200,
        },
      });

    case 'platform':
      return createBaseObject({
        name: 'Неон-Платформа',
        tag: 'platform',
        transform: { x, y, width: 240, height: 28, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'neon-platform',
          primaryColor: '#00F0FF',
          secondaryColor: '#1E293B',
          glowIntensity: 0.9,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'static',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.15,
          friction: 0.7,
          isSensor: false,
        },
      });

    case 'crate':
      return createBaseObject({
        name: 'Энерго-Куб (Физика)',
        tag: 'prop',
        transform: { x, y, width: 44, height: 44, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'crate-phys',
          primaryColor: '#FF007A',
          secondaryColor: '#00F0FF',
          glowIntensity: 1.0,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'dynamic',
          collider: 'box',
          mass: 1.0,
          vx: (Math.random() - 0.5) * 60,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 1,
          restitution: 0.58,
          friction: 0.35,
          isSensor: false,
        },
      });

    case 'light':
      return createBaseObject({
        name: '2D Светильник (Raycast)',
        tag: 'light',
        layer: 'vfx',
        transform: { x, y, width: 28, height: 28, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'orb-core',
          primaryColor: '#FFB800',
          secondaryColor: '#FF007A',
          glowIntensity: 1.5,
          opacity: 0.95,
          wireframe: false,
        },
        light: {
          enabled: true,
          color: '#FFB800',
          radius: 420,
          intensity: 1.25,
          castShadows: true,
          flicker: 0.12,
        },
      });

    case 'emitter':
      return createBaseObject({
        name: 'Генератор Частиц VFX',
        tag: 'emitter',
        layer: 'vfx',
        transform: { x, y, width: 32, height: 32, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'orb-core',
          primaryColor: '#A855F7',
          secondaryColor: '#00F0FF',
          glowIntensity: 1.2,
          opacity: 0.9,
          wireframe: false,
        },
        emitter: {
          enabled: true,
          preset: 'cyber-fire',
          rate: 55,
          speed: 135,
          spread: 55,
          angle: -90,
          size: 4.5,
          life: 0.75,
          gravity: -90,
          colorStart: '#FF007A',
          colorEnd: '#00F0FF',
          additive: true,
        },
      });

    case 'drone':
      return createBaseObject({
        name: 'Дрон-Охотник ИИ',
        tag: 'enemy',
        transform: { x, y, width: 48, height: 36, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'drone-enemy',
          primaryColor: '#FF007A',
          secondaryColor: '#FFB800',
          glowIntensity: 1.2,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'kinematic',
          collider: 'box',
          mass: 2,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.8,
          friction: 0.2,
          isSensor: false,
        },
        light: {
          enabled: true,
          color: '#FF007A',
          radius: 210,
          intensity: 0.85,
          castShadows: false,
          flicker: 0.15,
        },
        behavior: {
          type: 'patrol-ai',
          speed: 145,
          jumpForce: 0,
          range: 190,
          originX: x,
          originY: y,
        },
      });

    case 'crystal':
      return createBaseObject({
        name: 'Квантовый Кристалл',
        tag: 'collectible',
        transform: { x, y, width: 30, height: 38, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'crystal-gem',
          primaryColor: '#00FF9D',
          secondaryColor: '#00F0FF',
          glowIntensity: 1.4,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'kinematic',
          collider: 'circle',
          mass: 1,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0,
          friction: 0,
          isSensor: true,
        },
        light: {
          enabled: true,
          color: '#00FF9D',
          radius: 140,
          intensity: 0.65,
          castShadows: false,
          flicker: 0.05,
        },
        behavior: {
          type: 'collectible-gem',
          speed: 2.8,
          jumpForce: 0,
          range: 10,
          originX: x,
          originY: y,
        },
      });

    case 'jumppad':
      return createBaseObject({
        name: 'Импульсный Батут',
        tag: 'prop',
        transform: { x, y, width: 84, height: 20, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'thruster-pad',
          primaryColor: '#00FF9D',
          secondaryColor: '#00F0FF',
          glowIntensity: 1.3,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'static',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 1.1,
          friction: 0.2,
          isSensor: false,
        },
        emitter: {
          enabled: true,
          preset: 'matrix-glint',
          rate: 18,
          speed: 75,
          spread: 45,
          angle: -90,
          size: 3,
          life: 0.45,
          gravity: -40,
          colorStart: '#00FF9D',
          colorEnd: '#00F0FF',
          additive: true,
        },
        behavior: {
          type: 'jump-pad',
          speed: 0,
          jumpForce: 820,
          range: 0,
        },
      });

    case 'portal':
      return createBaseObject({
        name: 'Врата Сингулярности',
        tag: 'portal',
        layer: 'vfx',
        transform: { x, y, width: 68, height: 88, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'portal-gate',
          primaryColor: '#A855F7',
          secondaryColor: '#00F0FF',
          glowIntensity: 1.5,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'static',
          collider: 'circle',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0,
          friction: 0,
          isSensor: true,
        },
        light: {
          enabled: true,
          color: '#A855F7',
          radius: 280,
          intensity: 1.1,
          castShadows: false,
          flicker: 0.18,
        },
        emitter: {
          enabled: true,
          preset: 'void-portal',
          rate: 42,
          speed: 85,
          spread: 360,
          angle: 0,
          size: 3.8,
          life: 0.65,
          gravity: 0,
          colorStart: '#A855F7',
          colorEnd: '#00F0FF',
          additive: true,
        },
        behavior: {
          type: 'portal-teleporter',
          speed: 65,
          jumpForce: 0,
          range: 0,
        },
      });

    case 'hazard':
      return createBaseObject({
        name: 'Плазменная Пила / Шипы',
        tag: 'hazard',
        transform: { x, y, width: 96, height: 26, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'spike-hazard',
          primaryColor: '#FF007A',
          secondaryColor: '#FFB800',
          glowIntensity: 1.3,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'static',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.4,
          friction: 0.5,
          isSensor: false,
        },
      });

    // ========== НОВЫЕ ПРЕФАБЫ ==========

    case 'stairs': {
      // Наклонная рампа-лестница: коллайдер - повёрнутый статический бокс,
      // спрайт рисует ступени вдоль этой же диагонали.
      return createBaseObject({
        name: 'Неон-Лестница (Ступени)',
        tag: 'platform',
        transform: { x, y, width: 240, height: 26, rotation: -26, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'stairs',
          primaryColor: '#38BDF8',
          secondaryColor: '#111625',
          glowIntensity: 1.0,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'static',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.05,
          friction: 0.75,
          isSensor: false,
        },
      });
    }

    case 'ladder': {
      // Вертикальная лестница: сенсор, игрок цепляется за неё при W/S.
      return createBaseObject({
        name: 'Штурмовая Лестница',
        tag: 'prop',
        transform: { x, y, width: 38, height: 200, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'ladder',
          primaryColor: '#00FF9D',
          secondaryColor: '#00F0FF',
          glowIntensity: 1.1,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'static',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0,
          friction: 0,
          isSensor: true,
        },
        behavior: {
          type: 'ladder-climb',
          speed: 190,
          jumpForce: 0,
          range: 0,
        },
      });
    }

    case 'moving': {
      return createBaseObject({
        name: 'Движущаяся Платформа',
        tag: 'platform',
        transform: { x, y, width: 170, height: 26, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'neon-platform',
          primaryColor: '#00F0FF',
          secondaryColor: '#A855F7',
          glowIntensity: 1.15,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'kinematic',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.1,
          friction: 0.8,
          isSensor: false,
        },
        behavior: {
          type: 'moving-platform',
          speed: 95,
          jumpForce: 0,
          range: 150,
          originX: x,
          originY: y,
        },
      });
    }

    case 'slime': {
      return createBaseObject({
        name: 'Слайм-Монстр',
        tag: 'enemy',
        transform: { x, y, width: 46, height: 38, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'slime-monster',
          primaryColor: '#00FF9D',
          secondaryColor: '#FF007A',
          glowIntensity: 1.15,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'kinematic',
          collider: 'box',
          mass: 1.5,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.6,
          friction: 0.3,
          isSensor: false,
        },
        behavior: {
          type: 'hopper-ai',
          speed: 130,
          jumpForce: 0,
          range: 70,
          originX: x,
          originY: y,
        },
      });
    }

    case 'chaser': {
      return createBaseObject({
        name: 'Монстр-Охотник',
        tag: 'enemy',
        transform: { x, y, width: 50, height: 44, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'beast-monster',
          primaryColor: '#FF3366',
          secondaryColor: '#FFB800',
          glowIntensity: 1.3,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'kinematic',
          collider: 'box',
          mass: 2.5,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.3,
          friction: 0.2,
          isSensor: false,
        },
        light: {
          enabled: true,
          color: '#FF3366',
          radius: 160,
          intensity: 0.6,
          castShadows: false,
          flicker: 0.2,
        },
        behavior: {
          type: 'chase-ai',
          speed: 110,
          jumpForce: 0,
          range: 260,
          originX: x,
          originY: y,
        },
      });
    }

    case 'turret': {
      return createBaseObject({
        name: 'Лазерная Турель',
        tag: 'enemy',
        transform: { x, y, width: 44, height: 44, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'laser-turret',
          primaryColor: '#FFB800',
          secondaryColor: '#FF2E54',
          glowIntensity: 1.25,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'static',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.2,
          friction: 0.5,
          isSensor: false,
        },
        behavior: {
          type: 'turret-ai',
          speed: 1.1, // выстрелов в секунду
          jumpForce: 0,
          range: 340, // дальность наведения
        },
      });
    }

    case 'pulseSpikes': {
      return createBaseObject({
        name: 'Пульсирующие Шипы',
        tag: 'hazard',
        transform: { x, y, width: 104, height: 26, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'trap-spikes',
          primaryColor: '#FF2E54',
          secondaryColor: '#FFB800',
          glowIntensity: 1.3,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'static',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.35,
          friction: 0.5,
          isSensor: false,
        },
        behavior: {
          type: 'pulse-trap',
          speed: 1.1, // активна первые 1.1 сек из цикла
          jumpForce: 0,
          range: 2.2, // полный цикл в секундах
        },
      });
    }

    case 'crusher': {
      return createBaseObject({
        name: 'Пресс-Ловушка',
        tag: 'hazard',
        transform: { x, y, width: 96, height: 52, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'crusher-trap',
          primaryColor: '#FF007A',
          secondaryColor: '#FFB800',
          glowIntensity: 1.2,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'kinematic',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0.2,
          friction: 0.4,
          isSensor: false,
        },
        behavior: {
          type: 'crusher-trap',
          speed: 1.8, // частота ходов
          jumpForce: 0,
          range: 105, // амплитуда в пикселях
          originX: x,
          originY: y,
        },
      });
    }

    case 'checkpoint': {
      return createBaseObject({
        name: 'Точка Сохранения (Чекпоинт)',
        tag: 'prop',
        transform: { x, y, width: 36, height: 72, rotation: 0, scaleX: 1, scaleY: 1 },
        sprite: {
          enabled: true,
          shape: 'checkpoint-flag',
          primaryColor: '#00F0FF',
          secondaryColor: '#00FF9D',
          glowIntensity: 1.35,
          opacity: 1,
          wireframe: false,
        },
        physics: {
          enabled: true,
          bodyType: 'static',
          collider: 'box',
          mass: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
          gravityScale: 0,
          restitution: 0,
          friction: 0,
          isSensor: true,
        },
        light: {
          enabled: true,
          color: '#00F0FF',
          radius: 170,
          intensity: 0.75,
          castShadows: false,
          flicker: 0.06,
        },
        behavior: {
          type: 'checkpoint',
          speed: 0,
          jumpForce: 0,
          range: 0,
        },
      });
    }
  }
}

export const SCENE_PRESETS: ScenePreset[] = [
  {
    id: 'cyber-platformer',
    name: 'Кибер-Платформер: Неон Сити',
    subtitle: 'Герой, Raycast 2D тени, ИИ-дроны, батуты и кристаллы',
    badge: 'ИГРАБЕЛЬНО',
    gravityY: 1280,
    camera: { x: 40, y: -40, zoom: 0.92, followPlayer: true },
    postFX: {
      ambientLight: 0.34,
      shadows2DEnabled: true,
      bloomIntensity: 0.9,
      synthBackdrop: true,
    },
    buildEntities: () => {
      const list: GameObject[] = [];

      // Main Arena Ground
      const ground = createPrefabEntity('platform', 0, 230);
      ground.name = 'Главная Магистраль (Пол)';
      ground.transform.width = 1280;
      ground.transform.height = 42;
      list.push(ground);

      // Left & Right Boundary Walls
      const leftWall = createPrefabEntity('platform', -630, 10);
      leftWall.name = 'Западный Барьер';
      leftWall.transform.width = 32;
      leftWall.transform.height = 480;
      list.push(leftWall);

      const rightWall = createPrefabEntity('platform', 630, 10);
      rightWall.name = 'Восточный Барьер';
      rightWall.transform.width = 32;
      rightWall.transform.height = 480;
      list.push(rightWall);

      // Elevated Neon Platforms (cast dramatic 2D shadows!)
      const p1 = createPrefabEntity('platform', -270, 85);
      p1.name = 'Платформа Сектор-А';
      p1.transform.width = 230;
      list.push(p1);

      const p2 = createPrefabEntity('platform', 85, 15);
      p2.name = 'Центральный Мост';
      p2.transform.width = 250;
      p2.sprite.primaryColor = '#FF007A';
      list.push(p2);

      const p3 = createPrefabEntity('platform', 390, -85);
      p3.name = 'Верхний Терминал';
      p3.transform.width = 230;
      p3.sprite.primaryColor = '#00FF9D';
      list.push(p3);

      const p4 = createPrefabEntity('platform', -150, -145);
      p4.name = 'Небесный Док';
      p4.transform.width = 220;
      list.push(p4);

      // Raycast Shadow Streetlights
      const mainLight = createPrefabEntity('light', -80, -240);
      mainLight.name = 'Зенитный Прожектор (Raycast Тени)';
      mainLight.light.color = '#00F0FF';
      mainLight.light.radius = 640;
      mainLight.light.intensity = 1.25;
      list.push(mainLight);

      const magentaBeacon = createPrefabEntity('light', 320, 60);
      magentaBeacon.name = 'Неоновый Маяк Magenta';
      magentaBeacon.sprite.primaryColor = '#FF007A';
      magentaBeacon.light.color = '#FF007A';
      magentaBeacon.light.radius = 480;
      magentaBeacon.light.intensity = 1.15;
      list.push(magentaBeacon);

      // Jump Pad
      const pad = createPrefabEntity('jumppad', -460, 198);
      list.push(pad);

      // Physics Crates
      const crate1 = createPrefabEntity('crate', 40, -35);
      const crate2 = createPrefabEntity('crate', 92, -35);
      const crate3 = createPrefabEntity('crate', 66, -82);
      list.push(crate1, crate2, crate3);

      // Patrol Drone AI
      const drone = createPrefabEntity('drone', 120, -65);
      list.push(drone);

      // Collectibles
      const crystalCoords: Array<[number, number]> = [
        [-310, 35],
        [-230, 35],
        [-150, -195],
        [360, -140],
        [430, -140],
      ];
      crystalCoords.forEach(([cx, cy], idx) => {
        const gem = createPrefabEntity('crystal', cx, cy);
        gem.name = `Кристалл Ядра #${idx + 1}`;
        list.push(gem);
      });

      // Portal Gate & Cyber Fire Emitter
      const portal = createPrefabEntity('portal', 465, -152);
      list.push(portal);

      const plasmaVent = createPrefabEntity('emitter', -540, 195);
      plasmaVent.name = 'Плазменная Вентиляция';
      list.push(plasmaVent);

      // Hazard
      const spikes = createPrefabEntity('hazard', 220, 196);
      list.push(spikes);

      // ===== Новые объекты: лестницы, монстры, ловушки =====
      const stairs = createPrefabEntity('stairs', -435, 150);
      stairs.name = 'Лестница на Сектор-А';
      list.push(stairs);

      const ladder = createPrefabEntity('ladder', -205, -45);
      ladder.name = 'Штурмовая Лестница к Доку';
      list.push(ladder);

      const moving = createPrefabEntity('moving', 270, 60);
      moving.name = 'Транзитная Платформа';
      list.push(moving);

      const slime = createPrefabEntity('slime', -55, 175);
      list.push(slime);

      const chaser = createPrefabEntity('chaser', 340, 165);
      list.push(chaser);

      const turret = createPrefabEntity('turret', 555, -95);
      list.push(turret);

      const pulseSpikes = createPrefabEntity('pulseSpikes', -105, 196);
      list.push(pulseSpikes);

      const crusher = createPrefabEntity('crusher', 300, -20);
      list.push(crusher);

      const checkpoint = createPrefabEntity('checkpoint', -520, 165);
      list.push(checkpoint);

      // Playable Hero (last so easy to spot & top priority)
      const hero = createPrefabEntity('player', -270, 15);
      list.push(hero);

      return list;
    },
  },

  {
    id: 'shadow-lab',
    name: 'Лаборатория 2D-Теней и VFX',
    subtitle: 'Динамическое смешивание света, экструзия теней и вихри частиц',
    badge: 'ГРАФИКА PRO',
    gravityY: 0,
    camera: { x: 0, y: 0, zoom: 0.95, followPlayer: false },
    postFX: {
      ambientLight: 0.12,
      shadows2DEnabled: true,
      bloomIntensity: 1.15,
      chromaticAberration: true,
      synthBackdrop: false,
    },
    buildEntities: () => {
      const list: GameObject[] = [];

      // Ring of shadow-casting geometric monoliths
      const count = 8;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count;
        const r = 185;
        const block = createPrefabEntity('platform', Math.cos(ang) * r, Math.sin(ang) * r);
        block.name = `Монолит-Окклюдер #${i + 1}`;
        block.transform.width = 76;
        block.transform.height = 28;
        block.transform.rotation = (ang * 180) / Math.PI + 90;
        block.sprite.primaryColor = i % 2 === 0 ? '#00F0FF' : '#FF007A';
        block.behavior = {
          type: 'rotator',
          speed: i % 2 === 0 ? 28 : -28,
          jumpForce: 0,
          range: 0,
        };
        list.push(block);
      }

      // Orbiting Neon Lights casting intersecting multi-colored shadows!
      const colors = [
        { name: 'Орбитальный Свет Cyan', hex: '#00F0FF', phase: 0, radius: 110, speed: 1.15 },
        { name: 'Орбитальный Свет Magenta', hex: '#FF007A', phase: 2.09, radius: 110, speed: 1.15 },
        { name: 'Орбитальный Свет Emerald', hex: '#00FF9D', phase: 4.18, radius: 110, speed: 1.15 },
      ];

      colors.forEach((cfg) => {
        const l = createPrefabEntity('light', Math.cos(cfg.phase) * cfg.radius, Math.sin(cfg.phase) * cfg.radius);
        l.name = cfg.name;
        l.sprite.primaryColor = cfg.hex;
        l.light.color = cfg.hex;
        l.light.radius = 580;
        l.light.intensity = 1.35;
        l.light.castShadows = true;
        l.light.flicker = 0.04;
        l.behavior = {
          type: 'orbit-light',
          speed: cfg.speed,
          jumpForce: 0,
          range: cfg.radius,
          originX: 0,
          originY: 0,
          phase: cfg.phase,
        };
        list.push(l);
      });

      // Central Singularity Emitter
      const centerVortex = createPrefabEntity('portal', 0, 0);
      centerVortex.name = 'Ядро Сингулярности';
      list.push(centerVortex);

      return list;
    },
  },

  {
    id: 'stress-physics',
    name: 'Стресс-Тест: 110+ Физических Тел',
    subtitle: 'Бенчмарк Spatial Hash сетки, Frustum Culling и Object Pool',
    badge: 'ОПТИМИЗАЦИЯ',
    gravityY: 980,
    camera: { x: 0, y: 0, zoom: 0.78, followPlayer: false },
    postFX: {
      ambientLight: 0.48,
      shadows2DEnabled: false,
      bloomIntensity: 0.75,
      synthBackdrop: true,
    },
    buildEntities: () => {
      const list: GameObject[] = [];

      // Funnel & Arena Walls
      const floor = createPrefabEntity('platform', 0, 320);
      floor.name = 'Дно Реактора';
      floor.transform.width = 1300;
      floor.transform.height = 44;
      list.push(floor);

      const wallL = createPrefabEntity('platform', -630, 0);
      wallL.name = 'Левая Стена Камеры';
      wallL.transform.width = 40;
      wallL.transform.height = 680;
      list.push(wallL);

      const wallR = createPrefabEntity('platform', 630, 0);
      wallR.name = 'Правая Стена Камеры';
      wallR.transform.width = 40;
      wallR.transform.height = 680;
      list.push(wallR);

      // Angled Deflectors
      const rampL = createPrefabEntity('platform', -280, 70);
      rampL.name = 'Дефлектор А';
      rampL.transform.width = 300;
      rampL.transform.rotation = 20;
      list.push(rampL);

      const rampR = createPrefabEntity('platform', 280, 70);
      rampR.name = 'Дефлектор Б';
      rampR.transform.width = 300;
      rampR.transform.rotation = -20;
      rampR.sprite.primaryColor = '#FF007A';
      list.push(rampR);

      // Twin Jump Boosters at bottom to keep chaos lively!
      const pad1 = createPrefabEntity('jumppad', -160, 286);
      pad1.transform.width = 160;
      const pad2 = createPrefabEntity('jumppad', 160, 286);
      pad2.transform.width = 160;
      list.push(pad1, pad2);

      // Light
      const coreLight = createPrefabEntity('light', 0, -120);
      coreLight.light.color = '#00F0FF';
      coreLight.light.radius = 850;
      coreLight.light.castShadows = false;
      list.push(coreLight);

      // 100 Dynamic Neon Physics Bodies!
      const palette = ['#00F0FF', '#FF007A', '#00FF9D', '#FFB800', '#A855F7'];
      for (let i = 0; i < 100; i++) {
        const col = i % 10;
        const row = Math.floor(i / 10);
        const bx = -270 + col * 60 + (row % 2) * 14;
        const by = -320 + row * 34;
        const body = createPrefabEntity('crate', bx, by);
        const isCircle = i % 2 === 0;
        body.name = isCircle ? `Плазма-Сфера #${i + 1}` : `Неон-Призма #${i + 1}`;
        body.transform.width = 26 + (i % 3) * 5;
        body.transform.height = body.transform.width;
        body.sprite.shape = isCircle ? 'orb-core' : 'crate-phys';
        body.sprite.primaryColor = palette[i % palette.length];
        body.physics.collider = isCircle ? 'circle' : 'box';
        body.physics.restitution = 0.78;
        body.physics.friction = 0.12;
        body.physics.vx = (Math.random() - 0.5) * 160;
        list.push(body);
      }

      return list;
    },
  },

  {
    id: 'space-arena',
    name: 'Векторный Космос: Zero-G Арена',
    subtitle: 'Невесомость, реактивный корабль WASD и энергетические ядра',
    badge: 'АРКАДА 2D',
    gravityY: 0,
    camera: { x: 0, y: 0, zoom: 0.9, followPlayer: true },
    postFX: {
      ambientLight: 0.28,
      shadows2DEnabled: true,
      bloomIntensity: 1.05,
      parallaxStars: true,
      synthBackdrop: false,
    },
    buildEntities: () => {
      const list: GameObject[] = [];

      // Arena Forcefield Bounds
      const topB = createPrefabEntity('platform', 0, -340);
      topB.transform.width = 1100;
      topB.name = 'Северный Силовой Щит';
      const botB = createPrefabEntity('platform', 0, 340);
      botB.transform.width = 1100;
      botB.name = 'Южный Силовой Щит';
      const leftB = createPrefabEntity('platform', -540, 0);
      leftB.transform.width = 28;
      leftB.transform.height = 700;
      leftB.name = 'Западный Силовой Щит';
      const rightB = createPrefabEntity('platform', 540, 0);
      rightB.transform.width = 28;
      rightB.transform.height = 700;
      rightB.name = 'Восточный Силовой Щит';
      list.push(topB, botB, leftB, rightB);

      // Space Ship Player
      const ship = createPrefabEntity('player', 0, 120);
      ship.name = 'Перехватчик VORTEX-X';
      ship.physics.gravityScale = 0;
      ship.physics.friction = 0.08;
      ship.physics.restitution = 0.65;
      ship.behavior.type = 'spaceship-player';
      ship.behavior.speed = 460;
      list.push(ship);

      // Rotating Turret Obstacles & Crystals
      const positions: Array<[number, number]> = [
        [-220, -110],
        [220, -110],
        [0, -140],
      ];
      positions.forEach(([px, py], i) => {
        const core = createPrefabEntity('platform', px, py);
        core.name = `Орбитальная Станция #${i + 1}`;
        core.transform.width = 110;
        core.transform.height = 28;
        core.sprite.primaryColor = '#FF007A';
        core.behavior = { type: 'rotator', speed: i % 2 === 0 ? 42 : -42, jumpForce: 0, range: 0 };
        list.push(core);
      });

      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        const gem = createPrefabEntity('crystal', Math.cos(ang) * 320, Math.sin(ang) * 200);
        list.push(gem);
      }

      const sunLight = createPrefabEntity('light', 0, -20);
      sunLight.name = 'Нейтронная Звезда';
      sunLight.light.color = '#00F0FF';
      sunLight.light.radius = 740;
      sunLight.light.intensity = 1.2;
      list.push(sunLight);

      return list;
    },
  },

  {
    id: 'neon-dungeon',
    name: 'Неон-Подземелье: Монстры и Ловушки',
    subtitle: 'Лестницы, лазание, чекпоинты, охотники, пресс и импульс-шипы',
    badge: 'NEW // ГЕЙМПЛЕЙ',
    gravityY: 1280,
    camera: { x: 0, y: -30, zoom: 0.88, followPlayer: true },
    postFX: {
      ambientLight: 0.22,
      shadows2DEnabled: true,
      bloomIntensity: 1.0,
      synthBackdrop: false,
    },
    buildEntities: () => {
      const list: GameObject[] = [];

      // floor & walls
      const floor = createPrefabEntity('platform', 0, 240);
      floor.name = 'Пол Подземелья';
      floor.transform.width = 1300;
      floor.transform.height = 40;
      list.push(floor);

      const wallL = createPrefabEntity('platform', -640, 0);
      wallL.transform.width = 32;
      wallL.transform.height = 560;
      const wallR = createPrefabEntity('platform', 640, 0);
      wallR.transform.width = 32;
      wallR.transform.height = 560;
      list.push(wallL, wallR);

      // tiers connected by stairs and ladder
      const tier1 = createPrefabEntity('platform', -360, 70);
      tier1.transform.width = 240;
      tier1.name = 'Ярус I';
      const tier2 = createPrefabEntity('platform', 210, -90);
      tier2.transform.width = 280;
      tier2.sprite.primaryColor = '#FF007A';
      tier2.name = 'Ярус II (Турель)';
      list.push(tier1, tier2);

      const stairs = createPrefabEntity('stairs', -500, 155);
      stairs.name = 'Лестница на Ярус I';
      list.push(stairs);

      const ladder = createPrefabEntity('ladder', -245, -35);
      ladder.name = 'Лестница к Верхнему Ярусу';
      ladder.transform.height = 220;
      list.push(ladder);

      const upper = createPrefabEntity('platform', -235, -155);
      upper.transform.width = 200;
      upper.sprite.primaryColor = '#00FF9D';
      upper.name = 'Верхний Балкон';
      list.push(upper);

      // moving platform bridge
      const bridge = createPrefabEntity('moving', 40, 40);
      bridge.behavior.range = 130;
      bridge.behavior.originX = 40;
      bridge.name = 'Парящий Мост';
      list.push(bridge);

      // monsters
      const slime1 = createPrefabEntity('slime', -120, 205);
      const slime2 = createPrefabEntity('slime', 180, 205);
      const chaser = createPrefabEntity('chaser', 460, 195);
      const turret = createPrefabEntity('turret', 285, -120);
      list.push(slime1, slime2, chaser, turret);

      // traps
      const spikes = createPrefabEntity('pulseSpikes', 40, 216);
      const crusher = createPrefabEntity('crusher', 430, 40);
      const permSpikes = createPrefabEntity('hazard', -280, 216);
      permSpikes.transform.width = 80;
      list.push(spikes, crusher, permSpikes);

      // checkpoints, crystals, lights, portal
      const cp = createPrefabEntity('checkpoint', -570, 175);
      list.push(cp);

      const gemCoords: Array<[number, number]> = [
        [-360, 30],
        [-235, -195],
        [210, -130],
        [555, 175],
      ];
      gemCoords.forEach(([gx, gy]) => list.push(createPrefabEntity('crystal', gx, gy)));

      const lamp1 = createPrefabEntity('light', -250, -180);
      lamp1.light.color = '#00FF9D';
      lamp1.light.radius = 520;
      const lamp2 = createPrefabEntity('light', 320, 20);
      lamp2.light.color = '#FF007A';
      lamp2.light.radius = 460;
      list.push(lamp1, lamp2);

      const portal = createPrefabEntity('portal', 555, -35);
      list.push(portal);

      const hero = createPrefabEntity('player', -540, 165);
      list.push(hero);

      return list;
    },
  },
];
