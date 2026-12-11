import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  showWordmark?: boolean;
  showDescriptor?: boolean;
}

const ICON_SIZES = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'sm',
  tone = 'light',
  showWordmark = true,
  showDescriptor = false,
}) => {
  return (
    <div className="inline-flex items-center gap-2.5 shrink-0 select-none">
      {/* Bespoke DSD Clinical Cobalt Crest & 12-Lead ECG Pulse Emblem */}
      <svg
        viewBox="0 0 64 64"
        className={`${ICON_SIZES[size]} shrink-0`}
        role="img"
        aria-label="Dr. Shastri Diagnostics DSD Emblem"
      >
        <defs>
          <linearGradient id="dsdCrestGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f3d6e" />
            <stop offset="100%" stopColor="#090d16" />
          </linearGradient>
        </defs>
        {/* Outer Saffron Amber Precision Frame */}
        <path
          d="M32 3 L57 11.5 V30 C57 46 46 56.4 32 61 C18 56.4 7 46 7 30 V11.5 L32 3 Z"
          fill="#ea580c"
        />
        {/* Inner Cobalt Obsidian Clinical Shield */}
        <path
          d="M32 7 L53 14.3 V30 C53 43.4 43.8 52.4 32 56.5 C20.2 52.4 11 43.4 11 30 V14.3 L32 7 Z"
          fill="url(#dsdCrestGrad)"
        />
        {/* Crisp Medical Cross Accent */}
        <path
          d="M32 14.5 V22.5 M28 18.5 H36"
          stroke="#fb923c"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Calibrated 12-Lead ECG Pulse Trace */}
        <path
          d="M15 35 H22.5 L26 27.5 L30.2 43.5 L34.5 22 L38.2 38.5 L41.5 35 H49"
          fill="none"
          stroke="#10b981"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* DSD Signature Monogram */}
        <text
          x="32"
          y="49.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="7.6"
          fontWeight="800"
          letterSpacing="1.8"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        >
          DSD
        </text>
      </svg>

      {showWordmark && (
        <div className="leading-none text-left whitespace-nowrap shrink-0">
          <div
            className={`font-display text-base sm:text-[17px] font-extrabold tracking-tight ${
              tone === 'dark' ? 'text-white' : 'text-[#0F172A]'
            }`}
          >
            Dr. Shastri{' '}
            <span className={tone === 'dark' ? 'text-orange-400' : 'text-[#0F3D6E]'}>
              Diagnostics
            </span>
          </div>
          {showDescriptor && (
            <div
              className={`text-[10px] font-semibold tracking-wider uppercase mt-1 ${
                tone === 'dark' ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Pathology · 12-Lead ECG · Aligarh
            </div>
          )}
        </div>
      )}
    </div>
  );
};
