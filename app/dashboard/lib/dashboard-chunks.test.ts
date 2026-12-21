import { describe, expect, it } from 'vitest';
import {
  chunkForSection,
  isDashboardAnchorId,
  visibleDashboardChunks,
  type DashboardChunkContext,
} from './dashboard-chunks';

const base: DashboardChunkContext = { scope: 'self', showSales: false };

function ids(ctx: DashboardChunkContext) {
  return visibleDashboardChunks(ctx).map((chunk) => [chunk.id, chunk.sections.map((s) => s.id)]);
}

describe('visibleDashboardChunks', () => {
  it('hides sales trends for viewers without sales data', () => {
    expect(ids(base).map(([id]) => id)).toEqual(['performance']);
  });

  it('shows sales trends first when sales data applies', () => {
    expect(ids({ ...base, showSales: true })[0]).toEqual(['sales-trends', ['sales-trends']]);
  });

  it('keeps performance to targets only', () => {
    const performance = visibleDashboardChunks(base).find((chunk) => chunk.id === 'performance');
    expect(performance?.sections.map((section) => section.id)).toEqual(['targets']);
  });
});

describe('chunkForSection', () => {
  it('maps report section ids and chunk ids', () => {
    expect(chunkForSection('targets')).toBe('performance');
    expect(chunkForSection('sales-trends')).toBe('sales-trends');
  });

  it('treats retired sections as known anchors that do not point at a chunk', () => {
    expect(chunkForSection('call-quality')).toBeNull();
    expect(chunkForSection('insights')).toBeNull();
    expect(chunkForSection('leads-activity')).toBeNull();
    expect(chunkForSection('policy')).toBeNull();
    expect(chunkForSection('tasks')).toBeNull();
    expect(isDashboardAnchorId('insights')).toBe(true);
    expect(isDashboardAnchorId('policy')).toBe(true);
  });

  it('rejects unknown anchors', () => {
    expect(chunkForSection('nope')).toBeNull();
    expect(isDashboardAnchorId(null)).toBe(false);
    expect(isDashboardAnchorId('targets')).toBe(true);
  });
});
