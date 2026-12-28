'use client';

import { memo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import type { AssistantChart as AssistantChartData } from '@/api/types/assistant';

const PALETTE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

function formatCompact(value: number, unit?: string): string {
  const compact = new Intl.NumberFormat('en-ZA', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  if (!unit) return compact;
  return unit === 'R' ? `R${compact}` : `${compact}${unit}`;
}

function ChartBody({ chart }: { chart: AssistantChartData }) {
  const data = chart.points.map((point, index) => ({
    label: point.label,
    value: point.value,
    fill: PALETTE[index % PALETTE.length],
  }));
  const config = { value: { label: chart.title, color: 'var(--chart-1)' } } satisfies ChartConfig;

  switch (chart.kind) {
    case 'radial':
      return (
        <ChartContainer config={config} className="mx-auto aspect-square max-h-[220px]">
          <RadialBarChart data={data} innerRadius={30} outerRadius={100} startAngle={90} endAngle={-270}>
            <PolarAngleAxis type="number" domain={[0, 'dataMax']} tick={false} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent nameKey="label" hideLabel />} />
            <RadialBar dataKey="value" background cornerRadius={6} />
          </RadialBarChart>
        </ChartContainer>
      );
    case 'line':
      return (
        <ChartContainer config={config} className="aspect-video w-full">
          <LineChart data={data} margin={{ left: 4, right: 8, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={6} minTickGap={16} />
            <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => formatCompact(v, chart.unit)} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={2} dot={false} />
          </LineChart>
        </ChartContainer>
      );
    case 'bar':
      return (
        <ChartContainer config={config} className="aspect-video w-full">
          <BarChart data={data} layout="vertical" margin={{ left: 4, right: 12 }}>
            <CartesianGrid horizontal={false} />
            <YAxis dataKey="label" type="category" tickLine={false} axisLine={false} width={96} />
            <XAxis type="number" hide />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="value" fill="var(--color-value)" radius={4} />
          </BarChart>
        </ChartContainer>
      );
    default: {
      const _exhaustive: never = chart.kind;
      return _exhaustive;
    }
  }
}

/** Renders an assistant chart with the shadcn chart primitives (bar, line or radial). */
export const AssistantChart = memo(function AssistantChart({ chart }: { chart: AssistantChartData }) {
  return (
    <figure className="flex flex-col gap-2 rounded-lg border bg-card p-3">
      <figcaption className="text-xs font-medium text-muted-foreground">{chart.title}</figcaption>
      <ChartBody chart={chart} />
    </figure>
  );
});
