'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, Loader2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  PERSONAL_DOCUMENT_SLOTS,
  type PersonalDocumentSlotId,
} from '@/lib/user-form/personal-documents';

export interface PersonalDocumentAssignment {
  file: File;
  slotId: PersonalDocumentSlotId;
}

interface PersonalDocumentTypeDialogProps {
  /** Files waiting for a document type; the dialog is open while this is non-empty. */
  files: File[];
  /** Slots that already hold a file, so the dialog can warn that saving replaces it. */
  occupied: ReadonlySet<PersonalDocumentSlotId>;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (assignments: PersonalDocumentAssignment[]) => void;
}

type Choice = PersonalDocumentSlotId | '';

/**
 * Asks the user what each dropped or picked file is before anything is saved.
 * Mount with a `key` that changes per batch so the choices reset.
 */
export function PersonalDocumentTypeDialog({
  files,
  occupied,
  busy,
  onCancel,
  onConfirm,
}: PersonalDocumentTypeDialogProps) {
  const { t } = useTranslation('screens');
  const text = (key: string, defaultValue: string) =>
    t(`chrome.staff.settings.personalDocuments.typeDialog.${key}`, { defaultValue });
  const [choices, setChoices] = useState<Choice[]>(() => files.map(() => ''));

  const chosen = choices.filter((choice): choice is PersonalDocumentSlotId => choice !== '');
  const hasDuplicate = new Set(chosen).size !== chosen.length;
  const isComplete = chosen.length === files.length;

  function setChoice(index: number, value: Choice) {
    setChoices((current) => current.map((choice, i) => (i === index ? value : choice)));
  }

  function save() {
    if (!isComplete || hasDuplicate) return;
    onConfirm(files.map((file, index) => ({ file, slotId: choices[index] as PersonalDocumentSlotId })));
  }

  return (
    <Dialog open={files.length > 0} onOpenChange={(open) => (!open && !busy ? onCancel() : undefined)}>
      <DialogContent className="w-[90vw] max-w-[90vw] gap-4 md:w-full md:max-w-md [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle>{text('title', 'What are these files?')}</DialogTitle>
          <DialogDescription>
            {text('description', 'Choose a document type for each file before it is saved. Pick Other if none of the types fit.')}
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-4">
          {files.map((file, index) => {
            const choice = choices[index];
            return (
              <li key={`${file.name}-${file.size}-${index}`} className="space-y-2">
                <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
                  <FileText className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{file.name}</span>
                </p>
                <Select value={choice} onValueChange={(value) => setChoice(index, value as Choice)}>
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue
                      placeholder={text('placeholder', 'Choose document type')}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {PERSONAL_DOCUMENT_SLOTS.map((slot) => (
                      <SelectItem key={slot.id} value={slot.id}>
                        {t(`chrome.staff.settings.personalDocuments.slots.${slot.id}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {choice && occupied.has(choice) ? (
                  <p className="text-xs text-muted-foreground">
                    {text('replaces', 'This replaces the file already saved under this type.')}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
        {hasDuplicate ? (
          <p className="text-sm text-destructive">
            {text('duplicate', 'Each file needs its own document type. Choose a different type for one of them.')}
          </p>
        ) : null}
        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
            {text('cancel', 'Cancel')}
          </Button>
          <Button type="button" disabled={busy || !isComplete || hasDuplicate} onClick={save}>
            {busy ? <Loader2Icon className="size-4 animate-spin" /> : null}
            {text('save', 'Save documents')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
