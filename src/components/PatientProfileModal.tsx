import React, { useState } from 'react';
import {
  X,
  Award,
  Activity,
  FlaskConical,
  Sparkles,
  SlidersHorizontal,
  ArrowUpRight,
  Gift,
  FileText,
  User,
  ShieldCheck,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { LoyaltyState, getLoyaltyProgress } from '../services/loyaltyEngine';
import { PatientHealthProfile } from '../types/recommendation';
import { LoyaltyProgressCircle } from './LoyaltyProgressCircle';

interface PatientProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  loyalty: LoyaltyState;
  profile: PatientHealthProfile;
  onEditRoutineProfile: () => void;
  onOpenReports: () => void;
  onOpenCompliance: () => void;
  onWipeAllLocalPhi: () => void;
}

export const PatientProfileModal: React.FC<PatientProfileModalProps> = ({
  isOpen,
  onClose,
  loyalty,
  profile,
  onEditRoutineProfile,
  onOpenReports,
  onOpenCompliance,
  onWipeAllLocalPhi,
}) => {
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wipedNotice, setWipedNotice] = useState(false);

  if (!isOpen) return null;

  const progress = getLoyaltyProgress(loyalty);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Dark Header with Patient Identity + Large Progress Circle */}
        <div className="bg-slate-950 text-white p-6 relative overflow-hidden shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-600 to-orange-500 flex items-center justify-center text-white font-extrabold text-base shrink-0 shadow-md">
                GC
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-400">
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span>{progress.tier} Member · DSD Rewards</span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-white truncate">
                  Gagan Chaudhary
                </h2>
                <div className="text-xs text-slate-400 truncate">
                  GaganChaudhary51@gmail.com · Age {profile.ageGroup} · {profile.gender} · Aligarh
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
              aria-label="Close patient profile"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Progress Circle + Milestone Card */}
          <div className="mt-6 p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-center gap-5">
            <LoyaltyProgressCircle
              points={progress.currentBalance}
              progressPercent={progress.progressPercent}
              size="lg"
              tone="dark"
              subtitle="DSD PTS"
            />

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-orange-400">
                Next Milestone · {progress.nextMilestone.toLocaleString('en-IN')} Pts
              </div>
              <div className="text-base sm:text-lg font-extrabold text-white">
                {progress.pointsRemaining === 0
                  ? 'Milestone Unlocked!'
                  : `${progress.pointsRemaining.toLocaleString('en-IN')} pts away from ${progress.nextRewardLabel}`}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Earn <strong className="text-white">+100 pts</strong> on every diagnostic panel and{' '}
                <strong className="text-orange-300">+150 pts</strong> on every 12-Lead ECG booking. Redeem{' '}
                <strong className="text-emerald-400">200 pts for ₹100 off</strong> directly in your cart.
              </p>

              <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-300 font-mono tabular-nums">
                <span>
                  <strong className="text-white">{loyalty.completedTestsCount}</strong> Pathology Panels
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>
                  <strong className="text-white">{loyalty.completedEcgCount}</strong> 12-Lead ECGs
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>
                  <strong className="text-white">{loyalty.lifetimePoints.toLocaleString('en-IN')}</strong> Lifetime Pts
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs flex-1">
          {/* Quick Profile & Clinical Intake Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditRoutineProfile();
              }}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50 hover:border-orange-300 hover:bg-orange-50/40 text-left flex items-start justify-between gap-3 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-900 text-orange-400 flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">Routine &amp; Meds Profile</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {profile.completed
                      ? `${profile.medications.length} meds · ${profile.dailyRoutine.workStyle}`
                      : 'Complete intake for +50 bonus pts'}
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReports();
              }}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50 hover:border-orange-300 hover:bg-orange-50/40 text-left flex items-start justify-between gap-3 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">My Diagnostic Reports</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    View &amp; download certified lab &amp; ECG PDFs
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>

          {/* Earning Rules Grid */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <FlaskConical className="w-4 h-4 text-orange-600 mx-auto mb-1" />
              <div className="font-mono font-extrabold text-sm text-slate-900">+100 Pts</div>
              <div className="text-[11px] text-slate-500">Per Lab Test</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <Activity className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
              <div className="font-mono font-extrabold text-sm text-slate-900">+150 Pts</div>
              <div className="text-[11px] text-slate-500">12-Lead ECG</div>
            </div>
            <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200">
              <Gift className="w-4 h-4 text-orange-600 mx-auto mb-1" />
              <div className="font-mono font-extrabold text-sm text-orange-700">₹100 Off</div>
              <div className="text-[11px] text-orange-800">Per 200 Pts</div>
            </div>
          </div>

          {/* HIPAA Privacy Controls & One-Click Local PHI Purge */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>HIPAA Local Privacy &amp; Lab Compliance</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCompliance();
                }}
                className="text-[11px] font-bold text-orange-600 hover:underline"
              >
                Full QC &amp; Privacy Audit
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-slate-600">
                Clinical routine medications and browsing history stay exclusively in your browser storage.
              </span>

              {wipedNotice ? (
                <span className="text-emerald-700 font-bold flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Local PHI Wiped</span>
                </span>
              ) : confirmWipe ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onWipeAllLocalPhi();
                      setConfirmWipe(false);
                      setWipedNotice(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px]"
                  >
                    Confirm Wipe
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmWipe(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmWipe(true)}
                  className="px-3 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 font-bold text-[11px] flex items-center gap-1.5 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All Local PHI &amp; History</span>
                </button>
              )}
            </div>
          </div>

          {/* Points Ledger */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Completed Test &amp; ECG Points Activity
              </h3>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {loyalty.transactions.length} Entries
              </span>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden">
              {loyalty.transactions.map((txn) => (
                <div
                  key={txn.id}
                  className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        txn.category === 'ecg'
                          ? 'bg-emerald-50 text-emerald-600'
                          : txn.category === 'redeemed'
                          ? 'bg-slate-100 text-slate-700'
                          : txn.category === 'bonus'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-orange-50 text-orange-600'
                      }`}
                    >
                      {txn.category === 'ecg' ? (
                        <Activity className="w-4 h-4" />
                      ) : txn.category === 'bonus' ? (
                        <Sparkles className="w-4 h-4" />
                      ) : txn.category === 'redeemed' ? (
                        <Gift className="w-4 h-4" />
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{txn.title}</div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {txn.date}
                        {txn.orderId ? ` · ${txn.orderId}` : ''}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`font-mono font-extrabold text-sm tabular-nums shrink-0 ${
                      txn.points >= 0 ? 'text-emerald-700' : 'text-slate-700'
                    }`}
                  >
                    {txn.points >= 0 ? `+${txn.points}` : txn.points} pts
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
