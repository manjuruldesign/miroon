import { createClient } from "@/lib/supabase/server";
import { DEMO_PROFILE } from "@/lib/storefront/account";

export type AccountViewer = {
  signedIn: boolean;
  fullName: string;
  email: string;
  /** Phone saved on the profile, without the +880 prefix. */
  phone: string | null;
  /** Settings-page preferences saved to the account (raw JSON). */
  prefs: unknown;
  /** ISO time the password was last changed through Settings, when known. */
  passwordChangedAt: string | null;
  /** Optional profile details saved from My account. */
  details: { gender: string; birthDay: string; birthMonth: string; birthYear: string } | null;
};

const GUEST = { phone: DEMO_PROFILE.phone, prefs: null, passwordChangedAt: null, details: null };

/** Signed-in customer's name/email, falling back to the demo account. */
export async function getAccountViewer(): Promise<AccountViewer> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return { signedIn: false, fullName: DEMO_PROFILE.fullName, email: DEMO_PROFILE.email, ...GUEST };
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const name =
      (typeof meta.full_name === "string" && meta.full_name) ||
      (typeof meta.name === "string" && meta.name) ||
      user.email?.split("@")[0] ||
      DEMO_PROFILE.fullName;
    const rawPhone = (typeof meta.phone === "string" && meta.phone) || user.phone || "";
    return {
      signedIn: true,
      fullName: name,
      email: user.email ?? DEMO_PROFILE.email,
      phone: rawPhone ? rawPhone.replace(/^\+?880\s*/, "") : null,
      prefs: meta.notification_prefs ?? null,
      passwordChangedAt: typeof meta.password_changed_at === "string" ? meta.password_changed_at : null,
      details:
        meta.profile && typeof meta.profile === "object"
          ? (() => {
              const d = meta.profile as Record<string, unknown>;
              const str = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");
              return { gender: str("gender"), birthDay: str("birthDay"), birthMonth: str("birthMonth"), birthYear: str("birthYear") };
            })()
          : null,
    };
  } catch {
    return { signedIn: false, fullName: DEMO_PROFILE.fullName, email: DEMO_PROFILE.email, ...GUEST };
  }
}
