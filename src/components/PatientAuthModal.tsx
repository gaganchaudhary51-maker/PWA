import React, { useState } from 'react';
import {
  X,
  Lock,
  ShieldCheck,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  UserCheck,
  Loader2,
  Webhook,
} from 'lucide-react';
import { PatientAuthSession } from '../types/diagnostic';
import {
  requestPatientOtp,
  verifyPatientOtpLogin,
  logoutPatientSession,
} from '../services/crmService';
import { DSD_FLAGSHIP_INFO } from '../data/diagnosticData';

interface PatientAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: PatientAuthSession | null;
  onLoginSuccess: (session: PatientAuthSession) => void;
  onLogoutSuccess: () => void;
  onOpenCompliance?: () => void;
  promptReason?: string | null;
}

const ALIGARH_LOCALITIES = [
  'Ramghat Road, Aligarh',
  'Kishanpur / Kishan Ganj',
  'Civil Lines, Aligarh',
  'Marris Road, Aligarh',
  'Swarn Jayanti Nagar, Aligarh',
  'Atrauli / GT Road Belt',
];

export const PatientAuthModal: React.FC<PatientAuthModalProps> = ({
  isOpen,
  onClose,
  session,
  onLoginSuccess,
  onLogoutSuccess,
  onOpenCompliance,
  promptReason,
}) => {
  const [step, setStep] = useState<'identifier' | 'otp'>('identifier');
  const [identifier, setIdentifier] = useState('');
  const [fullName, setFullName] = useState('Gagan Chaudhary');
  const [locality, setLocality] = useState(ALIGARH_LOCALITIES[0]);
  const [challengeId, setChallengeId] = useState('');
  const [maskedIdentifier, setMaskedIdentifier] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | undefined>(undefined);
  const [otpCode, setOtpCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const res = await requestPatientOtp(identifier);
      setChallengeId(res.challengeId);
      setMaskedIdentifier(res.maskedIdentifier);
      setPreviewOtp(res.previewOtp);
      setStep('otp');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to generate verification OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const verifiedSession = await verifyPatientOtpLogin({
        challengeId,
        otpCode,
        identifier,
        fullName,
        locality,
      });
      onLoginSuccess(verifiedSession);
      setStep('identifier');
      setOtpCode('');
      setPreviewOtp(undefined);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Verification failed. Check your 6-digit OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutPatientSession(session?.token || null);
    onLogoutSuccess();
    setStep('identifier');
    setOtpCode('');
    setPreviewOtp(undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden my-auto border border-slate-200">
        {/* Header */}
        <div className="bg-[#090D16] text-white p-5 sm:p-6 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-orange-400 uppercase tracking-wider mb-1">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>DSD Patient Auth &amp; CRM Sync</span>
            </div>
            <h2 className="font-display text-lg font-extrabold text-white">
              {session ? 'Active Patient Portal Session' : 'Patient Login & Report Access'}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {DSD_FLAGSHIP_INFO.shortAddress} · Bearer Memory Session
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
            aria-label="Close patient login modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-xs">
          {promptReason && !session && (
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-[#0F3D6E] font-medium">
              {promptReason}
            </div>
          )}

          {session ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-900">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    <span>Verified Session Active</span>
                  </span>
                  <span className="font-mono font-bold text-emerald-700">
                    {session.patientId}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-200/70 text-[11px]">
                  <div>
                    <div className="text-emerald-700/80">Patient Name</div>
                    <div className="font-bold text-emerald-950">{session.fullName}</div>
                  </div>
                  <div>
                    <div className="text-emerald-700/80">Verified Contact</div>
                    <div className="font-mono font-bold text-emerald-950">{session.identifier}</div>
                  </div>
                  <div>
                    <div className="text-emerald-700/80">Aligarh Zone</div>
                    <div className="font-bold text-emerald-950">{session.locality}</div>
                  </div>
                  <div>
                    <div className="text-emerald-700/80">CRM Telemetry</div>
                    <div className="font-bold text-emerald-950">Signed HMAC-SHA256</div>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 leading-relaxed">
                Your session token is held strictly in browser runtime memory (never written to plain storage) and automatically tags downloads, bookings, and AI Smart Reports in DSD’s central CRM ledger.
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                {onOpenCompliance && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCompliance();
                    }}
                    className="flex-1 min-h-[42px] px-4 py-2.5 rounded-xl bg-[#0F3D6E] hover:bg-[#0B2D52] text-white font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Webhook className="w-4 h-4 text-orange-400" />
                    <span>CRM Webhook &amp; Ledger</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[42px] px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : step === 'identifier' ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Patient Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="Enter patient name"
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  10-Digit Mobile or Email
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  placeholder="10-digit mobile or patient@email.com"
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Aligarh Locality
                </label>
                <select
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]"
                >
                  {ALIGARH_LOCALITIES.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[44px] py-3 rounded-xl bg-[#0F3D6E] hover:bg-[#0B2D52] text-white font-bold flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4 text-orange-400" />
                )}
                <span>{isLoading ? 'Generating OTP...' : 'Send Verification OTP'}</span>
              </button>

              <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Verifies identity for certified report downloads and syncs bookings with the DSD CRM webhook layer.
                </span>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">
                  OTP issued for <span className="font-mono">{maskedIdentifier}</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Enter the 6-digit verification code below to activate your patient portal session.
                </p>
                {previewOtp && (
                  <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#0F3D6E]">
                      Preview Environment OTP:
                    </span>
                    <button
                      type="button"
                      onClick={() => setOtpCode(previewOtp)}
                      className="font-mono font-extrabold text-orange-600 hover:underline"
                    >
                      {previewOtp} (Tap to Fill)
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  6-Digit Verification OTP
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                    maxLength={6}
                    placeholder="••••••"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 font-mono text-sm tracking-[0.25em] font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setStep('identifier');
                    setErrorMsg(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading || otpCode.length !== 6}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>{isLoading ? 'Verifying...' : 'Verify & Sign In'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
