import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { redirectToSignIn } from '@/lib/auth-redirect';

export const dynamic = 'force-dynamic';

/**
 * Reports now live on the staff dashboard. The browser keeps the `#section` hash across
 * this redirect, and `?tab=` is forwarded so old links still land on the right section.
 */
export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { userId } = await auth();
  if (!userId) redirectToSignIn('/reports');

  const params = await searchParams;
  const tab = typeof params.tab === 'string' ? params.tab : null;
  redirect(tab ? `/dashboard?tab=${encodeURIComponent(tab)}` : '/dashboard');
}
