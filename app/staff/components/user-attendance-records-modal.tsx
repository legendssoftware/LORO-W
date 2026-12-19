'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { format, startOfDay, endOfDay, eachDayOfInterval, getDay, addDays, isSameDay } from 'date-fns';
import { AlertCircle, Car, Building2, Users, Pencil, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useMonthlyAttendance,
  useCheckIns,
  useLeadsReport,
  useClaims,
  useSessionSync,
  useDailyProductivity,
} from '@/api/hooks';
import type { ReportCardUser } from '@/lib/types/staff-report-types';
import type { MonthlyCalendarAttendanceRecord } from '@/api/types/attendance';
import type { VisitListItem } from '@/api/types/visits';
import { parseDurationToMinutes, formatMinutesToDuration } from '@/lib/duration';
import {
  formatPayrollCycleLabel,
  getPayrollPeriodAnchor,
  getPayrollPeriodRange,
  MAX_PAYROLL_PERIOD_LOOKBACK,
} from '@/lib/payroll-period';
import { canManageStaffUsers } from '@/lib/access';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DialogCloseButton } from '@/components/dialog-close-button';
import { formatAttendanceClockTime } from '@/lib/attendance-time';
import { EditAttendanceRecordDialog } from '@/app/staff/components/edit-attendance-record-dialog';
import { exportAttendanceRecordsToExcel } from '@/app/staff/lib/attendance-records-export';
import { useTranslation } from 'react-i18next';

type RowStatus = 'present' | 'late' | 'incomplete' | 'missed' | 'weekend';

type ShiftType = 'same_day' | 'next_day_clockout' | null;

function getShiftType(checkIn?: string | null, checkOut?: string | null): ShiftType {
  if (!checkIn || !checkOut || checkOut === '') return null;
  try {
    const inDate = new Date(checkIn);
    const outDate = new Date(checkOut);
    if (isSameDay(inDate, outDate)) return 'same_day';
    return isSameDay(outDate, addDays(inDate, 1)) ? 'next_day_clockout' : 'same_day';
  } catch {
    return null;
  }
}

interface DayRecord {
  date: string;
  status: RowStatus;
  attendanceRecord?: MonthlyCalendarAttendanceRecord;
  shiftType: ShiftType;
}

/** Per-day aggregates for the opened user: their visits, leads, and claims. */
interface DayMetrics {
  visitCount: number;
  totalVisitMinutes: number;
  officeMinutes: number;
  clientMinutes: number;
  totalSales: number;
  leadsCount: number;
  claimsCount: number;
}

const PRODUCTIVITY_COLUMN_HINT_EN =
  'Target-based score (0–100) from your HR targets and ERP activity. Not the same as Utilization % on the main dashboard.';

export function UserAttendanceRecordsModal({
  user,
  onClose,
}: {
  user: ReportCardUser | null;
  onClose: () => void;
}) {
  const { t } = useTranslation('screens');
  const PRODUCTIVITY_COLUMN_HINT = t('chrome.staff.attendance.productivityColumnHint');
  const open = !!user;
  const today = new Date();
  const todayKey = format(today, 'yyyy-MM-dd');
  const { backendUserData: profile } = useSessionSync();
  const canEditTimes = canManageStaffUsers(profile?.accessLevel);
  const [editingRow, setEditingRow] = useState<DayRecord | null>(null);
  const [periodOffset, setPeriodOffset] = useState(0);
  const currentUserRef = profile?.uid != null ? String(profile.uid) : null;
  const isViewingAnotherUser = open && user != null && currentUserRef != null && user.ref !== currentUserRef;
  const userRef = user?.ref ?? null;

  useEffect(() => {
    setPeriodOffset(0);
  }, [userRef]);

  const {
    periodStartStr,
    periodEndStr,
    periodStart,
    periodEnd,
    periodEndFull,
    periodLabel,
    isCurrentPeriod,
    periodMonthA,
    periodMonthB,
  } = useMemo(() => {
    const [year, month, day] = todayKey.split('-').map(Number);
    const now = new Date(year, month - 1, day, 12, 0, 0);
    const anchor = getPayrollPeriodAnchor(now, periodOffset);
    const { start, end: capEnd } = getPayrollPeriodRange(anchor);
    const isCurrent = periodOffset === 0;
    const end = isCurrent && now <= capEnd ? endOfDay(now) : capEnd;
    return {
      periodStartStr: format(start, 'yyyy-MM-dd'),
      periodEndStr: format(end, 'yyyy-MM-dd'),
      periodStart: start,
      periodEnd: end,
      periodEndFull: capEnd,
      periodLabel: formatPayrollCycleLabel(start, capEnd),
      isCurrentPeriod: isCurrent,
      periodMonthA: { year: start.getFullYear(), month: start.getMonth() + 1 },
      periodMonthB: { year: capEnd.getFullYear(), month: capEnd.getMonth() + 1 },
    };
  }, [todayKey, periodOffset]);

  const samePeriodMonth =
    periodMonthA.year === periodMonthB.year && periodMonthA.month === periodMonthB.month;

  const periodFirstMonthQuery = useMonthlyAttendance(
    user?.ref ?? null,
    periodMonthA.year,
    periodMonthA.month,
    { enabled: open && !!user?.ref }
  );

  const periodSecondMonthQuery = useMonthlyAttendance(
    user?.ref ?? null,
    periodMonthB.year,
    periodMonthB.month,
    { enabled: open && !!user?.ref && !samePeriodMonth }
  );

  const checkInsQuery = useCheckIns(
    {
      startDate: periodStartStr,
      endDate: periodEndStr,
      ...(isViewingAnotherUser && user?.ref ? { userUid: user.ref } : {}),
    },
    { enabled: open }
  );
  const leadsReportQuery = useLeadsReport(
    {
      from: periodStartStr,
      to: periodEndStr,
      ...(user?.userId != null ? { ownerId: user.userId } : {}),
    },
    { enabled: open && user?.userId != null, keepPreviousData: false }
  );
  const claimsQuery = useClaims(
    { createdFrom: periodStartStr, createdTo: periodEndStr, limit: 5000 },
    { enabled: open }
  );

  const productivityQuery = useDailyProductivity(
    user?.ref ?? null,
    periodStartStr,
    periodEndStr,
    { enabled: open && !!user?.ref }
  );

  const isLoading =
    periodFirstMonthQuery.isLoading ||
    (samePeriodMonth ? false : periodSecondMonthQuery.isLoading) ||
    (open &&
      (checkInsQuery.isLoading ||
        leadsReportQuery.isLoading ||
        claimsQuery.isLoading ||
        productivityQuery.isLoading));

  const records = useMemo((): DayRecord[] => {
    const attendanceByDate = new Map<
      string,
      { status: string; attendanceRecord?: MonthlyCalendarAttendanceRecord }
    >();

    const firstDays = (periodFirstMonthQuery.data?.days ?? []) as Array<{
      date: string;
      status: string;
      attendanceRecord?: MonthlyCalendarAttendanceRecord;
    }>;
    const secondDays = (periodSecondMonthQuery.data?.days ?? []) as Array<{
      date: string;
      status: string;
      attendanceRecord?: MonthlyCalendarAttendanceRecord;
    }>;

    for (const d of [...firstDays, ...secondDays]) {
      if (d.date >= periodStartStr && d.date <= periodEndStr) {
        attendanceByDate.set(d.date, {
          status: d.status,
          attendanceRecord: d.attendanceRecord,
        });
      }
    }

    const allDates = eachDayOfInterval({ start: periodStart, end: periodEnd });

    const rows: DayRecord[] = allDates.flatMap((d) => {
      const dateStr = format(d, 'yyyy-MM-dd');
      const att = attendanceByDate.get(dateStr);
      const isSunday = getDay(d) === 0;

      if (isSunday) {
        const weekendRec = att?.status === 'attended' ? att.attendanceRecord : undefined;
        return [{
          date: dateStr,
          status: 'weekend' as RowStatus,
          attendanceRecord: weekendRec,
          shiftType: getShiftType(weekendRec?.checkIn, weekendRec?.checkOut),
        }];
      }

      if (!att || att.status === 'missed') {
        return [{
          date: dateStr,
          status: 'missed' as RowStatus,
          attendanceRecord: undefined,
          shiftType: null,
        }];
      }

      const rec = att.attendanceRecord;
      const hasCheckOut = rec?.checkOut != null && rec.checkOut !== '';
      const isLate = (rec?.lateMinutes ?? 0) > 0;

      let rowStatus: RowStatus = 'present';
      if (!hasCheckOut) rowStatus = 'incomplete';
      else if (isLate) rowStatus = 'late';

      return [{
        date: dateStr,
        status: rowStatus,
        attendanceRecord: rec,
        shiftType: getShiftType(rec?.checkIn, rec?.checkOut),
      }];
    });

    return rows.sort((a, b) => b.date.localeCompare(a.date));
  }, [
    periodFirstMonthQuery.data?.days,
    periodSecondMonthQuery.data?.days,
    periodStartStr,
    periodEndStr,
    periodStart,
    periodEnd,
  ]);

  const dayMetrics = useMemo((): Record<string, DayMetrics> => {
    const map: Record<string, DayMetrics> = {};
    const empty: DayMetrics = {
      visitCount: 0,
      totalVisitMinutes: 0,
      officeMinutes: 0,
      clientMinutes: 0,
      totalSales: 0,
      leadsCount: 0,
      claimsCount: 0,
    };

    const checkIns = (checkInsQuery.data?.checkIns ?? []) as VisitListItem[];
    // Visit date = check-in date only (matches attendance record date); do not use check-out date.
    for (const c of checkIns) {
      const dateKey = c.checkInTime ? format(new Date(c.checkInTime), 'yyyy-MM-dd') : '';
      if (!dateKey) continue;
      if (!map[dateKey]) map[dateKey] = { ...empty };
      const m = map[dateKey];
      m.visitCount += 1;
      const mins = parseDurationToMinutes(c.duration);
      m.totalVisitMinutes += mins;
      const isOffice = (c.buildingType ?? '').toLowerCase() === 'office';
      if (isOffice) m.officeMinutes += mins;
      else m.clientMinutes += mins;
      const sales = Number(c.salesValue);
      if (!Number.isNaN(sales) && sales > 0) m.totalSales += sales;
    }

    const byDay = leadsReportQuery.data?.byDay ?? [];
    for (const { date, count } of byDay) {
      if (!map[date]) map[date] = { ...empty };
      map[date].leadsCount = count;
    }

    const claimsList = claimsQuery.data?.data ?? [];
    const viewedClerkId = user?.ref ?? null;
    const viewedUserId = user?.userId ?? null;
    for (const claim of claimsList) {
      const ownerClerkId = claim.ownerClerkUserId ?? claim.owner?.clerkUserId ?? null;
      const ownerUid = claim.owner?.uid ?? null;
      const belongsToViewedUser =
        (viewedClerkId != null && ownerClerkId === viewedClerkId) ||
        (viewedUserId != null && ownerUid === viewedUserId);
      if (!belongsToViewedUser) continue;
      const created = claim.createdAt;
      if (!created) continue;
      const dateKey = format(new Date(created), 'yyyy-MM-dd');
      if (!map[dateKey]) map[dateKey] = { ...empty };
      map[dateKey].claimsCount += 1;
    }

    return map;
  }, [
    checkInsQuery.data?.checkIns,
    leadsReportQuery.data?.byDay,
    claimsQuery.data?.data,
    user?.ref,
    user?.userId,
  ]);

  const productivityByDate = useMemo(() => {
    const map: Record<string, number | null> = {};
    for (const row of productivityQuery.data?.days ?? []) {
      map[row.date] = row.score;
    }
    return map;
  }, [productivityQuery.data?.days]);

  const formatProductivityTooltip = (date: string): string | undefined => {
    if (productivityQuery.isError) {
      return t('chrome.staff.attendance.productivityCouldNotLoadTooltip');
    }
    const row = productivityQuery.data?.days?.find((d) => d.date === date);
    if (row && row.score == null) {
      return `${PRODUCTIVITY_COLUMN_HINT} ${t('chrome.staff.attendance.productivityNoScore')}`;
    }
    const c = row?.components;
    if (!c || Object.keys(c).length === 0) {
      return row?.score != null ? PRODUCTIVITY_COLUMN_HINT : undefined;
    }
    const parts: string[] = [];
    if (c.salesPct != null) parts.push(`${t('chrome.staff.attendance.compSales')} ${c.salesPct}%`);
    if (c.invoicesPct != null) parts.push(`${t('chrome.staff.attendance.compInvoices')} ${c.invoicesPct}%`);
    if (c.visitsPct != null) parts.push(`${t('chrome.staff.attendance.compVisits')} ${c.visitsPct}%`);
    if (c.callsPct != null) parts.push(`${t('chrome.staff.attendance.compCalls')} ${c.callsPct}%`);
    if (c.leadsPct != null) parts.push(`${t('chrome.staff.attendance.compLeads')} ${c.leadsPct}%`);
    const breakdown = parts.length > 0 ? parts.join(' · ') : '';
    return [PRODUCTIVITY_COLUMN_HINT, breakdown].filter(Boolean).join(' ');
  };

  const formatTime = (iso?: string | null): string => {
    if (!iso) return '—';
    const formatted = formatAttendanceClockTime(iso);
    return formatted || '—';
  };

  const getRowClassName = (index: number, status: RowStatus, shiftType: ShiftType): string => {
    const isNextDayClockout = shiftType === 'next_day_clockout';
    const isHighlighted =
      status === 'missed' || status === 'incomplete' || status === 'late' || isNextDayClockout;
    const isWeekend = status === 'weekend';
    const base = isHighlighted || isWeekend
      ? ''
      : index % 2 === 1
        ? 'bg-muted/30'
        : '';
    const highlight =
      isNextDayClockout
        ? 'bg-destructive/10'
        : status === 'missed'
          ? 'bg-destructive/10'
          : status === 'incomplete'
            ? 'bg-amber-500/10'
            : status === 'late'
              ? 'bg-amber-500/5'
              : status === 'weekend'
                ? 'bg-muted/50'
                : '';
    return cn(base, highlight);
  };

  const getStatusLabel = (status: RowStatus): string => {
    switch (status) {
      case 'missed':
        return t('chrome.staff.attendance.missed');
      case 'incomplete':
        return t('chrome.staff.attendance.incomplete');
      case 'late':
        return t('chrome.staff.attendance.late');
      case 'weekend':
        return t('chrome.staff.attendance.weekend');
      case 'present':
        return t('chrome.staff.attendance.present');
      default: {
        const _exhaustive: never = status;
        throw new Error(`Unhandled attendance row status: ${_exhaustive}`);
      }
    }
  };

  const formatZAR = (value: number): string => {
    if (value <= 0) return '—';
    try {
      return new Intl.NumberFormat('en-ZA', {
        style: 'currency',
        currency: 'ZAR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value);
    } catch {
      return String(value);
    }
  };

  const formatDistanceKm = (km: number | null | undefined): string => {
    if (km == null || Number.isNaN(Number(km))) return '—';
    const n = Number(km);
    if (n < 0) return '—';
    const rounded = Math.round(n * 100) / 100;
    const isWhole = Number.isInteger(rounded);
    return `${isWhole ? String(rounded) : rounded.toFixed(2)} km`;
  };

  const summary = useMemo(() => {
    const endFull = periodEndFull;
    const missed = records.filter((r) => r.status === 'missed').length;
    const attended = records.filter((r) =>
      ['present', 'late', 'incomplete'].includes(r.status) ||
      (r.status === 'weekend' && r.attendanceRecord)
    ).length;
    const tomorrow = addDays(startOfDay(today), 1);
    const futureDays =
      tomorrow <= endFull
        ? eachDayOfInterval({ start: tomorrow, end: endFull })
        : [];
    const remaining = futureDays.filter((d) => getDay(d) !== 0).length;
    const forgottenOuts = records.filter((r) => r.shiftType === 'next_day_clockout').length;
    return { missed, attended, remaining, forgottenOuts };
  }, [records, todayKey, periodEndFull]);

  const hasExportableRows = records.some((r) => !!r.attendanceRecord?.checkIn);

  /** Download the shown payroll period's clocked shifts as an Excel file. */
  const handleExportExcel = () => {
    if (!user || !hasExportableRows) {
      toast.error(t('chrome.staff.attendance.exportExcelNoRows'));
      return;
    }
    try {
      const count = exportAttendanceRecordsToExcel({
        userName: user.name,
        userBranch: user.branch,
        periodLabel,
        records,
        labels: {
          employee: t('chrome.staff.attendance.exportEmployee'),
          branch: t('chrome.staff.attendance.exportBranch'),
          date: t('chrome.staff.attendance.exportDate'),
          clockInTime: t('chrome.staff.attendance.exportClockInTime'),
          clockInLocation: t('chrome.staff.attendance.exportClockInLocation'),
          clockOutTime: t('chrome.staff.attendance.exportClockOutTime'),
          clockOutLocation: t('chrome.staff.attendance.exportClockOutLocation'),
          shiftDuration: t('chrome.staff.attendance.exportShiftDuration'),
          sheetName: t('chrome.staff.attendance.exportSheetName'),
        },
      });
      toast.success(t('chrome.staff.attendance.exportExcelSuccess', { count }));
    } catch {
      toast.error(t('chrome.staff.attendance.exportExcelFailed'));
    }
  };

  return (
    <>
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o && !editingRow) {
          setPeriodOffset(0);
          onClose();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[85vh] w-[90vw] max-w-[90vw] flex-col p-4 pt-12 pr-14 md:max-h-[90vh] md:w-[80vw] md:max-w-[80vw] md:p-6"
      >
        <div className="absolute top-4 right-4 z-10">
          <DialogCloseButton />
        </div>
        <div className="flex items-start justify-between gap-2 shrink-0">
          <DialogHeader className="!text-left min-w-0 flex-1 flex flex-col items-start">
            <DialogTitle className="text-base sm:text-lg leading-tight pr-8 text-left w-full">
              {user
                ? t('chrome.staff.userAttendanceRecords', { name: user.name })
                : t('chrome.staff.attendanceRecords')}
            </DialogTitle>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 text-left w-full">
              {isCurrentPeriod
                ? t('chrome.staff.attendance.currentPayrollPeriod')
                : t('chrome.staff.attendance.payrollPeriod')}{' '}
              ({periodLabel}).{' '}
              <span className="block sm:inline sm:before:content-['·_'] sm:before:mx-1">
                {t('chrome.staff.attendance.productivityBlurb')}
              </span>
            </p>
          </DialogHeader>
        </div>

        <div className="flex items-center gap-2 shrink-0 mt-3">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={t('chrome.staff.attendance.previousPayrollPeriod')}
            disabled={periodOffset <= -MAX_PAYROLL_PERIOD_LOOKBACK}
            onClick={() =>
              setPeriodOffset((current) => Math.max(-MAX_PAYROLL_PERIOD_LOOKBACK, current - 1))
            }
          >
            <ChevronLeft />
          </Button>
          <span className="text-sm font-medium">{periodLabel}</span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={t('chrome.staff.attendance.nextPayrollPeriod')}
            disabled={periodOffset >= 0}
            onClick={() => setPeriodOffset((current) => Math.min(0, current + 1))}
          >
            <ChevronRight />
          </Button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto -mx-1 px-1 max-h-[60vh]">
          {productivityQuery.isError ? (
            <Alert variant="destructive" className="mb-3">
              <AlertCircle aria-hidden />
              <AlertTitle>{t('chrome.staff.attendance.productivityCouldNotLoad')}</AlertTitle>
              <AlertDescription>
                {t('chrome.staff.attendance.productivityUnavailableDesc')}
                {productivityQuery.error instanceof Error
                  ? ` (${productivityQuery.error.message})`
                  : ''}
              </AlertDescription>
            </Alert>
          ) : null}
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-8">
              {t('chrome.staff.attendance.loadingAttendanceRecords')}
            </p>
          ) : records.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8">
              {t('chrome.staff.attendance.noAttendanceRecordsForPeriod', { period: periodLabel })}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('tables.date')}</TableHead>
                  <TableHead>{t('tables.status')}</TableHead>
                  <TableHead>{t('tables.checkIn')}</TableHead>
                  <TableHead>{t('tables.checkOut')}</TableHead>
                  <TableHead>{t('tables.shiftDuration')}</TableHead>
                  <TableHead>{t('tables.shift')}</TableHead>
                  <TableHead>{t('tables.totalVisits')}</TableHead>
                  <TableHead>{t('tables.breakdown')}</TableHead>
                  <TableHead>{t('tables.sales')}</TableHead>
                  <TableHead>{t('tables.leads')}</TableHead>
                  <TableHead>{t('tables.claims')}</TableHead>
                  <TableHead>{t('tables.distance')}</TableHead>
                  <TableHead>{t('tables.avgVisitTime')}</TableHead>
                  <TableHead title={PRODUCTIVITY_COLUMN_HINT} className="max-w-[9rem]">
                    {t('tables.productivity')}
                  </TableHead>
                  {canEditTimes ? <TableHead className="w-12 text-right">{t('tables.edit')}</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((r, index) => (
                  <TableRow
                    key={r.date}
                    className={getRowClassName(index, r.status, r.shiftType)}
                  >
                    <TableCell className="font-medium">
                      {format(new Date(r.date), 'EEE, MMM d, yyyy')}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          'text-xs font-bold',
                          r.status === 'missed' && 'text-destructive',
                          r.status === 'present' && 'text-green-600 dark:text-green-500',
                          r.status === 'incomplete' && 'text-amber-600 dark:text-amber-500',
                          r.status === 'late' && 'text-amber-600 dark:text-amber-500',
                          r.status === 'weekend' && 'text-muted-foreground'
                        )}
                      >
                        {getStatusLabel(r.status)}
                      </span>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatTime(r.attendanceRecord?.checkIn)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatTime(r.attendanceRecord?.checkOut)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {r.attendanceRecord?.duration ?? '—'}
                    </TableCell>
                    <TableCell>
                      {r.shiftType === 'same_day'
                        ? t('chrome.staff.attendance.sameDayShift')
                        : r.shiftType === 'next_day_clockout'
                          ? (
                              <span className="font-medium text-destructive">
                                {t('chrome.staff.attendance.nextDayClockout')}
                              </span>
                            )
                          : '—'}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {dayMetrics[r.date]?.visitCount ?? '—'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {(() => {
                        const m = dayMetrics[r.date];
                        const shiftMinutes = parseDurationToMinutes(r.attendanceRecord?.duration);
                        const totalVisit = m?.totalVisitMinutes ?? 0;
                        const driving = Math.max(0, shiftMinutes - totalVisit);
                        if (!m && driving === 0) return '—';
                        const client = m?.clientMinutes ?? 0;
                        const office = m?.officeMinutes ?? 0;
                        const parts: ReactNode[] = [];
                        if (client > 0) {
                          parts.push(
                            <span key="client" className="inline-flex items-center gap-1">
                              <Users className="size-4 shrink-0" aria-hidden />
                              {formatMinutesToDuration(client)}
                            </span>
                          );
                        }
                        if (office > 0) {
                          parts.push(
                            <span key="office" className="inline-flex items-center gap-1">
                              <Building2 className="size-4 shrink-0" aria-hidden />
                              {formatMinutesToDuration(office)}
                            </span>
                          );
                        }
                        if (driving > 0) {
                          parts.push(
                            <span key="driving" className="inline-flex items-center gap-1">
                              <Car className="size-4 shrink-0" aria-hidden />
                              {formatMinutesToDuration(driving)}
                            </span>
                          );
                        }
                        if (parts.length === 0) return '—';
                        return (
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            {parts.flatMap((el, i) =>
                              i === 0 ? [el] : [<span key={`sep-${i}`} className="text-muted-foreground"> | </span>, el]
                            )}
                          </span>
                        );
                      })()}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatZAR(dayMetrics[r.date]?.totalSales ?? 0)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {dayMetrics[r.date]?.leadsCount ?? '—'}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {dayMetrics[r.date]?.claimsCount ?? '—'}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {formatDistanceKm(r.attendanceRecord?.distanceTravelledKm)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {(() => {
                        const m = dayMetrics[r.date];
                        if (!m || m.visitCount === 0) return '—';
                        const avgMins = Math.round(m.totalVisitMinutes / m.visitCount);
                        return formatMinutesToDuration(avgMins);
                      })()}
                    </TableCell>
                    <TableCell
                      className="tabular-nums"
                      title={formatProductivityTooltip(r.date)}
                    >
                      {(() => {
                        if (productivityQuery.isError) return '—';
                        const s = productivityByDate[r.date];
                        if (s == null) return '—';
                        return String(s);
                      })()}
                    </TableCell>
                    {canEditTimes ? (
                      <TableCell className="text-right">
                        {r.date <= todayKey ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Edit attendance for ${r.date}`}
                            onClick={() => setEditingRow(r)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                        ) : null}
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {!isLoading && records.length > 0 && (
          <div className="shrink-0 border-t border-border py-3 px-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-base">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <span className="font-medium text-destructive">{t('chrome.staff.attendance.summaryMissed')}:</span>{' '}
                <span className="tabular-nums font-semibold text-destructive">{summary.missed}</span>
              </span>
              <span>
                <span className="font-medium text-green-600 dark:text-green-500">{t('chrome.staff.attendance.summaryAttended')}:</span>{' '}
                <span className="tabular-nums font-semibold text-green-600 dark:text-green-500">{summary.attended}</span>
              </span>
              <span>
                <span className="font-medium text-muted-foreground">{t('chrome.staff.attendance.summaryRemaining')}:</span>{' '}
                <span className="tabular-nums font-semibold text-muted-foreground">{summary.remaining}</span>
              </span>
              <span>
                <span className="font-medium text-destructive">{t('chrome.staff.attendance.summaryForgottenOuts')}:</span>{' '}
                <span className="tabular-nums font-semibold text-destructive">{summary.forgottenOuts}</span>
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              disabled={!hasExportableRows}
              onClick={handleExportExcel}
            >
              <Download aria-hidden />
              {t('chrome.staff.attendance.exportExcel')}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
    {user && canEditTimes && editingRow ? (
      <EditAttendanceRecordDialog
        open
        onOpenChange={(next) => {
          if (!next) setEditingRow(null);
        }}
        userRef={user.ref}
        userName={user.name}
        date={editingRow.date}
        attendanceRecord={editingRow.attendanceRecord}
      />
    ) : null}
    </>
  );
}
