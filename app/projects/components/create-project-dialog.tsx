'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import toast from 'react-hot-toast';
import type {
  CreateClientProjectPayload,
  ClientProjectAddress,
} from '@/api/types/client-portal';
import { createClientProject } from '@/api/endpoints/client-portal';
import { useApiClient } from '@/api/hooks/use-api-client';
import { LINKED_CLIENT_FULL_PROFILE_QUERY_KEY } from '@/api/hooks/use-linked-client-profile';
import {
  PROJECT_PRIORITY_VALUES,
  PROJECT_STATUS_VALUES,
  PROJECT_TYPE_VALUES,
} from '@/lib/project-constants';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Ban,
  Building,
  Building2,
  Check,
  CircleCheck,
  CircleDot,
  ClipboardList,
  Clock,
  Eye,
  Factory,
  FolderKanban,
  Hammer,
  Hospital,
  Hotel,
  House,
  Landmark,
  Minus,
  Pause,
  Pencil,
  Play,
  School,
  Search,
  ShoppingBag,
  Siren,
  Store,
  Utensils,
  Warehouse,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import {
  FormDateButton,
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
import { formPlaceholder } from '@/lib/form-placeholders';

const PROJECT_TYPE_ICONS: Record<(typeof PROJECT_TYPE_VALUES)[number], LucideIcon> = {
  residential_house: House,
  commercial_building: Building2,
  industrial_facility: Factory,
  retail_space: Store,
  office_building: Building,
  warehouse: Warehouse,
  hotel: Hotel,
  restaurant: Utensils,
  hospital: Hospital,
  school: School,
  apartment_complex: Building2,
  shopping_center: ShoppingBag,
  infrastructure: Landmark,
  renovation: Hammer,
  maintenance: Wrench,
  other: CircleDot,
};

const PROJECT_STATUS_ICONS: Record<(typeof PROJECT_STATUS_VALUES)[number], LucideIcon> = {
  planning: ClipboardList,
  design: Pencil,
  approved: Check,
  sourcing: Search,
  in_progress: Play,
  on_hold: Pause,
  completed: CircleCheck,
  cancelled: Ban,
  delayed: Clock,
  review: Eye,
};

const PROJECT_PRIORITY_ICONS: Record<(typeof PROJECT_PRIORITY_VALUES)[number], LucideIcon> = {
  low: ArrowDown,
  medium: Minus,
  high: ArrowUp,
  urgent: AlertTriangle,
  critical: Siren,
};

const optionalNumber = z.string().optional().or(z.literal(''));

function parseOptionalNumber(value?: string): number | undefined {
  if (value == null || value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isNaN(n) ? undefined : n;
}

const addressSchema = z.object({
  street: z.string().optional().or(z.literal('')),
  suburb: z.string().optional().or(z.literal('')),
  city: z.string().optional().or(z.literal('')),
  state: z.string().optional().or(z.literal('')),
  country: z.string().optional().or(z.literal('')),
  postalCode: z.string().optional().or(z.literal('')),
});

const projectFormSchema = z
  .object({
    name: z.string().min(1, 'Project name is required'),
    description: z.string().optional().or(z.literal('')),
    status: z.enum(PROJECT_STATUS_VALUES),
    type: z.enum(PROJECT_TYPE_VALUES),
    priority: z.enum(PROJECT_PRIORITY_VALUES),
    progressPercentage: optionalNumber,
    budget: optionalNumber,
    currentSpent: optionalNumber,
    value: optionalNumber,
    totalCost: optionalNumber,
    currency: z.string().optional().or(z.literal('')),
    startDate: z.string().optional().or(z.literal('')),
    endDate: z.string().optional().or(z.literal('')),
    expectedCompletionDate: z.string().optional().or(z.literal('')),
    contactEmail: z
      .union([z.literal(''), z.string().email('Enter a valid email')])
      .optional(),
    contactPhone: z.string().optional().or(z.literal('')),
    address: addressSchema,
    latitude: optionalNumber,
    longitude: optionalNumber,
    requirements: z.string().optional().or(z.literal('')),
    tags: z.string().optional().or(z.literal('')),
    notes: z.string().optional().or(z.literal('')),
    linkedInvoices: z.string().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    const budget = parseOptionalNumber(data.budget);
    const spent = parseOptionalNumber(data.currentSpent);
    if (budget != null && spent != null && spent > budget) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Spent cannot exceed budget',
        path: ['currentSpent'],
      });
    }
  });

type ProjectFormValues = z.infer<typeof projectFormSchema>;

const PROJECT_STEPS: StepDefinition[] = [
  {
    id: 'basic',
    label: 'Basic',
    fields: ['name', 'description', 'status', 'type', 'priority', 'progressPercentage'],
  },
  {
    id: 'financials',
    label: 'Financials',
    fields: ['budget', 'currentSpent', 'value', 'totalCost', 'currency'],
  },
  { id: 'timeline', label: 'Timeline', fields: ['startDate', 'endDate', 'expectedCompletionDate'] },
  { id: 'contact', label: 'Contact', fields: ['contactEmail', 'contactPhone'] },
  { id: 'location', label: 'Location', fields: ['address', 'latitude', 'longitude'] },
  {
    id: 'additional',
    label: 'Additional',
    fields: ['requirements', 'tags', 'linkedInvoices', 'notes'],
  },
];

function defaultFormValues(): ProjectFormValues {
  return {
    name: '',
    description: '',
    status: 'planning',
    type: 'other',
    priority: 'medium',
    progressPercentage: '',
    budget: '',
    currentSpent: '',
    value: '',
    totalCost: '',
    currency: 'ZAR',
    startDate: '',
    endDate: '',
    expectedCompletionDate: '',
    contactEmail: '',
    contactPhone: '',
    address: {
      street: '',
      suburb: '',
      city: '',
      state: '',
      country: '',
      postalCode: '',
    },
    latitude: '',
    longitude: '',
    requirements: '',
    tags: '',
    notes: '',
    linkedInvoices: '',
  };
}

function splitList(value?: string): string[] | undefined {
  if (!value?.trim()) return undefined;
  const items = value
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

function buildAddress(
  address: ProjectFormValues['address']
): ClientProjectAddress | undefined {
  const trimmed = {
    street: address.street?.trim() || undefined,
    suburb: address.suburb?.trim() || undefined,
    city: address.city?.trim() || undefined,
    state: address.state?.trim() || undefined,
    country: address.country?.trim() || undefined,
    postalCode: address.postalCode?.trim() || undefined,
  };
  const hasValue = Object.values(trimmed).some(Boolean);
  return hasValue ? trimmed : undefined;
}

function toIsoDate(value?: string): string | undefined {
  if (!value?.trim()) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

function valuesToPayload(values: ProjectFormValues): CreateClientProjectPayload {
  const payload: CreateClientProjectPayload = {
    name: values.name.trim(),
  };

  const description = values.description?.trim();
  if (description) payload.description = description;

  payload.status = values.status;
  payload.type = values.type;
  payload.priority = values.priority;

  const budget = parseOptionalNumber(values.budget);
  if (budget != null) payload.budget = budget;

  const currentSpent = parseOptionalNumber(values.currentSpent);
  if (currentSpent != null) payload.currentSpent = currentSpent;

  const value = parseOptionalNumber(values.value);
  if (value != null) payload.value = value;

  const totalCost = parseOptionalNumber(values.totalCost);
  if (totalCost != null) payload.totalCost = totalCost;

  const currency = values.currency?.trim();
  if (currency) payload.currency = currency;

  const progressPercentage = parseOptionalNumber(values.progressPercentage);
  if (progressPercentage != null) {
    payload.progressPercentage = progressPercentage;
  }

  const startDate = toIsoDate(values.startDate);
  if (startDate) payload.startDate = startDate;

  const endDate = toIsoDate(values.endDate);
  if (endDate) payload.endDate = endDate;

  const expectedCompletionDate = toIsoDate(values.expectedCompletionDate);
  if (expectedCompletionDate) payload.expectedCompletionDate = expectedCompletionDate;

  const contactEmail = values.contactEmail?.trim();
  if (contactEmail) payload.contactEmail = contactEmail;

  const contactPhone = values.contactPhone?.trim();
  if (contactPhone) payload.contactPhone = contactPhone;

  const address = buildAddress(values.address);
  if (address) payload.address = address;

  const latitude = parseOptionalNumber(values.latitude);
  if (latitude != null) payload.latitude = latitude;

  const longitude = parseOptionalNumber(values.longitude);
  if (longitude != null) payload.longitude = longitude;

  const requirements = splitList(values.requirements);
  if (requirements) payload.requirements = requirements;

  const tags = splitList(values.tags);
  if (tags) payload.tags = tags;

  const notes = values.notes?.trim();
  if (notes) payload.notes = notes;

  const linkedInvoices = splitList(values.linkedInvoices);
  if (linkedInvoices) payload.linkedInvoices = linkedInvoices;

  return payload;
}

function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export function CreateProjectDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('screens');
  const { t: tCommon } = useTranslation('common');
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: defaultFormValues(),
  });
  const nav = useStepForm({ form, steps: PROJECT_STEPS, mode: 'create' });
  const stepId = nav.steps[nav.step]?.id;

  useEffect(() => {
    if (!open) return;
    form.reset(defaultFormValues());
  }, [open, form]);

  const createMutation = useMutation({
    mutationFn: (payload: CreateClientProjectPayload) =>
      createClientProject(apiClient, payload),
    onSuccess: () => {
      toast.success('Project created');
      queryClient.invalidateQueries({ queryKey: LINKED_CLIENT_FULL_PROFILE_QUERY_KEY });
      onOpenChange(false);
      form.reset(defaultFormValues());
    },
    onError: () => toast.error('Failed to create project'),
  });

  function onSubmit(values: ProjectFormValues) {
    createMutation.mutate(valuesToPayload(values));
  }

  return (
    <Form {...form}>
      <StepFormDialog
        open={open}
        onOpenChange={onOpenChange}
        icon={FolderKanban}
        title={t('chrome.projects.create')}
        nav={nav}
        onSubmit={form.handleSubmit(onSubmit, nav.handleInvalid)}
        isPending={createMutation.isPending}
        submitLabel="Create"
      >
            {stepId === 'basic' && (
            <FormSection title="Basic">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('forms.projects.name')}</FormLabel>
                    <FormControl>
                      <Input {...field} required placeholder={t('forms.projects.namePlaceholder')} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('forms.projects.description')}</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} placeholder={t('forms.projects.descriptionPlaceholder')} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.status')}</FormLabel>
                      <FormOptionPicker
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder={t('forms.projects.status')}
                        options={PROJECT_STATUS_VALUES.map((status) => ({
                          value: status,
                          label: status.replace(/_/g, ' '),
                          icon: formOptionIcon(PROJECT_STATUS_ICONS[status]),
                        }))}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.type')}</FormLabel>
                      <FormOptionPicker
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder={t('forms.projects.type')}
                        options={PROJECT_TYPE_VALUES.map((type) => ({
                          value: type,
                          label: type.replace(/_/g, ' '),
                          icon: formOptionIcon(PROJECT_TYPE_ICONS[type]),
                        }))}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.priority')}</FormLabel>
                      <FormOptionPicker
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder={t('forms.projects.priority')}
                        options={PROJECT_PRIORITY_VALUES.map((priority) => ({
                          value: priority,
                          label: priority,
                          icon: formOptionIcon(PROJECT_PRIORITY_ICONS[priority]),
                        }))}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="progressPercentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.progress')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          placeholder={formPlaceholder(tCommon, 'zero')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </FormSection>
            )}

            {stepId === 'financials' && (
            <FormSection title="Financials">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="budget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.budget')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          placeholder={formPlaceholder(tCommon, 'zero')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="currentSpent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.spent')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          placeholder={formPlaceholder(tCommon, 'zero')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.value')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          placeholder={formPlaceholder(tCommon, 'zero')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="totalCost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.totalCost')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          placeholder={formPlaceholder(tCommon, 'zero')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.currency')}</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder={t('forms.projects.currencyPlaceholder')} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </FormSection>
            )}

            {stepId === 'timeline' && (
            <FormSection title="Timeline">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.startDate')}</FormLabel>
                      <FormDateButton
                        value={field.value ?? null}
                        onChange={(next) => field.onChange(next ?? '')}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.endDate')}</FormLabel>
                      <FormDateButton
                        value={field.value ?? null}
                        onChange={(next) => field.onChange(next ?? '')}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="expectedCompletionDate"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>{t('forms.projects.expectedCompletion')}</FormLabel>
                      <FormDateButton
                        value={field.value ?? null}
                        onChange={(next) => field.onChange(next ?? '')}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </FormSection>
            )}

            {stepId === 'contact' && (
            <FormSection title="Contact">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="contactEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.contactEmail')}</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} placeholder={formPlaceholder(tCommon, 'email')} />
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
                      <FormLabel>{t('forms.projects.contactPhone')}</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder={formPlaceholder(tCommon, 'landline')} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </FormSection>
            )}

            {stepId === 'location' && (
            <FormSection title="Location">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="address.street"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>{t('forms.projects.street')}</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder={formPlaceholder(tCommon, 'street')} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address.suburb"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.suburb')}</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder={formPlaceholder(tCommon, 'suburb')} />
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
                      <FormLabel>{t('forms.projects.city')}</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder={formPlaceholder(tCommon, 'city')} />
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
                      <FormLabel>{t('forms.projects.province')}</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder={formPlaceholder(tCommon, 'province')} />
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
                      <FormLabel>{t('forms.projects.country')}</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder={formPlaceholder(tCommon, 'country')} />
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
                      <FormLabel>{t('forms.projects.postalCode')}</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder={formPlaceholder(tCommon, 'postalCode')} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="latitude"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('forms.projects.latitude')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="any"
                          placeholder={t('forms.projects.latitudePlaceholder')}
                          {...field}
                        />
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
                      <FormLabel>{t('forms.projects.longitude')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="any"
                          placeholder={t('forms.projects.longitudePlaceholder')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </FormSection>
            )}

            {stepId === 'additional' && (
            <FormSection title="Additional">
              <FormField
                control={form.control}
                name="requirements"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('forms.projects.requirements')}</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        rows={2}
                        placeholder={t('forms.projects.requirementsPlaceholder')}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('forms.projects.tags')}</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder={t('forms.projects.tagsPlaceholder')} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="linkedInvoices"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('forms.projects.linkedInvoices')}</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder={t('forms.projects.linkedInvoicesPlaceholder')} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('forms.projects.notes')}</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} placeholder={t('forms.projects.notesPlaceholder')} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </FormSection>
            )}

      </StepFormDialog>
    </Form>
  );
}
