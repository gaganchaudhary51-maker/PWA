import React, { useState, useEffect, useRef } from 'react';
import { Share2, MessageCircle, Link2, Check, X } from 'lucide-react';
import { TestPackage } from '../types/diagnostic';
import { DSD_FLAGSHIP_INFO } from '../data/diagnosticData';
import {
  buildPackageShareUrl,
  buildWhatsAppShareHref,
  copyTextSafely,
} from '../utils/packageShare';

interface SharePackageControlProps {
  pkg: TestPackage;
  variant?: 'overlay' | 'dark' | 'light';
  align?: 'left' | 'right';
}

export const SharePackageControl: React.FC<SharePackageControlProps> = ({
  pkg,
  variant = 'overlay',
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const shareUrl = buildPackageShareUrl(pkg.id);
  const whatsappHref = buildWhatsAppShareHref(pkg, shareUrl);

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copyTextSafely(shareUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1600);
    }
  };

  const buttonClasses =
    variant === 'overlay'
      ? 'w-8 h-8 rounded-lg bg-slate-950/80 hover:bg-slate-900 text-white border border-white/15 backdrop-blur-xs flex items-center justify-center transition-colors'
      : variant === 'dark'
      ? 'p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors'
      : 'px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors';

  return (
    <div
      ref={containerRef}
      className="relative shrink-0"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={buttonClasses}
        aria-label={`Share ${pkg.title}`}
        aria-expanded={open}
      >
        <Share2 className="w-3.5 h-3.5" />
        {variant === 'light' && <span>Share</span>}
      </button>

      {open && (
        <div
          className={`absolute top-full mt-2 ${
            align === 'right' ? 'right-0' : 'left-0'
          } w-64 rounded-2xl bg-white border border-slate-200 shadow-2xl p-3 z-40 text-left text-slate-900`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-orange-600">
                Share Aligarh Package
              </div>
              <div className="text-xs font-bold text-slate-900 truncate">{pkg.title}</div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700"
              aria-label="Close share menu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5 text-xs">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Share via WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className={`w-full px-3 py-2.5 rounded-xl border font-bold flex items-center justify-between gap-2 transition-colors ${
                copied
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
              }`}
            >
              <span className="flex items-center gap-2">
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Link2 className="w-4 h-4 text-orange-600 shrink-0" />
                )}
                <span>{copied ? 'Direct Link Copied' : 'Copy Direct Link'}</span>
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                ₹{pkg.discountedPrice}
              </span>
            </button>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500 leading-snug">
            Includes {DSD_FLAGSHIP_INFO.shortAddress} branding &amp; pricing.
          </div>
        </div>
      )}
    </div>
  );
};
