import { CARD } from "@/components/admin/orders/ui";
import { CopyTextButton } from "@/components/admin/orders/copy-text-button";
import type { PrintDetails } from "@/lib/orders/print-details";

const FRAME_FIELDS: [string, string][] = [
  ["institution", "Institution"],
  ["year", "Year or batch"],
];
const NIKAHNAMA_FIELDS: [string, string][] = [
  ["groom", "Groom"],
  ["groom_father", "Groom's father"],
  ["bride", "Bride"],
  ["bride_father", "Bride's father"],
  ["date", "Date"],
  ["venue", "Venue"],
  ["mahr", "Mahr"],
];

/** What to print for a frame or nikahnama order: the design, the names or couple details, and notes. */
export function PrintDetailsCard({ details: p }: { details: PrintDetails }) {
  const isFrame = p.kind === "frame";
  const fields = isFrame ? FRAME_FIELDS : NIKAHNAMA_FIELDS;
  const rows: [string, string | null][] = [
    ["Design", p.designName ? `${p.designName} (${p.designSlug})` : p.designSlug],
    ...fields.map(([k, label]): [string, string | null] => [label, p.details[k] ?? null]),
  ];
  const copyText = isFrame
    ? p.names.join("\n")
    : fields
        .filter(([k]) => p.details[k])
        .map(([k, label]) => `${label}: ${p.details[k]}`)
        .join("\n");

  return (
    <section className={CARD} aria-label="Print details">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[length:var(--text-lg)] font-medium">{isFrame ? "Frame details" : "Nikahnama details"}</h2>
        <CopyTextButton text={copyText} label={isFrame ? "Copy names" : "Copy details"} />
      </div>
      <dl className="flex flex-col gap-1 text-[length:var(--text-sm)]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <dt className="text-[var(--color-text-tertiary)]">{k}</dt>
            <dd className="text-right">{v || "Not given"}</dd>
          </div>
        ))}
      </dl>
      {p.instructions && (
        <div className="flex flex-col gap-1 text-[length:var(--text-sm)]">
          <span className="text-[var(--color-text-tertiary)]">Instructions</span>
          <p className="whitespace-pre-wrap">{p.instructions}</p>
        </div>
      )}
      {isFrame && (
        <div className="flex flex-col gap-2">
          <span className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
            {p.names.length} {p.names.length === 1 ? "name" : "names"}, one frame each
          </span>
          <ol className="grid list-decimal gap-x-8 gap-y-1 pl-6 text-[length:var(--text-sm)] sm:grid-cols-2">
            {p.names.map((n, i) => (
              <li key={`${i}-${n}`}>{n}</li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
