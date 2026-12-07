'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePatchUserPreferences, useUserPreferences } from '@/api/hooks/use-user';
import { useSessionSync } from '@/api/hooks/use-session-sync';
import { useTokenReady } from '@/api/hooks/use-token-ready';
import type { NotificationTopicPreferences } from '@/api/endpoints/user';

const TOPIC_KEYS = [
  'attendance',
  'tasks',
  'leads',
  'leave',
  'claims',
  'approvals',
  'quotations',
  'targets',
  'system',
] as const;

type TopicKey = (typeof TOPIC_KEYS)[number];

const FREQUENCIES = ['real_time', 'hourly', 'daily', 'weekly', 'disabled'] as const;
type Frequency = (typeof FREQUENCIES)[number];

type PreferenceOverrides = {
  notifications?: boolean;
  emailNotifications?: boolean;
  smsNotifications?: boolean;
  notificationFrequency?: string;
  notificationTopics?: NotificationTopicPreferences;
};

function isFrequency(value: string): value is Frequency {
  return (FREQUENCIES as readonly string[]).includes(value);
}

/**
 * Personal language and notification choices. Saved on the signed-in user, not the organisation.
 */
export function UserNotificationPreferencesSection() {
  const { t } = useTranslation('settings');
  const { isTokenReady } = useTokenReady();
  const { backendUserData } = useSessionSync();
  const userRef = backendUserData?.uid?.toString() ?? backendUserData?.clerkUserId ?? null;
  const preferencesQuery = useUserPreferences(userRef, {
    enabled: !!userRef && isTokenReady,
  });
  const patch = usePatchUserPreferences(userRef);
  const serverPrefs = preferencesQuery.data?.preferences;
  const [overrides, setOverrides] = useState<PreferenceOverrides>({});

  useEffect(() => {
    setOverrides({});
  }, [serverPrefs]);

  if (!userRef) return null;

  const emailOn = readBool(overrides, serverPrefs?.emailNotifications, 'emailNotifications', true);
  const pushOn = readBool(overrides, serverPrefs?.notifications, 'notifications', true);
  const smsOn = readBool(overrides, serverPrefs?.smsNotifications, 'smsNotifications', false);
  const storedFrequency =
    overrides.notificationFrequency ?? serverPrefs?.notificationFrequency ?? 'real_time';
  const frequency: Frequency = isFrequency(storedFrequency) ? storedFrequency : 'real_time';

  function topicOn(key: TopicKey): boolean {
    const overrideTopics = overrides.notificationTopics;
    if (overrideTopics && Object.prototype.hasOwnProperty.call(overrideTopics, key)) {
      return overrideTopics[key] !== false;
    }
    return serverPrefs?.notificationTopics?.[key] !== false;
  }

  function save(next: PreferenceOverrides, previous: PreferenceOverrides) {
    setOverrides((current) => mergeOverrides(current, next));
    patch.mutate(next, {
      onError: () => {
        setOverrides((current) => mergeOverrides(current, previous));
        toast.error(t('saveFailed'));
      },
    });
  }

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-foreground">{t('personalNotifications.title')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('personalNotifications.description')}</p>

      {!preferencesQuery.isSuccess && !preferencesQuery.isError ? (
        <p className="mt-4 text-sm text-muted-foreground">{t('personalNotifications.loading')}</p>
      ) : preferencesQuery.isError && !serverPrefs ? (
        <p className="mt-4 text-sm text-muted-foreground">{t('saveFailed')}</p>
      ) : (
        <div className="mt-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">{t('yourLanguage')}</p>
              <p className="text-sm text-muted-foreground">{t('yourLanguageDescription')}</p>
            </div>
            <LanguageSwitcher />
          </div>

          <PreferenceSwitch
            id="user-push-notifications"
            label={t('notifications.label')}
            description={t('notifications.description')}
            checked={pushOn}
            onCheckedChange={(checked) =>
              save({ notifications: checked }, { notifications: pushOn })
            }
          />
          <PreferenceSwitch
            id="user-email-notifications"
            label={t('emailNotifications.label')}
            description={t('emailNotifications.description')}
            checked={emailOn}
            onCheckedChange={(checked) =>
              save({ emailNotifications: checked }, { emailNotifications: emailOn })
            }
          />
          <PreferenceSwitch
            id="user-sms-notifications"
            label={t('smsNotifications.label')}
            description={t('smsNotifications.description')}
            checked={smsOn}
            onCheckedChange={(checked) =>
              save({ smsNotifications: checked }, { smsNotifications: smsOn })
            }
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Label htmlFor="user-notification-frequency">{t('notificationFrequency.label')}</Label>
              <p className="text-sm text-muted-foreground">{t('notificationFrequency.description')}</p>
            </div>
            <Select
              value={frequency}
              onValueChange={(value) =>
                save({ notificationFrequency: value }, { notificationFrequency: frequency })
              }
            >
              <SelectTrigger id="user-notification-frequency" className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FREQUENCIES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {t(`notificationFrequency.${option}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="border-t border-border pt-5">
            <h3 className="text-sm font-semibold text-foreground">{t('notificationTopics.heading')}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('notificationTopics.description')}</p>
            {!emailOn ? (
              <p className="mt-2 text-sm text-muted-foreground">{t('personalNotifications.emailOffHint')}</p>
            ) : null}
            <div className="mt-4 flex flex-col gap-4">
              {TOPIC_KEYS.map((key) => (
                <PreferenceSwitch
                  key={key}
                  id={`user-topic-${key}`}
                  label={t(`notificationTopics.${key}.label`)}
                  description={t(`notificationTopics.${key}.description`)}
                  checked={topicOn(key)}
                  disabled={!emailOn}
                  onCheckedChange={(checked) =>
                    save(
                      { notificationTopics: { [key]: checked } },
                      { notificationTopics: { [key]: topicOn(key) } },
                    )
                  }
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function readBool(
  overrides: PreferenceOverrides,
  stored: boolean | undefined,
  key: 'notifications' | 'emailNotifications' | 'smsNotifications',
  whenMissing: boolean,
): boolean {
  if (Object.prototype.hasOwnProperty.call(overrides, key) && overrides[key] !== undefined) {
    return Boolean(overrides[key]);
  }
  return typeof stored === 'boolean' ? stored : whenMissing;
}

function mergeOverrides(current: PreferenceOverrides, next: PreferenceOverrides): PreferenceOverrides {
  const topics = next.notificationTopics
    ? { ...current.notificationTopics, ...next.notificationTopics }
    : current.notificationTopics;
  return { ...current, ...next, ...(topics ? { notificationTopics: topics } : {}) };
}

function PreferenceSwitch({
  id,
  label,
  description,
  checked,
  disabled,
  onCheckedChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
    </div>
  );
}
