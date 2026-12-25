import { SectionHeader, type SectionPage } from "@/components/admin/finance/section-header";

export const TAX_ROOT: SectionPage = { href: "/admin/finance/tax", title: "Tax & compliance", subtitle: "Estimates, VAT and deadlines for your accountant" };

export const TAX_PAGES: SectionPage[] = [
  { href: "/admin/finance/tax/income", title: "Income tax", subtitle: "Year-to-date estimate and payments" },
  { href: "/admin/finance/tax/vat", title: "VAT", subtitle: "VAT position and monthly returns" },
  { href: "/admin/finance/tax/purchases", title: "Purchase VAT", subtitle: "Input VAT on each purchase" },
  { href: "/admin/finance/tax/sales", title: "Sales VAT", subtitle: "Output VAT on each order" },
  { href: "/admin/finance/tax/calendar", title: "Calendar", subtitle: "Deadlines and reminders" },
  { href: "/admin/finance/tax/documents", title: "Documents", subtitle: "Certificates, invoices and returns" },
  { href: "/admin/finance/tax/reports", title: "Reports", subtitle: "Tax summaries to export" },
  { href: "/admin/finance/tax/profile", title: "Tax profile", subtitle: "e-TIN, BIN and business details" },
  { href: "/admin/finance/tax/rules", title: "Tax rules", subtitle: "Rates from your accountant" },
];

/** Tax & compliance header: section title on the landing page, back link and page title inside it. */
export function TaxTabs() {
  return <SectionHeader root={TAX_ROOT} pages={TAX_PAGES} />;
}
