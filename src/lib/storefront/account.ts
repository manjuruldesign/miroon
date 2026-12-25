/**
 * Customer account data for the /account area and checkout.
 *
 * The database has no loyalty-points, voucher, saved-address or
 * notification-preference tables yet, and `customers` rows aren't linked to
 * auth users. Until those exist, the account area runs on this demo account
 * (content taken from the Figma "Settings" section) and personalises the
 * name/email from the signed-in Supabase user where one is available.
 * Edits made in the UI are kept in the browser (localStorage) only.
 */

export type OrderStatus = "to-confirm" | "packed" | "on-the-way" | "delivered" | "returned";

export type AccountOrder = {
  id: string;
  placedOn: string;
  status: OrderStatus;
  itemCount: number;
  total: number;
  thumbs: string[]; // product names, used for placeholder tiles
  detail: string;
  progress?: number; // 0–1, only for in-flight orders
  secondaryAction: "Track order" | "Reorder" | "Write a review";
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  "to-confirm": "কনফার্মের অপেক্ষায়",
  packed: "প্যাক হয়েছে",
  "on-the-way": "পথে আছে",
  delivered: "ডেলিভারি হয়েছে",
  returned: "ফেরত হয়েছে",
};

/** Sample orders were removed for launch; real orders come from the database. */
export const ACCOUNT_ORDERS: AccountOrder[] = [];

export const DEMO_PROFILE = {
  fullName: "",
  phone: "",
  email: "",
  gender: "Prefer not to say",
  birthDay: "1",
  birthMonth: "January",
  birthYear: "1995",
};

export type AccountProfile = typeof DEMO_PROFILE;

/** MIROON points are switched off for launch (also zeroed in Admin → Settings → Loyalty, which the order function enforces). */
export const POINTS_ENABLED = false;

export const POINTS = {
  balance: 1240,
  earnedThisYear: 1860,
  ordersThisYear: 12,
  expiringSoon: 120,
  expiresOn: "31 Jan 2027",
  tier: "Member",
  nextTier: "Silver",
  nextTierTarget: 3000,
  memberSince: "2026",
};

export const WISHLIST_COUNT = 9;
/** Orders still in progress (shown as the sidebar badge). */
export const PENDING_ORDER_COUNT = ACCOUNT_ORDERS.filter((o) => o.status !== "delivered" && o.status !== "returned").length;

export type Voucher = {
  id: string;
  title: string;
  subtitle: string;
  cost: number;
  icon: "truck" | "money" | "bag";
  minOrder?: number;
  amount?: number;
};

export const VOUCHERS: Voucher[] = [
  { id: "free-delivery", title: "Free delivery", subtitle: "Any order, inside or outside Dhaka", cost: 150, icon: "truck" },
  { id: "300-off", title: "৳300 off", subtitle: "On orders of ৳1,500 or more", cost: 300, icon: "money", amount: 300, minOrder: 1500 },
  { id: "500-off", title: "৳500 off", subtitle: "On orders of ৳2,500 or more", cost: 500, icon: "money", amount: 500, minOrder: 2500 },
  { id: "1500-off", title: "৳1,500 off", subtitle: "On orders of ৳6,000 or more", cost: 1500, icon: "bag", amount: 1500, minOrder: 6000 },
];

export type PointsHistoryRow = { date: string; label: string; delta: number; balance: number };

export const POINTS_HISTORY: PointsHistoryRow[] = [
  { date: "21 Nov 2026", label: "Order #MQ-23904 delivered", delta: 36, balance: 1240 },
  { date: "18 Nov 2026", label: "Review, The Gifting Edit", delta: 20, balance: 1204 },
  { date: "5 Nov 2026", label: "Order #MQ-22311 delivered", delta: 40, balance: 1184 },
  { date: "2 Nov 2026", label: "Free delivery voucher redeemed", delta: -150, balance: 1144 },
  { date: "14 Mar 2026", label: "Birthday bonus", delta: 100, balance: 1294 },
];

export type SavedAddress = {
  id: string;
  label: "Home" | "Office" | "Other";
  name: string;
  phone: string;
  district: string;
  area: string;
  line: string;
  isDefault: boolean;
};

export const DEMO_ADDRESSES: SavedAddress[] = [
  {
    id: "home",
    label: "Home",
    name: "Nusrat Jahan",
    phone: "+880 1712-345678",
    district: "Dhaka",
    area: "Dhanmondi",
    line: "House 27, Road 9/A, Dhanmondi, Dhaka 1209",
    isDefault: true,
  },
  {
    id: "office",
    label: "Office",
    name: "Nusrat Jahan",
    phone: "+880 1712-345678",
    district: "Dhaka",
    area: "Gulshan",
    line: "Level 6, Plot 11, Road 113/A, Gulshan 2, Dhaka 1212",
    isDefault: false,
  },
];

export function formatBDT(value: number) {
  return `৳${Math.round(value).toLocaleString("en-US")}`;
}

export function formatNumber(value: number) {
  return Math.round(value).toLocaleString("en-US");
}

export function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "M"
  );
}

/** Voucher validity: 30 days from redemption. */
export function voucherExpiry(from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + 30);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function voucherCode(v: Voucher) {
  const tag = v.amount ? `MQ${v.amount}` : "MQSHIP";
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
  return `${tag}-${suffix}`;
}
