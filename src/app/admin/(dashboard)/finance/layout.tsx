import { financeAccess } from "@/lib/finance/queries";
import { NoAccess } from "@/components/admin/finance/ui";

export default async function FinanceLayout({ children }: { children: React.ReactNode }) {
  const { allowed } = await financeAccess();
  if (!allowed) return <NoAccess />;
  return <>{children}</>;
}
