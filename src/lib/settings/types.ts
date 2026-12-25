/** Settings shapes + defaults. Client-safe. Defaults mirror what the store did before Settings existed. */

export interface BusinessSettings {
  name: string;
  arabic_name: string;
  tagline: string;
  email: string;
  phone: string;
  whatsapp: string;
  support_hours: string;
  address: string;
  city: string;
  postcode: string;
  division: string;
  trade_licence: string;
  etin: string;
  facebook: string;
  instagram: string;
  tiktok: string;
  youtube: string;
}

export interface GeneralSettings {
  currency: string;
  timezone: string;
  date_format: string;
  number_format: string;
  language: string;
}

export interface DeliveryZoneSetting {
  key: string;
  label: string;
  areas: string;
  fee: number;
  eta_min: number;
  eta_max: number;
  courier: string;
  active: boolean;
  free_eligible: boolean;
}

export interface DeliverySettings {
  zones: DeliveryZoneSetting[];
  free_delivery_min: number;
  extra_per_kg: number;
  auto_book_courier: boolean;
  staff_can_change_fee: boolean;
}

export type PaymentMethodKey = "cod" | "online" | "bkash" | "nagad" | "card";
export type PaymentSettings = Record<PaymentMethodKey, { enabled: boolean; note: string }>;

export interface LoyaltySettings {
  points_per_100: number;
  max_points_share: number;
  max_voucher: number;
}

export interface NotificationSettings {
  new_order: boolean;
  order_cancelled: boolean;
  low_stock: boolean;
  new_review: boolean;
  new_customer: boolean;
  contact_message: boolean;
  daily_summary: boolean;
  recipients: string;
}

export interface SettingsMap {
  business: BusinessSettings;
  general: GeneralSettings;
  delivery: DeliverySettings;
  payments: PaymentSettings;
  loyalty: LoyaltySettings;
  notifications: NotificationSettings;
}
export type SettingsKey = keyof SettingsMap;

export const DEFAULT_SETTINGS: SettingsMap = {
  business: {
    name: "MIROON",
    arabic_name: "",
    tagline: "Everyday lifestyle, thoughtfully curated.",
    email: "hello@miroon.example.com",
    phone: "+880 1700-000000",
    whatsapp: "+880 1700-000000",
    support_hours: "Sat–Thu, 10:00–20:00",
    address: "123 Demo Street",
    city: "Dhaka",
    postcode: "",
    division: "Dhaka",
    trade_licence: "",
    etin: "",
    facebook: "#",
    instagram: "#",
    tiktok: "#",
    youtube: "#",
  },
  general: { currency: "BDT", timezone: "Asia/Dhaka", date_format: "DD MMM YYYY", number_format: "en-IN", language: "en" },
  delivery: {
    zones: [
      { key: "inside", label: "Inside Dhaka", areas: "All of Bangladesh ", fee: 120, eta_min: 2, eta_max: 4, courier: "Steadfast", active: true, free_eligible: true },
      { key: "outside", label: "Outside Dhaka", areas: "All of Bangladesh ", fee: 120, eta_min: 2, eta_max: 4, courier: "Steadfast", active: true, free_eligible: true },
    ],
    free_delivery_min: 0,
    extra_per_kg: 20,
    auto_book_courier: false,
    staff_can_change_fee: true,
  },
  payments: {
    cod: { enabled: true, note: "Pay the rider in cash when it arrives" },
    online: { enabled: false, note: "Card, bKash, Nagad, Rocket or net banking" },
    bkash: { enabled: true, note: "Pay from your bKash account" },
    nagad: { enabled: true, note: "Pay from your Nagad account" },
    card: { enabled: true, note: "Visa, Mastercard or Amex" },
  },
  loyalty: { points_per_100: 0, max_points_share: 0, max_voucher: 0 },
  notifications: {
    new_order: true,
    order_cancelled: true,
    low_stock: true,
    new_review: true,
    new_customer: false,
    contact_message: true,
    daily_summary: false,
    recipients: "",
  },
};

export const PAYMENT_LABEL: Record<PaymentMethodKey, string> = { cod: "Cash on delivery", online: "Pay online (SSLCommerz)", bkash: "bKash", nagad: "Nagad", card: "Card" };

/** Merge stored JSON over defaults so a missing field never breaks a page. */
export function withDefaults<K extends SettingsKey>(key: K, stored: unknown): SettingsMap[K] {
  const base = DEFAULT_SETTINGS[key];
  if (!stored || typeof stored !== "object") return base;
  if (key === "payments") {
    const s = stored as Partial<PaymentSettings>;
    return Object.fromEntries(
      (Object.keys(base) as PaymentMethodKey[]).map((m) => [m, { ...(base as PaymentSettings)[m], ...(s[m] ?? {}) }])
    ) as SettingsMap[K];
  }
  return { ...base, ...(stored as object) } as SettingsMap[K];
}

/** Public subset the storefront needs (no internal fields). */
/** A category shown in the storefront menus (header, mobile menu, footer, homepage tiles). */
export interface MenuCategory {
  slug: string;
  label: string;
  /** Show the header dropdown (mega menu) for this category. Set per category in admin. */
  dropdown?: boolean;
}

export const DEFAULT_MENU: MenuCategory[] = [
  { slug: "panjabi", label: "পাঞ্জাবি" },
  { slug: "watches", label: "ঘড়ি" },
  { slug: "attar", label: "আতর" },
  { slug: "gift-box", label: "গিফট বক্স" },
];

export interface StoreConfig {
  menu: MenuCategory[];
  business: BusinessSettings;
  delivery: DeliverySettings;
  payments: PaymentSettings;
  loyalty: LoyaltySettings;
  /** True once a custom gift has a live design: shows the gift builder links. */
  giftBuilder: boolean;
}

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  menu: DEFAULT_MENU,
  business: DEFAULT_SETTINGS.business,
  delivery: DEFAULT_SETTINGS.delivery,
  payments: DEFAULT_SETTINGS.payments,
  loyalty: DEFAULT_SETTINGS.loyalty,
  giftBuilder: false,
};

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
