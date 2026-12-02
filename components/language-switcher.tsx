'use client';

import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLanguagePreference } from '@/components/i18n-provider';
import { isLanguageChoice, LANGUAGE_CHOICES } from '@/lib/i18n/resolve-locale';
import { cn } from '@/lib/utils';

type LanguageSwitcherProps = {
  id?: string;
  /** Flat trigger: no border, background, or extra padding (landing header). */
  variant?: 'default' | 'flat';
  className?: string;
};

export function LanguageSwitcher({
  id,
  variant = 'default',
  className,
}: LanguageSwitcherProps) {
  const { preference, setPreference } = useLanguagePreference();
  const { t } = useTranslation('common');
  const value = isLanguageChoice(preference) ? preference : 'auto';
  const isFlat = variant === 'flat';

  return (
    <Select value={value} onValueChange={setPreference}>
      <SelectTrigger
        id={id}
        aria-label={t('language')}
        size="sm"
        className={cn(
          isFlat
            ? 'h-auto! w-auto min-w-0 border-0 bg-transparent px-0 py-0 shadow-none ring-0 focus-visible:ring-0 focus-visible:border-transparent text-muted-foreground hover:text-foreground hover:bg-transparent dark:bg-transparent dark:hover:bg-transparent dark:bg-transparent'
            : 'w-[6.25rem]',
          className,
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LANGUAGE_CHOICES.map((choice) => (
          <SelectItem key={choice.value} value={choice.value}>
            {choice.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
