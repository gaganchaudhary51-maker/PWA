import React, { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { TestPackage } from '../types/diagnostic';
import {
  Clock,
  Droplet,
  Flame,
  CheckCircle2,
  Plus,
  Check,
  RotateCw,
  ArrowUpRight,
  Activity,
  FlaskConical,
} from 'lucide-react';
import { SharePackageControl } from './SharePackageControl';

interface PackageCardProps {
  pkg: TestPackage;
  onSelectPackage: (pkg: TestPackage) => void;
  onAddToCart: (pkg: TestPackage) => void;
  isInCart: boolean;
}

export const PackageCard: React.FC<PackageCardProps> = ({
  pkg,
  onSelectPackage,
  onAddToCart,
  isInCart,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Pointer-based 3D spring tilt on desktop hover
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [3.5, -3.5]), {
    stiffness: 280,
    damping: 26,
  });
  const rotateYHover = useSpring(useTransform(mouseX, [-0.5, 0.5], [-3.5, 3.5]), {
    stiffness: 280,
    damping: 26,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isFlipped) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(xPct);
    mouseY.set(yPct);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleToggleFlip = () => {
    mouseX.set(0);
    mouseY.set(0);
    setIsFlipped((prev) => !prev);
  };

  return (
    <div
      className="relative h-[515px] w-full select-none"
      style={{ perspective: 1300 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        className="relative w-full h-full cursor-pointer"
        style={{
          transformStyle: 'preserve-3d',
          rotateX: isFlipped ? 0 : rotateX,
          rotateY: isFlipped ? 0 : rotateYHover,
        }}
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        onClick={handleToggleFlip}
      >
        {/* ================= FRONT FACE (Clinical Editorial Light) ================= */}
        <div
          className="group absolute inset-0 rounded-2xl bg-white border border-slate-200 hover:border-[#0F3D6E]/45 hover:shadow-lg transition-all flex flex-col justify-between"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            pointerEvents: isFlipped ? 'none' : 'auto',
          }}
        >
          {/* Floating Top-Left Share Trigger (outside clipped image wrapper) */}
          <div className="absolute top-3 left-3 z-30">
            <SharePackageControl pkg={pkg} variant="overlay" align="left" />
          </div>

          {/* Human / Family Contextual 4:3 Photo Header */}
          <div className="relative h-48 w-full bg-slate-100 overflow-hidden rounded-t-2xl shrink-0">
            {!imgError ? (
              <img
                src={pkg.imageUrl}
                alt={pkg.title}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0F3D6E] via-slate-900 to-[#090D16] flex flex-col items-center justify-center text-white p-4">
                <FlaskConical className="w-10 h-10 text-orange-400 mb-2" />
                <span className="text-xs font-bold text-center text-slate-200">{pkg.category}</span>
              </div>
            )}

            {/* Measured Bottom Contrast Scrim (>= 4.5:1 text legibility) */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />

            {/* Clean Top-Right Discount Readout */}
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#090D16]/85 backdrop-blur-xs text-white text-[11px] font-mono font-bold tabular-nums border border-white/15">
              {pkg.discountPercent}% OFF
            </div>

            {/* Bottom Image Unboxed Metadata Line */}
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-orange-300 uppercase truncate">
                {pkg.isECGIncluded && <Activity className="w-3.5 h-3.5 shrink-0" />}
                <span>{pkg.category}</span>
                {pkg.popular && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-300">Most Booked</span>
                  </>
                )}
              </div>

              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-100 bg-black/45 backdrop-blur-xs px-2 py-0.5 rounded-md shrink-0">
                <RotateCw className="w-3 h-3 text-orange-400" />
                <span>Prep &amp; Flip</span>
              </span>
            </div>
          </div>

          {/* Card Content Body */}
          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              {pkg.humanContextLabel && (
                <div className="text-[11px] font-semibold text-[#0F3D6E] mb-1 truncate">
                  {pkg.humanContextLabel}
                </div>
              )}
              <h3 className="font-display text-base font-bold text-slate-900 leading-snug mb-1 line-clamp-1">
                {pkg.title}
              </h3>
              <p className="text-xs text-slate-500 line-clamp-2 mb-3 leading-relaxed">
                {pkg.subtitle}
              </p>

              {/* Zero-Pill Unboxed Metadata Line (Healthians/Redcliffe Clarity) */}
              <div className="flex items-center gap-2 text-xs text-slate-600 font-medium flex-wrap mb-2.5">
                <span className="font-bold text-[#0F3D6E] tabular-nums">
                  {pkg.parametersCount} Parameters
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {pkg.reportTAT}
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Droplet className="w-3.5 h-3.5 text-slate-400" />
                  {pkg.fastingRequired ? `Fasting ${pkg.fastingHours || 10}h` : 'No Fasting'}
                </span>
              </div>

              <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                {pkg.whyRecommended}
              </p>
            </div>

            {/* Pricing & Action Footer */}
            <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-slate-400 font-medium">Aligarh Lab Price</div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                    ₹{pkg.discountedPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs line-through text-slate-400 font-mono tabular-nums">
                    ₹{pkg.originalPrice.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleFlip();
                  }}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  Details
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddToCart(pkg);
                  }}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                    isInCart
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-orange-600 hover:bg-orange-700 text-white shadow-xs'
                  }`}
                >
                  {isInCart ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Added</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Book</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ================= BACK FACE (Obsidian Telemetry Guide) ================= */}
        <div
          className="absolute inset-0 rounded-2xl bg-[#090D16] text-white border border-slate-700 shadow-xl flex flex-col justify-between overflow-hidden p-5"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            pointerEvents: isFlipped ? 'auto' : 'none',
          }}
        >
          {/* Back Top Header */}
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <div className="text-[11px] font-semibold text-orange-400 uppercase tracking-wider">
                Collection &amp; Clinical Guide
              </div>
              <h3 className="text-sm font-bold text-white leading-snug mt-0.5 line-clamp-1">
                {pkg.title}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <SharePackageControl pkg={pkg} variant="dark" align="right" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleFlip();
                }}
                className="min-w-[36px] min-h-[36px] p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors shrink-0 flex items-center justify-center"
                aria-label="Flip card back"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Clinical Body */}
          <div className="flex-1 overflow-y-auto py-3 space-y-3.5 pr-1 text-xs">
            <div>
              <div className="text-[11px] font-bold text-orange-400 uppercase tracking-wider mb-1">
                Why This Test Is Important
              </div>
              <p className="text-slate-300 leading-relaxed">{pkg.whyRecommended}</p>
            </div>

            <div>
              <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider mb-1.5">
                How Sample / ECG Collection Works
              </div>
              <ol className="space-y-1.5 text-slate-300">
                {pkg.collectionProcess.map((step, i) => (
                  <li key={i} className="flex items-start gap-2 leading-relaxed">
                    <span className="font-mono font-bold text-orange-400 shrink-0">
                      0{i + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Fasting Rule:</span>
                <span className="font-semibold text-amber-300 flex items-center gap-1">
                  <Flame className="w-3 h-3" />
                  {pkg.fastingRequired ? `${pkg.fastingHours} Hrs Fasting` : 'No Fasting Needed'}
                </span>
              </div>
              <div className="space-y-1 pt-1">
                {pkg.parameters.slice(0, 3).map((p, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 text-slate-300 truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">{p.name}</span>
                  </div>
                ))}
              </div>

              {pkg.qcTraceability && (
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                  <span>{pkg.qcTraceability.qcLotId}</span>
                  <span className="text-emerald-400 font-bold">
                    {pkg.qcTraceability.calibrationStatus}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Back Footer Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectPackage(pkg);
              }}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Full Parameters</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(pkg);
              }}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                isInCart
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-orange-600 hover:bg-orange-500 text-white'
              }`}
            >
              {isInCart ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>In Cart · ₹{pkg.discountedPrice}</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Book · ₹{pkg.discountedPrice}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
