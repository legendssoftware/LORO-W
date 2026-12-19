'use client';

import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TakeoffBuilderContent } from '@/app/takeoff/takeoff-builder-content';

export interface CreateTakeoffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Creates a takeoff from the list without leaving the page. */
export function CreateTakeoffDialog({ open, onOpenChange }: CreateTakeoffDialogProps) {
  const { t } = useTranslation('screens');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[90vw] max-w-[90vw] flex-col overflow-hidden md:w-full md:max-w-7xl">
        <DialogHeader>
          <DialogTitle>{t('takeoff.newTakeoff')}</DialogTitle>
          <DialogDescription>{t('takeoff.createDescription')}</DialogDescription>
        </DialogHeader>
        <TakeoffBuilderContent
          open={open}
          onSaved={() => onOpenChange(false)}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
