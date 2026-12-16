'use client';

import { Check, LayoutGrid } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CARD_TEMPLATES, TEMPLATE_DESIGNS } from '@/components/card-builder/card-templates';
import { cn } from '@/lib/utils';

interface TemplatePanelProps {
  selected: string;
  onSelect: (layout: string) => void;
}

/** Right-hand gallery. Choosing a template applies that template's original design. */
export function TemplatePanel({ selected, onSelect }: TemplatePanelProps) {
  const { t } = useTranslation('screens');
  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-border bg-card lg:w-72 lg:border-l">
      <div className="border-b border-border px-5 py-6">
        <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground">{t('pages.cardBuilder.templates.eyebrow')}</p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight">{t('pages.cardBuilder.templates.title')}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{t('pages.cardBuilder.templates.subtitle')}</p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <div className="mb-4 flex items-center justify-between text-[10px] font-semibold tracking-[0.12em] text-muted-foreground">
          <span>{t('pages.cardBuilder.templates.explore')}</span>
          <LayoutGrid size={15} aria-hidden />
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-5">
          {CARD_TEMPLATES.map((template) => {
            const isSelected = selected === template.id;
            const palette = TEMPLATE_DESIGNS[template.id];
            return (
              <button
                key={template.id}
                type="button"
                className="min-w-0 text-left"
                aria-pressed={isSelected}
                onClick={() => onSelect(template.id)}
              >
                <span
                  className={cn(
                    'relative flex h-32 items-center justify-center rounded-lg border border-transparent bg-muted',
                    isSelected && 'border-primary bg-accent',
                  )}
                >
                  <span className="relative h-[104px] w-[62px] overflow-hidden rounded-sm border border-border bg-background">
                    <span className="block h-3.5" style={{ background: palette.primaryColor }} />
                    <span
                      className="absolute left-2 top-4 size-5 rounded-full border-2 border-background"
                      style={{ background: palette.secondaryColor }}
                    />
                    <span className="mx-2 mt-3 block h-1 w-7 rounded-sm" style={{ background: palette.primaryColor }} />
                    <span className="mx-2 mt-1 block h-0.5 w-5 rounded-sm bg-muted-foreground/40" />
                    <span className="mx-2 mt-2 block h-2 w-10 rounded-sm" style={{ background: palette.primaryColor }} />
                  </span>
                  {isSelected ? (
                    <span className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Check size={12} aria-hidden />
                    </span>
                  ) : null}
                </span>
                <strong className="mt-2 block text-[11px]">
                  {t(`pages.cardBuilder.templates.${template.id}.name`, { defaultValue: template.name })}
                </strong>
                <small className="mt-0.5 block truncate text-[10px] text-muted-foreground">{t(`pages.cardBuilder.templates.${template.id}.description`, { defaultValue: template.description })}
                </small>
              </button>
            );
          })}
        </div>
        <p className="mt-6 rounded-lg border border-border bg-muted px-3 py-3 text-[11px] leading-relaxed text-muted-foreground">
          <strong className="text-foreground">{t('pages.cardBuilder.templates.tipBold')}</strong> {t('pages.cardBuilder.templates.tipBody')}
        </p>
      </div>
    </aside>
  );
}
