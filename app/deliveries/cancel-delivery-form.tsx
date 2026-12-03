'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useCancelDeliveryMutation, useCancelRouteDeliveriesMutation } from '@/api/hooks';
import {
  cancellationReasonNeedsNote,
  cancellationReasonsForSide,
  DELIVERY_CANCELLATION_SIDES,
  type DeliveryCancellationReason,
  type DeliveryCancellationSide,
} from '@/api/types/epod';
import {
  DETAIL_DIALOG_SMALL_CONTENT_CLASS,
  DetailDialogCloseButton,
} from '@/components/detail-dialog/detail-dialog-primitives';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { formatCancellationReason, formatCancellationSide } from '@/app/deliveries/format';
import { useTranslation } from 'react-i18next';

export interface CancelDeliveryTarget {
  uid: number;
  deliveryNumber: string;
  invoiceNumber?: string | null;
  /** When set, cancels every open stop on this driver-day-route instead of a single uid. */
  route?: {
    driverUid: number;
    routeCode: string;
    scheduledDate: string;
    openCount: number;
  };
}

export interface CancelDeliveryDialogProps {
  target: CancelDeliveryTarget | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancelled?: () => void;
}

/** Focused modal to cancel a single delivery stop or every open stop on a route. */
export function CancelDeliveryDialog({
  target,
  open,
  onOpenChange,
  onCancelled,
}: CancelDeliveryDialogProps) {
  const { t } = useTranslation('screens');
  const cancelOne = useCancelDeliveryMutation(target?.uid ?? 0);
  const cancelRoute = useCancelRouteDeliveriesMutation();
  const [side, setSide] = useState<DeliveryCancellationSide | ''>('');
  const [reason, setReason] = useState<DeliveryCancellationReason | ''>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isRouteCancel = Boolean(target?.route && target.route.openCount > 0);
  const isPending = isRouteCancel ? cancelRoute.isPending : cancelOne.isPending;
  const mutationError = isRouteCancel ? cancelRoute.error : cancelOne.error;
  const isError = isRouteCancel ? cancelRoute.isError : cancelOne.isError;

  useEffect(() => {
    if (!open) {
      setSide('');
      setReason('');
      setNote('');
      setError(null);
      cancelOne.reset();
      cancelRoute.reset();
    }
  }, [open, target?.uid, target?.route?.driverUid, target?.route?.routeCode, target?.route?.scheduledDate]);

  const reasons = side ? cancellationReasonsForSide(side) : [];
  const needsNote = reason ? cancellationReasonNeedsNote(reason) : false;

  async function handleSubmit() {
    if (!target) return;
    if (!side) {
      setError(t('deliveries.cancelChooseSide'));
      return;
    }
    if (!reason) {
      setError(t('deliveries.cancelChooseReason'));
      return;
    }
    const trimmed = note.trim();
    if (needsNote && !trimmed) {
      setError(t('deliveries.cancelOtherNoteRequired'));
      return;
    }
    setError(null);
    const body = {
      side,
      reason,
      ...(trimmed ? { note: trimmed } : {}),
    };
    if (isRouteCancel && target.route) {
      await cancelRoute.mutateAsync({
        ...body,
        driverUid: target.route.driverUid,
        routeCode: target.route.routeCode,
        scheduledDate: target.route.scheduledDate,
      });
    } else {
      await cancelOne.mutateAsync(body);
    }
    onOpenChange(false);
    onCancelled?.();
  }

  const description = (() => {
    if (isRouteCancel && target?.route) {
      return t('deliveries.cancelRouteDescription', { count: target.route.openCount });
    }
    if (target?.invoiceNumber) {
      return t('deliveries.cancelInvoiceDescription', { invoice: target.invoiceNumber });
    }
    return t('deliveries.cancelStopDescription');
  })();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className={DETAIL_DIALOG_SMALL_CONTENT_CLASS}>
        <DetailDialogCloseButton />
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-destructive" aria-hidden />
            {isRouteCancel
              ? t('deliveries.cancelRouteTitle', { number: target?.deliveryNumber ?? '' })
              : t('deliveries.cancelStopTitle', { number: target?.deliveryNumber ?? '' })}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="cancel-side">{t('deliveries.cancelSideLabel')}</Label>
            <Select
              value={side}
              onValueChange={(value) => {
                setSide(value as DeliveryCancellationSide);
                setReason('');
                setNote('');
                setError(null);
              }}
            >
              <SelectTrigger id="cancel-side" className="w-full" aria-label={t('deliveries.cancelSideLabel')}>
                <SelectValue placeholder={t('deliveries.cancelSidePlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {DELIVERY_CANCELLATION_SIDES.map((value) => (
                  <SelectItem key={value} value={value}>
                    {formatCancellationSide(value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {side ? (
            <div className="space-y-1.5">
              <Label htmlFor="cancel-reason">{t('deliveries.cancelReasonLabel')}</Label>
              <Select
                value={reason}
                onValueChange={(value) => {
                  setReason(value as DeliveryCancellationReason);
                  setError(null);
                }}
              >
                <SelectTrigger id="cancel-reason" className="w-full" aria-label={t('deliveries.cancelReasonLabel')}>
                  <SelectValue placeholder={t('deliveries.cancelReasonPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {reasons.map((value) => (
                    <SelectItem key={value} value={value}>
                      {formatCancellationReason(value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {reason ? (
            <div className="space-y-1.5">
              <Label htmlFor="cancel-note">
                {needsNote ? t('deliveries.cancelNoteRequired') : t('deliveries.cancelNoteOptional')}
              </Label>
              <Textarea
                id="cancel-note"
                value={note}
                maxLength={500}
                rows={3}
                placeholder={
                  needsNote
                    ? t('deliveries.cancelNotePlaceholderRequired')
                    : t('deliveries.cancelNotePlaceholderOptional')
                }
                onChange={(event) => {
                  setNote(event.target.value);
                  setError(null);
                }}
              />
            </div>
          ) : null}

          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          {isError ? (
            <p className="text-destructive text-sm">{getQueryErrorMessage(mutationError)}</p>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {t('deliveries.keepDelivery')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:text-white dark:hover:bg-red-700"
            disabled={isPending}
            onClick={() => void handleSubmit()}
            aria-label={t('deliveries.confirmCancel')}
          >
            {isPending ? t('deliveries.cancelling') : t('deliveries.confirmCancel')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
