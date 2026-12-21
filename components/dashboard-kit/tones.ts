/**
 * Accent tones mapped to the app theme tokens in `app/globals.css`, so cards follow light/dark themes.
 * `badge` is a tinted icon background + foreground; `solid` is a CSS colour usable in SVG charts.
 */
export const TONES = {
  primary: { badge: 'bg-primary/10 text-primary', solid: 'var(--primary)' },
  chart1: { badge: 'bg-chart-1/10 text-chart-1', solid: 'var(--chart-1)' },
  chart2: { badge: 'bg-chart-2/10 text-chart-2', solid: 'var(--chart-2)' },
  chart3: { badge: 'bg-chart-3/10 text-chart-3', solid: 'var(--chart-3)' },
  chart4: { badge: 'bg-chart-4/10 text-chart-4', solid: 'var(--chart-4)' },
  chart5: { badge: 'bg-chart-5/10 text-chart-5', solid: 'var(--chart-5)' },
  chart6: { badge: 'bg-chart-6/10 text-chart-6', solid: 'var(--chart-6)' },
  chart7: { badge: 'bg-chart-7/10 text-chart-7', solid: 'var(--chart-7)' },
  destructive: { badge: 'bg-destructive/10 text-destructive', solid: 'var(--destructive)' },
  muted: { badge: 'bg-muted text-muted-foreground', solid: 'var(--muted-foreground)' },
} as const;

export type Tone = keyof typeof TONES;
