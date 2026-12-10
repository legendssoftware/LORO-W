'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';
import { useSessionSync } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/loading-spinner';
import { canAccess, PUBLIC_OR_AUTH_PATHS } from '@/lib/access';
import { shouldEndSessionAfterClerkSyncFailure } from '@/lib/api/query-error';

function isPublicPath(pathname: string): boolean {
  const pathNormalized = pathname.replace(/\/$/, '') || '/';
  return PUBLIC_OR_AUTH_PATHS.some(
    (path) => pathNormalized === path || pathNormalized.startsWith(`${path}/`),
  );
}

function hasAccessLevel(accessLevel: string | undefined): boolean {
  return typeof accessLevel === 'string' && accessLevel.trim().length > 0;
}

/**
 * Client-side route guard. Protected pages stay unmounted until the backend
 * profile has an access level. A forbidden page stays on the same URL.
 * A failed sync stays on this screen with a retry.
 */
export function AccessGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '';
  const { isSignedIn, isLoaded } = useAuth();
  const { backendUserData, isSyncing, isProfileFetchPending, error, retrySessionSync } =
    useSessionSync();

  const publicPath = isPublicPath(pathname);
  const profileReady = Boolean(backendUserData);
  const levelReady = hasAccessLevel(backendUserData?.accessLevel);
  const endingSession = Boolean(error && shouldEndSessionAfterClerkSyncFailure(error));
  const waitingForProfile =
    Boolean(isSignedIn) &&
    !publicPath &&
    (!profileReady || !levelReady) &&
    !error &&
    !endingSession;
  const syncFailed =
    Boolean(isSignedIn) &&
    !publicPath &&
    !profileReady &&
    Boolean(error) &&
    !isSyncing &&
    !isProfileFetchPending &&
    !endingSession;
  const allowed =
    profileReady && levelReady
      ? canAccess(
          pathname,
          backendUserData?.accessLevel,
          backendUserData?.approvableTypes,
          backendUserData,
        )
      : false;

  if (!isLoaded && !publicPath) {
    return (
      <div className="flex min-h-[50vh] w-full flex-1 items-center justify-center p-8">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isSignedIn || publicPath) return <>{children}</>;

  if (
    endingSession ||
    waitingForProfile ||
    (isSyncing && !profileReady) ||
    isProfileFetchPending
  ) {
    return (
      <div className="flex min-h-[50vh] w-full flex-1 items-center justify-center p-8">
        <LoadingSpinner />
      </div>
    );
  }

  if (syncFailed) {
    return (
      <div className="flex min-h-[50vh] w-full flex-col items-center justify-center gap-3 p-8 text-sm text-muted-foreground">
        <p>Could not load your profile.</p>
        <Button type="button" variant="outline" onClick={retrySessionSync}>
          Try again
        </Button>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="flex min-h-[50vh] w-full flex-col items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
        <p>You do not have access to this page.</p>
      </div>
    );
  }

  return <>{children}</>;
}
