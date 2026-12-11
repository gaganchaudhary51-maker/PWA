import React from 'react';
import { motion } from 'motion/react';

interface LoyaltyProgressCircleProps {
  points: number;
  progressPercent: number;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  subtitle?: string;
}

export const LoyaltyProgressCircle: React.FC<LoyaltyProgressCircleProps> = ({
  points,
  progressPercent,
  size = 'sm',
  tone = 'light',
  subtitle = 'PTS',
}) => {
  const clamped = Math.min(100, Math.max(0, progressPercent));

  const dimensions =
    size === 'lg'
      ? { box: 124, stroke: 8, radius: 52, numClass: 'text-2xl', subClass: 'text-[10px]' }
      : size === 'md'
      ? { box: 72, stroke: 6, radius: 30, numClass: 'text-sm', subClass: 'text-[9px]' }
      : { box: 36, stroke: 3.5, radius: 14, numClass: 'text-[10px]', subClass: 'text-[7px]' };

  const circumference = 2 * Math.PI * dimensions.radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const center = dimensions.box / 2;

  const trackStroke = tone === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(226,232,240,1)';
  const textPrimary = tone === 'dark' ? 'text-white' : 'text-slate-900';
  const textSub = tone === 'dark' ? 'text-orange-300' : 'text-slate-500';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={{ width: dimensions.box, height: dimensions.box }}
      aria-label={`DSD Loyalty Balance: ${points} points (${clamped}% toward next milestone)`}
    >
      <svg
        width={dimensions.box}
        height={dimensions.box}
        viewBox={`0 0 ${dimensions.box} ${dimensions.box}`}
        className="-rotate-90"
      >
        {/* Background Track */}
        <circle
          cx={center}
          cy={center}
          r={dimensions.radius}
          fill="none"
          stroke={trackStroke}
          strokeWidth={dimensions.stroke}
        />

        {/* Animated Progress Arc */}
        <motion.circle
          cx={center}
          cy={center}
          r={dimensions.radius}
          fill="none"
          stroke="#ea580c"
          strokeWidth={dimensions.stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </svg>

      {/* Centered Balance Value */}
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className={`font-mono font-extrabold tabular-nums ${dimensions.numClass} ${textPrimary}`}>
          {points.toLocaleString('en-IN')}
        </span>
        {size !== 'sm' && (
          <span
            className={`font-bold uppercase tracking-wider mt-1 ${dimensions.subClass} ${textSub}`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};
