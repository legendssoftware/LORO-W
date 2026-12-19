'use client';

import * as React from 'react';
import { Filter, ListFilter } from 'lucide-react';
import {
  SearchableOptionListPicker,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { filterGlyphNode } from '@/lib/filter-glyphs';
import { XIcon } from '@/lib/icons';
import {
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

const selectTriggerClass =
  'h-9 w-full border-border bg-background text-foreground sm:w-auto';

export const PROJECT_STATUS_LABEL_KEYS: Record<string, string> = {
  planning: 'chrome.projects.status.planning',
  in_progress: 'chrome.projects.status.in_progress',
  on_hold: 'chrome.projects.status.on_hold',
  completed: 'chrome.projects.status.completed',
  cancelled: 'chrome.projects.status.cancelled',
};

export function buildProjectStatusFilterOptions(t: (key: string) => string): SearchableOptionRow[] {
  return [
    { value: 'planning', label: t('chrome.projects.status.planning'), icon: filterGlyphNode('planning', 'project') },
    { value: 'in_progress', label: t('chrome.projects.status.in_progress'), icon: filterGlyphNode('in_progress', 'project') },
    { value: 'on_hold', label: t('chrome.projects.status.on_hold'), icon: filterGlyphNode('on_hold', 'project') },
    { value: 'completed', label: t('chrome.projects.status.completed'), icon: filterGlyphNode('completed', 'project') },
    { value: 'cancelled', label: t('chrome.projects.status.cancelled'), icon: filterGlyphNode('cancelled', 'project') },
  ];
}

export interface ProjectsFilterControlsProps {
  layout: 'row' | 'stack';
  statusFilter: string;
  onStatusChange: (v: string) => void;
  statusOptions: SearchableOptionRow[];
}

export function ProjectsFilterControls({
  layout,
  statusFilter,
  onStatusChange,
  statusOptions,
}: ProjectsFilterControlsProps) {
  const { t } = useTranslation('screens');
  const row = layout === 'row';
  const statusTrigger = row
    ? 'h-9 min-w-0 w-[170px] shrink-0'
    : 'h-9 w-full min-w-0';

  const wrapClass = row
    ? 'flex flex-nowrap items-center gap-2'
    : 'flex w-full flex-col gap-4';

  return (
    <div className={wrapClass}>
      <div className={cn('flex items-center gap-1 min-w-0', !row && 'w-full')}>
        <SearchableOptionListPicker
          selectedValue={statusFilter}
          onValueChange={onStatusChange}
          options={statusOptions}
          allOptionValue="all"
          placeholderLabelWhenAll={t('actions.allStatuses')}
          searchPlaceholder={t('chrome.projects.searchStatuses')}
          emptyMessage={t('actions.noStatusFound')}
          triggerIcon={<ListFilter className="size-4 shrink-0" />}
          triggerClassName={statusTrigger}
        />
        {statusFilter !== 'all' ? (
          <button
            type="button"
            onClick={() => onStatusChange('all')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:pointer-events-auto"
            aria-label={t('actions.clearStatusFilter')}
          >
            <XIcon className="size-4 text-muted-foreground" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function ProjectsFiltersBar({
  searchInput,
  onSearchChange,
  statusFilter,
  onStatusChange,
  statusOptions,
}: {
  searchInput: string;
  onSearchChange: (v: string) => void;
  statusFilter: string;
  onStatusChange: (v: string) => void;
  statusOptions?: SearchableOptionRow[];
}) {
  const { t } = useTranslation('screens');
  const resolvedOptions = statusOptions ?? buildProjectStatusFilterOptions(t);
  const [filtersDialogOpen, setFiltersDialogOpen] = React.useState(false);

  React.useEffect(() => {
    function onResize() {
      if (typeof window !== 'undefined' && window.innerWidth >= 768) {
        setFiltersDialogOpen(false);
      }
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function resetAll() {
    onSearchChange('');
    onStatusChange('all');
  }

  function renderSearchField(className?: string) {
    return (
      <div className={cn('relative w-full min-w-0 shrink-0 md:w-56 md:max-w-[16rem]', className)}>
        <Input
          placeholder={t('chrome.projects.searchPlaceholder')}
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          className={cn(filterToolbarSearchInputClassName, searchInput && 'pr-8')}
        />
        {searchInput ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('actions.clearSearch')}
          >
            <XIcon className="size-4" />
          </button>
        ) : null}
      </div>
    );
  }

  const filterProps: ProjectsFilterControlsProps = {
    layout: 'row',
    statusFilter,
    onStatusChange,
    statusOptions: resolvedOptions,
  };

  return (
    <div className="mb-4 flex shrink-0 flex-col gap-3" data-tour="projects-toolbar">
      <div className="flex w-full min-w-0 items-center justify-end gap-2 overflow-x-auto md:hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <Button
          type="button"
          variant="outline"
          compactMobile
          className={selectTriggerClass}
          onClick={() => setFiltersDialogOpen(true)}
          aria-label={t('actions.filter')}
        >
          <Filter className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <span className={COMPACT_MOBILE_LABEL_CLASS}>{t('actions.filter')}</span>
        </Button>
        {renderSearchField('w-full')}
      </div>

      <Dialog open={filtersDialogOpen} onOpenChange={setFiltersDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto md:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('actions.filters')}</DialogTitle>
            <DialogDescription>
              {t('chrome.projects.filtersDescription')}
            </DialogDescription>
          </DialogHeader>
          <ProjectsFilterControls {...filterProps} layout="stack" />
          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 w-full"
              onClick={() => {
                resetAll();
                setFiltersDialogOpen(false);
              }}
            >
              {t('actions.resetFilters')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="hidden min-w-0 items-center justify-between gap-3 md:flex">
        <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max max-w-full flex-nowrap items-center gap-2">
            <ProjectsFilterControls {...filterProps} layout="row" />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 shrink-0"
              onClick={resetAll}
            >
              {t('actions.resetFilters')}
            </Button>
          </div>
        </div>
        <div className="shrink-0">{renderSearchField()}</div>
      </div>
    </div>
  );
}
