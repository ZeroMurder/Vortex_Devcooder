import React from 'react';

export type LogoTheme = 'cyber-neon' | 'magenta-void' | 'emerald-core' | 'titanium-ice';

interface EngineLogoProps {
  size?: number;
  theme?: LogoTheme;
  animated?: boolean;
  className?: string;
  idSuffix?: string;
}

const THEME_PALETTES: Record<
  LogoTheme,
  { c1: string; c2: string; core: string; ring: string; bg1: string; bg2: string }
> = {
  'cyber-neon': {
    c1: '#00F0FF',
    c2: '#FF007A',
    core: '#00FF9D',
    ring: '#38BDF8',
    bg1: '#0B0E18',
    bg2: '#06070B',
  },
  'magenta-void': {
    c1: '#FF007A',
    c2: '#A855F7',
    core: '#00F0FF',
    ring: '#F43F5E',
    bg1: '#14091D',
    bg2: '#07050C',
  },
  'emerald-core': {
    c1: '#00FF9D',
    c2: '#00F0FF',
    core: '#FFB800',
    ring: '#10B981',
    bg1: '#071714',
    bg2: '#05090B',
  },
  'titanium-ice': {
    c1: '#E2E8F0',
    c2: '#00F0FF',
    core: '#00F0FF',
    ring: '#94A3B8',
    bg1: '#0F1420',
    bg2: '#07090F',
  },
};

export const EngineLogo: React.FC<EngineLogoProps> = ({
  size = 32,
  theme = 'cyber-neon',
  animated = false,
  className = '',
  idSuffix = 'main',
}) => {
  const pal = THEME_PALETTES[theme];
  const gradBevel = `vx-bevel-${idSuffix}`;
  const gradBlade = `vx-blade-${idSuffix}`;
  const gradBg = `vx-bg-${idSuffix}`;
  const glowId = `vx-glow-${idSuffix}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id={gradBg} x1="0" y1="0" x2="128" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={pal.bg1} />
          <stop offset="100%" stopColor={pal.bg2} />
        </linearGradient>
        <linearGradient
          id={gradBevel}
          x1="8"
          y1="8"
          x2="120"
          y2="120"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={pal.c1} />
          <stop offset="52%" stopColor={pal.c2} />
          <stop offset="100%" stopColor={pal.core} />
        </linearGradient>
        <linearGradient
          id={gradBlade}
          x1="26"
          y1="22"
          x2="102"
          y2="104"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={pal.c1} />
          <stop offset="100%" stopColor={pal.c2} />
        </linearGradient>
        <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="4.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer Chamfered App Badge */}
      <rect
        x="6"
        y="6"
        width="116"
        height="116"
        rx="28"
        fill={`url(#${gradBg})`}
        stroke={`url(#${gradBevel})`}
        strokeWidth="4.5"
      />

      {/* Subtle Inner Studio Telemetry Grid */}
      <rect
        x="15"
        y="15"
        width="98"
        height="98"
        rx="21"
        stroke={pal.ring}
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* Isometric Hexagonal Prism Shield */}
      <polygon
        points="64,18 104,41 104,87 64,110 24,87 24,41"
        stroke={pal.c1}
        strokeOpacity="0.34"
        strokeWidth="2"
        fill="none"
      />

      {/* Secondary Cross-Vector Laser Wings */}
      <path
        d="M24 41 L64 64 L104 41 M64 64 L64 110"
        stroke={pal.c2}
        strokeOpacity="0.38"
        strokeWidth="2"
      />

      {/* Iconic Razor VORTEX 'V' Twin Hyper-Blades */}
      <g filter={`url(#${glowId})`}>
        <path
          d="M30 34 L50 34 L64 72 L78 34 L98 34 L70 100 L58 100 Z"
          fill={`url(#${gradBlade})`}
        />
        {/* Inner Precision Obsidian Cutout */}
        <path d="M44 40 L52 40 L64 76 L76 40 L84 40 L67 86 L61 86 Z" fill={pal.bg2} />
      </g>

      {/* Levitating Neon Prism Reactor Core */}
      <g className={animated ? ' origin-center animate-pulse' : ''}>
        <polygon points="64,23 74,35 64,47 54,35" fill={pal.core} />
        <polygon points="64,27 70,35 64,43 58,35" fill="#FFFFFF" fillOpacity="0.85" />
      </g>

      {/* Corner Calibration Micro-Nodes */}
      <circle cx="24" cy="24" r="2.5" fill={pal.c1} opacity="0.8" />
      <circle cx="104" cy="24" r="2.5" fill={pal.c2} opacity="0.8" />
      <circle cx="24" cy="104" r="2.5" fill={pal.c2} opacity="0.8" />
      <circle cx="104" cy="104" r="2.5" fill={pal.core} opacity="0.8" />
    </svg>
  );
};

export function buildLogoSvgMarkup(theme: LogoTheme = 'cyber-neon'): string {
  const pal = THEME_PALETTES[theme];
  return `<svg width="512" height="512" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="128" y2="128" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${pal.bg1}" />
      <stop offset="100%" stop-color="${pal.bg2}" />
    </linearGradient>
    <linearGradient id="bevel" x1="8" y1="8" x2="120" y2="120" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${pal.c1}" />
      <stop offset="52%" stop-color="${pal.c2}" />
      <stop offset="100%" stop-color="${pal.core}" />
    </linearGradient>
    <linearGradient id="blade" x1="26" y1="22" x2="102" y2="104" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${pal.c1}" />
      <stop offset="100%" stop-color="${pal.c2}" />
    </linearGradient>
  </defs>
  <rect x="6" y="6" width="116" height="116" rx="28" fill="url(#bg)" stroke="url(#bevel)" stroke-width="4.5" />
  <rect x="15" y="15" width="98" height="98" rx="21" stroke="${pal.ring}" stroke-opacity="0.24" stroke-width="1.5" />
  <polygon points="64,18 104,41 104,87 64,110 24,87 24,41" stroke="${pal.c1}" stroke-opacity="0.38" stroke-width="2" fill="none" />
  <path d="M24 41 L64 64 L104 41 M64 64 L64 110" stroke="${pal.c2}" stroke-opacity="0.4" stroke-width="2" />
  <path d="M30 34 L50 34 L64 72 L78 34 L98 34 L70 100 L58 100 Z" fill="url(#blade)" />
  <path d="M44 40 L52 40 L64 76 L76 40 L84 40 L67 86 L61 86 Z" fill="${pal.bg2}" />
  <polygon points="64,23 74,35 64,47 54,35" fill="${pal.core}" />
  <polygon points="64,27 70,35 64,43 58,35" fill="#FFFFFF" fill-opacity="0.88" />
</svg>`;
}
