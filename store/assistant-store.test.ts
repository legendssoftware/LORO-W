import { beforeEach, describe, expect, it } from 'vitest';
import { ASSISTANT_HISTORY_LIMIT, toAssistantHistory, useAssistantStore } from '@/store/assistant-store';
import type { AssistantChatResponse } from '@/api/types/assistant';

function answer(id: string, markdown = 'Revenue is up'): AssistantChatResponse {
  return {
    reportDraftId: id,
    title: 'Report',
    question: 'q',
    markdown,
    tables: [],
    chart: null,
    sources: [],
    generatedAtIso: '2026-12-20T08:00:00.000Z',
  };
}

describe('useAssistantStore', () => {
  beforeEach(() => {
    useAssistantStore.setState({ open: false, messages: [] });
  });

  it('toggles open state', () => {
    useAssistantStore.getState().toggleOpen();
    expect(useAssistantStore.getState().open).toBe(true);
    useAssistantStore.getState().setOpen(false);
    expect(useAssistantStore.getState().open).toBe(false);
  });

  it('records user, answer and error messages in order and clears them', () => {
    const store = useAssistantStore.getState();
    store.addUserMessage('How are sales?');
    store.addAnswer(answer('a1'));
    store.addError('Timed out');

    const roles = useAssistantStore.getState().messages.map((m) => m.role);
    expect(roles).toEqual(['user', 'assistant', 'error']);
    expect(useAssistantStore.getState().messages[1].id).toBe('a1');

    useAssistantStore.getState().clear();
    expect(useAssistantStore.getState().messages).toEqual([]);
  });
});

describe('toAssistantHistory', () => {
  it('drops errors and keeps the most recent turns only', () => {
    const store = useAssistantStore.getState();
    for (let i = 0; i < 8; i++) {
      store.addUserMessage(`q${i}`);
      store.addAnswer(answer(`a${i}`, `answer ${i}`));
    }
    store.addError('boom');

    const history = toAssistantHistory(useAssistantStore.getState().messages);
    expect(history).toHaveLength(ASSISTANT_HISTORY_LIMIT);
    expect(history.every((turn) => turn.role === 'user' || turn.role === 'assistant')).toBe(true);
    expect(history.at(-1)).toEqual({ role: 'assistant', content: 'answer 7' });
  });
});
