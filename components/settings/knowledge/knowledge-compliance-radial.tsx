'use client';

import { Label, PolarRadiusAxis, RadialBar, RadialBarChart } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';

const chartConfig = {
  acknowledged: { label: 'Acknowledged', color: 'hsl(142 71% 45%)' },
  pending: { label: 'Pending', color: 'hsl(330 81% 60%)' },
} satisfies ChartConfig;

/** Half-ring shadcn radial chart of acknowledged vs pending staff for one policy. */
export function KnowledgeComplianceRadial({ acknowledged, pending }: { acknowledged: number; pending: number }) {
  const total = acknowledged + pending;
  const percent = total > 0 ? Math.round((acknowledged / total) * 100) : 0;
  const chartData = [{ name: 'compliance', acknowledged, pending }];

  return (
    <ChartContainer config={chartConfig} className="mx-auto aspect-square w-full max-w-[160px]">
      <RadialBarChart data={chartData} startAngle={180} endAngle={0} innerRadius={52} outerRadius={78}>
        <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
        <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
          <Label
            content={({ viewBox }) => {
              if (!viewBox || !('cx' in viewBox) || !('cy' in viewBox)) return null;
              return (
                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                  <tspan x={viewBox.cx} y={(viewBox.cy || 0) - 10} className="fill-foreground text-xl font-bold">
                    {percent}%
                  </tspan>
                  <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 8} className="fill-muted-foreground text-xs">
                    {acknowledged}/{total}
                  </tspan>
                </text>
              );
            }}
          />
        </PolarRadiusAxis>
        <RadialBar
          dataKey="acknowledged"
          stackId="a"
          cornerRadius={4}
          fill="var(--color-acknowledged)"
          className="stroke-transparent stroke-2"
        />
        <RadialBar
          dataKey="pending"
          stackId="a"
          cornerRadius={4}
          fill="var(--color-pending)"
          className="stroke-transparent stroke-2"
        />
      </RadialBarChart>
    </ChartContainer>
  );
}
