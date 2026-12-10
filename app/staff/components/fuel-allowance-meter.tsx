'use client';

import {
  ReportProgressBar,
  type ReportProgressTone,
} from '@/app/staff/components/report-progress-bar';
import type { FuelAllowanceBalance, FuelPayDecision } from '@/api/endpoints/fuel-allowance';
import { cn } from '@/lib/utils';

/** Rand amount for the staff card and the settings readout. */
export function formatFuelZar(value: number): string {
  return `R${value.toLocaleString('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKm(value: number): string {
  return `${value.toLocaleString('en-ZA', { maximumFractionDigits: 1 })} km`;
}

function formatLitres(value: number): string {
  return `${value.toLocaleString('en-ZA', { maximumFractionDigits: 1 })} L`;
}

/**
 * Sentence for the upfront amount and any advance after the allowance.
 * Same wording as the server WhatsApp label.
 * @param decision Pay outcome from the fuel balance.
 * @param upfrontPayZar Rand to pay now. Null while the decision is hold.
 * @param advanceZar Extra rand after the allowance. Null before a pace exists.
 * @param formatAmount Existing rand formatter for the surface.
 */
export function fuelUpfrontLabel(
  decision: FuelPayDecision,
  upfrontPayZar: number | null,
  advanceZar: number | null,
  formatAmount: (value: number) => string
): string {
  const advance = advanceZar != null && advanceZar > 0 ? advanceZar : 0;
  switch (decision) {
    case 'pay-projected':
      return upfrontPayZar != null
        ? `Pay ${formatAmount(upfrontPayZar)} upfront. No advance.`
        : 'Too early to pay';
    case 'pay-full': {
      const full = upfrontPayZar != null ? ` (${formatAmount(upfrontPayZar)})` : '';
      return advance > 0
        ? `Pay the full allowance${full}. Needs ${formatAmount(advance)} after it runs out.`
        : `Pay the full allowance${full}. No advance.`;
    }
    case 'hold':
      return 'Too early to pay';
    case 'overspent':
      return advance > 0
        ? `Allowance used. Needs ${formatAmount(advance)} more.`
        : 'Allowance used. No advance.';
    default: {
      const unreachable: never = decision;
      return unreachable;
    }
  }
}

/** Bar colour from the shared warning: red for top-up or overspent, amber for a pace warning, else green. */
function fuelBarTone(balance: FuelAllowanceBalance, overspent: boolean): ReportProgressTone {
  if (overspent || balance.alertKind === 'top_up') return 'danger';
  if (balance.alertKind === 'pace_warn') return 'warning';
  return 'ok';
}

/**
 * Remaining fuel allowance under the hours bar.
 * No allowance, or no rated vehicle and nothing priced yet, is a short label instead of a progress bar.
 */
export function FuelAllowanceMeter({
  balance,
  compact = false,
}: {
  balance: FuelAllowanceBalance | null | undefined;
  compact?: boolean;
}) {
  if (!balance) return null;

  const textSize = compact ? 'text-[11px]' : 'text-xs';

  if (!balance.hasAllowance) {
    return <p className={cn('text-muted-foreground', textSize)}>No fuel allowance</p>;
  }

  if (!balance.hasRatedVehicle && balance.spentZar <= 0) {
    return <p className={cn('text-muted-foreground', textSize)}>Fuel is not deducted</p>;
  }

  const allowance = balance.allowanceZar;
  const remaining = balance.balanceZar ?? allowance;
  const overspent = remaining < 0;
  const tone = fuelBarTone(balance, overspent);
  const alarming = tone === 'danger';
  const spentPercent =
    allowance > 0 ? Math.min(100, Math.max(0, (balance.spentZar / allowance) * 100)) : 0;

  return (
    <div className="min-w-0 space-y-1">
      <p
        className={cn(
          'flex items-center justify-between gap-2 min-w-0',
          textSize,
          alarming ? 'text-red-600' : 'text-muted-foreground'
        )}
      >
        <span className="min-w-0 truncate">
          Fuel{' '}
          <strong className={alarming ? 'text-red-600' : 'text-foreground'}>
            {formatFuelZar(remaining)}
          </strong>{' '}
          left of {formatFuelZar(allowance)}
        </span>
        <span className="shrink-0 tabular-nums">
          {formatKm(balance.distanceKm)} · {formatLitres(balance.litres)}
        </span>
      </p>
      <ReportProgressBar value={spentPercent} tone={tone} />
      {balance.projectedEndZar != null ? (
        <p
          className={cn(
            textSize,
            balance.alertKind === 'pace_warn' ? 'text-amber-600' : 'text-muted-foreground'
          )}
        >
          On pace for {formatFuelZar(balance.projectedEndZar)}
        </p>
      ) : null}
      <p className={cn('text-muted-foreground', textSize)}>
        {fuelUpfrontLabel(
          balance.payDecision,
          balance.upfrontPayZar,
          balance.advanceZar,
          formatFuelZar
        )}
      </p>
      {!balance.hasRatedVehicle ? (
        <p className={cn('text-muted-foreground', textSize)}>
          No rated vehicle. New kilometres are not deducted.
        </p>
      ) : null}
    </div>
  );
}
