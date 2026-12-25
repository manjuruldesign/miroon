"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";

/** Customers view switcher (All customers · Segments · Duplicates · Archived) — replaces the tab bar. */
export function CustomersViewSelect({ value, options }: { value: string; options: { value: string; label: string; href: string }[] }) {
  const router = useRouter();
  return (
    <Select
      aria-label="Customers view"
      value={value}
      onChange={(e) => {
        const to = options.find((o) => o.value === e.target.value);
        if (to) router.push(to.href);
      }}
      options={options.map(({ value, label }) => ({ value, label }))}
      containerClassName="w-[220px]"
    />
  );
}
