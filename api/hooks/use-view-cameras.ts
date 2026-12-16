'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useApiClient } from '@/api/hooks/use-api-client';
import {
  bindViewBranch,
  cancelEnrollmentJob,
  createBaselineFromEvent,
  createEnrollmentJob,
  createViewBranch,
  getViewCamera,
  listCameraBaselines,
  listEnrollmentJobs,
  listViewBranches,
  listViewCameras,
  listViewPeople,
  mapLoroBranchToView,
  requestViewCameraHd,
  retryEnrollmentJob,
  syncViewCameras,
  updateViewCameraDisplayName,
  uploadBaseline,
} from '@/api/endpoints/view';
import type { SceneBaselineKind } from '@/api/types/view';
import { getQueryErrorMessage } from '@/lib/api/query-error';

export const VIEW_CAMERAS_KEY = ['view', 'cameras'] as const;
export const VIEW_BRANCHES_KEY = ['view', 'branches'] as const;

export function useViewCamerasQuery(options?: { sync?: boolean; branchUid?: number; enabled?: boolean }) {
  const client = useApiClient();
  return useQuery({
    queryKey: [...VIEW_CAMERAS_KEY, options?.sync ?? false, options?.branchUid ?? null],
    queryFn: () => listViewCameras(client, { sync: options?.sync, branchUid: options?.branchUid }),
    enabled: options?.enabled !== false,
  });
}

export function useViewCameraQuery(viewCameraId: string | null) {
  const client = useApiClient();
  return useQuery({
    queryKey: [...VIEW_CAMERAS_KEY, 'one', viewCameraId],
    queryFn: () => getViewCamera(client, viewCameraId!),
    enabled: Boolean(viewCameraId),
  });
}

export function useViewBranchesQuery(enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: VIEW_BRANCHES_KEY,
    queryFn: () => listViewBranches(client),
    enabled,
  });
}

export function useSyncViewCamerasMutation() {
  const client = useApiClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => syncViewCameras(client),
    onSuccess: (data) => {
      toast.success(`Synced ${data.upserted} cameras from VieW`);
      void qc.invalidateQueries({ queryKey: VIEW_CAMERAS_KEY });
    },
    onError: (err) => toast.error(getQueryErrorMessage(err, 'Camera sync failed')),
  });
}

export function useUpdateViewCameraDisplayNameMutation() {
  const client = useApiClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { viewCameraId: string; displayName: string }) =>
      updateViewCameraDisplayName(client, args.viewCameraId, args.displayName),
    onSuccess: () => {
      toast.success('Display name saved');
      void qc.invalidateQueries({ queryKey: VIEW_CAMERAS_KEY });
    },
    onError: (err) => toast.error(getQueryErrorMessage(err, 'Could not save display name')),
  });
}

export function useRequestViewHdMutation() {
  const client = useApiClient();
  return useMutation({
    mutationFn: (viewCameraId: string) => requestViewCameraHd(client, viewCameraId),
    onError: (err) => toast.error(getQueryErrorMessage(err, 'HD request failed')),
  });
}

export function useCreateViewBranchMutation() {
  const client = useApiClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; clerkOrgId?: string }) => createViewBranch(client, body),
    onSuccess: () => {
      toast.success('VieW branch created');
      void qc.invalidateQueries({ queryKey: VIEW_BRANCHES_KEY });
    },
    onError: (err) => toast.error(getQueryErrorMessage(err, 'Could not create VieW branch')),
  });
}

export function useBindViewBranchMutation() {
  const client = useApiClient();
  return useMutation({
    mutationFn: (viewBranchId: string) => bindViewBranch(client, viewBranchId),
    onError: (err) => toast.error(getQueryErrorMessage(err, 'Bind failed')),
  });
}

export function useMapLoroBranchMutation() {
  const client = useApiClient();
  return useMutation({
    mutationFn: (args: { branchUid: number; viewBranchId: string | null }) =>
      mapLoroBranchToView(client, args.branchUid, args.viewBranchId),
    onSuccess: () => toast.success('Branch mapping updated'),
    onError: (err) => toast.error(getQueryErrorMessage(err, 'Mapping failed')),
  });
}

export function useViewPeopleQuery(viewBranchId: string | null) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['view', 'people', viewBranchId],
    queryFn: () => listViewPeople(client, viewBranchId!),
    enabled: Boolean(viewBranchId),
  });
}

export function useEnrollmentJobsQuery(viewBranchId: string | null) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['view', 'enrollment', viewBranchId],
    queryFn: () => listEnrollmentJobs(client, viewBranchId!),
    enabled: Boolean(viewBranchId),
  });
}

export function useCreateEnrollmentJobMutation(viewBranchId?: string | null) {
  const client = useApiClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      action: 'enroll' | 'delete';
      subject: string;
      imageBase64?: string;
      /** Overrides the hook-level branch when set (e.g. enroll wizard). */
      viewBranchId?: string;
    }) => {
      const branchId = body.viewBranchId ?? viewBranchId;
      if (!branchId) throw new Error('VieW branch is required');
      return createEnrollmentJob(client, branchId, {
        action: body.action,
        subject: body.subject,
        imageBase64: body.imageBase64,
      });
    },
    onSuccess: (_data, vars) => {
      const branchId = vars.viewBranchId ?? viewBranchId;
      toast.success('Enrollment job queued for the edge agent');
      void qc.invalidateQueries({ queryKey: ['view', 'enrollment', branchId] });
      void qc.invalidateQueries({ queryKey: ['view', 'people', branchId] });
    },
    onError: (err) => toast.error(getQueryErrorMessage(err, 'Enrollment failed')),
  });
}

export function useCancelEnrollmentJobMutation(viewBranchId: string | null) {
  const client = useApiClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => {
      if (!viewBranchId) throw new Error('VieW branch is required');
      return cancelEnrollmentJob(client, viewBranchId, jobId);
    },
    onSuccess: () => {
      toast.success('Enrollment job cancelled');
      void qc.invalidateQueries({ queryKey: ['view', 'enrollment', viewBranchId] });
    },
    onError: (err) => toast.error(getQueryErrorMessage(err, 'Cancel failed')),
  });
}

export function useRetryEnrollmentJobMutation(viewBranchId: string | null) {
  const client = useApiClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => {
      if (!viewBranchId) throw new Error('VieW branch is required');
      return retryEnrollmentJob(client, viewBranchId, jobId);
    },
    onSuccess: () => {
      toast.success('Enrollment job re-queued');
      void qc.invalidateQueries({ queryKey: ['view', 'enrollment', viewBranchId] });
    },
    onError: (err) => toast.error(getQueryErrorMessage(err, 'Retry failed')),
  });
}

export function useCameraBaselinesQuery(viewCameraId: string | null) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['view', 'baselines', viewCameraId],
    queryFn: () => listCameraBaselines(client, viewCameraId!),
    enabled: Boolean(viewCameraId),
  });
}

export function useCreateBaselineFromEventMutation() {
  const client = useApiClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { eventId: string; kind: SceneBaselineKind }) =>
      createBaselineFromEvent(client, body),
    onSuccess: (data) => {
      toast.success(
        data.kind === 'door_closed'
          ? 'Close-door baseline saved for AI comparison'
          : 'Open-door baseline saved for AI comparison'
      );
      void qc.invalidateQueries({ queryKey: ['view', 'baselines'] });
    },
    onError: (err) =>
      toast.error(getQueryErrorMessage(err, 'Failed to save scene baseline')),
  });
}

export function useUploadBaselineMutation() {
  const client = useApiClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      cameraId: string;
      kind: SceneBaselineKind;
      imageBase64: string;
    }) => uploadBaseline(client, body),
    onSuccess: (data) => {
      toast.success('Scene baseline uploaded');
      void qc.invalidateQueries({
        queryKey: ['view', 'baselines', data.cameraId],
      });
    },
    onError: (err) =>
      toast.error(getQueryErrorMessage(err, 'Failed to upload baseline')),
  });
}
