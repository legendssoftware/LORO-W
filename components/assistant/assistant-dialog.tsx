'use client';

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
import { useAssistantStore } from '@/store/assistant-store';
import { AssistantMark } from './assistant-mark';
import { AssistantPanel } from './assistant-panel';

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

/** Centered chat dialog opened from the floating assistant launcher. */
export function AssistantDialog() {
  const { t } = useTranslation('common');
  const open = useAssistantStore((state) => state.open);
  const setOpen = useAssistantStore((state) => state.setOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="flex h-[min(88svh,80vh)] w-[80vw] max-w-[80vw] flex-col gap-0 overflow-hidden p-0 md:w-[80vw] md:max-w-[80vw]">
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
