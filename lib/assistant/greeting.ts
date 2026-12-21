export type AssistantTimeOfDay = 'morning' | 'afternoon' | 'evening';

/** Maps a local clock hour to the greeting period used on the dashboard. */
export function assistantTimeOfDay(date: Date): AssistantTimeOfDay {
  const hour = date.getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

/** First token of a display name, or null when the name is missing. */
export function assistantFirstName(fullName: string | null | undefined): string | null {
  const trimmed = fullName?.trim();
  if (!trimmed) return null;
  return trimmed.split(/\s+/)[0] ?? null;
}
