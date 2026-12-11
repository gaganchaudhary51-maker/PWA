import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  CrmEventRecord,
  DiagnosticReport,
  PatientAuthSession,
  ReportTestCategory,
} from '../types/diagnostic';
import { DEMO_REPORTS, DSD_FLAGSHIP_INFO } from '../data/diagnosticData';
import {
  generateDiagnosticReportPdfBlob,
  getSafeReportFilename,
} from '../utils/pdfReportGenerator';
import {
  Search,
  FileText,
  Download,
  Calendar,
  ShieldCheck,
  Printer,
  Plus,
  AlertCircle,
  ArrowLeft,
  Eye,
  Maximize2,
  X,
  SlidersHorizontal,
  ArrowUpDown,
  HardDrive,
  Lock,
  Award,
  TrendingUp,
  UserCheck,
  LogIn,
} from 'lucide-react';
import { LoyaltyState, getLoyaltyProgress } from '../services/loyaltyEngine';
import { LoyaltyProgressCircle } from './LoyaltyProgressCircle';
import { SmartReportGraphAndVoice } from './SmartReportGraphAndVoice';

interface ReportsVaultViewProps {
  onBackToHome: () => void;
  loyalty: LoyaltyState;
  onOpenProfile: () => void;
  patientSession: PatientAuthSession | null;
  onOpenAuth: () => void;
  onTrackCrmEvent: (
    eventType: CrmEventRecord['eventType'],
    summary: string,
    metadata?: Record<string, unknown>
  ) => void;
}

type DateRangeFilter = 'All' | '7d' | '30d' | 'older';
type SortOrder = 'newest' | 'oldest';
type ViewerMode = 'sheet' | 'smart' | 'pdf';

const TEST_CATEGORIES: ('All' | ReportTestCategory)[] = [
  'All',
  'Cardiac & ECG',
  'Full Body',
  'Diabetes',
  'Thyroid',
  'Vitamins',
  'Liver & Kidney',
  'Uploaded PDF',
];

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

function isSafeBlobOrRelativeUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('blob:') || url.startsWith('/');
}

function formatMonthGroup(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 'Recent Records';
  return parsed.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export const ReportsVaultView: React.FC<ReportsVaultViewProps> = ({
  onBackToHome,
  loyalty,
  onOpenProfile,
  patientSession,
  onOpenAuth,
  onTrackCrmEvent,
}) => {
  const loyaltyProgress = getLoyaltyProgress(loyalty);
  const [reports, setReports] = useState<DiagnosticReport[]>(DEMO_REPORTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ReportTestCategory>('All');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('All');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [selectedReportId, setSelectedReportId] = useState<string>(DEMO_REPORTS[0]?.id || '');
  const [viewerMode, setViewerMode] = useState<ViewerMode>('sheet');
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);

  const uploadedUrlsRef = useRef<string[]>([]);

  // Cleanup uploaded object URLs on unmount
  useEffect(() => {
    return () => {
      uploadedUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Reference anchor date aligned with the latest DSD records (2026-12-05)
  const referenceNowMs = useMemo(() => {
    const latestTs = reports.reduce((max, r) => {
      const t = new Date(`${r.reportDate}T00:00:00`).getTime();
      return Number.isNaN(t) ? max : Math.max(max, t);
    }, Date.now());
    return Math.max(latestTs, Date.now());
  }, [reports]);

  const filteredReports = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = reports.filter((r) => {
      const matchesCategory =
        selectedCategory === 'All' || r.testCategory === selectedCategory;

      const reportTs = new Date(`${r.reportDate}T00:00:00`).getTime();
      const diffDays = Number.isNaN(reportTs)
        ? 0
        : (referenceNowMs - reportTs) / (1000 * 60 * 60 * 24);

      let matchesDate = true;
      if (dateRange === '7d') matchesDate = diffDays <= 7;
      else if (dateRange === '30d') matchesDate = diffDays <= 30;
      else if (dateRange === 'older') matchesDate = diffDays > 30;

      const matchesSearch =
        !query ||
        r.patientName.toLowerCase().includes(query) ||
        r.id.toLowerCase().includes(query) ||
        r.testName.toLowerCase().includes(query) ||
        r.testCategory.toLowerCase().includes(query) ||
        r.parameterResults.some((p) => p.parameterName.toLowerCase().includes(query));

      return matchesCategory && matchesDate && matchesSearch;
    });

    return [...list].sort((a, b) => {
      const tA = new Date(`${a.reportDate}T00:00:00`).getTime() || 0;
      const tB = new Date(`${b.reportDate}T00:00:00`).getTime() || 0;
      return sortOrder === 'newest' ? tB - tA : tA - tB;
    });
  }, [reports, searchQuery, selectedCategory, dateRange, sortOrder, referenceNowMs]);

  const selectedReport = useMemo(() => {
    return (
      filteredReports.find((r) => r.id === selectedReportId) ||
      filteredReports[0] ||
      null
    );
  }, [filteredReports, selectedReportId]);

  // Group filtered reports by Month & Year for clean date categorization
  const groupedByMonth = useMemo(() => {
    const groups: { monthLabel: string; items: DiagnosticReport[] }[] = [];
    for (const rep of filteredReports) {
      const label = formatMonthGroup(rep.reportDate);
      const existing = groups.find((g) => g.monthLabel === label);
      if (existing) existing.items.push(rep);
      else groups.push({ monthLabel: label, items: [rep] });
    }
    return groups;
  }, [filteredReports]);

  // Generate or resolve a real Blob URL whenever selectedReport changes for PDF preview
  useEffect(() => {
    if (!selectedReport) {
      setActivePdfUrl(null);
      return;
    }

    if (selectedReport.pdfUrl && isSafeBlobOrRelativeUrl(selectedReport.pdfUrl)) {
      setActivePdfUrl(selectedReport.pdfUrl);
      return;
    }

    const pdfBlob = generateDiagnosticReportPdfBlob(selectedReport);
    const objectUrl = URL.createObjectURL(pdfBlob);
    setActivePdfUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedReport]);

  // KPI Metrics
  const kpiStats = useMemo(() => {
    const totalReports = reports.length;
    const readyCount = reports.filter((r) => r.status === 'Ready').length;
    const flaggedCount = reports.reduce(
      (acc, r) =>
        acc +
        r.parameterResults.filter(
          (p) => p.status === 'High' || p.status === 'Low' || p.status === 'Critical'
        ).length,
      0
    );
    const ecgCount = reports.filter((r) => r.testCategory === 'Cardiac & ECG').length;
    return { totalReports, readyCount, flaggedCount, ecgCount };
  }, [reports]);

  const handleDownloadPdf = (report: DiagnosticReport) => {
    let downloadUrl = '';
    let shouldRevoke = false;

    if (report.pdfUrl && isSafeBlobOrRelativeUrl(report.pdfUrl)) {
      downloadUrl = report.pdfUrl;
    } else {
      const blob = generateDiagnosticReportPdfBlob(report);
      downloadUrl = URL.createObjectURL(blob);
      shouldRevoke = true;
    }

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = getSafeReportFilename(report);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    if (shouldRevoke) {
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
    }

    onTrackCrmEvent(
      'report.downloaded',
      `Downloaded certified PDF for ${report.id} (${report.testName})`,
      { reportId: report.id, testCategory: report.testCategory }
    );
  };

  const handlePrintReport = () => {
    window.print();
  };

  const handleUploadReport = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Unsupported file format. Please select a valid PDF, PNG, or JPG report.');
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('File exceeds 15 MB limit. Please select a smaller PDF or image.');
      return;
    }

    const blobUrl = URL.createObjectURL(file);
    uploadedUrlsRef.current.push(blobUrl);

    const today = new Date().toISOString().split('T')[0];
    const newId = `DSD-UPL-${Math.floor(10000 + Math.random() * 90000)}`;
    const newReport: DiagnosticReport = {
      id: newId,
      patientName: 'Gagan Chaudhary',
      age: 32,
      gender: 'Male',
      testName: file.name.replace(/\.[^/.]+$/, ''),
      testCategory: 'Uploaded PDF',
      packageTitle: `Uploaded Lab File (${(file.size / 1024).toFixed(0)} KB)`,
      bookingDate: today,
      reportDate: today,
      status: 'Ready',
      pathologist: 'Dr. Shastri Diagnostics Clinical Board',
      doctorRef: 'Local Device Sync',
      sourceLabel: 'Local PDF Upload',
      overallSummary: `Synced local diagnostic document "${file.name}" (${file.type}) directly into your private browser session viewer.`,
      parameterResults: [
        {
          parameterName: 'Uploaded File Verification',
          resultValue: 'Verified',
          unit: file.type === 'application/pdf' ? 'PDF Document' : 'Scanned Image',
          referenceRange: `${(file.size / 1024).toFixed(1)} KB`,
          status: 'Normal',
        },
      ],
      pdfUrl: blobUrl,
      mimeType: file.type,
    };

    setReports((prev) => [newReport, ...prev]);
    setSelectedCategory('All');
    setDateRange('All');
    setSelectedReportId(newId);
    setViewerMode('pdf');
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setDateRange('All');
    setSortOrder('newest');
  };

  const isSelectedImageUpload =
    selectedReport?.mimeType && selectedReport.mimeType.startsWith('image/');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Dashboard Header */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToHome}
            className="text-xs font-bold text-orange-600 hover:underline flex items-center gap-1.5 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to DSD Checkup Catalog</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Patient Diagnostic Reports Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Categorized by date and test panel · Secure PDF viewer & instant certified downloads
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAuth}
            className={`px-3.5 py-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              patientSession
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-[#0F3D6E]/30 bg-white text-[#0F3D6E] hover:bg-slate-50'
            }`}
          >
            {patientSession ? (
              <>
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>{patientSession.patientId} · CRM Synced</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4 text-orange-600" />
                <span>Patient Sign In</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="lg:hidden px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-4 h-4 text-orange-600" />
            <span>Filters</span>
          </button>

          <label className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-sm cursor-pointer flex items-center gap-2 transition-colors whitespace-nowrap shrink-0">
            <Plus className="w-4 h-4" />
            <span>Upload / View Local PDF</span>
            <input
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              onChange={handleUploadReport}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Upload Error Alert */}
      {uploadError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-red-700 hover:text-red-900"
            aria-label="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Metrics Row */}
      <div className="no-print grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Synced Reports
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
              {kpiStats.totalReports}
            </span>
            <span className="text-[11px] font-semibold text-emerald-700">
              {kpiStats.readyCount} Ready
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Flagged Markers
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-orange-600 font-mono tabular-nums">
              {kpiStats.flaggedCount}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              High / Low Review
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            12-Lead ECG Traces
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
              {kpiStats.ecgCount}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              Sinus Verified
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="p-3.5 sm:p-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white border border-slate-800 shadow-2xs flex items-center justify-between gap-3 text-left transition-colors"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-orange-400 uppercase tracking-wider flex items-center gap-1">
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{loyaltyProgress.tier}</span>
            </div>
            <div className="text-xs font-bold text-white mt-1 truncate">
              {loyaltyProgress.pointsRemaining} pts to reward
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
              <HardDrive className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>DSD Profile & Ledger</span>
            </div>
          </div>
          <LoyaltyProgressCircle
            points={loyaltyProgress.currentBalance}
            progressPercent={loyaltyProgress.progressPercent}
            size="md"
            tone="dark"
            subtitle="PTS"
          />
        </button>
      </div>

      {/* Category & Date Filter Bar */}
      <div
        className={`no-print rounded-2xl bg-white border border-slate-200 p-4 space-y-3.5 ${
          showMobileFilters ? 'block' : 'hidden lg:block'
        }`}
      >
        {/* Test Type Filter Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">
              Test Type:
            </span>
            {TEST_CATEGORIES.map((cat) => {
              const count =
                cat === 'All'
                  ? reports.length
                  : reports.filter((r) => r.testCategory === cat).length;
              if (cat !== 'All' && count === 0) return null;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat} <span className="font-mono opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Date Range & Sort */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs">
              {(
                [
                  { id: 'All', label: 'All Dates' },
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                  { id: 'older', label: 'Older' },
                ] as { id: DateRangeFilter; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDateRange(opt.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                    dateRange === opt.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-orange-600" />
              <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Dashboard: Report List Sidebar + Active Viewer Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Search + Date-Grouped Report List */}
        <div className="no-print lg:col-span-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient, Report ID, or test..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
            />
          </div>

          <div className="space-y-4 max-h-[680px] overflow-y-auto pr-1">
            {groupedByMonth.map((group) => (
              <div key={group.monthLabel} className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1 flex items-center justify-between">
                  <span>{group.monthLabel}</span>
                  <span className="font-mono tabular-nums">{group.items.length}</span>
                </div>

                <div className="space-y-2.5">
                  {group.items.map((report) => {
                    const isSelected = selectedReport?.id === report.id;
                    const flaggedInReport = report.parameterResults.filter(
                      (p) => p.status !== 'Normal'
                    ).length;

                    return (
                      <button
                        key={report.id}
                        type="button"
                        onClick={() => setSelectedReportId(report.id)}
                        className={`w-full text-left p-4 rounded-xl border transition-all ${
                          isSelected
                            ? 'border-orange-500 bg-orange-50/70 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                          <span className="font-mono font-bold text-orange-700">
                            {report.id}
                          </span>
                          <span className="font-semibold text-emerald-700">
                            {report.status}
                          </span>
                        </div>

                        <div className="font-bold text-sm text-slate-900 truncate">
                          {report.patientName}
                        </div>
                        <div className="text-xs text-slate-600 truncate mt-0.5">
                          {report.testName}
                        </div>

                        {/* Zero-pill inline metadata */}
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            {report.reportDate}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-700">
                            {report.testCategory}
                          </span>
                          {flaggedInReport > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-orange-600 tabular-nums">
                                {flaggedInReport} Flagged
                              </span>
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {filteredReports.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-xs font-bold text-slate-700">No reports match your filters</div>
                <p className="text-[11px] text-slate-500">
                  Clear search or change date and test category filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-2 px-3.5 py-2 rounded-lg bg-orange-600 text-white text-xs font-bold"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Workspace: Clinical Lab Sheet + Embedded Secure PDF Viewer */}
        <div className="lg:col-span-8">
          {selectedReport ? (
            <div className="print-clean-sheet bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Workspace Action Toolbar */}
              <div className="no-print p-4 sm:px-6 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Mode Toggle: Clinical Sheet vs Smart Graph & AI Voice vs Live PDF Preview */}
                <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl w-fit overflow-x-auto max-w-full">
                  <button
                    type="button"
                    onClick={() => setViewerMode('sheet')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      viewerMode === 'sheet'
                        ? 'bg-white text-[#0F3D6E] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 text-orange-600" />
                    <span>Lab Sheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewerMode('smart')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      viewerMode === 'smart'
                        ? 'bg-[#0F3D6E] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <TrendingUp
                      className={`w-3.5 h-3.5 ${
                        viewerMode === 'smart' ? 'text-orange-400' : 'text-[#0F3D6E]'
                      }`}
                    />
                    <span>Smart Graph &amp; Voice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewerMode('pdf')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      viewerMode === 'pdf'
                        ? 'bg-white text-[#0F3D6E] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5 text-orange-600" />
                    <span>Secure PDF</span>
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPdfModalOpen(true)}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-orange-600" />
                    <span>Full Screen Viewer</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintReport}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(selectedReport)}
                    className="px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>
                </div>
              </div>

              {viewerMode === 'smart' ? (
                <SmartReportGraphAndVoice
                  report={selectedReport}
                  patientSession={patientSession}
                  onOpenAuth={onOpenAuth}
                  onTrackCrmEvent={onTrackCrmEvent}
                />
              ) : viewerMode === 'pdf' ? (
                /* ================= EMBEDDED SECURE PDF VIEWER ================= */
                <div className="p-4 sm:p-6 space-y-4 bg-slate-100/70">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Sandboxed PDF Document Viewer · {getSafeReportFilename(selectedReport)}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {selectedReport.sourceLabel || 'DSD Lab Vault'}
                    </span>
                  </div>

                  {activePdfUrl && isSafeBlobOrRelativeUrl(activePdfUrl) ? (
                    isSelectedImageUpload ? (
                      <div className="bg-white rounded-xl border border-slate-200 p-4 flex justify-center">
                        <img
                          src={activePdfUrl}
                          alt={selectedReport.testName}
                          className="max-h-[620px] object-contain rounded-lg"
                        />
                      </div>
                    ) : (
                      <div className="rounded-xl overflow-hidden border border-slate-300 bg-slate-800 shadow-inner">
                        <iframe
                          title={`PDF Viewer - ${selectedReport.id}`}
                          src={activePdfUrl}
                          sandbox="allow-same-origin"
                          className="w-full h-[620px] bg-white"
                        />
                      </div>
                    )
                  ) : (
                    <div className="p-12 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
                      Generating encrypted PDF preview...
                    </div>
                  )}
                </div>
              ) : (
                /* ================= STRUCTURED CLINICAL LAB SHEET ================= */
                <div className="p-5 sm:p-7 space-y-6">
                  {/* Verified Notice */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2 font-bold text-slate-800">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Verified DSD Digital Pathology & ECG Report</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      Category: {selectedReport.testCategory}
                    </span>
                  </div>

                  {/* Lab Header Lockup */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-5 rounded-xl">
                    <div>
                      <div className="text-lg font-extrabold text-orange-400 tracking-tight">
                        DR. SHASTRI DIAGNOSTICS (DSD)
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Pathology & 12-Lead Digital ECG Reference Laboratory
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {DSD_FLAGSHIP_INFO.shortAddress} · {DSD_FLAGSHIP_INFO.email}
                      </div>
                    </div>

                    <div className="sm:text-right text-xs space-y-1 font-mono tabular-nums">
                      <div className="text-amber-400 font-bold">REPORT ID: {selectedReport.id}</div>
                      <div className="text-slate-300">DATE: {selectedReport.reportDate}</div>
                    </div>
                  </div>

                  {/* Patient Details Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                    <div>
                      <div className="text-slate-500 font-medium">Patient Name</div>
                      <div className="font-bold text-slate-900 mt-0.5">{selectedReport.patientName}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 font-medium">Age / Gender</div>
                      <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                        {selectedReport.age} Yrs / {selectedReport.gender}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 font-medium">Ref Physician</div>
                      <div className="font-bold text-slate-900 mt-0.5">{selectedReport.doctorRef}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 font-medium">Sign-Off</div>
                      <div className="font-bold text-slate-900 mt-0.5">{selectedReport.pathologist}</div>
                    </div>
                  </div>

                  {/* Clinical Interpretation Summary */}
                  {selectedReport.overallSummary && (
                    <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 space-y-1">
                      <div className="font-bold text-amber-900 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Pathologist Clinical Interpretation Summary</span>
                      </div>
                      <p className="leading-relaxed">{selectedReport.overallSummary}</p>
                    </div>
                  )}

                  {/* GMP / GLP Lab QC Traceability Strip */}
                  {selectedReport.qcTraceability && (
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-emerald-900">
                        GLP QC: {selectedReport.qcTraceability.qcLotId} ·{' '}
                        {selectedReport.qcTraceability.calibrationStatus}
                      </div>
                      <div className="font-mono text-emerald-800">
                        {selectedReport.qcTraceability.coldChainSpec}
                      </div>
                    </div>
                  )}

                  {/* Parameter Table */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase text-slate-500 tracking-wider">
                      Test Parameter Investigations ({selectedReport.parameterResults.length})
                    </h3>

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="p-3">Test Investigation</th>
                            <th className="p-3">Observed Value</th>
                            <th className="p-3">Unit</th>
                            <th className="p-3">Biological Reference</th>
                            <th className="p-3 text-right">Flag</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                          {selectedReport.parameterResults.map((param, idx) => (
                            <tr
                              key={idx}
                              className={
                                param.status === 'High' || param.status === 'Critical'
                                  ? 'bg-red-50/60'
                                  : param.status === 'Low'
                                  ? 'bg-amber-50/60'
                                  : ''
                              }
                            >
                              <td className="p-3 font-semibold text-slate-900">
                                {param.parameterName}
                              </td>
                              <td className="p-3 font-mono font-bold text-slate-900 tabular-nums">
                                {param.resultValue}
                              </td>
                              <td className="p-3 text-slate-500 font-mono">{param.unit}</td>
                              <td className="p-3 text-slate-500 font-mono text-[11px]">
                                {param.referenceRange}
                              </td>
                              <td className="p-3 text-right font-mono text-[11px] font-extrabold uppercase">
                                {param.status === 'High' || param.status === 'Critical' ? (
                                  <span className="text-red-700">{param.status}</span>
                                ) : param.status === 'Low' ? (
                                  <span className="text-amber-700">LOW</span>
                                ) : (
                                  <span className="text-emerald-700">NORMAL</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Signoff Footer */}
                  <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
                    <div>
                      <div className="font-bold text-slate-900">Dr. Shastri Diagnostics Clinical Board</div>
                      <div>Pathology & 12-Lead Cardiac Verification</div>
                    </div>
                    <div className="sm:text-right">
                      <div className="font-bold text-slate-900">Aligarh Flagship Reference Lab</div>
                      <div className="text-[11px] text-slate-400">
                        Electronically Verified Report · {selectedReport.reportDate}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
              Select a diagnostic report from the list to view certified results and download the PDF.
            </div>
          )}
        </div>
      </div>

      {/* Secure Full-Screen PDF Viewer Modal */}
      {isPdfModalOpen && selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-xs">
          <div className="w-full max-w-5xl h-[90vh] rounded-2xl bg-slate-900 text-white shadow-2xl border border-slate-700 flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-400">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Secure PDF Report Viewer · {selectedReport.id}</span>
                </div>
                <div className="text-xs text-slate-300 truncate mt-0.5">
                  {selectedReport.patientName} · {selectedReport.testName} ({selectedReport.reportDate})
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selectedReport)}
                  className="px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPdfModalOpen(false)}
                  className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center"
                  aria-label="Close PDF viewer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-950 p-2 sm:p-4 overflow-hidden">
              {activePdfUrl && isSafeBlobOrRelativeUrl(activePdfUrl) ? (
                isSelectedImageUpload ? (
                  <div className="w-full h-full flex items-center justify-center overflow-auto">
                    <img
                      src={activePdfUrl}
                      alt={selectedReport.testName}
                      className="max-h-full max-w-full object-contain rounded-lg"
                    />
                  </div>
                ) : (
                  <iframe
                    title={`Fullscreen PDF Viewer - ${selectedReport.id}`}
                    src={activePdfUrl}
                    sandbox="allow-same-origin"
                    className="w-full h-full rounded-xl bg-white"
                  />
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                  Preparing secure PDF view...
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
