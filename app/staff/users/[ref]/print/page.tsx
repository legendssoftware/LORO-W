import { auth } from '@clerk/nextjs/server';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata } from '@/lib/seo';
import { StaffProfilePrintView } from './staff-profile-print-view';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  segmentTitle: 'Print staff profile',
  description: 'Printable summary of a staff member profile.',
  path: '/staff',
});

export default async function StaffProfilePrintPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  const { ref } = await params;
  const { userId } = await auth();
  if (!userId) redirectToSignIn(`/staff/users/${ref}/print`);
  return <StaffProfilePrintView userRef={ref} />;
}
