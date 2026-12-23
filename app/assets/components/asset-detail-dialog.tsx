'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { AssetRecord } from '@/api/types/asset';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Pencil, Trash2 } from 'lucide-react';
import { PersonAvatar } from '@/components/person-avatar';
import { assetCategoryIcon, assetCategoryLabel, assetOwnerLabel, assetTitle } from '../lib/asset-display';
import { ASSET_MODAL_CONTENT_CLASS } from './asset-dialog-shared';
// Ownership, transfer action and transfer history (feat/asset-transfer).
import { AssetTransferPanel } from './asset-transfer-panel';

function ModalRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="break-words text-right font-medium">{value}</span>
    </div>
  );
}

function AssetCategoryBadge({ category }: { category: AssetRecord['category'] }) {
  const { t } = useTranslation('screens');
  const Icon = assetCategoryIcon(category);
  return (
    <Badge variant="secondary" className="gap-1">
      <Icon className="size-3" />
      {assetCategoryLabel(category, t)}
    </Badge>
  );
}

function formatDate(value?: string | null, locale = 'en'): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString(locale);
}

export function AssetDetailDialog({
  asset,
  open,
  canEdit,
  canDelete,
  onOpenChange,
  onEdit,
  onDelete,
  accessLevel,
}: {
  asset: AssetRecord | null;
  open: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (asset: AssetRecord) => void;
  onDelete: (asset: AssetRecord) => void;
  /** Signed-in user's access level, used to show transfer controls to admin and owner only. */
  accessLevel?: string | null;
}) {
  const { t, i18n } = useTranslation('screens');
  const activeLocale = i18n.resolvedLanguage ?? i18n.language ?? 'en';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(ASSET_MODAL_CONTENT_CLASS)}>
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
          <div className="flex items-start justify-between gap-3 pr-8">
            <div className="min-w-0 space-y-2">
              <DialogTitle className="truncate text-left">{asset ? assetTitle(asset, t) : t('assets.assetFallback')}</DialogTitle>
              {asset ? <AssetCategoryBadge category={asset.category} /> : null}
            </div>
            <div className="flex shrink-0 gap-2">
              {canEdit && asset ? (
                <Button type="button" variant="outline" size="sm" onClick={() => onEdit(asset)}>
                  <Pencil className="size-4" />
                  {t('actions.edit')}
                </Button>
              ) : null}
              {canDelete && asset ? (
                <Button type="button" variant="destructive" size="sm" onClick={() => onDelete(asset)}>
                  <Trash2 className="size-4" />
                  {t('actions.delete')}
                </Button>
              ) : null}
            </div>
          </div>
        </DialogHeader>
        {asset ? (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
            <ModalRow label={t('assets.fields.brand')} value={asset.brand || '—'} />
            <ModalRow label={t('assets.fields.model')} value={asset.modelNumber || '—'} />
            <ModalRow label={t('assets.fields.serial')} value={asset.serialNumber || '—'} />
            <ModalRow
              label={t('assets.fields.owner')}
              value={
                <span className="inline-flex items-center justify-end gap-2">
                  <PersonAvatar
                    name={assetOwnerLabel(asset, t)}
                    photoURL={asset.owner?.photoURL}
                    avatar={asset.owner?.avatar}
                  />
                  {assetOwnerLabel(asset, t)}
                </span>
              }
            />
            {asset.registrationPlate ? (
              <ModalRow label={t('assets.fields.registration')} value={asset.registrationPlate} />
            ) : null}
            {asset.category === 'VEHICLE' ? (
              <>
                {asset.vehicleSizeClass ? (
                  <ModalRow
                    label={t('assets.fields.size')}
                    value={t(`assets.vehicleSizes.${String(asset.vehicleSizeClass).toLowerCase()}`, {
                      defaultValue: asset.vehicleSizeClass,
                    })}
                  />
                ) : null}
                {asset.vehicleDesignation ? (
                  <ModalRow
                    label={t('assets.fields.designation')}
                    value={asset.vehicleDesignation.replace(/_/g, ' ')}
                  />
                ) : null}
                {asset.tonnageKg != null ? (
                  <ModalRow label={t('assets.fields.tonnage')} value={`${asset.tonnageKg} kg`} />
                ) : null}
                {asset.tareWeightKg != null ? (
                  <ModalRow label={t('assets.fields.tareWeight')} value={`${asset.tareWeightKg} kg`} />
                ) : null}
                {asset.grossVehicleMassKg != null ? (
                  <ModalRow label={t('assets.fields.gvm')} value={`${asset.grossVehicleMassKg} kg`} />
                ) : null}
                {asset.cargoVolumeM3 != null ? (
                  <ModalRow label={t('assets.fields.cargoVolume')} value={`${asset.cargoVolumeM3} m³`} />
                ) : null}
                {asset.maxPalletCapacity != null ? (
                  <ModalRow label={t('assets.fields.maxPallets')} value={String(asset.maxPalletCapacity)} />
                ) : null}
                {asset.axleCount != null ? (
                  <ModalRow label={t('assets.fields.axles')} value={String(asset.axleCount)} />
                ) : null}
                {asset.tankCapacityLitres != null ? (
                  <ModalRow label={t('assets.fields.tank')} value={`${asset.tankCapacityLitres} L`} />
                ) : null}
                {asset.fuelType ? (
                  <ModalRow
                    label={t('assets.fields.fuel')}
                    value={t(`assets.fuelTypes.${String(asset.fuelType).toLowerCase()}`, {
                      defaultValue: asset.fuelType,
                    })}
                  />
                ) : null}
              </>
            ) : null}
            <Separator />
            <ModalRow label={t('assets.fields.purchased')} value={formatDate(asset.purchaseDate, activeLocale)} />
            <ModalRow
              label={t('assets.fields.insurance')}
              value={asset.hasInsurance ? asset.insuranceProvider || t('actions.yes') : t('actions.no')}
            />
            {asset.hasInsurance ? (
              <ModalRow label={t('assets.fields.coverUntil')} value={formatDate(asset.insuranceExpiryDate, activeLocale)} />
            ) : null}
            {/* Ownership type, Transfer action, blocked state and transfer history */}
            <AssetTransferPanel asset={asset} accessLevel={accessLevel} />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
