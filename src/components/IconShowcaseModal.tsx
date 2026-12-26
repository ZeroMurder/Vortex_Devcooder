import React from 'react';
import { Check, Download, Sparkles, X } from 'lucide-react';
import { buildLogoSvgMarkup, EngineLogo, LogoTheme } from './EngineLogo';

interface IconShowcaseModalProps {
  open: boolean;
  onClose: () => void;
  activeTheme: LogoTheme;
  onSelectTheme: (theme: LogoTheme) => void;
}

const THEMES: Array<{ id: LogoTheme; title: string; desc: string; swatch: string }> = [
  {
    id: 'cyber-neon',
    title: 'Кибер-Неон PRO',
    desc: 'Фирменный Electric Cyan + Cyber Magenta + Изумрудное ядро',
    swatch: 'linear-gradient(135deg, #00F0FF, #FF007A)',
  },
  {
    id: 'magenta-void',
    title: 'Пурпурная Сингулярность',
    desc: 'Глубокий фиолетовый вектор + плазменный пурпур',
    swatch: 'linear-gradient(135deg, #FF007A, #A855F7)',
  },
  {
    id: 'emerald-core',
    title: 'Матричный Оптимайзер',
    desc: 'Изумрудный импульс производительности + золотой кристалл',
    swatch: 'linear-gradient(135deg, #00FF9D, #00F0FF)',
  },
  {
    id: 'titanium-ice',
    title: 'Титановый Монолит',
    desc: 'Холодная сталь и лазерный голубой контур',
    swatch: 'linear-gradient(135deg, #E2E8F0, #00F0FF)',
  },
];

export const IconShowcaseModal: React.FC<IconShowcaseModalProps> = ({
  open,
  onClose,
  activeTheme,
  onSelectTheme,
}) => {
  if (!open) return null;

  const downloadSvg = () => {
    const svg = buildLogoSvgMarkup(activeTheme);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vortex2d-engine-icon-${activeTheme}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPng512 = () => {
    const svg = buildLogoSvgMarkup(activeTheme);
    const img = new Image();
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 512, 512);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `vortex2d-engine-icon-512px-${activeTheme}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-[#222738] bg-[#0F1118] shadow-[0_0_60px_rgba(0,240,255,0.16)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#222738] bg-[#141722]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#00F0FF]" />
            <h2 className="font-display text-sm font-bold tracking-wider uppercase text-[#F0F4FF]">
              Фирменная Иконка и Айдентика VORTEX 2D PRO
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8B95B2] hover:text-white hover:bg-[#1E2334] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Left Hero Icon Stage */}
          <div className="md:col-span-5 flex flex-col items-center justify-center rounded-xl border border-[#222738] bg-[#08090D] p-6 relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-25 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(0,240,255,0.28), rgba(255,0,122,0.14) 55%, transparent 75%)',
              }}
            />
            <EngineLogo
              size={168}
              theme={activeTheme}
              animated
              idSuffix="modal-hero"
              className="relative z-10 drop-shadow-[0_0_28px_rgba(0,240,255,0.35)]"
            />
            <div className="mt-4 text-center relative z-10">
              <div className="font-display text-base font-bold tracking-wider text-white">
                VORTEX 2D
              </div>
              <div className="font-mono-tech text-[11px] text-[#00F0FF]">
                NEON HYPER-CORE v4.8
              </div>
            </div>

            {/* Multi-size OS Dock preview */}
            <div className="mt-4 pt-3 border-t border-[#1B2030] w-full flex items-end justify-center gap-4 relative z-10">
              <div className="flex flex-col items-center gap-1">
                <EngineLogo size={44} theme={activeTheme} idSuffix="dock-64" />
                <span className="font-mono-tech text-[10px] text-[#525B76]">Dock</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <EngineLogo size={28} theme={activeTheme} idSuffix="dock-32" />
                <span className="font-mono-tech text-[10px] text-[#525B76]">32px</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <EngineLogo size={18} theme={activeTheme} idSuffix="dock-16" />
                <span className="font-mono-tech text-[10px] text-[#525B76]">16px</span>
              </div>
            </div>
          </div>

          {/* Right Theme Switcher & Export */}
          <div className="md:col-span-7 flex flex-col gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8B95B2] mb-2.5">
                Выберите неоновый стиль иконки студии
              </div>
              <div className="space-y-2">
                {THEMES.map((item) => {
                  const active = item.id === activeTheme;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onSelectTheme(item.id)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition ${
                        active
                          ? 'border-[#00F0FF] bg-[#00F0FF]/10 shadow-[0_0_15px_rgba(0,240,255,0.15)]'
                          : 'border-[#222738] bg-[#141722] hover:border-[#36405E]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-lg shrink-0 border border-white/15"
                          style={{ background: item.swatch }}
                        />
                        <div>
                          <div className="text-xs font-semibold text-[#F0F4FF]">{item.title}</div>
                          <div className="text-[11px] text-[#8B95B2]">{item.desc}</div>
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#00F0FF] shrink-0 mr-1" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Download Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={downloadPng512}
                className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#00F0FF] text-[#08090D] font-semibold text-xs hover:bg-[#57F6FF] transition cursor-pointer shadow-[0_0_20px_rgba(0,240,255,0.35)]"
              >
                <Download className="w-3.5 h-3.5" />
                Скачать PNG 512px
              </button>
              <button
                onClick={downloadSvg}
                className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#2C344B] bg-[#161924] text-[#F0F4FF] font-semibold text-xs hover:border-[#00F0FF] transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#00F0FF]" />
                Скачать Вектор SVG
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
