import { describe, expect, it, vi } from 'vitest';
import type { AxiosInstance } from 'axios';
import { getAssistantReportPdf, postAssistantChat, postAssistantDeliver } from '@/api/endpoints/assistant';

function fakeClient(data: unknown) {
  return {
    post: vi.fn().mockResolvedValue({ data }),
    get: vi.fn().mockResolvedValue({ data }),
  };
}

describe('assistant endpoints', () => {
  it('posts chat with a long timeout and inline error handling', async () => {
    const client = fakeClient({ reportDraftId: 'r1' });
    const result = await postAssistantChat(client as unknown as AxiosInstance, { message: 'hi', history: [] });

    expect(result).toEqual({ reportDraftId: 'r1' });
    expect(client.post).toHaveBeenCalledWith(
      '/assistant/chat',
      { message: 'hi', history: [] },
      { timeout: 60_000, meta: { skipErrorToast: true } },
    );
  });

  it('posts delivery channels', async () => {
    const client = fakeClient({ pdfUrl: null });
    await postAssistantDeliver(client as unknown as AxiosInstance, { reportDraftId: 'r1', channels: ['email'] });
    expect(client.post.mock.calls[0][0]).toBe('/assistant/deliver');
    expect(client.post.mock.calls[0][1]).toEqual({ reportDraftId: 'r1', channels: ['email'] });
  });

  it('requests the PDF as a blob with an encoded id', async () => {
    const client = fakeClient('pdf');
    await getAssistantReportPdf(client as unknown as AxiosInstance, 'a/b');
    expect(client.get).toHaveBeenCalledWith('/assistant/reports/a%2Fb/pdf', expect.objectContaining({ responseType: 'blob' }));
  });
});
