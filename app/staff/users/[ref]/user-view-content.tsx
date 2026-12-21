'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CalendarRange,
  ChevronLeft,
  Clock,
  Flame,
  Gauge,
  MapPin,
  Pencil,
  Phone,
  Printer,
  ShieldAlert,
  Target,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react';
import {
  getBranchDisplayLabel,
  useAttMetricsByUser,
  usePatchUser,
  useSessionSync,
  useUser,
  useUserWarnings,
} from '@/api/hooks';
import type { UserResponse, UserTargetListFields } from '@/api/endpoints/user';
import type { WarningRecord } from '@/api/types/warnings';
import { AttendanceMonthHighlights, AttendanceStreakCalendar } from '@/components/attendance-streak-calendar';
import { DashboardBonusStatusCard } from '@/components/dashboard-bonus-status-card';
import {
  LazySection,
  SectionCard,
  SectionNav,
  StatCard,
  StatGrid,
  type SectionNavItem,
} from '@/components/dashboard-kit';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { canManageStaffUsers } from '@/lib/access';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { appPageMainClass, appPageScrollWrapClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import { staffUserSettingsHref } from '@/app/staff/lib/staff-user-routes';

const SECTION_IDS = ['overview', 'attendance', 'performance', 'warnings'] as const;
type UserViewSectionId = (typeof SECTION_IDS)[number];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatHours(hours: number | undefined): string {
  if (hours == null || !Number.isFinite(hours)) return '—';
  const whole = Math.floor(hours);
  const mins = Math.round((hours - whole) * 60);
  return mins > 0 ? `${whole}h ${mins}m` : `${whole}h`;
}

function humanize(value: string | null | undefined): string {
  if (!value) return '—';
  return value.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusBadgeClass(status: string): string {
  switch (status.toLowerCase()) {
    case 'active':
      return 'border-transparent bg-emerald-500/10 text-emerald-600';
    case 'suspended':
      return 'border-transparent bg-destructive/10 text-destructive';
    default:
      return 'border-transparent bg-muted text-muted-foreground';
  }
}

function warningSeverityClass(severity: WarningRecord['severity']): string {
  switch (severity) {
    case 'HIGH':
      return 'bg-destructive';
    case 'MEDIUM':
      return 'bg-chart-2';
    case 'LOW':
      return 'bg-muted-foreground';
    default: {
      const _exhaustive: never = severity;
      return _exhaustive;
    }
  }
}

/** Reads a numeric target field; GET /user/:ref returns userTarget as a loose record. */
function targetNumber(target: UserResponse['userTarget'], key: keyof UserTargetListFields): number | null {
  if (!target || typeof target !== 'object') return null;
  const raw = (target as Record<string, unknown>)[key];
  const value = typeof raw === 'number' ? raw : Number(raw);
  return raw == null || !Number.isFinite(value) ? null : value;
}

interface TargetMetric {
  key: string;
  label: string;
  icon: typeof Target;
  tone: 'primary' | 'chart4' | 'chart5' | 'chart7';
  current: number;
  target: number;
}

function buildTargetMetrics(target: UserResponse['userTarget']): TargetMetric[] {
  const rows: Array<Omit<TargetMetric, 'current' | 'target'> & { currentKey: keyof UserTargetListFields; targetKey: keyof UserTargetListFields }> = [
    { key: 'calls', label: 'Calls', icon: Phone, tone: 'chart5', currentKey: 'currentCalls', targetKey: 'targetCalls' },
    { key: 'visits', label: 'Check-ins', icon: MapPin, tone: 'chart4', currentKey: 'currentCheckIns', targetKey: 'targetCheckIns' },
    { key: 'leads', label: 'New leads', icon: UserPlus, tone: 'primary', currentKey: 'currentNewLeads', targetKey: 'targetNewLeads' },
    { key: 'hours', label: 'Hours worked', icon: Clock, tone: 'chart7', currentKey: 'currentHoursWorked', targetKey: 'targetHoursWorked' },
  ];
  return rows.flatMap((row) => {
    const goal = targetNumber(target, row.targetKey);
    if (goal == null || goal <= 0) return [];
    return [{ ...row, current: targetNumber(target, row.currentKey) ?? 0, target: goal }];
  });
}

/** Read-only staff profile: profile card on the left, scrollable sections on the right. */
export function UserViewContent({ userRef }: { userRef: string }) {
  const { t } = useTranslation('screens');
  const { backendUserData: sessionUser } = useSessionSync();
  const userQuery = useUser(userRef, { refetchOnMount: 'always' });
  const user = userQuery.data ?? null;
  const uid = user?.uid ?? null;
  const metricsQuery = useAttMetricsByUser(uid, { enabled: uid != null });
  const warningsQuery = useUserWarnings(uid, { enabled: uid != null });
  const patchUser = usePatchUser(userRef);
  const [confirmStatusOpen, setConfirmStatusOpen] = useState(false);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);

  const isSelf = sessionUser?.uid != null && uid != null && Number(sessionUser.uid) === Number(uid);
  const canManage = canManageStaffUsers(sessionUser?.accessLevel);
  const canEdit = canManage || isSelf;
  const fullName = user ? [user.name, user.surname].filter(Boolean).join(' ') : '';
  const status = user?.status ?? 'active';
  const isSuspended = status.toLowerCase() === 'suspended';
  const targetMetrics = useMemo(() => buildTargetMetrics(user?.userTarget), [user?.userTarget]);
  const warnings = useMemo(
    () =>
      [...(warningsQuery.data ?? [])].sort(
        (a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime()
      ),
    [warningsQuery.data]
  );
  const activeWarnings = warnings.filter((w) => w.status === 'ACTIVE' && !w.isExpired).length;

  const navItems = useMemo<SectionNavItem[]>(
    () =>
      SECTION_IDS.map((id) => ({
        id,
        label: t(`userView.sections.${id}`),
        icon: sectionIcon(id),
      })),
    [t]
  );

  function handleToggleSuspend() {
    patchUser.mutate(
      { status: isSuspended ? 'active' : 'suspended' },
      {
        onSuccess: () => {
          toast.success(isSuspended ? t('userView.reactivated') : t('userView.suspended'));
          setConfirmStatusOpen(false);
        },
        onError: (error) => {
          toast.error(getQueryErrorMessage(error, t('userView.statusError')));
        },
      }
    );
  }

  if (userQuery.isLoading) {
    return (
      <div className={appPageScrollWrapClass}>
        <main className={cn(appPageMainClass, 'grid gap-6 lg:grid-cols-3')}>
          <Skeleton className="h-[480px] rounded" />
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-10 w-full rounded" />
            <Skeleton className="h-32 w-full rounded" />
            <Skeleton className="h-80 w-full rounded" />
          </div>
        </main>
      </div>
    );
  }

  if (userQuery.isError || !user) {
    return (
      <div className={appPageScrollWrapClass}>
        <main className={appPageMainClass}>
          <Card className="mx-auto max-w-md items-center p-8 text-center">
            <ShieldAlert className="size-8 text-destructive" aria-hidden />
            <p className="text-sm text-muted-foreground">
              {userQuery.isError ? getQueryErrorMessage(userQuery.error, t('userView.notFound')) : t('userView.notFound')}
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href="/staff">{t('userView.backToStaff')}</Link>
            </Button>
          </Card>
        </main>
      </div>
    );
  }

  const details: Array<{ label: string; value: string }> = [
    { label: t('userView.details.username'), value: user.username ? `@${user.username}` : '—' },
    { label: t('userView.details.email'), value: user.email || '—' },
    { label: t('userView.details.phone'), value: user.phone || '—' },
    { label: t('userView.details.status'), value: humanize(status) },
    { label: t('userView.details.accessLevel'), value: humanize(user.accessLevel) },
    { label: t('userView.details.workforce'), value: humanize(user.workforceType) },
    {
      label: t('userView.details.branch'),
      value: user.branch ? getBranchDisplayLabel({ name: user.branch.name ?? '', alias: null }) || '—' : '—',
    },
    { label: t('userView.details.hrId'), value: user.hrID != null ? String(user.hrID) : '—' },
  ];

  return (
    <div className={appPageScrollWrapClass}>
      <main className={cn(appPageMainClass, 'pt-0 md:pt-0')}>
        <div className="pb-3 pt-4 md:pt-6">
          <Link
            href="/staff"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="size-4" aria-hidden />
            {t('userView.backToStaff')}
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-4" aria-label={t('userView.profile')}>
            <Card className="shadow-sm">
              <CardContent className="flex flex-col items-center gap-3 text-center">
                <Avatar className="size-24 rounded-md">
                  <AvatarImage src={user.photoURL ?? user.avatar ?? undefined} alt={fullName} />
                  <AvatarFallback className="rounded-md bg-primary/10 text-2xl text-primary">
                    {initials(fullName || user.email)}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-1">
                  <h1 className="text-lg font-semibold text-foreground">{fullName || user.email}</h1>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    <Badge variant="outline" className="border-transparent bg-muted text-muted-foreground">
                      {humanize(user.accessLevel)}
                    </Badge>
                    <Badge variant="outline" className={statusBadgeClass(status)}>
                      {humanize(status)}
                    </Badge>
                  </div>
                </div>

                <div className="grid w-full grid-cols-2 gap-3 pt-2 text-left">
                  <MiniStat
                    icon={Clock}
                    value={metricsQuery.isLoading ? '…' : formatHours(metricsQuery.data?.totalHours.thisMonth)}
                    label={t('userView.mini.hoursMonth')}
                  />
                  <MiniStat
                    icon={AlertTriangle}
                    value={warningsQuery.isLoading ? '…' : String(activeWarnings)}
                    label={t('userView.mini.activeWarnings')}
                  />
                </div>

                <Separator className="my-1" />

                <h2 className="w-full text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t('userView.detailsTitle')}
                </h2>
                <dl className="w-full space-y-2 text-left text-sm">
                  {details.map((row) => (
                    <div key={row.label} className="flex justify-between gap-3">
                      <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
                      <dd className="min-w-0 truncate text-right font-medium text-foreground" title={row.value}>
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="flex w-full flex-wrap justify-center gap-2 pt-2">
                  {canEdit ? (
                    <Button asChild size="sm">
                      <Link href={staffUserSettingsHref(userRef)}>
                        <Pencil className="mr-1.5 size-3.5" aria-hidden />
                        {t('userView.edit')}
                      </Link>
                    </Button>
                  ) : null}
                  {canManage && !isSelf ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className={isSuspended ? undefined : 'border-destructive/40 text-destructive hover:bg-destructive/10'}
                      onClick={() => setConfirmStatusOpen(true)}
                    >
                      {isSuspended ? (
                        <UserCheck className="mr-1.5 size-3.5" aria-hidden />
                      ) : (
                        <UserX className="mr-1.5 size-3.5" aria-hidden />
                      )}
                      {isSuspended ? t('userView.reactivate') : t('userView.suspend')}
                    </Button>
                  ) : null}
                  {canManage ? (
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/staff/users/${encodeURIComponent(userRef)}/print`}>
                        <Printer className="mr-1.5 size-3.5" aria-hidden />
                        {t('userView.print')}
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          </aside>

          <div className="min-w-0 lg:col-span-2">
            <SectionNav items={navItems} ariaLabel={t('dashboardKit.sectionNav')} className="mb-6" />
            <div className="space-y-10">
              <LazySection id="overview" title={t('userView.sections.overview')} eager>
                <StatGrid>
                  <StatCard
                    icon={Clock}
                    tone="primary"
                    label={t('dashboardHome.kpi.today')}
                    value={formatHours(metricsQuery.data?.totalHours.today)}
                    isLoading={metricsQuery.isLoading}
                    isError={metricsQuery.isError}
                    onRetry={() => void metricsQuery.refetch()}
                  />
                  <StatCard
                    icon={CalendarRange}
                    tone="chart5"
                    label={t('dashboardHome.kpi.week')}
                    value={formatHours(metricsQuery.data?.totalHours.thisWeek)}
                    hint={t('dashboardHome.kpi.monthHint', {
                      hours: formatHours(metricsQuery.data?.totalHours.thisMonth),
                    })}
                    isLoading={metricsQuery.isLoading}
                    isError={metricsQuery.isError}
                    onRetry={() => void metricsQuery.refetch()}
                  />
                  <StatCard
                    icon={Flame}
                    tone="chart2"
                    label={t('dashboardHome.kpi.streak')}
                    value={t('dashboardHome.kpi.days', { count: metricsQuery.data?.attendanceStreak ?? 0 })}
                    isLoading={metricsQuery.isLoading}
                    isError={metricsQuery.isError}
                    onRetry={() => void metricsQuery.refetch()}
                  />
                  <StatCard
                    icon={Gauge}
                    tone="chart7"
                    label={t('dashboardHome.kpi.avg')}
                    value={formatHours(metricsQuery.data?.averageHoursPerDay)}
                    hint={t('dashboardHome.kpi.payrollHint', {
                      hours: formatHours(metricsQuery.data?.totalHours.payrollHours),
                    })}
                    isLoading={metricsQuery.isLoading}
                    isError={metricsQuery.isError}
                    onRetry={() => void metricsQuery.refetch()}
                  />
                </StatGrid>
              </LazySection>

              <LazySection id="attendance" title={t('userView.sections.attendance')}>
                <div className="space-y-4">
                  <AttendanceMonthHighlights userRef={uid} year={year} month={month} />
                  <AttendanceStreakCalendar
                    userRef={uid}
                    year={year}
                    month={month}
                    onPeriodChange={(nextYear, nextMonth) => {
                      setYear(nextYear);
                      setMonth(nextMonth);
                    }}
                  />
                </div>
              </LazySection>

              <LazySection id="performance" title={t('userView.sections.performance')}>
                <div className="space-y-4">
                  {targetMetrics.length > 0 ? (
                    <StatGrid>
                      {targetMetrics.map((metric) => (
                        <StatCard
                          key={metric.key}
                          icon={metric.icon}
                          tone={metric.tone}
                          label={metric.label}
                          value={`${metric.current.toLocaleString()} / ${metric.target.toLocaleString()}`}
                          progress={metric.current / metric.target}
                          hint={`${Math.round((metric.current / metric.target) * 100)}%`}
                        />
                      ))}
                    </StatGrid>
                  ) : (
                    <SectionCard title={t('userView.targetsTitle')} isEmpty emptyMessage={t('userView.noTargets')}>
                      {null}
                    </SectionCard>
                  )}
                  <DashboardBonusStatusCard userRef={uid != null ? String(uid) : null} />
                </div>
              </LazySection>

              <LazySection id="warnings" title={t('userView.sections.warnings')}>
                <SectionCard
                  title={t('userView.warningsTitle')}
                  description={t('userView.warningsHint')}
                  isLoading={warningsQuery.isLoading}
                  isError={warningsQuery.isError}
                  onRetry={() => void warningsQuery.refetch()}
                  isEmpty={warnings.length === 0}
                  emptyMessage={t('userView.noWarnings')}
                >
                  <ol className="relative space-y-5 border-l border-border pl-5">
                    {warnings.map((warning) => (
                      <li key={warning.uid} className="relative">
                        <span
                          className={cn(
                            'absolute -left-[26px] top-1 size-3 rounded-full ring-4 ring-card',
                            warningSeverityClass(warning.severity)
                          )}
                          aria-hidden
                        />
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-medium text-foreground">{warning.reason}</p>
                          <time className="text-xs text-muted-foreground" dateTime={warning.issuedAt}>
                            {new Date(warning.issuedAt).toLocaleDateString()}
                          </time>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {humanize(warning.severity)} · {humanize(warning.isExpired ? 'EXPIRED' : warning.status)}
                          {warning.issuedBy?.name ? ` · ${t('userView.issuedBy', { name: warning.issuedBy.name })}` : ''}
                        </p>
                      </li>
                    ))}
                  </ol>
                </SectionCard>
              </LazySection>
            </div>
          </div>
        </div>
      </main>

      <AlertDialog open={confirmStatusOpen} onOpenChange={setConfirmStatusOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isSuspended ? t('userView.confirmReactivateTitle') : t('userView.confirmSuspendTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isSuspended
                ? t('userView.confirmReactivateBody', { name: fullName })
                : t('userView.confirmSuspendBody', { name: fullName })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={patchUser.isPending}>{t('actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              disabled={patchUser.isPending}
              onClick={(event) => {
                event.preventDefault();
                handleToggleSuspend();
              }}
            >
              {isSuspended ? t('userView.reactivate') : t('userView.suspend')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function sectionIcon(id: UserViewSectionId): typeof Target {
  switch (id) {
    case 'overview':
      return Gauge;
    case 'attendance':
      return CalendarRange;
    case 'performance':
      return Target;
    case 'warnings':
      return AlertTriangle;
    default: {
      const _exhaustive: never = id;
      return _exhaustive;
    }
  }
}

function MiniStat({ icon: Icon, value, label }: { icon: typeof Users; value: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-foreground">{value}</p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
