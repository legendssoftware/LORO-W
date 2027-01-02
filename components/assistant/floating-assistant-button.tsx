'use client';

import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { useAssistantStore } from '@/store/assistant-store';
import { AssistantAiLoader } from './assistant-ai-loader';
import { AssistantDialog } from './assistant-dialog';
import { AssistantMark } from './assistant-mark';

/** Fixed bottom-right launcher for the AI assistant; mounted once in the signed-in app shell. */
export function FloatingAssistantButton() {
  const { t } = useTranslation('common');
  const open = useAssistantStore((state) => state.open);
  const toggleOpen = useAssistantStore((state) => state.toggleOpen);

  return (
    <>
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={t('assistant.open')}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          'fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 overflow-visible bg-transparent p-0 print:hidden md:right-8 md:bottom-8',
          'transition-transform hover:scale-105',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          open && 'pointer-events-none scale-90 opacity-0',
        )}
      >
        <span className="relative grid place-items-center">
          <AssistantAiLoader size={0.72} paused={open} />
          <AssistantMark className="pointer-events-none absolute z-10 h-8 drop-shadow-md" />
        </span>
      </button>
      <AssistantDialog />
    </>
  );
}
