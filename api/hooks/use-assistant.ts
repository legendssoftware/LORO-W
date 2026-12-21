'use client';

import { useMutation } from '@tanstack/react-query';
import { useApiClient } from '@/api/hooks/use-api-client';
import {
  getAssistantReportPdf,
  postAssistantChat,
  postAssistantDeliver,
} from '@/api/endpoints/assistant';
import type { AssistantChatRequest, AssistantDeliverRequest } from '@/api/types/assistant';

export function useAssistantChat() {
  const client = useApiClient();
  return useMutation({
    mutationFn: (body: AssistantChatRequest) => postAssistantChat(client, body),
  });
}

export function useAssistantDeliver() {
  const client = useApiClient();
  return useMutation({
    mutationFn: (body: AssistantDeliverRequest) => postAssistantDeliver(client, body),
  });
}

/** Fetches the report PDF and opens it in a new tab for printing / saving. */
export function useAssistantPdf() {
  const client = useApiClient();
  return useMutation({
    mutationFn: async (reportDraftId: string) => {
      const blob = await getAssistantReportPdf(client, reportDraftId);
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const opened = window.open(url, '_blank', 'noopener');
      if (!opened) {
        const link = document.createElement('a');
        link.href = url;
        link.download = `loro-report-${reportDraftId.slice(0, 8)}.pdf`;
        link.click();
      }
      // Give the new tab time to load the blob before revoking it.
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
  });
}
