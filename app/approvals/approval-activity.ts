export type ApprovalActivityRow = {
  id: string;
  title: string;
  detail: string;
  when: string;
};

function unwrapRows(result: unknown): Record<string, unknown>[] {
  const data =
    result && typeof result === 'object' && 'data' in result
      ? (result as { data?: unknown }).data
      : result;
  if (!Array.isArray(data)) return [];
  return data.filter((row): row is Record<string, unknown> => row != null && typeof row === 'object');
}

function personLabel(person: unknown): string {
  if (!person || typeof person !== 'object') return '';
  const record = person as { name?: string; surname?: string; email?: string };
  const name = `${record.name ?? ''} ${record.surname ?? ''}`.trim();
  return name || record.email || '';
}

function whenLabel(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function approvalHistoryRows(result: unknown): ApprovalActivityRow[] {
  return unwrapRows(result).map((row, index) => {
    const status = [text(row.fromStatus), text(row.toStatus)].filter(Boolean).join(' → ');
    const note = [text(row.comments), text(row.reason)].filter(Boolean).join(' — ');
    return {
      id: String(row.uid ?? index),
      title: [text(row.action) || 'update', status].filter(Boolean).join(' · '),
      detail: [personLabel(row.actionByUser), note].filter(Boolean).join(' — '),
      when: whenLabel(row.createdAt),
    };
  });
}

export function approvalSignatureRows(result: unknown): ApprovalActivityRow[] {
  return unwrapRows(result).map((row, index) => ({
    id: String(row.uid ?? index),
    title: text(row.signatureType) || 'signature',
    detail: personLabel(row.signer),
    when: whenLabel(row.signedAt ?? row.createdAt),
  }));
}

/** True when a bulk action reports one or more failed rows. */
export function approvalActionFailed(result: unknown): boolean {
  if (!result || typeof result !== 'object' || !('failed' in result)) return false;
  const failed = (result as { failed?: unknown }).failed;
  return typeof failed === 'number' && failed > 0;
}

export function approvalActionMessage(result: unknown, fallback: string): string {
  if (!result || typeof result !== 'object') return fallback;
  const record = result as {
    failed?: number;
    results?: Array<{ success?: boolean; message?: string }>;
    message?: string;
  };
  if (typeof record.failed === 'number' && record.failed > 0) {
    const reason = record.results?.find((row) => row.success === false)?.message;
    return reason?.trim() || fallback;
  }
  if (typeof record.message === 'string' && record.message.trim()) return record.message;
  return fallback;
}
