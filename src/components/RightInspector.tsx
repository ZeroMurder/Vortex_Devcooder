import React, { useState } from 'react';
import {
  Cpu,
  Flame,
  Gauge,
  Layers,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Vibrate,
  Zap,
} from 'lucide-react';
import {
  BehaviorType,
  BodyType,
  EngineTelemetry,
  GameObject,
  OptimizationSettings,
  PostFXSettings,
  RenderLayer,
  SpriteShape,
} from '../engine/types';

interface RightInspectorProps {
  selectedEntity: GameObject | null;
  onMutateEntity: (id: string, mutator: (ent: GameObject) => void) => void;
  gravityY: number;
  onGravityChange: (g: number) => void;
  followPlayer: boolean;
  onToggleFollowPlayer: () => void;
  postFX: PostFXSettings;
  onPostFXChange: (patch: Partial<PostFXSettings>) => void;
  opt: OptimizationSettings;
  onOptChange: (patch: Partial<OptimizationSettings>) => void;
  telemetry: EngineTelemetry;
  onTriggerShake: () => void;
  onSpawnStressBatch: (count: number) => void;
  onClearDynamicProps: () => void;
  onClearParticles: () => void;
}

const NEON_SWATCHES = ['#00F0FF', '#FF007A', '#00FF9D', '#FFB800', '#A855F7', '#38BDF8'];

type InspectorTab = 'entity' | 'postfx' | 'optim';

export const RightInspector: React.FC<RightInspectorProps> = ({
  selectedEntity,
  onMutateEntity,
  gravityY,
  onGravityChange,
  followPlayer,
  onToggleFollowPlayer,
  postFX,
  onPostFXChange,
  opt,
  onOptChange,
  telemetry,
  onTriggerShake,
  onSpawnStressBatch,
  onClearDynamicProps,
  onClearParticles,
}) => {
  const [tab, setTab] = useState<InspectorTab>('entity');

  const updateSelected = (fn: (e: GameObject) => void) => {
    if (!selectedEntity) return;
    onMutateEntity(selectedEntity.id, fn);
  };

  return (
    <aside className="w-[324px] bg-[#0F1118] border-l border-[#222738] flex flex-col shrink-0 h-full select-none">
      {/* Top 3-Tab Strip */}
      <div className="grid grid-cols-3 border-b border-[#222738] bg-[#131620] p-1 gap-1 shrink-0">
        <button
          onClick={() => setTab('entity')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
            tab === 'entity'
              ? 'bg-[#00F0FF]/16 text-[#00F0FF] border border-[#00F0FF]/40'
              : 'text-[#8B95B2] hover:text-white'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Инспектор</span>
        </button>

        <button
          onClick={() => setTab('postfx')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
            tab === 'postfx'
              ? 'bg-[#FF007A]/16 text-[#FF007A] border border-[#FF007A]/40'
              : 'text-[#8B95B2] hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Графика FX</span>
        </button>

        <button
          onClick={() => setTab('optim')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
            tab === 'optim'
              ? 'bg-[#00FF9D]/16 text-[#00FF9D] border border-[#00FF9D]/40'
              : 'text-[#8B95B2] hover:text-white'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>Оптимиз.</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {/* ================= TAB 1: ENTITY INSPECTOR ================= */}
        {tab === 'entity' && (
          <>
            {!selectedEntity ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-3.5 text-center">
                  <Layers className="w-6 h-6 text-[#00F0FF] mx-auto mb-2 opacity-80" />
                  <div className="text-xs font-semibold text-[#F0F4FF]">Объект не выбран</div>
                  <p className="text-[11px] text-[#8B95B2] mt-1">
                    Кликните по любому объекту на 2D-сцене или в списке иерархии слева для настройки
                    компонентов.
                  </p>
                </div>

                {/* Global World Physics Card */}
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#00F0FF]">
                    Параметры Мира Сцены
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#8B95B2]">Гравитация Y</span>
                      <span className="font-mono-tech text-[#00F0FF]">{gravityY} px/s²</span>
                    </div>
                    <input
                      type="range"
                      min={-600}
                      max={2200}
                      step={20}
                      value={gravityY}
                      onChange={(e) => onGravityChange(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <label className="flex items-center justify-between text-xs cursor-pointer pt-1">
                    <span className="text-[#C7D0E8]">Слежение камеры за Игроком</span>
                    <input
                      type="checkbox"
                      checked={followPlayer}
                      onChange={onToggleFollowPlayer}
                      className="accent-[#00F0FF] w-4 h-4 cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <>
                {/* Entity Name & Layer */}
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={selectedEntity.name}
                      onChange={(e) =>
                        updateSelected((ent) => {
                          ent.name = e.target.value;
                        })
                      }
                      className="flex-1 bg-[#08090D] border border-[#222738] focus:border-[#00F0FF] rounded-lg px-2.5 py-1 text-xs font-semibold text-white outline-none"
                    />
                    <span className="px-2 py-0.5 rounded bg-[#00F0FF]/14 text-[#00F0FF] font-mono-tech text-[10px] uppercase">
                      {selectedEntity.tag}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 items-center text-xs">
                    <span className="text-[#8B95B2]">Слой рендера</span>
                    <select
                      value={selectedEntity.layer}
                      onChange={(e) =>
                        updateSelected((ent) => {
                          ent.layer = e.target.value as RenderLayer;
                        })
                      }
                      className="bg-[#08090D] border border-[#222738] rounded-lg px-2 py-1 text-xs text-white outline-none"
                    >
                      <option value="background">Background</option>
                      <option value="world">World (Основной)</option>
                      <option value="vfx">VFX (Эффекты)</option>
                      <option value="foreground">Foreground</option>
                    </select>
                  </div>
                </div>

                {/* Transform 2D */}
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#00F0FF]">
                    Transform 2D
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['X', 'x'],
                        ['Y', 'y'],
                        ['Ширина', 'width'],
                        ['Высота', 'height'],
                        ['Угол °', 'rotation'],
                      ] as const
                    ).map(([label, key]) => (
                      <label
                        key={key}
                        className="flex items-center justify-between bg-[#08090D] border border-[#222738] rounded-lg px-2 py-1 text-xs"
                      >
                        <span className="text-[#8B95B2] text-[11px]">{label}</span>
                        <input
                          type="number"
                          value={Math.round(selectedEntity.transform[key])}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            updateSelected((ent) => {
                              ent.transform[key] =
                                key === 'width' || key === 'height' ? Math.max(8, val) : val;
                            });
                          }}
                          className="w-16 text-right bg-transparent font-mono-tech text-xs text-[#F0F4FF] outline-none"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Neon Sprite & Material */}
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#00F0FF]">
                      Неоновый 2D-Спрайт
                    </span>
                    <input
                      type="checkbox"
                      checked={selectedEntity.sprite.enabled}
                      onChange={(e) =>
                        updateSelected((ent) => {
                          ent.sprite.enabled = e.target.checked;
                        })
                      }
                      className="accent-[#00F0FF] cursor-pointer"
                    />
                  </div>

                  {selectedEntity.sprite.enabled && (
                    <>
                      <div className="grid grid-cols-2 gap-2 items-center text-xs">
                        <span className="text-[#8B95B2]">Геометрия</span>
                        <select
                          value={selectedEntity.sprite.shape}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.sprite.shape = e.target.value as SpriteShape;
                            })
                          }
                          className="bg-[#08090D] border border-[#222738] rounded-lg px-2 py-1 text-xs text-white outline-none"
                        >
                          <option value="cyber-player">Кибер-Герой</option>
                          <option value="neon-platform">Неон-Платформа</option>
                          <option value="crate-phys">Энерго-Куб</option>
                          <option value="drone-enemy">Дрон-Охотник</option>
                          <option value="crystal-gem">Кристалл</option>
                          <option value="portal-gate">Портал Бездны</option>
                          <option value="orb-core">Плазма-Сфера</option>
                          <option value="thruster-pad">Импульс-Батут</option>
                          <option value="spike-hazard">Плазма-Шипы</option>
                          <option value="laser-turret">Лазерная Турель</option>
                          <option value="stairs">Лестница-Ступени</option>
                          <option value="ladder">Штурмовая Лестница</option>
                          <option value="slime-monster">Слайм-Монстр</option>
                          <option value="beast-monster">Монстр-Охотник</option>
                          <option value="trap-spikes">Пульс-Шипы</option>
                          <option value="crusher-trap">Пресс-Ловушка</option>
                          <option value="checkpoint-flag">Чекпоинт</option>
                        </select>
                      </div>

                      {/* Quick Neon Swatches + Color Picker */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#8B95B2]">Основной Неон</span>
                          <div className="flex items-center gap-1">
                            {NEON_SWATCHES.map((hex) => (
                              <button
                                key={hex}
                                onClick={() =>
                                  updateSelected((ent) => {
                                    ent.sprite.primaryColor = hex;
                                    if (ent.light.enabled) ent.light.color = hex;
                                  })
                                }
                                className="w-4 h-4 rounded-full border border-white/25 cursor-pointer"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                            <input
                              type="color"
                              value={selectedEntity.sprite.primaryColor}
                              onChange={(e) =>
                                updateSelected((ent) => {
                                  ent.sprite.primaryColor = e.target.value;
                                })
                              }
                              className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#8B95B2]">Сила свечения (Glow)</span>
                          <span className="font-mono-tech text-[#00F0FF]">
                            {selectedEntity.sprite.glowIntensity.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={2}
                          step={0.05}
                          value={selectedEntity.sprite.glowIntensity}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.sprite.glowIntensity = Number(e.target.value);
                            })
                          }
                          className="w-full studio-slider"
                        />
                      </div>

                      <label className="flex items-center justify-between text-xs cursor-pointer">
                        <span className="text-[#8B95B2]">Каркасный режим (Wireframe)</span>
                        <input
                          type="checkbox"
                          checked={selectedEntity.sprite.wireframe}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.sprite.wireframe = e.target.checked;
                            })
                          }
                          className="accent-[#00F0FF] cursor-pointer"
                        />
                      </label>
                    </>
                  )}
                </div>

                {/* Physics 2D Component */}
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#00FF9D]">
                      Физика RigidBody 2D
                    </span>
                    <input
                      type="checkbox"
                      checked={selectedEntity.physics.enabled}
                      onChange={(e) =>
                        updateSelected((ent) => {
                          ent.physics.enabled = e.target.checked;
                        })
                      }
                      className="accent-[#00FF9D] cursor-pointer"
                    />
                  </div>

                  {selectedEntity.physics.enabled && (
                    <>
                      <div className="grid grid-cols-2 gap-2 items-center text-xs">
                        <span className="text-[#8B95B2]">Тип тела</span>
                        <select
                          value={selectedEntity.physics.bodyType}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.physics.bodyType = e.target.value as BodyType;
                            })
                          }
                          className="bg-[#08090D] border border-[#222738] rounded-lg px-2 py-1 text-xs text-white outline-none"
                        >
                          <option value="dynamic">Dynamic (Физика)</option>
                          <option value="static">Static (Твёрдый)</option>
                          <option value="kinematic">Kinematic (Скрипт)</option>
                        </select>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#8B95B2]">Упругость (Отскок)</span>
                          <span className="font-mono-tech text-[#00FF9D]">
                            {selectedEntity.physics.restitution.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1.1}
                          step={0.05}
                          value={selectedEntity.physics.restitution}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.physics.restitution = Number(e.target.value);
                            })
                          }
                          className="w-full studio-slider studio-slider-emerald"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#8B95B2]">Множитель гравитации</span>
                          <span className="font-mono-tech text-[#00FF9D]">
                            {selectedEntity.physics.gravityScale.toFixed(1)}x
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-1}
                          max={2.5}
                          step={0.1}
                          value={selectedEntity.physics.gravityScale}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.physics.gravityScale = Number(e.target.value);
                            })
                          }
                          className="w-full studio-slider studio-slider-emerald"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Dynamic Light 2D */}
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Sun className="w-3.5 h-3.5 text-[#FFB800]" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFB800]">
                        2D Освещение & Тени
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedEntity.light.enabled}
                      onChange={(e) =>
                        updateSelected((ent) => {
                          ent.light.enabled = e.target.checked;
                        })
                      }
                      className="accent-[#FFB800] cursor-pointer"
                    />
                  </div>

                  {selectedEntity.light.enabled && (
                    <>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#8B95B2]">Цвет лучей</span>
                        <input
                          type="color"
                          value={selectedEntity.light.color}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.light.color = e.target.value;
                            })
                          }
                          className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#8B95B2]">Радиус света</span>
                          <span className="font-mono-tech text-[#FFB800]">
                            {Math.round(selectedEntity.light.radius)} px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={60}
                          max={900}
                          step={10}
                          value={selectedEntity.light.radius}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.light.radius = Number(e.target.value);
                            })
                          }
                          className="w-full studio-slider"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#8B95B2]">Яркость</span>
                          <span className="font-mono-tech text-[#FFB800]">
                            {selectedEntity.light.intensity.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.1}
                          max={1.8}
                          step={0.05}
                          value={selectedEntity.light.intensity}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.light.intensity = Number(e.target.value);
                            })
                          }
                          className="w-full studio-slider"
                        />
                      </div>

                      <label className="flex items-center justify-between text-xs cursor-pointer">
                        <span className="text-[#C7D0E8]">Raycast 2D Тени от преград</span>
                        <input
                          type="checkbox"
                          checked={selectedEntity.light.castShadows}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.light.castShadows = e.target.checked;
                            })
                          }
                          className="accent-[#FFB800] cursor-pointer"
                        />
                      </label>
                    </>
                  )}
                </div>

                {/* Particle Emitter 2D */}
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-[#FF007A]" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF007A]">
                        Эмиттер Частиц VFX
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedEntity.emitter.enabled}
                      onChange={(e) =>
                        updateSelected((ent) => {
                          ent.emitter.enabled = e.target.checked;
                        })
                      }
                      className="accent-[#FF007A] cursor-pointer"
                    />
                  </div>

                  {selectedEntity.emitter.enabled && (
                    <>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#8B95B2]">Поток (частиц/сек)</span>
                          <span className="font-mono-tech text-[#FF007A]">
                            {selectedEntity.emitter.rate}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={2}
                          max={180}
                          step={2}
                          value={selectedEntity.emitter.rate}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.emitter.rate = Number(e.target.value);
                            })
                          }
                          className="w-full studio-slider studio-slider-magenta"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#8B95B2]">Скорость разлёта</span>
                          <span className="font-mono-tech text-[#FF007A]">
                            {selectedEntity.emitter.speed}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={420}
                          step={5}
                          value={selectedEntity.emitter.speed}
                          onChange={(e) =>
                            updateSelected((ent) => {
                              ent.emitter.speed = Number(e.target.value);
                            })
                          }
                          className="w-full studio-slider studio-slider-magenta"
                        />
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#8B95B2]">Градиент VFX</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={selectedEntity.emitter.colorStart}
                            onChange={(e) =>
                              updateSelected((ent) => {
                                ent.emitter.colorStart = e.target.value;
                              })
                            }
                            className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                          />
                          <span className="text-[#525B76]">→</span>
                          <input
                            type="color"
                            value={selectedEntity.emitter.colorEnd}
                            onChange={(e) =>
                              updateSelected((ent) => {
                                ent.emitter.colorEnd = e.target.value;
                              })
                            }
                            className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Gameplay Logic / Behavior */}
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#C084FC]">
                    Скрипт Поведения (ИИ / Контроллер)
                  </div>
                  <select
                    value={selectedEntity.behavior.type}
                    onChange={(e) =>
                      updateSelected((ent) => {
                        ent.behavior.type = e.target.value as BehaviorType;
                      })
                    }
                    className="w-full bg-[#08090D] border border-[#222738] rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                  >
                    <option value="none">Нет скрипта</option>
                    <option value="platformer-player">Контроллер Платформера (WASD)</option>
                    <option value="spaceship-player">Корабль Невесомости (WASD)</option>
                    <option value="patrol-ai">ИИ Патрулирования</option>
                    <option value="sine-hover">Синусоидальная Левитация</option>
                    <option value="rotator">Постоянное Вращение</option>
                    <option value="collectible-gem">Собираемый Кристалл</option>
                    <option value="jump-pad">Импульсный Батут</option>
                    <option value="orbit-light">Орбитальное Движение</option>
                    <option value="ladder-climb">Лазание по Лестнице</option>
                    <option value="moving-platform">Движущаяся Платформа</option>
                    <option value="hopper-ai">ИИ Прыгающего Монстра</option>
                    <option value="chase-ai">ИИ Преследования</option>
                    <option value="turret-ai">Лазерная Турель</option>
                    <option value="pulse-trap">Пульсирующая Ловушка</option>
                    <option value="crusher-trap">Пресс-Ловушка</option>
                    <option value="checkpoint">Чекпоинт (Сохранение)</option>
                  </select>
                </div>
              </>
            )}
          </>
        )}

        {/* ================= TAB 2: POST-PROCESSING & SHADERS ================= */}
        {tab === 'postfx' && (
          <div className="space-y-3">
            {/* Neon HDR Bloom */}
            <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#00F0FF]">
                  HDR Neon Bloom (Свечение)
                </span>
                <input
                  type="checkbox"
                  checked={postFX.bloomEnabled}
                  onChange={(e) => onPostFXChange({ bloomEnabled: e.target.checked })}
                  className="accent-[#00F0FF] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#8B95B2]">Интенсивность Bloom</span>
                  <span className="font-mono-tech text-[#00F0FF]">
                    {postFX.bloomIntensity.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.8}
                  step={0.05}
                  value={postFX.bloomIntensity}
                  onChange={(e) => onPostFXChange({ bloomIntensity: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#8B95B2]">Радиус ореола</span>
                  <span className="font-mono-tech text-[#00F0FF]">{postFX.bloomRadius} px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={32}
                  step={2}
                  value={postFX.bloomRadius}
                  onChange={(e) => onPostFXChange({ bloomRadius: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
            </div>

            {/* Global 2D Lighting & Raycast Shadows */}
            <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF007A]">
                  Пайплайн 2D Света и Теней
                </span>
                <input
                  type="checkbox"
                  checked={postFX.lightingEnabled}
                  onChange={(e) => onPostFXChange({ lightingEnabled: e.target.checked })}
                  className="accent-[#FF007A] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#8B95B2]">Фоновая освещённость</span>
                  <span className="font-mono-tech text-[#FF007A]">
                    {Math.round(postFX.ambientLight * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.03}
                  value={postFX.ambientLight}
                  onChange={(e) => onPostFXChange({ ambientLight: Number(e.target.value) })}
                  className="w-full studio-slider studio-slider-magenta"
                />
              </div>

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span className="text-[#C7D0E8]">Динамическая экструзия 2D-теней</span>
                <input
                  type="checkbox"
                  checked={postFX.shadows2DEnabled}
                  onChange={(e) => onPostFXChange({ shadows2DEnabled: e.target.checked })}
                  className="accent-[#FF007A] cursor-pointer"
                />
              </label>
            </div>

            {/* Cyber Shaders: Chromatic, Scanlines, Vignette, Synth Grid */}
            <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#00FF9D]">
                Шейдеры Кибер-Студии
              </div>

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span className="text-[#C7D0E8]">Хроматическая аберрация (RGB)</span>
                <input
                  type="checkbox"
                  checked={postFX.chromaticAberration}
                  onChange={(e) => onPostFXChange({ chromaticAberration: e.target.checked })}
                  className="accent-[#00FF9D] cursor-pointer"
                />
              </label>

              {postFX.chromaticAberration && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8B95B2]">Сдвиг спектра</span>
                    <span className="font-mono-tech text-[#00FF9D]">
                      {postFX.chromaticOffset.toFixed(1)} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={6}
                    step={0.5}
                    value={postFX.chromaticOffset}
                    onChange={(e) => onPostFXChange({ chromaticOffset: Number(e.target.value) })}
                    className="w-full studio-slider studio-slider-emerald"
                  />
                </div>
              )}

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span className="text-[#C7D0E8]">CRT Сканлайны монитора</span>
                <input
                  type="checkbox"
                  checked={postFX.scanlinesEnabled}
                  onChange={(e) => onPostFXChange({ scanlinesEnabled: e.target.checked })}
                  className="accent-[#00FF9D] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span className="text-[#C7D0E8]">Кинематографическая виньетка</span>
                <input
                  type="checkbox"
                  checked={postFX.vignetteEnabled}
                  onChange={(e) => onPostFXChange({ vignetteEnabled: e.target.checked })}
                  className="accent-[#00FF9D] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span className="text-[#C7D0E8]">Синтвейв-горизонт перспективы</span>
                <input
                  type="checkbox"
                  checked={postFX.synthBackdrop}
                  onChange={(e) => onPostFXChange({ synthBackdrop: e.target.checked })}
                  className="accent-[#00FF9D] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span className="text-[#C7D0E8]">Параллакс-звёзды глубины</span>
                <input
                  type="checkbox"
                  checked={postFX.parallaxStars}
                  onChange={(e) => onPostFXChange({ parallaxStars: e.target.checked })}
                  className="accent-[#00FF9D] cursor-pointer"
                />
              </label>

              <button
                onClick={onTriggerShake}
                className="w-full mt-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-[#1C2133] hover:bg-[#242B42] border border-[#2E3652] text-xs font-semibold text-[#00F0FF] transition cursor-pointer"
              >
                <Vibrate className="w-3.5 h-3.5" />
                Тест Ударной Тряски Камеры
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 3: HYPER-CORE OPTIMIZATION ================= */}
        {tab === 'optim' && (
          <div className="space-y-3">
            {/* Live Optimization Score Banner */}
            <div className="rounded-xl border border-[#00FF9D]/35 bg-[#00FF9D]/8 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-[#00FF9D]" />
                  <span className="text-xs font-bold text-[#00FF9D]">HYPER-OPT ЯДРО АКТИВНО</span>
                </div>
                <span className="font-mono-tech text-xs font-bold text-white">
                  {telemetry.fps} FPS
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono-tech text-[10.5px]">
                <div className="bg-[#08090D]/80 rounded px-2 py-1 text-[#8B95B2]">
                  GC Аллокации: <b className="text-[#00FF9D]">0 B/кадр</b>
                </div>
                <div className="bg-[#08090D]/80 rounded px-2 py-1 text-[#8B95B2]">
                  Отсечено: <b className="text-[#00F0FF]">{telemetry.culledEntities} узл.</b>
                </div>
                <div className="bg-[#08090D]/80 rounded px-2 py-1 text-[#8B95B2]">
                  Батчинг: <b className="text-[#00FF9D]">+{telemetry.batchedSprites} спр.</b>
                </div>
                <div className="bg-[#08090D]/80 rounded px-2 py-1 text-[#8B95B2]">
                  Ячейки: <b className="text-[#FFB800]">{telemetry.activeSpatialCells}</b>
                </div>
              </div>
            </div>

            {/* Optimization Switches */}
            <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#00FF9D]">
                Подсистемы Оптимизации Рендера и Физики
              </div>

              <label className="flex items-start justify-between gap-2 text-xs cursor-pointer">
                <div>
                  <div className="font-medium text-[#F0F4FF]">Camera Frustum Culling</div>
                  <div className="text-[10px] text-[#8B95B2]">
                    Мгновенно отсекает объекты и частицы за границей экрана
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={opt.frustumCulling}
                  onChange={(e) => onOptChange({ frustumCulling: e.target.checked })}
                  className="accent-[#00FF9D] mt-0.5 cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-2 text-xs cursor-pointer">
                <div>
                  <div className="font-medium text-[#F0F4FF]">Spatial Hash Grid O(1)</div>
                  <div className="text-[10px] text-[#8B95B2]">
                    Пространственное хеширование вместо O(N²) проверок ({telemetry.broadphasePairs}{' '}
                    пар)
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={opt.spatialHashBroadphase}
                  onChange={(e) => onOptChange({ spatialHashBroadphase: e.target.checked })}
                  className="accent-[#00FF9D] mt-0.5 cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-2 text-xs cursor-pointer">
                <div>
                  <div className="font-medium text-[#F0F4FF]">Zero-GC Пул Частиц (Float32Array)</div>
                  <div className="text-[10px] text-[#8B95B2]">
                    Предвыделенный буфер на 4500 частиц без пауз сборщика мусора
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={opt.particleObjectPool}
                  onChange={(e) => onOptChange({ particleObjectPool: e.target.checked })}
                  className="accent-[#00FF9D] mt-0.5 cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-2 text-xs cursor-pointer">
                <div>
                  <div className="font-medium text-[#F0F4FF]">Сортировка и Батчинг Спрайтов</div>
                  <div className="text-[10px] text-[#8B95B2]">
                    Группирует отрисовку по слоям и материалам
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={opt.spriteBatching}
                  onChange={(e) => onOptChange({ spriteBatching: e.target.checked })}
                  className="accent-[#00FF9D] mt-0.5 cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-2 text-xs cursor-pointer">
                <div>
                  <div className="font-medium text-[#F0F4FF]">Half-Res Карта Света (0.5x)</div>
                  <div className="text-[10px] text-[#8B95B2]">
                    Снижает нагрузку на тени на 75% с мягкой фильтрацией
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={opt.halfResLighting}
                  onChange={(e) => onOptChange({ halfResLighting: e.target.checked })}
                  className="accent-[#00FF9D] mt-0.5 cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-2 text-xs cursor-pointer">
                <div>
                  <div className="font-medium text-[#00FF9D]">Показать Spatial Hash Сетку</div>
                  <div className="text-[10px] text-[#8B95B2]">
                    Подсветка активных ячеек оптимизации прямо во вьюпорте
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={opt.showSpatialGridOverlay}
                  onChange={(e) => onOptChange({ showSpatialGridOverlay: e.target.checked })}
                  className="accent-[#00FF9D] mt-0.5 cursor-pointer"
                />
              </label>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#8B95B2]">Подшаги физики (Sub-Steps)</span>
                  <span className="font-mono-tech text-[#00FF9D]">{opt.substepPhysics}x</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={4}
                  step={1}
                  value={opt.substepPhysics}
                  onChange={(e) => onOptChange({ substepPhysics: Number(e.target.value) })}
                  className="w-full studio-slider studio-slider-emerald"
                />
              </div>
            </div>

            {/* Stress-Test Benchmark Actions */}
            <div className="rounded-xl border border-[#222738] bg-[#141722] p-3 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFB800]">
                Бенчмарк Нагрузки (Стресс-Тест)
              </div>

              <button
                onClick={() => onSpawnStressBatch(40)}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#00FF9D]/16 hover:bg-[#00FF9D]/26 border border-[#00FF9D]/45 text-xs font-semibold text-[#00FF9D] transition cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                +40 Физических Неон-Тел
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onClearDynamicProps}
                  className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#1A1F2E] hover:bg-[#23293D] border border-[#2B324A] text-[11px] text-[#C7D0E8] transition cursor-pointer"
                >
                  <Trash2 className="w-3 h-3 text-[#FF007A]" />
                  Сброс кубов
                </button>
                <button
                  onClick={onClearParticles}
                  className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#1A1F2E] hover:bg-[#23293D] border border-[#2B324A] text-[11px] text-[#C7D0E8] transition cursor-pointer"
                >
                  <Flame className="w-3 h-3 text-[#00F0FF]" />
                  Очистить пул
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
