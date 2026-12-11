import React, { useState } from 'react';
import {
  X,
  Pill,
  Sun,
  HeartPulse,
  Check,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { PatientHealthProfile } from '../types/recommendation';

interface HealthIntakeWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProfile: PatientHealthProfile;
  onSaveProfile: (updated: PatientHealthProfile) => void;
  onClearHistory: () => void;
}

const MEDICATION_OPTIONS = [
  'Metformin / Diabetes Meds',
  'Thyronorm / Levothyroxine',
  'Statins / Cholesterol',
  'BP / Hypertension Meds',
  'Painkillers / NSAIDs',
  'Vitamin Supplements',
  'Antacids / Gastric Meds',
  'None',
];

const HABIT_OPTIONS = [
  'Low Sunlight Exposure',
  'High Tea/Coffee (3+ cups)',
  'Smoking',
  'Occasional Alcohol',
  'Irregular Meal Timings',
];

const HISTORY_OPTIONS = [
  'Diabetes / Prediabetes',
  'Thyroid Disorder',
  'High Cholesterol / BP',
  'Fatty Liver / Acidity',
  'Joint / Back Pain',
  'Frequent Fatigue / Hair Fall',
  'Recent Fever / Weakness',
];

export const HealthIntakeWizardModal: React.FC<HealthIntakeWizardModalProps> = ({
  isOpen,
  onClose,
  initialProfile,
  onSaveProfile,
  onClearHistory,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState<PatientHealthProfile>(initialProfile);

  if (!isOpen) return null;

  const toggleMedication = (med: string) => {
    if (med === 'None') {
      setDraft({ ...draft, medications: ['None'] });
      return;
    }
    const withoutNone = draft.medications.filter((m) => m !== 'None');
    const exists = withoutNone.includes(med);
    const next = exists
      ? withoutNone.filter((m) => m !== med)
      : [...withoutNone, med];
    setDraft({ ...draft, medications: next });
  };

  const toggleHabit = (habit: string) => {
    const current = draft.dailyRoutine.hydrationAndHabits;
    const exists = current.includes(habit);
    const next = exists ? current.filter((h) => h !== habit) : [...current, habit];
    setDraft({
      ...draft,
      dailyRoutine: { ...draft.dailyRoutine, hydrationAndHabits: next },
    });
  };

  const toggleHistory = (item: string) => {
    const exists = draft.medicalHistory.includes(item);
    const next = exists
      ? draft.medicalHistory.filter((h) => h !== item)
      : [...draft.medicalHistory, item];
    setDraft({ ...draft, medicalHistory: next });
  };

  const handleFinish = () => {
    const completedProfile: PatientHealthProfile = {
      ...draft,
      completed: true,
      lastUpdated: new Date().toISOString(),
    };
    onSaveProfile(completedProfile);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Clinical Intake & Routine Interview</h3>
              <p className="text-xs text-slate-300">
                Hybrid Gemini AI + DSD Pathologist Matrix — Step {step} of 3
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
            aria-label="Close intake modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Indicator */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 grid grid-cols-3 gap-3 text-xs font-bold">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`flex items-center gap-2 py-1.5 px-3 rounded-lg transition-colors text-left ${
              step === 1
                ? 'bg-orange-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Pill className="w-4 h-4 shrink-0" />
            <span className="truncate">1. Medications</span>
          </button>

          <button
            type="button"
            onClick={() => setStep(2)}
            className={`flex items-center gap-2 py-1.5 px-3 rounded-lg transition-colors text-left ${
              step === 2
                ? 'bg-orange-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Sun className="w-4 h-4 shrink-0" />
            <span className="truncate">2. Daily Routine</span>
          </button>

          <button
            type="button"
            onClick={() => setStep(3)}
            className={`flex items-center gap-2 py-1.5 px-3 rounded-lg transition-colors text-left ${
              step === 3
                ? 'bg-orange-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <HeartPulse className="w-4 h-4 shrink-0" />
            <span className="truncate">3. Health History</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs flex-1">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  Basic Profile & Ongoing Medications
                </h4>
                <p className="text-slate-500 mt-0.5">
                  Regular medicines affect liver enzymes, kidney filtration, and hormone levels. Select any ongoing medicines so our engine can suggest appropriate monitoring panels.
                </p>
              </div>

              {/* Age Group & Gender */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-2">Age Group</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['18-30', '31-45', '46-60', '60+'] as const).map((ag) => (
                      <button
                        key={ag}
                        type="button"
                        onClick={() => setDraft({ ...draft, ageGroup: ag })}
                        className={`py-2.5 px-2 rounded-xl font-bold border transition-all ${
                          draft.ageGroup === ag
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {ag}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-2">Gender</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Male', 'Female', 'Other'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setDraft({ ...draft, gender: g })}
                        className={`py-2.5 px-2 rounded-xl font-bold border transition-all ${
                          draft.gender === g
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Medications */}
              <div>
                <label className="font-bold text-slate-700 block mb-2">
                  Current Medications or Daily Supplements (Select all that apply)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MEDICATION_OPTIONS.map((med) => {
                    const active = draft.medications.includes(med);
                    return (
                      <button
                        key={med}
                        type="button"
                        onClick={() => toggleMedication(med)}
                        className={`p-3 rounded-xl border text-left font-semibold flex items-center justify-between transition-all ${
                          active
                            ? 'border-orange-600 bg-orange-50/80 text-orange-950 shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span>{med}</span>
                        {active && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  Daily Routine, Work Schedule & Dietary Habits
                </h4>
                <p className="text-slate-500 mt-0.5">
                  Your work environment, sleep cycle, and diet directly influence Vitamin D3/B12 reserves, cortisol stress markers, and lipid ratios.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">Daily Work Routine</label>
                  <select
                    value={draft.dailyRoutine.workStyle}
                    onChange={(e: any) =>
                      setDraft({
                        ...draft,
                        dailyRoutine: { ...draft.dailyRoutine, workStyle: e.target.value },
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900 bg-white"
                  >
                    <option value="Desk / High Screen Time">Desk / High Screen Time (Indoor)</option>
                    <option value="Field / Active">Field / Active Movement</option>
                    <option value="Shift / Night Work">Shift / Late Night Schedule</option>
                    <option value="Homemaker / Retired">Homemaker / Retired</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">Average Nightly Sleep</label>
                  <select
                    value={draft.dailyRoutine.sleepHours}
                    onChange={(e: any) =>
                      setDraft({
                        ...draft,
                        dailyRoutine: { ...draft.dailyRoutine, sleepHours: e.target.value },
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900 bg-white"
                  >
                    <option value="Less than 6 hrs">Less than 6 hours (Disturbed)</option>
                    <option value="6-8 hrs">6 to 8 hours (Restful)</option>
                    <option value="More than 8 hrs">More than 8 hours</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">Dietary Pattern</label>
                  <select
                    value={draft.dailyRoutine.dietPreference}
                    onChange={(e: any) =>
                      setDraft({
                        ...draft,
                        dailyRoutine: { ...draft.dailyRoutine, dietPreference: e.target.value },
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900 bg-white"
                  >
                    <option value="Vegetarian">Pure Vegetarian (Low B12 risk)</option>
                    <option value="Balanced">Mixed Balanced Diet</option>
                    <option value="Non-Vegetarian">Regular Non-Vegetarian</option>
                    <option value="High Sugar / Processed">Frequent Outside / High Carb</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">Perceived Daily Stress</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Low', 'Moderate', 'High'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            dailyRoutine: { ...draft.dailyRoutine, stressLevel: lvl },
                          })
                        }
                        className={`py-2.5 px-2 rounded-xl font-bold border transition-all ${
                          draft.dailyRoutine.stressLevel === lvl
                            ? 'bg-orange-600 text-white border-orange-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-2">
                  Lifestyle & Daily Habits
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {HABIT_OPTIONS.map((habit) => {
                    const active = draft.dailyRoutine.hydrationAndHabits.includes(habit);
                    return (
                      <button
                        key={habit}
                        type="button"
                        onClick={() => toggleHabit(habit)}
                        className={`p-3 rounded-xl border text-left font-semibold flex items-center justify-between transition-all ${
                          active
                            ? 'border-orange-600 bg-orange-50/80 text-orange-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span>{habit}</span>
                        {active && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  Medical History & Recent Symptoms
                </h4>
                <p className="text-slate-500 mt-0.5">
                  Select any past diagnoses, family conditions, or ongoing symptoms to calibrate your personalized DSD checkup packages.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {HISTORY_OPTIONS.map((item) => {
                  const active = draft.medicalHistory.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleHistory(item)}
                      className={`p-3.5 rounded-xl border text-left font-semibold flex items-center justify-between transition-all ${
                        active
                          ? 'border-orange-600 bg-orange-50/80 text-orange-950 shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span>{item}</span>
                      {active && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-slate-800">Reset Browsing & Booking Memory</div>
                  <div className="text-[11px] text-slate-500">
                    Clear previously viewed tests and start fresh with default recommendations.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-200/60 font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear History</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as 1 | 2)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs flex items-center gap-1.5 hover:bg-slate-100"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Step</span>
            </button>
          ) : (
            <div className="text-[11px] text-slate-500">
              Takes under 45 seconds · Stored privately on device
            </div>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((step + 1) as 2 | 3)}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              <span>Next Step</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-orange-600/20"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate My Personalized Tests</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
