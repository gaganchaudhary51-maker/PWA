import React, { useState } from 'react';
import { X, Activity, ShieldAlert, HeartPulse, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { HealthRiskOutput, TestPackage } from '../types/diagnostic';
import { DSD_PACKAGES } from '../data/diagnosticData';

interface HealthRiskCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPackage: (pkg: TestPackage) => void;
}

export const HealthRiskCalculatorModal: React.FC<HealthRiskCalculatorModalProps> = ({
  isOpen,
  onClose,
  onSelectPackage,
}) => {
  const [age, setAge] = useState(42);
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [weightKg, setWeightKg] = useState(74);
  const [heightCm, setHeightCm] = useState(172);
  const [smoking, setSmoking] = useState(false);
  const [diabetesHistory, setDiabetesHistory] = useState(true);
  const [hypertension, setHypertension] = useState(false);
  const [fatigueLevel, setFatigueLevel] = useState<'Low' | 'Moderate' | 'High'>('Moderate');
  const [activityLevel, setActivityLevel] = useState<'Sedentary' | 'Active' | 'Very Active'>('Sedentary');

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HealthRiskOutput | null>(null);

  if (!isOpen) return null;

  const heightM = heightCm / 100;
  const bmi = parseFloat((weightKg / (heightM * heightM)).toFixed(1));

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/gemini/health-risk-assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          age,
          gender,
          bmi,
          smoking,
          diabetesHistory,
          hypertension,
          fatigueLevel,
          activityLevel,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to compute risk score');

      // Map recommended package IDs to actual DSD_PACKAGES
      const mappedPkgs = (data.recommendedPackages || []).map((rec: any) =>
        DSD_PACKAGES.find((p) => p.id === rec.id) || DSD_PACKAGES[0]
      );

      setResult({
        ...data,
        recommendedPackages: mappedPkgs.length > 0 ? mappedPkgs : [DSD_PACKAGES[0], DSD_PACKAGES[1]],
      });
    } catch (err) {
      // Fallback calculation
      let score = 30;
      if (bmi > 25) score += 15;
      if (smoking) score += 20;
      if (diabetesHistory) score += 15;
      if (hypertension) score += 15;
      if (age > 45) score += 10;

      const cat = score > 60 ? 'High Risk' : score > 35 ? 'Moderate Risk' : 'Low Risk';

      setResult({
        overallRiskScore: Math.min(score, 90),
        riskCategory: cat,
        riskFactors: [
          bmi > 25 ? `Elevated Body Mass Index (BMI ${bmi})` : 'Sedentary Lifestyle',
          smoking ? 'Active Tobacco Consumption' : 'Age-related metabolic changes',
          diabetesHistory ? 'Familial Metabolic Diabetes Risk' : 'Fatigue Symptoms'
        ],
        recommendedPackages: [DSD_PACKAGES[0], DSD_PACKAGES[1]],
        healthAdvice: [
          'Schedule an annual fasting blood glucose and lipid profile screening.',
          'Adopt 30 minutes of daily physical exercise.',
          'Maintain balanced hydration and sleep hygiene.'
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-orange-400" />
            <div>
              <h3 className="text-lg font-bold">Preventive Health Risk Calculator</h3>
              <p className="text-[11px] text-slate-400">DS Dr. Shastri Clinical Audit Tool</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          
          {!result ? (
            <div className="space-y-4 text-xs">
              
              {/* Age & Gender */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Age (Years)</label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Gender</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender('Male')}
                      className={`py-2 rounded-xl font-bold transition-all ${
                        gender === 'Male' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Male
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender('Female')}
                      className={`py-2 rounded-xl font-bold transition-all ${
                        gender === 'Female' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Female
                    </button>
                  </div>
                </div>
              </div>

              {/* Weight, Height & Calculated BMI */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Height (cm)</label>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-500 block mb-1">Calculated BMI</label>
                  <div className="p-2.5 rounded-xl bg-slate-100 font-mono font-extrabold text-slate-900 text-center">
                    {bmi}
                  </div>
                </div>
              </div>

              {/* Checkboxes */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="font-bold text-slate-800">Medical History & Factors:</div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={smoking}
                    onChange={(e) => setSmoking(e.target.checked)}
                    className="w-4 h-4 accent-orange-600 rounded"
                  />
                  <span>Active Tobacco / Smoking Habit</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={diabetesHistory}
                    onChange={(e) => setDiabetesHistory(e.target.checked)}
                    className="w-4 h-4 accent-orange-600 rounded"
                  />
                  <span>Family History of Diabetes / High Sugar</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hypertension}
                    onChange={(e) => setHypertension(e.target.checked)}
                    className="w-4 h-4 accent-orange-600 rounded"
                  />
                  <span>High Blood Pressure / Hypertension</span>
                </label>
              </div>

              {/* Fatigue & Activity Level */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Daily Fatigue Level</label>
                  <select
                    value={fatigueLevel}
                    onChange={(e: any) => setFatigueLevel(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900"
                  >
                    <option value="Low">Low / Rare</option>
                    <option value="Moderate">Moderate / Evening Tiredness</option>
                    <option value="High">High / Constant Exhaustion</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Physical Activity</label>
                  <select
                    value={activityLevel}
                    onChange={(e: any) => setActivityLevel(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900"
                  >
                    <option value="Sedentary">Sedentary (Desk Job)</option>
                    <option value="Active">Moderate (30m Walk)</option>
                    <option value="Very Active">Regular Gym / Sports</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleCalculate}
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-600/20 disabled:opacity-50 transition-all mt-4"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Calculating Risk Assessment...</span>
                  </>
                ) : (
                  <>
                    <HeartPulse className="w-4 h-4" />
                    <span>Calculate Health Risk & Get Diagnostics</span>
                  </>
                )}
              </button>

            </div>
          ) : (
            /* Result View */
            <div className="space-y-5">
              
              {/* Score Display Ring */}
              <div className="text-center p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white relative overflow-hidden">
                <div className="text-xs text-slate-400 uppercase tracking-widest font-semibold mb-1">
                  OVERALL HEALTH RISK AUDIT
                </div>
                <div className="text-5xl font-extrabold font-mono text-orange-400 my-2">
                  {result.overallRiskScore} <span className="text-xl text-slate-400">/ 100</span>
                </div>
                <div className="inline-block px-3 py-1 rounded-full bg-orange-500/20 border border-orange-500/40 text-orange-300 font-bold text-xs uppercase tracking-wider">
                  {result.riskCategory}
                </div>
              </div>

              {/* Identified Risk Factors */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">Identified Health Risk Markers:</div>
                <div className="space-y-1.5">
                  {result.riskFactors.map((factor, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2 font-medium">
                      <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{factor}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lifestyle Advice */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">Preventive Clinical Advice:</div>
                <div className="space-y-1.5 text-xs text-slate-700">
                  {result.healthAdvice.map((advice, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{advice}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Packages */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="text-xs font-bold uppercase text-slate-700">Recommended Diagnostic Checkup:</div>
                {result.recommendedPackages.slice(0, 2).map((pkg) => (
                  <div key={pkg.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-xs text-slate-900">{pkg.title}</div>
                      <div className="text-[11px] text-slate-500">{pkg.parametersCount} Parameters · ₹{pkg.discountedPrice}</div>
                    </div>
                    <button
                      onClick={() => {
                        onSelectPackage(pkg);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-bold hover:bg-orange-700 flex items-center gap-1 shadow-xs shrink-0"
                    >
                      <span>Book</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setResult(null)}
                className="w-full py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                Recalculate Score
              </button>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
