'use client';

import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '@/api/hooks/use-api-client';
import { uploadDocFile } from '@/api/endpoints/docs';
import {
  acknowledgeKnowledgeDocument,
  addKnowledgePublisher,
  createKnowledgeDepartment,
  createKnowledgeDocument,
  getKnowledgeCompliance,
  getKnowledgeComplianceOverview,
  getKnowledgeDocument,
  getKnowledgeFileUrl,
  getKnowledgeManageContext,
  getKnowledgeSummary,
  listKnowledgeDepartments,
  listKnowledgeDocuments,
  listManageableKnowledgeDocuments,
  publishKnowledgeVersion,
  removeKnowledgePublisher,
  setKnowledgeDocumentArchived,
  updateKnowledgeDocument,
} from '@/api/endpoints/knowledge';
import type { KnowledgeDocumentFilters, KnowledgeDocumentInput } from '@/api/types/knowledge';

export const knowledgeKeys = {
  all: ['knowledge'] as const,
  summary: () => ['knowledge', 'summary'] as const,
  documents: (filters: KnowledgeDocumentFilters) => ['knowledge', 'documents', filters] as const,
  document: (uid: number) => ['knowledge', 'document', uid] as const,
  departments: () => ['knowledge', 'departments'] as const,
  manageContext: () => ['knowledge', 'manage', 'context'] as const,
  manageDocuments: (filters: KnowledgeDocumentFilters) => ['knowledge', 'manage', 'documents', filters] as const,
  complianceOverview: () => ['knowledge', 'compliance'] as const,
  compliance: (uid: number) => ['knowledge', 'compliance', uid] as const,
};

interface QueryToggle {
  enabled?: boolean;
}

export function useKnowledgeSummary(options?: QueryToggle) {
  const client = useApiClient();
  return useQuery({
    queryKey: knowledgeKeys.summary(),
    queryFn: () => getKnowledgeSummary(client),
    enabled: options?.enabled !== false,
  });
}

export function useKnowledgeDocuments(filters: KnowledgeDocumentFilters, options?: QueryToggle) {
  const client = useApiClient();
  return useQuery({
    queryKey: knowledgeKeys.documents(filters),
    queryFn: () => listKnowledgeDocuments(client, filters),
    enabled: options?.enabled !== false,
  });
}

export function useKnowledgeDocument(uid: number | null, options?: QueryToggle) {
  const client = useApiClient();
  return useQuery({
    queryKey: knowledgeKeys.document(uid ?? 0),
    queryFn: () => getKnowledgeDocument(client, uid as number),
    enabled: uid != null && options?.enabled !== false,
  });
}

export function useKnowledgeDepartments(options?: QueryToggle) {
  const client = useApiClient();
  return useQuery({
    queryKey: knowledgeKeys.departments(),
    queryFn: () => listKnowledgeDepartments(client),
    enabled: options?.enabled !== false,
  });
}

export function useKnowledgeManageContext(options?: QueryToggle) {
  const client = useApiClient();
  return useQuery({
    queryKey: knowledgeKeys.manageContext(),
    queryFn: () => getKnowledgeManageContext(client),
    enabled: options?.enabled !== false,
  });
}

export function useManageableKnowledgeDocuments(filters: KnowledgeDocumentFilters, options?: QueryToggle) {
  const client = useApiClient();
  return useQuery({
    queryKey: knowledgeKeys.manageDocuments(filters),
    queryFn: () => listManageableKnowledgeDocuments(client, filters),
    enabled: options?.enabled !== false,
  });
}

export function useKnowledgeComplianceOverview(options?: QueryToggle) {
  const client = useApiClient();
  return useQuery({
    queryKey: knowledgeKeys.complianceOverview(),
    queryFn: () => getKnowledgeComplianceOverview(client),
    enabled: options?.enabled !== false,
  });
}

export function useKnowledgeCompliance(uid: number | null) {
  const client = useApiClient();
  return useQuery({
    queryKey: knowledgeKeys.compliance(uid ?? 0),
    queryFn: () => getKnowledgeCompliance(client, uid as number),
    enabled: uid != null,
  });
}

/**
 * Opens the signed URL in a new tab; the server records the view needed before acknowledging.
 * The tab is opened synchronously in the click handler so popup blockers allow it.
 */
export function useOpenKnowledgeFile() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: ({ uid, versionUid }: { uid: number; versionUid?: number }) =>
      getKnowledgeFileUrl(client, uid, versionUid),
    onSuccess: (_file, { uid }) => queryClient.invalidateQueries({ queryKey: knowledgeKeys.document(uid) }),
  });
  const open = useCallback(
    async (uid: number, versionUid?: number) => {
      const tab = window.open('about:blank', '_blank');
      try {
        const file = await mutateAsync({ uid, versionUid });
        if (tab) {
          tab.opener = null;
          tab.location.href = file.url;
        } else {
          window.open(file.url, '_blank', 'noopener,noreferrer');
        }
      } catch (error) {
        tab?.close();
        throw error;
      }
    },
    [mutateAsync]
  );
  return { open, isPending };
}

export function useAcknowledgeKnowledgeMutation() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, versionUid }: { uid: number; versionUid: number }) =>
      acknowledgeKnowledgeDocument(client, uid, versionUid),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: knowledgeKeys.all }),
  });
}

interface SaveKnowledgeDocumentArgs {
  uid?: number;
  input: KnowledgeDocumentInput;
  /** When provided, the file is uploaded and published as a new version. */
  file?: File;
  versionLabel?: string;
  changeSummary?: string;
}

/** Creates/updates a document and, when a file is attached, uploads it and publishes it as the new version. */
export function useSaveKnowledgeDocumentMutation() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ uid, input, file, versionLabel, changeSummary }: SaveKnowledgeDocumentArgs) => {
      const document = uid
        ? await updateKnowledgeDocument(client, uid, input)
        : await createKnowledgeDocument(client, input);
      if (!file) return document;
      const upload = await uploadDocFile(client, file, 'document');
      if (!upload.docId) throw new Error('Upload succeeded but no document id was returned');
      return publishKnowledgeVersion(client, document.uid, {
        docUid: upload.docId,
        versionLabel: versionLabel?.trim() || 'v1.0',
        changeSummary: changeSummary?.trim() || undefined,
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: knowledgeKeys.all }),
  });
}

export function useArchiveKnowledgeDocumentMutation() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, archived }: { uid: number; archived: boolean }) =>
      setKnowledgeDocumentArchived(client, uid, archived),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: knowledgeKeys.all }),
  });
}

export function useCreateKnowledgeDepartmentMutation() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; code: string }) => createKnowledgeDepartment(client, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: knowledgeKeys.all }),
  });
}

export function useKnowledgePublisherMutations() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: knowledgeKeys.all });
  const add = useMutation({
    mutationFn: ({ departmentUid, clerkUserId }: { departmentUid: number; clerkUserId: string }) =>
      addKnowledgePublisher(client, departmentUid, clerkUserId),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: ({ departmentUid, publisherUid }: { departmentUid: number; publisherUid: number }) =>
      removeKnowledgePublisher(client, departmentUid, publisherUid),
    onSuccess: invalidate,
  });
  return { add, remove };
}
