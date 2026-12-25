import { redirect } from "next/navigation";

/** The customer list now lives on /admin/customers; keep old links (and their filters) working. */
export default async function CustomersListRedirect({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const p = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => Boolean(e[1])));
  const s = p.toString();
  redirect(`/admin/customers${s ? `?${s}` : ""}`);
}
