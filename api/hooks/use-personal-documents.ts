'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '@/api/hooks/use-api-client';
import {
  getUserDocs,
  removeDoc,
  updateDoc,
  uploadDocFile,
  type UpdateStaffDocBody,
} from '@/api/endpoints/docs';

export const PERSONAL_DOCS_QUERY_KEY = ['docs', 'personal'] as const;

export function useEmployeePersonalDocs(ref: string | null) {
  const client = useApiClient();
  return useQuery({
    queryKey: [...PERSONAL_DOCS_QUERY_KEY, ref],
    queryFn: () => getUserDocs(client, ref as string),
    enabled: Boolean(ref),
    staleTime: 15 * 1000,
  });
}

export function useUploadPersonalDocument(ref: string | null) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { file: File; link: UpdateStaffDocBody }) => {
      const uploaded = await uploadDocFile(client, input.file);
      if (uploaded.docId == null) {
        throw new Error('Upload succeeded but no document id was returned');
      }
      await updateDoc(client, uploaded.docId, {
        ...input.link,
        title: input.link.title || input.file.name,
      });
      return uploaded.docId;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...PERSONAL_DOCS_QUERY_KEY, ref] });
    },
  });
}

export function useRemovePersonalDocument(ref: string | null) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (docId: number) => removeDoc(client, docId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...PERSONAL_DOCS_QUERY_KEY, ref] });
    },
  });
}
