'use client';

import { useMemo, useRef, useState } from 'react';
import { Building2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSessionSync } from '@/api/hooks';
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
import { allCountriesFlagNode, countryFlagNode } from '@/lib/filter-glyphs';
import { canAccessPerformanceTracker, type ReportsDataScope } from '@/lib/access';

function CountryOptionLabel({ code, label }: { code: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      {code === 'all' ? allCountriesFlagNode() : countryFlagNode(code)}
      <span>{label}</span>
    </span>
  );
}

function BranchOptionLabel({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-2">
      <Building2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span>{label}</span>
    </span>
  );
}

/**
 * Month sales pace for the dashboard. Org and team viewers can narrow by country and branch.
 * Self viewers stay on the server-scoped figures.
 */
export function DashboardSalesPace({ scope }: { scope: ReportsDataScope }) {
  const { t } = useTranslation('screens');
  const { backendUserData } = useSessionSync();
  const skipCacheRef = useRef(false);
  // Filter master data is grant-only. Scoped dashboard sales still load without it.
  const canFilter = scope !== 'self' && canAccessPerformanceTracker(backendUserData);
  const [country, setCountry] = useState('all');
  const [branchId, setBranchId] = useState('all');
  const master = usePerformanceMasterData({ filters: {}, enabled: canFilter });
  const branches = useMemo(() => master.data?.branches ?? [], [master.data?.branches]);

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

  const selectedCountryLabel =
    country === 'all'
      ? t('dashboardHome.pace.allCountries')
      : (countryOptions.find((option) => option.id === country)?.name ?? country);
  const selectedBranchLabel =
    branchId === 'all'
      ? t('dashboardHome.pace.allBranches')
      : (branchOptions.find((branch) => branch.id === branchId)?.name ?? branchId);

  const headerExtra = canFilter ? (
    <>
      <Select
        value={country}
        onValueChange={(value) => {
          setCountry(value);
          setBranchId('all');
        }}
      >
        <SelectTrigger className="h-8 w-[11.5rem] gap-2" aria-label={t('dashboardHome.pace.country')}>
          {country === 'all' ? allCountriesFlagNode() : countryFlagNode(country)}
          <SelectValue placeholder={t('dashboardHome.pace.allCountries')}>
            {selectedCountryLabel}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            <CountryOptionLabel code="all" label={t('dashboardHome.pace.allCountries')} />
          </SelectItem>
          {countryOptions.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              <CountryOptionLabel code={option.id} label={option.name} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={branchId} onValueChange={setBranchId}>
        <SelectTrigger className="h-8 w-[11.5rem] gap-2" aria-label={t('dashboardHome.pace.branch')}>
          <Building2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <SelectValue placeholder={t('dashboardHome.pace.allBranches')}>
            {selectedBranchLabel}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            <BranchOptionLabel label={t('dashboardHome.pace.allBranches')} />
          </SelectItem>
          {branchOptions.map((branch) => (
            <SelectItem key={branch.id} value={branch.id}>
              <BranchOptionLabel label={branch.name} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  ) : null;

  return <PerformanceSalesPaceChart filters={filters} skipCacheRef={skipCacheRef} headerExtra={headerExtra} />;
}
