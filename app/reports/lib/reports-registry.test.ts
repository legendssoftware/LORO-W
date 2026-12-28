import { describe, expect, it } from 'vitest';
import { REPORTS_SECTIONS, isReportsSectionId, reportsSectionHref } from './reports-registry';

describe('reports-registry', () => {
  it('recognises every registered section id', () => {
    for (const section of REPORTS_SECTIONS) expect(isReportsSectionId(section.id)).toBe(true);
  });

  it('rejects unknown, empty and missing ids', () => {
    expect(isReportsSectionId('nope')).toBe(false);
    expect(isReportsSectionId('')).toBe(false);
    expect(isReportsSectionId(null)).toBe(false);
    expect(isReportsSectionId(undefined)).toBe(false);
  });

  it('builds dashboard hash deep links instead of legacy ?tab= links', () => {
    expect(reportsSectionHref('policy')).toBe('/dashboard#policy');
    expect(reportsSectionHref('tasks')).toBe('/dashboard#tasks');
  });
});
