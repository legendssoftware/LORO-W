'use client';

import { useEffect, useState } from 'react';
import type { AssetRecord, CreateAssetPayload, UpdateAssetPayload } from '@/api/types/asset';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Bus, Car, CarFront, CircleDot, Droplet, Fuel, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  FormOptionPicker,
  StepFormDialog,
  StepReviewList,
  formOptionIcon,
  useStepNavigation,
  type StepDefinition,
} from '@/components/step-form';
import { Loader2Icon } from '@/lib/icons';
import { savedFieldPlaceholder } from '@/lib/user-form/field-placeholder';

const VEHICLE_SIZE_OPTIONS = [
  { value: 'compact', label: 'Compact' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'suv', label: 'SUV' },
  { value: 'bakkie', label: 'Bakkie' },
  { value: 'van', label: 'Van' },
  { value: 'other', label: 'Other' },
] as const;

const FUEL_TYPE_OPTIONS = [
  { value: 'petrol', label: 'Petrol', icon: Fuel },
  { value: 'diesel', label: 'Diesel', icon: Droplet },
] as const;

const VEHICLE_SIZE_ICONS = {
  compact: Car,
  sedan: Car,
  suv: CarFront,
  bakkie: Truck,
  van: Bus,
  other: CircleDot,
} as const;

const VEHICLE_STEPS: StepDefinition[] = [
  { id: 'details', label: 'Details' },
  { id: 'review', label: 'Review' },
];

export type VehicleFormValues = {
  displayName: string;
  make: string;
  model: string;
  registrationPlate: string;
  ratedKmPerLitre: string;
  vehicleSizeClass: string;
  fuelType: string;
};

const EMPTY_FORM: VehicleFormValues = {
  displayName: '',
  make: '',
  model: '',
  registrationPlate: '',
  ratedKmPerLitre: '',
  vehicleSizeClass: 'bakkie',
  fuelType: 'diesel',
};

function assetToFormValues(asset: AssetRecord): VehicleFormValues {
  return {
    displayName: asset.displayName?.trim() ?? '',
    make: asset.brand?.trim() ?? '',
    model: asset.modelNumber?.trim() ?? '',
    registrationPlate: asset.registrationPlate?.trim() ?? '',
    ratedKmPerLitre:
      asset.ratedKmPerLitre != null ? String(asset.ratedKmPerLitre) : '',
    vehicleSizeClass: asset.vehicleSizeClass ?? 'bakkie',
    fuelType: asset.fuelType ?? 'diesel',
  };
}

function isFormValid(values: VehicleFormValues): boolean {
  const rated = Number(values.ratedKmPerLitre);
  return (
    values.make.trim().length > 0 &&
    values.model.trim().length > 0 &&
    Number.isFinite(rated) &&
    rated > 0
  );
}

type VehicleFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'add' | 'edit';
  asset?: AssetRecord | null;
  isPending?: boolean;
  canSubmit?: boolean;
  onSubmit: (values: VehicleFormValues) => void | Promise<void>;
  onDelete?: () => void;
  isDeletePending?: boolean;
};

export function VehicleFormDialog({
  open,
  onOpenChange,
  mode,
  asset,
  isPending = false,
  canSubmit = true,
  onSubmit,
  onDelete,
  isDeletePending = false,
}: VehicleFormDialogProps) {
  const [form, setForm] = useState<VehicleFormValues>(EMPTY_FORM);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && asset) {
      setForm(assetToFormValues(asset));
      return;
    }
    setForm(EMPTY_FORM);
  }, [open, mode, asset]);

  function updateField<K extends keyof VehicleFormValues>(
    key: K,
    value: VehicleFormValues[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const valid = isFormValid(form);
  const nav = useStepNavigation({
    steps: VEHICLE_STEPS,
    mode: mode === 'add' ? 'create' : 'edit',
    validateStep: (index) => {
      if (index !== 0 || valid) return true;
      toast.error('Make, model, and a rated km/L above zero are required.');
      return false;
    },
  });

  return (
    <StepFormDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={Car}
      title={mode === 'add' ? 'Add vehicle' : 'Edit vehicle'}
      nav={nav}
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) {
          nav.jumpTo(0);
          return;
        }
        void onSubmit(form);
      }}
      isPending={isPending}
      submitDisabled={isDeletePending || !canSubmit || !valid}
      submitLabel={mode === 'add' ? 'Save vehicle' : 'Save changes'}
      contentClassName="sm:max-w-md"
      footerExtra={
        mode === 'edit' && onDelete ? (
          <Button
            type="button"
            variant="destructive"
            disabled={isPending || isDeletePending}
            onClick={onDelete}
          >
            {isDeletePending ? (
              <>
                <Loader2Icon className="mr-1 size-4 animate-spin" />
                Deleting…
              </>
            ) : (
              'Delete vehicle'
            )}
          </Button>
        ) : null
      }
    >
      {nav.step === 0 && (
        <div className="grid gap-3 py-2">
          <div className="grid gap-1">
            <label className="text-sm font-medium">Display name</label>
            <Input
              value={form.displayName}
              onChange={(e) => updateField('displayName', e.target.value)}
              placeholder={savedFieldPlaceholder(form.displayName, 'Sales Hilux')}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label className="text-sm font-medium">Make</label>
              <Input
                value={form.make}
                onChange={(e) => updateField('make', e.target.value)}
                placeholder={savedFieldPlaceholder(form.make, 'Toyota')}
              />
            </div>
            <div className="grid gap-1">
              <label className="text-sm font-medium">Model</label>
              <Input
                value={form.model}
                onChange={(e) => updateField('model', e.target.value)}
                placeholder={savedFieldPlaceholder(form.model, 'Hilux 2.4 GD-6')}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label className="text-sm font-medium">Size class</label>
              <FormOptionPicker
                value={form.vehicleSizeClass}
                onValueChange={(v) => updateField('vehicleSizeClass', v)}
                placeholder="Size class"
                options={VEHICLE_SIZE_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                  icon: formOptionIcon(VEHICLE_SIZE_ICONS[opt.value]),
                }))}
              />
            </div>
            <div className="grid gap-1">
              <label className="text-sm font-medium">Fuel type</label>
              <FormOptionPicker
                value={form.fuelType}
                onValueChange={(v) => updateField('fuelType', v)}
                placeholder="Fuel type"
                options={FUEL_TYPE_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                  icon: formOptionIcon(opt.icon),
                }))}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label className="text-sm font-medium">Rated km/L</label>
              <Input
                type="number"
                step="0.1"
                min="0.1"
                value={form.ratedKmPerLitre}
                onChange={(e) => updateField('ratedKmPerLitre', e.target.value)}
                placeholder={savedFieldPlaceholder(form.ratedKmPerLitre, '9.5')}
              />
            </div>
            <div className="grid gap-1">
              <label className="text-sm font-medium">Registration</label>
              <Input
                value={form.registrationPlate}
                onChange={(e) => updateField('registrationPlate', e.target.value)}
                placeholder={savedFieldPlaceholder(form.registrationPlate, 'CA 123-456')}
              />
            </div>
          </div>
          {mode === 'add' ? (
            <p className="text-muted-foreground text-xs">
              The new vehicle is assigned as primary if none is set, otherwise as
              secondary if that slot is free.
            </p>
          ) : null}
        </div>
      )}
      {nav.step === 1 && (
        <StepReviewList
          items={[
            { label: 'Display name', value: form.displayName.trim() || null },
            { label: 'Make', value: form.make.trim() || null },
            { label: 'Model', value: form.model.trim() || null },
            {
              label: 'Size class',
              value: VEHICLE_SIZE_OPTIONS.find((o) => o.value === form.vehicleSizeClass)?.label,
            },
            {
              label: 'Fuel type',
              value: FUEL_TYPE_OPTIONS.find((o) => o.value === form.fuelType)?.label,
            },
            { label: 'Rated km/L', value: form.ratedKmPerLitre || null },
            { label: 'Registration', value: form.registrationPlate.trim() || null },
          ]}
        />
      )}
    </StepFormDialog>
  );
}

export function buildCreateAssetPayload(
  values: VehicleFormValues,
  options: {
    userUid: number;
    clerkUserId: string;
    branchUid: number;
    serialNumber?: string;
  }
): CreateAssetPayload {
  const rated = Number(values.ratedKmPerLitre);
  const serial =
    options.serialNumber?.trim() ||
    values.registrationPlate.trim() ||
    `VEH-${options.userUid}-${Date.now().toString(36).toUpperCase()}`;

  return {
    category: 'VEHICLE',
    displayName: values.displayName.trim() || undefined,
    brand: values.make.trim(),
    modelNumber: values.model.trim(),
    serialNumber: serial,
    registrationPlate: values.registrationPlate.trim() || undefined,
    vehicleSizeClass: values.vehicleSizeClass as CreateAssetPayload['vehicleSizeClass'],
    fuelType: values.fuelType as CreateAssetPayload['fuelType'],
    ratedKmPerLitre: rated,
    purchaseDate: new Date().toISOString(),
    hasInsurance: false,
    owner: { uid: options.clerkUserId },
    branch: { uid: options.branchUid },
  };
}

export function buildUpdateAssetPayload(
  values: VehicleFormValues,
  existing: AssetRecord
): UpdateAssetPayload {
  const rated = Number(values.ratedKmPerLitre);
  const registration = values.registrationPlate.trim();

  return {
    displayName: values.displayName.trim() || undefined,
    brand: values.make.trim(),
    modelNumber: values.model.trim(),
    registrationPlate: registration || undefined,
    vehicleSizeClass: values.vehicleSizeClass as UpdateAssetPayload['vehicleSizeClass'],
    fuelType: values.fuelType as UpdateAssetPayload['fuelType'],
    ratedKmPerLitre: rated,
    ...(registration && registration !== existing.serialNumber
      ? { serialNumber: registration }
      : {}),
  };
}
