/** Routes that use full document flow (window scroll) instead of the fixed viewport dashboard shell. */
export const FULL_DOCUMENT_ROUTES = [
  '/',
  '/sign-in',
  '/sign-up',
  '/onboarding',
  '/employee-intake',
  '/delivery',
  '/c',
  '/forgot-password',
  '/privacy-policy',
  '/about',
  '/pricing',
  '/customers',
  '/integrations',
  '/solutions',
  '/compare',
  '/blog',
] as const;

export function isFullDocumentRoute(pathname: string): boolean {
  if (/^\/approvals\/[^/]+\/print\/?$/.test(pathname)) return true;
  // Print pages need normal document flow so every page prints, not just the visible viewport.
  if (/^\/staff\/users\/[^/]+\/print\/?$/.test(pathname)) return true;
  return FULL_DOCUMENT_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}
