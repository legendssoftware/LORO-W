'use client';

import type { ComponentType, ReactNode } from 'react';
import { AlertCircle, ArrowDownRight, ArrowUpRight, RefreshCw } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { TONES, type Tone } from './tones';

export interface StatCardMiniBar {
  value: number;
  color?: string;
}

export interface StatCardMiniDonutSlice {
  label: string;
  value: number;
  color?: string;
}

export interface StatCardBadge {
  label: string;
  tone: 'good' | 'bad' | 'neutral';
}

export interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  tone?: Tone;
  hint?: ReactNode;
  /** Extra lines under the hint, used when one card shows more than one figure. */
  details?: readonly string[];
  /** Percentage change; positive renders green, negative red. */
  delta?: number | null;
  /** Status chip shown in the top-right, e.g. a margin threshold. */
  badge?: StatCardBadge | null;
  /** Optional series drawn as a small area sparkline. */
  sparkline?: readonly number[];
  /** Optional mini bar series. Used when a sparkline is a poor fit. */
  miniBars?: readonly StatCardMiniBar[];
  /** Optional mini donut, used for mix breakdowns such as payment methods. */
  miniDonut?: readonly StatCardMiniDonutSlice[];
  /** Fraction 0..1 drawn as a thin progress bar under the value. */
  progress?: number | null;
  /** Optional colour for the progress bar; defaults to the card tone. */
  progressColor?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
  dataTour?: string;
}

/** Vuexy-style KPI card: tinted icon badge, value, label, delta chip and optional sparkline. */
export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  hint,
  details,
  delta,
  badge,
  sparkline,
  miniBars,
  miniDonut,
  progress,
  progressColor,
  isLoading,
  isError,
  onRetry,
  onClick,
  ariaLabel,
  className,
  dataTour,
}: StatCardProps) {
  const { t } = useTranslation('screens');
  const palette = TONES[tone];
  const isInteractive = Boolean(onClick) && !isLoading && !isError;

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        {Icon ? (
          <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-md', palette.badge)}>
            <Icon className="size-5" aria-hidden />
          </span>
        ) : null}
        {badge && !isLoading && !isError ? (
          <span
            className={cn(
              'inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium',
              badge.tone === 'good' && 'bg-emerald-500/10 text-emerald-600',
              badge.tone === 'bad' && 'bg-destructive/10 text-destructive',
              badge.tone === 'neutral' && 'bg-muted text-muted-foreground'
            )}
          >
            {badge.label}
          </span>
        ) : delta != null && Number.isFinite(delta) && !isLoading && !isError ? (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium',
              delta >= 0 ? 'bg-emerald-500/10 text-emerald-600' : 'bg-destructive/10 text-destructive'
            )}
          >
            {delta >= 0 ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
            {Math.abs(delta).toFixed(1)}%
          </span>
        ) : null}
      </div>
      <div className="mt-3 min-w-0 space-y-1">
        <p className="truncate text-sm text-muted-foreground">{label}</p>
        {isLoading ? (
          <Skeleton className="h-7 w-24" />
        ) : isError ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <AlertCircle className="size-4 text-destructive" aria-hidden />
            {t('chrome.common.failedToLoad')}
            {onRetry ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6"
                onClick={(event) => {
                  event.stopPropagation();
                  onRetry();
                }}
                aria-label={t('actions.retry')}
              >
                <RefreshCw className="size-3.5" />
              </Button>
            ) : null}
          </div>
        ) : (
          <p className="truncate text-2xl font-semibold tracking-tight text-foreground">{value}</p>
        )}
        {hint && !isLoading && !isError ? <p className="truncate text-xs text-muted-foreground">{hint}</p> : null}
        {details && details.length > 0 && !isLoading && !isError
          ? details.map((line) => (
              <p key={line} className="truncate text-xs text-muted-foreground">
                {line}
              </p>
            ))
          : null}
      </div>
      {progress != null && !isLoading && !isError ? (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-full rounded-full transition-[width]"
            style={{
              width: `${Math.max(0, Math.min(1, progress)) * 100}%`,
              backgroundColor: progressColor ?? palette.solid,
            }}
          />
        </div>
      ) : null}
      {!isLoading && !isError ? (
        <StatCardMiniChart
          color={palette.solid}
          sparkline={sparkline}
          miniBars={miniBars}
          miniDonut={miniDonut}
        />
      ) : null}
    </>
  );

  const cardClass = cn(
    'min-w-0 gap-0 p-4 shadow-sm transition-shadow sm:gap-0 sm:p-5',
    isInteractive && 'cursor-pointer hover:shadow-md focus-within:ring-2 focus-within:ring-ring',
    className
  );

  if (isInteractive) {
    return (
      <Card className={cardClass} data-tour={dataTour}>
        <button
          type="button"
          onClick={onClick}
          aria-label={ariaLabel ?? label}
          className="flex h-full flex-col text-left focus-visible:outline-none"
        >
          {body}
        </button>
      </Card>
    );
  }

  return (
    <Card className={cardClass} data-tour={dataTour}>
      {body}
    </Card>
  );
}

const DONUT_FALLBACKS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const;

/** Pads a short series so the mini chart still draws a line. */
export function padMiniSeries(values: readonly number[] | undefined): number[] {
  if (!values || values.length === 0) return [0, 0];
  if (values.length === 1) return [values[0] ?? 0, values[0] ?? 0];
  return [...values];
}

function StatCardMiniChart({
  color,
  sparkline,
  miniBars,
  miniDonut,
}: {
  color: string;
  sparkline?: readonly number[];
  miniBars?: readonly StatCardMiniBar[];
  miniDonut?: readonly StatCardMiniDonutSlice[];
}) {
  const donut = (miniDonut ?? []).filter((slice) => slice.value > 0);
  if (donut.length > 0) {
    return (
      <div className="mt-2 h-12" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={donut}
              dataKey="value"
              nameKey="label"
              innerRadius={12}
              outerRadius={22}
              paddingAngle={2}
              isAnimationActive={false}
            >
              {donut.map((slice, index) => (
                <Cell
                  key={slice.label}
                  fill={slice.color ?? DONUT_FALLBACKS[index % DONUT_FALLBACKS.length]}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (miniBars && miniBars.length > 0) {
    return (
      <div className="-mx-1 mt-2 h-10" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={miniBars.map((bar, i) => ({ i, v: bar.value, color: bar.color }))} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
            <Bar dataKey="v" radius={[2, 2, 0, 0]} isAnimationActive={false}>
              {miniBars.map((bar, index) => (
                <Cell key={index} fill={bar.color ?? color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  const series = padMiniSeries(sparkline);
  return (
    <div className="-mx-1 mt-2 h-10" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series.map((v, i) => ({ i, v }))} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            fill={color}
            fillOpacity={0.12}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Responsive grid for a row of `StatCard`s. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid gap-4 sm:grid-cols-2 xl:grid-cols-4', className)}>{children}</div>;
}
