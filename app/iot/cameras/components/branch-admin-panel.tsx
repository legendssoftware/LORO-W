'use client';

import * as React from 'react';
import { Building2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DetailDialogCloseButton,
  DETAIL_DIALOG_CONTENT_CLASS,
} from '@/components/detail-dialog/detail-dialog-primitives';
import {
  SearchableBranchPicker,
  SearchableOptionListPicker,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import {
  useBindViewBranchMutation,
  useCreateViewBranchMutation,
  useMapLoroBranchMutation,
  useViewBranchesQuery,
} from '@/api/hooks/use-view-cameras';
import { useBranches } from '@/api/hooks/use-branches';
import { getBranchDisplayLabel } from '@/api/types/branch';
import {
  getCountryFlag,
  normalizeBranchCountryCodeForGrouping,
} from '@/lib/utils/country-flags';

export function BranchAdminPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('screens');
  const viewBranches = useViewBranchesQuery(open);
  const loroBranches = useBranches({ enabled: open });
  const createBranch = useCreateViewBranchMutation();
  const bind = useBindViewBranchMutation();
  const map = useMapLoroBranchMutation();
  const [newName, setNewName] = React.useState('');
  const [loroUid, setLoroUid] = React.useState('');
  const [viewId, setViewId] = React.useState('');
  const [bindToken, setBindToken] = React.useState<string | null>(null);

  const loroList = loroBranches.data ?? [];

  const viewBranchOptions = React.useMemo<SearchableOptionRow[]>(() => {
    const byViewId = new Map(
      loroList
        .filter((b) => b.viewBranchId)
        .map((b) => [b.viewBranchId!, b] as const)
    );
    return (viewBranches.data ?? []).map((vb) => {
      const loro = byViewId.get(vb.id);
      const flag = loro
        ? getCountryFlag(normalizeBranchCountryCodeForGrouping(loro)).flag
        : '🌍';
      const mappedLabel = loro ? getBranchDisplayLabel(loro) : null;
      return {
        value: vb.id,
        label: mappedLabel
          ? `${vb.name} → ${mappedLabel}`
          : `${vb.name} (${vb.id})`,
        icon: (
          <span className="shrink-0 text-base leading-none" aria-hidden>
            {flag}
          </span>
        ),
        searchExtra: vb.id,
      };
    });
  }, [viewBranches.data, loroList]);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setNewName('');
      setLoroUid('');
      setViewId('');
      setBindToken(null);
    }
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={DETAIL_DIALOG_CONTENT_CLASS}
        showCloseButton={false}
      >
        <DetailDialogCloseButton />
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="size-5 shrink-0" aria-hidden />
            {t('pages.cameras.branchAdmin.title')}
          </DialogTitle>
          <DialogDescription>
            {t('pages.cameras.branchAdmin.description')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t('pages.cameras.branchAdmin.createLabel')}</Label>
            <div className="flex gap-2">
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={t('pages.cameras.branchAdmin.createPlaceholder')}
              />
              <Button
                disabled={createBranch.isPending || !newName.trim()}
                onClick={() =>
                  createBranch.mutate(
                    { name: newName.trim() },
                    { onSuccess: () => setNewName('') }
                  )
                }
              >
                {t('pages.cameras.branchAdmin.create')}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t('pages.cameras.branchAdmin.mapLabel')}</Label>
            <SearchableBranchPicker
              branches={loroList}
              selectedBranchId={loroUid}
              onBranchChange={setLoroUid}
              withAllOption={false}
              emptySelectionLabel={t('pages.cameras.branchAdmin.selectLoro')}
              searchPlaceholder={t('pages.cameras.branchAdmin.searchLoro')}
              triggerClassName="w-full sm:w-full"
            />
            <SearchableOptionListPicker
              selectedValue={viewId || '__clear__'}
              onValueChange={(value) =>
                setViewId(value === '__clear__' ? '' : value)
              }
              options={viewBranchOptions}
              includeAllOption
              allOptionValue="__clear__"
              placeholderLabelWhenAll={t('pages.cameras.branchAdmin.selectView')}
              searchPlaceholder={t('pages.cameras.branchAdmin.searchView')}
              emptyMessage={t('pages.cameras.branchAdmin.noView')}
              triggerIcon={
                <Building2 className="size-4 shrink-0 text-muted-foreground" />
              }
              triggerClassName="w-full sm:w-full"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={map.isPending || !loroUid}
                onClick={() =>
                  map.mutate({
                    branchUid: Number(loroUid),
                    viewBranchId: viewId || null,
                  })
                }
              >
                {t('pages.cameras.branchAdmin.saveMap')}
              </Button>
              <Button
                variant="outline"
                disabled={bind.isPending || !viewId}
                onClick={() =>
                  bind.mutate(viewId, {
                    onSuccess: (data) => setBindToken(data.token),
                  })
                }
              >
                {t('pages.cameras.branchAdmin.bindToken')}
              </Button>
            </div>
            {bindToken ? (
              <p className="break-all rounded-md bg-muted p-2 font-mono text-[11px]">
                {t('pages.cameras.branchAdmin.tokenNotice', { token: bindToken })}
              </p>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
