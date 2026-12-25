import { CARD } from "@/components/admin/orders/ui";
import { CopyTextButton } from "@/components/admin/orders/copy-text-button";
import type { GiftDetail } from "@/lib/orders/gift-details";

function copyText(g: GiftDetail) {
  return [
    ...(g.customText ? [g.customText] : g.answers.map((a) => (a.type === "names" ? `${a.label}:\n${a.value}` : `${a.label}: ${a.value}`))),
    ...(g.instructions ? [`Instructions: ${g.instructions}`] : []),
  ].join("\n");
}

/** What to print for every custom gift in the order, ready to copy into the design file. */
export function GiftDetailsCard({ gifts }: { gifts: GiftDetail[] }) {
  return (
    <section className={CARD} aria-label="Gifts to print">
      <h2 className="text-[length:var(--text-lg)] font-medium">Gifts to print</h2>
      <ul className="flex flex-col divide-y divide-[var(--color-border-default)]">
        {gifts.map((g) => (
          <li key={g.id} className="flex flex-col gap-3 py-[var(--spacing-lg)] first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-col">
                <span className="font-medium">{g.designName}</span>
                <span className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
                  {[g.itemName, g.optionLabel, g.templateName ?? "Own words", `${g.quantity} pcs`].filter(Boolean).join(" · ")}
                </span>
              </div>
              <CopyTextButton text={copyText(g)} label="Copy text" />
            </div>
            {g.customText ? (
              <p className="whitespace-pre-wrap break-words rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-lg)] text-[length:var(--text-sm)]">{g.customText}</p>
            ) : (
              <dl className="flex flex-col gap-2 text-[length:var(--text-sm)]">
                {g.answers.map((a) => (
                  <div key={a.label} className={a.type === "text" ? "flex justify-between gap-3" : "flex flex-col gap-1"}>
                    <dt className="text-[var(--color-text-tertiary)]">{a.label}</dt>
                    {a.type === "names" ? (
                      <dd>
                        <ol className="grid list-decimal gap-x-8 gap-y-1 pl-6 sm:grid-cols-2">
                          {a.value.split("\n").map((n, i) => (
                            <li key={`${i}-${n}`}>{n}</li>
                          ))}
                        </ol>
                      </dd>
                    ) : (
                      <dd className={a.type === "text" ? "text-right" : "whitespace-pre-wrap"}>{a.value}</dd>
                    )}
                  </div>
                ))}
              </dl>
            )}
            {g.instructions && (
              <div className="flex flex-col gap-1 text-[length:var(--text-sm)]">
                <span className="text-[var(--color-text-tertiary)]">Instructions</span>
                <p className="whitespace-pre-wrap break-words">{g.instructions}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
