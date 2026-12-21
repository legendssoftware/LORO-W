'use client';

import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePerformanceMasterData } from '@/api/hooks/use-performance-dashboard';
import type { PerformanceFilters } from '@/api/types/reports-performance';
import { PerformanceSalesPaceChart } from '@/app/performance/components/performance-sales-pace-chart';
import { PERFORMANCE_FILTER_COUNTRIES } from '@/app/performance/lib/constants';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ReportsDataScope } from '@/lib/access';

/**
 * Month sales pace for the dashboard. Org and team viewers can narrow by country and branch.
 * Self viewers stay on the server-scoped figures.
 */
export function DashboardSalesPace({ scope }: { scope: ReportsDataScope }) {
  const { t } = useTranslation('screens');
  const skipCacheRef = useRef(false);
  const canFilter = scope !== 'self';
  const [country, setCountry] = useState('all');
  const [branchId, setBranchId] = useState('all');
  const master = usePerformanceMasterData({ filters: {}, enabled: canFilter });
  const branches = master.data?.branches ?? [];

  const countryOptions = useMemo(() => {
    const codes = new Set(
      branches.map((branch) => branch.countryCode).filter((code): code is string => Boolean(code))
    );
    if (codes.size === 0) return [...PERFORMANCE_FILTER_COUNTRIES];
    return PERFORMANCE_FILTER_COUNTRIES.filter((option) => codes.has(option.id));
  }, [branches]);

  const branchOptions = useMemo(
    () => branches.filter((branch) => country === 'all' || branch.countryCode === country),
    [branches, country]
  );

  const filters = useMemo<PerformanceFilters>(() => {
    if (!canFilter) return {};
    return {
      ...(country !== 'all' ? { countries: [country] } : {}),
      ...(branchId !== 'all' ? { branchIds: [branchId] } : {}),
    };
  }, [canFilter, country, branchId]);

  const headerExtra = canFilter ? (
    <>
      <Select
        value={country}
        onValueChange={(value) => {
          setCountry(value);
          setBranchId('all');
        }}
      >
        <SelectTrigger className="h-8 w-[9.5rem]" aria-label={t('dashboardHome.pace.country')}>
          <SelectValue placeholder={t('dashboardHome.pace.allCountries')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('dashboardHome.pace.allCountries')}</SelectItem>
          {countryOptions.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={branchId} onValueChange={setBranchId}>
        <SelectTrigger className="h-8 w-[9.5rem]" aria-label={t('dashboardHome.pace.branch')}>
          <SelectValue placeholder={t('dashboardHome.pace.allBranches')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('dashboardHome.pace.allBranches')}</SelectItem>
          {branchOptions.map((branch) => (
            <SelectItem key={branch.id} value={branch.id}>
              {branch.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  ) : null;

  return <PerformanceSalesPaceChart filters={filters} skipCacheRef={skipCacheRef} headerExtra={headerExtra} />;
}
