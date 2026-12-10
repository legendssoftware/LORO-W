'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  useCompetitor,
  useCreateCompetitorMutation,
  useUpdateCompetitorMutation,
} from '@/api/hooks';
import type { CompetitorDetail, CreateCompetitorPayload, UpdateCompetitorPayload } from '@/api/types/competitors';
import {
  AlertTriangle,
  Ban,
  Bell,
  CircleCheck,
  CircleOff,
  Eye,
  Handshake,
  GitMerge,
  Shield,
  ShieldAlert,
  Siren,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  FormOptionPicker,
  StepFormDialog,
  formOptionIcon,
  useStepForm,
  type StepDefinition,
} from '@/components/step-form';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { LoadingSpinner } from '@/components/loading-spinner';
import { COMPETITOR_STATUS_VALUES } from '@/lib/competitor-filter-utils';
import { formPlaceholder } from '@/lib/form-placeholders';

const geofenceValues = ['none', 'notify', 'alert', 'restricted'] as const;

const COMPETITOR_STATUS_ICONS = {
  active: CircleCheck,
  inactive: CircleOff,
  acquired: Handshake,
  bankrupt: Ban,
  merged: GitMerge,
  potential: Sparkles,
  watching: Eye,
} as const;

const THREAT_ICONS = {
  none: CircleOff,
  '1': Shield,
  '2': Shield,
  '3': ShieldAlert,
  '4': AlertTriangle,
  '5': Siren,
} as const;

const GEOFENCE_ICONS = {
  none: CircleOff,
  notify: Bell,
  alert: AlertTriangle,
  restricted: Ban,
} as const;

const addressSchema = z.object({
  street: z.string().min(5, 'Street is required (min 5 chars)'),
  suburb: z.string().min(2, 'Suburb is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State / province is required'),
  country: z.string().min(2, 'Country is required'),
  postalCode: z
    .string()
    .regex(/^\d{4}$/, 'South African postal code must be 4 digits'),
});

const competitorFormSchema = z
  .object({
    name: z.string().min(2, 'Name is required'),
    description: z.string().optional().or(z.literal('')),
    website: z.string().optional().or(z.literal('')),
    contactEmail: z.union([z.literal(''), z.string().email('Valid email required')]),
    contactPhone: z.string().optional().or(z.literal('')),
    industry: z.string().optional().or(z.literal('')),
    status: z.enum(COMPETITOR_STATUS_VALUES),
    threatLevelStr: z.enum(['none', '1', '2', '3', '4', '5']),
    isDirect: z.boolean(),
    latitude: z.string().optional().or(z.literal('')),
    longitude: z.string().optional().or(z.literal('')),
    logoUrl: z.string().optional().or(z.literal('')),
    geofenceType: z.enum(geofenceValues),
    geofenceRadiusStr: z.string().optional().or(z.literal('')),
    enableGeofence: z.boolean(),
    address: addressSchema,
  })
  .superRefine((data, ctx) => {
    if (!data.enableGeofence) return;
    const lat = data.latitude?.trim();
    const lng = data.longitude?.trim();
    if (!lat || !lng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Latitude and longitude are required when geofence is enabled',
        path: ['latitude'],
      });
    }
  });

export type CompetitorFormValues = z.infer<typeof competitorFormSchema>;

const COMPETITOR_STEPS: StepDefinition[] = [
  { id: 'basics', label: 'Basics', fields: ['name', 'contactEmail', 'contactPhone', 'website'] },
  {
    id: 'market',
    label: 'Market',
    fields: ['industry', 'status', 'threatLevelStr', 'isDirect', 'description'],
  },
  {
    id: 'location',
    label: 'Location',
    fields: [
      'latitude',
      'longitude',
      'logoUrl',
      'enableGeofence',
      'geofenceType',
      'geofenceRadiusStr',
    ],
  },
  { id: 'address', label: 'Address', fields: ['address'] },
];

const defaultValues: CompetitorFormValues = {
  name: '',
  description: '',
  website: '',
  contactEmail: '',
  contactPhone: '',
  industry: '',
  status: 'active',
  threatLevelStr: 'none',
  isDirect: false,
  latitude: '',
  longitude: '',
  logoUrl: '',
  geofenceType: 'none',
  geofenceRadiusStr: '500',
  enableGeofence: false,
  address: {
    street: '',
    suburb: '',
    city: '',
    state: '',
    country: 'South Africa',
    postalCode: '',
  },
};

function numLikeToString(v: unknown): string {
  if (v == null || v === '') return '';
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v === 'string') {
    const n = Number(v);
    if (Number.isFinite(n)) return String(n);
    return v;
  }
  return '';
}

function detailToFormValues(c: CompetitorDetail): CompetitorFormValues {
  const addr = c.address ?? {};
  const st = typeof c.status === 'string' && COMPETITOR_STATUS_VALUES.includes(c.status as (typeof COMPETITOR_STATUS_VALUES)[number])
    ? (c.status as (typeof COMPETITOR_STATUS_VALUES)[number])
    : 'active';
  const tl =
    typeof c.threatLevel === 'number' &&
    c.threatLevel >= 1 &&
    c.threatLevel <= 5
      ? String(c.threatLevel)
      : 'none';
  const gf = typeof c.geofenceType === 'string' && ['none', 'notify', 'alert', 'restricted'].includes(c.geofenceType)
    ? (c.geofenceType as (typeof geofenceValues)[number])
    : 'none';
  return {
    name: c.name ?? '',
    description: (c.description as string) ?? '',
    website: (c.website as string) ?? '',
    contactEmail: (c.contactEmail as string) ?? '',
    contactPhone: (c.contactPhone as string) ?? '',
    industry: (c.industry as string) ?? '',
    status: st,
    threatLevelStr: tl as 'none' | '1' | '2' | '3' | '4' | '5',
    isDirect: Boolean(c.isDirect),
    latitude: numLikeToString(c.latitude),
    longitude: numLikeToString(c.longitude),
    logoUrl: (c.logoUrl as string) ?? '',
    geofenceType: gf,
    geofenceRadiusStr:
      c.geofenceRadius != null ? String(c.geofenceRadius) : '500',
    enableGeofence: Boolean(c.enableGeofence),
    address: {
      street: (addr.street as string) ?? '',
      suburb: (addr.suburb as string) ?? '',
      city: (addr.city as string) ?? '',
      state: (addr.state as string) ?? '',
      country: (addr.country as string) ?? 'South Africa',
      postalCode: (addr.postalCode as string) ?? '',
    },
  };
}

function parseCoord(s: string): number | undefined {
  const t = s.trim();
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

function valuesToPayload(values: CompetitorFormValues): CreateCompetitorPayload {
  const web = values.website?.trim();
  const threatLevel =
    values.threatLevelStr !== 'none' ? Number(values.threatLevelStr) : undefined;
  const lat = parseCoord(values.latitude ?? '');
  const lng = parseCoord(values.longitude ?? '');
  const radiusRaw = values.geofenceRadiusStr?.trim();
  const geofenceRadius =
    radiusRaw && !Number.isNaN(Number(radiusRaw)) ? Number(radiusRaw) : undefined;

  const base: CreateCompetitorPayload = {
    name: values.name.trim(),
    address: values.address,
    ...(values.description?.trim() ? { description: values.description.trim() } : {}),
    ...(web
      ? { website: web.startsWith('http') ? web : `https://${web}` }
      : {}),
    ...(values.contactEmail?.trim() ? { contactEmail: values.contactEmail.trim().toLowerCase() } : {}),
    ...(values.contactPhone?.trim() ? { contactPhone: values.contactPhone.trim() } : {}),
    ...(values.industry?.trim() ? { industry: values.industry.trim() } : {}),
    status: values.status,
    ...(threatLevel != null && threatLevel >= 1 && threatLevel <= 5 ? { threatLevel } : {}),
    isDirect: values.isDirect,
    ...(lat != null ? { latitude: lat } : {}),
    ...(lng != null ? { longitude: lng } : {}),
    ...(values.logoUrl?.trim() ? { logoUrl: values.logoUrl.trim() } : {}),
    geofenceType: values.geofenceType,
    ...(geofenceRadius != null ? { geofenceRadius } : {}),
    enableGeofence: values.enableGeofence,
  };
  return base;
}

export function CompetitorFormDialog({
  open,
  onOpenChange,
  mode,
  competitorId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  competitorId: number | null;
}) {
  const { t } = useTranslation('screens');
  const { t: tCommon } = useTranslation('common');
  const createMutation = useCreateCompetitorMutation();
  const updateMutation = useUpdateCompetitorMutation();
  const { data: competitorDetail, isLoading: detailLoading } = useCompetitor(
    mode === 'edit' ? competitorId : null,
    { enabled: open && mode === 'edit' && competitorId != null }
  );

  const form = useForm<CompetitorFormValues>({
    resolver: zodResolver(competitorFormSchema),
    defaultValues,
  });
  const nav = useStepForm({ form, steps: COMPETITOR_STEPS, mode });

  useEffect(() => {
    if (!open) return;
    if (mode === 'create') {
      form.reset(defaultValues);
      return;
    }
    if (competitorDetail) {
      form.reset(detailToFormValues(competitorDetail));
    }
  }, [open, mode, competitorDetail, form]);

  function onSubmit(values: CompetitorFormValues) {
    const payload = valuesToPayload(values);

    if (mode === 'create') {
      createMutation.mutate(payload, {
        onSuccess: () => onOpenChange(false),
      });
      return;
    }

    if (competitorId == null) return;
    updateMutation.mutate(
      { id: competitorId, payload: valuesToPayload(values) as UpdateCompetitorPayload },
      { onSuccess: () => onOpenChange(false) }
    );
  }

  const busy = createMutation.isPending || updateMutation.isPending;
  const showSpinner = mode === 'edit' && open && (detailLoading || !competitorDetail);
  const stepId = nav.steps[nav.step]?.id;

  return (
    <Form {...form}>
      <StepFormDialog
        open={open}
        onOpenChange={onOpenChange}
        icon={Swords}
        title={mode === 'create' ? t('chrome.competitors.add') : t('chrome.competitors.edit')}
        nav={nav}
        onSubmit={form.handleSubmit(onSubmit, nav.handleInvalid)}
        isPending={busy}
        submitDisabled={showSpinner}
        submitLabel={mode === 'create' ? 'Create' : 'Save changes'}
      >
        {showSpinner ? (
          <div className="flex flex-col items-center justify-center py-12">
            <LoadingSpinner wrapperClassName="py-8" />
          </div>
        ) : (
                <div className="space-y-4 pb-4 pr-3">
                  {stepId === 'basics' && (
                  <>
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('forms.competitors.name')}</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder={t('forms.competitors.namePlaceholder')} className="border-border bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="contactEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.contactEmail')}</FormLabel>
                          <FormControl>
                            <Input {...field} type="email" placeholder={t('forms.competitors.contactEmailPlaceholder')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="contactPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.contactPhone')}</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder={formPlaceholder(tCommon, 'landline')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('forms.competitors.website')}</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder={t('forms.competitors.urlPlaceholder')} className="border-border bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  </>
                  )}
                  {stepId === 'market' && (
                  <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="industry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.industry')}</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder={t('forms.competitors.industryPlaceholder')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.status')}</FormLabel>
                          <FormOptionPicker
                            value={field.value}
                            onValueChange={field.onChange}
                            placeholder={t('forms.competitors.status')}
                            options={COMPETITOR_STATUS_VALUES.map((status) => ({
                              value: status,
                              label: status,
                              icon: formOptionIcon(COMPETITOR_STATUS_ICONS[status]),
                            }))}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="threatLevelStr"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.threatLevel')}</FormLabel>
                          <FormOptionPicker
                            value={field.value}
                            onValueChange={field.onChange}
                            placeholder={t('forms.competitors.notSet')}
                            options={[
                              { value: 'none', label: 'Not set', icon: formOptionIcon(THREAT_ICONS.none) },
                              ...[1, 2, 3, 4, 5].map((level) => ({
                                value: String(level),
                                label: `${level} / 5`,
                                icon: formOptionIcon(THREAT_ICONS[String(level) as keyof typeof THREAT_ICONS]),
                              })),
                            ]}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="isDirect"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-3">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">{t('forms.competitors.directCompetitor')}</FormLabel>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('forms.competitors.description')}</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            rows={3}
                            placeholder={t('forms.competitors.descriptionPlaceholder')}
                            className="min-h-[72px] resize-y border-border bg-background"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  </>
                  )}
                  {stepId === 'location' && (
                  <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="latitude"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.latitude')}</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder={t('forms.competitors.latitudePlaceholder')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="longitude"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.longitude')}</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder={t('forms.competitors.longitudePlaceholder')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="logoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('forms.competitors.logoUrl')}</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder={t('forms.competitors.urlPlaceholder')} className="border-border bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <p className="pt-2 text-sm font-semibold text-foreground">Geofence</p>
                  <FormField
                    control={form.control}
                    name="enableGeofence"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-3">
                        <FormLabel className="text-base">{t('forms.competitors.enableGeofence')}</FormLabel>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="geofenceType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.geofenceType')}</FormLabel>
                          <FormOptionPicker
                            value={field.value}
                            onValueChange={field.onChange}
                            placeholder={t('forms.competitors.geofenceType')}
                            options={geofenceValues.map((value) => ({
                              value,
                              label: value,
                              icon: formOptionIcon(GEOFENCE_ICONS[value]),
                            }))}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="geofenceRadiusStr"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.radius')}</FormLabel>
                          <FormControl>
                            <Input {...field} type="number" min={100} max={5000} placeholder={t('forms.competitors.radiusPlaceholder')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  </>
                  )}
                  {stepId === 'address' && (
                  <>
                  <FormField
                    control={form.control}
                    name="address.street"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('forms.competitors.street')}</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder={formPlaceholder(tCommon, 'street')} className="border-border bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="address.suburb"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.suburb')}</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder={formPlaceholder(tCommon, 'suburb')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="address.city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.city')}</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder={formPlaceholder(tCommon, 'city')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="address.state"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.province')}</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder={formPlaceholder(tCommon, 'province')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="address.country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.country')}</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder={formPlaceholder(tCommon, 'country')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="address.postalCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('forms.competitors.postalCode')}</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder={formPlaceholder(tCommon, 'postalCode')} className="border-border bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  </>
                  )}
                </div>
        )}
      </StepFormDialog>
    </Form>
  );
}
