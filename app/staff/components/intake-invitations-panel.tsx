'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useBranches,
  useDeleteIntakeInvitationMutation,
  useIntakeInvitations,
  useResendIntakeInvitationMutation,
} from '@/api/hooks';
import { getBranchDisplayLabel } from '@/api/hooks/use-branches';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatEnumLabel } from '@/lib/format-enum-label';
import toast from 'react-hot-toast';

export interface IntakeInvitationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function IntakeInvitationsDialog({
  open,
  onOpenChange,
}: IntakeInvitationsDialogProps) {
  const { t } = useTranslation('staff');
  const { data, isLoading } = useIntakeInvitations();
  const { data: branches = [] } = useBranches();
  const resendMutation = useResendIntakeInvitationMutation();
  const deleteMutation = useDeleteIntakeInvitationMutation();
  const [deleteTargetUid, setDeleteTargetUid] = useState<number | null>(null);

  const branchById = useMemo(() => {
    const map = new Map<number, string>();
    branches.forEach((b) => map.set(b.uid, getBranchDisplayLabel(b)));
    return map;
  }, [branches]);

  const invitations = data?.data ?? [];
  const pending = invitations.filter((i) => i.status === 'pending');

  async function handleResend(uid: number) {
    try {
      const result = await resendMutation.mutateAsync(uid);
      await navigator.clipboard.writeText(result.invitation.intakeUrl);
      toast.success('Link regenerated, emailed, and copied to clipboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to resend');
    }
  }

  async function handleCopyLink(intakeUrl: string) {
    try {
      await navigator.clipboard.writeText(intakeUrl);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Could not copy link');
    }
  }

  async function handleDeleteConfirm() {
    if (deleteTargetUid == null) return;
    const remainingAfterDelete = pending.filter((i) => i.uid !== deleteTargetUid).length;
    try {
      await deleteMutation.mutateAsync(deleteTargetUid);
      toast.success('Invitation removed');
      setDeleteTargetUid(null);
      if (remainingAfterDelete === 0) onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete invitation');
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
          <DialogHeader className="shrink-0 border-b px-6 py-4">
            <DialogTitle>{t('pendingLinks')}</DialogTitle>
            <DialogDescription>{t('pendingLinksHint')}</DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading intake invitations…</p>
            ) : pending.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pending intake links.</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left">
                      <th className="px-3 py-2 font-medium">Email</th>
                      <th className="px-3 py-2 font-medium">Branch</th>
                      <th className="px-3 py-2 font-medium">Access</th>
                      <th className="px-3 py-2 font-medium">Expires</th>
                      <th className="px-3 py-2 font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {pending.map((inv) => (
                      <tr key={inv.uid} className="border-b last:border-0">
                        <td className="px-3 py-2">{inv.prefillEmail ?? '—'}</td>
                        <td className="px-3 py-2">
                          {inv.branchUid != null
                            ? (branchById.get(inv.branchUid) ?? inv.branchUid)
                            : '—'}
                        </td>
                        <td className="px-3 py-2">
                          {inv.accessLevel ? formatEnumLabel(inv.accessLevel) : '—'}
                        </td>
                        <td className="px-3 py-2">
                          {new Date(inv.tokenExpiresAt).toLocaleDateString()}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center justify-end gap-2">
                            {inv.prefillEmail ? (
                              <Button
                                type="button"
                                size="sm"
                                className="bg-purple-600 text-white hover:bg-purple-700 [&_svg]:text-white"
                                disabled={resendMutation.isPending}
                                onClick={() => handleResend(inv.uid)}
                              >
                                Resend
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleCopyLink(inv.intakeUrl ?? '')}
                              >
                                Copy link
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              disabled={deleteMutation.isPending}
                              onClick={() => setDeleteTargetUid(inv.uid)}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleteTargetUid != null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeleteTargetUid(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this intake invitation?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete the invitation and remove any linked user profile data saved from it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(e) => {
                e.preventDefault();
                void handleDeleteConfirm();
              }}
            >
              {deleteMutation.isPending ? 'Removing…' : 'Remove'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
