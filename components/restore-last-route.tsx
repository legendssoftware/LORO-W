'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingSpinner } from '@/components/loading-spinner';
import { readLastAppPath } from '@/lib/last-app-path';

/**
 * Signed-in visits to `/` return to the last in-app page.
 * The dashboard is only used when no page was stored.
 */
export function RestoreLastRoute() {
  const router = useRouter();

  useEffect(() => {
    router.replace(readLastAppPath() ?? '/dashboard');
  }, [router]);

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-8">
      <LoadingSpinner />
    </div>
  );
}
