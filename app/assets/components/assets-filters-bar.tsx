'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { AssetCategory } from '@/api/types/asset';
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
import { Boxes, Building2, User } from 'lucide-react';
import { filterGlyphClass } from '@/lib/filter-glyphs';
import { ASSET_CATEGORY_OPTIONS, assetCategoryIcon } from '../lib/asset-display';

type AssetScope = 'mine' | 'org';

export function AssetsFiltersBar({
  canManage,
  scope,
  onScopeChange,
  searchInput,
  onSearchChange,
  category,
  onCategoryChange,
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
  viewToggle,
}: {
  canManage: boolean;
  scope: AssetScope;
  onScopeChange: (scope: AssetScope) => void;
  searchInput: string;
  onSearchChange: (value: string) => void;
  category: AssetCategory | 'all';
  onCategoryChange: (value: AssetCategory | 'all') => void;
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
  /** Grid/list toggle; stays visible on mobile. */
  viewToggle?: ReactNode;
}) {
  const { t } = useTranslation('screens');
  const activeFilterCount =
    (dateRange.useAllTime ? 0 : 1) +
    (selectedBranchId !== 'all' ? 1 : 0) +
    (selectedUserUid !== 'all' ? 1 : 0) +
    (category !== 'all' ? 1 : 0);

  return (
    <ResponsiveFilterToolbar
      className="mb-4"
      activeFilterCount={activeFilterCount}
      leading={viewToggle}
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
          {canManage ? (
            <SearchableOptionListPicker
              selectedValue={scope}
              onValueChange={(value) => onScopeChange(value as AssetScope)}
              includeAllOption={false}
              options={[
                {
                  value: 'mine',
                  label: t('pages.assets.myAssets'),
                  icon: <User className="text-muted-foreground" />,
                },
                {
                  value: 'org',
                  label: t('pages.assets.organisation'),
                  icon: <Building2 className="text-muted-foreground" />,
                },
              ]}
              triggerClassName="h-9 md:w-48"
            />
          ) : null}
          <SearchableOptionListPicker
            selectedValue={category}
            onValueChange={(value) => onCategoryChange(value as AssetCategory | 'all')}
            options={ASSET_CATEGORY_OPTIONS.map((option) => {
              const Icon = assetCategoryIcon(option.value);
              return {
                value: option.value,
                label: option.label,
                icon: <Icon className={filterGlyphClass(option.value, 'asset')} />,
              };
            })}
            placeholderLabelWhenAll={t('pages.assets.allCategories')}
            triggerIcon={<Boxes className="text-muted-foreground" />}
            triggerClassName="h-9 md:w-48"
          />
        </>
      }
      search={
        <Input
          value={searchInput}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={t('pages.assets.searchPlaceholder')}
          className={filterToolbarSearchInputClassName}
          aria-label={t('pages.assets.searchAria')}
        />
      }
      actions={actions}
    />
  );
}
