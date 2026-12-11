import { TestPackage } from '../types/diagnostic';
import { DSD_FLAGSHIP_INFO } from '../data/diagnosticData';

export function buildPackageShareUrl(pkgId: string, originOverride?: string): string {
  const origin =
    originOverride ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DSD_FLAGSHIP_INFO.websiteUrl);
  return `${origin.replace(/\/$/, '')}/?pkg=${encodeURIComponent(pkgId)}`;
}

export function buildPackageShareMessage(pkg: TestPackage, shareUrl?: string): string {
  const url = shareUrl || buildPackageShareUrl(pkg.id);
  const priceLine = `₹${pkg.discountedPrice.toLocaleString('en-IN')} (${pkg.discountPercent}% OFF from ₹${pkg.originalPrice.toLocaleString('en-IN')})`;
  return [
    `*${DSD_FLAGSHIP_INFO.brandName} (${DSD_FLAGSHIP_INFO.shortCode}) — Aligarh Flagship*`,
    `${DSD_FLAGSHIP_INFO.shortAddress} · ${DSD_FLAGSHIP_INFO.rating}★ Rated`,
    '',
    `*${pkg.title}*`,
    `${pkg.parametersCount} Parameters · ${pkg.reportTAT} · ${pkg.sampleType}`,
    `Aligarh Offer: ${priceLine}`,
    '',
    'Book 60-min home sample collection / 12-Lead ECG:',
    url,
  ].join('\n');
}

export function buildWhatsAppShareHref(pkg: TestPackage, shareUrl?: string): string {
  const message = buildPackageShareMessage(pkg, shareUrl);
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below if clipboard permission is restricted in embedded frames
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
