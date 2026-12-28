'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { format, subDays, getDay } from 'date-fns';
import { useMonthlyAttendance, useSessionSync } from '@/api/hooks';
import { ReportProgressBar, getProgressColorClasses } from '@/app/staff/components/report-progress-bar';
import { FuelAllowanceMeter } from '@/app/staff/components/fuel-allowance-meter';
import { PerformanceWarningsDialog } from '@/app/staff/components/performance-warnings-dialog';
import { StaffTravelExportDialog } from '@/app/staff/components/staff-travel-export-dialog';
import {
  getExpectedHoursByDateWeekdaysOnly,
  getExpectedMonthlyHoursWeekdaysOnly,
  HOURS_BEHIND_BADGE_THRESHOLD,
} from '@/app/staff/lib/staff-report-constants';
import type { ReportCardUser } from '@/lib/types/staff-report-types';
import type { ClockInOptionKey, Last7DaysItem } from '@/api/types/attendance';
import { Card, CardContent } from '@/components/ui/card';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { SettingsIcon } from '@/lib/icons';
import {
  OPTION_KEY_TO_LABEL,
  optionKeyFromCheckInNotes,
  resolveDisplayedClockInModeKey,
} from '@/lib/clock-in-options';
import { Smartphone, Laptop, Clock, Building2, Home, House, MapPinX, Van, Target, Car, Cpu, ShoppingBag, Fuel } from 'lucide-react';
import { formatLastSeen } from '@/app/staff/lib/format-last-seen';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { staffUserViewHref } from '@/app/staff/lib/staff-user-routes';
import { formatEnumLabel } from '@/lib/format-enum-label';
import { canManageStaffUsers } from '@/lib/access';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

/** Compact identity line: `- Branch - Role - workforce type`. */
function staffMetaLine(user: ReportCardUser): string {
  const branch = user.branch?.trim() || '—';
  const role = user.role?.trim() || '—';
  const workforce = user.workforceType?.trim()
    ? formatEnumLabel(user.workforceType.trim())
    : '—';
  const account =
    user.accountStatus && user.accountStatus !== 'active'
      ? formatEnumLabel(user.accountStatus)
      : null;
  return account
    ? `- ${branch} - ${role} - ${workforce} - ${account}`
    : `- ${branch} - ${role} - ${workforce}`;
}

function StaffProfileAttributeIcons({ user }: { user: ReportCardUser }) {
  const items: Array<{ key: string; label: string; Icon: typeof Target }> = [];
  if (user.hasTargets) {
    items.push({ key: 'targets', label: 'Has targets', Icon: Target });
  }
  if (user.hrID != null) {
    items.push({ key: 'hrid', label: `HR ID ${user.hrID}`, Icon: Cpu });
  }
  if (user.erpSalesRepCode?.trim()) {
    items.push({
      key: 'sales',
      label: `Sales code ${user.erpSalesRepCode.trim()}`,
      Icon: ShoppingBag,
    });
  }
  if (items.length === 0) return null;
  return (
    <div className="flex items-center justify-end gap-0.5">
      {items.map(({ key, label, Icon }) => (
        <Tooltip key={key}>
          <TooltipTrigger asChild>
            <span
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground"
              aria-label={label}
            >
              <Icon className="size-3" aria-hidden />
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom">{label}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

/**
 * Clock control that opens attendance. Red when behind expected hours, green otherwise.
 */
function HoursClockButton({
  isBehind,
  hoursBehind,
  compact,
  onClick,
}: {
  isBehind: boolean;
  hoursBehind: number;
  compact: boolean;
  onClick: (e: React.MouseEvent) => void;
}) {
  const label = isBehind
    ? `Behind on hours: ${Math.round(hoursBehind)}h under expected. View attendance records`
    : 'On track for expected hours. View attendance records';
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClick(e);
          }}
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full border',
            compact ? 'size-6' : 'size-7',
            isBehind
              ? 'border-red-500/50 bg-red-500/15 text-red-500 hover:bg-red-500/25'
              : 'border-green-500/50 bg-green-500/15 text-green-500 hover:bg-green-500/25'
          )}
          aria-label={label}
        >
          <Clock className={compact ? 'size-3' : 'size-3.5'} aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

/** Vehicle chip in the chrome row — only shown when a vehicle is assigned. */
function VehicleAssignmentChip({
  hasVehicle,
  compact,
}: {
  hasVehicle: boolean;
  compact: boolean;
}) {
  if (!hasVehicle) return null;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full border border-green-500/50 bg-green-500/15 text-green-600',
            compact ? 'size-6' : 'size-7'
          )}
          aria-label="Vehicle assigned"
        >
          <Car className={compact ? 'size-3' : 'size-3.5'} aria-hidden />
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">Vehicle assigned</TooltipContent>
    </Tooltip>
  );
}

/**
 * Opens the per-user travel Excel export dialog from the staff card chrome row.
 */
function TravelExportButton({
  compact,
  tourAnchor = false,
  onClick,
}: {
  compact: boolean;
  tourAnchor?: boolean;
  onClick: (e: React.MouseEvent) => void;
}) {
  const label = 'Fuel';
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClick(e);
          }}
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-accent',
            compact ? 'size-6' : 'size-7'
          )}
          aria-label={label}
          data-tour={tourAnchor ? 'staff-travel-export' : undefined}
        >
          <Fuel className={compact ? 'size-3' : 'size-3.5'} aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

function CardSettingsLink({
  userRef,
  compact,
  onSettingsClick,
}: {
  userRef: string;
  compact: boolean;
  onSettingsClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <Link
      href={`/staff/users/${userRef}/settings`}
      onClick={(e) => {
        e.stopPropagation();
        onSettingsClick?.(e);
      }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-accent',
        compact ? 'size-6' : 'size-7'
      )}
      aria-label="User settings"
    >
      <SettingsIcon className={compact ? 'size-3' : 'size-3.5'} />
    </Link>
  );
}

const CLOCK_IN_MODE_BADGE: Record<
  ClockInOptionKey,
  { Icon: typeof Building2; className: string }
> = {
  at_office: { Icon: Building2, className: 'bg-green-100 text-green-700 border border-green-200/80' },
  work_from_home: { Icon: Home, className: 'bg-violet-100 text-violet-700 border border-violet-200/80' },
  starting_from_home: { Icon: House, className: 'bg-orange-100 text-orange-800 border border-orange-200/80' },
  offsite: { Icon: MapPinX, className: 'bg-red-100 text-red-700 border border-red-200/80' },
  driving: { Icon: Van, className: 'bg-purple-100 text-purple-700 border border-purple-200/80' },
};

const PERFORMANCE_WARNING_CHIP: Record<
  1 | 2 | 3,
  { className: string; shortLabel: string }
> = {
  1: {
    className: 'bg-green-100 text-green-800 border border-green-200/80',
    shortLabel: 'First warning (tier 1)',
  },
  2: {
    className: 'bg-amber-100 text-amber-900 border border-amber-200/80',
    shortLabel: 'Second warning (tier 2)',
  },
  3: {
    className: 'bg-red-100 text-red-800 border border-red-200/80',
    shortLabel: 'Final warning (tier 3)',
  },
};

function StatusChromeRow({
  user,
  compact,
  isBehindBadge,
  hoursBehind,
  onClockClick,
  onSettingsClick,
  performanceWarningLevel,
  performanceWarningChip,
  onOpenWarnings,
  showModeHover,
  hasResolvedModeChip,
  modeBadge,
  ModeIcon,
  modeHoverPrimary,
  modeHoverAriaLabel,
  distanceText,
  mapsQuery,
  onOpenTravelExport,
  tourAnchor = false,
}: {
  user: ReportCardUser;
  compact: boolean;
  isBehindBadge: boolean;
  hoursBehind: number;
  onClockClick?: (e: React.MouseEvent) => void;
  onSettingsClick?: (e: React.MouseEvent) => void;
  performanceWarningLevel: 1 | 2 | 3 | undefined;
  performanceWarningChip: { className: string; shortLabel: string } | null;
  onOpenWarnings: () => void;
  showModeHover: boolean;
  hasResolvedModeChip: boolean;
  modeBadge: { Icon: typeof Building2; className: string } | null;
  ModeIcon: typeof Building2 | undefined;
  modeHoverPrimary: string;
  modeHoverAriaLabel: string;
  distanceText: string;
  mapsQuery: string | null;
  onOpenTravelExport: () => void;
  tourAnchor?: boolean;
}) {
  const chipSize = compact ? 'size-6' : 'size-7';
  const iconSize = compact ? 'size-3' : 'size-3.5';
  return (
    <div
      className="flex w-full shrink-0 items-center justify-end gap-1 flex-nowrap"
      onClick={(e) => e.stopPropagation()}
    >
      <Badge
        variant={user.isPresent ? 'default' : 'destructive'}
        className={cn(
          'text-[10px] px-1.5 py-0 text-white',
          user.isPresent && 'bg-green-600 hover:bg-green-600 text-white'
        )}
        aria-label={user.isPresent ? 'Present' : 'Absent'}
      >
        {user.isPresent ? 'Present' : 'Absent'}
      </Badge>
      {onClockClick ? (
        <HoursClockButton
          isBehind={isBehindBadge}
          hoursBehind={hoursBehind}
          compact={compact}
          onClick={onClockClick}
        />
      ) : null}
      {performanceWarningChip ? (
        <HoverCard openDelay={200}>
          <HoverCardTrigger asChild>
            <button
              type="button"
              className={cn(
                'inline-flex shrink-0 items-center justify-center rounded-full',
                chipSize,
                performanceWarningChip.className
              )}
              title={
                compact
                  ? `Performance warning: Level ${performanceWarningLevel}. Click to manage.`
                  : undefined
              }
              aria-label={`Performance warning: Level ${performanceWarningLevel}. Open to view and clear.`}
              onClick={(e) => {
                e.stopPropagation();
                onOpenWarnings();
              }}
            >
              <span className={cn('leading-none select-none', compact ? 'text-[12px]' : 'text-[13px]')} aria-hidden>
                ⚠️
              </span>
            </button>
          </HoverCardTrigger>
          <HoverCardContent
            side="bottom"
            align="end"
            className="w-72 space-y-2 p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-medium leading-snug">
              Performance warning: Level {performanceWarningLevel}
            </p>
            <p className="text-xs text-muted-foreground">{performanceWarningChip.shortLabel}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              onClick={(e) => {
                e.stopPropagation();
                onOpenWarnings();
              }}
            >
              View / clear warnings
            </Button>
          </HoverCardContent>
        </HoverCard>
      ) : null}
      {showModeHover ? (
        <HoverCard openDelay={200}>
          <HoverCardTrigger asChild>
            <span
              className={cn(
                'inline-flex shrink-0 items-center justify-center rounded-full cursor-default',
                chipSize,
                hasResolvedModeChip && modeBadge
                  ? modeBadge.className
                  : 'border border-border bg-muted text-black'
              )}
              title={compact ? modeHoverPrimary : undefined}
              aria-label={modeHoverAriaLabel}
            >
              {hasResolvedModeChip && ModeIcon ? (
                <ModeIcon className={iconSize} aria-hidden />
              ) : (
                <Building2 className={iconSize} aria-hidden />
              )}
            </span>
          </HoverCardTrigger>
          <HoverCardContent
            side="bottom"
            align="end"
            className="w-72 space-y-2 p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-medium leading-snug">{modeHoverPrimary}</p>
            <div className="space-y-1.5 text-xs text-muted-foreground">
              {user.branch ? (
                <p>
                  <span className="text-foreground/80">Branch: </span>
                  {user.branch}
                </p>
              ) : null}
              {distanceText !== '—' ? (
                <p>
                  <span className="text-foreground/80">Distance: </span>
                  {distanceText}
                </p>
              ) : null}
              {user.shiftStartAddress ? (
                <p className="break-words text-foreground/90">{user.shiftStartAddress}</p>
              ) : null}
            </div>
            {mapsQuery ? (
              <a
                href={mapsQuery}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-medium text-primary hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                Open in Maps
              </a>
            ) : null}
          </HoverCardContent>
        </HoverCard>
      ) : null}
      <VehicleAssignmentChip hasVehicle={Boolean(user.hasVehicle)} compact={compact} />
      <StaffProfileAttributeIcons user={user} />
      <CardSettingsLink
        userRef={user.ref}
        compact={compact}
        onSettingsClick={onSettingsClick}
      />
      <TravelExportButton
        compact={compact}
        tourAnchor={tourAnchor}
        onClick={() => onOpenTravelExport()}
      />
    </div>
  );
}

function mapCalendarDayToLast7Status(
  date: string,
  status: string
): Last7DaysItem['status'] {
  if (status === 'attended' || status === 'future' || status === 'weekend') {
    return status;
  }
  if (status === 'missed' && getDay(new Date(date)) === 0) {
    return 'weekend';
  }
  return 'missed';
}

function LastSevenDaysDots({
  userRef,
  endDate,
  last7Days: last7DaysProp,
}: {
  userRef: string;
  endDate: Date;
  /** When provided (e.g. from monthly metrics), skips useMonthlyAttendance fetch. */
  last7Days?: Last7DaysItem[];
}) {
  const startDate = subDays(endDate, 6);
  const endYear = endDate.getFullYear();
  const endMonth = endDate.getMonth() + 1;
  const startYear = startDate.getFullYear();
  const startMonth = startDate.getMonth() + 1;
  const spansMonths = startYear !== endYear || startMonth !== endMonth;

  const { data: endMonthData, isLoading: loadingEndMonth } = useMonthlyAttendance(
    userRef,
    endYear,
    endMonth,
    { enabled: !!userRef && last7DaysProp == null }
  );
  const { data: startMonthData, isLoading: loadingStartMonth } = useMonthlyAttendance(
    userRef,
    startYear,
    startMonth,
    { enabled: !!userRef && last7DaysProp == null && spansMonths }
  );

  const sevenDays = useMemo((): Last7DaysItem[] => {
    if (last7DaysProp?.length) return last7DaysProp;
    const end = format(endDate, 'yyyy-MM-dd');
    const start = format(startDate, 'yyyy-MM-dd');
    const dayMap = new Map<string, Last7DaysItem['status']>();
    for (const d of [...(startMonthData?.days ?? []), ...(endMonthData?.days ?? [])]) {
      if (d.date >= start && d.date <= end) {
        dayMap.set(d.date, mapCalendarDayToLast7Status(d.date, d.status));
      }
    }
    const result: Last7DaysItem[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = subDays(endDate, i);
      const dateStr = format(d, 'yyyy-MM-dd');
      const status =
        dayMap.get(dateStr) ??
        (dateStr > end ? 'future' : getDay(d) === 0 ? 'weekend' : 'missed');
      result.push({ date: dateStr, status });
    }
    return result;
  }, [last7DaysProp, startMonthData?.days, endMonthData?.days, endDate, startDate]);

  const isLoadingDots =
    last7DaysProp == null && (loadingEndMonth || (spansMonths && loadingStartMonth));

  if (isLoadingDots || sevenDays.length === 0) {
    return (
      <div className="w-full grid grid-cols-7 gap-0 items-center">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="size-2 rounded-full bg-muted animate-pulse justify-self-center"
          />
        ))}
      </div>
    );
  }
  return (
    <div className="w-full grid grid-cols-7 gap-0">
      {sevenDays.map((d) => (
        <div
          key={d.date}
          className="flex flex-col items-center gap-0.5 justify-self-center"
          title={`${d.date}: ${d.status}`}
        >
          <span className="text-[10px] text-muted-foreground">
            {format(new Date(d.date), 'EEE d')}
          </span>
          <div
            className={cn(
              'size-2.5 rounded-full shrink-0',
              d.status === 'attended' && 'bg-green-500',
              d.status === 'missed' && 'bg-red-500',
              d.status === 'weekend' && 'bg-muted border border-border',
              d.status === 'future' && 'bg-muted/50'
            )}
          />
        </div>
      ))}
    </div>
  );
}

export function ReportUserCardSkeleton() {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <Card className="gap-0 py-0 rounded-lg border border-border bg-background">
        <CardContent className="flex flex-col gap-1.5 px-2 py-1.5">
          <div className="flex w-full items-center justify-end gap-1">
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="size-6 shrink-0 rounded-full" />
            <Skeleton className="size-6 shrink-0 rounded-full" />
            <Skeleton className="size-6 shrink-0 rounded-full" />
          </div>
          <div className="flex items-start gap-2">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-[min(100%,12rem)] rounded-md" />
              <Skeleton className="h-3 w-[min(100%,9rem)] rounded-md" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card className="gap-0 py-0 rounded-lg border border-border bg-background">
      <CardContent className="flex flex-col flex-1 justify-between px-3 py-2">
        <div className="flex flex-col gap-2 flex-1">
          <div className="flex w-full items-center justify-end gap-1">
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="size-7 shrink-0 rounded-full" />
            <Skeleton className="size-7 shrink-0 rounded-full" />
            <Skeleton className="size-7 shrink-0 rounded-full" />
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1">
              <Skeleton className="h-4 w-24 rounded-md" />
              <Skeleton className="h-3 w-20 rounded-md" />
            </div>
          </div>
          <div className="space-y-1">
            <Skeleton className="h-4 w-full max-w-[180px] rounded-md" />
            <Skeleton className="h-4 w-28 rounded-md" />
          </div>
          <div className="w-full">
            <Skeleton className="h-3 w-16 rounded-md mb-1" />
            <div className="w-full grid grid-cols-7 gap-0">
              {Array.from({ length: 7 }).map((_, j) => (
                <Skeleton
                  key={j}
                  className="size-2.5 rounded-full justify-self-center"
                />
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2 space-y-1 shrink-0">
          <Skeleton className="h-4 w-full max-w-[min(100%,20rem)] rounded-md" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-2 flex-1 w-full rounded-full" />
            <Skeleton className="h-3 w-8 rounded-md" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function ReportUserCard({
  user,
  endDate,
  branchLocationRadiusMeters = 50,
  onClick,
  onSettingsClick,
  onClockClick,
  tourAnchor = false,
}: {
  user: ReportCardUser;
  endDate: Date;
  /** Server BRANCH_LOCATION_RADIUS_METERS (daily overview); defaults to 50 if omitted. */
  branchLocationRadiusMeters?: number;
  onClick?: () => void;
  onSettingsClick?: (e: React.MouseEvent) => void;
  onClockClick?: (e: React.MouseEvent) => void;
  /** Marks the travel export control for the staff product tour. */
  tourAnchor?: boolean;
}) {
  const isMobile = useIsMobile();
  const { backendUserData } = useSessionSync();
  const canManageWarnings = canManageStaffUsers(backendUserData?.accessLevel);
  const [warningsOpen, setWarningsOpen] = useState(false);
  const [travelExportOpen, setTravelExportOpen] = useState(false);
  const usePayroll =
    user.payrollHours != null &&
    user.payrollTargetHours != null &&
    user.payrollTargetHours > 0;
  const expectedByNow = getExpectedHoursByDateWeekdaysOnly(endDate);
  const expectedMonthly = getExpectedMonthlyHoursWeekdaysOnly(
    endDate.getFullYear(),
    endDate.getMonth() + 1
  );
  const hoursBehind = usePayroll
    ? (user.payrollExpectedByNow ?? 0) - (user.payrollHours ?? 0)
    : expectedByNow - user.hoursThisMonth;
  const isBehindBadge = hoursBehind > HOURS_BEHIND_BADGE_THRESHOLD;
  const payrollExpectedByNow = user.payrollExpectedByNow ?? 0;
  const actualPayrollRounded = Math.round(user.payrollHours ?? 0);
  const actualMonthRounded = Math.round(user.hoursThisMonth);
  const distanceText =
    user.distanceFromWorkplaceMeters != null
      ? user.distanceFromWorkplaceMeters >= 1000
        ? `~${(user.distanceFromWorkplaceMeters / 1000).toFixed(1)}km away`
        : `~${user.distanceFromWorkplaceMeters}m away`
      : '—';
  const notesKey = useMemo(
    () => (user.isPresent ? optionKeyFromCheckInNotes(user.checkInNotes) : null),
    [user.isPresent, user.checkInNotes]
  );
  const displayModeKey = useMemo(
    () =>
      user.isPresent
        ? resolveDisplayedClockInModeKey(
            notesKey,
            user.distanceFromWorkplaceMeters,
            branchLocationRadiusMeters
          )
        : null,
    [
      user.isPresent,
      notesKey,
      user.distanceFromWorkplaceMeters,
      branchLocationRadiusMeters,
    ]
  );
  const modeBadge = displayModeKey ? CLOCK_IN_MODE_BADGE[displayModeKey] : null;
  const ModeIcon = modeBadge?.Icon;
  const modeChipTitle =
    displayModeKey == null
      ? null
      : displayModeKey === 'offsite' && notesKey !== 'offsite'
        ? `${OPTION_KEY_TO_LABEL.offsite} (${distanceText})`
        : OPTION_KEY_TO_LABEL[displayModeKey];
  const defaultModeTitle =
    notesKey === 'at_office' && user.distanceFromWorkplaceMeters == null
      ? 'Distance to branch unknown'
      : 'Location mode unknown';
  const showModeHover = user.isPresent;
  const hasResolvedModeChip =
    Boolean(modeBadge && displayModeKey && ModeIcon && modeChipTitle);
  const modeHoverPrimary = modeChipTitle ?? defaultModeTitle;
  const modeHoverAriaLabel = hasResolvedModeChip
    ? `Today’s attendance mode: ${modeChipTitle}`
    : defaultModeTitle;
  const mapsQuery = user.shiftStartAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(user.shiftStartAddress)}`
    : null;
  const performanceWarningLevel = user.targetWarnings?.level;
  const performanceWarningChip =
    performanceWarningLevel === 1 ||
    performanceWarningLevel === 2 ||
    performanceWarningLevel === 3
      ? PERFORMANCE_WARNING_CHIP[performanceWarningLevel]
      : null;

  const warningsDialog = (
    <PerformanceWarningsDialog
      open={warningsOpen}
      onOpenChange={setWarningsOpen}
      userRef={user.ref}
      userName={user.name}
      canManage={canManageWarnings}
    />
  );
  const travelExportDialog = (
    <StaffTravelExportDialog
      open={travelExportOpen}
      onOpenChange={setTravelExportOpen}
      userUid={user.userId}
      userRef={user.ref}
      userName={user.name}
    />
  );

  const statusChrome = (
    <StatusChromeRow
      user={user}
      compact={isMobile}
      isBehindBadge={isBehindBadge}
      hoursBehind={hoursBehind}
      onClockClick={onClockClick}
      onSettingsClick={onSettingsClick}
      performanceWarningLevel={
        performanceWarningLevel === 1 ||
        performanceWarningLevel === 2 ||
        performanceWarningLevel === 3
          ? performanceWarningLevel
          : undefined
      }
      performanceWarningChip={performanceWarningChip}
      onOpenWarnings={() => setWarningsOpen(true)}
      showModeHover={showModeHover}
      hasResolvedModeChip={hasResolvedModeChip}
      modeBadge={modeBadge}
      ModeIcon={ModeIcon}
      modeHoverPrimary={modeHoverPrimary}
      modeHoverAriaLabel={modeHoverAriaLabel}
      distanceText={distanceText}
      mapsQuery={mapsQuery}
      onOpenTravelExport={() => setTravelExportOpen(true)}
      tourAnchor={tourAnchor}
    />
  );

  if (isMobile) {
    return (
      <>
      <Card
        className={cn(
          'relative gap-0 py-0 rounded-lg',
          user.isPresent ? 'border-green-500' : 'border-red-500',
          onClick && 'cursor-pointer transition-colors hover:opacity-90'
        )}
        {...(onClick ? { onClick } : {})}
      >
        <CardContent className="flex flex-col gap-1.5 px-2 py-1.5">
          {statusChrome}
          <div className="flex min-w-0 items-start gap-2">
            <Avatar className="size-9 shrink-0">
              <AvatarImage src={user.photoURL ?? undefined} />
              <AvatarFallback>
                {user.name
                  .split(/\s+/)
                  .map((s) => s[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <Link
                href={staffUserViewHref(user.ref)}
                onClick={(e) => e.stopPropagation()}
                className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
              >
                {user.name}
              </Link>
              <p className="text-xs text-muted-foreground truncate">
                {staffMetaLine(user)}
              </p>
              <FuelAllowanceMeter balance={user.fuelBalance} compact />
            </div>
          </div>
        </CardContent>
      </Card>
      {warningsDialog}
      {travelExportDialog}
      </>
    );
  }

  return (
    <>
    <Card
      className={cn(
        'relative gap-0 py-0 rounded-lg',
        user.isPresent ? 'border-green-500' : 'border-red-500',
        onClick && 'cursor-pointer transition-colors hover:opacity-90'
      )}
      {...(onClick ? { onClick } : {})}
    >
      <CardContent className="flex flex-col flex-1 justify-between px-3 py-2">
        <div className="flex flex-col flex-1 gap-2">
          {statusChrome}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Avatar className={cn('shrink-0', isMobile ? 'size-8' : 'size-10')}>
              <AvatarImage src={user.photoURL ?? undefined} />
              <AvatarFallback>
                {user.name
                  .split(/\s+/)
                  .map((s) => s[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 flex flex-col gap-0.5">
              <Link
                href={staffUserViewHref(user.ref)}
                onClick={(e) => e.stopPropagation()}
                className={cn('truncate font-medium text-foreground hover:text-primary hover:underline', isMobile && 'text-sm')}
              >
                {user.name}
              </Link>
              <a
                href={`mailto:${user.email}`}
                onClick={(e) => e.stopPropagation()}
                className="block truncate text-xs text-primary hover:underline"
              >
                {user.email}
              </a>
              <p className="text-xs text-muted-foreground truncate">
                {staffMetaLine(user)}
              </p>
              {user.phone ? (
                <a
                  href={`tel:${user.phone}`}
                  onClick={(e) => e.stopPropagation()}
                  className="block truncate text-xs text-primary hover:underline"
                >
                  {user.phone}
                </a>
              ) : null}
            </div>
          </div>
          <div className="w-full">
            <p className="text-xs text-muted-foreground mb-1">Last 7 days</p>
            <div className="w-full">
              <LastSevenDaysDots
                userRef={user.ref}
                endDate={endDate}
                last7Days={user.last7Days}
              />
            </div>
          </div>
        </div>
        <div className="shrink-0 min-w-0 mt-2 space-y-1">
          <p className={cn('text-muted-foreground flex items-center justify-between gap-2 min-w-0', isMobile ? 'text-xs' : 'text-sm')}>
            {usePayroll ? (
              <>
                <span className="min-w-0 truncate">
                  {payrollExpectedByNow > 0 ? (
                    <>
                      <strong className="text-foreground">{actualPayrollRounded}</strong>/
                      {payrollExpectedByNow} expected hours
                    </>
                  ) : (
                    <span className="text-foreground">—/— expected hours</span>
                  )}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {user.payrollTargetHours}h period total
                </span>
              </>
            ) : (
              <>
                <span className="min-w-0 truncate">
                  {expectedByNow > 0 ? (
                    <>
                      <strong className="text-foreground">{actualMonthRounded}</strong>/
                      {expectedByNow} expected hours
                    </>
                  ) : (
                    <span className="text-foreground">—/— expected hours</span>
                  )}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {expectedMonthly}h this month
                </span>
              </>
            )}
          </p>
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex-1 min-w-0">
              <ReportProgressBar value={usePayroll ? (user.payrollProgressPercent ?? 0) : user.progressPercent} />
            </div>
            <span
              className={cn(
                'text-xs tabular-nums font-medium shrink-0',
                getProgressColorClasses(usePayroll ? (user.payrollProgressPercent ?? 0) : user.progressPercent).text
              )}
            >
              {usePayroll ? (user.payrollProgressPercent ?? 0) : user.progressPercent}%
            </span>
          </div>
          <FuelAllowanceMeter balance={user.fuelBalance} />
          {user.lastAppAccessAt && (
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              {user.lastAppAccessDeviceType === 'phone' && (
                <Smartphone className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              )}
              {user.lastAppAccessDeviceType === 'laptop' && (
                <Laptop className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              )}
              {formatLastSeen(user.lastAppAccessAt)}
            </p>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-border/50 text-xs min-w-0">
            <div className="min-w-0 w-full max-w-full sm:max-w-[60%]">
              {user.shiftStartAddress ? (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(user.shiftStartAddress)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline truncate block"
                  title={user.shiftStartAddress}
                  onClick={(e) => e.stopPropagation()}
                >
                  {user.shiftStartAddress}
                </a>
              ) : (
                <p className="text-foreground truncate">—</p>
              )}
            </div>
            <div className="shrink-0">
              <p className="text-foreground">{distanceText}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
    {warningsDialog}
    {travelExportDialog}
    </>
  );
}
