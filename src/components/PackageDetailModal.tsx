import React from 'react';
import { TestPackage } from '../types/diagnostic';
import { X, Clock, Droplet, Flame, CheckCircle2, AlertCircle, ShoppingBag } from 'lucide-react';
import { SharePackageControl } from './SharePackageControl';

interface PackageDetailModalProps {
  pkg: TestPackage | null;
  onClose: () => void;
  onAddToCart: (pkg: TestPackage) => void;
  isInCart: boolean;
}

export const PackageDetailModal: React.FC<PackageDetailModalProps> = ({
  pkg,
  onClose,
  onAddToCart,
  isInCart,
}) => {
  if (!pkg) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col my-auto">
        {/* Modal 3D Visual Header */}
        <div className="relative h-44 sm:h-48 bg-slate-900 text-white shrink-0">
          <div className="absolute inset-0 overflow-hidden">
            <img
              src={pkg.imageUrl}
              alt={pkg.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
          </div>

          <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
            <SharePackageControl pkg={pkg} variant="overlay" align="right" />
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-900/80 text-slate-200 hover:text-white flex items-center justify-center border border-white/10"
              aria-label="Close details modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="absolute bottom-4 left-6 right-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-orange-400 mb-1">
              <span>{pkg.category}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400">Save ₹{(pkg.originalPrice - pkg.discountedPrice).toLocaleString('en-IN')}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug">{pkg.title}</h2>
            <p className="text-xs text-slate-300 mt-0.5">{pkg.subtitle}</p>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Quick Info Grid */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-center text-xs">
            <div>
              <div className="text-slate-500 font-medium">Total Parameters</div>
              <div className="text-lg font-extrabold text-orange-600 font-mono tabular-nums">
                {pkg.parametersCount}
              </div>
            </div>
            <div>
              <div className="text-slate-500 font-medium">Report Turnaround</div>
              <div className="text-sm font-bold text-slate-900 flex items-center justify-center gap-1 mt-1">
                <Clock className="w-4 h-4 text-orange-500" />
                <span>{pkg.reportTAT}</span>
              </div>
            </div>
            <div>
              <div className="text-slate-500 font-medium">Sample Required</div>
              <div className="text-sm font-bold text-slate-900 flex items-center justify-center gap-1 mt-1">
                <Droplet className="w-4 h-4 text-red-500" />
                <span>{pkg.sampleType}</span>
              </div>
            </div>
          </div>

          {/* Why This Test Is Recommended */}
          <div className="bg-orange-50/80 border border-orange-200 rounded-xl p-4 text-xs text-orange-950 space-y-1">
            <div className="font-bold text-orange-900 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-orange-600" />
              <span>Why This Test Is Recommended</span>
            </div>
            <p className="leading-relaxed">{pkg.whyRecommended}</p>
            {pkg.recommendedFor && (
              <p className="text-orange-800 font-medium pt-1">
                Ideal for: {pkg.recommendedFor}
              </p>
            )}
          </div>

          {/* Step-by-Step Collection Process */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">
              Sample & ECG Collection Protocol
            </h4>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 space-y-2">
              {pkg.collectionProcess.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono font-bold text-orange-600 shrink-0">0{idx + 1}.</span>
                  <span className="leading-relaxed">{step}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pre-Test Preparation Rules */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">
              Pre-Test Preparation Rules
            </h4>
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 space-y-1.5">
              {pkg.preTestPrep.map((prep, i) => (
                <div key={i} className="flex items-start gap-2">
                  <Flame className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{prep}</span>
                </div>
              ))}
            </div>
          </div>

          {pkg.qcTraceability && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950 space-y-1.5">
              <div className="flex items-center justify-between gap-2 font-bold text-emerald-900">
                <span>GMP / GLP Laboratory QC Traceability</span>
                <span className="font-mono text-[11px]">{pkg.qcTraceability.qcLotId}</span>
              </div>
              <div className="text-[11px] text-emerald-800 font-medium">
                {pkg.qcTraceability.calibrationStatus} · {pkg.qcTraceability.coldChainSpec}
              </div>
              <div className="text-[11px] text-slate-600">
                Analyzer: {pkg.qcTraceability.analyzerClass} ({pkg.qcTraceability.accreditationBasis})
              </div>
            </div>
          )}

          {/* Detailed Parameter List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">
              Included Test Panels ({pkg.parameters.length})
            </h4>

            <div className="space-y-3">
              {pkg.parameters.map((param, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{param.name}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                      {param.category}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-1 pl-6 leading-relaxed">
                    {param.description}
                  </p>

                  {param.normalRange && (
                    <div className="mt-2 pl-6 text-[11px] font-mono text-slate-500">
                      Reference: <span className="text-slate-800 font-semibold">{param.normalRange}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer CTA */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">Aligarh Offer Price</div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                ₹{pkg.discountedPrice.toLocaleString('en-IN')}
              </span>
              <span className="text-xs line-through text-slate-400 font-mono tabular-nums">
                ₹{pkg.originalPrice.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              onAddToCart(pkg);
              onClose();
            }}
            className={`px-6 py-3 rounded-xl font-bold text-xs flex items-center gap-2 shadow-md transition-all whitespace-nowrap shrink-0 ${
              isInCart
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-orange-600 text-white hover:bg-orange-700 shadow-orange-600/20'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{isInCart ? 'In Booking Cart' : 'Add to Booking Cart'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
