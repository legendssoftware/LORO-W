import { auth } from '@clerk/nextjs/server';
import type { Metadata } from 'next';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata } from '@/lib/seo';
import { UserViewContent } from './user-view-content';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ ref: string }>;
}): Promise<Metadata> {
  const { ref } = await params;
  return buildPageMetadata({
    segmentTitle: 'Staff profile',
    description: 'Profile, attendance, targets and warnings for a staff member.',
    path: `/staff/users/${ref}`,
  });
}

export default async function StaffUserViewPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  const { ref } = await params;
  const { userId } = await auth();
  if (!userId) redirectToSignIn(`/staff/users/${ref}`);
  return <UserViewContent userRef={ref} />;
}
