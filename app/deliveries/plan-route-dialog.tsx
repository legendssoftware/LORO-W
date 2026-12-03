'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, MapPinned, RefreshCw, Route } from 'lucide-react';
import { useEditRouteMutation, usePlanRouteMutation } from '@/api/hooks';
import type { PlannedRouteStop } from '@/api/types/epod';
import { Button } from '@/components/ui/button';
import { DatePickerField } from '@/components/ui/date-picker-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DETAIL_DIALOG_CONTENT_CLASS,
  DetailDialogCloseButton,
} from '@/components/detail-dialog/detail-dialog-primitives';
import { LoadingSpinner } from '@/components/loading-spinner';
import { getQueryErrorMessage } from '@/lib/api/query-error';

export type PlanRouteTarget = {
  driverUid: number;
  routeCode: string;
  scheduledDate: string;
};

export type PlanRouteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: PlanRouteTarget | null;
};

/**
 * Dispatch Plan & Edit route: fetches a Google-optimized stop order, allows manual
 * stop reordering and route code / scheduled date edits, and saves via PATCH /epod/routes.
 */
export function PlanRouteDialog({ open, onOpenChange, target }: PlanRouteDialogProps) {
  const plan = usePlanRouteMutation();
  const edit = useEditRouteMutation();
  const [stops, setStops] = useState<PlannedRouteStop[]>([]);
  const [editedRouteCode, setEditedRouteCode] = useState('');
  const [editedScheduledDate, setEditedScheduledDate] = useState('');

  const fetchOptimized = (currentTarget: PlanRouteTarget) => {
    setStops([]);
    void plan
      .mutateAsync({
        driverUid: currentTarget.driverUid,
        routeCode: currentTarget.routeCode,
        scheduledDate: currentTarget.scheduledDate,
      })
      .then((data) => {
        setStops(data.stops ?? []);
      })
      .catch(() => {
        setStops([]);
      });
  };

  useEffect(() => {
    if (!open || !target) {
      setStops([]);
      setEditedRouteCode('');
      setEditedScheduledDate('');
      return;
    }
    setEditedRouteCode(target.routeCode);
    setEditedScheduledDate(target.scheduledDate);
    fetchOptimized(target);
    // Re-plan only when the dialog opens for a route key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, target?.driverUid, target?.routeCode, target?.scheduledDate]);

  function moveStop(index: number, delta: -1 | 1) {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= stops.length) return;
    setStops((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(nextIndex, 0, moved);
      return next.map((stop, idx) => ({ ...stop, stopSequence: idx + 1 }));
    });
  }

  async function onSave() {
    if (!target || stops.length === 0) return;
    try {
      const trimmedCode = editedRouteCode.trim();
      const trimmedDate = editedScheduledDate.trim();
      await edit.mutateAsync({
        driverUid: target.driverUid,
        routeCode: target.routeCode,
        scheduledDate: target.scheduledDate,
        stops: stops.map((stop, idx) => ({
          deliveryUid: stop.deliveryUid,
          stopSequence: idx + 1,
        })),
        ...(trimmedCode && trimmedCode !== target.routeCode ? { newRouteCode: trimmedCode } : {}),
        ...(trimmedDate && trimmedDate !== target.scheduledDate ? { newScheduledDate: trimmedDate } : {}),
      });
      onOpenChange(false);
    } catch {
      // Error banner is rendered via edit.isError.
    }
  }

  const isPlanning = plan.isPending;
  const planError = plan.isError ? getQueryErrorMessage(plan.error) : null;
  const saveError = edit.isError ? getQueryErrorMessage(edit.error) : null;

  return (
    <Dialog open={open && target != null} onOpenChange={onOpenChange}>
      <DialogContent className={DETAIL_DIALOG_CONTENT_CLASS} showCloseButton={false}>
        <DetailDialogCloseButton />
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Route className="size-5 shrink-0" aria-hidden />
            Plan &amp; edit route
          </DialogTitle>
          <DialogDescription>
            Review the Google-optimized stop order for route {target?.routeCode ?? '—'} on{' '}
            {target?.scheduledDate ?? '—'}. Use the arrows to reorder stops or adjust route details before saving.
          </DialogDescription>
        </DialogHeader>

        {target ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="edit-route-code" className="text-xs">
                Route code
              </Label>
              <Input
                id="edit-route-code"
                value={editedRouteCode}
                onChange={(e) => setEditedRouteCode(e.target.value)}
                placeholder="e.g. GP-07"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-route-date" className="text-xs">
                Scheduled date
              </Label>
              <DatePickerField
                id="edit-route-date"
                value={editedScheduledDate}
                onChange={(next) => setEditedScheduledDate(next ?? '')}
              />
            </div>
          </div>
        ) : null}

        {isPlanning ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : null}

        {!isPlanning && planError ? (
          <p className="text-destructive text-sm">{planError}</p>
        ) : null}

        {!isPlanning && !planError && stops.length === 0 ? (
          <p className="text-muted-foreground text-sm">No open stops to plan on this route.</p>
        ) : null}

        {!isPlanning && stops.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {stops.map((stop, idx) => (
              <li
                key={stop.deliveryUid}
                className="border-border bg-card flex items-start gap-3 rounded-md border px-3 py-3"
              >
                <span
                  className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold"
                  aria-label={`Stop ${idx + 1}`}
                >
                  {idx + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-medium text-sm">{stop.clientName || 'No client'}</span>
                  <span className="text-muted-foreground text-xs">
                    {stop.clientAddress || 'No address'}
                  </span>
                  {stop.latitude == null || stop.longitude == null ? (
                    <span className="text-amber-700 dark:text-amber-300 text-xs">
                      No coordinates — placed after optimized stops
                    </span>
                  ) : null}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    disabled={idx === 0}
                    onClick={() => moveStop(idx, -1)}
                    aria-label={`Move ${stop.clientName || 'stop'} up`}
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    disabled={idx === stops.length - 1}
                    onClick={() => moveStop(idx, 1)}
                    aria-label={`Move ${stop.clientName || 'stop'} down`}
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <MapPinned className="text-muted-foreground ml-1 size-4 shrink-0" aria-hidden />
                </div>
              </li>
            ))}
          </ol>
        ) : null}

        {saveError ? <p className="text-destructive text-sm">{saveError}</p> : null}

        <DialogFooter className="gap-2 sm:gap-2">
          {target ? (
            <Button
              type="button"
              variant="ghost"
              disabled={isPlanning || edit.isPending || stops.length === 0}
              onClick={() => fetchOptimized(target)}
              className="mr-auto"
              title={
                stops.length === 0
                  ? 'No open stop candidates on this route'
                  : 'Re-run Google optimization'
              }
            >
              <RefreshCw className="size-4 shrink-0" aria-hidden />
              Re-optimize
            </Button>
          ) : null}
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isPlanning || edit.isPending || stops.length === 0 || Boolean(planError)}
            onClick={() => void onSave()}
          >
            <Route className="size-4 shrink-0" aria-hidden />
            {edit.isPending ? 'Saving…' : 'Save route'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
