import type { AxiosInstance } from 'axios';

/** One closed or live day of billable travel priced against the fuel allowance. */
export interface FuelAllowanceDay {
  date: string;
  distanceKm: number;
  litres: number;
  costZar: number;
}

/** Whether the allowance can be paid now, and how much. */
export type FuelPayDecision = 'hold' | 'overspent' | 'pay-full' | 'pay-projected';

/** Warning shared by the card, the digest and WhatsApp. */
export type FuelAlertKind = 'top_up' | 'pace_warn';

/** Remaining monthly fuel costing after recorded travel, plus the end-of-period forecast. */
export interface FuelAllowanceBalance {
  userId: number;
  clerkUserId: string | null;
  allowanceZar: number;
  hasAllowance: boolean;
  /** Current vehicle has a rated km/L. Without one, priced days still count and new km cost nothing. */
  hasRatedVehicle: boolean;
  distanceKm: number;
  litres: number;
  spentZar: number;
  /** Null when no allowance is set. Negative when travel has exceeded the allowance. */
  balanceZar: number | null;
  periodStart: string;
  periodEnd: string;
  /** Working days (Mon–Fri, minus org holidays and approved leave) from the period start through yesterday. */
  elapsedWorkingDays: number;
  /** Working days from today through the period end. */
  remainingWorkingDays: number;
  /** Working-day spend through yesterday, per working day. Null before any working day has closed. */
  rateZarPerDay: number | null;
  /** Closed working-day spend, plus other spend already incurred, plus the daily rate from today through the period end. */
  projectedEndZar: number | null;
  /** Allowance minus the projected end. Null when no allowance is set. */
  projectedBalanceZar: number | null;
  /** Extra rand after the allowance. Null before a pace exists. 0 when the pace stays under it. */
  advanceZar: number | null;
  payDecision: FuelPayDecision;
  /** Null while the decision is hold. */
  upfrontPayZar: number | null;
  /** top_up at R1 000 or less left, pace_warn when the pace runs out materially, else null. */
  alertKind: FuelAlertKind | null;
}

export interface FuelAllowanceBalanceDetail extends FuelAllowanceBalance {
  days: FuelAllowanceDay[];
}

export interface FuelAllowanceBalanceListResponse {
  message: string;
  users: FuelAllowanceBalance[];
}

/** GET /user/fuel-balances — one row per active user in the caller’s scope. */
export async function getFuelBalances(
  client: AxiosInstance
): Promise<FuelAllowanceBalanceListResponse> {
  const { data } = await client.get<FuelAllowanceBalanceListResponse>('/user/fuel-balances', {
    timeout: 120_000,
  });
  return data;
}

/** GET /user/:ref/fuel-balance — totals plus the day breakdown for settings. */
export async function getFuelBalance(
  client: AxiosInstance,
  ref: string | number
): Promise<FuelAllowanceBalanceDetail> {
  const { data } = await client.get<FuelAllowanceBalanceDetail>(
    `/user/${encodeURIComponent(String(ref))}/fuel-balance`,
    { timeout: 120_000 }
  );
  return data;
}
