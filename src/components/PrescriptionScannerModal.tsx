import React, { useState } from 'react';
import { X, Sparkles, Upload, FileText, Check, AlertCircle, ShoppingBag, Loader2 } from 'lucide-react';
import { PrescriptionAnalysisResult, TestPackage } from '../types/diagnostic';
import { DSD_PACKAGES } from '../data/diagnosticData';

interface PrescriptionScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPackageToCart: (pkg: TestPackage) => void;
}

export const PrescriptionScannerModal: React.FC<PrescriptionScannerModalProps> = ({
  isOpen,
  onClose,
  onAddPackageToCart,
}) => {
  const [prescriptionText, setPrescriptionText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PrescriptionAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!prescriptionText && !selectedImage) {
      setError('Please upload a prescription image or enter written doctor notes.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/gemini/analyze-prescription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prescriptionText,
          imageBase64: selectedImage,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze prescription');
      }

      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Error communicating with Gemini AI server');
    } finally {
      setLoading(false);
    }
  };

  const handleAddAllToCart = () => {
    if (!result) return;
    result.prescribedTests.forEach((test) => {
      const matched = DSD_PACKAGES.find(
        (p) => p.id === test.matchedPackageId || p.title.toLowerCase().includes(test.testName.toLowerCase())
      );
      if (matched) {
        onAddPackageToCart(matched);
      } else {
        // Fallback to Smart Full Body
        onAddPackageToCart(DSD_PACKAGES[0]);
      }
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-700 via-orange-600 to-amber-600 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-lg font-bold">AI Prescription Scanner</h3>
              <p className="text-[11px] text-orange-100">Powered by Gemini AI Engine</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-orange-800/80 hover:bg-orange-900 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          
          {!result ? (
            <>
              <p className="text-xs text-slate-600 leading-relaxed">
                Upload your doctor's handwritten or printed prescription slip. Gemini AI will automatically extract required diagnostic tests, match them to DSD packages, and prepare your booking cart.
              </p>

              {/* Upload Dropzone */}
              <div className="border-2 border-dashed border-slate-300 hover:border-orange-500 rounded-2xl p-6 text-center bg-slate-50 transition-colors">
                {selectedImage ? (
                  <div className="space-y-3">
                    <img
                      src={selectedImage}
                      alt="Prescription preview"
                      className="max-h-48 mx-auto rounded-xl shadow-md object-contain"
                    />
                    <button
                      onClick={() => setSelectedImage(null)}
                      className="text-xs font-bold text-red-600 hover:underline"
                    >
                      Remove Image
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer block space-y-2">
                    <Upload className="w-8 h-8 text-orange-600 mx-auto" />
                    <div className="text-xs font-bold text-slate-800">
                      Click to upload prescription photo (JPG / PNG)
                    </div>
                    <div className="text-[11px] text-slate-400">or drag & drop file here</div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Text Fallback */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Or enter doctor's prescription text manually:
                </label>
                <textarea
                  value={prescriptionText}
                  onChange={(e) => setPrescriptionText(e.target.value)}
                  rows={3}
                  placeholder="e.g. Rx: Fasting Glucose, HbA1c, Thyroid Profile TSH, Lipid Profile, CBC with ESR..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 placeholder:text-slate-400"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Action */}
              <button
                onClick={handleAnalyze}
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-600/20 disabled:opacity-50 transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Gemini AI is reading prescription...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Analyze Prescription Now</span>
                  </>
                )}
              </button>
            </>
          ) : (
            /* Result View */
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-sm text-emerald-800">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Prescription Successfully Decoded</span>
                </div>
                {result.doctorName && <div>Doctor: <strong>{result.doctorName}</strong></div>}
                <div>{result.clinicalNotes}</div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">Extracted Diagnostic Tests ({result.prescribedTests.length}):</div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {result.prescribedTests.map((t, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{t.testName}</div>
                        {t.matchedPackageTitle && (
                          <div className="text-[11px] text-orange-600 font-semibold mt-0.5">
                            Matched: {t.matchedPackageTitle}
                          </div>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-mono">
                        {t.urgency}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[10px] text-slate-400 italic leading-relaxed">
                {result.disclaimer}
              </p>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setResult(null)}
                  className="flex-1 py-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50"
                >
                  Scan Another
                </button>
                <button
                  onClick={handleAddAllToCart}
                  className="flex-1 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-orange-600/20"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add All to Cart</span>
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
