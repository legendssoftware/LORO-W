/**
 * Placeholder for a form field. Saved values are shown as real field values
 * (the form is prepopulated), never echoed here, so the placeholder is always
 * the example hint for an empty field.
 */
export function savedFieldPlaceholder(_value: unknown, fallback: string): string {
  return fallback;
}
