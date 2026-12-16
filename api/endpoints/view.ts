import type { AxiosInstance } from 'axios';
import type {
  SceneBaselineKind,
  ViewBindResponse,
  ViewBranchRow,
  ViewCameraRow,
  ViewEnrollmentJob,
  ViewHdResponse,
  ViewPersonRow,
  ViewSceneBaseline,
} from '@/api/types/view';

export async function listViewCameras(
  client: AxiosInstance,
  params?: { sync?: boolean; branchUid?: number }
): Promise<ViewCameraRow[]> {
  const { data } = await client.get<ViewCameraRow[]>('/view/cameras', {
    params: {
      ...(params?.sync ? { sync: 'true' } : {}),
      ...(params?.branchUid != null ? { branchUid: params.branchUid } : {}),
    },
  });
  return Array.isArray(data) ? data : [];
}

export async function getViewCamera(
  client: AxiosInstance,
  viewCameraId: string
): Promise<ViewCameraRow> {
  const { data } = await client.get<ViewCameraRow>(
    `/view/cameras/${encodeURIComponent(viewCameraId)}`
  );
  return data;
}

export async function updateViewCameraDisplayName(
  client: AxiosInstance,
  viewCameraId: string,
  displayName: string
): Promise<ViewCameraRow> {
  const { data } = await client.patch<ViewCameraRow>(
    `/view/cameras/${encodeURIComponent(viewCameraId)}/display-name`,
    { displayName }
  );
  return data;
}

export async function requestViewCameraHd(
  client: AxiosInstance,
  viewCameraId: string
): Promise<ViewHdResponse> {
  const { data } = await client.post<ViewHdResponse>(
    `/view/cameras/${encodeURIComponent(viewCameraId)}/hd`
  );
  return data;
}

export async function syncViewCameras(client: AxiosInstance): Promise<{ upserted: number }> {
  const { data } = await client.post<{ upserted: number }>('/view/cameras/sync');
  return data;
}

export async function listViewBranches(client: AxiosInstance): Promise<ViewBranchRow[]> {
  const { data } = await client.get<ViewBranchRow[]>('/view/branches');
  return Array.isArray(data) ? data : [];
}

export async function createViewBranch(
  client: AxiosInstance,
  body: { name: string; clerkOrgId?: string }
): Promise<ViewBranchRow> {
  const { data } = await client.post<ViewBranchRow>('/view/branches', body);
  return data;
}

export async function bindViewBranch(
  client: AxiosInstance,
  viewBranchId: string
): Promise<ViewBindResponse> {
  const { data } = await client.post<ViewBindResponse>(
    `/view/branches/${encodeURIComponent(viewBranchId)}/bind`
  );
  return data;
}

export async function mapLoroBranchToView(
  client: AxiosInstance,
  branchUid: number,
  viewBranchId: string | null
): Promise<{ uid: number; name: string; viewBranchId: string | null }> {
  const { data } = await client.patch<{
    uid: number;
    name: string;
    viewBranchId: string | null;
  }>(`/view/loro-branches/${branchUid}/map`, { viewBranchId });
  return data;
}

export async function listViewPeople(
  client: AxiosInstance,
  viewBranchId: string
): Promise<{ people: ViewPersonRow[] }> {
  const { data } = await client.get<{ people: ViewPersonRow[] }>(
    `/view/branches/${encodeURIComponent(viewBranchId)}/people`
  );
  return data;
}

export async function listEnrollmentJobs(
  client: AxiosInstance,
  viewBranchId: string
): Promise<ViewEnrollmentJob[]> {
  const { data } = await client.get<ViewEnrollmentJob[]>(
    `/view/branches/${encodeURIComponent(viewBranchId)}/enrollment-jobs`
  );
  return Array.isArray(data) ? data : [];
}

export async function createEnrollmentJob(
  client: AxiosInstance,
  viewBranchId: string,
  body: { action: 'enroll' | 'delete'; subject: string; imageBase64?: string }
): Promise<ViewEnrollmentJob> {
  const { data } = await client.post<ViewEnrollmentJob>(
    `/view/branches/${encodeURIComponent(viewBranchId)}/enrollment-jobs`,
    body
  );
  return data;
}

export async function cancelEnrollmentJob(
  client: AxiosInstance,
  viewBranchId: string,
  jobId: string
): Promise<ViewEnrollmentJob> {
  const { data } = await client.post<ViewEnrollmentJob>(
    `/view/branches/${encodeURIComponent(viewBranchId)}/enrollment-jobs/${encodeURIComponent(jobId)}/cancel`
  );
  return data;
}

export async function retryEnrollmentJob(
  client: AxiosInstance,
  viewBranchId: string,
  jobId: string
): Promise<ViewEnrollmentJob> {
  const { data } = await client.post<ViewEnrollmentJob>(
    `/view/branches/${encodeURIComponent(viewBranchId)}/enrollment-jobs/${encodeURIComponent(jobId)}/retry`
  );
  return data;
}

export async function createBaselineFromEvent(
  client: AxiosInstance,
  body: { eventId: string; kind: SceneBaselineKind }
): Promise<ViewSceneBaseline> {
  const { data } = await client.post<ViewSceneBaseline>(
    '/view/baselines/from-event',
    body
  );
  return data;
}

export async function uploadBaseline(
  client: AxiosInstance,
  body: {
    cameraId: string;
    kind: SceneBaselineKind;
    imageBase64: string;
  }
): Promise<ViewSceneBaseline> {
  const { data } = await client.post<ViewSceneBaseline>(
    '/view/baselines/upload',
    body
  );
  return data;
}

export async function listCameraBaselines(
  client: AxiosInstance,
  viewCameraId: string
): Promise<ViewSceneBaseline[]> {
  const { data } = await client.get<ViewSceneBaseline[]>(
    `/view/cameras/${encodeURIComponent(viewCameraId)}/baselines`
  );
  return Array.isArray(data) ? data : [];
}
