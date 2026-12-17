'use client';

import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useSaveKnowledgeDocumentMutation } from '@/api/hooks/use-knowledge';
import type {
  KnowledgeAudience,
  KnowledgeDepartment,
  KnowledgeDocument,
  KnowledgeDocumentInput,
  KnowledgeDocumentKind,
} from '@/api/types/knowledge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { FileDropZone } from '@/components/file-drop-zone';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { getQueryErrorMessage } from '@/lib/api/query-error';

type KnowledgeDocumentFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Existing document to edit or publish a new version for; omit to create. */
  document: KnowledgeDocument | null;
  /** Departments the caller can publish to (owning department picker). */
  manageableDepartments: KnowledgeDepartment[];
  /** All departments (audience picker). */
  allDepartments: KnowledgeDepartment[];
  companySuggestions: string[];
  categorySuggestions: string[];
};

type FormState = {
  kind: KnowledgeDocumentKind;
  title: string;
  code: string;
  description: string;
  departmentUid: number | null;
  company: string;
  category: string;
  audience: KnowledgeAudience;
  audienceDepartmentUids: number[];
  requiresAcknowledgement: boolean;
  versionLabel: string;
  changeSummary: string;
};

function suggestNextVersion(label: string | undefined): string {
  if (!label) return 'v1.0';
  const match = /^v?(\d+)(?:\.(\d+))?/i.exec(label.trim());
  if (!match) return '';
  return `v${match[1]}.${Number(match[2] ?? 0) + 1}`;
}

function toFormState(document: KnowledgeDocument | null, fallbackDepartmentUid: number | null): FormState {
  return {
    kind: document?.kind ?? 'policy',
    title: document?.title ?? '',
    code: document?.code ?? '',
    description: document?.description ?? '',
    departmentUid: document?.departmentUid ?? fallbackDepartmentUid,
    company: document?.company ?? '',
    category: document?.category ?? '',
    audience: document?.audience ?? 'all',
    audienceDepartmentUids: document?.audienceDepartmentUids ?? [],
    requiresAcknowledgement: document?.requiresAcknowledgement ?? true,
    versionLabel: suggestNextVersion(document?.currentVersion?.versionLabel),
    changeSummary: '',
  };
}

function isPdf(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

export function KnowledgeDocumentFormDialog({
  open,
  onOpenChange,
  document,
  manageableDepartments,
  allDepartments,
  companySuggestions,
  categorySuggestions,
}: KnowledgeDocumentFormDialogProps) {
  const { t } = useTranslation('screens');
  const save = useSaveKnowledgeDocumentMutation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(() => toFormState(document, manageableDepartments[0]?.uid ?? null));
  const [file, setFile] = useState<File | null>(null);

  const isDatasheet = form.kind === 'datasheet';
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  function toInput(): KnowledgeDocumentInput | null {
    if (!form.title.trim() || form.departmentUid == null) return null;
    return {
      kind: form.kind,
      title: form.title.trim(),
      code: form.code.trim() || undefined,
      description: form.description.trim() || undefined,
      departmentUid: form.departmentUid,
      company: isDatasheet ? form.company.trim() || undefined : undefined,
      category: isDatasheet ? form.category.trim() || undefined : undefined,
      audience: form.audience,
      audienceDepartmentUids: form.audience === 'departments' ? form.audienceDepartmentUids : [],
      requiresAcknowledgement: form.requiresAcknowledgement,
    };
  }

  function submit(publish: boolean) {
    const input = toInput();
    if (!input) {
      toast.error(t('knowledge.settings.titleRequired'));
      return;
    }
    if (publish && !file) {
      fileInputRef.current?.click();
      return;
    }
    save.mutate(
      {
        uid: document?.uid,
        input,
        file: publish ? file ?? undefined : undefined,
        versionLabel: form.versionLabel,
        changeSummary: form.changeSummary,
      },
      {
        onSuccess: () => {
          toast.success(publish ? t('knowledge.settings.published') : t('knowledge.settings.saved'));
          onOpenChange(false);
        },
        onError: (error) => toast.error(getQueryErrorMessage(error, t('knowledge.settings.saveFailed'))),
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{document ? t('knowledge.settings.editDocument') : t('knowledge.settings.newDocument')}</DialogTitle>
          <DialogDescription>{t('knowledge.settings.fileHint')}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="kc-kind">{t('knowledge.settings.fields.kind')}</Label>
            <Select
              value={form.kind}
              onValueChange={(value) => {
                const kind: KnowledgeDocumentKind = value === 'datasheet' ? 'datasheet' : 'policy';
                setForm((prev) => ({ ...prev, kind, requiresAcknowledgement: kind === 'policy' }));
              }}
            >
              <SelectTrigger id="kc-kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="policy">{t('knowledge.settings.kind.policy')}</SelectItem>
                <SelectItem value="datasheet">{t('knowledge.settings.kind.datasheet')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="kc-department">{t('knowledge.settings.fields.department')}</Label>
            <Select
              value={form.departmentUid != null ? String(form.departmentUid) : undefined}
              onValueChange={(value) => set('departmentUid', Number(value))}
            >
              <SelectTrigger id="kc-department">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {manageableDepartments.map((d) => (
                  <SelectItem key={d.uid} value={String(d.uid)}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="kc-title">{t('knowledge.settings.fields.title')}</Label>
            <Input id="kc-title" value={form.title} maxLength={255} onChange={(e) => set('title', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kc-code">{t('knowledge.settings.fields.code')}</Label>
            <Input id="kc-code" value={form.code} maxLength={80} onChange={(e) => set('code', e.target.value)} />
          </div>
          {isDatasheet ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="kc-company">{t('knowledge.settings.fields.company')}</Label>
                <Input
                  id="kc-company"
                  list="kc-company-options"
                  value={form.company}
                  maxLength={120}
                  onChange={(e) => set('company', e.target.value)}
                />
                <datalist id="kc-company-options">
                  {companySuggestions.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div className="space-y-2">
                <Label htmlFor="kc-category">{t('knowledge.settings.fields.category')}</Label>
                <Input
                  id="kc-category"
                  list="kc-category-options"
                  value={form.category}
                  maxLength={120}
                  onChange={(e) => set('category', e.target.value)}
                />
                <datalist id="kc-category-options">
                  {categorySuggestions.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </>
          ) : null}
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="kc-description">{t('knowledge.settings.fields.description')}</Label>
            <Textarea
              id="kc-description"
              rows={2}
              value={form.description}
              maxLength={4000}
              onChange={(e) => set('description', e.target.value)}
            />
          </div>

          <div className="space-y-3 sm:col-span-2">
            <Label>{t('knowledge.settings.fields.audience')}</Label>
            <RadioGroup
              value={form.audience}
              onValueChange={(value) => set('audience', value === 'departments' ? 'departments' : 'all')}
              className="flex flex-wrap gap-4"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="all" id="kc-audience-all" />
                <Label htmlFor="kc-audience-all" className="font-normal">
                  {t('knowledge.settings.fields.audienceAll')}
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="departments" id="kc-audience-departments" />
                <Label htmlFor="kc-audience-departments" className="font-normal">
                  {t('knowledge.settings.fields.audienceDepartments')}
                </Label>
              </div>
            </RadioGroup>
            {form.audience === 'departments' ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {allDepartments.map((d) => {
                  const checked = form.audienceDepartmentUids.includes(d.uid);
                  return (
                    <label key={d.uid} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(next) =>
                          set(
                            'audienceDepartmentUids',
                            next === true
                              ? [...form.audienceDepartmentUids, d.uid]
                              : form.audienceDepartmentUids.filter((uid) => uid !== d.uid)
                          )
                        }
                      />
                      {d.name}
                    </label>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-3 sm:col-span-2">
            <Switch
              id="kc-requires-ack"
              checked={form.requiresAcknowledgement}
              onCheckedChange={(checked) => set('requiresAcknowledgement', checked)}
            />
            <Label htmlFor="kc-requires-ack">{t('knowledge.settings.fields.requiresAck')}</Label>
          </div>

          <FileDropZone
            accept="application/pdf,.pdf"
            onFiles={([dropped]) => setFile(dropped)}
            className="space-y-2 rounded-lg border border-dashed border-border p-4 sm:col-span-2"
          >
            <Label>{t('knowledge.settings.fields.file')}</Label>
            {document?.currentVersion ? (
              <p className="text-xs text-muted-foreground">
                {t('knowledge.settings.currentFile', { version: document.currentVersion.versionLabel })}
              </p>
            ) : null}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              aria-label={t('knowledge.settings.fields.file')}
              onChange={(e) => {
                const next = e.target.files?.[0] ?? null;
                e.target.value = '';
                if (next && !isPdf(next)) {
                  toast.error(t('knowledge.settings.pdfOnly'));
                  return;
                }
                setFile(next);
              }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Upload className="mr-2 size-4" aria-hidden />
                {t('knowledge.settings.fields.file')}
              </Button>
              {file ? <span className="truncate text-sm">{file.name}</span> : null}
            </div>
            {file ? (
              <div className="grid gap-3 pt-2 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="kc-version">{t('knowledge.settings.fields.versionLabel')}</Label>
                  <Input
                    id="kc-version"
                    value={form.versionLabel}
                    maxLength={40}
                    onChange={(e) => set('versionLabel', e.target.value)}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="kc-change">{t('knowledge.settings.fields.changeSummary')}</Label>
                  <Input
                    id="kc-change"
                    value={form.changeSummary}
                    maxLength={2000}
                    onChange={(e) => set('changeSummary', e.target.value)}
                  />
                </div>
              </div>
            ) : null}
          </FileDropZone>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => submit(false)} disabled={save.isPending}>
            {document?.status === 'published' ? t('actions.save') : t('knowledge.settings.saveDraft')}
          </Button>
          <Button
            type="button"
            className="bg-violet-600 text-white hover:bg-violet-700"
            onClick={() => submit(true)}
            disabled={save.isPending}
          >
            {save.isPending ? t('knowledge.settings.saving') : t('knowledge.settings.saveAndPublish')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
