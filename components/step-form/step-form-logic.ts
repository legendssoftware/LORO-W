/** Pure navigation rules shared by step-form dialogs and stepped detail sections. */

export type StepFormMode = 'create' | 'edit';

export interface StepDefinition<TField extends string = string> {
  id: string;
  label: string;
  /** Form field paths validated when leaving this step. A parent path covers nested errors. */
  fields?: readonly TField[];
}

export function clampStep(step: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(Math.max(step, 0), total - 1);
}

/**
 * Create mode only allows jumping to steps already reached through Next, so
 * unvalidated steps cannot be skipped. Edit mode starts from saved data and allows any step.
 */
export function canJumpToStep({
  mode,
  target,
  maxVisited,
  total,
}: {
  mode: StepFormMode;
  target: number;
  maxVisited: number;
  total: number;
}): boolean {
  if (target < 0 || target >= total) return false;
  if (mode === 'edit') return true;
  return target <= maxVisited;
}

/** Flattens react-hook-form style nested errors into dotted paths (e.g. `profile.idNumber`). */
export function collectErrorPaths(errors: unknown, prefix = ''): string[] {
  if (errors == null || typeof errors !== 'object') return [];
  const node = errors as Record<string, unknown>;
  const isLeaf = typeof node.type === 'string' || typeof node.message === 'string';
  const paths: string[] = isLeaf && prefix ? [prefix] : [];
  for (const [key, value] of Object.entries(node)) {
    if (key === 'ref' || key === 'type' || key === 'message' || key === 'types') continue;
    if (value == null || typeof value !== 'object') continue;
    paths.push(...collectErrorPaths(value, prefix ? `${prefix}.${key}` : key));
  }
  return paths;
}

function pathMatchesField(path: string, field: string): boolean {
  return path === field || path.startsWith(`${field}.`);
}

/** Indexes of steps owning at least one errored field. */
export function getErrorSteps(
  steps: readonly StepDefinition[],
  errorPaths: readonly string[]
): number[] {
  if (errorPaths.length === 0) return [];
  return steps.flatMap((step, index) =>
    step.fields?.some((field) => errorPaths.some((path) => pathMatchesField(path, field)))
      ? [index]
      : []
  );
}

/** First step owning an errored field, or -1 when no step claims any of them. */
export function findFirstErrorStep(
  steps: readonly StepDefinition[],
  errorPaths: readonly string[]
): number {
  const [first] = getErrorSteps(steps, errorPaths);
  return first ?? -1;
}
