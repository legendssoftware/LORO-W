/**
 * Staff attendance status filter options with icons for dropdown display.
 * Aligned with StatusFilter in @/lib/types/staff-report-types.
 */

import type { ComponentType } from 'react';
import { differenceInCalendarDays } from 'date-fns';
import {
  LayoutGrid,
  UserCheck,
  UserX,
  Clock,
  AlertCircle,
  CalendarOff,
  Building2,
  Home,
  House,
  MapPin,
  Car,
  AlertTriangle,
  Target,
  Cpu,
  ShoppingBag,
  CarFront,
  PauseCircle,
  Trash2,
} from 'lucide-react';
import type { ReportCardUser, StatusFilter } from '@/lib/types/staff-report-types';
import { OPTION_KEY_TO_LABEL } from '@/lib/clock-in-options';
import { formatEnumLabel } from '@/lib/format-enum-label';
import { getCountryFlag } from '@/lib/utils/country-flags';

/** Sentinel: no role/branch dimension filter applied. */
export const STAFF_DIMENSION_FILTER_ALL = '__all__';

/** Sentinel: filter to users with no role or no branch string. */
export const STAFF_DIMENSION_FILTER_NONE = '__none__';

/**
 * Build role dropdown options from the current user list (dedupes by case-insensitive key).
 */
export function buildStaffRoleFilterItems(users: ReportCardUser[]): { value: string; label: string }[] {
  const byLower = new Map<string, string>();
  let hasUnassigned = false;
  for (const u of users) {
    const r = u.role?.trim();
    if (!r) {
      hasUnassigned = true;
      continue;
    }
    const k = r.toLowerCase();
    if (!byLower.has(k)) byLower.set(k, r);
  }
  const items: { value: string; label: string }[] = [
    { value: STAFF_DIMENSION_FILTER_ALL, label: 'All roles' },
  ];
  if (hasUnassigned) items.push({ value: STAFF_DIMENSION_FILTER_NONE, label: 'Unassigned' });
  const sorted = [...byLower.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  for (const [low, label] of sorted) {
    items.push({ value: low, label });
  }
  return items;
}

/**
 * Build branch dropdown options from the current user list (dedupes by case-insensitive key).
 * `extraBranchLabels` adds branches that have no loaded users (e.g. managed branches with no staff today).
 */
export function buildStaffBranchFilterItems(
  users: ReportCardUser[],
  extraBranchLabels: string[] = []
): { value: string; label: string }[] {
  const byLower = new Map<string, string>();
  let hasUnassigned = false;
  for (const label of extraBranchLabels) {
    const trimmed = label?.trim();
    if (!trimmed) continue;
    const k = trimmed.toLowerCase();
    if (!byLower.has(k)) byLower.set(k, trimmed);
  }
  for (const u of users) {
    const b = u.branch?.trim();
    if (!b) {
      hasUnassigned = true;
      continue;
    }
    const k = b.toLowerCase();
    if (!byLower.has(k)) byLower.set(k, b);
  }
  const items: { value: string; label: string }[] = [
    { value: STAFF_DIMENSION_FILTER_ALL, label: 'All branches' },
  ];
  if (hasUnassigned) items.push({ value: STAFF_DIMENSION_FILTER_NONE, label: 'Unassigned' });
  const sorted = [...byLower.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  for (const [low, label] of sorted) {
    items.push({ value: low, label });
  }
  return items;
}

/**
 * Build workforce type filter options from the current user list (dedupe by case-insensitive key).
 */
export function buildStaffWorkforceFilterItems(users: ReportCardUser[]): { value: string; label: string }[] {
  const byLower = new Map<string, string>();
  let hasUnassigned = false;
  for (const u of users) {
    const w = u.workforceType?.trim();
    if (!w) {
      hasUnassigned = true;
      continue;
    }
    const k = w.toLowerCase();
    if (!byLower.has(k)) byLower.set(k, w);
  }
  const items: { value: string; label: string }[] = [
    { value: STAFF_DIMENSION_FILTER_ALL, label: 'All workforce types' },
  ];
  if (hasUnassigned) items.push({ value: STAFF_DIMENSION_FILTER_NONE, label: 'Unassigned' });
  const sorted = [...byLower.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  for (const [low, canonical] of sorted) {
    items.push({ value: low, label: formatEnumLabel(canonical) });
  }
  return items;
}

export function staffUserMatchesRoleFilter(user: ReportCardUser, filter: string): boolean {
  if (filter === STAFF_DIMENSION_FILTER_ALL) return true;
  if (filter === STAFF_DIMENSION_FILTER_NONE) return !user.role?.trim();
  return user.role?.trim().toLowerCase() === filter;
}

export function staffUserMatchesBranchFilter(user: ReportCardUser, filter: string): boolean {
  if (filter === STAFF_DIMENSION_FILTER_ALL) return true;
  if (filter === STAFF_DIMENSION_FILTER_NONE) return !user.branch?.trim();
  return user.branch?.trim().toLowerCase() === filter;
}

export function staffUserMatchesWorkforceFilter(user: ReportCardUser, filter: string): boolean {
  if (filter === STAFF_DIMENSION_FILTER_ALL) return true;
  if (filter === STAFF_DIMENSION_FILTER_NONE) return !user.workforceType?.trim();
  return user.workforceType?.trim().toLowerCase() === filter;
}

/**
 * Build country dropdown options from the current user list (dedupes by canonical code).
 */
export function buildStaffCountryFilterItems(users: ReportCardUser[]): { value: string; label: string }[] {
  const byCode = new Map<string, string>();
  let hasUnassigned = false;
  for (const u of users) {
    const raw = u.branchCountry?.trim();
    if (!raw) {
      hasUnassigned = true;
      continue;
    }
    const info = getCountryFlag(raw);
    const k = info.code.toLowerCase();
    if (!byCode.has(k)) byCode.set(k, `${info.flag} ${info.name}`);
  }
  const items: { value: string; label: string }[] = [
    { value: STAFF_DIMENSION_FILTER_ALL, label: 'All countries' },
  ];
  if (hasUnassigned) items.push({ value: STAFF_DIMENSION_FILTER_NONE, label: 'Unassigned' });
  const sorted = [...byCode.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  for (const [low, label] of sorted) {
    items.push({ value: low, label });
  }
  return items;
}

export function staffUserMatchesCountryFilter(user: ReportCardUser, filter: string): boolean {
  if (filter === STAFF_DIMENSION_FILTER_ALL) return true;
  const raw = user.branchCountry?.trim();
  if (filter === STAFF_DIMENSION_FILTER_NONE) return !raw;
  if (!raw) return false;
  return getCountryFlag(raw).code.toLowerCase() === filter;
}

export function staffUserHasSalesCode(user: ReportCardUser): boolean {
  return !!user.erpSalesRepCode?.trim();
}

export function staffUserHasHrid(user: ReportCardUser): boolean {
  return user.hrID != null;
}

/**
 * Name, email, phone, or HR ID substring match. An empty query matches everyone.
 * HR ID is compared as digits so a typed code finds the employee.
 */
export function staffUserMatchesSearch(user: ReportCardUser, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    user.name.toLowerCase().includes(q) ||
    user.email.toLowerCase().includes(q) ||
    (!!user.phone && user.phone.toLowerCase().includes(q)) ||
    (user.hrID != null && String(user.hrID).toLowerCase().includes(q))
  );
}

/** Calendar-day thresholds for the “has not clocked in” status options. */
export const NO_CLOCK_IN_FILTER_DAYS = {
  no_clock_in_gt_2: 2,
  no_clock_in_gt_7: 7,
  no_clock_in_gt_10: 10,
} as const;

/**
 * True when the user has no clock-in, or their latest clock-in is more than `minDays` calendar days ago.
 * Clocking in today (0 days) does not match.
 */
export function staffHasNotClockedInMoreThan(
  user: ReportCardUser,
  minDays: number,
  today: Date
): boolean {
  if (!user.lastClockInAt) return true;
  const last = new Date(user.lastClockInAt);
  if (Number.isNaN(last.getTime())) return true;
  return differenceInCalendarDays(today, last) > minDays;
}

type IconComponent = ComponentType<{ className?: string; size?: number }>;

export const STAFF_STATUS_FILTER_OPTIONS: {
  value: StatusFilter;
  label: string;
  icon: IconComponent;
}[] = [
  { value: 'all', label: 'All', icon: LayoutGrid },
  { value: 'present', label: 'Present', icon: UserCheck },
  { value: 'absent', label: 'Absent', icon: UserX },
  { value: 'suspended', label: 'Suspended', icon: PauseCircle },
  { value: 'deleted', label: 'Deleted', icon: Trash2 },
  { value: 'late', label: 'Late', icon: Clock },
  { value: 'early', label: 'Early', icon: Clock },
  { value: 'behind_on_hours', label: 'Behind on hours', icon: AlertCircle },
  { value: 'idle', label: 'Idle (>7 days in-active)', icon: CalendarOff },
  { value: 'no_clock_in_gt_2', label: 'Has not clocked in more than 2 days', icon: CalendarOff },
  { value: 'no_clock_in_gt_7', label: 'Has not clocked in more than 7 days', icon: CalendarOff },
  { value: 'no_clock_in_gt_10', label: 'Has not clocked in more than 10 days', icon: CalendarOff },
  { value: 'at_office', label: OPTION_KEY_TO_LABEL.at_office, icon: Building2 },
  { value: 'work_from_home', label: OPTION_KEY_TO_LABEL.work_from_home, icon: Home },
  { value: 'starting_from_home', label: OPTION_KEY_TO_LABEL.starting_from_home, icon: House },
  { value: 'offsite', label: OPTION_KEY_TO_LABEL.offsite, icon: MapPin },
  { value: 'driving', label: OPTION_KEY_TO_LABEL.driving, icon: Car },
  { value: 'sales_warning_1', label: 'Performance warning: Level 1', icon: AlertTriangle },
  { value: 'sales_warning_2', label: 'Performance warning: Level 2', icon: AlertTriangle },
  { value: 'sales_warning_3', label: 'Performance warning: Level 3', icon: AlertTriangle },
  { value: 'with_vehicle', label: 'With vehicle', icon: Car },
  { value: 'without_vehicle', label: 'Without vehicle', icon: CarFront },
  { value: 'with_targets', label: 'With targets', icon: Target },
  { value: 'without_targets', label: 'Without targets', icon: Target },
  { value: 'with_sales_code', label: 'With sales code', icon: ShoppingBag },
  { value: 'without_sales_code', label: 'Without sales code', icon: ShoppingBag },
  { value: 'with_hrid', label: 'With HR ID', icon: Cpu },
  { value: 'without_hrid', label: 'Without HR ID', icon: Cpu },
];
