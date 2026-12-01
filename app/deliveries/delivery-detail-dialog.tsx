'use client';

import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DetailDialogCloseButton,
  LEAD_DETAIL_DIALOG_CONTENT_CLASS,
} from '@/components/detail-dialog/detail-dialog-primitives';
import { DeliveryDetailContent } from '@/app/deliveries/delivery-detail-content';
import type { CancelDeliveryTarget } from '@/app/deliveries/cancel-delivery-form';

export interface DeliveryDetailDialogProps {
  uid: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestCancel?: (target: CancelDeliveryTarget) => void;
}

/** Full delivery record, opened from a list row without leaving the page. */
export function DeliveryDetailDialog({
  uid,
  open,
  onOpenChange,
  onRequestCancel,
}: DeliveryDetailDialogProps) {
  const { t } = useTranslation('screens');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className={LEAD_DETAIL_DIALOG_CONTENT_CLASS}>
        <DetailDialogCloseButton />
        <DialogHeader>
          <DialogTitle>{t('deliveries.title')}</DialogTitle>
          <DialogDescription className="sr-only">{t('deliveries.detailsSrOnly')}</DialogDescription>
        </DialogHeader>
        {uid != null ? (
          <DeliveryDetailContent
            uid={uid}
            onClose={() => onOpenChange(false)}
            onRequestCancel={onRequestCancel}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
