import { auth } from '@clerk/nextjs/server';
import { redirectToSignIn } from '@/lib/auth-redirect';
import { buildPageMetadata } from '@/lib/seo';
import { ApprovalPrintView } from './approval-print-view';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  segmentTitle: 'Print approval',
  description: 'Printable record of an approval and the employee information on it.',
  path: '/approvals',
});

export default async function ApprovalPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { userId } = await auth();
  if (!userId) redirectToSignIn(`/approvals/${id}/print`);
  const approvalId = Number(id);
  return <ApprovalPrintView approvalId={Number.isFinite(approvalId) ? approvalId : null} />;
}
