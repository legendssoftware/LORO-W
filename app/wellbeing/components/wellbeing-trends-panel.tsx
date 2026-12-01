'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { PulseTrendsResponse } from '@/api/types/pulse';

interface WellbeingTrendsPanelProps {
  data?: PulseTrendsResponse;
  isLoading: boolean;
}

export function WellbeingTrendsPanel({ data, isLoading }: WellbeingTrendsPanelProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          No mood trend data available for this window.
        </CardContent>
      </Card>
    );
  }

  const topContributors = data.contributors.slice(0, 8).map((row) => ({
    ...row,
    label: row.contributor.replace(/_/g, ' '),
  }));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Morning vs Evening Mood Trend</CardTitle>
          <CardDescription>
            Daily average wellbeing scores ({data.from} to {data.to})
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.series.length === 0 ? (
            <p className="text-sm text-muted-foreground">No check-ins recorded in this window.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.series} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="morningScore"
                    name="Morning"
                    stroke="hsl(var(--chart-1))"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="eveningScore"
                    name="Evening"
                    stroke="hsl(var(--chart-2))"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Why Mood Is Moving</CardTitle>
            <CardDescription>
              Root-cause drivers ({data.source === 'gemini' ? 'AI synthesis' : 'Rule-based summary'})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.why.map((item, idx) => (
              <div key={`${item.title}-${idx}`} className="rounded-lg border p-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{item.title}</span>
                  <Badge
                    variant={
                      item.severity === 'action'
                        ? 'destructive'
                        : item.severity === 'attention'
                          ? 'secondary'
                          : 'outline'
                    }
                  >
                    {item.severity}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
            ))}
            <p className="pt-1 text-[11px] text-muted-foreground">{data.disclaimer}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Mood Contributors</CardTitle>
            <CardDescription>Most frequent tags &amp; average mood score when cited</CardDescription>
          </CardHeader>
          <CardContent>
            {topContributors.length === 0 ? (
              <p className="text-sm text-muted-foreground">No contributors recorded yet.</p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topContributors} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="label" type="category" width={110} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Mentions" fill="hsl(var(--chart-3))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Day-of-Week Mood Pattern</CardTitle>
          <CardDescription>Average wellbeing score by weekday</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {data.dayOfWeek.map((row) => (
              <div key={row.day} className="rounded-lg border p-2.5 text-center">
                <div className="text-xs font-medium text-muted-foreground">{row.day}</div>
                <div className="mt-1 text-lg font-semibold tabular-nums">
                  {row.avgScore != null ? row.avgScore.toFixed(1) : '—'}
                </div>
                <div className="text-[10px] text-muted-foreground">{row.responses} resp</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
