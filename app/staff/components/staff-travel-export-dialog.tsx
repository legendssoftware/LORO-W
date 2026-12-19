'use client';

import { useEffect, useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import { invalidateFuelBalances, useApiClient } from '@/api/hooks';
import { fetchTravelAnalysis } from '@/api/endpoints/reports-travel-analysis';
import { downloadTravelExport } from '@/api/endpoints/reports-travel-export';
import {
  fetchTravelFuelQuote,
  type TravelFuelQuote,
  type TravelFuelQuoteSource,
} from '@/api/endpoints/reports-travel-fuel-quote';
import { UtcDateRangePicker } from '@/components/filters/utc-date-range-picker';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DialogCloseButton } from '@/components/dialog-close-button';
import { FuelAllowanceReadout } from '@/app/staff/users/[ref]/settings/fuel-allowance-readout';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { formatUtcYmd, utcToday } from '@/lib/utils/overview-daily-summary';
import { buildTravelAnalysisDocument } from '@/lib/travel-analysis/build-travel-analysis-document';
import { downloadTravelAnalysisPdf } from '@/lib/travel-analysis/travel-analysis-pdf';

function typedFuelPrice(raw: string): { price?: number; invalid: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { invalid: false };
  const price = Number(trimmed);
  if (!Number.isFinite(price) || price <= 0) return { invalid: true };
  return { price, invalid: false };
}

function formatRand(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return `R ${value.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function priceSourceLabel(source: TravelFuelQuoteSource, price: number | null): string {
  switch (source) {
    case 'custom':
      return `Using ${formatRand(price)}/L (custom)`;
    case 'saved':
      return `Using ${formatRand(price)}/L (saved override)`;
    case 'country':
      return price != null ? `Using ${formatRand(price)}/L (country price)` : 'Using the country price';
    case 'mixedCountry':
      return 'Country prices differ by day';
    default: {
      const unhandled: never = source;
      return unhandled;
    }
  }
}

/**
 * Date-range dialog that downloads the reports travel Excel workbook or Analysis PDF for one staff member.
 */
export function StaffTravelExportDialog({
  open,
  onOpenChange,
  userUid,
  userRef,
  userName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userUid: number;
  /** User ref used to load the payroll-period fuel allowance readout. */
  userRef: string;
  userName: string;
}) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const [startDate, setStartDate] = useState(utcToday);
  const [endDate, setEndDate] = useState(utcToday);
  const [fuelPriceInput, setFuelPriceInput] = useState('');
  const [quote, setQuote] = useState<TravelFuelQuote | null>(null);
  const [quoteStale, setQuoteStale] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isAnalysing, setIsAnalysing] = useState(false);

  const isBusy = isExporting || isAnalysing;
  const typedPrice = typedFuelPrice(fuelPriceInput);

  useEffect(() => {
    if (!open) return;
    const today = utcToday();
    setStartDate(today);
    setEndDate(today);
    setFuelPriceInput('');
    setQuote(null);
    setQuoteStale(false);
    setIsExporting(false);
    setIsAnalysing(false);
    void invalidateFuelBalances(queryClient);
  }, [open, queryClient]);

  useEffect(() => {
    if (!open || typedPrice.invalid) return;
    let cancelled = false;
    setQuoteStale(true);
    const handle = setTimeout(() => {
      void fetchTravelFuelQuote(client, {
        from: formatUtcYmd(startDate),
        to: formatUtcYmd(endDate),
        userUid,
        ...(typedPrice.price != null ? { fuelPricePerLitreZar: typedPrice.price } : {}),
        skipErrorToast: true,
      })
        .then((next) => {
          if (cancelled) return;
          setQuote(next);
          setQuoteStale(false);
        })
        .catch(() => {
          if (!cancelled) setQuoteStale(true);
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [open, client, startDate, endDate, userUid, typedPrice.invalid, typedPrice.price]);

  /**
   * Downloads the travel workbook (including the Claims sheet) scoped to this user and the selected UTC range.
   */
  async function handleExport() {
    if (isBusy || typedPrice.invalid) return;
    setIsExporting(true);
    try {
      await downloadTravelExport(client, {
        from: formatUtcYmd(startDate),
        to: formatUtcYmd(endDate),
        userUid,
        ...(typedPrice.price != null ? { fuelPricePerLitreZar: typedPrice.price } : {}),
        skipErrorToast: true,
      });
      toast.success('Travel report downloaded');
      onOpenChange(false);
    } catch (error) {
      toast.error(getQueryErrorMessage(error, 'Could not download the travel report'));
    } finally {
      setIsExporting(false);
    }
  }

  /**
   * Downloads a visualiser-style A4 PDF briefing of day-by-day trips, areas, patterns, and fuel.
   */
  async function handleAnalysis() {
    if (isBusy || typedPrice.invalid) return;
    setIsAnalysing(true);
    try {
      const payload = await fetchTravelAnalysis(client, {
        from: formatUtcYmd(startDate),
        to: formatUtcYmd(endDate),
        userUid,
        ...(typedPrice.price != null ? { fuelPricePerLitreZar: typedPrice.price } : {}),
        skipErrorToast: true,
      });
      const document = buildTravelAnalysisDocument(payload, userName);
      downloadTravelAnalysisPdf(document);
      toast.success('Travel analysis downloaded');
      onOpenChange(false);
    } catch (error) {
      toast.error(getQueryErrorMessage(error, 'Could not export travel analysis'));
    } finally {
      setIsAnalysing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90vh] w-[90vw] max-w-[90vw] flex-col p-4 pt-12 pr-14 md:w-full md:max-w-xl md:p-6"
      >
        <div className="absolute top-4 right-4 z-10">
          <DialogCloseButton />
        </div>
        <DialogHeader>
          <DialogTitle>Fuel — {userName}</DialogTitle>
          <DialogDescription>
            Day-by-day fuel for the pay period. Pick a date range beside the buttons to download the travel report or analysis PDF.
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto min-h-0 flex-1 pt-2">
          <FuelAllowanceReadout userRef={userRef} size="tall" />
          <div className="mt-4 space-y-2 rounded-md border border-border/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="travel-fuel-price" className="text-xs">
                Download fuel price (R/L)
              </Label>
              <Input
                id="travel-fuel-price"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={fuelPriceInput}
                disabled={isBusy}
                className="h-8 w-32 text-xs"
                placeholder={
                  quote?.savedPricePerLitreZar != null
                    ? String(quote.savedPricePerLitreZar)
                    : 'Country price'
                }
                onChange={(event) => setFuelPriceInput(event.target.value)}
              />
            </div>
            {typedPrice.invalid ? (
              <p className="text-xs text-destructive">Enter a price greater than 0, or leave the field blank.</p>
            ) : null}
            {quote ? (
              <p
                className={cn(
                  'text-xs text-muted-foreground tabular-nums',
                  quoteStale && 'opacity-60'
                )}
                aria-live="polite"
              >
                Selected range: <strong className="text-foreground">{formatRand(quote.costZar)}</strong> ·{' '}
                {quote.billableKm.toLocaleString('en-ZA', { maximumFractionDigits: 1 })} km ·{' '}
                {quote.litres.toLocaleString('en-ZA', { maximumFractionDigits: 2 })} L ·{' '}
                {priceSourceLabel(quote.priceSource, quote.pricePerLitreZar)}
                {quoteStale ? ' · Updating…' : ''}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Calculating fuel…</p>
            )}
          </div>
        </div>
        <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-stretch">
          <UtcDateRangePicker
            startDate={startDate}
            endDate={endDate}
            onRangeChange={({ start, end }) => {
              setStartDate(start);
              setEndDate(end);
            }}
            onReset={() => {
              const today = utcToday();
              setStartDate(today);
              setEndDate(today);
            }}
            showAllTime={false}
            defaultPreset="today"
            triggerClassName="h-9 min-w-0 flex-1 sm:min-w-0"
            disabled={isBusy}
          />
          <Button
            type="button"
            className="sm:flex-1"
            disabled={isBusy || typedPrice.invalid}
            onClick={() => void handleExport()}
            aria-label={isExporting ? 'Exporting…' : 'Travel report'}
          >
            {isExporting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Download className="size-4" aria-hidden />
            )}
            Travel report
          </Button>
          <Button
            type="button"
            variant="outline"
            className="sm:flex-1"
            disabled={isBusy || typedPrice.invalid}
            onClick={() => void handleAnalysis()}
            aria-label={isAnalysing ? 'Building analysis…' : 'Analysis'}
          >
            {isAnalysing ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <FileText className="size-4" aria-hidden />
            )}
            Analysis
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
