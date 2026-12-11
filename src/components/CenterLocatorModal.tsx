import React from 'react';
import { X, MapPin, Mail, Clock, Star, CheckCircle2, ExternalLink, Globe } from 'lucide-react';
import { DSD_CENTERS, ALIGARH_REVIEWS } from '../data/diagnosticData';

interface CenterLocatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CenterLocatorModal: React.FC<CenterLocatorModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const center = DSD_CENTERS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-orange-400" />
            <div>
              <h3 className="text-lg font-bold">Dr. Shastri Diagnostics — Aligarh</h3>
              <p className="text-[11px] text-slate-300">
                Ramghat Road Flagship Pathology &amp; 12-Lead ECG Lab
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
            aria-label="Close center details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Flagship Address Card */}
          <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-bold text-base text-slate-900">{center.name}</h4>
                <div className="text-xs font-semibold text-orange-600 mt-0.5">{center.labType}</div>
              </div>

              <div className="flex items-center gap-1 text-xs font-bold text-slate-900 shrink-0">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span>{center.rating}</span>
                <span className="text-slate-500 font-medium">({center.reviewCount}+)</span>
              </div>
            </div>

            <div className="text-xs text-slate-700 space-y-2 pt-1">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">{center.address}</div>
                  <div className="text-slate-500">
                    {center.city} – {center.pincode}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>{center.hours}</span>
              </div>

              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                <a
                  href={`mailto:${center.email}`}
                  className="text-orange-600 font-bold hover:underline"
                >
                  {center.email}
                </a>
                <span className="text-slate-400">·</span>
                <span className="text-slate-600">{center.contactMethod}</span>
              </div>

              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-500 shrink-0" />
                <a
                  href={center.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-700 font-semibold hover:text-orange-600 hover:underline"
                >
                  drshastri.com
                </a>
              </div>
            </div>

            {/* Services Available */}
            <div className="pt-3 border-t border-slate-200/80 space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Available Walk-In &amp; Home Services
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
                {center.services.map((svc, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{svc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Landmark: {center.landmark}</span>
              <a
                href={`https://maps.google.com/?q=Dr+Shastri+Diagnostics+Ramghat+Road+Kishan+Ganj+Aligarh+202001`}
                target="_blank"
                rel="noreferrer"
                className="text-orange-600 font-bold hover:underline flex items-center gap-1 shrink-0"
              >
                <span>Open Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Patient Reviews Preview */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase text-slate-500 tracking-wider">
              Verified Aligarh Patient Feedback
            </div>
            <div className="space-y-2.5">
              {ALIGARH_REVIEWS.map((rev) => (
                <div
                  key={rev.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      {rev.author} · {rev.locality}
                    </span>
                    <span className="text-amber-600 font-bold flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
