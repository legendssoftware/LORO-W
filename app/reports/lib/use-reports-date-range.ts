'use client';

import { useMemo, useState } from 'react';
import { formatUtcYmd, orgToday } from '@/lib/utils/overview-daily-summary';

export function useReportsDateRange(initialStart?: Date, initialEnd?: Date) {
  const defaultToday = useMemo(() => orgToday(), []);
  const [startDate, setStartDate] = useState(initialStart ?? defaultToday);
  const [endDate, setEndDate] = useState(initialEnd ?? defaultToday);

  const from = formatUtcYmd(startDate);
  const to = formatUtcYmd(endDate);

  function setRange(range: { start: Date; end: Date }) {
    setStartDate(range.start);
    setEndDate(range.end);
  }

  return {
    startDate,
    endDate,
    from,
    to,
    setStartDate,
    setEndDate,
    setRange,
  };
}
