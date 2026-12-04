'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Banknote,
  Boxes,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Fingerprint,
  Layers,
  Package,
  Ruler,
  Shield,
  Tag,
} from 'lucide-react';
import { ProductImageUploadField } from '@/app/products/product-image-upload-field';
import { IconField, IconInput, IconTextarea } from '@/components/icon-field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  PACKAGE_UNITS,
  PRODUCT_FORM_STEPS,
  PRODUCT_IDENTITY_FIELDS,
  PRODUCT_ORDER_FIELDS,
  PRODUCT_PACK_FIELDS,
  PRODUCT_PALLET_CORE_FIELDS,
  PRODUCT_PALLET_PROMOTION_DATE_FIELDS,
  PRODUCT_PRICE_CORE_FIELDS,
  PRODUCT_PROMOTION_DATE_FIELDS,
  PRODUCT_SPEC_FIELDS,
  PRODUCT_STATUSES,
  PRODUCT_STOCK_FIELDS,
  WARRANTY_UNITS,
  type ProductField,
  type ProductFormValues,
} from '@/lib/product-admin-form';
import { cn } from '@/lib/utils';

const IDENTITY_DESCRIPTION_FIELD = PRODUCT_IDENTITY_FIELDS.find((field) => field.key === 'description');
const IDENTITY_META_FIELDS = PRODUCT_IDENTITY_FIELDS.filter(
  (field) => field.key !== 'name' && field.key !== 'description',
);
const LAST_STEP_INDEX = PRODUCT_FORM_STEPS.length - 1;

function FieldControl({
  field,
  values,
  onChange,
}: {
  field: ProductField;
  values: ProductFormValues;
  onChange: (key: keyof ProductFormValues, value: string) => void;
}) {
  const value = String(values[field.key] ?? '');
  if (field.kind === 'textarea') {
    return (
      <IconField icon={field.icon} label={field.label} className="sm:col-span-3">
        <IconTextarea
          icon={field.icon}
          value={value}
          placeholder={field.placeholder}
          onChange={(event) => onChange(field.key, event.target.value)}
        />
      </IconField>
    );
  }
  return (
    <IconField icon={field.icon} label={field.label}>
      <IconInput
        icon={field.icon}
        type={field.kind === 'number' ? 'number' : field.kind === 'datetime' ? 'datetime-local' : 'text'}
        value={value}
        placeholder={field.placeholder}
        onChange={(event) => onChange(field.key, event.target.value)}
      />
    </IconField>
  );
}

function FormSection({
  title,
  icon: Icon,
  children,
  options,
  optionsFirst = false,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  options?: ReactNode;
  optionsFirst?: boolean;
}) {
  const optionsGrid = options ? <div className="grid gap-3 sm:grid-cols-3">{options}</div> : null;
  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Icon className="size-4 text-muted-foreground" aria-hidden />
        {title}
      </h3>
      {optionsFirst ? optionsGrid : null}
      <div className="grid gap-3 sm:grid-cols-3">{children}</div>
      {!optionsFirst ? optionsGrid : null}
    </section>
  );
}

function IconSelect({
  icon: Icon,
  label,
  value,
  placeholder,
  options,
  onChange,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  placeholder: string;
  options: Array<{ value: string; label: string; icon: LucideIcon }>;
  onChange: (value: string) => void;
}) {
  return (
    <IconField icon={Icon} label={label}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full">
          <Icon className="size-4 text-muted-foreground" aria-hidden />
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <option.icon className="size-4" aria-hidden />
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </IconField>
  );
}

function ToggleRow({
  icon: Icon,
  label,
  checked,
  onChange,
}: {
  icon: LucideIcon;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex h-full min-h-10 items-center justify-between gap-3 rounded-md border px-3 py-2">
      <span className="flex items-center gap-2 text-sm">
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        {label}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

function StepIndicator({
  step,
  onJump,
}: {
  step: number;
  onJump: (index: number) => void;
}) {
  return (
    <nav aria-label="Product form steps" className="flex flex-wrap gap-2">
      {PRODUCT_FORM_STEPS.map((item, index) => {
        const Icon = item.icon;
        const isCurrent = index === step;
        const isComplete = index < step;
        const canJump = isComplete;
        return (
          <button
            key={item.id}
            type="button"
            disabled={!canJump && !isCurrent}
            onClick={() => {
              if (canJump) onJump(index);
            }}
            className={cn(
              'flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition-colors',
              isCurrent && 'border-foreground bg-foreground text-background',
              isComplete && 'border-border bg-muted text-foreground hover:bg-muted/80',
              !isCurrent && !isComplete && 'border-border text-muted-foreground opacity-60',
            )}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span className="font-medium tabular-nums">{index + 1}</span>
            <Icon className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function ProductFormDialog({
  open,
  title,
  values,
  saving,
  canArchive,
  onChange,
  onToggle,
  onClose,
  onSave,
  onArchive,
  onRestore,
}: {
  open: boolean;
  title: string;
  values: ProductFormValues;
  saving: boolean;
  canArchive: boolean;
  onChange: (key: keyof ProductFormValues, value: string) => void;
  onToggle: (key: keyof ProductFormValues, value: boolean) => void;
  onClose: () => void;
  onSave: () => void;
  onArchive: () => void;
  onRestore: () => void;
}) {
  const { t } = useTranslation('screens');
  const [step, setStep] = useState(0);
  const hasName = values.name.trim() !== '';
  const isLastStep = step === LAST_STEP_INDEX;

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  function renderStep() {
    const stepId = PRODUCT_FORM_STEPS[step]?.id;
    switch (stepId) {
      case 'identity':
        return (
          <FormSection
            title="Identity"
            icon={Tag}
            options={
              <ToggleRow
                icon={CircleDot}
                label={t('forms.products.onPromotion')}
                checked={values.isOnPromotion}
                onChange={(checked) => onToggle('isOnPromotion', checked)}
              />
            }
          >
            <IconField icon={Tag} label="Name" className="sm:col-span-3">
              <IconInput
                icon={Tag}
                value={values.name}
                placeholder="e.g. 2kg braai pack"
                onChange={(event) => onChange('name', event.target.value)}
              />
            </IconField>
            <div className="sm:col-span-3">
              <ProductImageUploadField
                label="Product image"
                value={values.imageUrl}
                onChange={(url) => onChange('imageUrl', url)}
                disabled={saving}
              />
            </div>
            {IDENTITY_DESCRIPTION_FIELD ? (
              <FieldControl field={IDENTITY_DESCRIPTION_FIELD} values={values} onChange={onChange} />
            ) : null}
            {IDENTITY_META_FIELDS.map((field) => (
              <FieldControl key={field.key} field={field} values={values} onChange={onChange} />
            ))}
            <IconSelect
              icon={CircleDot}
              label={t('forms.products.status')}
              value={values.status}
              placeholder={t('forms.products.statusPlaceholder')}
              options={PRODUCT_STATUSES}
              onChange={(value) => onChange('status', value)}
            />
            {values.productRef ? (
              <IconField icon={Fingerprint} label={t('forms.products.productReference')}>
                <IconInput
                  icon={Fingerprint}
                  value={values.productRef}
                  placeholder={t('forms.products.productReferencePlaceholder')}
                  readOnly
                />
              </IconField>
            ) : null}
          </FormSection>
        );
      case 'pricingStock':
        return (
          <div className="flex flex-col gap-6">
            <FormSection title="Pricing" icon={Banknote}>
              {PRODUCT_PRICE_CORE_FIELDS.map((field) => (
                <FieldControl key={field.key} field={field} values={values} onChange={onChange} />
              ))}
              {values.isOnPromotion
                ? PRODUCT_PROMOTION_DATE_FIELDS.map((field) => (
                    <FieldControl key={field.key} field={field} values={values} onChange={onChange} />
                  ))
                : null}
            </FormSection>
            <FormSection
              title="Stock"
              icon={Boxes}
              options={
                <>
                  <ToggleRow
                    icon={Package}
                    label={t('forms.products.trackStock')}
                    checked={values.trackStock}
                    onChange={(checked) => onToggle('trackStock', checked)}
                  />
                  <IconSelect
                    icon={Package}
                    label={t('forms.products.packageUnit')}
                    value={values.packageUnit}
                    placeholder={t('forms.products.unitPlaceholder')}
                    options={PACKAGE_UNITS}
                    onChange={(value) => onChange('packageUnit', value)}
                  />
                </>
              }
            >
              {PRODUCT_STOCK_FIELDS.map((field) => (
                <FieldControl key={field.key} field={field} values={values} onChange={onChange} />
              ))}
            </FormSection>
          </div>
        );
      case 'pack':
        return (
          <FormSection title="Pack" icon={Package}>
            {PRODUCT_PACK_FIELDS.map((field) => (
              <FieldControl key={field.key} field={field} values={values} onChange={onChange} />
            ))}
          </FormSection>
        );
      case 'pallet':
        return (
          <FormSection
            title="Pallet"
            icon={Layers}
            optionsFirst
            options={
              <>
                <ToggleRow
                  icon={Layers}
                  label={t('forms.products.palletAvailable')}
                  checked={values.palletAvailable}
                  onChange={(checked) => onToggle('palletAvailable', checked)}
                />
                <ToggleRow
                  icon={CircleDot}
                  label={t('forms.products.palletOnPromotion')}
                  checked={values.palletOnPromotion}
                  onChange={(checked) => onToggle('palletOnPromotion', checked)}
                />
              </>
            }
          >
            {values.palletAvailable ? (
              <>
                <div className="sm:col-span-3">
                  <ProductImageUploadField
                    label="Pallet image"
                    value={values.palletImageUrl}
                    onChange={(url) => onChange('palletImageUrl', url)}
                    disabled={saving}
                  />
                </div>
                {PRODUCT_PALLET_CORE_FIELDS.map((field) => (
                  <FieldControl key={field.key} field={field} values={values} onChange={onChange} />
                ))}
                {values.palletOnPromotion
                  ? PRODUCT_PALLET_PROMOTION_DATE_FIELDS.map((field) => (
                      <FieldControl key={field.key} field={field} values={values} onChange={onChange} />
                    ))
                  : null}
              </>
            ) : (
              <p className="sm:col-span-3 text-sm text-muted-foreground">
                Turn on pallet available to edit pallet pricing, stock, and shipping details.
              </p>
            )}
          </FormSection>
        );
      case 'specsOrder':
        return (
          <div className="flex flex-col gap-6">
            <FormSection
              title="Specifications"
              icon={Ruler}
              options={
                <>
                  <IconSelect
                    icon={Shield}
                    label={t('forms.products.warrantyUnit')}
                    value={values.warrantyUnit}
                    placeholder={t('forms.products.unitPlaceholder')}
                    options={WARRANTY_UNITS}
                    onChange={(value) => onChange('warrantyUnit', value)}
                  />
                  <ToggleRow
                    icon={Package}
                    label={t('forms.products.fragile')}
                    checked={values.isFragile}
                    onChange={(checked) => onToggle('isFragile', checked)}
                  />
                  <ToggleRow
                    icon={Shield}
                    label={t('forms.products.specialHandling')}
                    checked={values.requiresSpecialHandling}
                    onChange={(checked) => onToggle('requiresSpecialHandling', checked)}
                  />
                </>
              }
            >
              {PRODUCT_SPEC_FIELDS.map((field) => (
                <FieldControl key={field.key} field={field} values={values} onChange={onChange} />
              ))}
            </FormSection>
            <FormSection title="Order rules" icon={Boxes}>
              {PRODUCT_ORDER_FIELDS.map((field) => (
                <FieldControl key={field.key} field={field} values={values} onChange={onChange} />
              ))}
            </FormSection>
          </div>
        );
      case undefined:
        return null;
      default: {
        const _exhaustive: never = stepId;
        return _exhaustive;
      }
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
        <div className="flex shrink-0 flex-col gap-3 border-b px-6 pt-6 pb-4">
          <DialogHeader className="space-y-0">
            <DialogTitle className="flex items-center gap-2">
              <Package className="size-4" aria-hidden />
              {title}
            </DialogTitle>
          </DialogHeader>
          <StepIndicator step={step} onJump={setStep} />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{renderStep()}</div>

        <DialogFooter className="shrink-0 gap-2 border-t px-6 py-4 sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {isLastStep && canArchive ? (
              <>
                <Button type="button" variant="outline" onClick={onArchive}>
                  Archive
                </Button>
                <Button type="button" variant="outline" onClick={onRestore}>
                  Restore
                </Button>
              </>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {step > 0 ? (
              <Button type="button" variant="outline" onClick={() => setStep((current) => current - 1)}>
                <ChevronLeft className="size-4" aria-hidden />
                Back
              </Button>
            ) : null}
            {isLastStep ? (
              <Button type="button" disabled={saving || !hasName} onClick={onSave}>
                Save
              </Button>
            ) : (
              <Button
                type="button"
                disabled={step === 0 && !hasName}
                onClick={() => setStep((current) => Math.min(current + 1, LAST_STEP_INDEX))}
              >
                Next
                <ChevronRight className="size-4" aria-hidden />
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
