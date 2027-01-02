'use client';

import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { usePathname } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { useTranslation } from 'react-i18next';
import { SendIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Message, MessageContent } from '@/components/ui/message';
import { Bubble, BubbleContent } from '@/components/ui/bubble';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@/components/ui/message-scroller';
import { useAssistantChat } from '@/api/hooks/use-assistant';
import { useSessionSync } from '@/api/hooks';
import { assistantFirstName, assistantTimeOfDay } from '@/lib/assistant/greeting';
import { toAssistantHistory, useAssistantStore, type AssistantMessage } from '@/store/assistant-store';
import { AssistantAnswer } from './assistant-answer';
import { AssistantMark } from './assistant-mark';

const MAX_MESSAGE_CHARS = 2_000;
// Dashboard report suggestions naming Sales trends, Performance (Targets), Store YTD, and Travel.
const SUGGESTION_KEYS = [
  'assistant.suggestions.salesTrends',
  'assistant.suggestions.targets',
  'assistant.suggestions.storeYtd',
  'assistant.suggestions.myTravel',
] as const;

function MessageRow({ message }: { message: AssistantMessage }) {
  switch (message.role) {
    case 'user':
      return (
        <Message align="end">
          <MessageContent>
            <Bubble align="end">
              <BubbleContent className="whitespace-pre-wrap">{message.content}</BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      );
    case 'assistant':
      return (
        <Message>
          <MessageContent>
            <Bubble variant="ghost" className="w-full">
              <BubbleContent className="w-full">
                <AssistantAnswer answer={message.answer} />
              </BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      );
    case 'error':
      return (
        <Message>
          <MessageContent>
            <Bubble variant="destructive">
              <BubbleContent role="alert">{message.content}</BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      );
    default: {
      const _exhaustive: never = message;
      return _exhaustive;
    }
  }
}

function EmptyState({ onPick }: { onPick: (text: string) => void }) {
  const { t } = useTranslation('common');
  const { user } = useUser();
  const { backendUserData } = useSessionSync();
  const firstName =
    assistantFirstName(user?.firstName) ?? assistantFirstName(backendUserData?.name);
  const period = assistantTimeOfDay(new Date());
  const greeting = firstName
    ? t(`assistant.greeting.${period}`, { name: firstName })
    : t(`assistant.greeting.${period}Plain`);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-4 py-6 text-center md:py-8">
      <div className="flex size-14 items-center justify-center rounded-full bg-primary/10">
        <AssistantMark className="h-9" />
      </div>
      <div className="flex max-w-md flex-col gap-1.5">
        <p className="text-lg font-semibold">{greeting}</p>
        <p className="text-sm text-muted-foreground">{t('assistant.intro')}</p>
      </div>
      <div className="flex w-full max-w-md flex-col gap-2 md:max-w-none md:flex-row md:flex-wrap md:justify-center">
        {SUGGESTION_KEYS.map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant="secondary"
            className="h-auto min-h-11 w-full whitespace-normal px-3 py-2 md:min-h-8 md:w-auto"
            onClick={() => onPick(t(key))}
          >
            {t(key)}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** Chat body: scrolling transcript, suggested prompts and composer. */
export function AssistantPanel() {
  const { t } = useTranslation('common');
  const pathname = usePathname();
  const [draft, setDraft] = useState('');
  const messages = useAssistantStore((state) => state.messages);
  const addUserMessage = useAssistantStore((state) => state.addUserMessage);
  const addAnswer = useAssistantStore((state) => state.addAnswer);
  const addError = useAssistantStore((state) => state.addError);
  const chat = useAssistantChat();

  const ask = (text: string) => {
    const message = text.trim().slice(0, MAX_MESSAGE_CHARS);
    if (!message || chat.isPending) return;
    const history = toAssistantHistory(useAssistantStore.getState().messages);
    addUserMessage(message);
    setDraft('');
    chat.mutate(
      { message, history, pagePath: pathname ?? undefined },
      {
        onSuccess: addAnswer,
        onError: (error) => addError(error.message || t('assistant.chatFailed')),
      },
    );
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(draft);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      ask(draft);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {messages.length === 0 && !chat.isPending ? (
        <EmptyState onPick={ask} />
      ) : (
        <MessageScrollerProvider autoScroll defaultScrollPosition="end">
          <MessageScroller className="flex-1">
            <MessageScrollerViewport aria-label={t('assistant.transcriptLabel')} className="px-4">
              <MessageScrollerContent className="gap-5 py-4" aria-live="polite">
                {messages.map((message) => (
                  <MessageScrollerItem key={message.id} messageId={message.id} scrollAnchor={message.role === 'user'}>
                    <MessageRow message={message} />
                  </MessageScrollerItem>
                ))}
                {chat.isPending ? (
                  <MessageScrollerItem messageId="pending">
                    <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                      <AssistantMark className="h-4 animate-pulse" />
                      {t('assistant.thinking')}
                    </p>
                  </MessageScrollerItem>
                ) : null}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
      )}
      <form
        onSubmit={onSubmit}
        className="flex items-end gap-2 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <Textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t('assistant.placeholder')}
          aria-label={t('assistant.placeholder')}
          maxLength={MAX_MESSAGE_CHARS}
          rows={2}
          className="max-h-40 min-h-10 resize-none text-base md:text-sm"
        />
        <Button
          type="submit"
          size="icon"
          className="size-11 md:size-9"
          disabled={!draft.trim() || chat.isPending}
          aria-label={t('assistant.send')}
        >
          <SendIcon aria-hidden />
        </Button>
      </form>
    </div>
  );
}
