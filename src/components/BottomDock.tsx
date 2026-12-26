import React, { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Flame,
  PlusCircle,
  Sparkles,
  Terminal,
  Trash2,
} from 'lucide-react';
import { VFX_LIBRARY, VFXCardItem } from '../engine/presets';
import { EngineLogEntry, EngineTelemetry } from '../engine/types';

interface BottomDockProps {
  telemetry: EngineTelemetry;
  logs: EngineLogEntry[];
  onClearLogs: () => void;
  onTriggerVfxBurst: (card: VFXCardItem) => void;
  onSpawnVfxEmitterNode: (card: VFXCardItem) => void;
}

type DockTab = 'profiler' | 'vfx' | 'console';

export const BottomDock: React.FC<BottomDockProps> = ({
  telemetry,
  logs,
  onClearLogs,
  onTriggerVfxBurst,
  onSpawnVfxEmitterNode,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('profiler');
  const [collapsed, setCollapsed] = useState(false);

  // Build SVG polyline points for rolling 60-frame history
  const buildSparkline = () => {
    const hist = telemetry.frameHistory;
    if (!hist.length) return { line: '', area: '' };
    const w = 340;
    const h = 84;
    const maxMs = 33.3;
    const pts = hist.map((ms, idx) => {
      const x = (idx / Math.max(1, hist.length - 1)) * w;
      const clamped = Math.min(maxMs, Math.max(0.2, ms));
      const y = h - (clamped / maxMs) * (h - 10) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const line = pts.join(' ');
    const area = `0,${h} ${line} ${w},${h}`;
    return { line, area };
  };

  const spark = buildSparkline();
  const poolRatio = Math.min(100, (telemetry.activeParticles / telemetry.pooledCapacity) * 100);

  return (
    <section
      className={`w-full bg-[#0F1118] border-t border-[#222738] flex flex-col shrink-0 transition-all duration-150 ${
        collapsed ? 'h-9' : 'h-[176px]'
      }`}
    >
      {/* Header Bar */}
      <div className="h-9 px-3 bg-[#131620] border-b border-[#222738] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setActiveTab('profiler');
              setCollapsed(false);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              activeTab === 'profiler' && !collapsed
                ? 'bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/35'
                : 'text-[#8B95B2] hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Профайлер & Телеметрия</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('vfx');
              setCollapsed(false);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              activeTab === 'vfx' && !collapsed
                ? 'bg-[#FF007A]/15 text-[#FF007A] border border-[#FF007A]/35'
                : 'text-[#8B95B2] hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Лаборатория VFX Эффектов</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('console');
              setCollapsed(false);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              activeTab === 'console' && !collapsed
                ? 'bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/35'
                : 'text-[#8B95B2] hover:text-white'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Консоль ({logs.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline font-mono-tech text-[10.5px] text-[#8B95B2]">
            Пул Частиц:{' '}
            <b className="text-[#00F0FF]">
              {telemetry.activeParticles} / {telemetry.pooledCapacity}
            </b>{' '}
            &nbsp;|&nbsp; 2D Полигоны Теней:{' '}
            <b className="text-[#FF007A]">{telemetry.shadowPolygons}</b>
          </span>

          <button
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Развернуть панель' : 'Свернуть панель'}
            className="p-1 rounded hover:bg-[#1E2436] text-[#8B95B2] hover:text-white transition cursor-pointer"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Content Area */}
      {!collapsed && (
        <div className="flex-1 min-h-0 overflow-hidden">
          {/* TAB 1: PROFILER */}
          {activeTab === 'profiler' && (
            <div className="h-full px-3 py-2.5 grid grid-cols-12 gap-3 items-center">
              {/* Rolling 60-Frame Sparkline Chart */}
              <div className="col-span-12 md:col-span-5 h-full rounded-xl border border-[#222738] bg-[#08090D] p-2.5 flex flex-col justify-between relative overflow-hidden">
                <div className="flex items-center justify-between text-[11px] z-10">
                  <span className="text-[#8B95B2] font-medium">График времени кадра (60f)</span>
                  <span className="font-mono-tech text-[#00FF9D] font-bold">
                    {telemetry.frameTimeMs.toFixed(2)} мс • {telemetry.fps} FPS
                  </span>
                </div>

                <svg
                  viewBox="0 0 340 84"
                  preserveAspectRatio="none"
                  className="w-full h-[78px] mt-1"
                >
                  <defs>
                    <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00FF9D" stopOpacity="0.42" />
                      <stop offset="100%" stopColor="#00F0FF" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {/* 16.6ms 60FPS Budget Reference Line */}
                  <line
                    x1="0"
                    y1="42"
                    x2="340"
                    y2="42"
                    stroke="#2B334B"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  {spark.area && <polygon points={spark.area} fill="url(#profGrad)" />}
                  {spark.line && (
                    <polyline
                      fill="none"
                      stroke="#00FF9D"
                      strokeWidth="1.8"
                      points={spark.line}
                    />
                  )}
                </svg>
              </div>

              {/* Subsystem Timing Bars */}
              <div className="hidden md:flex md:col-span-4 h-full rounded-xl border border-[#222738] bg-[#141722] p-2.5 flex-col justify-between">
                <div className="text-[11px] font-semibold text-[#C7D0E8]">
                  Бюджет подсистем движка
                </div>
                <div className="space-y-1.5 font-mono-tech text-[10.5px]">
                  {[
                    { label: '2D Рендер + Bloom', ms: telemetry.renderMs, color: '#00F0FF' },
                    { label: 'Raycast Свет & Тени', ms: telemetry.lightingMs, color: '#FF007A' },
                    { label: 'Физика Spatial Hash', ms: telemetry.physicsMs, color: '#00FF9D' },
                    { label: 'SoA Пул Частиц', ms: telemetry.particlesMs, color: '#FFB800' },
                  ].map((row) => {
                    const pct = Math.min(100, Math.max(4, (row.ms / 8) * 100));
                    return (
                      <div key={row.label} className="space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-[#8B95B2]">{row.label}</span>
                          <span style={{ color: row.color }}>{row.ms.toFixed(2)} мс</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#08090D] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-150"
                            style={{ width: `${pct}%`, backgroundColor: row.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Optimization Counters */}
              <div className="hidden md:grid md:col-span-3 h-full grid-cols-2 gap-2">
                <div className="rounded-xl border border-[#222738] bg-[#141722] p-2.5 flex flex-col justify-between">
                  <span className="text-[10px] text-[#8B95B2]">Draw Calls / Батчи</span>
                  <div className="font-mono-tech text-base font-bold text-[#00F0FF]">
                    {telemetry.drawCalls}
                  </div>
                  <span className="font-mono-tech text-[10px] text-[#00FF9D]">
                    +{telemetry.batchedSprites} сгруппир.
                  </span>
                </div>

                <div className="rounded-xl border border-[#222738] bg-[#141722] p-2.5 flex flex-col justify-between">
                  <span className="text-[10px] text-[#8B95B2]">Видимых / Скрыто</span>
                  <div className="font-mono-tech text-base font-bold text-[#00FF9D]">
                    {telemetry.visibleEntities} / {telemetry.totalEntities}
                  </div>
                  <span className="font-mono-tech text-[10px] text-[#8B95B2]">
                    Culled: {telemetry.culledEntities}
                  </span>
                </div>

                <div className="col-span-2 rounded-xl border border-[#222738] bg-[#141722] px-2.5 py-2 flex flex-col justify-between">
                  <div className="flex justify-between font-mono-tech text-[10px]">
                    <span className="text-[#8B95B2]">Заполнение Object Pool</span>
                    <span className="text-[#FF007A]">{poolRatio.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#08090D] overflow-hidden mt-1">
                    <div
                      className="h-full bg-gradient-to-r from-[#00F0FF] to-[#FF007A] transition-all"
                      style={{ width: `${Math.max(2, poolRatio)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VFX LAB */}
          {activeTab === 'vfx' && (
            <div className="h-full px-3 py-2.5 flex items-center gap-2.5 overflow-x-auto">
              {VFX_LIBRARY.map((card) => (
                <div
                  key={card.id}
                  className="min-w-[225px] h-full rounded-xl border border-[#222738] hover:border-[#00F0FF]/60 bg-[#141722] p-3 flex flex-col justify-between transition shrink-0"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#F0F4FF]">{card.name}</span>
                      <span
                        className="w-5 h-2.5 rounded-full"
                        style={{
                          background: `linear-gradient(90deg, ${card.colorStart}, ${card.colorEnd})`,
                        }}
                      />
                    </div>
                    <p className="text-[10.5px] text-[#8B95B2] mt-1 leading-snug">
                      {card.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2">
                    <button
                      onClick={() => onTriggerVfxBurst(card)}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#00F0FF]/16 hover:bg-[#00F0FF]/28 border border-[#00F0FF]/45 text-[11px] font-semibold text-[#00F0FF] transition cursor-pointer"
                    >
                      <Flame className="w-3 h-3" />
                      Залп VFX
                    </button>
                    <button
                      onClick={() => onSpawnVfxEmitterNode(card)}
                      title="Добавить постоянный эмиттер на сцену"
                      className="px-2 py-1.5 rounded-lg bg-[#1D2234] hover:bg-[#272E46] border border-[#2D3550] text-[11px] text-[#F0F4FF] transition cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5 text-[#FF007A]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: ENGINE CONSOLE */}
          {activeTab === 'console' && (
            <div className="h-full flex flex-col">
              <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-1 font-mono-tech text-[11px]">
                {logs.map((entry) => (
                  <div key={entry.id} className="flex items-center gap-2 text-[#C7D0E8]">
                    <span className="text-[#525B76]">[{entry.timestamp}]</span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold ${
                        entry.category === 'OPT'
                          ? 'bg-[#00FF9D]/15 text-[#00FF9D]'
                          : entry.category === 'GFX'
                            ? 'bg-[#FF007A]/15 text-[#FF007A]'
                            : entry.category === 'GAME'
                              ? 'bg-[#FFB800]/15 text-[#FFB800]'
                              : 'bg-[#00F0FF]/15 text-[#00F0FF]'
                      }`}
                    >
                      {entry.category}
                    </span>
                    <span className="truncate">{entry.message}</span>
                  </div>
                ))}
              </div>
              <div className="px-3 py-1 border-t border-[#1D2232] flex justify-end">
                <button
                  onClick={onClearLogs}
                  className="flex items-center gap-1 text-[10.5px] text-[#8B95B2] hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Очистить журнал
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
