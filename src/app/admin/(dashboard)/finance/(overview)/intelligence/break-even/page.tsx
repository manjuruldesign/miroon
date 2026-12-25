import { redirect } from "next/navigation";

/** Break-even moved to Cost & pricing. */
export default function BreakEvenMoved() {
  redirect("/admin/finance/costing/break-even");
}
