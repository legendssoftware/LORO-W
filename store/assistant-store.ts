/**
 * Zustand store for the floating AI assistant.
 * Lives outside the page tree so the conversation survives client-side navigation.
 */
import { create } from 'zustand';
import type { AssistantChatResponse, AssistantHistoryTurn } from '@/api/types/assistant';

/** Server keeps the last 10 turns; sending more is wasted bandwidth. */
export const ASSISTANT_HISTORY_LIMIT = 10;

export type AssistantMessage =
  | { id: string; role: 'user'; content: string }
  | { id: string; role: 'assistant'; content: string; answer: AssistantChatResponse }
  | { id: string; role: 'error'; content: string };

interface AssistantStore {
  open: boolean;
  messages: AssistantMessage[];
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  addUserMessage: (content: string) => AssistantMessage;
  addAnswer: (answer: AssistantChatResponse) => void;
  addError: (content: string) => void;
  clear: () => void;
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const useAssistantStore = create<AssistantStore>((set) => ({
  open: false,
  messages: [],
  setOpen: (open) => set({ open }),
  toggleOpen: () => set((state) => ({ open: !state.open })),
  addUserMessage: (content) => {
    const message: AssistantMessage = { id: newId(), role: 'user', content };
    set((state) => ({ messages: [...state.messages, message] }));
    return message;
  },
  addAnswer: (answer) =>
    set((state) => ({
      messages: [...state.messages, { id: answer.reportDraftId, role: 'assistant', content: answer.markdown, answer }],
    })),
  addError: (content) =>
    set((state) => ({ messages: [...state.messages, { id: newId(), role: 'error', content }] })),
  clear: () => set({ messages: [] }),
}));

/**
 * Converts stored messages into the history payload: errors dropped, last N turns only.
 * @param messages Store messages, oldest first
 */
export function toAssistantHistory(messages: readonly AssistantMessage[]): AssistantHistoryTurn[] {
  const turns: AssistantHistoryTurn[] = [];
  for (const message of messages) {
    switch (message.role) {
      case 'user':
      case 'assistant':
        turns.push({ role: message.role, content: message.content });
        break;
      case 'error':
        break;
      default: {
        const _exhaustive: never = message;
        void _exhaustive;
      }
    }
  }
  return turns.slice(-ASSISTANT_HISTORY_LIMIT);
}
