import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Sparkles,
  Volume2,
  Square,
  AlertCircle,
  Loader2,
  TrendingUp,
  Languages,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import {
  CrmEventRecord,
  DiagnosticReport,
  ParameterResult,
  PatientAuthSession,
  SmartReportExplanation,
} from '../types/diagnostic';

interface SmartReportGraphAndVoiceProps {
  report: DiagnosticReport;
  patientSession: PatientAuthSession | null;
  onOpenAuth: () => void;
  onTrackCrmEvent: (
    eventType: CrmEventRecord['eventType'],
    summary: string,
    metadata?: Record<string, unknown>
  ) => void;
}

function getGaugePositionPercent(param: ParameterResult): number {
  const val = param.numericValue ?? 0;
  const min = param.minNormal ?? 0;
  const max = param.maxNormal ?? 100;
  const span = Math.max(max - min, 0.001);
  // Display window spans from [min - 0.5*span] (0%) to [max + 0.5*span] (100%)
  // Normal zone always maps smoothly to 25%..75%
  const viewMin = min - span * 0.5;
  const viewMax = max + span * 0.5;
  const pct = ((val - viewMin) / Math.max(viewMax - viewMin, 0.001)) * 100;
  return Math.max(4, Math.min(96, pct));
}

function buildFallbackSpeechScript(report: DiagnosticReport, lang: 'en' | 'hi'): string {
  const flagged = report.parameterResults.filter((p) => p.status !== 'Normal');
  if (lang === 'hi') {
    const flaggedHindi =
      flagged.length > 0
        ? `ध्यान देने योग्य पैरामीटर: ${flagged
            .slice(0, 3)
            .map((p) => `${p.parameterName} ${p.resultValue} ${p.unit}`)
            .join(', ')} हैं।`
        : 'सभी जाँचे गए पैरामीटर सामान्य सीमा के भीतर हैं।';
    return `नमस्ते ${report.patientName} जी, डॉ. शास्त्री डायग्नोस्टिक्स अलीगढ़ से आपकी ${report.testName} रिपोर्ट तैयार है। ${flaggedHindi} कृपया सटीक सलाह के लिए अपने डॉक्टर से परामर्श करें।`;
  }

  const flaggedEn =
    flagged.length > 0
      ? `Values needing review include ${flagged
          .slice(0, 3)
          .map((p) => `${p.parameterName} at ${p.resultValue} ${p.unit}`)
          .join(', ')}.`
      : 'All tested biomarkers are comfortably within biological reference intervals.';
  return `Hello ${report.patientName}, here is your ${report.testName} summary from Dr. Shastri Diagnostics Aligarh. ${flaggedEn} Please correlate findings with your consulting physician.`;
}

export const SmartReportGraphAndVoice: React.FC<SmartReportGraphAndVoiceProps> = ({
  report,
  patientSession,
  onOpenAuth,
  onTrackCrmEvent,
}) => {
  const numericParams = useMemo(
    () =>
      report.parameterResults.filter(
        (p) =>
          typeof p.numericValue === 'number' &&
          typeof p.minNormal === 'number' &&
          typeof p.maxNormal === 'number'
      ),
    [report.parameterResults]
  );

  const trendParams = useMemo(
    () => numericParams.filter((p) => Array.isArray(p.history) && p.history.length >= 2),
    [numericParams]
  );

  const [selectedTrendName, setSelectedTrendName] = useState<string>(
    trendParams[0]?.parameterName || ''
  );
  const [langMode, setLangMode] = useState<'bilingual' | 'en' | 'hi'>('bilingual');
  const [explanation, setExplanation] = useState<SmartReportExplanation | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);

  const [isSpeakingLang, setIsSpeakingLang] = useState<'en' | 'hi' | null>(null);
  const [activeAudioLang, setActiveAudioLang] = useState<'en' | 'hi' | null>(null);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Reset AI explanation & audio player cleanly when switching reports
  useEffect(() => {
    setSelectedTrendName(trendParams[0]?.parameterName || '');
    setExplanation(null);
    setExplainError(null);
    setVoiceError(null);
    setAudioDataUrl(null);
    setActiveAudioLang(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  }, [report.id, trendParams]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const selectedTrendParam =
    trendParams.find((p) => p.parameterName === selectedTrendName) || trendParams[0] || null;

  const handleGenerateSmartExplanation = async () => {
    setIsExplaining(true);
    setExplainError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (patientSession?.token) {
        headers.Authorization = `Bearer ${patientSession.token}`;
      }

      const res = await fetch('/api/gemini/explain-report', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          reportId: report.id,
          testName: report.testName,
          overallSummary: report.overallSummary,
          parameterResults: report.parameterResults,
          language: langMode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to generate AI Smart Report explanation.');
      }

      setExplanation(data);
      onTrackCrmEvent(
        'report.ai_explained',
        `Viewed bilingual AI Smart Report (${langMode}) for ${report.id}`,
        { reportId: report.id, language: langMode }
      );
    } catch (err: any) {
      setExplainError(err?.message || 'Unable to connect to Smart Report AI endpoint.');
    } finally {
      setIsExplaining(false);
    }
  };

  const handleStopVoice = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setActiveAudioLang(null);
  };

  const handleSpeakReport = async (lang: 'en' | 'hi') => {
    if (activeAudioLang === lang) {
      handleStopVoice();
      return;
    }

    handleStopVoice();
    setIsSpeakingLang(lang);
    setVoiceError(null);

    const scriptText =
      lang === 'hi'
        ? explanation?.voiceScriptHi ||
          explanation?.hindiSummary ||
          buildFallbackSpeechScript(report, 'hi')
        : explanation?.voiceScriptEn ||
          explanation?.englishSummary ||
          buildFallbackSpeechScript(report, 'en');

    try {
      const res = await fetch('/api/gemini/speak-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scriptText,
          language: lang,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Voice narration service returned an error.');
      }

      if (!data.audioBase64) {
        throw new Error('Empty audio payload received from TTS engine.');
      }

      const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      setAudioDataUrl(dataUrl);

      const audio = new Audio(dataUrl);
      audioRef.current = audio;
      setActiveAudioLang(lang);
      audio.onended = () => setActiveAudioLang(null);
      audio.onerror = () => {
        setActiveAudioLang(null);
        setVoiceError('Browser could not decode returned audio stream.');
      };
      await audio.play();
    } catch (err: any) {
      setVoiceError(err?.message || 'Unable to synthesize voice audio right now.');
    } finally {
      setIsSpeakingLang(null);
    }
  };

  // Compute SVG points for selected 3-visit biomarker trend
  const trendChart = useMemo(() => {
    if (!selectedTrendParam?.history || selectedTrendParam.history.length < 2) return null;
    const pts = selectedTrendParam.history;
    const minNorm = selectedTrendParam.minNormal ?? 0;
    const maxNorm = selectedTrendParam.maxNormal ?? 100;

    const allVals = [...pts.map((p) => p.value), minNorm, maxNorm];
    const rawMin = Math.min(...allVals);
    const rawMax = Math.max(...allVals);
    const pad = Math.max((rawMax - rawMin) * 0.22, 1);
    const yMin = rawMin - pad;
    const yMax = rawMax + pad;

    const width = 440;
    const height = 148;
    const leftPad = 36;
    const rightPad = 24;
    const topPad = 18;
    const bottomPad = 28;
    const plotW = width - leftPad - rightPad;
    const plotH = height - topPad - bottomPad;

    const toY = (v: number) =>
      topPad + plotH - ((v - yMin) / Math.max(yMax - yMin, 0.001)) * plotH;

    const mapped = pts.map((pt, idx) => ({
      ...pt,
      x: leftPad + (idx / Math.max(pts.length - 1, 1)) * plotW,
      y: toY(pt.value),
    }));

    const normTopY = toY(maxNorm);
    const normBottomY = toY(minNorm);
    const pathD = mapped
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    return { width, height, leftPad, rightPad, plotW, mapped, normTopY, normBottomY, pathD };
  }, [selectedTrendParam]);

  return (
    <div className="p-5 sm:p-7 space-y-6 bg-[#F8FAFC]">
      {/* 1. Interactive Biological Reference Range Gauges */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3D6E] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-orange-600" />
              <span>Interactive Biomarker Reference Gauges</span>
            </div>
            <h3 className="font-display text-base font-extrabold text-slate-900 mt-0.5">
              {report.testName} · Visual Range Map
            </h3>
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            Green Band = Biological Normal Interval
          </div>
        </div>

        {numericParams.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
            This uploaded document does not include structured numeric biomarkers. Use the AI Bilingual Counselor below for narrative review.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {numericParams.map((param) => {
              const pct = getGaugePositionPercent(param);
              const isOut = param.status !== 'Normal';
              return (
                <div
                  key={param.parameterName}
                  className={`p-3.5 rounded-xl border space-y-2.5 ${
                    isOut ? 'border-amber-200 bg-amber-50/40' : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{param.parameterName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        Ref: {param.referenceRange}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-extrabold text-sm text-slate-900 tabular-nums">
                        {param.resultValue}{' '}
                        <span className="text-[11px] font-normal text-slate-500">{param.unit}</span>
                      </div>
                      <div
                        className={`text-[10px] font-mono font-extrabold uppercase ${
                          param.status === 'High' || param.status === 'Critical'
                            ? 'text-red-700'
                            : param.status === 'Low'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {param.status}
                      </div>
                    </div>
                  </div>

                  {/* Low / Normal / High Tri-Zone Visual Bar */}
                  <div className="relative h-3 rounded-full overflow-hidden flex bg-slate-200">
                    <div className="w-1/4 bg-amber-200/80" title="Below Reference" />
                    <div className="w-1/2 bg-emerald-400/80" title="Normal Reference Band" />
                    <div className="w-1/4 bg-red-300/85" title="Above Reference" />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#090D16] border-2 border-white shadow-sm"
                      style={{ left: `${pct}%` }}
                      title={`Observed: ${param.resultValue} ${param.unit}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. 3-Visit Historical Biomarker Sparkline Graph */}
      {trendChart && selectedTrendParam && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3D6E] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>Multi-Visit Biomarker Trajectory</span>
              </div>
              <h4 className="font-display text-sm font-extrabold text-slate-900 mt-0.5">
                {selectedTrendParam.parameterName} ({selectedTrendParam.unit})
              </h4>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {trendParams.map((tp) => (
                <button
                  key={tp.parameterName}
                  type="button"
                  onClick={() => setSelectedTrendName(tp.parameterName)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                    selectedTrendParam.parameterName === tp.parameterName
                      ? 'bg-[#0F3D6E] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tp.parameterName}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#090D16] p-4 text-white">
            <svg
              viewBox={`0 0 ${trendChart.width} ${trendChart.height}`}
              className="w-full h-40 overflow-visible"
              role="img"
              aria-label={`${selectedTrendParam.parameterName} trend chart`}
            >
              {/* Shaded Normal Reference Band */}
              <rect
                x={trendChart.leftPad}
                y={Math.min(trendChart.normTopY, trendChart.normBottomY)}
                width={trendChart.plotW}
                height={Math.max(Math.abs(trendChart.normBottomY - trendChart.normTopY), 4)}
                fill="rgba(16, 185, 129, 0.14)"
                stroke="rgba(16, 185, 129, 0.35)"
                strokeDasharray="4 4"
              />

              {/* Trend Polyline */}
              <path
                d={trendChart.pathD}
                fill="none"
                stroke="#F97316"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data Points + Date / Value Labels */}
              {trendChart.mapped.map((pt, i) => (
                <g key={pt.date + i}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="5.5"
                    fill={i === trendChart.mapped.length - 1 ? '#10B981' : '#F97316'}
                    stroke="#090D16"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {pt.value}
                  </text>
                  <text
                    x={pt.x}
                    y={trendChart.height - 6}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {pt.date}
                  </text>
                </g>
              ))}
            </svg>
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800">
              <span>Shaded emerald zone: Biological Normal ({selectedTrendParam.referenceRange})</span>
              <span className="font-mono text-emerald-400">Latest: {selectedTrendParam.resultValue}</span>
            </div>
          </div>
        </div>
      )}

      {/* 3. AI Bilingual Smart Report & Voice Audio Player */}
      <div className="bg-white rounded-2xl border border-[#0F3D6E]/25 p-5 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-orange-600 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Bilingual Smart Report · English &amp; हिंदी Voice</span>
            </div>
            <h4 className="font-display text-base font-extrabold text-slate-900 mt-0.5">
              Understand Your Biomarkers in Simple Text &amp; Voice
            </h4>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-[11px]">
              {(
                [
                  { id: 'bilingual', label: 'EN + हिंदी' },
                  { id: 'en', label: 'English' },
                  { id: 'hi', label: 'हिंदी' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLangMode(opt.id)}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                    langMode === opt.id
                      ? 'bg-[#0F3D6E] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleGenerateSmartExplanation}
              disabled={isExplaining}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F3D6E] hover:bg-[#0B2D52] text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-60"
            >
              {isExplaining ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Languages className="w-4 h-4 text-orange-400" />
              )}
              <span>
                {isExplaining ? 'Analyzing Report...' : 'Explain in English & हिंदी'}
              </span>
            </button>
          </div>
        </div>

        {/* Voice Playback Controls Bar */}
        <div className="p-3.5 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-orange-400 shrink-0" />
              <span>AI Clinical Audio Counselor (24kHz Natural Speech)</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Tap English or Hindi below to hear a calm voice walkthrough for you or family elders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSpeakReport('en')}
              disabled={isSpeakingLang !== null}
              className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeAudioLang === 'en'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
              }`}
            >
              {isSpeakingLang === 'en' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : activeAudioLang === 'en' ? (
                <Square className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-orange-400" />
              )}
              <span>{activeAudioLang === 'en' ? 'Stop English' : 'Listen in English'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSpeakReport('hi')}
              disabled={isSpeakingLang !== null}
              className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeAudioLang === 'hi'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-orange-600 hover:bg-orange-500 text-white'
              }`}
            >
              {isSpeakingLang === 'hi' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : activeAudioLang === 'hi' ? (
                <Square className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
              <span>{activeAudioLang === 'hi' ? 'रोकें (Stop)' : 'हिंदी में सुनें'}</span>
            </button>
          </div>
        </div>

        {audioDataUrl && (
          <div className="pt-1">
            <audio controls src={audioDataUrl} className="w-full h-10" />
          </div>
        )}

        {(explainError || voiceError) && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">AI Explanation / Voice Notice</div>
              <p className="mt-0.5">{explainError || voiceError}</p>
            </div>
          </div>
        )}

        {explanation && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-display font-extrabold text-sm text-slate-900">
                {explanation.headline}
              </div>
              <span
                className={`text-[11px] font-mono font-extrabold uppercase ${
                  explanation.doctorPriority === 'Immediate Attention'
                    ? 'text-red-700'
                    : explanation.doctorPriority === 'Physician Review Advised'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                {explanation.doctorPriority}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {(langMode === 'bilingual' || langMode === 'en') && (
                <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-200/80 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3D6E]">
                    Plain English Summary
                  </div>
                  <p className="text-slate-700 leading-relaxed">{explanation.englishSummary}</p>
                </div>
              )}

              {(langMode === 'bilingual' || langMode === 'hi') && (
                <div className="p-4 rounded-xl bg-orange-50/70 border border-orange-200/80 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                    सरल हिंदी सारांश (Hindi Summary)
                  </div>
                  <p className="text-slate-800 leading-relaxed">{explanation.hindiSummary}</p>
                </div>
              )}
            </div>

            {explanation.biomarkerInsights?.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Key Biomarker Insights
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {explanation.biomarkerInsights.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-slate-200 bg-white space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 font-bold text-slate-900">
                        <span>{item.parameter}</span>
                        <span className="font-mono text-[10px] text-orange-700 uppercase">
                          {item.status}
                        </span>
                      </div>
                      {(langMode === 'bilingual' || langMode === 'en') && (
                        <p className="text-slate-600 leading-relaxed">{item.englishNote}</p>
                      )}
                      {(langMode === 'bilingual' || langMode === 'hi') && (
                        <p className="text-slate-800 leading-relaxed">{item.hindiNote}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {explanation.lifestyleActions?.length > 0 && (
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2 text-xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  Practical Aligarh Household Lifestyle Steps
                </div>
                <ul className="space-y-1.5 text-emerald-950">
                  {explanation.lifestyleActions.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {!patientSession && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Sign in via OTP to attach Smart Report events directly to your Patient CRM ID.</span>
            <button
              type="button"
              onClick={onOpenAuth}
              className="font-bold text-[#0F3D6E] hover:underline inline-flex items-center gap-1"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Patient Sign In</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
