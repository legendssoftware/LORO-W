'use client';

/** One printable label/value pair. Structurally identical to the approvals `IntakeFormRow`. */
export type PrintRow = {
  name: string;
  label: string;
  value: string;
};

function isPhoto(row: PrintRow): boolean {
  return (row.name === 'photoURL' || row.name.endsWith('.photoURL')) && /^https?:\/\//i.test(row.value);
}

function PrintValue({ row }: { row: PrintRow }) {
  if (isPhoto(row)) {
    return (
      // Intake photos are stored on GCS; next/image remotePatterns do not allow that host.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={row.value} alt="" className="size-20 rounded object-cover" />
    );
  }
  if (/^https?:\/\//i.test(row.value)) {
    return (
      <a href={row.value} className="break-all underline">
        {row.value}
      </a>
    );
  }
  return row.value;
}

export function PrintSection({
  title,
  rows,
}: {
  title: string;
  rows: PrintRow[];
}) {
  if (rows.length === 0) return null;
  return (
    <section className="mt-6 break-inside-avoid">
      <h2 className="border-b border-black pb-1 text-sm font-semibold uppercase tracking-wide">{title}</h2>
      <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.name}>
            <dt className="text-xs text-neutral-600">{row.label}</dt>
            <dd className="text-sm font-medium">
              <PrintValue row={row} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
