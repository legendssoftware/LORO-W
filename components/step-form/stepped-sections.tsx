'use client';

import { Children, isValidElement, useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { clampStep } from './step-form-logic';
import { StepIndicator } from './step-indicator';

export interface SteppedSection {
  id: string;
  label: string;
  content: ReactNode;
  hasError?: boolean;
}

export interface SteppedSectionsProps {
  sections: readonly SteppedSection[];
  /** Controlled active section id. */
  value?: string;
  onValueChange?: (id: string) => void;
  /** Rendered between the indicator and the section body (e.g. a pinned save bar). */
  toolbar?: ReactNode;
  /** Rendered next to Back/Next. */
  footerExtra?: ReactNode;
  /** Always show section names under the numbered circles. */
  showLabels?: boolean;
  indicatorClassName?: string;
  className?: string;
  bodyClassName?: string;
}

/**
 * One section at a time behind a clickable numbered indicator with Back/Next.
 * Inactive sections stay mounted (hidden) so form fields keep their state and registration.
 */
export function SteppedSections({
  sections,
  value,
  onValueChange,
  toolbar,
  footerExtra,
  showLabels = false,
  indicatorClassName,
  className,
  bodyClassName,
}: SteppedSectionsProps) {
  const { t } = useTranslation('screens');
  const rootRef = useRef<HTMLDivElement>(null);
  const skipScroll = useRef(true);
  const [internalId, setInternalId] = useState(sections[0]?.id ?? '');
  const activeId = value ?? internalId;
  const foundIndex = sections.findIndex((s) => s.id === activeId);
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const total = sections.length;

  const select = useCallback(
    (index: number) => {
      const target = sections[clampStep(index, sections.length)];
      if (!target) return;
      if (value === undefined) setInternalId(target.id);
      onValueChange?.(target.id);
    },
    [sections, value, onValueChange]
  );

  const errorSteps = sections.flatMap((s, i) => (s.hasError ? [i] : []));

  useEffect(() => {
    if (!showLabels) return;
    if (skipScroll.current) {
      skipScroll.current = false;
      return;
    }
    rootRef.current?.scrollIntoView({ block: 'start' });
  }, [activeIndex, showLabels]);

  return (
    <div ref={rootRef} className={cn('space-y-4', className)}>
      {total > 1 && (
        <StepIndicator
          steps={sections}
          currentStep={activeIndex}
          onStepClick={select}
          errorSteps={errorSteps}
          showLabels={showLabels}
          className={indicatorClassName}
        />
      )}
      {toolbar}
      <div className={bodyClassName}>
        {sections.map((section, index) => (
          <div
            key={section.id}
            role="region"
            aria-label={section.label}
            hidden={index !== activeIndex}
            className="space-y-4"
          >
            {section.content}
          </div>
        ))}
      </div>
      {total > 1 && (
        <div className="flex flex-nowrap items-center justify-between gap-2 border-t pt-3 sm:gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 shrink-0 px-2 sm:px-3"
            onClick={() => select(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label={t('actions.back')}
          >
            <ChevronLeft className="size-4" aria-hidden />
            <span className="hidden sm:inline">{t('actions.back')}</span>
          </Button>
          <span className="hidden min-w-0 truncate text-xs text-muted-foreground sm:inline">
            {t('stepForm.sectionOf', {
              current: activeIndex + 1,
              total,
              label: sections[activeIndex]?.label ?? '',
            })}
          </span>
          <div className="flex min-w-0 flex-nowrap items-center gap-2">
            {footerExtra}
            <Button
              type="button"
              size="sm"
              className="h-9 shrink-0 bg-violet-600 px-2 text-white hover:bg-violet-700 sm:px-3"
              onClick={() => select(activeIndex + 1)}
              disabled={activeIndex >= total - 1}
              aria-label={t('actions.next')}
            >
              <span className="hidden sm:inline">{t('actions.next')}</span>
              <ChevronRight className="size-4" aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** `SteppedSections` whose active section is kept in `?section=<id>` (survives refresh, shareable). */
export function UrlSteppedSections(props: Omit<SteppedSectionsProps, 'value' | 'onValueChange'>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fromUrl = searchParams.get('section');
  const value = props.sections.some((s) => s.id === fromUrl)
    ? (fromUrl as string)
    : (props.sections[0]?.id ?? '');

  const onValueChange = useCallback(
    (id: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('section', id);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  return <SteppedSections {...props} value={value} onValueChange={onValueChange} />;
}

export interface SectionStepProps {
  id: string;
  label: string;
  hasError?: boolean;
  children: ReactNode;
}

/**
 * Marker child for {@link UrlSectionSteps}. The parent reads these props and
 * renders `children` inside the active step, so this component renders nothing.
 */
export function SectionStep(_props: SectionStepProps) {
  return null;
}

function isSectionStep(node: ReactNode): node is ReactElement<SectionStepProps> {
  return isValidElement(node) && node.type === SectionStep;
}

/**
 * Page-level step view. Direct `SectionStep` children are the steps (kept in
 * `?section=`). Anything else stays mounted outside the hidden panels, so
 * dialogs opened from a step still appear.
 */
export function UrlSectionSteps({
  children,
  ...props
}: Omit<SteppedSectionsProps, 'sections'> & { children: ReactNode }) {
  const nodes = Children.toArray(children);
  const sections: SteppedSection[] = nodes.flatMap((node) => {
    if (!isSectionStep(node)) return [];
    const { id, label, hasError, children: content } = node.props;
    return [{ id, label, hasError, content }];
  });
  const extras = nodes.filter((node) => !isSectionStep(node));

  return (
    <>
      <UrlSteppedSections {...props} sections={sections} />
      {extras}
    </>
  );
}
