"use client";

import { useSearchParams } from "next/navigation";

/** Keeps the open drawer (?view=) when a GET filter form inside it is submitted. */
export function KeepView() {
  const view = useSearchParams().get("view");
  return view ? <input type="hidden" name="view" value={view} /> : null;
}
