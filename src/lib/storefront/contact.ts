/** Contact details and form options shared by /contact and every "contact us" entry point. */

export const CONTACT = {
  phoneDisplay: "+880 1700-000000",
  phoneHref: "tel:+8801700000000",
  whatsappHref: "https://wa.me/8801700000000",
  email: "hello@miroon.example.com",
  emailHref: "mailto:hello@miroon.example.com",
  address: "Dhaka, Bangladesh (demo)",
  mapsHref: "https://www.google.com/maps/search/?api=1&query=Dhaka%2C%20Bangladesh",
} as const;

export const CONTACT_TOPICS = [
  { value: "order", label: "অর্ডার নিয়ে" },
  { value: "product", label: "পণ্য নিয়ে প্রশ্ন" },
  { value: "returns", label: "রিটার্ন ও এক্সচেঞ্জ" },
  { value: "payment", label: "পেমেন্ট" },
  { value: "wholesale", label: "হোলসেল অর্ডার" },
  { value: "other", label: "অন্য কিছু" },
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"];

export function isContactTopic(v: string | undefined | null): v is ContactTopic {
  return CONTACT_TOPICS.some((t) => t.value === v);
}

/** Link to the contact form, optionally pre-selecting a topic. */
export function contactHref(topic?: ContactTopic) {
  return topic ? `/contact?topic=${topic}#message` : "/contact";
}
