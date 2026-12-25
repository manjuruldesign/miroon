import { redirect } from "next/navigation";
import { WHOLESALE_LIVE, partnerHref } from "@/lib/storefront/partners";

export default function Page() {
  redirect(WHOLESALE_LIVE ? partnerHref("wholesale") : "/");
}
