import React, { useState } from 'react';
import { ChevronDown, HelpCircle, ArrowUpRight } from 'lucide-react';
import { DSD_AEO_FAQS, DSD_PACKAGES } from '../data/diagnosticData';
import { TestPackage } from '../types/diagnostic';

interface AeoFaqSectionProps {
  onInspectPackage: (pkg: TestPackage) => void;
}

export const AeoFaqSection: React.FC<AeoFaqSectionProps> = ({ onInspectPackage }) => {
  const [openId, setOpenId] = useState<string>(DSD_AEO_FAQS[0]?.id || '');

  return (
    <section
      aria-label="Diagnostic Answers & Preparation FAQ"
      className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-slate-200"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F3D6E] uppercase tracking-wider">
            <HelpCircle className="w-4 h-4 text-orange-600" />
            <span>Patient Knowledge &amp; AEO Answers</span>
          </div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight text-balance">
            Frequently Asked Diagnostic Questions in Aligarh
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Direct, structured clinical guidance on home 12-lead ECG timings, fasting prep, report turnaround, and bilingual Hindi/English AI report explanations.
          </p>
        </div>

        <div className="lg:col-span-8 space-y-3">
          {DSD_AEO_FAQS.map((faq) => {
            const isOpen = openId === faq.id;
            const linkedPkg = faq.linkedPackageId
              ? DSD_PACKAGES.find((p) => p.id === faq.linkedPackageId)
              : undefined;

            return (
              <div
                key={faq.id}
                className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? '' : faq.id)}
                  aria-expanded={isOpen}
                  className="w-full min-h-[52px] px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="space-y-0.5">
                    <div className="text-[11px] font-semibold text-orange-600">
                      {faq.category}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {faq.question}
                    </h3>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#0F3D6E]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 pb-4 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 space-y-3">
                    <p>{faq.answer}</p>
                    {linkedPkg && (
                      <button
                        type="button"
                        onClick={() => onInspectPackage(linkedPkg)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F3D6E] hover:text-orange-600"
                      >
                        <span>View {linkedPkg.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
