/** Shared shape for the Settings page preferences (also read by the account banner). */
export type Prefs = {
  language: "en" | "bn";
  orderUpdates: boolean;
  whatsapp: boolean;
  restocks: boolean;
  offers: boolean;
};

export const SETTINGS_KEY = "miroon.settings.v1";

export const DEFAULT_PREFS: Prefs = { language: "en", orderUpdates: true, whatsapp: true, restocks: true, offers: false };

/** Accepts unknown JSON (e.g. Supabase user metadata) and returns a complete Prefs object, or null. */
export function parsePrefs(raw: unknown): Prefs | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const bool = (k: keyof Prefs) => (typeof r[k] === "boolean" ? (r[k] as boolean) : (DEFAULT_PREFS[k] as boolean));
  return {
    language: r.language === "bn" ? "bn" : "en",
    orderUpdates: bool("orderUpdates"),
    whatsapp: bool("whatsapp"),
    restocks: bool("restocks"),
    offers: bool("offers"),
  };
}
