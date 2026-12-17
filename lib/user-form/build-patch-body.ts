import type { PatchUserBody, PatchUserTargetBody } from '@/api/endpoints/user';
import type {
  AddUserWizardValues,
  TargetFormValues,
  UserFormValues,
} from './schemas';
import { mapEmploymentFromApi, mapProfileFromApi } from './personnel-fields';

/**
 * Unix epoch stored on otherwise empty personnel rows.
 * Postgres `timestamp without time zone` values of 1970-01-01 are read as local
 * time and serialized to 1969-12-31 in positive offsets, which the print page
 * was showing as a real date.
 */
function isUnsetPersonnelDate(isoDate: string): boolean {
  return isoDate === '1969-12-31' || isoDate === '1970-01-01';
}

function calendarIsoFromDate(date: Date, utcMidnight: boolean): string | null {
  if (Number.isNaN(date.getTime())) return null;
  const iso = utcMidnight
    ? date.toISOString().slice(0, 10)
    : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return isUnsetPersonnelDate(iso) ? null : iso;
}

/** Normalize API date strings (ISO or yyyy-mm-dd) for date inputs. */
export function parseFormDateInput(v: unknown): string | null {
  if (v == null) return null;
  if (typeof v === 'string') {
    const t = v.trim();
    if (!t) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return isUnsetPersonnelDate(t) ? null : t;
    if (/^\d{4}-\d{2}-\d{2}T/.test(t)) {
      return calendarIsoFromDate(new Date(t), /T00:00:00(\.000)?Z$/.test(t));
    }
    return calendarIsoFromDate(new Date(t), false);
  }
  if (v instanceof Date) return calendarIsoFromDate(v, false);
  try {
    return calendarIsoFromDate(new Date(v as string | number | Date), false);
  } catch {
    return null;
  }
}

/** Primary branch FK: treat non-positive / invalid as unassigned. */
export function normalizePrimaryBranchUid(
  value: number | null | undefined
): number | null {
  if (value == null || !Number.isFinite(value) || value <= 0) return null;
  return value;
}

const TARGET_PATCH_FIELD_KEYS = [
  'targetSalesAmount',
  'targetQuotationsAmount',
  'targetCurrency',
  'targetHoursWorked',
  'targetNewClients',
  'targetNewLeads',
  'targetCheckIns',
  'targetCalls',
  'callTargetMonThu',
  'callTargetFriday',
  'callTargetSaturday',
  'targetPeriod',
  'periodStartDate',
  'periodEndDate',
  'isRecurring',
  'recurringInterval',
  'carryForwardUnfulfilled',
  'baseSalary',
  'carInstalment',
  'carInsurance',
  'fuel',
  'fuelPricePerLitreZar',
  'primaryVehicleAssetUid',
  'secondaryVehicleAssetUid',
  'cellPhoneAllowance',
  'carMaintenance',
  'cgicCosts',
  'totalCost',
  'erpSalesRepCode',
] as const satisfies readonly (keyof PatchUserTargetBody &
  keyof TargetFormValues)[];

type TargetPatchFieldKey = (typeof TARGET_PATCH_FIELD_KEYS)[number];

function isVehicleAssetUidKey(
  key: string
): key is 'primaryVehicleAssetUid' | 'secondaryVehicleAssetUid' {
  return key === 'primaryVehicleAssetUid' || key === 'secondaryVehicleAssetUid';
}

function sameTargetStr(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  return (a ?? '').trim() === (b ?? '').trim();
}

function sameTargetNum(
  a: number | null | undefined,
  b: number | null | undefined
): boolean {
  return (a ?? null) === (b ?? null);
}

function sameTargetBool(
  a: boolean | null | undefined,
  b: boolean | null | undefined
): boolean {
  return (a ?? null) === (b ?? null);
}

function targetFieldChanged(
  key: TargetPatchFieldKey,
  baseline: TargetFormValues,
  values: TargetFormValues
): boolean {
  const a = baseline[key];
  const b = values[key];
  switch (key) {
    case 'erpSalesRepCode':
    case 'targetCurrency':
    case 'targetPeriod':
    case 'periodStartDate':
    case 'periodEndDate':
      return !sameTargetStr(a as string | null, b as string | null);
    case 'recurringInterval':
      return (a ?? null) !== (b ?? null);
    case 'isRecurring':
    case 'carryForwardUnfulfilled':
      return !sameTargetBool(a as boolean | null, b as boolean | null);
    default:
      return !sameTargetNum(a as number | null, b as number | null);
  }
}

function resolveErpSalesRepCode(
  ut: Record<string, unknown> | null
): string | null {
  if (!ut) return null;
  const personalTargets = (ut as { personalTargets?: Record<string, unknown> })
    .personalTargets;
  const fromPersonal = personalTargets
    ? parseTargetString(personalTargets.erpSalesRepCode)
    : null;
  if (fromPersonal) return fromPersonal;
  return parseTargetString(ut.erpSalesRepCode);
}

function parseTargetString(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  return typeof v === 'string' ? v : null;
}

/** Build userTarget object from target form values (only defined, non-empty). */
export function buildUserTargetBody(
  values: TargetFormValues
): PatchUserTargetBody | undefined {
  const body: PatchUserTargetBody = {};
  for (const k of TARGET_PATCH_FIELD_KEYS) {
    const v = values[k];
    if (v !== undefined && v !== null && v !== '') {
      (body as Record<string, unknown>)[k] = v;
    }
  }
  return Object.keys(body).length > 0 ? body : undefined;
}

/** Build userTarget patch with only dirty or changed target fields. */
export function buildUserTargetPatchBody(
  baseline: TargetFormValues,
  values: TargetFormValues,
  dirtyFields?: Partial<Record<keyof TargetFormValues, boolean>>
): PatchUserTargetBody | undefined {
  const body: PatchUserTargetBody = {};

  const shouldInclude = (key: keyof TargetFormValues): boolean => {
    if (isVehicleAssetUidKey(key)) {
      return (
        Boolean(dirtyFields?.[key]) ||
        targetFieldChanged(key, baseline, values)
      );
    }
    if (dirtyFields) return Boolean(dirtyFields[key]);
    if (key === 'performanceWarningLevel') {
      return values.performanceWarningLevel !== baseline.performanceWarningLevel;
    }
    return targetFieldChanged(key as TargetPatchFieldKey, baseline, values);
  };

  for (const k of TARGET_PATCH_FIELD_KEYS) {
    if (!shouldInclude(k)) continue;
    const v = values[k];
    if (k === 'erpSalesRepCode') {
      body.erpSalesRepCode =
        v == null || v === '' ? null : String(v).trim();
      continue;
    }
    if (isVehicleAssetUidKey(k)) {
      body[k] = v == null || v === '' ? null : Number(v);
      continue;
    }
    if (k === 'fuelPricePerLitreZar') {
      const price = v == null || v === '' ? null : Number(v);
      body.fuelPricePerLitreZar =
        price != null && Number.isFinite(price) && price > 0 ? price : null;
      continue;
    }
    if (v !== undefined && v !== null && v !== '') {
      (body as Record<string, unknown>)[k] = v;
    }
  }

  if (shouldInclude('performanceWarningLevel')) {
    const v = values.performanceWarningLevel;
    if (v && v !== 'none') {
      body.targetWarnings = {
        level: Number(v) as 1 | 2 | 3,
        issuedAt: new Date().toISOString(),
      };
    } else {
      // Clears active tier only; server preserves issued warning history[].
      body.targetWarnings = null;
    }
  }

  return Object.keys(body).length > 0 ? body : undefined;
}

/** User shape used for diffing (subset of API response). */
export type UserBaseline = {
  name?: string | null;
  surname?: string | null;
  email?: string | null;
  phone?: string | null;
  pbxExtension?: string | null;
  userref?: string | null;
  hrID?: number | null;
  role?: string | null;
  status?: string | null;
  accessLevel?: string | null;
  workforceType?: string | null;
  departmentId?: number | null;
  branch?: { uid?: number } | null;
  branchUid?: number | null;
  managedBranches?: number[];
  managedStaff?: number[];
  approvableTypes?: string[];
  canAccessPerformanceTracking?: boolean;
  businesscardURL?: string | null;
  userProfile?: Record<string, unknown> | null;
  userEmployeementProfile?: Record<string, unknown> | null;
  assignedClientIds?: number[];
};

/** Build PATCH body with only fields that changed. */
export function buildPatchBody(
  user: UserBaseline | null | undefined,
  values: UserFormValues
): PatchUserBody {
  if (!user) return {};

  const norm = (s: string | null | undefined) => (s ?? '').trim();
  const sameStr = (a: string | null | undefined, b: string | null | undefined) =>
    norm(a) === norm(b);
  const sameNum = (a: number | null | undefined, b: number | null | undefined) =>
    (a ?? null) === (b ?? null);
  const sameArr = (a?: number[], b?: number[]) => {
    const x = [...(a ?? [])].sort((i, j) => i - j);
    const y = [...(b ?? [])].sort((i, j) => i - j);
    return x.length === y.length && x.every((v, i) => v === y[i]);
  };
  const sameStrArr = (a?: string[], b?: string[]) => {
    const x = [...(a ?? [])].sort();
    const y = [...(b ?? [])].sort();
    return x.length === y.length && x.every((v, i) => v === y[i]);
  };

  const body: PatchUserBody = {};

  if (!sameStr(user.name, values.name)) body.name = values.name;
  if (!sameStr(user.surname, values.surname)) body.surname = values.surname;
  if (!sameStr(user.email, values.email)) body.email = values.email;
  if (norm(user.phone) !== norm(values.phone ?? null))
    body.phone = values.phone ?? undefined;
  if (norm(user.pbxExtension) !== norm(values.pbxExtension ?? null))
    body.pbxExtension = values.pbxExtension?.trim() || null;
  if (norm(user.userref) !== norm(values.userref ?? null))
    body.userref = values.userref ?? undefined;
  if (!sameNum(user.hrID, values.hrID)) body.hrID = values.hrID ?? undefined;

  if (!sameStr(user.role, values.role))
    body.role = values.role?.trim() || undefined;
  if (!sameStr(user.status, values.status))
    body.status = values.status?.trim() || undefined;
  if (!sameStr(user.accessLevel, values.accessLevel))
    body.accessLevel = values.accessLevel?.trim() || undefined;
  if (!sameStr(user.workforceType, values.workforceType))
    body.workforceType = values.workforceType?.trim() || undefined;

  if (!sameNum(user.departmentId ?? undefined, values.departmentId))
    body.departmentId = values.departmentId ?? undefined;

  const userBranchUid = normalizePrimaryBranchUid(
    user.branch?.uid ?? user.branchUid ?? null
  );
  const valuesBranchNorm = normalizePrimaryBranchUid(values.branchUid ?? null);
  if (!sameNum(userBranchUid, valuesBranchNorm)) {
    body.branch =
      valuesBranchNorm != null ? { uid: valuesBranchNorm } : null;
  }

  if (!sameArr(user.managedBranches, values.managedBranches))
    body.managedBranches = values.managedBranches ?? [];
  if (!sameArr(user.managedStaff, values.managedStaff))
    body.managedStaff = values.managedStaff ?? [];
  if (!sameStrArr(user.approvableTypes, values.approvableTypes))
    body.approvableTypes = values.approvableTypes ?? [];
  if (
    (user.canAccessPerformanceTracking === true) !==
    (values.canAccessPerformanceTracking === true)
  ) {
    body.canAccessPerformanceTracking = values.canAccessPerformanceTracking === true;
  }

  if (norm(user.businesscardURL ?? null) !== norm(values.businesscardURL ?? null))
    body.businesscardURL = values.businesscardURL ?? undefined;

  if (values.profile) {
    const changed = diffPersonnelFields(
      mapProfileFromApi(user.userProfile ?? null, parseFormDateInput),
      values.profile
    );
    if (changed) body.profile = changed as PatchUserBody['profile'];
  }
  if (values.employmentProfile) {
    const changed = diffPersonnelFields(
      mapEmploymentFromApi(user.userEmployeementProfile ?? null, parseFormDateInput),
      values.employmentProfile
    );
    if (changed) {
      if (changed.isCurrentlyEmployed === null) changed.isCurrentlyEmployed = undefined;
      body.employmentProfile = changed as PatchUserBody['employmentProfile'];
    }
  }

  if (!sameArr(user.assignedClientIds, values.assignedClientIds))
    body.assignedClientIds = values.assignedClientIds ?? [];

  return body;
}

function personnelFieldText(value: unknown): string {
  return value === null || value === undefined ? '' : String(value).trim();
}

/**
 * Keys whose form value differs from the saved value. Untouched fields stay out
 * of the PATCH so an empty form cannot overwrite stored personnel data.
 */
export function diffPersonnelFields<T extends Record<string, unknown>>(
  saved: T,
  next: T
): Partial<T> | undefined {
  const changed: Partial<T> = {};
  for (const key of Object.keys(next) as (keyof T)[]) {
    if (personnelFieldText(saved[key]) !== personnelFieldText(next[key])) {
      changed[key] = next[key];
    }
  }
  return Object.keys(changed).length > 0 ? changed : undefined;
}

function hasEmploymentData(
  ep: NonNullable<UserFormValues['employmentProfile']>
): boolean {
  return Object.values(ep).some(
    (v) => v !== null && v !== undefined && v !== '' && v !== false
  );
}

function hasProfileData(
  profile: NonNullable<UserFormValues['profile']>
): boolean {
  return Object.values(profile).some(
    (v) => v !== null && v !== undefined && v !== ''
  );
}

/** Collect optional fields for post-invite PATCH (no diff against existing user). */
export function buildInviteFollowUpPatchBody(
  values: AddUserWizardValues
): PatchUserBody {
  const body: PatchUserBody = {};
  const norm = (s: string | null | undefined) => (s ?? '').trim();

  if (norm(values.userref)) body.userref = norm(values.userref);
  if (values.hrID != null) body.hrID = values.hrID;
  if (norm(values.status)) body.status = norm(values.status);
  if (values.departmentId != null) body.departmentId = values.departmentId;

  if (norm(values.businesscardURL))
    body.businesscardURL = norm(values.businesscardURL);

  if (values.managedBranches?.length)
    body.managedBranches = values.managedBranches;
  if (values.managedStaff?.length) body.managedStaff = values.managedStaff;
  if (values.approvableTypes?.length) body.approvableTypes = values.approvableTypes;
  if (values.canAccessPerformanceTracking === true) {
    body.canAccessPerformanceTracking = true;
  }
  if (values.assignedClientIds?.length)
    body.assignedClientIds = values.assignedClientIds;

  if (values.profile && hasProfileData(values.profile)) {
    body.profile = values.profile as PatchUserBody['profile'];
  }

  if (
    values.employmentProfile &&
    hasEmploymentData(values.employmentProfile)
  ) {
    body.employmentProfile = {
      ...values.employmentProfile,
      isCurrentlyEmployed:
        values.employmentProfile.isCurrentlyEmployed ?? undefined,
    } as PatchUserBody['employmentProfile'];
  }

  const targetPayload = buildUserTargetBody(values);
  if (targetPayload) body.userTarget = targetPayload;

  return body;
}

/** Coerce API numbers or numeric strings; empty / non-finite → null. */
export function coerceTargetNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Vehicle asset uid: positive integer only (API may send a string). */
export function coerceAssetUid(value: unknown): number | null {
  const n = coerceTargetNumber(value);
  if (n == null || n <= 0) return null;
  return n;
}

/**
 * Keep locally assigned vehicle UIDs when the same user is re-fetched
 * and the incoming payload still has null/missing FKs.
 */
export function preserveAssignedVehicleUids(
  incoming: TargetFormValues,
  current: Pick<
    TargetFormValues,
    'primaryVehicleAssetUid' | 'secondaryVehicleAssetUid'
  >,
  options: { sameUser: boolean }
): TargetFormValues {
  if (!options.sameUser) return incoming;
  return {
    ...incoming,
    primaryVehicleAssetUid:
      incoming.primaryVehicleAssetUid ?? current.primaryVehicleAssetUid ?? null,
    secondaryVehicleAssetUid:
      incoming.secondaryVehicleAssetUid ??
      current.secondaryVehicleAssetUid ??
      null,
  };
}

/**
 * When the primary FK is unset and the field was not cleared by the user,
 * use the first owned vehicle (same fallback as server fuel estimates).
 */
export function fillPrimaryVehicleUidFromOwned(
  primary: number | null | undefined,
  secondary: number | null | undefined,
  ownedUids: number[],
  primaryDirty?: boolean
): number | null {
  const current = coerceAssetUid(primary);
  if (current != null) return current;
  if (primaryDirty) return null;
  const secondaryUid = coerceAssetUid(secondary);
  return ownedUids.find((uid) => uid > 0 && uid !== secondaryUid) ?? null;
}

/** Default form values for user targets from API userTarget or null. */
export function getDefaultTargetValues(
  ut: Record<string, unknown> | null
): TargetFormValues {
  const num = coerceTargetNumber;
  const str = (v: unknown): string | null =>
    v === null || v === undefined
      ? null
      : typeof v === 'string'
        ? v
        : null;
  const bool = (v: unknown): boolean | null =>
    v === null || v === undefined
      ? null
      : typeof v === 'boolean'
        ? v
        : null;

  const src =
    ut &&
    typeof ut === 'object' &&
    (ut as { personalTargets?: Record<string, unknown> }).personalTargets
      ? ((ut as { personalTargets: Record<string, unknown> })
          .personalTargets as Record<string, unknown>)
      : ut;

  const tw =
    (ut as { personalTargets?: { targetWarnings?: { level?: number } } })
      ?.personalTargets?.targetWarnings ??
    (ut as { targetWarnings?: { level?: number } })?.targetWarnings;
  const lvl = tw?.level;
  const performanceWarningLevel: 'none' | '1' | '2' | '3' =
    lvl === 1 || lvl === 2 || lvl === 3
      ? (String(lvl) as '1' | '2' | '3')
      : 'none';

  if (!src) {
    return {
      targetSalesAmount: null,
      targetQuotationsAmount: null,
      targetCurrency: null,
      targetHoursWorked: null,
      targetNewClients: null,
      targetNewLeads: null,
      targetCheckIns: null,
      targetCalls: null,
      callTargetMonThu: null,
      callTargetFriday: null,
      callTargetSaturday: null,
      targetPeriod: null,
      periodStartDate: null,
      periodEndDate: null,
      isRecurring: null,
      recurringInterval: null,
      carryForwardUnfulfilled: null,
      baseSalary: null,
      carInstalment: null,
      carInsurance: null,
      fuel: null,
      fuelPricePerLitreZar: null,
      primaryVehicleAssetUid: null,
      secondaryVehicleAssetUid: null,
      cellPhoneAllowance: null,
      carMaintenance: null,
      cgicCosts: null,
      totalCost: null,
      erpSalesRepCode: null,
      performanceWarningLevel: 'none',
    };
  }
  return {
    targetSalesAmount: num(src.targetSalesAmount),
    targetQuotationsAmount: num(src.targetQuotationsAmount),
    targetCurrency: str(src.targetCurrency),
    targetHoursWorked: num(src.targetHoursWorked),
    targetNewClients: num(src.targetNewClients),
    targetNewLeads: num(src.targetNewLeads),
    targetCheckIns: num(src.targetCheckIns),
    targetCalls: num(src.targetCalls),
    callTargetMonThu: num(src.callTargetMonThu),
    callTargetFriday: num(src.callTargetFriday),
    callTargetSaturday: num(src.callTargetSaturday),
    targetPeriod: str(src.targetPeriod),
    periodStartDate: parseFormDateInput(src.periodStartDate),
    periodEndDate: parseFormDateInput(src.periodEndDate),
    isRecurring: bool(src.isRecurring),
    recurringInterval:
      src.recurringInterval === 'daily' ||
      src.recurringInterval === 'weekly' ||
      src.recurringInterval === 'monthly'
        ? src.recurringInterval
        : null,
    carryForwardUnfulfilled: bool(src.carryForwardUnfulfilled),
    baseSalary: num(src.baseSalary),
    carInstalment: num(src.carInstalment),
    carInsurance: num(src.carInsurance),
    fuel: num(src.fuel),
    fuelPricePerLitreZar: num(
      src.fuelPricePerLitreZar ??
        (ut && ut !== src ? (ut as { fuelPricePerLitreZar?: unknown }).fuelPricePerLitreZar : null)
    ),
    primaryVehicleAssetUid: coerceAssetUid(
      (ut as { primaryVehicleAssetUid?: unknown }).primaryVehicleAssetUid ??
        src.primaryVehicleAssetUid
    ),
    secondaryVehicleAssetUid: coerceAssetUid(
      (ut as { secondaryVehicleAssetUid?: unknown }).secondaryVehicleAssetUid ??
        src.secondaryVehicleAssetUid
    ),
    cellPhoneAllowance: num(src.cellPhoneAllowance),
    carMaintenance: num(src.carMaintenance),
    cgicCosts: num(src.cgicCosts),
    totalCost: num(src.totalCost),
    erpSalesRepCode: resolveErpSalesRepCode(ut),
    performanceWarningLevel,
  };
}
