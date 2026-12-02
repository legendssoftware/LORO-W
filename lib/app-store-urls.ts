/**
 * App Store / Play Store listing URLs for the public site.
 * Set via env so listings can change without a code change.
 */
export const ANDROID_APP_URL =
  process.env.NEXT_PUBLIC_ANDROID_APP_URL?.trim() ||
  'https://play.google.com/apps/testing/za.co.loro.app';

export const IOS_APP_URL =
  process.env.NEXT_PUBLIC_IOS_APP_URL?.trim() ||
  'https://apps.apple.com/us/app/loro-za/id6819983896';

export function hasIosAppUrl(): boolean {
  return IOS_APP_URL.length > 0;
}
