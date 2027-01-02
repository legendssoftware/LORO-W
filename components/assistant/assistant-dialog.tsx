'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAssistantStore } from '@/store/assistant-store';
import { AssistantMark } from './assistant-mark';
import { AssistantPanel } from './assistant-panel';

const ASSISTANT_DIALOG_HEIGHT_VAR = '--assistant-dialog-height';

function NewChatButton() {
  const { t } = useTranslation('common');
  const hasMessages = useAssistantStore((state) => state.messages.length > 0);
  const clear = useAssistantStore((state) => state.clear);
  if (!hasMessages) return null;
  return (
    <Button type="button" size="sm" variant="ghost" onClick={clear} className="h-7 px-2 text-xs">
      <RotateCcwIcon aria-hidden data-icon="inline-start" />
      {t('assistant.newChat')}
    </Button>
  );
}

/** Keep the mobile sheet sized to the visible viewport so the keyboard does not cover the composer. */
function useAssistantVisualViewport(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const root = document.documentElement;
    const viewport = window.visualViewport;

    function syncHeight() {
      const height = viewport?.height ?? window.innerHeight;
      root.style.setProperty(ASSISTANT_DIALOG_HEIGHT_VAR, `${Math.round(height)}px`);
    }

    syncHeight();
    viewport?.addEventListener('resize', syncHeight);
    viewport?.addEventListener('scroll', syncHeight);
    window.addEventListener('resize', syncHeight);

    return () => {
      viewport?.removeEventListener('resize', syncHeight);
      viewport?.removeEventListener('scroll', syncHeight);
      window.removeEventListener('resize', syncHeight);
      root.style.removeProperty(ASSISTANT_DIALOG_HEIGHT_VAR);
    };
  }, [enabled]);
}

/** Chat dialog opened from the floating assistant launcher. Full-screen on phones. */
export function AssistantDialog() {
  const { t } = useTranslation('common');
  const open = useAssistantStore((state) => state.open);
  const setOpen = useAssistantStore((state) => state.setOpen);
  const isMobile = useIsMobile();

  useAssistantVisualViewport(open && isMobile);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        overlayClassName="max-md:bg-black/40 max-md:backdrop-blur-none"
        onOpenAutoFocus={(event) => {
          if (isMobile) event.preventDefault();
        }}
        className="flex h-[min(88svh,80vh)] w-[80vw] max-w-[80vw] flex-col gap-0 overflow-hidden p-0 md:w-[80vw] md:max-w-[80vw] max-md:inset-0 max-md:top-0 max-md:left-0 max-md:h-[var(--assistant-dialog-height,100dvh)] max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none max-md:border-0 max-md:pt-[env(safe-area-inset-top)] max-md:[&_[data-slot=dialog-close]]:top-[max(1rem,env(safe-area-inset-top))]"
      >
        <DialogHeader className="border-b px-4 py-4 pr-12 text-left">
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="flex items-center gap-2">
              <AssistantMark className="h-6" />
              {t('assistant.title')}
            </DialogTitle>
            <NewChatButton />
          </div>
          <DialogDescription className="text-xs">{t('assistant.subtitle')}</DialogDescription>
        </DialogHeader>
        <AssistantPanel />
      </DialogContent>
    </Dialog>
  );
}
