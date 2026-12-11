import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  ShieldCheck,
  Clock,
  Star,
  Sparkles,
  ChevronRight,
  Activity,
  MapPin,
  Tag,
  CheckCircle2,
  FlaskConical,
} from 'lucide-react';
import {
  DSD_FLAGSHIP_INFO,
  DSD_CAMPAIGN_OFFERS,
  DSD_PACKAGES,
  DSD_SYMPTOM_TAGS,
  ALIGARH_PINCODE_ZONES,
} from '../data/diagnosticData';
import { TestPackage } from '../types/diagnostic';

interface HeroBannerProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onOpenPrescriptionScanner: () => void;
  onOpenHealthRisk: () => void;
  onScrollToECG: () => void;
  onApplyCampaignOffer: (code: string, pkg?: TestPackage) => void;
  onCheckLocalityPincode: (pincode: string, matchedArea: string | null) => void;
}

const CATEGORIES = [
  'All',
  'Cardiac & ECG',
  'Full Body',
  'Diabetes',
  'Thyroid',
  'Liver & Kidney',
  'Vitamins',
  'Fever & Infection',
];

const HERO_ECG_TRACES: {
  id: 'Lead II' | 'V1 Chest' | 'V5 Lateral';
  bpm: number;
  qt: string;
  path: string;
}[] = [
  {
    id: 'Lead II',
    bpm: 72,
    qt: '384 ms',
    path: 'M 0 38 L 28 38 Q 33 29 38 38 L 48 38 L 53 47 L 60 9 L 67 59 L 72 38 L 86 38 Q 95 23 105 38 L 145 38 Q 150 29 155 38 L 165 38 L 170 47 L 177 9 L 184 59 L 189 38 L 203 38 Q 212 23 222 38 L 270 38 Q 275 29 280 38 L 290 38 L 295 47 L 302 9 L 309 59 L 314 38 L 328 38 Q 337 23 347 38 L 380 38',
  },
  {
    id: 'V1 Chest',
    bpm: 74,
    qt: '380 ms',
    path: 'M 0 38 L 30 38 Q 35 31 40 38 L 50 38 L 55 27 L 61 62 L 68 37 L 76 38 L 88 38 Q 97 30 107 38 L 148 38 Q 153 31 158 38 L 168 38 L 173 27 L 179 62 L 186 37 L 194 38 L 206 38 Q 215 30 225 38 L 272 38 Q 277 31 282 38 L 292 38 L 297 27 L 303 62 L 310 37 L 318 38 L 380 38',
  },
  {
    id: 'V5 Lateral',
    bpm: 72,
    qt: '386 ms',
    path: 'M 0 38 L 26 38 Q 31 29 36 38 L 48 38 L 53 45 L 60 7 L 67 54 L 72 38 L 86 38 Q 96 22 108 38 L 145 38 Q 150 29 155 38 L 167 38 L 172 45 L 179 7 L 186 54 L 191 38 L 205 38 Q 215 22 227 38 L 270 38 Q 275 29 280 38 L 292 38 L 297 45 L 304 7 L 311 54 L 316 38 L 380 38',
  },
];

export const HeroBanner: React.FC<HeroBannerProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  onOpenPrescriptionScanner,
  onOpenHealthRisk,
  onScrollToECG,
  onApplyCampaignOffer,
  onCheckLocalityPincode,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [activeCampaignIdx, setActiveCampaignIdx] = useState(0);
  const [activeLead, setActiveLead] = useState<'Lead II' | 'V1 Chest' | 'V5 Lateral'>('Lead II');
  const [pincodeInput, setPincodeInput] = useState('202001');
  const [pincodeResult, setPincodeResult] = useState<{
    ok: boolean;
    message: string;
  } | null>({
    ok: true,
    message: '45-min pickup in Ramghat Rd, Kishanpur & Civil Lines',
  });

  const activeCampaign = DSD_CAMPAIGN_OFFERS[activeCampaignIdx] || DSD_CAMPAIGN_OFFERS[0];
  const linkedPkg =
    DSD_PACKAGES.find((p) => p.id === activeCampaign.linkedPackageId) || DSD_PACKAGES[1];
  const activeTrace = HERO_ECG_TRACES.find((t) => t.id === activeLead) || HERO_ECG_TRACES[0];

  const handleCheckPincode = () => {
    const clean = pincodeInput.replace(/\D/g, '').slice(0, 6);
    setPincodeInput(clean);
    const zone = ALIGARH_PINCODE_ZONES[clean];
    if (zone) {
      const msg = `${zone.etaMinutes}-min home pickup · ${zone.area}`;
      setPincodeResult({ ok: true, message: msg });
      onCheckLocalityPincode(clean, zone.area);
    } else if (clean.startsWith('202') && clean.length === 6) {
      const msg = `Aligarh district pincode ${clean} covered via scheduled morning slot`;
      setPincodeResult({ ok: true, message: msg });
      onCheckLocalityPincode(clean, 'Aligarh District Belt');
    } else {
      setPincodeResult({
        ok: false,
        message: 'Enter a 6-digit Aligarh pincode (e.g., 202001, 202002) or visit Ramghat Road Lab.',
      });
      onCheckLocalityPincode(clean, null);
    }
  };

  return (
    <section
      aria-label="Dr. Shastri Diagnostics Aligarh Overview"
      className="bg-[#F8FAFC] border-b border-slate-200 py-8 sm:py-12"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* LEFT COLUMN: Clinical Editorial Light Brand Authority + Symptom Search + Offers */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              {/* Unboxed Regional Proof Line (Moved cleanly out of Top Bar) */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5 text-amber-700 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span>
                    {DSD_FLAGSHIP_INFO.rating}★ ({DSD_FLAGSHIP_INFO.reviewCount}+ Aligarh Reviews)
                  </span>
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#0F3D6E] font-bold">
                  <MapPin className="w-3.5 h-3.5 text-orange-600" />
                  <span>{DSD_FLAGSHIP_INFO.shortAddress}</span>
                </span>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline text-emerald-700 font-semibold">
                  GLP QC &amp; HIPAA Aligned
                </span>
              </div>

              {/* Balanced Fluid Display Headline */}
              <h1 className="font-display text-[clamp(2.15rem,4vw,3.35rem)] font-extrabold tracking-[-0.025em] leading-[1.1] text-[#0F172A] text-balance max-w-2xl">
                Precision Pathology &amp;{' '}
                <span className="text-[#0F3D6E]">12-Lead Digital ECG</span> at Your Doorstep
              </h1>

              <p className="text-sm sm:text-[15px] text-slate-600 max-w-xl leading-relaxed">
                Verified diagnostic care from Ramghat Road, Aligarh. Book 60-minute home blood pickup, physician-verified 12-lead ECGs, and receive bilingual Hindi &amp; English AI Smart Reports.
              </p>

              {/* Healthians/Redcliffe-Benchmarked Search + Locality Feasibility Row */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 max-w-2xl pt-1">
                <div className="sm:col-span-8 relative flex items-center">
                  <Search className="absolute left-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSelectCategory(selectedCategory);
                    }}
                    placeholder="Search symptoms or tests (chest pain, HbA1c, joint pain)..."
                    aria-label="Search diagnostic tests and symptoms"
                    className="w-full pl-10 pr-20 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0F3D6E] shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => onSelectCategory(selectedCategory)}
                    className="absolute right-1.5 px-3.5 py-2 rounded-lg bg-[#0F3D6E] hover:bg-[#0B2D52] text-white text-xs font-bold transition-colors whitespace-nowrap"
                  >
                    Search
                  </button>
                </div>

                {/* Aligarh Pincode Home Pickup Feasibility Check */}
                <div className="sm:col-span-4 relative flex items-center">
                  <MapPin className="absolute left-3 w-3.5 h-3.5 text-orange-600" />
                  <input
                    type="text"
                    value={pincodeInput}
                    onChange={(e) => setPincodeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCheckPincode();
                    }}
                    maxLength={6}
                    placeholder="Pincode"
                    aria-label="Check Aligarh pincode pickup availability"
                    className="w-full pl-8 pr-16 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={handleCheckPincode}
                    className="absolute right-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition-colors whitespace-nowrap"
                  >
                    Check
                  </button>
                </div>
              </div>

              {pincodeResult && (
                <div
                  className={`text-xs font-medium flex items-center gap-1.5 ${
                    pincodeResult.ok ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{pincodeResult.message}</span>
                </div>
              )}

              {/* Quick Symptom-to-Package Discovery Row */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                <span className="text-[11px] font-bold text-slate-500 shrink-0 mr-1">
                  Quick Match:
                </span>
                {DSD_SYMPTOM_TAGS.map((tag) => (
                  <button
                    key={tag.label}
                    type="button"
                    onClick={() => {
                      onSearchChange(tag.query);
                      onSelectCategory(tag.category);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#0F3D6E] hover:text-[#0F3D6E] text-[11px] font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    {tag.label}
                  </button>
                ))}
              </div>

              {/* Clear Primary vs Secondary CTA Hierarchy */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onScrollToECG}
                  className="min-h-[44px] flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-md shadow-orange-600/20 active:scale-95 transition-all whitespace-nowrap shrink-0"
                >
                  <Activity className="w-4 h-4" />
                  <span>Book 12-Lead Home ECG</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenPrescriptionScanner}
                  className="min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-[#0F3D6E] border border-slate-300 text-xs font-bold active:scale-95 transition-all whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4 text-orange-600" />
                  <span>Scan Prescription</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenHealthRisk}
                  className="min-h-[44px] flex items-center gap-1 px-2.5 py-2 text-slate-700 hover:text-[#0F3D6E] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Health Risk Audit</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Clean Clinical Trust Baseline */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-4 border-t border-slate-200 text-xs font-medium text-slate-700">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-600 shrink-0" />
                <span>60-Min Aligarh Pickup</span>
              </div>
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#0F3D6E] shrink-0" />
                <span>Bilingual Hindi/EN Voice AI</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>2–8°C Cold-Chain QC</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Obsidian ECG Telemetry + Always-Running Campaign Showcase */}
          <div className="lg:col-span-5 flex">
            <div className="w-full rounded-2xl bg-[#090D16] text-white border border-slate-800 overflow-hidden shadow-xl flex flex-col justify-between">
              {/* Top Flagship Photography + Offer Label */}
              <div className="relative h-44 w-full bg-slate-950 overflow-hidden shrink-0">
                {!heroImgError ? (
                  <img
                    src={linkedPkg.imageUrl}
                    alt={linkedPkg.title}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0F3D6E] via-slate-900 to-[#090D16] flex flex-col items-center justify-center p-6 text-slate-200">
                    <FlaskConical className="w-10 h-10 text-orange-400 mb-2" />
                    <span className="text-xs font-bold">{activeCampaign.title}</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#090D16] via-[#090D16]/35 to-transparent" />
                <div className="absolute top-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono">
                  <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-white/10 text-orange-300 font-bold">
                    {activeCampaign.campaignTag}
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-950/85 border border-emerald-500/30 text-emerald-300 font-bold">
                    {activeCampaign.discountLabel}
                  </span>
                </div>
                <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-xs">
                  <span className="font-bold text-white truncate">{activeCampaign.title}</span>
                </div>
              </div>

              {/* Interactive Live 12-Lead ECG Strip Inside Hero */}
              <div className="px-5 pt-3.5 pb-2 border-b border-slate-800/80 bg-[#0D1320]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
                    <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="font-bold text-emerald-400 tabular-nums">
                      {activeTrace.bpm} BPM
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="tabular-nums">QTc {activeTrace.qt}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {HERO_ECG_TRACES.map((trace) => (
                      <button
                        key={trace.id}
                        type="button"
                        onClick={() => setActiveLead(trace.id)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors whitespace-nowrap ${
                          activeLead === trace.id
                            ? 'bg-orange-600 text-white'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {trace.id.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <svg
                  viewBox="0 0 380 68"
                  className="w-full h-14"
                  role="img"
                  aria-label="Live 12-Lead ECG Preview Trace"
                >
                  <motion.path
                    key={activeLead}
                    d={activeTrace.path}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.45 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                  />
                </svg>
              </div>

              {/* Active Offer Switcher + Instant Apply CTA */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto no-scrollbar">
                    {DSD_CAMPAIGN_OFFERS.map((offer, idx) => (
                      <button
                        key={offer.id}
                        type="button"
                        onClick={() => setActiveCampaignIdx(idx)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-colors whitespace-nowrap shrink-0 ${
                          activeCampaignIdx === idx
                            ? 'bg-[#0F3D6E] text-white border border-sky-400/40'
                            : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                        }`}
                      >
                        {offer.code}
                      </button>
                    ))}
                  </div>

                  <h2 className="font-display text-lg font-bold text-white leading-snug">
                    {linkedPkg.title}
                  </h2>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {activeCampaign.subtitle}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
                        ₹{linkedPkg.discountedPrice.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs line-through text-slate-500 font-mono tabular-nums">
                        ₹{linkedPkg.originalPrice.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-bold text-emerald-400">
                        {linkedPkg.discountPercent}% Off
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-orange-300">
                      + Code {activeCampaign.code}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onApplyCampaignOffer(activeCampaign.code, linkedPkg)}
                    className="w-full min-h-[44px] py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs shadow-lg shadow-orange-600/25 transition-all flex items-center justify-center gap-2"
                  >
                    <Tag className="w-4 h-4" />
                    <span>Apply {activeCampaign.code} &amp; Book Panel</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="pt-4 border-t border-slate-200">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#0F3D6E] text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
