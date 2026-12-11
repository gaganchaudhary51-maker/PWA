import { TestPackage } from './diagnostic';

export interface PatientHealthProfile {
  completed: boolean;
  lastUpdated: string;
  ageGroup: '18-30' | '31-45' | '46-60' | '60+';
  gender: 'Male' | 'Female' | 'Other';
  medications: string[]; // e.g., ['Metformin / Diabetes Meds', 'Thyronorm / Levothyroxine', 'Statins / Cholesterol', 'BP / Hypertension Meds', 'Painkillers / NSAIDs', 'Vitamin Supplements', 'None']
  dailyRoutine: {
    sleepHours: 'Less than 6 hrs' | '6-8 hrs' | 'More than 8 hrs';
    workStyle: 'Desk / High Screen Time' | 'Field / Active' | 'Shift / Night Work' | 'Homemaker / Retired';
    stressLevel: 'Low' | 'Moderate' | 'High';
    dietPreference: 'Vegetarian' | 'Non-Vegetarian' | 'High Sugar / Processed' | 'Balanced';
    hydrationAndHabits: string[]; // e.g., ['High Tea/Coffee', 'Smoking', 'Occasional Alcohol', 'Low Sunlight Exposure']
  };
  medicalHistory: string[]; // e.g., ['Diabetes / Prediabetes', 'Thyroid Disorder', 'High Cholesterol / BP', 'Fatty Liver / Acidity', 'Joint / Back Pain', 'Frequent Fatigue / Hair Fall', 'Recent Fever / Weakness']
}

export interface BrowsingHistory {
  viewedPackageIds: string[];
  bookedPackageIds: string[];
  recentSearches: string[];
}

export interface PersonalizedRecommendation {
  package: TestPackage;
  matchScore: number; // e.g. 98
  rationaleTag: string; // e.g. "Matched to Metformin & Glycemic Routine"
  clinicalReason: string; // 1-sentence clinical explanation
  source: 'AI + Clinical Profile' | 'Browsing & Booking History' | 'Preventive Baseline';
}
