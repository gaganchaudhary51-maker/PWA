import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  ArrowUpRight,
  X,
  CheckCircle2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  FlaskConical,
  Tag,
} from 'lucide-react';
import { HealthBlogArticle, TestPackage } from '../types/diagnostic';
import {
  HEALTH_BLOG_ARTICLES,
  DSD_PACKAGES,
  DSD_CAMPAIGN_OFFERS,
} from '../data/diagnosticData';

interface HealthBlogSectionProps {
  onAddToCart: (pkg: TestPackage) => void;
  onInspectPackage: (pkg: TestPackage) => void;
  onApplyCampaignOffer: (code: string, pkg?: TestPackage) => void;
  cartPackageIds: string[];
}

const BLOG_CATEGORIES = [
  'All',
  'Cardiac & ECG',
  'Diabetes Care',
  'Thyroid & Vitamins',
  'Preventive Screening',
] as const;

export const HealthBlogSection: React.FC<HealthBlogSectionProps> = ({
  onAddToCart,
  onInspectPackage,
  onApplyCampaignOffer,
  cartPackageIds,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeArticle, setActiveArticle] = useState<HealthBlogArticle | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleArticles =
    selectedCategory === 'All'
      ? HEALTH_BLOG_ARTICLES
      : HEALTH_BLOG_ARTICLES.filter((art) => art.category === selectedCategory);

  const findLinkedPackage = (packageId: string): TestPackage | undefined => {
    return DSD_PACKAGES.find((p) => p.id === packageId);
  };

  const findLinkedOffer = (code?: string) => {
    return DSD_CAMPAIGN_OFFERS.find((c) => c.code === code) || DSD_CAMPAIGN_OFFERS[0];
  };

  return (
    <section
      id="blog-section"
      aria-label="DSD Health Tips & Preventive Diagnostics Journal"
      className="max-w-7xl mx-auto px-4 sm:px-6 py-12"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-xs font-bold text-[#0F3D6E] uppercase tracking-wider flex items-center gap-1.5 mb-1">
            <BookOpen className="w-3.5 h-3.5 text-orange-600" />
            <span>Aligarh Health Tips &amp; Active Preventive Offers · DSD Clinical Board</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Health Tips, Pre-Test Guides &amp; Running Lab Campaigns
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
            Doctor-reviewed preparation tips paired directly with active Aligarh seasonal test campaigns so you save while screening early.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {BLOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#0F3D6E] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Blog Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {visibleArticles.map((article) => {
          const linkedPkg = findLinkedPackage(article.linkedPackageId);
          const linkedOffer = findLinkedOffer(article.linkedCampaignCode);
          const hasImgError = failedImages[article.id];

          return (
            <article
              key={article.id}
              className="group rounded-2xl bg-white border border-slate-200 hover:border-[#0F3D6E]/45 shadow-2xs hover:shadow-lg transition-all flex flex-col justify-between overflow-hidden"
            >
              <div>
                {/* Crisp Human / Clinical Media */}
                <div className="relative aspect-[16/10] w-full bg-slate-900 overflow-hidden">
                  {!hasImgError ? (
                    <img
                      src={article.imageUrl}
                      alt={article.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [article.id]: true }))
                      }
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#0F3D6E] to-[#090D16] flex items-center justify-center text-orange-400">
                      <FlaskConical className="w-8 h-8" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-white">
                    <span className="text-orange-300 uppercase tracking-wide truncate">
                      {article.category}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-slate-200 shrink-0">
                      <Clock className="w-3 h-3" />
                      {article.readTime}
                    </span>
                  </div>
                </div>

                {/* Editorial Body */}
                <div className="p-4 sm:p-5 space-y-2.5">
                  <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {article.publishedDate} · Offer {linkedOffer.code}
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#0F3D6E] transition-colors">
                    {article.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {article.summary}
                  </p>
                </div>
              </div>

              {/* Card Footer Actions + Live Campaign Link */}
              <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-700 font-bold">
                  <span className="inline-flex items-center gap-1 truncate">
                    <Tag className="w-3 h-3 text-orange-600 shrink-0" />
                    <span className="truncate">{linkedOffer.discountLabel}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveArticle(article)}
                    className="min-h-[36px] text-xs font-bold text-[#0F3D6E] hover:text-orange-600 flex items-center gap-1"
                  >
                    <span>Read Guide</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  {linkedPkg && (
                    <button
                      type="button"
                      onClick={() => onApplyCampaignOffer(linkedOffer.code, linkedPkg)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-600 hover:text-white text-orange-700 text-[11px] font-mono font-bold tabular-nums transition-colors"
                    >
                      Book ₹{linkedPkg.discountedPrice}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh]">
            <div className="relative h-48 sm:h-52 bg-slate-950 text-white shrink-0 overflow-hidden">
              <img
                src={activeArticle.imageUrl}
                alt={activeArticle.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white flex items-center justify-center border border-white/10"
                aria-label="Close clinical guide modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="absolute bottom-4 left-6 right-6">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-orange-400 mb-1">
                  <span className="uppercase tracking-wider">{activeArticle.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-200">{activeArticle.readTime}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-300 tabular-nums">
                    {activeArticle.publishedDate}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                  {activeArticle.title}
                </h2>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 text-slate-500">
                <div>
                  <span className="font-bold text-slate-900">{activeArticle.author}</span>
                  <span className="mx-1.5">·</span>
                  <span>{activeArticle.authorRole}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Clinical Review</span>
                </span>
              </div>

              <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 text-orange-950 space-y-1">
                <div className="font-bold text-orange-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>Key Clinical Takeaway</span>
                </div>
                <p className="leading-relaxed">{activeArticle.clinicalTakeaway}</p>
              </div>

              <div className="space-y-4">
                {activeArticle.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <h3 className="text-sm font-extrabold text-slate-900">{sec.heading}</h3>
                    <p className="text-slate-700 leading-relaxed text-xs sm:text-[13px]">
                      {sec.body}
                    </p>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Pre-Test Preparation Checklist
                </div>
                <ul className="space-y-2 text-slate-700">
                  {activeArticle.keyPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {(() => {
              const linkedPkg = findLinkedPackage(activeArticle.linkedPackageId);
              const linkedOffer = findLinkedOffer(activeArticle.linkedCampaignCode);
              if (!linkedPkg) return null;
              const inCart = cartPackageIds.includes(linkedPkg.id);
              return (
                <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-orange-600">
                      Running Campaign · {linkedOffer.code}
                    </div>
                    <div className="text-xs font-extrabold text-slate-900">
                      {linkedPkg.title} ·{' '}
                      <span className="font-mono text-orange-600">
                        ₹{linkedPkg.discountedPrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveArticle(null);
                        onInspectPackage(linkedPkg);
                      }}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs"
                    >
                      Inspect Panel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyCampaignOffer(linkedOffer.code, linkedPkg);
                        setActiveArticle(null);
                      }}
                      className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 text-white transition-colors ${
                        inCart
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-orange-600 hover:bg-orange-700'
                      }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>
                        {inCart ? 'In Cart' : `Apply ${linkedOffer.code} & Book`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
};
