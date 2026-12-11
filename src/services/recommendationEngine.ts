import { DSD_PACKAGES } from '../data/diagnosticData';
import { TestPackage } from '../types/diagnostic';
import {
  PatientHealthProfile,
  BrowsingHistory,
  PersonalizedRecommendation,
} from '../types/recommendation';

const PROFILE_STORAGE_KEY = 'dsd_patient_health_profile_v1';
const HISTORY_STORAGE_KEY = 'dsd_browsing_history_v1';

export const DEFAULT_HEALTH_PROFILE: PatientHealthProfile = {
  completed: false,
  lastUpdated: new Date().toISOString(),
  ageGroup: '31-45',
  gender: 'Male',
  medications: [],
  dailyRoutine: {
    sleepHours: '6-8 hrs',
    workStyle: 'Desk / High Screen Time',
    stressLevel: 'Moderate',
    dietPreference: 'Vegetarian',
    hydrationAndHabits: ['Low Sunlight Exposure'],
  },
  medicalHistory: [],
};

export const DEFAULT_BROWSING_HISTORY: BrowsingHistory = {
  viewedPackageIds: [],
  bookedPackageIds: [],
  recentSearches: [],
};

export function loadPatientProfile(): PatientHealthProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_HEALTH_PROFILE;
    return { ...DEFAULT_HEALTH_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_HEALTH_PROFILE;
  }
}

export function savePatientProfile(profile: PatientHealthProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error('Failed to save profile', e);
  }
}

export function loadBrowsingHistory(): BrowsingHistory {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return DEFAULT_BROWSING_HISTORY;
    return { ...DEFAULT_BROWSING_HISTORY, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_BROWSING_HISTORY;
  }
}

export function saveBrowsingHistory(history: BrowsingHistory): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch (e) {
    console.error('Failed to save history', e);
  }
}

export function clearRecommendationStorage(): void {
  try {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear recommendation PHI storage', e);
  }
}

/**
 * Deterministic Clinical Matrix Algorithm:
 * Scores every DSD package using medications, daily routine, medical history,
 * and previously viewed/booked packages so recommendations update immediately
 * with zero latency and also blend seamlessly with Gemini AI refinements.
 */
export function computeClinicalMatrixRecommendations(
  profile: PatientHealthProfile,
  history: BrowsingHistory
): PersonalizedRecommendation[] {
  const scored: {
    pkg: TestPackage;
    score: number;
    reasons: string[];
    tags: string[];
    source: PersonalizedRecommendation['source'];
  }[] = DSD_PACKAGES.map((pkg) => ({
    pkg,
    score: pkg.popular ? 78 : 70,
    reasons: [],
    tags: [],
    source: 'Preventive Baseline',
  }));

  const findEntry = (id: string) => scored.find((s) => s.pkg.id === id);

  // 1. Evaluate Medications
  const meds = profile.medications;
  if (meds.includes('Metformin / Diabetes Meds')) {
    const d = findEntry('dsd-diabetes-hba1c');
    if (d) {
      d.score += 24;
      d.tags.push('Matched to Diabetes Medication');
      d.reasons.push('Monitors 90-day HbA1c glycemic efficacy and renal filtration while on anti-diabetic therapy.');
      d.source = 'AI + Clinical Profile';
    }
    const lk = findEntry('dsd-liver-kidney-combo');
    if (lk) {
      lk.score += 16;
      lk.tags.push('Medication Organ Safety Check');
      lk.reasons.push('Tracks kidney creatinine clearance and liver enzymes during long-term oral medication use.');
      lk.source = 'AI + Clinical Profile';
    }
  }

  if (meds.includes('Thyronorm / Levothyroxine')) {
    const t = findEntry('dsd-thyroid-care');
    if (t) {
      t.score += 26;
      t.tags.push('Thyroid Dosage Titration Match');
      t.reasons.push('Essential T3, T4, and Ultra-TSH tracking to calibrate your daily thyroid hormone replacement dosage.');
      t.source = 'AI + Clinical Profile';
    }
  }

  if (meds.includes('Statins / Cholesterol') || meds.includes('BP / Hypertension Meds')) {
    const c = findEntry('dsd-cardiac-lipid');
    if (c) {
      c.score += 25;
      c.tags.push('Matched to Cardiac & BP Routine');
      c.reasons.push('Evaluates LDL/HDL ratios and triglycerides for patients managing blood pressure or lipid therapy.');
      c.source = 'AI + Clinical Profile';
    }
    const lk = findEntry('dsd-liver-kidney-combo');
    if (lk) {
      lk.score += 14;
      lk.tags.push('Statin Liver Enzyme Monitor');
      lk.reasons.push('Checks SGOT/SGPT transaminases and electrolytes recommended alongside lipid/BP medications.');
      lk.source = 'AI + Clinical Profile';
    }
  }

  if (meds.includes('Painkillers / NSAIDs')) {
    const lk = findEntry('dsd-liver-kidney-combo');
    if (lk) {
      lk.score += 24;
      lk.tags.push('Renal & Hepatic Safety Shield');
      lk.reasons.push('Screens kidney filtration (Creatinine/Urea) and liver markers impacted by frequent painkiller usage.');
      lk.source = 'AI + Clinical Profile';
    }
  }

  if (meds.includes('Vitamin Supplements')) {
    const v = findEntry('dsd-vitamins-duo');
    if (v) {
      v.score += 20;
      v.tags.push('Supplement Absorption Audit');
      v.reasons.push('Verifies serum 25-OH Vitamin D3 and active B12 levels to prevent deficiency or hypervitaminosis.');
      v.source = 'AI + Clinical Profile';
    }
  }

  // 2. Evaluate Daily Routine & Lifestyle
  const routine = profile.dailyRoutine;
  if (
    routine.workStyle === 'Desk / High Screen Time' ||
    routine.hydrationAndHabits.includes('Low Sunlight Exposure') ||
    routine.dietPreference === 'Vegetarian'
  ) {
    const v = findEntry('dsd-vitamins-duo');
    if (v) {
      v.score += 15;
      if (v.tags.length === 0) v.tags.push('Indoor Desk & Diet Match');
      if (v.reasons.length === 0) {
        v.reasons.push('Indoor desk routines and vegetarian diets frequently correlate with low Vitamin D3 and B12 reserves.');
      }
      if (profile.completed) v.source = 'AI + Clinical Profile';
    }
  }

  if (
    routine.stressLevel === 'High' ||
    routine.sleepHours === 'Less than 6 hrs' ||
    routine.hydrationAndHabits.includes('Smoking')
  ) {
    const c = findEntry('dsd-cardiac-lipid');
    if (c) {
      c.score += 18;
      if (c.tags.length === 0) c.tags.push('High Stress & Sleep Rhythm Match');
      if (c.reasons.length === 0) {
        c.reasons.push('Short sleep cycles and high occupational stress elevate triglycerides and cardiovascular inflammation.');
      }
      if (profile.completed) c.source = 'AI + Clinical Profile';
    }
  }

  if (routine.hydrationAndHabits.includes('Occasional Alcohol')) {
    const lk = findEntry('dsd-liver-kidney-combo');
    if (lk) {
      lk.score += 18;
      if (lk.tags.length === 0) lk.tags.push('Metabolic & Liver Wellness');
      if (lk.reasons.length === 0) {
        lk.reasons.push('Comprehensive hepatic enzyme and bilirubin screening tailored to your lifestyle habits.');
      }
      if (profile.completed) lk.source = 'AI + Clinical Profile';
    }
  }

  // 3. Evaluate Medical History & Age Group
  const hist = profile.medicalHistory;
  if ( profile.ageGroup === '46-60' || profile.ageGroup === '60+') {
    const sen = findEntry('dsd-senior-executive');
    if (sen) {
      sen.score += 22;
      sen.tags.push(`Tailored for ${profile.ageGroup} Age Profile`);
      sen.reasons.push('84-parameter gold standard screening covering cardiac hs-CRP, bone vitamins, HbA1c, and organ health.');
      sen.source = 'AI + Clinical Profile';
    }
  }

  if (hist.includes('Diabetes / Prediabetes')) {
    const d = findEntry('dsd-diabetes-hba1c');
    if (d) {
      d.score += 20;
      if (d.tags.length === 0) d.tags.push('Matched to Glycemic History');
      if (d.reasons.length === 0) d.reasons.push('Tracks fasting glucose, HbA1c, and microalbuminuria for proactive sugar management.');
      d.source = 'AI + Clinical Profile';
    }
  }

  if (hist.includes('Thyroid Disorder') || hist.includes('Frequent Fatigue / Hair Fall')) {
    const t = findEntry('dsd-thyroid-care');
    if (t) {
      t.score += 19;
      if (t.tags.length === 0) t.tags.push('Fatigue & Thyroid Biomarker Match');
      if (t.reasons.length === 0) t.reasons.push('Screens T3, T4, TSH, and Anti-TPO antibodies linked to chronic fatigue and metabolism.');
      t.source = 'AI + Clinical Profile';
    }
  }

  if (hist.includes('High Cholesterol / BP')) {
    const c = findEntry('dsd-cardiac-lipid');
    if (c) {
      c.score += 19;
      if (c.tags.length === 0) c.tags.push('Lipid & Arterial Risk Match');
      if (c.reasons.length === 0) c.reasons.push('Monitors coronary risk ratios and cholesterol fractions based on your medical history.');
      dSource(c);
    }
  }

  if (hist.includes('Fatty Liver / Acidity')) {
    const lk = findEntry('dsd-liver-kidney-combo');
    if (lk) {
      lk.score += 19;
      if (lk.tags.length === 0) lk.tags.push('Digestive & Hepatic History Match');
      if (lk.reasons.length === 0) lk.reasons.push('Evaluates liver enzymes, bilirubin, and renal filtration linked to fatty liver and acidity.');
      lk.source = 'AI + Clinical Profile';
    }
  }

  if (hist.includes('Recent Fever / Weakness')) {
    const f = findEntry('dsd-fever-dengue');
    if (f) {
      f.score += 25;
      f.tags.push('Acute Fever & Platelet Check');
      f.reasons.push('Express 4-hour turnaround panel for CBC, platelet count, Dengue NS1, and infection markers.');
      f.source = 'AI + Clinical Profile';
    }
  }

  // 4. Evaluate Browsing & Booking History (Dynamic Collaborative / Complementary Logic)
  history.viewedPackageIds.forEach((viewedId, index) => {
    const recencyBoost = Math.max(6, 16 - index * 3);
    const viewedItem = findEntry(viewedId);
    if (viewedItem) {
      viewedItem.score += recencyBoost;
      if (viewedItem.tags.length === 0) {
        viewedItem.tags.push('Based on Recently Viewed Test');
      }
      if (viewedItem.reasons.length === 0) {
        viewedItem.reasons.push(`You recently inspected ${viewedItem.pkg.title} (${viewedItem.pkg.parametersCount} parameters).`);
      }
      if (viewedItem.source === 'Preventive Baseline') {
        viewedItem.source = 'Browsing & Booking History';
      }

      // Also boost complementary full-body or organ package
      if (viewedItem.pkg.category === 'Diabetes' || viewedItem.pkg.category === 'Cardiac & ECG') {
        const fullBody = findEntry('dsd-full-body-smart');
        if (fullBody) {
          fullBody.score += 10;
          if (fullBody.tags.length === 0) fullBody.tags.push('Complements Your Viewed Tests');
          if (fullBody.reasons.length === 0) {
            fullBody.reasons.push('Combines your viewed test parameters with Complete Blood Count, LFT, KFT, and Thyroid at 60% savings.');
          }
          if (fullBody.source === 'Preventive Baseline') fullBody.source = 'Browsing & Booking History';
        }
      }
    }
  });

  history.bookedPackageIds.forEach((bookedId) => {
    const bookedPkg = DSD_PACKAGES.find((p) => p.id === bookedId);
    if (!bookedPkg) return;

    // Recommend follow-up or complementary package for booked tests
    if (bookedPkg.id === 'dsd-full-body-smart') {
      const vit = findEntry('dsd-vitamins-duo');
      if (vit) {
        vit.score += 18;
        vit.tags.push('Recommended Add-On to Full Body');
        vit.reasons.push('Pairs with your Full Body Shield by adding Vitamin D3 & B12 nerve/bone screening.');
        vit.source = 'Browsing & Booking History';
      }
    } else {
      const fb = findEntry('dsd-full-body-smart');
      if (fb) {
        fb.score += 15;
        if (fb.tags.length === 0) fb.tags.push('Upgrade from Your Booked Test');
        if (fb.reasons.length === 0) fb.reasons.push('Covers 68 complete organ parameters alongside your selected diagnostic test.');
        fb.source = 'Browsing & Booking History';
      }
    }
  });

  // Ensure Smart Full Body Shield has a strong baseline reason if nothing else triggered
  const smartBody = findEntry('dsd-full-body-smart');
  if (smartBody && smartBody.tags.length === 0) {
    smartBody.tags.push('Annual Preventive Benchmark');
    smartBody.reasons.push('Covers 68 essential blood & urine parameters including CBC, Lipid, Liver, Kidney, Thyroid, and Sugar.');
  }

  const seniorBody = findEntry('dsd-senior-executive');
  if (seniorBody && seniorBody.tags.length === 0) {
    seniorBody.tags.push('Complete 84-Param Master Audit');
    seniorBody.reasons.push('Includes Vitamin D3, B12, HbA1c, and cardiac inflammation markers in one single morning sample.');
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => ({
      package: item.pkg,
      matchScore: Math.min(99, Math.max(86, item.score)),
      rationaleTag: item.tags[0] || 'Recommended for Your Routine',
      clinicalReason:
        item.reasons[0] ||
        `Comprehensive ${item.pkg.parametersCount}-parameter diagnostic panel with ${item.pkg.reportTAT} report turnaround.`,
      source: item.source,
    }));
}

function dSource(item: { source: PersonalizedRecommendation['source'] }) {
  item.source = 'AI + Clinical Profile';
}

export async function fetchHybridRecommendations(
  profile: PatientHealthProfile,
  history: BrowsingHistory
): Promise<PersonalizedRecommendation[]> {
  const localRecs = computeClinicalMatrixRecommendations(profile, history);

  // Only invoke Gemini AI refinement when user has completed the intake interview or has rich history
  if (!profile.completed && history.viewedPackageIds.length === 0 && history.bookedPackageIds.length === 0) {
    return localRecs;
  }

  try {
    const availablePackages = DSD_PACKAGES.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      parametersCount: p.parametersCount,
      description: p.description,
    }));

    const response = await fetch('/api/gemini/personalized-recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile,
        history,
        availablePackages,
      }),
    });

    if (!response.ok) return localRecs;
    const data = await response.json();
    if (data.fallback || !Array.isArray(data.recommendations) || data.recommendations.length === 0) {
      return localRecs;
    }

    const aiMapped: PersonalizedRecommendation[] = [];
    for (const rec of data.recommendations) {
      const matchedPkg = DSD_PACKAGES.find((p) => p.id === rec.packageId);
      if (matchedPkg && !aiMapped.some((m) => m.package.id === matchedPkg.id)) {
        aiMapped.push({
          package: matchedPkg,
          matchScore: Math.min(99, Math.max(88, Number(rec.matchScore) || 95)),
          rationaleTag: rec.rationaleTag || 'Gemini AI Clinical Match',
          clinicalReason: rec.clinicalReason || matchedPkg.description,
          source: profile.completed ? 'AI + Clinical Profile' : 'Browsing & Booking History',
        });
      }
    }

    // Fill up to 3 if AI returned fewer
    for (const fallbackItem of localRecs) {
      if (aiMapped.length >= 3) break;
      if (!aiMapped.some((m) => m.package.id === fallbackItem.package.id)) {
        aiMapped.push(fallbackItem);
      }
    }

    return aiMapped.slice(0, 3);
  } catch {
    return localRecs;
  }
}
