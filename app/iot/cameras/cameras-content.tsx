'use client';

import * as React from 'react';
import Link from 'next/link';
import { Camera, RefreshCw, Radio } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useBindViewBranchMutation,
  useCreateEnrollmentJobMutation,
  useCreateViewBranchMutation,
  useEnrollmentJobsQuery,
  useMapLoroBranchMutation,
  useRequestViewHdMutation,
  useSyncViewCamerasMutation,
  useUpdateViewCameraDisplayNameMutation,
  useViewBranchesQuery,
  useViewCamerasQuery,
  useViewPeopleQuery,
} from '@/api/hooks/use-view-cameras';
import { useBranches } from '@/api/hooks/use-branches';
import type { ViewCameraRow } from '@/api/types/view';
import { getBranchDisplayLabel } from '@/api/types/branch';
import { HlsPlayer } from './components/hls-player';

export function CamerasContent() {
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const camerasQuery = useViewCamerasQuery({ sync: false });
  const syncMutation = useSyncViewCamerasMutation();
  const cameras = camerasQuery.data ?? [];
  const selected = cameras.find((c) => c.viewCameraId === selectedId) ?? cameras[0] ?? null;

  React.useEffect(() => {
    if (!selectedId && cameras[0]) setSelectedId(cameras[0].viewCameraId);
  }, [cameras, selectedId]);

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Cameras</h1>
          <p className="text-sm text-muted-foreground">
            VieW hardware admin in LORO — display names, live/HD, branch map, people enrollment.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/iot">Devices</Link>
          </Button>
          <Button
            variant="outline"
            disabled={syncMutation.isPending}
            onClick={() => syncMutation.mutate()}
          >
            <RefreshCw className="size-4" />
            Sync from VieW
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-3">
          {camerasQuery.isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-lg" />
            ))
          ) : cameras.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No cameras mirrored yet. Sync from VieW after branches are mapped.
            </p>
          ) : (
            cameras.map((cam) => (
              <button
                key={cam.viewCameraId}
                type="button"
                onClick={() => setSelectedId(cam.viewCameraId)}
                className={`w-full rounded-lg border p-3 text-left transition-colors ${
                  selected?.viewCameraId === cam.viewCameraId
                    ? 'border-primary bg-muted/40'
                    : 'border-border bg-background hover:bg-muted/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-sm">
                      {cam.displayName?.trim() || cam.viewName?.trim() || cam.mac || cam.viewCameraId}
                    </p>
                    <p className="truncate text-xs text-muted-foreground font-mono">
                      {cam.mac || cam.viewCameraId}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[11px]">
                    {cam.online ? 'Online' : 'Offline'}
                  </Badge>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="space-y-6">
          {selected ? (
            <>
              <CameraDetail cam={selected} />
              <PeoplePanel viewBranchId={selected.viewBranchId} />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Select a camera.</p>
          )}
          <BranchAdminPanel />
        </div>
      </div>
    </div>
  );
}

function CameraDetail({ cam }: { cam: ViewCameraRow }) {
  const [name, setName] = React.useState(cam.displayName ?? '');
  const [useHd, setUseHd] = React.useState(false);
  const [hdPlayback, setHdPlayback] = React.useState(cam.playback ?? null);
  const rename = useUpdateViewCameraDisplayNameMutation();
  const hd = useRequestViewHdMutation();

  React.useEffect(() => {
    setName(cam.displayName ?? '');
    setUseHd(false);
    setHdPlayback(cam.playback ?? null);
  }, [cam.viewCameraId, cam.displayName, cam.playback]);

  const playback = useHd && hdPlayback ? hdPlayback : cam.playback;
  const streamUrl = useHd ? playback?.hdHlsUrl : playback?.hlsUrl;

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <div className="flex items-center gap-2">
        <Camera className="size-4 text-muted-foreground" />
        <h2 className="font-medium text-sm">Camera detail</h2>
      </div>

      <div className="space-y-2">
        <Label htmlFor="cam-display-name">Display name</Label>
        <div className="flex gap-2">
          <Input
            id="cam-display-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Front entrance"
          />
          <Button
            disabled={rename.isPending || !name.trim()}
            onClick={() =>
              rename.mutate({ viewCameraId: cam.viewCameraId, displayName: name.trim() })
            }
          >
            Save
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <p>RTSP: {cam.rtspHealthy ? 'healthy' : 'down'}</p>
        <p>SRT: {cam.srtConnected ? 'connected' : 'off'}</p>
        <p className="col-span-2 font-mono">IP: {cam.lastIp || '—'}</p>
      </div>

      {streamUrl ? (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={useHd ? 'outline' : 'default'}
              onClick={() => setUseHd(false)}
            >
              <Radio className="size-3.5" />
              Live
            </Button>
            <Button
              size="sm"
              variant={useHd ? 'default' : 'outline'}
              disabled={hd.isPending}
              onClick={() => {
                hd.mutate(cam.viewCameraId, {
                  onSuccess: (data) => {
                    setHdPlayback(data.playback);
                    setUseHd(true);
                  },
                });
              }}
            >
              Request HD
            </Button>
          </div>
          <HlsPlayer
            className="aspect-video w-full rounded-md bg-black object-contain"
            src={streamUrl}
            username={playback?.playbackUser}
            password={playback?.playbackPassword}
          />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          No playback URLs yet — sync cameras while VieW MediaMTX is reachable.
        </p>
      )}
    </div>
  );
}

function PeoplePanel({ viewBranchId }: { viewBranchId: string }) {
  const peopleQuery = useViewPeopleQuery(viewBranchId);
  const jobsQuery = useEnrollmentJobsQuery(viewBranchId);
  const enroll = useCreateEnrollmentJobMutation(viewBranchId);
  const [subject, setSubject] = React.useState('');
  const [imageBase64, setImageBase64] = React.useState<string | null>(null);

  function onFile(file: File | null) {
    if (!file) {
      setImageBase64(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const b64 = result.includes(',') ? result.split(',')[1] : result;
      setImageBase64(b64 || null);
    };
    reader.readAsDataURL(file);
  }

  const people = peopleQuery.data?.people ?? [];
  const jobs = jobsQuery.data ?? [];

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <h2 className="font-medium text-sm">People enrollment</h2>
      <p className="text-xs text-muted-foreground">
        Queues work for the branch edge agent to apply on local CompreFace.
      </p>

      <ul className="space-y-1 text-sm">
        {people.length === 0 ? (
          <li className="text-muted-foreground text-xs">No enrolled people yet.</li>
        ) : (
          people.map((person) => (
            <li key={person.id} className="flex items-center justify-between gap-2">
              <span>{person.subject}</span>
              <span className="text-xs text-muted-foreground">{person.faceCount} faces</span>
              <Button
                size="sm"
                variant="ghost"
                disabled={enroll.isPending}
                onClick={() =>
                  enroll.mutate({ action: 'delete', subject: person.subject })
                }
              >
                Remove
              </Button>
            </li>
          ))
        )}
      </ul>

      <div className="space-y-2 border-t border-border pt-3">
        <Label htmlFor="enroll-subject">Subject name</Label>
        <Input
          id="enroll-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Jane Doe"
        />
        <Input
          type="file"
          accept="image/*"
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
        <Button
          disabled={enroll.isPending || !subject.trim() || !imageBase64}
          onClick={() =>
            enroll.mutate(
              {
                action: 'enroll',
                subject: subject.trim(),
                imageBase64: imageBase64!,
              },
              {
                onSuccess: () => {
                  setSubject('');
                  setImageBase64(null);
                },
              }
            )
          }
        >
          Queue enroll
        </Button>
      </div>

      {jobs.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Recent jobs</p>
          {jobs.slice(0, 8).map((job) => (
            <p key={job.id} className="text-xs text-muted-foreground">
              {job.action} · {job.subject} · {job.status}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function BranchAdminPanel() {
  const viewBranches = useViewBranchesQuery();
  const loroBranches = useBranches();
  const createBranch = useCreateViewBranchMutation();
  const bind = useBindViewBranchMutation();
  const map = useMapLoroBranchMutation();
  const [newName, setNewName] = React.useState('');
  const [loroUid, setLoroUid] = React.useState('');
  const [viewId, setViewId] = React.useState('');
  const [bindToken, setBindToken] = React.useState<string | null>(null);

  const loroList = loroBranches.data ?? [];

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <h2 className="font-medium text-sm">Branch map &amp; agent bind</h2>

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
  );
}
