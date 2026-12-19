'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRightLeft,
  ExternalLink,
  FileText,
  PackageCheck,
  RefreshCw,
  Route,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  canCancelDelivery,
  canDeleteDelivery,
  canReactivateDelivery,
  useDeleteDeliveryMutation,
  useDeliveries,
  useDelivery,
  useDeliveryPdfMutation,
  useMarkNavIntelReadOnOpen,
  useReactivateDeliveryMutation,
  useSessionSync,
  useTokenReady,
} from '@/api/hooks';
import { canDispatchDeliveries } from '@/lib/access';
import type { DeliverySummary } from '@/api/types/epod';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/loading-spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { cn } from '@/lib/utils';
import {
  CancelDeliveryDialog,
  type CancelDeliveryTarget,
} from '@/app/deliveries/cancel-delivery-form';
import { InvoiceItemsDialog } from '@/app/deliveries/invoice-items-dialog';
import { ReassignInvoiceDialog } from '@/app/deliveries/reassign-invoice-dialog';
import {
  MarkLoadedDialog,
  type MarkLoadedRouteTarget,
} from '@/app/deliveries/mark-loaded-dialog';
import {
  PlanRouteDialog,
  type PlanRouteTarget,
} from '@/app/deliveries/plan-route-dialog';
import {
  deliveryStatusClassName,
  formatCancellationReason,
  formatCoordinates,
  formatDeliveryException,
  formatDeliveryStatus,
  formatDeliveryTimestamp,
  formatDeliveryType,
  formatWeightKg,
  loadedReadyButtonClassName,
  markLoadedButtonClassName,
  routePlannedButtonClassName,
} from '@/app/deliveries/format';
import { useTranslation } from 'react-i18next';

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

export function DeliveryDetailContent({
  uid,
  onClose,
  onRequestCancel,
}: {
  uid: number;
  /** When set, Back and a successful cancel close the host dialog instead of leaving the page. */
  onClose?: () => void;
  /** When set, clicking Cancel delivery closes the detail modal and opens the host's focused cancel modal. */
  onRequestCancel?: (target: CancelDeliveryTarget) => void;
}) {
  const { t, i18n } = useTranslation('screens');
  const activeLocale = i18n.resolvedLanguage ?? i18n.language ?? 'en';
  const router = useRouter();
  const embedded = onClose != null;
  const query = useDelivery(uid);
  const { isTokenReady } = useTokenReady();
  useMarkNavIntelReadOnOpen('deliveries', uid, {
    enabled: isTokenReady && Number.isFinite(uid) && uid > 0,
  });
  const { backendUserData } = useSessionSync();
  const canDispatch = canDispatchDeliveries(backendUserData);
  const pdf = useDeliveryPdfMutation(uid);
  const reactivate = useReactivateDeliveryMutation();
  const deleteDeliveryMutation = useDeleteDeliveryMutation();
  const [markLoadedTarget, setMarkLoadedTarget] = useState<MarkLoadedRouteTarget | null>(null);
  const [planRouteTarget, setPlanRouteTarget] = useState<PlanRouteTarget | null>(null);
  const [localCancelTarget, setLocalCancelTarget] = useState<CancelDeliveryTarget | null>(null);
  const [selectedInvoiceUid, setSelectedInvoiceUid] = useState<number | null>(null);
  const [reassignTarget, setReassignTarget] = useState<DeliverySummary | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const delivery = query.data;
  const pdfAutoFetchedRef = useRef<number | null>(null);
  const dayList = useDeliveries(
    delivery?.scheduledDate ? { date: delivery.scheduledDate } : {},
    isTokenReady && Boolean(delivery?.scheduledDate),
  );

  const routeInvoices = useMemo<DeliverySummary[]>(() => {
    if (!delivery) return [];
    const list = dayList.data?.deliveries ?? [];
    const matched = list.filter(
      (row) =>
        row.driverUid === delivery.driverUid &&
        row.routeCode === delivery.routeCode &&
        row.scheduledDate === delivery.scheduledDate,
    );
    const source = matched.length > 0 ? matched : [delivery];
    return source.slice().sort((a, b) => {
      const seqA = a.stopSequence ?? Number.MAX_SAFE_INTEGER;
      const seqB = b.stopSequence ?? Number.MAX_SAFE_INTEGER;
      if (seqA !== seqB) return seqA - seqB;
      return a.uid - b.uid;
    });
  }, [dayList.data?.deliveries, delivery]);

  const openRouteInvoices = useMemo(
    () => routeInvoices.filter((inv) => canCancelDelivery(inv.status)),
    [routeInvoices],
  );

  // Auto-prepare the signed ePOD PDF when viewing a recorded delivery so it renders inline immediately.
  useEffect(() => {
    if (
      delivery?.status === 'recorded' &&
      !delivery.pdfUrl &&
      !pdf.data?.url &&
      !pdf.isPending &&
      pdfAutoFetchedRef.current !== delivery.uid
    ) {
      pdfAutoFetchedRef.current = delivery.uid;
      void pdf.mutateAsync().catch(() => {
        // Error banner is rendered via pdf.isError.
      });
    }
  }, [delivery?.uid, delivery?.status, delivery?.pdfUrl, pdf]);

  if (query.isLoading) {
    return (
      <div className={embedded ? undefined : 'p-6'}>
        <LoadingSpinner />
      </div>
    );
  }

  if (query.isError || !delivery) {
    return (
      <p className={embedded ? 'text-destructive text-sm' : 'text-destructive p-6 text-sm'}>
        {getQueryErrorMessage(query.error)}
      </p>
    );
  }

  // Narrowed alias so nested handlers keep a definite DeliverySummary type.
  const detail = delivery;

  const showCancel = canDispatch && openRouteInvoices.length > 0;
  const showCancelledActions = canDispatch && canDeleteDelivery(detail.status);
  const showReady =
    canDispatch &&
    (delivery.status === 'assigned' || delivery.status === 'in_progress') &&
    delivery.routeCode.trim().length > 0 &&
    delivery.driverUid > 0 &&
    delivery.scheduledDate.trim().length > 0;
  const showPlanRoute = showReady;
  const pdfUrl = delivery.pdfUrl ?? pdf.data?.url ?? null;
  const grvDocumentUrl =
    delivery.media?.find((row) => row.kind === 'document')?.url?.trim() || null;
  const checklistDeliveries: DeliverySummary[] = dayList.data?.deliveries?.length
    ? dayList.data.deliveries
    : [delivery];
  const actionBusy = reactivate.isPending || deleteDeliveryMutation.isPending;

  function triggerCancel(target: CancelDeliveryTarget) {
    if (onRequestCancel) {
      onRequestCancel(target);
      return;
    }
    setLocalCancelTarget(target);
  }

  function triggerCancelRoute() {
    triggerCancel({
      uid: detail.uid,
      deliveryNumber: detail.deliveryNumber,
      invoiceNumber: detail.invoiceNumber || detail.orderNumber,
      route: {
        driverUid: detail.driverUid,
        routeCode: detail.routeCode,
        scheduledDate: detail.scheduledDate,
        openCount: openRouteInvoices.length,
      },
    });
  }

  async function handleReactivate(targetUid: number) {
    setActionError(null);
    try {
      await reactivate.mutateAsync(targetUid);
    } catch (error) {
      setActionError(getQueryErrorMessage(error));
    }
  }

  async function handleDelete(targetUid: number) {
    setActionError(null);
    try {
      await deleteDeliveryMutation.mutateAsync(targetUid);
      if (targetUid === detail.uid) {
        if (onClose) {
          onClose();
          return;
        }
        router.push('/deliveries');
      }
    } catch (error) {
      setActionError(getQueryErrorMessage(error));
    }
  }

  return (
    <div className={embedded ? 'flex flex-col gap-6' : 'flex flex-col gap-6 p-4 md:p-6'}>
      {canDispatch && !onRequestCancel ? (
        <CancelDeliveryDialog
          target={localCancelTarget}
          open={localCancelTarget != null}
          onOpenChange={(open) => {
            if (!open) setLocalCancelTarget(null);
          }}
          onCancelled={() => {
            if (onClose) {
              onClose();
              return;
            }
            router.push('/deliveries');
          }}
        />
      ) : null}
      <InvoiceItemsDialog
        deliveryUid={selectedInvoiceUid}
        open={selectedInvoiceUid != null}
        onOpenChange={(open) => {
          if (!open) setSelectedInvoiceUid(null);
        }}
      />
      {canDispatch ? (
        <ReassignInvoiceDialog
          delivery={reassignTarget}
          open={reassignTarget != null}
          onOpenChange={(open) => {
            if (!open) setReassignTarget(null);
          }}
        />
      ) : null}
      {canDispatch ? (
        <MarkLoadedDialog
          open={markLoadedTarget != null}
          onOpenChange={(open) => {
            if (!open) setMarkLoadedTarget(null);
          }}
          target={markLoadedTarget}
          deliveries={checklistDeliveries}
        />
      ) : null}
      {canDispatch ? (
        <PlanRouteDialog
          open={planRouteTarget != null}
          onOpenChange={(open) => {
            if (!open) setPlanRouteTarget(null);
          }}
          target={planRouteTarget}
        />
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{delivery.deliveryNumber}</h1>
          <p className="text-muted-foreground text-sm">
            {delivery.clientName || t('deliveries.noClient')}
            {delivery.routeCode ? ` · ${t('deliveries.routeLabel', { code: delivery.routeCode })}` : ''}
            {` · ${delivery.scheduledDate}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className={deliveryStatusClassName(delivery.status)}>
            {formatDeliveryStatus(delivery.status, t)}
          </Badge>
          {delivery.routeReady ? (
            <Button
              type="button"
              variant="outline"
              className={cn(loadedReadyButtonClassName)}
              disabled
              aria-label={t('deliveries.loaded')}
            >
              <PackageCheck className="size-4 shrink-0" aria-hidden />
              {t('deliveries.loaded')}
            </Button>
          ) : showReady ? (
            <Button
              type="button"
              variant="outline"
              className={cn(markLoadedButtonClassName)}
              aria-label={t('deliveries.markAsLoaded')}
              onClick={() =>
                setMarkLoadedTarget({
                  driverUid: delivery.driverUid,
                  routeCode: delivery.routeCode,
                  scheduledDate: delivery.scheduledDate,
                })
              }
            >
              <PackageCheck className="size-4 shrink-0" aria-hidden />
              {t('deliveries.markAsLoaded')}
            </Button>
          ) : null}
          {showPlanRoute ? (
            <Button
              type="button"
              variant="outline"
              className={cn(
                delivery.routePlanned ? routePlannedButtonClassName : markLoadedButtonClassName,
              )}
              aria-label={
                delivery.routePlanned
                  ? t('deliveries.routePlanned')
                  : t('deliveries.planRoute')
              }
              onClick={() =>
                setPlanRouteTarget({
                  driverUid: delivery.driverUid,
                  routeCode: delivery.routeCode,
                  scheduledDate: delivery.scheduledDate,
                })
              }
            >
              <Route className="size-4 shrink-0" aria-hidden />
              {delivery.routePlanned ? t('deliveries.routePlanned') : t('deliveries.planRoute')}
            </Button>
          ) : null}
          {showCancelledActions ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="h-9 gap-1.5"
                disabled={actionBusy}
                aria-label={t('deliveries.reactivate')}
                onClick={() => void handleReactivate(delivery.uid)}
              >
                <RefreshCw className="size-4 shrink-0" aria-hidden />
                {t('deliveries.reactivate')}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 gap-1.5 text-destructive hover:text-destructive"
                disabled={actionBusy}
                aria-label={t('deliveries.deleteDelivery')}
                onClick={() => void handleDelete(delivery.uid)}
              >
                <Trash2 className="size-4 shrink-0" aria-hidden />
                {t('deliveries.deleteDelivery')}
              </Button>
            </>
          ) : null}
          {onClose ? (
            <Button type="button" variant="outline" onClick={onClose}>
              {t('actions.back')}
            </Button>
          ) : (
            <Button variant="outline" asChild>
              <Link href="/deliveries">{t('actions.back')}</Link>
            </Button>
          )}
        </div>
      </div>
      {actionError ? <p className="text-destructive text-sm">{actionError}</p> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('deliveries.stopSection')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <DetailRow label={t('deliveries.fields.address')} value={delivery.clientAddress || '—'} />
            <DetailRow label={t('deliveries.fields.contact')} value={delivery.contactName || '—'} />
            <DetailRow label={t('deliveries.fields.phone')} value={delivery.contactPhone || '—'} />
            <DetailRow label={t('deliveries.fields.invoiceNo')} value={delivery.invoiceNumber || '—'} />
            <DetailRow label={t('deliveries.fields.order')} value={delivery.orderNumber || (delivery.orderUid != null ? `#${delivery.orderUid}` : '—')} />
            <DetailRow
              label={t('deliveries.fields.truck')}
              value={
                delivery.truckRegistration?.trim() ||
                (delivery.vehicleAssetUid != null ? t('deliveries.assetFallback', { uid: delivery.vehicleAssetUid }) : '—')
              }
            />
            <DetailRow
              label={t('deliveries.fields.fuelWhenLeft')}
              value={
                delivery.departureFuelLitres != null
                  ? `${delivery.departureFuelLitres} L`
                  : '—'
              }
            />
            <DetailRow label={t('deliveries.fields.driver')} value={delivery.driverName?.trim() || '—'} />
            <DetailRow label={t('deliveries.fields.deliveryType')} value={formatDeliveryType(delivery.deliveryKind, t)} />
            <DetailRow label={t('deliveries.fields.invoiceWeight')} value={formatWeightKg(delivery.totalWeightKg, activeLocale)} />
            <DetailRow label={t('deliveries.fields.glCode')} value={delivery.glCode?.trim() || '—'} />
            <DetailRow label={t('deliveries.fields.clientLocation')} value={formatCoordinates(delivery.latitude, delivery.longitude)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('deliveries.proofSection')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <DetailRow
              label={t('deliveries.fields.loaded')}
              value={
                delivery.routeReady
                  ? delivery.routeReadyAt
                    ? t('deliveries.loadedAt', { time: formatDeliveryTimestamp(delivery.routeReadyAt, activeLocale) })
                    : t('deliveries.loadedDispatchReady')
                  : delivery.status === 'cancelled'
                    ? t('deliveries.loadingCancelled')
                    : t('deliveries.notLoaded')
              }
            />
            <DetailRow
              label={t('deliveries.fields.creditNotePassed')}
              value={delivery.creditNotePassed ? t('actions.yes') : t('actions.no')}
            />
            <DetailRow
              label={t('deliveries.fields.grvDone')}
              value={
                delivery.grvDone && grvDocumentUrl ? (
                  <a
                    href={grvDocumentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-violet-600 underline-offset-2 hover:underline"
                  >
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                    {t('deliveries.viewGrv')}
                    {delivery.ibtGrvNumber?.trim()
                      ? ` · ${delivery.ibtGrvNumber.trim()}`
                      : ''}
                  </a>
                ) : delivery.grvDone ? (
                  delivery.ibtGrvNumber?.trim()
                    ? `${t('actions.yes')} · ${delivery.ibtGrvNumber.trim()}`
                    : t('actions.yes')
                ) : (
                  t('actions.no')
                )
              }
            />
            <DetailRow
              label={t('deliveries.fields.driverPickup')}
              value={delivery.routePickupAcknowledged ? t('deliveries.signed') : t('deliveries.notSigned')}
            />
            <DetailRow
              label={t('deliveries.fields.deliverySignatures')}
              value={
                delivery.steps.signed
                  ? t('deliveries.clientAndDriverSigned')
                  : delivery.steps.clientSigned || delivery.steps.driverSigned
                    ? t('deliveries.partial')
                    : '—'
              }
            />
            <DetailRow label={t('deliveries.fields.exception')} value={formatDeliveryException(delivery.exception, t)} />
            <DetailRow label={t('deliveries.fields.packaging')} value={delivery.packagingCondition || '—'} />
            <DetailRow label={t('deliveries.fields.receiver')} value={delivery.receiverName || '—'} />
            <DetailRow label={t('deliveries.fields.company')} value={delivery.receiverCompany || '—'} />
            <DetailRow label={t('deliveries.fields.position')} value={delivery.receiverPosition || '—'} />
            <DetailRow label={t('deliveries.fields.arrived')} value={formatDeliveryTimestamp(delivery.arrivalAt, activeLocale)} />
            <DetailRow label={t('deliveries.fields.arrivalGps')} value={formatCoordinates(delivery.arrivalLat, delivery.arrivalLng)} />
            <DetailRow label={t('deliveries.fields.submitted')} value={formatDeliveryTimestamp(delivery.submittedAt, activeLocale)} />
            <DetailRow label={t('deliveries.fields.submitGps')} value={formatCoordinates(delivery.submitLat, delivery.submitLng)} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('deliveries.ratingSection')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {delivery.ratingScore == null ? (
            <p className="text-muted-foreground text-sm">{t('deliveries.notRatedYet')}</p>
          ) : (
            <>
              <DetailRow label={t('deliveries.fields.score')} value={`${delivery.ratingScore} / 5`} />
              <DetailRow label={t('deliveries.fields.comment')} value={delivery.ratingComment?.trim() || '—'} />
              <DetailRow label={t('deliveries.fields.rated')} value={formatDeliveryTimestamp(delivery.ratedAt, activeLocale)} />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">
              {t('deliveries.invoicesTitle', { count: routeInvoices.length })}
            </CardTitle>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {t('deliveries.clickInvoiceToView')}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {routeInvoices.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t('deliveries.noInvoicesLinked')}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('tables.invoice')}</TableHead>
                  <TableHead>{t('tables.client')}</TableHead>
                  <TableHead>{t('deliveries.stopHeader')}</TableHead>
                  <TableHead>{t('tables.status')}</TableHead>
                  <TableHead className="text-right">{t('deliveries.weight')}</TableHead>
                  {canDispatch ? <TableHead className="text-right">{t('deliveries.actionsHeader')}</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {routeInvoices.map((inv) => {
                  const invLabel = inv.invoiceNumber || inv.orderNumber || inv.deliveryNumber;
                  const canEditInvoice = canDispatch && canCancelDelivery(inv.status);
                  const canRestoreInvoice = canDispatch && canReactivateDelivery(inv.status);
                  return (
                    <TableRow
                      key={inv.uid}
                      tabIndex={0}
                      className="cursor-pointer"
                      aria-label={invLabel}
                      onClick={() => setSelectedInvoiceUid(inv.uid)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedInvoiceUid(inv.uid);
                        }
                      }}
                    >
                      <TableCell>
                        <span className="flex items-center gap-2 font-medium">
                          <FileText className="size-3.5 shrink-0 text-violet-500" aria-hidden />
                          {invLabel}
                        </span>
                        <span className="text-muted-foreground block text-xs">
                          {inv.deliveryNumber}
                        </span>
                      </TableCell>
                      <TableCell>{inv.clientName || '—'}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {inv.stopSequence != null ? t('deliveries.stopNumber', { number: inv.stopSequence }) : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={deliveryStatusClassName(inv.status)}>
                          {formatDeliveryStatus(inv.status, t)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground whitespace-nowrap">
                        {formatWeightKg(inv.totalWeightKg, activeLocale)}
                      </TableCell>
                      {canDispatch ? (
                        <TableCell
                          className="text-right"
                          onClick={(event) => event.stopPropagation()}
                        >
                          {canEditInvoice ? (
                            <div className="flex justify-end gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 px-2 text-xs"
                                onClick={() => setReassignTarget(inv)}
                              >
                                <ArrowRightLeft className="size-3.5" aria-hidden />
                                {t('deliveries.reassign')}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 px-2 text-xs text-destructive hover:text-destructive"
                                onClick={() =>
                                  triggerCancel({
                                    uid: inv.uid,
                                    deliveryNumber: inv.deliveryNumber,
                                    invoiceNumber: inv.invoiceNumber || inv.orderNumber,
                                  })
                                }
                              >
                                <XCircle className="size-3.5" aria-hidden />
                                {t('deliveries.remove')}
                              </Button>
                            </div>
                          ) : canRestoreInvoice ? (
                            <div className="flex justify-end gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 px-2 text-xs"
                                disabled={actionBusy}
                                onClick={() => void handleReactivate(inv.uid)}
                              >
                                <RefreshCw className="size-3.5" aria-hidden />
                                {t('deliveries.reactivate')}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 px-2 text-xs text-destructive hover:text-destructive"
                                disabled={actionBusy}
                                onClick={() => void handleDelete(inv.uid)}
                              >
                                <Trash2 className="size-3.5" aria-hidden />
                                {t('deliveries.deleteDelivery')}
                              </Button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {delivery.status === 'recorded' ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">{t('deliveries.proofOfDelivery')}</CardTitle>
            {pdfUrl ? (
              <Button asChild size="sm" variant="outline">
                <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-3.5" />
                  {t('deliveries.openInNewTab')}
                </a>
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {pdfUrl ? (
              <div className="flex flex-col gap-2">
                <p className="text-muted-foreground text-xs">
                  {delivery.deliveryNumber}.pdf
                  {delivery.receiverName
                    ? ` · ${t('deliveries.signedBy', { name: `${delivery.receiverName}${delivery.receiverCompany ? `, ${delivery.receiverCompany}` : ''}` })}`
                    : ''}
                </p>
                <iframe
                  title={`${delivery.deliveryNumber}.pdf`}
                  src={`${pdfUrl}#toolbar=1&navpanes=0`}
                  className="border-border h-[60vh] w-full rounded-md border bg-white"
                />
              </div>
            ) : pdf.isPending ? (
              <div className="border-border flex h-48 items-center justify-center rounded-md border">
                <LoadingSpinner />
              </div>
            ) : (
              <div className="flex flex-col items-start gap-3">
                {pdf.isError ? (
                  <p className="text-destructive text-sm">{getQueryErrorMessage(pdf.error)}</p>
                ) : null}
                <Button
                  type="button"
                  className="bg-violet-600 text-white hover:bg-violet-700"
                  disabled={pdf.isPending}
                  onClick={() => void pdf.mutateAsync()}
                  aria-label={t('deliveries.loadEpodPdf')}
                >
                  <FileText className="size-4" />
                  {t('deliveries.loadEpodPdf')}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {delivery.status === 'cancelled' && delivery.cancellationReason ? (
        <p className="text-destructive text-sm">
          {t('deliveries.cancelledReason', { reason: formatCancellationReason(delivery.cancellationReason, t) })}
          {delivery.cancellationNote ? ` — ${delivery.cancellationNote}` : ''}
        </p>
      ) : null}

      {showCancel ? (
        <Button
          type="button"
          variant="destructive"
          className="bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:text-white dark:hover:bg-red-700"
          onClick={triggerCancelRoute}
          aria-label={
            openRouteInvoices.length > 1
              ? t('deliveries.cancelAllDeliveries', { count: openRouteInvoices.length })
              : t('deliveries.cancelDelivery')
          }
        >
          {openRouteInvoices.length > 1
            ? t('deliveries.cancelAllDeliveries', { count: openRouteInvoices.length })
            : t('deliveries.cancelDelivery')}
        </Button>
      ) : null}
    </div>
  );
}
