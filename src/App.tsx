import React, { useState, useEffect, useCallback } from 'react';
import {
  TestPackage,
  CartItem,
  PatientAuthSession,
  CrmEventRecord,
  PatientDetails,
} from './types/diagnostic';
import {
  PatientHealthProfile,
  BrowsingHistory,
  PersonalizedRecommendation,
} from './types/recommendation';
import {
  DSD_PACKAGES,
  DSD_FLAGSHIP_INFO,
  ALIGARH_REVIEWS,
  DSD_CAMPAIGN_OFFERS,
} from './data/diagnosticData';
import {
  loadPatientProfile,
  savePatientProfile,
  loadBrowsingHistory,
  saveBrowsingHistory,
  clearRecommendationStorage,
  computeClinicalMatrixRecommendations,
  fetchHybridRecommendations,
  DEFAULT_HEALTH_PROFILE,
  DEFAULT_BROWSING_HISTORY,
} from './services/recommendationEngine';
import { trackCrmEvent } from './services/crmService';

import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HeroBanner } from './components/HeroBanner';
import { RecommendedTestsSection } from './components/RecommendedTestsSection';
import { PortableECGHub } from './components/PortableECGHub';
import { HealthBlogSection } from './components/HealthBlogSection';
import { AeoFaqSection } from './components/AeoFaqSection';
import { HealthIntakeWizardModal } from './components/HealthIntakeWizardModal';
import { PackageCard } from './components/PackageCard';
import { PackageDetailModal } from './components/PackageDetailModal';
import { PrescriptionScannerModal } from './components/PrescriptionScannerModal';
import { HealthRiskCalculatorModal } from './components/HealthRiskCalculatorModal';
import { ReportsVaultView } from './components/ReportsVaultView';
import { BookingCartDrawer } from './components/BookingCartDrawer';
import { CenterLocatorModal } from './components/CenterLocatorModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PatientProfileModal } from './components/PatientProfileModal';
import { PatientAuthModal } from './components/PatientAuthModal';
import { ComplianceCenterModal } from './components/ComplianceCenterModal';
import { BrandLogo } from './components/BrandLogo';
import {
  LoyaltyState,
  DEFAULT_LOYALTY_STATE,
  loadLoyaltyState,
  saveLoyaltyState,
  clearLoyaltyStorage,
  applyBookingReward,
  applyProfileBonus,
} from './services/loyaltyEngine';

import {
  Sparkles,
  Activity,
  ShieldCheck,
  Search,
  Mail,
  Award,
  Clock,
  Star,
  MapPin,
  Lock,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';

export default function App() {
  const [currentView, setCurrentView] = useState<'main' | 'reports'>('main');
  const [activeTab, setActiveTab] = useState<'home' | 'packages' | 'scanner' | 'reports' | 'cart'>(
    'home'
  );
  const [activeSection, setActiveSection] = useState<'packages' | 'ecg-hub' | 'blog' | 'reports'>(
    'packages'
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const [selectedPackageDetail, setSelectedPackageDetail] = useState<TestPackage | null>(null);
  const [isPrescriptionScannerOpen, setIsPrescriptionScannerOpen] = useState(false);
  const [isHealthRiskOpen, setIsHealthRiskOpen] = useState(false);
  const [isCenterLocatorOpen, setIsCenterLocatorOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isIntakeWizardOpen, setIsIntakeWizardOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isComplianceOpen, setIsComplianceOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);
  const [preappliedCouponCode, setPreappliedCouponCode] = useState<string | null>(null);

  // Server-verified patient Bearer session strictly held in runtime memory
  const [patientSession, setPatientSession] = useState<PatientAuthSession | null>(null);
  const [recentBookingStatus, setRecentBookingStatus] = useState<{
    orderId: string;
    titles: string[];
    total: number;
    slot: string;
    stage: string;
  } | null>(null);

  // Personalized Profile, Loyalty Points & Browsing History State
  const [loyalty, setLoyalty] = useState<LoyaltyState>(() => loadLoyaltyState());
  const [patientProfile, setPatientProfile] = useState<PatientHealthProfile>(() =>
    loadPatientProfile()
  );
  const [browsingHistory, setBrowsingHistory] = useState<BrowsingHistory>(() =>
    loadBrowsingHistory()
  );
  const [recommendations, setRecommendations] = useState<PersonalizedRecommendation[]>(() =>
    computeClinicalMatrixRecommendations(loadPatientProfile(), loadBrowsingHistory())
  );
  const [isLoadingAI, setIsLoadingAI] = useState(false);

  useEffect(() => {
    const matrixRecs = computeClinicalMatrixRecommendations(patientProfile, browsingHistory);
    setRecommendations(matrixRecs);

    let cancelled = false;
    if (
      patientProfile.completed ||
      browsingHistory.viewedPackageIds.length > 0 ||
      browsingHistory.bookedPackageIds.length > 0
    ) {
      setIsLoadingAI(true);
      fetchHybridRecommendations(patientProfile, browsingHistory)
        .then((hybridRecs) => {
          if (!cancelled) {
            setRecommendations(hybridRecs);
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoadingAI(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [patientProfile, browsingHistory]);

  // Open specific shared package automatically when visiting a direct ?pkg= link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedPkgId = params.get('pkg');
    if (!sharedPkgId) return;
    const matched = DSD_PACKAGES.find((p) => p.id === sharedPkgId);
    if (matched) {
      setSelectedPackageDetail(matched);
      setSelectedCategory(matched.category);
    }
  }, []);

  const handleInspectPackage = (pkg: TestPackage) => {
    setSelectedPackageDetail(pkg);
    const updatedViewed = [
      pkg.id,
      ...browsingHistory.viewedPackageIds.filter((id) => id !== pkg.id),
    ].slice(0, 6);
    const updatedHistory: BrowsingHistory = {
      ...browsingHistory,
      viewedPackageIds: updatedViewed,
    };
    setBrowsingHistory(updatedHistory);
    saveBrowsingHistory(updatedHistory);
  };

  // Filter packages based on category & search query
  const filteredPackages = DSD_PACKAGES.filter((pkg) => {
    const matchesCategory = selectedCategory === 'All' || pkg.category === selectedCategory;
    const matchesSearch =
      pkg.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pkg.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pkg.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pkg.parameters.some((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  const handleAddToCart = (pkg: TestPackage) => {
    if (cartItems.some((item) => item.packageId === pkg.id)) {
      setCartItems(cartItems.filter((item) => item.packageId !== pkg.id));
    } else {
      setCartItems([...cartItems, { packageId: pkg.id, testPackage: pkg }]);
      const updatedBooked = [
        pkg.id,
        ...browsingHistory.bookedPackageIds.filter((id) => id !== pkg.id),
      ].slice(0, 6);
      const nextHistory: BrowsingHistory = {
        ...browsingHistory,
        bookedPackageIds: updatedBooked,
      };
      setBrowsingHistory(nextHistory);
      saveBrowsingHistory(nextHistory);
    }
  };

  const handleSaveHealthProfile = (updated: PatientHealthProfile) => {
    setPatientProfile(updated);
    savePatientProfile(updated);
    if (!loyalty.profileBonusClaimed) {
      const nextLoyalty = applyProfileBonus(loyalty);
      setLoyalty(nextLoyalty);
      saveLoyaltyState(nextLoyalty);
    }
  };

  const handleCompleteBooking = (
    packages: TestPackage[],
    orderId: string,
    redeemPoints: boolean
  ) => {
    const result = applyBookingReward(loyalty, packages, orderId, redeemPoints);
    setLoyalty(result.nextState);
    saveLoyaltyState(result.nextState);
    return { earnedPoints: result.earnedPoints, redeemedPoints: result.redeemedPoints };
  };

  const handleClearBrowsingHistory = () => {
    setBrowsingHistory(DEFAULT_BROWSING_HISTORY);
    saveBrowsingHistory(DEFAULT_BROWSING_HISTORY);
  };

  const handleWipeAllLocalPhi = () => {
    clearRecommendationStorage();
    clearLoyaltyStorage();
    setPatientProfile(DEFAULT_HEALTH_PROFILE);
    setBrowsingHistory(DEFAULT_BROWSING_HISTORY);
    setLoyalty(DEFAULT_LOYALTY_STATE);
    setCartItems([]);
  };

  const handleRemoveFromCart = (packageId: string) => {
    setCartItems(cartItems.filter((item) => item.packageId !== packageId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const handleOpenAuthModal = (reason: string | null = null) => {
    setAuthPromptReason(reason);
    setIsAuthModalOpen(true);
  };

  const handleTrackCrmEvent = useCallback(
    (
      eventType: CrmEventRecord['eventType'],
      summary: string,
      metadata?: Record<string, unknown>
    ) => {
      void trackCrmEvent({
        eventType,
        summary,
        metadata,
        token: patientSession?.token || null,
      });
    },
    [patientSession?.token]
  );

  const handleApplyCampaignOffer = (code: string, pkg?: TestPackage) => {
    setPreappliedCouponCode(code);
    if (pkg && !cartItems.some((item) => item.packageId === pkg.id)) {
      setCartItems((prev) => [...prev, { packageId: pkg.id, testPackage: pkg }]);
    } else if (!pkg && cartItems.length === 0) {
      const offer = DSD_CAMPAIGN_OFFERS.find((c) => c.code === code) || DSD_CAMPAIGN_OFFERS[0];
      const linked = DSD_PACKAGES.find((p) => p.id === offer.linkedPackageId) || DSD_PACKAGES[1];
      setCartItems([{ packageId: linked.id, testPackage: linked }]);
    }
    setIsCartOpen(true);
  };

  const handleCheckLocalityPincode = (pincode: string, matchedArea: string | null) => {
    handleTrackCrmEvent(
      'lead.pincode_checked',
      `Checked Aligarh pincode ${pincode || 'empty'} (${matchedArea || 'outside core belt'})`,
      { pincode, matchedArea }
    );
  };

  const handleTrackBookingCrm = (
    orderId: string,
    packages: TestPackage[],
    total: number,
    patient: PatientDetails
  ) => {
    const hasEcg = packages.some((p) => p.isECGIncluded);
    setRecentBookingStatus({
      orderId,
      titles: packages.map((p) => p.title),
      total,
      slot: `${patient.collectionDate} · ${patient.collectionTimeSlot}`,
      stage: hasEcg
        ? '12-Lead ECG & Phlebotomist Assigned (Ramghat Rd)'
        : '2–8°C Cold-Chain Phlebotomist Assigned',
    });

    handleTrackCrmEvent(
      hasEcg ? 'ecg.telemetry_booked' : 'booking.created',
      `Booking ${orderId} confirmed for ${packages.length} panel(s) · ₹${total} (${patient.pincode})`,
      {
        orderId,
        total,
        pincode: patient.pincode,
        packageIds: packages.map((p) => p.id),
      }
    );
  };

  const scrollToElement = (elementId: string) => {
    setCurrentView('main');
    setTimeout(() => {
      const el = document.getElementById(elementId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const openReportsDashboard = () => {
    setCurrentView('reports');
    setActiveTab('reports');
    setActiveSection('reports');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: 'home' | 'packages' | 'scanner' | 'reports' | 'cart') => {
    setActiveTab(tab);
    if (tab === 'home') {
      setCurrentView('main');
      setActiveSection('packages');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tab === 'packages') {
      setActiveSection('packages');
      scrollToElement('packages-section');
    } else if (tab === 'scanner') {
      setIsPrescriptionScannerOpen(true);
    } else if (tab === 'reports') {
      openReportsDashboard();
    } else if (tab === 'cart') {
      setIsCartOpen(true);
    }
  };

  const handleNavigateSection = (sectionId: string) => {
    if (sectionId === 'hero' || sectionId === 'home') {
      setCurrentView('main');
      setActiveSection('packages');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (sectionId === 'packages') {
      setActiveSection('packages');
      scrollToElement('packages-section');
    } else if (sectionId === 'ecg-hub') {
      setActiveSection('ecg-hub');
      scrollToElement('ecg-hub');
    } else if (sectionId === 'blog') {
      setActiveSection('blog');
      scrollToElement('blog-section');
    }
  };

  const activeCampaignBanner = DSD_CAMPAIGN_OFFERS[0]
    ? { code: DSD_CAMPAIGN_OFFERS[0].code, headline: DSD_CAMPAIGN_OFFERS[0].headline }
    : null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans pb-16 lg:pb-0">
      <OfflineIndicator />

      <Header
        cartCount={cartItems.length}
        loyalty={loyalty}
        patientSession={patientSession}
        onOpenAuth={() => handleOpenAuthModal(null)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenPrescriptionScanner={() => setIsPrescriptionScannerOpen(true)}
        onOpenReports={openReportsDashboard}
        onOpenCenterLocator={() => setIsCenterLocatorOpen(true)}
        onOpenCompliance={() => setIsComplianceOpen(true)}
        onNavigateSection={handleNavigateSection}
        activeSection={currentView === 'reports' ? 'reports' : activeSection}
        activeOfferBanner={activeCampaignBanner}
        onApplyOfferCode={(code) => handleApplyCampaignOffer(code)}
      />

      {currentView === 'reports' ? (
        <ReportsVaultView
          loyalty={loyalty}
          onOpenProfile={() => setIsProfileOpen(true)}
          patientSession={patientSession}
          onOpenAuth={() =>
            handleOpenAuthModal('Sign in to sync report downloads and AI Smart Reports with your DSD CRM record.')
          }
          onTrackCrmEvent={handleTrackCrmEvent}
          onBackToHome={() => {
            setCurrentView('main');
            setActiveTab('home');
            setActiveSection('packages');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : (
        <main className="flex-1">
          {/* Hero Section */}
          <HeroBanner
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              scrollToElement('packages-section');
            }}
            onOpenPrescriptionScanner={() => setIsPrescriptionScannerOpen(true)}
            onOpenHealthRisk={() => setIsHealthRiskOpen(true)}
            onScrollToECG={() => scrollToElement('ecg-hub')}
            onApplyCampaignOffer={handleApplyCampaignOffer}
            onCheckLocalityPincode={handleCheckLocalityPincode}
          />

          {/* Live Home Collection & Connected Lab Sync Status Banner (when booked in session) */}
          {recentBookingStatus && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
              <div className="p-4 sm:p-5 rounded-2xl bg-[#090D16] text-white border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>LIVE BOOKING TRACKER · {recentBookingStatus.orderId}</span>
                  </div>
                  <div className="font-display font-bold text-sm text-white">
                    {recentBookingStatus.stage}
                  </div>
                  <div className="text-xs text-slate-300">
                    {recentBookingStatus.titles.join(', ')} · {recentBookingStatus.slot} ·{' '}
                    <span className="font-mono text-orange-400">
                      ₹{recentBookingStatus.total.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openReportsDashboard}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>Open Reports &amp; Smart Vault</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Quick AI & Digital Lab Services Strip */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-20">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => setIsPrescriptionScannerOpen(true)}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-md hover:shadow-lg hover:border-[#0F3D6E]/40 transition-all text-left group flex items-start gap-4"
              >
                <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">AI Prescription Decoder</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload doctor slip photo or text to match DSD lab tests instantly.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setIsHealthRiskOpen(true)}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-md hover:shadow-lg hover:border-[#0F3D6E]/40 transition-all text-left group flex items-start gap-4"
              >
                <div className="w-12 h-12 rounded-xl bg-[#0F3D6E] text-orange-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Health Risk Audit</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Compute metabolic risk score and get tailored diagnostic recommendations.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={openReportsDashboard}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-md hover:shadow-lg hover:border-[#0F3D6E]/40 transition-all text-left group flex items-start gap-4"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Smart Report &amp; Voice Vault</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Download certified PDFs with biomarker graphs &amp; Hindi/English voice AI.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Dynamic Personalized Recommended Tests */}
          <RecommendedTestsSection
            recommendations={recommendations}
            profile={patientProfile}
            history={browsingHistory}
            isLoadingAI={isLoadingAI}
            loyaltyPoints={loyalty.pointsBalance}
            onOpenProfile={() => setIsProfileOpen(true)}
            onOpenIntakeWizard={() => setIsIntakeWizardOpen(true)}
            onSelectPackage={handleInspectPackage}
            onAddToCart={handleAddToCart}
            cartPackageIds={cartItems.map((i) => i.packageId)}
          />

          {/* 3D Interactive Flip Cards Catalog */}
          <section id="packages-section" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <div className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-1">
                  Interactive 3D Diagnostic Catalog · Tap Any Card to Flip
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Diagnostic Health Packages &amp; ECG
                </h2>
              </div>

              <div className="text-xs text-slate-500 font-medium">
                Showing{' '}
                <span className="font-bold text-slate-900 tabular-nums">
                  {filteredPackages.length}
                </span>{' '}
                Packages
                {selectedCategory !== 'All' && (
                  <>
                    {' '}
                    in <strong className="text-orange-600">{selectedCategory}</strong>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPackages.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  onSelectPackage={(p) => handleInspectPackage(p)}
                  onAddToCart={(p) => handleAddToCart(p)}
                  isInCart={cartItems.some((item) => item.packageId === pkg.id)}
                />
              ))}
            </div>

            {filteredPackages.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <div className="text-base font-bold text-slate-700">
                  No diagnostic packages matched "{searchQuery}"
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Try searching for "ECG", "Full Body", "Diabetes", or "Thyroid".
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  className="mt-4 px-4 py-2 rounded-xl bg-orange-600 text-white font-bold text-xs"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </section>

          {/* Dedicated 12-Lead Portable ECG & Cardiac Telemetry Hub */}
          <PortableECGHub
            onAddToCart={handleAddToCart}
            onInspectPackage={handleInspectPackage}
            cartPackageIds={cartItems.map((i) => i.packageId)}
          />

          {/* DSD Preventive Health & Lab Diagnostics Blog Hub */}
          <HealthBlogSection
            onAddToCart={handleAddToCart}
            onInspectPackage={handleInspectPackage}
            onApplyCampaignOffer={handleApplyCampaignOffer}
            cartPackageIds={cartItems.map((i) => i.packageId)}
          />

          {/* AEO Knowledge & Structured Patient FAQ */}
          <AeoFaqSection onInspectPackage={handleInspectPackage} />

          {/* Verified Aligarh Flagship Proof & Hygiene Section */}
          <section className="bg-white border-t border-slate-200 py-14 mt-4">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
              {/* Lab Quality Pillars */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-3">
                  <div className="text-xs font-extrabold text-orange-600 tracking-wider uppercase">
                    Aligarh Flagship · {DSD_FLAGSHIP_INFO.rating}★ Patient Rating
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
                    Trusted Pathology &amp; GLP Lab Quality on Ramghat Road
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Located at {DSD_FLAGSHIP_INFO.address}, Dr. Shastri Diagnostics (DSD) is consistently trusted across {DSD_FLAGSHIP_INFO.reviewCount}+ Aligarh patient reviews for sterile sample hygiene, calibrated 2–8°C specimen transit, and verified pathology &amp; 12-lead ECG accuracy.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsCenterLocatorOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:underline"
                    >
                      <MapPin className="w-4 h-4" />
                      <span>Ramghat Rd Lab Directions</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsComplianceOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>HIPAA &amp; GLP QC Standards</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                    <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center mx-auto mb-3">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-xs text-slate-900">60-Min Pickup</div>
                    <p className="text-[11px] text-slate-500 mt-1">Fast home phlebotomy across Aligarh</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-orange-400 flex items-center justify-center mx-auto mb-3">
                      <Activity className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-xs text-slate-900">12-Lead ECG</div>
                    <p className="text-[11px] text-slate-500 mt-1">500 Hz bedside &amp; lab ECG scans</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mx-auto mb-3">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-xs text-slate-900">GLP Westgard QC</div>
                    <p className="text-[11px] text-slate-500 mt-1">2–8°C barcoded sterile vacutainers</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                    <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center mx-auto mb-3">
                      <Award className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-xs text-slate-900">
                      {DSD_FLAGSHIP_INFO.rating}★ Aligarh
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">290+ verified local patient reviews</p>
                  </div>
                </div>
              </div>

              {/* Verified Local Reviews Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-6 border-t border-slate-100">
                {ALIGARH_REVIEWS.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-amber-600 flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>{rev.rating}.0</span>
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">
                          {rev.platform}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">"{rev.comment}"</p>
                    </div>
                    <div className="pt-2 border-t border-slate-200/60 text-xs">
                      <div className="font-bold text-slate-900">{rev.author}</div>
                      <div className="text-[11px] text-slate-500">
                        {rev.locality} · {rev.testTaken}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      )}

      {/* Grounded Footer with Verified Brand, Blog & HIPAA/QC Access */}
      <footer className="no-print bg-slate-950 text-slate-300 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
          <div className="space-y-3">
            <BrandLogo size="sm" tone="dark" showWordmark />
            <p className="text-slate-400 leading-relaxed">
              Aligarh’s verified Pathology &amp; 12-Lead Digital ECG Center. Committed to HIPAA-aligned patient privacy, 2–8°C cold-chain integrity, and Westgard daily lab quality control.
            </p>
            <div className="text-slate-500">
              © {new Date().getFullYear()} Dr. Shastri Diagnostics (DSD). All rights reserved.
            </div>
          </div>

          <div>
            <div className="font-bold text-white uppercase tracking-wider mb-3 text-[11px]">
              Diagnostic Panels
            </div>
            <ul className="space-y-2 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('Cardiac & ECG');
                    scrollToElement('packages-section');
                  }}
                  className="hover:text-orange-400"
                >
                  12-Lead Portable ECG &amp; Cardiac
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('Full Body');
                    scrollToElement('packages-section');
                  }}
                  className="hover:text-orange-400"
                >
                  Full Body Health Shield
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('Diabetes');
                    scrollToElement('packages-section');
                  }}
                  className="hover:text-orange-400"
                >
                  Diabetes &amp; HbA1c Profile
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('Thyroid');
                    scrollToElement('packages-section');
                  }}
                  className="hover:text-orange-400"
                >
                  Thyroid Hormone Test
                </button>
              </li>
            </ul>
          </div>

          <div>
            <div className="font-bold text-white uppercase tracking-wider mb-3 text-[11px]">
              Patient Tools &amp; Quality
            </div>
            <ul className="space-y-2 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => setIsPrescriptionScannerOpen(true)}
                  className="hover:text-orange-400"
                >
                  AI Prescription Scanner
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNavigateSection('blog')}
                  className="hover:text-orange-400"
                >
                  Preventive Health Blog
                </button>
              </li>
              <li>
                <button type="button" onClick={openReportsDashboard} className="hover:text-orange-400">
                  Online Report Vault
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsComplianceOpen(true)}
                  className="text-emerald-400 hover:text-emerald-300 font-semibold"
                >
                  HIPAA Privacy &amp; GLP Lab QC
                </button>
              </li>
            </ul>
          </div>

          <div>
            <div className="font-bold text-white uppercase tracking-wider mb-3 text-[11px]">
              Aligarh Flagship Lab
            </div>
            <p className="text-slate-400 leading-relaxed mb-2">{DSD_FLAGSHIP_INFO.address}</p>
            <a
              href={`mailto:${DSD_FLAGSHIP_INFO.email}`}
              className="font-bold text-orange-400 text-xs flex items-center gap-1.5 hover:underline"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{DSD_FLAGSHIP_INFO.email}</span>
            </a>
            <div className="text-[11px] text-slate-500 mt-1.5">{DSD_FLAGSHIP_INFO.hours}</div>
            <button
              type="button"
              onClick={() => setIsCenterLocatorOpen(true)}
              className="mt-2 text-[11px] font-bold text-slate-300 hover:text-orange-400 underline"
            >
              View Map &amp; Reception Timings
            </button>
          </div>
        </div>
      </footer>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        cartCount={cartItems.length}
      />

      <PackageDetailModal
        pkg={selectedPackageDetail}
        onClose={() => setSelectedPackageDetail(null)}
        onAddToCart={(p) => handleAddToCart(p)}
        isInCart={
          selectedPackageDetail
            ? cartItems.some((i) => i.packageId === selectedPackageDetail.id)
            : false
        }
      />

      <PrescriptionScannerModal
        isOpen={isPrescriptionScannerOpen}
        onClose={() => setIsPrescriptionScannerOpen(false)}
        onAddPackageToCart={(p) => handleAddToCart(p)}
      />

      <HealthRiskCalculatorModal
        isOpen={isHealthRiskOpen}
        onClose={() => setIsHealthRiskOpen(false)}
        onSelectPackage={(p) => handleInspectPackage(p)}
      />

      <HealthIntakeWizardModal
        isOpen={isIntakeWizardOpen}
        onClose={() => setIsIntakeWizardOpen(false)}
        initialProfile={patientProfile}
        onSaveProfile={handleSaveHealthProfile}
        onClearHistory={handleClearBrowsingHistory}
      />

      <CenterLocatorModal
        isOpen={isCenterLocatorOpen}
        onClose={() => setIsCenterLocatorOpen(false)}
      />

      <BookingCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onRemoveFromCart={handleRemoveFromCart}
        onClearCart={handleClearCart}
        loyalty={loyalty}
        preappliedCouponCode={preappliedCouponCode}
        onTrackBookingCrm={handleTrackBookingCrm}
        onCompleteBooking={handleCompleteBooking}
      />

      <PatientProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        loyalty={loyalty}
        profile={patientProfile}
        onEditRoutineProfile={() => setIsIntakeWizardOpen(true)}
        onOpenReports={openReportsDashboard}
        onOpenCompliance={() => setIsComplianceOpen(true)}
        onWipeAllLocalPhi={handleWipeAllLocalPhi}
      />

      <PatientAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        session={patientSession}
        onLoginSuccess={(verifiedSession) => {
          setPatientSession(verifiedSession);
          setAuthPromptReason(null);
        }}
        onLogoutSuccess={() => setPatientSession(null)}
        onOpenCompliance={() => setIsComplianceOpen(true)}
        promptReason={authPromptReason}
      />

      <ComplianceCenterModal
        isOpen={isComplianceOpen}
        onClose={() => setIsComplianceOpen(false)}
        onWipeAllLocalPhi={handleWipeAllLocalPhi}
        patientSession={patientSession}
        onOpenAuth={() =>
          handleOpenAuthModal('Sign in via Patient OTP to configure CRM webhooks and inspect event logs.')
        }
      />
    </div>
  );
}
