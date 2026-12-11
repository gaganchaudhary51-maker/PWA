import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Activity, Clock, ShieldCheck, CheckCircle2, Plus, Check, MapPin } from 'lucide-react';
import { TestPackage } from '../types/diagnostic';
import { DSD_PACKAGES, DSD_3D_ASSETS, DSD_FLAGSHIP_INFO } from '../data/diagnosticData';

interface PortableECGHubProps {
  onAddToCart: (pkg: TestPackage) => void;
  onInspectPackage: (pkg: TestPackage) => void;
  cartPackageIds: string[];
}

const ECG_LEADS: {
  id: 'Lead II' | 'V1 Chest' | 'V5 Lateral';
  label: string;
  bpm: number;
  qt: string;
  pr: string;
  path: string;
}[] = [
  {
    id: 'Lead II',
    label: 'Lead II (Rhythm Axis)',
    bpm: 72,
    qt: '384 ms',
    pr: '152 ms',
    path: 'M 0 60 L 38 60 Q 44 48 50 60 L 62 60 L 68 72 L 76 14 L 84 88 L 90 60 L 106 60 Q 118 40 130 60 L 175 60 Q 181 48 187 60 L 199 60 L 205 72 L 213 14 L 221 88 L 227 60 L 243 60 Q 255 40 267 60 L 320 60 Q 326 48 332 60 L 344 60 L 350 72 L 358 14 L 366 88 L 372 60 L 388 60 Q 400 40 412 60 L 460 60',
  },
  {
    id: 'V1 Chest',
    label: 'V1 (Septal Wall)',
    bpm: 74,
    qt: '380 ms',
    pr: '148 ms',
    path: 'M 0 60 L 40 60 Q 46 52 52 60 L 64 60 L 70 46 L 78 96 L 86 58 L 94 60 L 110 60 Q 120 50 132 60 L 180 60 Q 186 52 192 60 L 204 60 L 210 46 L 218 96 L 226 58 L 234 60 L 250 60 Q 260 50 272 60 L 320 60 Q 326 52 332 60 L 344 60 L 350 46 L 358 96 L 366 58 L 374 60 L 460 60',
  },
  {
    id: 'V5 Lateral',
    label: 'V5 (Left Ventricle)',
    bpm: 72,
    qt: '386 ms',
    pr: '154 ms',
    path: 'M 0 60 L 35 60 Q 42 48 48 60 L 62 60 L 68 68 L 76 10 L 84 80 L 90 60 L 106 60 Q 120 38 134 60 L 175 60 Q 182 48 188 60 L 202 60 L 208 68 L 216 10 L 224 80 L 230 60 L 246 60 Q 260 38 274 60 L 315 60 Q 322 48 328 60 L 342 60 L 348 68 L 356 10 L 364 80 L 370 60 L 460 60',
  },
];

export const PortableECGHub: React.FC<PortableECGHubProps> = ({
  onAddToCart,
  onInspectPackage,
  cartPackageIds,
}) => {
  const [selectedLead, setSelectedLead] = useState<'Lead II' | 'V1 Chest' | 'V5 Lateral'>('Lead II');
  const [serviceMode, setServiceMode] = useState<'home' | 'combo'>('home');

  const homeEcgPkg =
    DSD_PACKAGES.find((p) => p.id === 'dsd-12lead-home-ecg') || DSD_PACKAGES[0];
  const comboEcgPkg =
    DSD_PACKAGES.find((p) => p.id === 'dsd-cardiac-lipid') || DSD_PACKAGES[2];

  const activePkg = serviceMode === 'home' ? homeEcgPkg : comboEcgPkg;
  const activeLeadData = ECG_LEADS.find((l) => l.id === selectedLead) || ECG_LEADS[0];
  const isInCart = cartPackageIds.includes(activePkg.id);

  return (
    <section
      id="ecg-hub"
      aria-label="12-Lead Portable ECG & Cardiac Hub"
      className="max-w-7xl mx-auto px-4 sm:px-6 py-10"
    >
      <div className="rounded-3xl bg-slate-950 text-white border border-slate-800 overflow-hidden shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Column: 3D Cardiac Visual + Live Waveform Monitor */}
          <div className="lg:col-span-5 relative bg-slate-900 flex flex-col justify-between p-6 border-b lg:border-b-0 lg:border-r border-slate-800">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 text-xs font-bold text-orange-400">
                <Activity className="w-4 h-4" />
                <span>12-LEAD DIGITAL ECG TELEMETRY</span>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-400 tabular-nums">
                {activeLeadData.bpm} BPM
              </span>
            </div>

            {/* 3D Cardiac Render */}
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-[4/3] mb-4">
              <img
                src={DSD_3D_ASSETS.cardiacEcg}
                alt="12-Lead Digital ECG 3D Cardiac Visualization"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] font-mono text-slate-300">
                <span>PR: {activeLeadData.pr}</span>
                <span>QTc: {activeLeadData.qt}</span>
                <span className="text-emerald-400">Sinus Rhythm</span>
              </div>
            </div>

            {/* Live P-Q-R-S-T Waveform Display */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-semibold text-slate-400">
                  {activeLeadData.label}
                </span>
                <div className="flex items-center gap-1">
                  {ECG_LEADS.map((lead) => (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => setSelectedLead(lead.id)}
                      className={`px-2 py-1 rounded text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                        selectedLead === lead.id
                          ? 'bg-orange-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {lead.id}
                    </button>
                  ))}
                </div>
              </div>

              <div className="w-full h-24 overflow-hidden">
                <svg
                  viewBox="0 0 460 110"
                  className="w-full h-full"
                  role="img"
                  aria-label="Simulated 12-Lead ECG Waveform"
                >
                  {/* Clinical Grid Lines */}
                  <defs>
                    <pattern id="ecgGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path
                        d="M 20 0 L 0 0 0 20"
                        fill="none"
                        stroke="rgba(148, 163, 184, 0.08)"
                        strokeWidth="1"
                      />
                    </pattern>
                  </defs>
                  <rect width="460" height="110" fill="url(#ecgGrid)" />
                  <motion.path
                    key={selectedLead}
                    d={activeLeadData.path}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.4 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Right Column: Aligarh Home ECG & Cardiac Package Controls */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between gap-4 flex-wrap mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-400">
                  Dr. Shastri Diagnostics · Cardiac & ECG Unit
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-orange-400" />
                  <span>{DSD_FLAGSHIP_INFO.shortAddress}</span>
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
                12-Lead Portable ECG at Home or Ramghat Road Lab
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed max-w-2xl">
                Chest discomfort, palpitations, or pre-surgical clearance? Our trained cardiac technicians bring a hospital-grade 12-lead digital ECG machine directly to your Aligarh doorstep within 60 minutes—with physician-reviewed PDF tracings in 30 minutes.
              </p>

              {/* Mode Switcher */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setServiceMode('home')}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    serviceMode === 'home'
                      ? 'bg-orange-600/15 border-orange-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-orange-400">DOORSTEP ECG</span>
                    <span className="font-mono font-extrabold text-base text-white tabular-nums">
                      ₹{homeEcgPkg.discountedPrice}
                    </span>
                  </div>
                  <div className="text-sm font-bold mt-1">{homeEcgPkg.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    10-electrode 12-lead scan · Report in 30 mins
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setServiceMode('combo')}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    serviceMode === 'combo'
                      ? 'bg-orange-600/15 border-orange-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-400">ECG + BLOOD PANEL</span>
                    <span className="font-mono font-extrabold text-base text-white tabular-nums">
                      ₹{comboEcgPkg.discountedPrice}
                    </span>
                  </div>
                  <div className="text-sm font-bold mt-1">{comboEcgPkg.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    12-Lead ECG + Lipid Profile + hs-CRP (18 Params)
                  </div>
                </button>
              </div>

              {/* Clinical Steps */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-800 text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-orange-400 shrink-0" />
                    <span>60-Min Home Arrival</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Covers Ramghat Rd, Kishanpur, Civil Lines & Marris Rd.
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Zero Hospital Queues</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    5-minute painless portable 12-lead resting scan in bed.
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>MD Verified Trace</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Digital waveform + clinical interpretation on WhatsApp.
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Action Row */}
            <div className="pt-5 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-400">Selected Cardiac Service</div>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold text-white font-mono tabular-nums">
                    ₹{activePkg.discountedPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-sm line-through text-slate-500 font-mono tabular-nums">
                    ₹{activePkg.originalPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-bold text-emerald-400">
                    Save {activePkg.discountPercent}%
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onInspectPackage(activePkg)}
                  className="px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  View ECG Prep
                </button>

                <button
                  type="button"
                  onClick={() => onAddToCart(activePkg)}
                  className={`px-6 py-3 rounded-xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 ${
                    isInCart
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-orange-600 hover:bg-orange-500 text-white shadow-lg shadow-orange-600/25'
                  }`}
                >
                  {isInCart ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added to Booking Cart</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Book {serviceMode === 'home' ? 'Home ECG' : 'Cardiac Shield'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
