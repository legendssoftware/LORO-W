'use client';

import { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { format, parse, subDays } from 'date-fns';
import {
  useTokenReady,
  useSessionSync,
  useMonthlyMetrics,
  useDailyOverview,
  usePayrollHoursAll,
  useIntakeInvitations,
  useBranches,
  getBranchDisplayLabel,
  useFuelBalances,
} from '@/api/hooks';
import type { FuelAllowanceBalance } from '@/api/endpoints/fuel-allowance';
import type { MonthlyMetricsUserItem } from '@/api/types';
import { LoadingSpinner } from '@/components/loading-spinner';
import { StaffFiltersBar } from '@/app/staff/components/staff-filters-bar';
import {
  STAFF_DIMENSION_FILTER_ALL,
  buildStaffRoleFilterItems,
  buildStaffBranchFilterItems,
  buildStaffWorkforceFilterItems,
  buildStaffCountryFilterItems,
  staffUserMatchesRoleFilter,
  staffUserMatchesBranchFilter,
  staffUserMatchesWorkforceFilter,
  staffUserMatchesCountryFilter,
  staffUserHasSalesCode,
  staffUserHasHrid,
  staffUserMatchesSearch,
  NO_CLOCK_IN_FILTER_DAYS,
  staffHasNotClockedInMoreThan,
} from '@/lib/staff-filter-utils';
import { clockInModeKeyForFilter } from '@/lib/clock-in-options';
import { canManageStaffUsers, getReportsDataScope, isStaffDashboardVisible } from '@/lib/access';
import { fromDailyOverviewMergeMonthly } from '@/lib/utils/from-daily-overview';
import type { ReportCardUser, StatusFilter } from '@/lib/types/staff-report-types';
import {
  getExpectedHoursByDateWeekdaysOnly,
  getExpectedPayrollHoursByDate,
  getPayrollProgressPercent,
  HOURS_BEHIND_BADGE_THRESHOLD,
  EXPECTED_MONTHLY_HOURS,
} from '@/app/staff/lib/staff-report-constants';
import { ReportUserCard, ReportUserCardSkeleton } from '@/app/staff/components/report-user-card';
import { UserAttendanceRecordsModal } from '@/app/staff/components/user-attendance-records-modal';
import { AddUserModal } from '@/app/staff/components/add-user-modal';
import { SendIntakeLinkModal } from '@/app/staff/components/send-intake-link-modal';
import {
  AttendanceReportButtons,
  AttendanceReportOverview,
} from '@/app/staff/components/attendance-report-sends';
import { IntakeInvitationsDialog } from '@/app/staff/components/intake-invitations-panel';
import { Button } from '@/components/ui/button';
import { UserPlus, Link2, Mail } from 'lucide-react';
import { appPageMainClass } from '@/lib/page-shell';
import {
  COMPACT_MOBILE_ACTION_CLASS,
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';

export function StaffContent() {
  const { t } = useTranslation('staff');
  const { t: tScreens } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { backendUserData: profile } = useSessionSync();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const today = new Date();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [roleFilter, setRoleFilter] = useState(STAFF_DIMENSION_FILTER_ALL);
  const [workforceFilter, setWorkforceFilter] = useState(STAFF_DIMENSION_FILTER_ALL);
  const [branchFilter, setBranchFilter] = useState(STAFF_DIMENSION_FILTER_ALL);
  const [branchPickerOpen, setBranchPickerOpen] = useState(false);
  const [countryFilter, setCountryFilter] = useState(STAFF_DIMENSION_FILTER_ALL);
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [attendanceModalUser, setAttendanceModalUser] = useState<ReportCardUser | null>(null);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [sendIntakeOpen, setSendIntakeOpen] = useState(false);
  const [pendingIntakeOpen, setPendingIntakeOpen] = useState(false);
  const singleDateStr = format(today, 'yyyy-MM-dd');
  const monthForSingle = today.getMonth() + 1;
  const yearForSingle = today.getFullYear();

  const monthlyQuery = useMonthlyMetrics(
    { year: yearForSingle, month: monthForSingle, includeCheckIns: false },
    { enabled: mounted && isTokenReady }
  );

  const dailyQuery = useDailyOverview(
    { date: singleDateStr },
    { enabled: mounted && isTokenReady }
  );

  const payrollQuery = usePayrollHoursAll(
    {},
    { enabled: mounted && isTokenReady }
  );

  const canAddUser = canManageStaffUsers(profile?.accessLevel);
  const intakeQuery = useIntakeInvitations({
    enabled: mounted && isTokenReady && canAddUser,
  });
  const pendingIntakeLinks = useMemo(
    () => (intakeQuery.data?.data ?? []).filter((i) => i.status === 'pending'),
    [intakeQuery.data?.data]
  );
  const hasPendingIntakeLinks = pendingIntakeLinks.length > 0;

  const monthlyByUserId = useMemo(() => {
    const map = new Map<number, MonthlyMetricsUserItem>();
    const list = monthlyQuery.data?.data?.userMetrics ?? [];
    list.forEach((u: MonthlyMetricsUserItem) => map.set(u.userId, u));
    return map as Map<number, MonthlyMetricsUserItem>;
  }, [monthlyQuery.data]);

  const cardUsers = useMemo((): ReportCardUser[] => {
    if (!singleDateStr || !dailyQuery.data?.data) return [];
    return fromDailyOverviewMergeMonthly(
      dailyQuery.data.data.presentUsers,
      dailyQuery.data.data.absentUsers,
      monthlyByUserId,
      { year: yearForSingle, month: monthForSingle }
    );
  }, [singleDateStr, dailyQuery.data, monthlyByUserId, yearForSingle, monthForSingle]);

  const cardUsersWithPayroll = useMemo((): ReportCardUser[] => {
    const payroll = payrollQuery.data;
    if (!payroll?.period?.startDate || !payroll?.period?.endDate) return cardUsers;
    const periodStart = new Date(payroll.period.startDate);
    const periodEnd = new Date(payroll.period.endDate);
    const payrollTargetHours = EXPECTED_MONTHLY_HOURS;
    const payrollExpectedByNow = getExpectedPayrollHoursByDate(periodStart, periodEnd, today);
    const payrollByUserId = new Map<number, number>();
    (payroll.userMetrics ?? []).forEach((m: { userId: number; payrollHours: number }) =>
      payrollByUserId.set(m.userId, m.payrollHours)
    );
    return cardUsers.map((u) => {
      const payrollHours = payrollByUserId.get(u.userId);
      if (payrollHours == null) return u;
      const payrollProgressPercent = getPayrollProgressPercent(
        payrollHours,
        payrollTargetHours
      );
      return {
        ...u,
        payrollHours,
        payrollTargetHours,
        payrollExpectedByNow,
        payrollProgressPercent,
      };
    });
  }, [cardUsers, payrollQuery.data, today.getTime()]);

  const fuelQuery = useFuelBalances({ enabled: mounted && isTokenReady });
  const fuelByUserId = useMemo(() => {
    const map = new Map<number, FuelAllowanceBalance>();
    for (const row of fuelQuery.data?.users ?? []) map.set(row.userId, row);
    return map;
  }, [fuelQuery.data]);

  const cardUsersWithFuel = useMemo((): ReportCardUser[] => {
    if (fuelByUserId.size === 0) return cardUsersWithPayroll;
    return cardUsersWithPayroll.map((user) => {
      const fuelBalance = fuelByUserId.get(user.userId);
      if (!fuelBalance) return user;
      return { ...user, fuelBalance };
    });
  }, [cardUsersWithPayroll, fuelByUserId]);

  const branchLocationRadiusMeters =
    dailyQuery.data?.data?.branchLocationRadiusMeters ?? 50;

  const statusFilteredUsers = useMemo(() => {
    const accountStatus = (user: ReportCardUser) =>
      (user.accountStatus ?? '').trim().toLowerCase();
    if (statusFilter === 'deleted') {
      return cardUsersWithFuel.filter((user) => accountStatus(user) === 'deleted');
    }
    const roster = cardUsersWithFuel.filter((user) => accountStatus(user) !== 'deleted');
    if (statusFilter === 'all') return roster;
    if (statusFilter === 'suspended') {
      return roster.filter((user) => accountStatus(user) === 'suspended');
    }
    if (statusFilter === 'present') return roster.filter((u) => u.isPresent);
    if (statusFilter === 'absent') return roster.filter((u) => !u.isPresent);
    if (statusFilter === 'late') return roster.filter((u) => u.isPresent && (u.lateMinutes != null && u.lateMinutes > 0));
    if (statusFilter === 'early') return roster.filter((u) => u.isPresent && (u.earlyMinutes != null && u.earlyMinutes > 0));
    if (statusFilter === 'behind_on_hours') {
      return roster.filter((u) => {
        if (u.payrollExpectedByNow != null && u.payrollHours != null) {
          return (u.payrollExpectedByNow - u.payrollHours) > HOURS_BEHIND_BADGE_THRESHOLD;
        }
        const expectedByNow = getExpectedHoursByDateWeekdaysOnly(today);
        return (expectedByNow - u.hoursThisMonth) > HOURS_BEHIND_BADGE_THRESHOLD;
      });
    }
    if (statusFilter === 'idle') {
      const sevenDaysAgo = subDays(today, 7);
      return roster.filter((u) => {
        if (!u.lastAppAccessAt) return true;
        try {
          const lastAt = parse(u.lastAppAccessAt, 'MMM d, yyyy h:mm a', new Date());
          return lastAt < sevenDaysAgo;
        } catch {
          return true;
        }
      });
    }
    if (
      statusFilter === 'no_clock_in_gt_2' ||
      statusFilter === 'no_clock_in_gt_7' ||
      statusFilter === 'no_clock_in_gt_10'
    ) {
      const minDays = NO_CLOCK_IN_FILTER_DAYS[statusFilter];
      return roster.filter((u) =>
        staffHasNotClockedInMoreThan(u, minDays, today)
      );
    }
    if (statusFilter === 'sales_warning_1') {
      return roster.filter((u) => u.targetWarnings?.level === 1);
    }
    if (statusFilter === 'sales_warning_2') {
      return roster.filter((u) => u.targetWarnings?.level === 2);
    }
    if (statusFilter === 'sales_warning_3') {
      return roster.filter((u) => u.targetWarnings?.level === 3);
    }
    if (
      statusFilter === 'at_office' ||
      statusFilter === 'work_from_home' ||
      statusFilter === 'starting_from_home' ||
      statusFilter === 'offsite' ||
      statusFilter === 'driving'
    ) {
      return roster.filter(
        (u) =>
          clockInModeKeyForFilter(
            u.isPresent,
            u.checkInNotes,
            u.distanceFromWorkplaceMeters,
            branchLocationRadiusMeters
          ) === statusFilter
      );
    }
    if (statusFilter === 'with_vehicle') {
      return roster.filter((u) => u.hasVehicle);
    }
    if (statusFilter === 'without_vehicle') {
      return roster.filter((u) => !u.hasVehicle);
    }
    if (statusFilter === 'with_targets') {
      return roster.filter((u) => u.hasTargets);
    }
    if (statusFilter === 'without_targets') {
      return roster.filter((u) => !u.hasTargets);
    }
    if (statusFilter === 'with_sales_code') {
      return roster.filter((u) => staffUserHasSalesCode(u));
    }
    if (statusFilter === 'without_sales_code') {
      return roster.filter((u) => !staffUserHasSalesCode(u));
    }
    if (statusFilter === 'with_hrid') {
      return roster.filter((u) => staffUserHasHrid(u));
    }
    if (statusFilter === 'without_hrid') {
      return roster.filter((u) => !staffUserHasHrid(u));
    }
    return roster;
  }, [
    cardUsersWithFuel,
    statusFilter,
    today.getTime(),
    branchLocationRadiusMeters,
  ]);

  const roleFilterItems = useMemo(
    () => buildStaffRoleFilterItems(statusFilteredUsers),
    [statusFilteredUsers]
  );
  const branchesQuery = useBranches({ enabled: mounted && isTokenReady });
  /** Branches the signed-in user manages, so they stay selectable even with no staff loaded. */
  const managedBranchLabels = useMemo(() => {
    const managed = new Set(profile?.managedBranches ?? []);
    if (managed.size === 0) return [];
    return (branchesQuery.data ?? [])
      .filter((b) => managed.has(b.uid))
      .map((b) => getBranchDisplayLabel(b));
  }, [profile?.managedBranches, branchesQuery.data]);
  const branchFilterItems = useMemo(
    () => buildStaffBranchFilterItems(statusFilteredUsers, managedBranchLabels),
    [statusFilteredUsers, managedBranchLabels]
  );
  const workforceFilterItems = useMemo(
    () => buildStaffWorkforceFilterItems(statusFilteredUsers),
    [statusFilteredUsers]
  );
  const countryFilterItems = useMemo(
    () => buildStaffCountryFilterItems(statusFilteredUsers),
    [statusFilteredUsers]
  );

  useEffect(() => {
    const valid = roleFilterItems.some((i) => i.value === roleFilter);
    if (!valid) setRoleFilter(STAFF_DIMENSION_FILTER_ALL);
  }, [roleFilterItems, roleFilter]);

  useEffect(() => {
    const valid = branchFilterItems.some((i) => i.value === branchFilter);
    if (!valid) setBranchFilter(STAFF_DIMENSION_FILTER_ALL);
  }, [branchFilterItems, branchFilter]);

  useEffect(() => {
    const valid = workforceFilterItems.some((i) => i.value === workforceFilter);
    if (!valid) setWorkforceFilter(STAFF_DIMENSION_FILTER_ALL);
  }, [workforceFilterItems, workforceFilter]);

  useEffect(() => {
    const valid = countryFilterItems.some((i) => i.value === countryFilter);
    if (!valid) setCountryFilter(STAFF_DIMENSION_FILTER_ALL);
  }, [countryFilterItems, countryFilter]);

  const dimensionFilteredUsers = useMemo(() => {
    return statusFilteredUsers.filter(
      (u) =>
        staffUserMatchesRoleFilter(u, roleFilter) &&
        staffUserMatchesWorkforceFilter(u, workforceFilter) &&
        staffUserMatchesBranchFilter(u, branchFilter) &&
        staffUserMatchesCountryFilter(u, countryFilter)
    );
  }, [statusFilteredUsers, roleFilter, workforceFilter, branchFilter, countryFilter]);

  const filteredUsers = useMemo(
    () => dimensionFilteredUsers.filter((u) => staffUserMatchesSearch(u, search)),
    [dimensionFilteredUsers, search]
  );

  const branchFilterTriggerLabel = useMemo(
    () => branchFilterItems.find((i) => i.value === branchFilter)?.label ?? 'All branches',
    [branchFilterItems, branchFilter]
  );
  const countryFilterTriggerLabel = useMemo(
    () => countryFilterItems.find((i) => i.value === countryFilter)?.label ?? 'All countries',
    [countryFilterItems, countryFilter]
  );

  const isStaff =
    isStaffDashboardVisible(profile?.accessLevel) ||
    getReportsDataScope(profile?.accessLevel, profile) === 'team';
  const isLoading =
    (!!singleDateStr && dailyQuery.isLoading) || monthlyQuery.isLoading;

  if (!mounted || !isTokenReady) {
    return <LoadingSpinner wrapperClassName="py-12" />;
  }

  if (profile && !isStaff) {
    return (
      <div className={appPageMainClass}>
        <p className="text-center text-muted-foreground py-12">
          {tScreens('chrome.staff.onlyStaff')}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col')}>
        <div
          className="shrink-0 mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
          data-tour="staff-page-header"
        >
          <div>
            <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
              {t('title')}
            </h1>
            <p className="text-xs text-muted-foreground mt-1 sm:text-sm">
              {t('subtitle')}
            </p>
          </div>
        </div>

        <AttendanceReportOverview overview={dailyQuery.data?.data} />

        <StaffFiltersBar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          roleFilter={roleFilter}
          onRoleFilterChange={setRoleFilter}
          roleFilterItems={roleFilterItems}
          workforceFilter={workforceFilter}
          onWorkforceFilterChange={setWorkforceFilter}
          workforceFilterItems={workforceFilterItems}
          branchFilter={branchFilter}
          onBranchFilterChange={setBranchFilter}
          branchFilterItems={branchFilterItems}
          branches={branchesQuery.data ?? []}
          branchFilterTriggerLabel={branchFilterTriggerLabel}
          branchPickerOpen={branchPickerOpen}
          onBranchPickerOpenChange={setBranchPickerOpen}
          countryFilter={countryFilter}
          onCountryFilterChange={setCountryFilter}
          countryFilterItems={countryFilterItems}
          countryFilterTriggerLabel={countryFilterTriggerLabel}
          countryPickerOpen={countryPickerOpen}
          onCountryPickerOpenChange={setCountryPickerOpen}
          actions={
            <>
              <AttendanceReportButtons />
              {canAddUser ? (
              <>
                <Button
                  variant="success"
                  className={cn(COMPACT_MOBILE_ACTION_CLASS, '!rounded md:px-4')}
                  onClick={() => setSendIntakeOpen(true)}
                  aria-label={tScreens('chrome.staff.sendIntakeLink')}
                >
                  <Link2 className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                  <span className={COMPACT_MOBILE_LABEL_CLASS}>
                    {tScreens('chrome.staff.sendIntakeLink')}
                  </span>
                </Button>
                {hasPendingIntakeLinks ? (
                  <Button
                    variant="outline"
                    className={cn(
                      COMPACT_MOBILE_ACTION_CLASS,
                      '!rounded gap-1.5 md:px-4 md:gap-2',
                      'w-auto min-w-9 px-2'
                    )}
                    onClick={() => setPendingIntakeOpen(true)}
                    aria-label={`${t('pendingLinks')} (${pendingIntakeLinks.length})`}
                  >
                    <Mail className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                    <span className={COMPACT_MOBILE_LABEL_CLASS}>{t('pendingLinks')}</span>
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums">
                      {pendingIntakeLinks.length}
                    </span>
                  </Button>
                ) : null}
                <Button
                  className={cn(
                    COMPACT_MOBILE_ACTION_CLASS,
                    '!rounded md:px-4',
                    'border-0',
                    'bg-violet-600 text-white hover:bg-violet-700',
                    'dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500',
                    '[&_svg]:text-white focus-visible:ring-violet-500/40'
                  )}
                  data-tour="staff-add-user"
                  onClick={() => setAddUserOpen(true)}
                  aria-label={tScreens('chrome.staff.addUser')}
                >
                  <UserPlus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                  <span className={COMPACT_MOBILE_LABEL_CLASS}>
                    {tScreens('chrome.staff.addUser')}
                  </span>
                </Button>
              </>
              ) : null}
            </>
          }
        />

        <div className="flex-1 min-h-0 overflow-y-auto" data-tour="staff-grid">
          {isLoading ? (
            <div className="grid min-w-0 gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 20 }).map((_, i) => (
                <ReportUserCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid min-w-0 gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              {filteredUsers.map((user, index) => (
                <ReportUserCard
                  key={user.userId}
                  tourAnchor={index === 0}
                  user={user}
                  endDate={today}
                  branchLocationRadiusMeters={
                    dailyQuery.data?.data?.branchLocationRadiusMeters ?? 50
                  }
                  onClockClick={(e) => {
                    e.stopPropagation();
                    setAttendanceModalUser(user);
                  }}
                />
              ))}
            </div>
          )}
          {!isLoading && filteredUsers.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              {t('empty')}
            </p>
          )}
        </div>
      </main>

      <UserAttendanceRecordsModal
        user={attendanceModalUser}
        onClose={() => setAttendanceModalUser(null)}
      />

      <AddUserModal open={addUserOpen} onOpenChange={setAddUserOpen} />
      <SendIntakeLinkModal open={sendIntakeOpen} onOpenChange={setSendIntakeOpen} />
      {canAddUser ? (
        <IntakeInvitationsDialog
          open={pendingIntakeOpen}
          onOpenChange={setPendingIntakeOpen}
        />
      ) : null}
    </div>
  );
}
