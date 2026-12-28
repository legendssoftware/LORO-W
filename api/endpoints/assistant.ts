import type { AxiosInstance } from 'axios';
import type {
  AssistantChatRequest,
  AssistantChatResponse,
  AssistantDeliverRequest,
  AssistantDeliverResponse,
} from '@/api/types/assistant';

/** The agent may chain several report calls plus LLM turns; the default 20s client timeout is too short. */
const ASSISTANT_CHAT_TIMEOUT_MS = 60_000;
const ASSISTANT_DELIVER_TIMEOUT_MS = 45_000;

/** POST /assistant/chat — ask the AI assistant about data and reports. */
export async function postAssistantChat(
  client: AxiosInstance,
  body: AssistantChatRequest,
): Promise<AssistantChatResponse> {
  const { data } = await client.post<AssistantChatResponse>('/assistant/chat', body, {
    timeout: ASSISTANT_CHAT_TIMEOUT_MS,
    meta: { skipErrorToast: true },
  });
  return data;
}

/** POST /assistant/deliver — email and/or WhatsApp the report PDF to the signed-in user. */
export async function postAssistantDeliver(
  client: AxiosInstance,
  body: AssistantDeliverRequest,
): Promise<AssistantDeliverResponse> {
  const { data } = await client.post<AssistantDeliverResponse>('/assistant/deliver', body, {
    timeout: ASSISTANT_DELIVER_TIMEOUT_MS,
    meta: { skipErrorToast: true },
  });
  return data;
}

/** GET /assistant/reports/:id/pdf — PDF bytes for download / print. */
export async function getAssistantReportPdf(
  client: AxiosInstance,
  reportDraftId: string,
): Promise<Blob> {
  const { data } = await client.get<Blob>(
    `/assistant/reports/${encodeURIComponent(reportDraftId)}/pdf`,
    { responseType: 'blob', timeout: ASSISTANT_DELIVER_TIMEOUT_MS, meta: { skipErrorToast: true } },
  );
  return data;
}
