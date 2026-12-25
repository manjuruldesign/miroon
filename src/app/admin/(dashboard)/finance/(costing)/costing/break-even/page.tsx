import { BreakEvenCalculator } from "@/components/admin/finance/bi-forms";
import { getBreakEvenBaseline } from "@/lib/finance/bi";
import { fmtDate } from "@/lib/finance/period";

export default async function BreakEvenPage() {
  const b = await getBreakEvenBaseline();
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <BreakEvenCalculator baseline={{ ...b, from: fmtDate(b.from), to: fmtDate(b.to) }} />
    </div>
  );
}
