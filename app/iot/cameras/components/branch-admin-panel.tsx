'use client';

import * as React from 'react';
import { Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DetailDialogCloseButton,
  DETAIL_DIALOG_CONTENT_CLASS,
} from '@/components/detail-dialog/detail-dialog-primitives';
import {
  useBindViewBranchMutation,
  useCreateViewBranchMutation,
  useMapLoroBranchMutation,
  useViewBranchesQuery,
} from '@/api/hooks/use-view-cameras';
import { useBranches } from '@/api/hooks/use-branches';
import { getBranchDisplayLabel } from '@/api/types/branch';

export function BranchAdminPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const viewBranches = useViewBranchesQuery(open);
  const loroBranches = useBranches({ enabled: open });
  const createBranch = useCreateViewBranchMutation();
  const bind = useBindViewBranchMutation();
  const map = useMapLoroBranchMutation();
  const [newName, setNewName] = React.useState('');
  const [loroUid, setLoroUid] = React.useState('');
  const [viewId, setViewId] = React.useState('');
  const [bindToken, setBindToken] = React.useState<string | null>(null);

  const loroList = loroBranches.data ?? [];

  function handleOpenChange(next: boolean) {
    if (!next) {
      setNewName('');
      setLoroUid('');
      setViewId('');
      setBindToken(null);
    }
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={DETAIL_DIALOG_CONTENT_CLASS}
        showCloseButton={false}
      >
        <DetailDialogCloseButton />
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="size-5 shrink-0" aria-hidden />
            Branch map &amp; agent bind
          </DialogTitle>
          <DialogDescription>
            Create VieW branches, map them to LORO, and bind an edge agent token.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Create VieW branch</Label>
            <div className="flex gap-2">
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="denver"
              />
              <Button
                disabled={createBranch.isPending || !newName.trim()}
                onClick={() =>
                  createBranch.mutate(
                    { name: newName.trim() },
                    { onSuccess: () => setNewName('') }
                  )
                }
              >
                Create
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Map LORO branch → VieW</Label>
            <select
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              value={loroUid}
              onChange={(e) => setLoroUid(e.target.value)}
            >
              <option value="">Select LORO branch</option>
              {loroList.map((b) => (
                <option key={b.uid} value={String(b.uid)}>
                  {getBranchDisplayLabel(b)}
                  {b.viewBranchId ? ` (→ ${b.viewBranchId})` : ''}
                </option>
              ))}
            </select>
            <select
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              value={viewId}
              onChange={(e) => setViewId(e.target.value)}
            >
              <option value="">Select VieW branch (or clear)</option>
              {(viewBranches.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.id})
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={map.isPending || !loroUid}
                onClick={() =>
                  map.mutate({
                    branchUid: Number(loroUid),
                    viewBranchId: viewId || null,
                  })
                }
              >
                Save map
              </Button>
              <Button
                variant="outline"
                disabled={bind.isPending || !viewId}
                onClick={() =>
                  bind.mutate(viewId, {
                    onSuccess: (data) => setBindToken(data.token),
                  })
                }
              >
                Bind agent token
              </Button>
            </div>
            {bindToken ? (
              <p className="break-all rounded-md bg-muted p-2 font-mono text-[11px]">
                Agent token (copy once): {bindToken}
              </p>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
