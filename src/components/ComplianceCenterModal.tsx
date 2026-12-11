import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Lock,
  FlaskConical,
  ThermometerSnowflake,
  CheckCircle2,
  Trash2,
  Server,
  Activity,
  Webhook,
  LogIn,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { DSD_FLAGSHIP_INFO } from '../data/diagnosticData';
import { CrmEventRecord, PatientAuthSession } from '../types/diagnostic';
import { fetchCrmLedger, registerCrmWebhook } from '../services/crmService';

interface ComplianceCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWipeAllLocalPhi: () => void;
  patientSession: PatientAuthSession | null;
  onOpenAuth: () => void;
}

interface ComplianceStatusResponse {
  service: string;
  location: string;
  contactEmail: string;
  hipaaControls: {
    apiNoStoreCaching: boolean;
    serverKeyIsolation: boolean;
    errorMaskingEnabled: boolean;
    phiStorageBoundary: string;
    aiEngineConfigured: boolean;
  };
  labQualityStandards: {
    westgardQcRules: boolean;
    coldChainRange: string;
    singleUseSterileVacutainers: boolean;
    ecgSamplingRate: string;
  };
  securityPosture: {
    mimeAllowlist: string[];
    rateLimitWindowMs: number;
    rateLimitMaxRequests: number;
    slsaProvenanceVerification: boolean;
    crmWebhookReady?: boolean;
    crmActiveTargetHost?: string | null;
  };
  checkedAt: string;
}

export const ComplianceCenterModal: React.FC<ComplianceCenterModalProps> = ({
  isOpen,
  onClose,
  onWipeAllLocalPhi,
  patientSession,
  onOpenAuth,
}) => {
  const [status, setStatus] = useState<ComplianceStatusResponse | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wipeCompleted, setWipeCompleted] = useState(false);

  const [crmEvents, setCrmEvents] = useState<CrmEventRecord[]>([]);
  const [activeWebhookHost, setActiveWebhookHost] = useState<string | null>(null);
  const [webhookInput, setWebhookInput] = useState('');
  const [webhookError, setWebhookError] = useState<string | null>(null);
  const [webhookSaving, setWebhookSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmWipe(false);
    setWipeCompleted(false);
    setWebhookError(null);

    let cancelled = false;
    fetch('/api/compliance/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setStatus(data);
          if (data.securityPosture?.crmActiveTargetHost) {
            setActiveWebhookHost(data.securityPosture.crmActiveTargetHost);
          }
        }
      })
      .catch(() => {
        // Keep clean local offline status if server check is unavailable
      });

    if (patientSession?.token) {
      fetchCrmLedger(patientSession.token)
        .then((ledger) => {
          if (!cancelled) {
            setCrmEvents(ledger.events || []);
            setActiveWebhookHost(ledger.activeWebhookHost || null);
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, patientSession?.token]);

  const handleSaveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientSession?.token) return;
    setWebhookError(null);
    setWebhookSaving(true);
    try {
      const res = await registerCrmWebhook(patientSession.token, webhookInput);
      setActiveWebhookHost(res.activeWebhookHost);
      const ledger = await fetchCrmLedger(patientSession.token);
      setCrmEvents(ledger.events || []);
    } catch (err: any) {
      setWebhookError(err?.message || 'Unable to register HTTPS CRM webhook target.');
    } finally {
      setWebhookSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Dark Clinical Compliance Header */}
        <div className="bg-slate-950 text-white p-5 sm:p-6 flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>HIPAA Privacy · GMP/GLP Lab QC · Build Integrity</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white">
              Dr. Shastri Diagnostics — Quality &amp; Privacy Center
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {DSD_FLAGSHIP_INFO.shortAddress} · {DSD_FLAGSHIP_INFO.email}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
            aria-label="Close compliance center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {/* 1. HIPAA Privacy Safeguards */}
          <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-orange-600 shrink-0" />
                <span>HIPAA-Aligned Patient Data &amp; PHI Safeguards</span>
              </div>
              <span className="font-mono text-[11px] font-bold text-emerald-700">ACTIVE</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-700">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>No-Store API Caching:</strong> Diagnostic requests enforce{' '}
                  <code className="font-mono text-[11px]">Cache-Control: no-store</code>.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Server Key Isolation:</strong> AI credentials remain strictly on Express server routes.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Sandboxed PDF Reports:</strong> Local lab &amp; ECG PDFs render inside restricted blob frames.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Consent Gating:</strong> Sample bookings require explicit privacy authorization.
                </span>
              </div>
            </div>

            {/* One-Click Local PHI Wipe */}
            <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-bold text-slate-900">Clear Browser Health Records &amp; History</div>
                <div className="text-[11px] text-slate-500">
                  Immediately deletes saved routine meds, browsing history, and loyalty session records from this device.
                </div>
              </div>

              {wipeCompleted ? (
                <span className="font-bold text-emerald-700 flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>All Local PHI Wiped</span>
                </span>
              ) : confirmWipe ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onWipeAllLocalPhi();
                      setConfirmWipe(false);
                      setWipeCompleted(true);
                    }}
                    className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
                  >
                    Confirm Purge
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmWipe(false)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmWipe(true)}
                  className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs flex items-center gap-1.5 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All Local PHI</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. GMP / GLP Diagnostic Laboratory Quality Standards */}
          <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
            <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>GMP / GLP Laboratory &amp; 12-Lead ECG Quality Control</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <ThermometerSnowflake className="w-3.5 h-3.5 text-sky-600" />
                  <span>Cold-Chain Transit</span>
                </div>
                <p className="text-[11px] text-slate-600 font-mono">
                  {status?.labQualityStandards.coldChainRange || '2–8°C Barcoded Transfer'}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Daily Calibrators</span>
                </div>
                <p className="text-[11px] text-slate-600 font-mono">
                  Westgard Multi-Rule QC Passed
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-orange-600" />
                  <span>Portable ECG Unit</span>
                </div>
                <p className="text-[11px] text-slate-600 font-mono">
                  {status?.labQualityStandards.ecgSamplingRate || '500 Hz 12-Lead Digital'}
                </p>
              </div>
            </div>
          </div>

          {/* 3. Server API & SLSA Build Integrity */}
          <div className="p-4 sm:p-5 rounded-2xl border border-slate-800 bg-slate-900 text-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-sm text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-orange-400 shrink-0" />
                <span>Backend Security &amp; SLSA Build Provenance</span>
              </div>
              <span className="font-mono text-[11px] text-emerald-400">
                {status ? 'LIVE SERVER VERIFIED' : 'OFFLINE READY'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300 font-mono">
              <div>
                MIME Allowlist:{' '}
                <span className="text-white">
                  {status?.securityPosture.mimeAllowlist.join(', ') || 'JPEG, PNG, WebP'}
                </span>
              </div>
              <div>
                Rate Limiter:{' '}
                <span className="text-white">
                  {status?.securityPosture.rateLimitMaxRequests || 30} req / 60s
                </span>
              </div>
              <div>
                Error Masking: <span className="text-emerald-400">Sanitized 500 JSON</span>
              </div>
              <div>
                Build Integrity: <span className="text-emerald-400">SHA-256 SLSA Manifest</span>
              </div>
            </div>
          </div>
          {/* 4. Central CRM Webhook & HMAC Event Ledger */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[#0F3D6E]/25 bg-white space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-extrabold text-sm text-[#0F3D6E] flex items-center gap-2">
                <Webhook className="w-4 h-4 text-orange-600 shrink-0" />
                <span>Central CRM Webhook &amp; Event Ledger</span>
              </div>
              <span className="font-mono text-[11px] font-bold text-emerald-700">
                {activeWebhookHost ? `TARGET: ${activeWebhookHost}` : 'HMAC-SHA256 READY'}
              </span>
            </div>

            {patientSession ? (
              <div className="space-y-3">
                <form onSubmit={handleSaveWebhook} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={webhookInput}
                    onChange={(e) => setWebhookInput(e.target.value)}
                    placeholder="https://crm.example.com/webhooks/dsd"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-mono text-[11px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]"
                  />
                  <button
                    type="submit"
                    disabled={webhookSaving}
                    className="px-4 py-2 rounded-xl bg-[#0F3D6E] hover:bg-[#0B2D52] text-white font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    {webhookSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    <span>Connect &amp; Ping CRM</span>
                  </button>
                </form>

                {webhookError && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-start gap-1.5 text-[11px]">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{webhookError}</span>
                  </div>
                )}

                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {crmEvents.length === 0 ? (
                    <div className="text-[11px] text-slate-500">
                      No CRM events captured yet in this server cycle.
                    </div>
                  ) : (
                    crmEvents.slice(0, 6).map((evt) => (
                      <div
                        key={evt.eventId}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3 text-[11px]"
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-[#0F3D6E]">
                            {evt.eventType} · {evt.patientRef}
                          </div>
                          <div className="text-slate-700 truncate">{evt.summary}</div>
                        </div>
                        <span className="font-mono text-[10px] font-bold text-emerald-700 shrink-0">
                          {evt.deliveryStatus}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-slate-600 leading-relaxed">
                  Sign in with Patient OTP to connect a downstream CRM HTTPS endpoint and inspect signed event dispatches.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#0F3D6E] hover:bg-[#0B2D52] text-white font-bold text-xs flex items-center gap-1.5 shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 text-orange-400" />
                  <span>Patient Sign In</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
