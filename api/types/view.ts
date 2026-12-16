export interface ViewPlaybackUrls {
  hlsUrl: string;
  webrtcUrl: string;
  hdHlsUrl: string;
  hdWebrtcUrl: string;
  playbackUser: string;
  playbackPassword: string;
}

export interface ViewCameraRow {
  id: number;
  orgID: number;
  branchUid: number | null;
  viewCameraId: string;
  viewBranchId: string;
  mac: string | null;
  displayName: string | null;
  lastIp: string | null;
  rtspHealthy: boolean;
  srtConnected: boolean;
  online: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
  playback?: ViewPlaybackUrls | null;
  viewName?: string | null;
}

export interface ViewBranchRow {
  id: string;
  name: string;
  clerkOrgId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ViewHdResponse {
  cameraId: string;
  hdExpiresAt: string;
  playback: ViewPlaybackUrls;
}

export interface ViewPersonRow {
  id: string;
  branchId: string;
  subject: string;
  faceCount: number;
  syncedAt?: string | null;
}

export interface ViewEnrollmentJob {
  id: string;
  branchId: string;
  action: string;
  subject: string;
  status: string;
  error?: string | null;
  createdAt: string;
  updatedAt: string;
  appliedAt?: string | null;
}

export type SceneBaselineKind = 'door_closed' | 'door_open';

export interface ViewSceneBaseline {
  id: string;
  branchId: string;
  cameraId: string;
  kind: SceneBaselineKind | string;
  filePath: string;
  sourceEventId?: string | null;
  width?: number | null;
  height?: number | null;
  createdAt: string;
  updatedAt: string;
  imageUrl?: string | null;
}

export interface ViewBindResponse {
  token: string;
  branchId: string;
}
