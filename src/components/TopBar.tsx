import React from 'react';
import {
  ChevronDown,
  Download,
  FilePlus2,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Sparkles,
  Square,
  StepForward,
} from 'lucide-react';
import { SCENE_PRESETS } from '../engine/presets';
import { SimulationState } from '../engine/types';
import { EngineLogo, LogoTheme } from './EngineLogo';

interface TopBarProps {
  activePresetId: string;
  onSelectPreset: (id: string) => void;
  onNewEmptyScene: () => void;
  simState: SimulationState;
  onPlayToggle: () => void;
  onPauseToggle: () => void;
  onStepFrame: () => void;
  onResetScene: () => void;
  timeScale: number;
  onTimeScaleChange: (scale: number) => void;
  logoTheme: LogoTheme;
  onOpenIconModal: () => void;
  onExportJson: () => void;
  onExportHtml: () => void;
}

const TIME_SCALES = [0.25, 0.5, 1, 2];

export const TopBar: React.FC<TopBarProps> = ({
  activePresetId,
  onSelectPreset,
  onNewEmptyScene,
  simState,
  onPlayToggle,
  onPauseToggle,
  onStepFrame,
  onResetScene,
  timeScale,
  onTimeScaleChange,
  logoTheme,
  onOpenIconModal,
  onExportJson,
  onExportHtml,
}) => {
  const isPlaying = simState === 'playing';
  const isPaused = simState === 'paused';
  const isRunning = simState !== 'stopped';

  return (
    <header className="h-11 w-full bg-[#0F1118] border-b border-[#222738] px-3 flex items-center justify-between gap-2 shrink-0 z-30">
      {/* Left: Brand Emblem + Scene Selector */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={onOpenIconModal}
          title="Открыть фирменную иконку движка VORTEX 2D"
          className="group flex items-center gap-2.5 pr-2.5 py-1 rounded-lg hover:bg-[#161924] transition cursor-pointer"
        >
          <EngineLogo
            size={28}
            theme={logoTheme}
            animated
            idSuffix="topbar"
            className="drop-shadow-[0_0_10px_rgba(0,240,255,0.45)] group-hover:scale-105 transition-transform"
          />
          <div className="flex flex-col text-left leading-none">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[14px] font-bold tracking-wider text-[#F0F4FF]">
                VORTEX<span className="text-[#00F0FF]">2D</span>
              </span>
              <span className="px-1.5 py-0.5 text-[9px] font-mono-tech font-bold rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/35">
                NEON PRO
              </span>
            </div>
            <span className="text-[10px] font-mono-tech text-[#8B95B2] mt-0.5">
              HYPER-CORE v4.8 · Devcooder
            </span>
          </div>
        </button>

        <div className="h-5 w-px bg-[#222738] hidden sm:block" />

        {/* Scene Selector */}
        <div className="relative flex items-center gap-1.5">
          <div className="relative">
            <select
              value={activePresetId}
              onChange={(e) => onSelectPreset(e.target.value)}
              className="appearance-none bg-[#161924] hover:bg-[#1B2030] text-[#F0F4FF] text-xs font-medium pl-2.5 pr-7 py-1.5 rounded-lg border border-[#222738] focus:border-[#00F0FF] outline-none cursor-pointer transition max-w-[230px] truncate"
            >
              {SCENE_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id} className="bg-[#0F1118] text-[#F0F4FF]">
                  {preset.name}
                </option>
              ))}
              {activePresetId === 'custom-empty' && (
                <option value="custom-empty" className="bg-[#0F1118] text-[#F0F4FF]">
                  Чистая Сцена (Песочница)
                </option>
              )}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#8B95B2] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            onClick={onNewEmptyScene}
            title="Создать чистую сцену с нуля"
            className="p-1.5 rounded-lg bg-[#161924] hover:bg-[#1E2436] border border-[#222738] text-[#8B95B2] hover:text-[#00F0FF] transition cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Center: Simulation Transport Pill */}
      <div className="flex items-center gap-1 bg-[#08090D] border border-[#222738] rounded-xl px-1.5 py-1 shadow-inner">
        <button
          onClick={onPlayToggle}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer ${
            isRunning
              ? 'bg-[#FF007A]/20 text-[#FF007A] border border-[#FF007A]/50 shadow-[0_0_12px_rgba(255,0,122,0.3)]'
              : 'bg-[#00F0FF] text-[#08090D] hover:bg-[#5CF6FF] shadow-[0_0_14px_rgba(0,240,255,0.4)]'
          }`}
        >
          {isRunning ? (
            <>
              <Square className="w-3 h-3 fill-current" />
              <span>СТОП</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>ИГРАТЬ</span>
            </>
          )}
        </button>

        <button
          onClick={onPauseToggle}
          disabled={!isRunning}
          title="Пауза симуляции"
          className={`p-1.5 rounded-lg text-xs transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            isPaused
              ? 'bg-[#FFB800]/20 text-[#FFB800] border border-[#FFB800]/50'
              : 'text-[#8B95B2] hover:text-white hover:bg-[#161924]'
          }`}
        >
          <Pause className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onStepFrame}
          disabled={!isPaused}
          title="Шаг на 1 физический кадр вперед (Отладка)"
          className="p-1.5 rounded-lg text-[#8B95B2] hover:text-[#00F0FF] hover:bg-[#161924] transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <StepForward className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onResetScene}
          title="Сбросить сцену к исходному состоянию"
          className="p-1.5 rounded-lg text-[#8B95B2] hover:text-white hover:bg-[#161924] transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-[#222738] mx-0.5 hidden md:block" />

        {/* Time Scale Slow-Mo / Turbo */}
        <div className="hidden md:flex items-center gap-0.5">
          {TIME_SCALES.map((sc) => (
            <button
              key={sc}
              onClick={() => onTimeScaleChange(sc)}
              title={`Скорость времени: ${sc}x`}
              className={`px-1.5 py-0.5 rounded font-mono-tech text-[10px] transition cursor-pointer ${
                timeScale === sc
                  ? 'bg-[#00F0FF]/18 text-[#00F0FF] border border-[#00F0FF]/40'
                  : 'text-[#8B95B2] hover:text-white'
              }`}
            >
              {sc}x
            </button>
          ))}
        </div>

        {isPlaying && (
          <span className="hidden xl:inline-flex items-center gap-1 ml-1.5 px-2 py-0.5 rounded-md bg-[#00FF9D]/12 text-[#00FF9D] font-mono-tech text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00FF9D] animate-ping" />
            LIVE
          </span>
        )}
      </div>

      {/* Right: Icon Studio & Build Export */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenIconModal}
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161924] hover:bg-[#1D2233] border border-[#222738] hover:border-[#FF007A]/60 text-xs text-[#F0F4FF] transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#FF007A]" />
          <span>Иконка</span>
        </button>

        <button
          onClick={onExportJson}
          title="Сохранить проект сцены в JSON"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#161924] hover:bg-[#1D2233] border border-[#222738] text-xs font-mono-tech text-[#8B95B2] hover:text-white transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">JSON</span>
        </button>

        <button
          onClick={onExportHtml}
          title="Экспортировать готовую автономную HTML5-игру"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#00F0FF]/20 to-[#FF007A]/20 hover:from-[#00F0FF]/30 hover:to-[#FF007A]/30 border border-[#00F0FF]/50 text-xs font-semibold text-[#F0F4FF] shadow-[0_0_16px_rgba(0,240,255,0.18)] transition cursor-pointer"
        >
          <Rocket className="w-3.5 h-3.5 text-[#00F0FF]" />
          <span className="hidden sm:inline">Сборка HTML5</span>
        </button>
      </div>
    </header>
  );
};
