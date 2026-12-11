import { TestPackage } from '../types/diagnostic';

export type LoyaltyTier = 'Silver Shield' | 'Gold Cardiac' | 'Platinum Patron';

export interface LoyaltyTransaction {
  id: string;
  date: string;
  title: string;
  category: 'diagnostic' | 'ecg' | 'bonus' | 'redeemed';
  points: number; // positive for earned, negative for redeemed
  orderId?: string;
}

export interface LoyaltyState {
  pointsBalance: number;
  lifetimePoints: number;
  completedTestsCount: number;
  completedEcgCount: number;
  profileBonusClaimed: boolean;
  transactions: LoyaltyTransaction[];
}

export interface LoyaltyProgressMetrics {
  tier: LoyaltyTier;
  currentBalance: number;
  nextMilestone: number;
  milestoneStart: number;
  progressPercent: number;
  pointsRemaining: number;
  nextRewardLabel: string;
}

const LOYALTY_STORAGE_KEY = 'dsd_loyalty_state_v1';

export const POINTS_PER_DIAGNOSTIC_TEST = 100;
export const POINTS_PER_ECG_BOOKING = 150;
export const PROFILE_BONUS_POINTS = 50;
export const REDEEM_POINTS_BLOCK = 200;
export const REDEEM_RUPEE_VALUE = 100;

export const DEFAULT_LOYALTY_STATE: LoyaltyState = {
  pointsBalance: 350,
  lifetimePoints: 350,
  completedTestsCount: 2,
  completedEcgCount: 1,
  profileBonusClaimed: false,
  transactions: [
    {
      id: 'TXN-DSD-103',
      date: '2026-12-03',
      title: '12-Lead Portable Home ECG Booking',
      category: 'ecg',
      points: 150,
      orderId: '#DSD-ALG-78114',
    },
    {
      id: 'TXN-DSD-102',
      date: '2026-11-20',
      title: 'DSD Advanced Diabetes & HbA1c Panel',
      category: 'diagnostic',
      points: 100,
      orderId: '#DSD-ALG-76802',
    },
    {
      id: 'TXN-DSD-101',
      date: '2026-11-04',
      title: 'DSD Smart Full Body Shield',
      category: 'diagnostic',
      points: 100,
      orderId: '#DSD-ALG-75429',
    },
  ],
};

export function loadLoyaltyState(): LoyaltyState {
  try {
    const raw = localStorage.getItem(LOYALTY_STORAGE_KEY);
    if (!raw) return DEFAULT_LOYALTY_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_LOYALTY_STATE,
      ...parsed,
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : DEFAULT_LOYALTY_STATE.transactions,
    };
  } catch {
    return DEFAULT_LOYALTY_STATE;
  }
}

export function saveLoyaltyState(state: LoyaltyState): void {
  try {
    localStorage.setItem(LOYALTY_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to persist DSD loyalty balance', e);
  }
}

export function clearLoyaltyStorage(): void {
  try {
    localStorage.removeItem(LOYALTY_STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear loyalty state', e);
  }
}

export function calculatePackagePoints(pkg: TestPackage): number {
  return pkg.isECGIncluded ? POINTS_PER_ECG_BOOKING : POINTS_PER_DIAGNOSTIC_TEST;
}

export function calculateCartPoints(packages: TestPackage[]): number {
  return packages.reduce((sum, pkg) => sum + calculatePackagePoints(pkg), 0);
}

export function getLoyaltyProgress(state: LoyaltyState): LoyaltyProgressMetrics {
  const balance = Math.max(0, state.pointsBalance);
  const lifetime = Math.max(0, state.lifetimePoints);

  let tier: LoyaltyTier = 'Silver Shield';
  if (lifetime >= 1000) tier = 'Platinum Patron';
  else if (lifetime >= 500) tier = 'Gold Cardiac';

  // Progress circle shows progress toward the next 500-point reward milestone based on active balance
  const stepSize = 500;
  const milestoneStart = Math.floor(balance / stepSize) * stepSize;
  const nextMilestone = milestoneStart + stepSize;
  const pointsIntoMilestone = balance - milestoneStart;
  const progressPercent = Math.min(
    100,
    Math.max(4, Math.round((pointsIntoMilestone / stepSize) * 100))
  );
  const pointsRemaining = Math.max(0, nextMilestone - balance);

  const nextRewardLabel =
    nextMilestone <= 500
      ? 'Free 12-Lead Home ECG Voucher'
      : nextMilestone <= 1000
      ? '₹250 Full Body Shield Credit'
      : '₹400 Priority Diagnostic Credit';

  return {
    tier,
    currentBalance: balance,
    nextMilestone,
    milestoneStart,
    progressPercent,
    pointsRemaining,
    nextRewardLabel,
  };
}

export function applyBookingReward(
  prev: LoyaltyState,
  packages: TestPackage[],
  orderId: string,
  redeemPoints: boolean
): { nextState: LoyaltyState; earnedPoints: number; redeemedPoints: number } {
  const today = new Date().toISOString().split('T')[0];
  let earnedPoints = 0;
  let ecgAdded = 0;
  let diagnosticAdded = 0;
  const newTransactions: LoyaltyTransaction[] = [];

  packages.forEach((pkg, idx) => {
    const pts = calculatePackagePoints(pkg);
    earnedPoints += pts;
    if (pkg.isECGIncluded) ecgAdded += 1;
    else diagnosticAdded += 1;

    newTransactions.push({
      id: `TXN-${Date.now()}-${idx}`,
      date: today,
      title: pkg.title,
      category: pkg.isECGIncluded ? 'ecg' : 'diagnostic',
      points: pts,
      orderId,
    });
  });

  const canRedeem = redeemPoints && prev.pointsBalance >= REDEEM_POINTS_BLOCK;
  const redeemedPoints = canRedeem ? REDEEM_POINTS_BLOCK : 0;

  if (canRedeem) {
    newTransactions.unshift({
      id: `TXN-RED-${Date.now()}`,
      date: today,
      title: `Redeemed ₹${REDEEM_RUPEE_VALUE} Booking Discount`,
      category: 'redeemed',
      points: -REDEEM_POINTS_BLOCK,
      orderId,
    });
  }

  const nextState: LoyaltyState = {
    ...prev,
    pointsBalance: Math.max(0, prev.pointsBalance - redeemedPoints + earnedPoints),
    lifetimePoints: prev.lifetimePoints + earnedPoints,
    completedTestsCount: prev.completedTestsCount + diagnosticAdded,
    completedEcgCount: prev.completedEcgCount + ecgAdded,
    transactions: [...newTransactions, ...prev.transactions].slice(0, 25),
  };

  return { nextState, earnedPoints, redeemedPoints };
}

export function applyProfileBonus(prev: LoyaltyState): LoyaltyState {
  if (prev.profileBonusClaimed) return prev;
  const today = new Date().toISOString().split('T')[0];

  const bonusTxn: LoyaltyTransaction = {
    id: `TXN-PROF-${Date.now()}`,
    date: today,
    title: 'Completed Clinical Routine & Meds Profile',
    category: 'bonus',
    points: PROFILE_BONUS_POINTS,
  };

  return {
    ...prev,
    pointsBalance: prev.pointsBalance + PROFILE_BONUS_POINTS,
    lifetimePoints: prev.lifetimePoints + PROFILE_BONUS_POINTS,
    profileBonusClaimed: true,
    transactions: [bonusTxn, ...prev.transactions].slice(0, 25),
  };
}
