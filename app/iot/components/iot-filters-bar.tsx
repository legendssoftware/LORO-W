'use client';

import * as React from 'react';
import {
  Activity,
  Boxes,
  ChevronsUpDown,
  Check,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResponsiveFilterToolbar } from '@/components/filters/responsive-filter-toolbar';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  SearchableBranchPicker,
  reportsFilterPortalHighZ,
  reportsFilterSelectTriggerClass,
} from '@/components/filters/searchable-filter-comboboxes';
import { XIcon } from '@/lib/icons';
import { cn } from '@/lib/utils';
import type { BranchListItem } from '@/api/types/branch';
import { getBranchDisplayLabel } from '@/api/types/branch';
import type { DeviceStatus, DeviceType } from '@/api/types/iot';
import { filterGlyph, type FilterGlyph, type FilterGlyphKind } from '@/lib/filter-glyphs';
import { useTranslation } from 'react-i18next';

export const IOT_FILTER_ALL = '__all__';

const DEVICE_STATUSES: DeviceStatus[] = [
  'online',
  'offline',
  'maintenance',
  'disconnected',
];

const DEVICE_TYPES: DeviceType[] = [
  'door_sensor',
  'camera',
  'sensor',
  'actuator',
  'controller',
  'gateway',
  'rfid',
  'nfc',
  'barcode',
  'beacon',
  'other',
];

function humanEnumLabel(raw: string) {
  return raw.replace(/_/g, ' ');
}

function GlyphMark({ glyph }: { glyph: FilterGlyph }) {
  const Icon = glyph.Icon;
  return <Icon className={cn('size-4 shrink-0', glyph.className)} aria-hidden />;
}

function IotToolbarEnumPicker({
  allGlyph,
  glyphKind,
  allLabel,
  searchPlaceholder,
  emptyMessage,
  triggerWidthClass,
  selected,
  allSentinel,
  options,
  onChange,
}: {
  allGlyph: FilterGlyph;
  glyphKind: FilterGlyphKind;
  allLabel: string;
  searchPlaceholder: string;
  emptyMessage: string;
  triggerWidthClass: string;
  selected: string;
  allSentinel: string;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const triggerText =
    selected === allSentinel ? allLabel : humanEnumLabel(selected);
  const triggerGlyph = selected === allSentinel ? allGlyph : filterGlyph(selected, glyphKind);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            reportsFilterSelectTriggerClass,
            'justify-between font-normal',
            triggerWidthClass
          )}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <GlyphMark glyph={triggerGlyph} />
            <span className="truncate capitalize">{triggerText}</span>
          </span>
          <ChevronsUpDown className="ml-1 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          'w-[var(--radix-popover-trigger-width)] min-w-[220px] max-w-[min(100vw-2rem,28rem)] p-0',
          reportsFilterPortalHighZ
        )}
        align="start"
      >
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value={`${allLabel} ${allSentinel}`}
                onSelect={() => {
                  onChange(allSentinel);
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    'size-4 shrink-0',
                    selected === allSentinel ? 'opacity-100' : 'opacity-0'
                  )}
                />
                <span className="flex min-w-0 flex-1 items-center gap-2 truncate">
                  <GlyphMark glyph={allGlyph} />
                  {allLabel}
                </span>
              </CommandItem>
              {options.map((opt) => (
                <CommandItem
                  key={opt}
                  value={`${humanEnumLabel(opt)} ${opt}`}
                  onSelect={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      'size-4 shrink-0',
                      selected === opt ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  <span className="flex min-w-0 flex-1 items-center gap-2 truncate capitalize">
                    <GlyphMark glyph={filterGlyph(opt, glyphKind)} />
                    {humanEnumLabel(opt)}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export interface IotFiltersBarProps {
  search: string;
  onSearchChange: (v: string) => void;
  statusFilter: typeof IOT_FILTER_ALL | DeviceStatus;
  onStatusFilterChange: (v: typeof IOT_FILTER_ALL | DeviceStatus) => void;
  typeFilter: typeof IOT_FILTER_ALL | DeviceType;
  onTypeFilterChange: (v: typeof IOT_FILTER_ALL | DeviceType) => void;
  branchUidFilter: typeof IOT_FILTER_ALL | string;
  onBranchUidFilterChange: (v: typeof IOT_FILTER_ALL | string) => void;
  branches: BranchListItem[];
  onAddDevice: () => void;
  /** Grid/list toggle; stays visible on mobile. */
  viewToggle?: React.ReactNode;
}

export function IotFiltersBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  typeFilter,
  onTypeFilterChange,
  branchUidFilter,
  onBranchUidFilterChange,
  branches,
  onAddDevice,
  viewToggle,
}: IotFiltersBarProps) {
  const { t } = useTranslation('screens');

  function renderSearchField() {
    return (
      <div className="relative w-full min-w-0">
        <Input
          placeholder={t('chrome.iot.searchPlaceholder')}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className={cn(filterToolbarSearchInputClassName, search && 'pr-8')}
        />
        {search ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring text-muted-foreground"
            aria-label={t('actions.clearSearch')}
          >
            <XIcon className="size-4" />
          </button>
        ) : null}
      </div>
    );
  }

  const branchRows = React.useMemo(() => {
    return [...branches].sort((a, b) =>
      getBranchDisplayLabel(a).localeCompare(getBranchDisplayLabel(b))
    );
  }, [branches]);

  const activeFilterCount =
    (statusFilter !== IOT_FILTER_ALL ? 1 : 0) +
    (typeFilter !== IOT_FILTER_ALL ? 1 : 0) +
    (branchUidFilter !== IOT_FILTER_ALL ? 1 : 0);

  return (
    <ResponsiveFilterToolbar
      className="mb-4 shrink-0"
      activeFilterCount={activeFilterCount}
      leading={viewToggle}
      onClearFilters={() => {
        onStatusFilterChange(IOT_FILTER_ALL);
        onTypeFilterChange(IOT_FILTER_ALL);
        onBranchUidFilterChange(IOT_FILTER_ALL);
      }}
      filters={
        <>
          <IotToolbarEnumPicker
            allGlyph={{ Icon: Activity, className: 'text-sky-500' }}
            glyphKind="iot-status"
            allLabel={t('actions.allStatuses')}
            searchPlaceholder={t('chrome.iot.searchStatuses')}
            emptyMessage={t('actions.noStatusFound')}
            triggerWidthClass="h-9 md:w-[160px]"
            selected={statusFilter}
            allSentinel={IOT_FILTER_ALL}
            options={DEVICE_STATUSES}
            onChange={(v) =>
              onStatusFilterChange(v as typeof IOT_FILTER_ALL | DeviceStatus)
            }
          />
          <IotToolbarEnumPicker
            allGlyph={{ Icon: Boxes, className: 'text-slate-500' }}
            glyphKind="iot-type"
            allLabel={t('chrome.iot.allTypes')}
            searchPlaceholder={t('chrome.iot.searchTypes')}
            emptyMessage={t('chrome.iot.noTypeFound')}
            triggerWidthClass="h-9 md:w-[180px]"
            selected={typeFilter}
            allSentinel={IOT_FILTER_ALL}
            options={DEVICE_TYPES}
            onChange={(v) =>
              onTypeFilterChange(v as typeof IOT_FILTER_ALL | DeviceType)
            }
          />
          <SearchableBranchPicker
            branches={branchRows}
            selectedBranchId={
              branchUidFilter === IOT_FILTER_ALL ? 'all' : branchUidFilter
            }
            onBranchChange={(id) =>
              onBranchUidFilterChange(id === 'all' ? IOT_FILTER_ALL : id)
            }
            triggerClassName="h-9 md:w-[200px]"
          />
        </>
      }
      search={renderSearchField()}
      actions={
        <Button
          compactMobile
          type="button"
          className={cn(
            'border-0 !rounded',
            'bg-violet-600 text-white hover:bg-violet-700',
            'dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500',
            '[&_svg]:text-white'
          )}
          onClick={onAddDevice}
          data-tour="iot-add-device"
          aria-label={t('chrome.iot.addDevice')}
        >
          <Plus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <CompactMobileLabel>{t('chrome.iot.addDevice')}</CompactMobileLabel>
        </Button>
      }
    />
  );
}
