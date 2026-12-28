/** Read-only staff profile page. */
export function staffUserViewHref(ref: string | number): string {
  return `/staff/users/${encodeURIComponent(String(ref))}`;
}

/** Editable staff settings page. */
export function staffUserSettingsHref(ref: string | number): string {
  return `${staffUserViewHref(ref)}/settings`;
}
