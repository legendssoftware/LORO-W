'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { LucideIcon } from 'lucide-react';
import { Archive, CheckCircle2, Clock, FilePen, ListFilter, XCircle } from 'lucide-react';
import type { UserListItem } from '@/api/endpoints/user';
import type { BranchListItem } from '@/api/types/branch';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { ResponsiveFilterToolbar } from '@/components/filters/responsive-filter-toolbar';
import {
  SearchableBranchPicker,
  SearchableOptionListPicker,
  SearchableUserPicker,
} from '@/components/filters/searchable-filter-comboboxes';
import {
  ListDateRangeFilter,
  type ListDateRangeValue,
} from '@/components/filters/list-date-range-filter';
import { MERCHANDISE_STATUS_OPTIONS } from '@/app/merchandise/lib/merchandise-display';
import { statusFilterIconClass } from '@/lib/status-filter-icon';

/** @deprecated Label keys now live on MERCHANDISE_STATUS_OPTIONS[].labelKey. */

function merchandiseStatusIcon(status: string): LucideIcon {
  switch (status) {
    case 'all':
      return ListFilter;
    case 'PENDING_REVIEW':
      return Clock;
    case 'PUBLISHED':
      return CheckCircle2;
    case 'REJECTED':
      return XCircle;
    case 'DRAFT':
      return FilePen;
    case 'ARCHIVED':
      return Archive;
    default:
      return ListFilter;
  }
}

export function MerchandiseFiltersBar({
  status,
  onStatusChange,
  searchInput,
  onSearchChange,
  dateRange,
  onDateRangeChange,
  branches,
  selectedBranchId,
  onBranchChange,
  users,
  selectedUserUid,
  onUserUidChange,
  userSearchQuery,
  onUserSearchQueryChange,
  isUserSearchLoading,
  actions,
}: {
  status: string;
  onStatusChange: (status: string) => void;
  searchInput: string;
  onSearchChange: (value: string) => void;
  dateRange: ListDateRangeValue;
  onDateRangeChange: (value: ListDateRangeValue) => void;
  branches: BranchListItem[];
  selectedBranchId: string;
  onBranchChange: (branchId: string) => void;
  users: UserListItem[];
  selectedUserUid: string;
  onUserUidChange: (uid: string) => void;
  userSearchQuery: string;
  onUserSearchQueryChange: (query: string) => void;
  isUserSearchLoading: boolean;
  actions?: ReactNode;
}) {
  const { t } = useTranslation('screens');
  const allStatusOption = MERCHANDISE_STATUS_OPTIONS.find((option) => option.value === 'all');
  const activeFilterCount =
    (dateRange.useAllTime ? 0 : 1) +
    (selectedBranchId !== 'all' ? 1 : 0) +
    (selectedUserUid !== 'all' ? 1 : 0) +
    (status !== 'all' ? 1 : 0);

  return (
    <ResponsiveFilterToolbar
      className="mb-4"
      activeFilterCount={activeFilterCount}
      filters={
        <>
          <ListDateRangeFilter value={dateRange} onChange={onDateRangeChange} />
          <SearchableBranchPicker
            branches={branches}
            selectedBranchId={selectedBranchId}
            onBranchChange={onBranchChange}
            triggerClassName="h-9 md:w-44"
          />
          <SearchableUserPicker
            users={users}
            branches={branches}
            selectedUid={selectedUserUid}
            onUidChange={onUserUidChange}
            triggerClassName="h-9 md:w-48"
            searchQuery={userSearchQuery}
            onSearchQueryChange={onUserSearchQueryChange}
            isSearchLoading={isUserSearchLoading}
          />
          <SearchableOptionListPicker
            selectedValue={status}
            onValueChange={onStatusChange}
            options={MERCHANDISE_STATUS_OPTIONS.filter((option) => option.value !== 'all').map(
              (option) => {
                const Icon = merchandiseStatusIcon(option.value);
                return {
                  value: option.value,
                  label: t(option.labelKey),
                  icon: <Icon className={statusFilterIconClass(option.value)} />,
                };
              }
            )}
            placeholderLabelWhenAll={
              allStatusOption ? t(allStatusOption.labelKey) : t('tables.status')
            }
            triggerIcon={<ListFilter className={statusFilterIconClass('all')} />}
            triggerClassName="h-9 md:w-[160px]"
          />
        </>
      }
      search={
        <Input
          value={searchInput}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={t('chrome.merchandise.searchPlaceholder')}
          className={filterToolbarSearchInputClassName}
          aria-label={t('chrome.merchandise.searchAria')}
        />
      }
      actions={actions}
    />
  );
}
