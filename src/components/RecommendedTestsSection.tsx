import React from 'react';
import {
  Sparkles,
  SlidersHorizontal,
  Clock,
  Droplet,
  Plus,
  Check,
  History,
  Pill,
  Sun,
  Loader2,
  Award,
} from 'lucide-react';
import { TestPackage } from '../types/diagnostic';
import {
  PersonalizedRecommendation,
  PatientHealthProfile,
  BrowsingHistory,
} from '../types/recommendation';
import { SharePackageControl } from './SharePackageControl';

interface RecommendedTestsSectionProps {
  recommendations: PersonalizedRecommendation[];
  profile: PatientHealthProfile;
  history: BrowsingHistory;
  isLoadingAI: boolean;
  loyaltyPoints: number;
  onOpenProfile: () => void;
  onOpenIntakeWizard: () => void;
  onSelectPackage: (pkg: TestPackage) => void;
  onAddToCart: (pkg: TestPackage) => void;
  cartPackageIds: string[];
}

export const RecommendedTestsSection: React.FC<RecommendedTestsSectionProps> = ({
  recommendations,
  profile,
  history,
  isLoadingAI,
  loyaltyPoints,
  onOpenProfile,
  onOpenIntakeWizard,
  onSelectPackage,
  onAddToCart,
  cartPackageIds,
}) => {
  const activeSignalsCount =
    profile.medications.filter((m) => m !== 'None').length +
    profile.medicalHistory.length +
    history.viewedPackageIds.length +
    history.bookedPackageIds.length;

  return (
    <section
      aria-label="Recommended Diagnostic Tests"
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-2"
    >
      <div className="rounded-3xl bg-gradient-to-br from-orange-50/90 via-white to-amber-50/50 border border-orange-200/80 p-5 sm:p-7 shadow-xs">
        {/* Top Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-orange-200/60">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-orange-700">
              <Sparkles className="w-4 h-4 text-orange-600 shrink-0" />
              <span>HYBRID GEMINI AI + CLINICAL MATRIX ENGINE</span>
              {isLoadingAI && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 ml-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600" />
                  Updating Recommendations...
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Recommended Diagnostic Packages For You
            </h2>

            {/* Clean unboxed metadata discipline */}
            <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap pt-0.5">
              <span>
                Age Group: <strong className="text-slate-900">{profile.ageGroup}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Pill className="w-3.5 h-3.5 text-orange-600" />
                {profile.medications.length > 0
                  ? `${profile.medications.slice(0, 2).join(', ')}${
                      profile.medications.length > 2 ? ` +${profile.medications.length - 2}` : ''
                    }`
                  : 'No Medications Set'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-600" />
                {profile.dailyRoutine.workStyle}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <History className="w-3.5 h-3.5 text-slate-500" />
                {history.viewedPackageIds.length} Viewed / {history.bookedPackageIds.length} Booked
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenProfile}
                className="inline-flex items-center gap-1 font-bold text-orange-600 hover:underline font-mono tabular-nums"
              >
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span>{loyaltyPoints.toLocaleString('en-IN')} DSD Loyalty Pts</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onOpenIntakeWizard}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all active:scale-95 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4 text-orange-400" />
              <span>
                {profile.completed
                  ? `Update Routine & Meds (${activeSignalsCount} Signals)`
                  : 'Personalize via Routine & Meds Interview'}
              </span>
            </button>
          </div>
        </div>

        {/* 3-Column Dynamic Recommendation Cards with 3D Visual Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-6">
          {recommendations.map((rec) => {
            const pkg = rec.package;
            const isInCart = cartPackageIds.includes(pkg.id);

            return (
              <div
                key={pkg.id}
                className="relative rounded-2xl bg-white border border-slate-200/90 hover:border-orange-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="absolute top-2.5 left-2.5 z-30">
                  <SharePackageControl pkg={pkg} variant="overlay" align="left" />
                </div>

                {/* 3D Thumbnail Strip */}
                <div className="relative h-36 w-full bg-slate-100 overflow-hidden rounded-t-2xl">
                  <img
                    src={pkg.imageUrl}
                    alt={pkg.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                  <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-orange-300 truncate">
                      {rec.rationaleTag}
                    </span>
                    <span className="font-mono font-extrabold text-emerald-300 shrink-0 tabular-nums">
                      {rec.matchScore}% Match
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 leading-snug mb-1">
                      {pkg.title}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed mb-3">
                      {rec.clinicalReason}
                    </p>

                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-4 flex-wrap">
                      <span className="font-bold text-slate-800 tabular-nums">
                        {pkg.parametersCount} Parameters
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {pkg.reportTAT}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Droplet className="w-3.5 h-3.5 text-slate-400" />
                        {pkg.sampleType}
                      </span>
                    </div>
                  </div>

                  {/* Price & Action Footer */}
                  <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        Offer ({pkg.discountPercent}% Off)
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-extrabold text-slate-900 font-mono tabular-nums">
                          ₹{pkg.discountedPrice.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs line-through text-slate-400 font-mono tabular-nums">
                          ₹{pkg.originalPrice.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onSelectPackage(pkg)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                      >
                        Inspect
                      </button>

                      <button
                        onClick={() => onAddToCart(pkg)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all whitespace-nowrap shrink-0 ${
                          isInCart
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-orange-600 text-white hover:bg-orange-700 shadow-xs'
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
            );
          })}
        </div>
      </div>
    </section>
  );
};
