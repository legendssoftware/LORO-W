import type { AxiosInstance } from 'axios';
import type {
  KnowledgeCompliance,
  KnowledgeComplianceOverviewItem,
  KnowledgeDepartment,
  KnowledgeDocument,
  KnowledgeDocumentDetail,
  KnowledgeDocumentFilters,
  KnowledgeDocumentInput,
  KnowledgeFileUrl,
  KnowledgeManageContext,
  KnowledgePublishVersionInput,
  KnowledgeSummary,
} from '@/api/types/knowledge';

export async function getKnowledgeSummary(client: AxiosInstance): Promise<KnowledgeSummary> {
  const { data } = await client.get<KnowledgeSummary>('/knowledge/summary');
  return data;
}

export async function listKnowledgeDocuments(
  client: AxiosInstance,
  filters: KnowledgeDocumentFilters = {}
): Promise<KnowledgeDocument[]> {
  const { data } = await client.get<KnowledgeDocument[]>('/knowledge/documents', { params: filters });
  return data;
}

export async function getKnowledgeDocument(client: AxiosInstance, uid: number): Promise<KnowledgeDocumentDetail> {
  const { data } = await client.get<KnowledgeDocumentDetail>(`/knowledge/documents/${uid}`);
  return data;
}

export async function getKnowledgeFileUrl(
  client: AxiosInstance,
  uid: number,
  versionUid?: number
): Promise<KnowledgeFileUrl> {
  const { data } = await client.get<KnowledgeFileUrl>(`/knowledge/documents/${uid}/file`, {
    params: versionUid ? { versionUid } : undefined,
  });
  return data;
}

export async function acknowledgeKnowledgeDocument(
  client: AxiosInstance,
  uid: number,
  versionUid: number
): Promise<{ documentUid: number; versionUid: number; acknowledgedAt: string }> {
  const { data } = await client.post(`/knowledge/documents/${uid}/acknowledge`, { versionUid, platform: 'web' });
  return data;
}

export async function listKnowledgeDepartments(client: AxiosInstance): Promise<KnowledgeDepartment[]> {
  const { data } = await client.get<KnowledgeDepartment[]>('/knowledge/departments');
  return data;
}

export async function getKnowledgeManageContext(client: AxiosInstance): Promise<KnowledgeManageContext> {
  const { data } = await client.get<KnowledgeManageContext>('/knowledge/manage/context');
  return data;
}

export async function listManageableKnowledgeDocuments(
  client: AxiosInstance,
  filters: KnowledgeDocumentFilters = {}
): Promise<KnowledgeDocument[]> {
  const { data } = await client.get<KnowledgeDocument[]>('/knowledge/manage/documents', { params: filters });
  return data;
}

export async function createKnowledgeDocument(
  client: AxiosInstance,
  input: KnowledgeDocumentInput
): Promise<KnowledgeDocument> {
  const { data } = await client.post<KnowledgeDocument>('/knowledge/documents', input);
  return data;
}

export async function updateKnowledgeDocument(
  client: AxiosInstance,
  uid: number,
  input: Partial<KnowledgeDocumentInput>
): Promise<KnowledgeDocument> {
  const { data } = await client.patch<KnowledgeDocument>(`/knowledge/documents/${uid}`, input);
  return data;
}

export async function publishKnowledgeVersion(
  client: AxiosInstance,
  uid: number,
  input: KnowledgePublishVersionInput
): Promise<KnowledgeDocumentDetail> {
  const { data } = await client.post<KnowledgeDocumentDetail>(`/knowledge/documents/${uid}/versions`, input);
  return data;
}

export async function setKnowledgeDocumentArchived(
  client: AxiosInstance,
  uid: number,
  archived: boolean
): Promise<KnowledgeDocument> {
  const { data } = await client.post<KnowledgeDocument>(
    `/knowledge/documents/${uid}/${archived ? 'archive' : 'restore'}`
  );
  return data;
}

export async function getKnowledgeComplianceOverview(
  client: AxiosInstance
): Promise<KnowledgeComplianceOverviewItem[]> {
  const { data } = await client.get<KnowledgeComplianceOverviewItem[]>('/knowledge/compliance');
  return data;
}

export async function getKnowledgeCompliance(client: AxiosInstance, uid: number): Promise<KnowledgeCompliance> {
  const { data } = await client.get<KnowledgeCompliance>(`/knowledge/documents/${uid}/compliance`);
  return data;
}

export async function downloadKnowledgeComplianceCsv(client: AxiosInstance): Promise<Blob> {
  const { data } = await client.get<Blob>('/knowledge/compliance/export', { responseType: 'blob' });
  return data;
}

export async function createKnowledgeDepartment(
  client: AxiosInstance,
  input: { name: string; code: string }
): Promise<KnowledgeDepartment> {
  const { data } = await client.post<KnowledgeDepartment>('/knowledge/departments', input);
  return data;
}

export async function addKnowledgePublisher(
  client: AxiosInstance,
  departmentUid: number,
  clerkUserId: string
): Promise<KnowledgeDepartment> {
  const { data } = await client.post<KnowledgeDepartment>(`/knowledge/departments/${departmentUid}/publishers`, {
    clerkUserId,
  });
  return data;
}

export async function removeKnowledgePublisher(
  client: AxiosInstance,
  departmentUid: number,
  publisherUid: number
): Promise<KnowledgeDepartment> {
  const { data } = await client.delete<KnowledgeDepartment>(
    `/knowledge/departments/${departmentUid}/publishers/${publisherUid}`
  );
  return data;
}
