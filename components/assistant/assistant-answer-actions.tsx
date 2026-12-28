'use client';

import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { MailIcon, MessageCircleIcon, PrinterIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAssistantDeliver, useAssistantPdf } from '@/api/hooks/use-assistant';
import type { AssistantChannelResult, AssistantDeliveryChannel } from '@/api/types/assistant';

type AssistantAnswerActionsProps = {
  reportDraftId: string;
};

/** Email / WhatsApp / Print buttons under each assistant answer. Recipients are always the signed-in user. */
export function AssistantAnswerActions({ reportDraftId }: AssistantAnswerActionsProps) {
  const { t } = useTranslation('common');
  const deliver = useAssistantDeliver();
  const pdf = useAssistantPdf();
  const pendingChannel = deliver.isPending ? deliver.variables?.channels[0] : undefined;

  const report = (channel: AssistantDeliveryChannel, result: AssistantChannelResult | undefined) => {
    if (result?.sent) {
      toast.success(t(channel === 'email' ? 'assistant.sentEmail' : 'assistant.sentWhatsapp'));
      return;
    }
    toast.error(result?.error ?? t('assistant.deliveryFailed'));
  };

  const send = (channel: AssistantDeliveryChannel) => {
    deliver.mutate(
      { reportDraftId, channels: [channel] },
      {
        onSuccess: (data) => report(channel, data[channel]),
        onError: (error) => toast.error(error.message || t('assistant.deliveryFailed')),
      },
    );
  };

  const print = () => {
    pdf.mutate(reportDraftId, {
      onError: (error) => toast.error(error.message || t('assistant.pdfFailed')),
    });
  };

  return (
    <div className="flex flex-wrap gap-2 pt-1" role="group" aria-label={t('assistant.actionsLabel')}>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => send('email')}
        disabled={deliver.isPending}
        aria-busy={pendingChannel === 'email'}
      >
        <MailIcon aria-hidden />
        {pendingChannel === 'email' ? t('assistant.sending') : t('assistant.emailMe')}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => send('whatsapp')}
        disabled={deliver.isPending}
        aria-busy={pendingChannel === 'whatsapp'}
      >
        <MessageCircleIcon aria-hidden />
        {pendingChannel === 'whatsapp' ? t('assistant.sending') : t('assistant.whatsappMe')}
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={print} disabled={pdf.isPending} aria-busy={pdf.isPending}>
        <PrinterIcon aria-hidden />
        {pdf.isPending ? t('assistant.preparingPdf') : t('assistant.printPdf')}
      </Button>
    </div>
  );
}
