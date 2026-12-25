/** Customer module types and constants, safe for client components. */

export type CustomerSource = "website" | "facebook" | "instagram" | "whatsapp" | "phone" | "walk_in" | "other";

export const SOURCE_LABEL: Record<CustomerSource, string> = {
  website: "Website",
  facebook: "Facebook Messenger",
  instagram: "Instagram DM",
  whatsapp: "WhatsApp",
  phone: "Phone call",
  walk_in: "Walk-in",
  other: "Other",
};

export const STAFF_SOURCES = (["facebook", "instagram", "whatsapp", "phone", "walk_in", "other"] as const).map(
  (value) => ({ value, label: SOURCE_LABEL[value] })
);

export type Segment = "vip" | "inactive" | "returning" | "new" | "one_order" | "no_orders";

export const SEGMENT_LABEL: Record<Segment, string> = {
  vip: "VIP",
  inactive: "Inactive",
  returning: "Returning",
  new: "New",
  one_order: "1 order",
  no_orders: "No orders",
};

export interface SegmentRules {
  vip_min_spent: number;
  vip_min_orders: number;
  vip_window_months: number;
  inactive_days: number;
  returning_min_orders: number;
  new_days: number;
}

export const DEFAULT_SEGMENT_RULES: SegmentRules = {
  vip_min_spent: 25000,
  vip_min_orders: 6,
  vip_window_months: 12,
  inactive_days: 120,
  returning_min_orders: 2,
  new_days: 30,
};

export type ContactChannel = "phone" | "whatsapp" | "facebook" | "instagram" | "sms" | "email" | "in_person";

export const CHANNEL_LABEL: Record<ContactChannel, string> = {
  phone: "Phone call",
  whatsapp: "WhatsApp",
  facebook: "Facebook Messenger",
  instagram: "Instagram DM",
  sms: "SMS",
  email: "Email",
  in_person: "In person",
};

/** Bangladesh districts for the address form (64). */
export const BD_DISTRICTS = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura", "Brahmanbaria", "Chandpur", "Chapai Nawabganj",
  "Chattogram", "Chuadanga", "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur", "Faridpur", "Feni", "Gaibandha", "Gazipur",
  "Gopalganj", "Habiganj", "Jamalpur", "Jashore", "Jhalokathi", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna",
  "Kishoreganj", "Kurigram", "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur", "Magura", "Manikganj", "Meherpur",
  "Moulvibazar", "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj", "Narsingdi", "Natore", "Netrokona",
  "Nilphamari", "Noakhali", "Pabna", "Panchagarh", "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi", "Rangamati",
  "Rangpur", "Satkhira", "Shariatpur", "Sherpur", "Sirajganj", "Sunamganj", "Sylhet", "Tangail", "Thakurgaon",
];

export const customerCode = (no: number) => `CUS-${String(no).padStart(5, "0")}`;

/** Bangladesh mobile → "+880 1XXX-XXXXXX", or null when it isn't a valid BD mobile. */
export function normalizeBdMobile(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("880")) d = d.slice(3);
  if (d.length === 10 && d.startsWith("1")) d = "0" + d;
  if (!/^01[3-9]\d{8}$/.test(d)) return null;
  return `+880 ${d.slice(1, 5)}-${d.slice(5)}`;
}

/** Last 10 digits, for matching the same number written different ways. */
export const phoneKey = (raw: string | null | undefined) => {
  const d = (raw ?? "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : null;
};

export interface CustomerAddressInput {
  id?: string;
  label: string;
  district: string;
  area: string;
  address: string;
  landmark: string;
  is_default: boolean;
}

export interface CustomerFormInput {
  full_name: string;
  phone: string;
  alt_phone: string;
  email: string;
  source: CustomerSource;
  social_handle: string;
  address: CustomerAddressInput | null;
  note: string;
}
