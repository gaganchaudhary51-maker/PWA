import React, { useState } from 'react';
import {
  ShoppingBag,
  Download,
  Smartphone,
  Menu,
  X,
  Award,
  ShieldCheck,
  BookOpen,
  UserCheck,
  LogIn,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { LoyaltyState, getLoyaltyProgress } from '../services/loyaltyEngine';
import { PatientAuthSession } from '../types/diagnostic';
import { LoyaltyProgressCircle } from './LoyaltyProgressCircle';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  cartCount: number;
  loyalty: LoyaltyState;
  patientSession: PatientAuthSession | null;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenCart: () => void;
  onOpenPrescriptionScanner: () => void;
  onOpenReports: () => void;
  onOpenCenterLocator: () => void;
  onOpenCompliance: () => void;
  onNavigateSection: (sectionId: string) => void;
  activeSection: string;
  activeOfferBanner?: { code: string; headline: string } | null;
  onApplyOfferCode?: (code: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  cartCount,
  loyalty,
  patientSession,
  onOpenAuth,
  onOpenProfile,
  onOpenCart,
  onOpenPrescriptionScanner,
  onOpenReports,
  onOpenCenterLocator,
  onOpenCompliance,
  onNavigateSection,
  activeSection,
  activeOfferBanner,
  onApplyOfferCode,
}) => {
  const { isInstallable, isIOS, install } = usePWAInstall();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const loyaltyProgress = getLoyaltyProgress(loyalty);

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSModal(true);
    }
  };

  return (
    <>
      {/* Slim Non-Sticky Campaign Ribbon (<= 36px height) */}
      {activeOfferBanner && !bannerDismissed && (
        <div className="no-print bg-[#090D16] text-white border-b border-slate-800 px-4 py-1.5 text-[11px]">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 truncate">
              <span className="font-mono font-bold text-orange-400 shrink-0">
                OFFER {activeOfferBanner.code}
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-slate-200 truncate">{activeOfferBanner.headline}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {onApplyOfferCode && (
                <button
                  type="button"
                  onClick={() => onApplyOfferCode(activeOfferBanner.code)}
                  className="font-bold text-orange-400 hover:text-orange-300 underline whitespace-nowrap"
                >
                  Apply &amp; Book
                </button>
              )}
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="text-slate-400 hover:text-white p-0.5"
                aria-label="Dismiss campaign ribbon"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Strict Single-Row 3-Zone Top Navigation Bar */}
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line DSD Vector Crest & Wordmark (Zero Subtext in Header) */}
          <button
            type="button"
            onClick={() => {
              onNavigateSection('hero');
              setMobileMenuOpen(false);
            }}
            className="text-left focus-visible:outline-2 focus-visible:outline-[#0F3D6E] rounded-lg py-1 shrink-0"
            aria-label="Go to Dr. Shastri Diagnostics home"
          >
            <BrandLogo size="sm" tone="light" showWordmark showDescriptor={false} />
          </button>

          {/* Zone 2: 5 Crisp Single-Line Text Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => onNavigateSection('packages')}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                activeSection === 'packages'
                  ? 'text-[#0F3D6E] border-[#0F3D6E] font-bold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Test Packages
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('ecg-hub')}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                activeSection === 'ecg-hub'
                  ? 'text-[#0F3D6E] border-[#0F3D6E] font-bold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              12-Lead ECG
            </button>
            <button
              type="button"
              onClick={onOpenPrescriptionScanner}
              className="whitespace-nowrap shrink-0 hover:text-[#0F3D6E] transition-colors py-1 border-b-2 border-transparent"
            >
              AI Scanner
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('blog')}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                activeSection === 'blog'
                  ? 'text-[#0F3D6E] border-[#0F3D6E] font-bold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Health Tips
            </button>
            <button
              type="button"
              onClick={onOpenReports}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                activeSection === 'reports'
                  ? 'text-[#0F3D6E] border-[#0F3D6E] font-bold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Reports
            </button>
          </nav>

          {/* Zone 3: DSD Loyalty / Patient Session + Primary Action CTA */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={patientSession ? onOpenProfile : onOpenAuth}
              className="hidden sm:flex min-h-[40px] px-2.5 py-1 rounded-xl border border-slate-200 bg-slate-50/90 hover:border-[#0F3D6E]/40 hover:bg-slate-100/70 items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              aria-label={
                patientSession
                  ? 'Open DSD Loyalty Points and Patient Profile'
                  : 'Sign in to DSD Patient Portal'
              }
            >
              <LoyaltyProgressCircle
                points={loyaltyProgress.currentBalance}
                progressPercent={loyaltyProgress.progressPercent}
                size="sm"
                tone="light"
              />
              <div className="text-left leading-tight">
                <div className="text-[10px] font-bold text-[#0F3D6E] uppercase tracking-wider flex items-center gap-1">
                  {patientSession ? (
                    <>
                      <UserCheck className="w-3 h-3 text-emerald-600" />
                      <span>{patientSession.fullName.split(' ')[0]}</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-3 h-3 text-orange-600" />
                      <span>Sign In</span>
                    </>
                  )}
                </div>
                <div className="text-[11px] font-extrabold text-slate-900 font-mono tabular-nums">
                  {loyaltyProgress.currentBalance} pts · {loyaltyProgress.progressPercent}%
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative min-w-[44px] min-h-[44px] px-3.5 flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 shadow-xs"
              aria-label="Open diagnostic booking cart"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Book Cart</span>
              {cartCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-white text-orange-700 text-[11px] font-extrabold flex items-center justify-center font-mono tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-2 shadow-lg">
            <button
              type="button"
              onClick={() => {
                onOpenAuth();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold text-white bg-[#0F3D6E] flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                {patientSession ? <UserCheck className="w-4 h-4 text-emerald-400" /> : <LogIn className="w-4 h-4 text-orange-400" />}
                <span>
                  {patientSession
                    ? `Signed In: ${patientSession.fullName}`
                    : 'Patient Login / Report Access'}
                </span>
              </span>
              <span className="text-[11px] font-mono text-orange-300">
                {patientSession ? 'CRM Synced' : 'OTP'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigateSection('packages');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Test Packages
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigateSection('ecg-hub');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              12-Lead Portable Home ECG
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenPrescriptionScanner();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-orange-700 bg-orange-50"
            >
              AI Prescription Scanner
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigateSection('blog');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-100 flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-[#0F3D6E]" />
              <span>Health Tips &amp; Lab Offers</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenReports();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Smart Reports &amp; Voice Vault
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenProfile();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-900 bg-slate-100 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Award className="w-4 h-4 text-orange-600" />
                <span>My DSD Loyalty &amp; Profile</span>
              </span>
              <span className="font-mono text-xs font-extrabold text-orange-600 tabular-nums">
                {loyaltyProgress.currentBalance} pts
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenCompliance();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-100 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>HIPAA Privacy, Lab QC &amp; CRM Sync</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenCenterLocator();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Ramghat Road Center Details
            </button>

            {(isInstallable || isIOS) && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="w-full mt-2 py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Smartphone className="w-4 h-4 text-orange-400" />
                Install DSD PWA App
              </button>
            )}
          </div>
        )}
      </header>

      {/* iOS Installation Instruction Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">Install DSD PWA on iPhone / iPad</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              1. Tap the <strong>Share button</strong> in your Safari browser toolbar.
              <br />
              2. Scroll down the menu options.
              <br />
              3. Tap <strong>Add to Home Screen</strong> to install Dr. Shastri Diagnostics.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="mt-5 w-full rounded-xl bg-orange-600 py-2.5 text-xs font-bold text-white shadow-md hover:bg-orange-700 transition"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
