/** Sample data for demo mode. Everything here is made up. */

type Row = Record<string, unknown>;

const T0 = "2026-11-01T09:00:00.000Z";
const iso = (d: string, h = 10) => `${d}T${String(h).padStart(2, "0")}:15:00.000Z`;

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000001";

const categories: Row[] = [
  ["cat-panjabi", "পাঞ্জাবি", "panjabi", 1],
  ["cat-watches", "ঘড়ি", "watches", 2],
  ["cat-attar", "আতর", "attar", 3],
  ["cat-gift", "গিফট বক্স", "gift-box", 4],
  ["cat-books", "ইসলামিক বই", "islamic-books", 5],
  ["cat-foods", "সুন্নাহ খাবার", "foods", 6],
].map(([id, name, slug, sort]) => ({
  id, name, slug, sort_order: sort, description: null, show_dropdown: true, show_in_menu: true, menu_label: null, created_at: T0, updated_at: T0,
}));

// slug, name, category, price, compare-at, cost, variants
const P: [string, string, string, number, number | null, number, string[]][] = [
  ["oud-al-layl-attar-6ml", "Oud Al Layl Attar", "cat-attar", 890, 1090, 380, ["6ml", "12ml"]],
  ["fresh-attar-daytime", "Fresh Daytime Attar", "cat-attar", 690, null, 290, ["6ml"]],
  ["the-fragrance-duo-bundle", "The Fragrance Duo", "cat-attar", 1490, 1780, 640, [""]],
  ["charcoal-everyday-panjabi", "Charcoal Everyday Panjabi", "cat-panjabi", 2450, 2900, 1150, ["M", "L", "XL"]],
  ["cream-everyday-panjabi", "Cream Everyday Panjabi", "cat-panjabi", 2450, null, 1150, ["M", "L", "XL"]],
  ["minimalist-field-watch", "Minimalist Field Watch", "cat-watches", 3490, 4200, 1700, ["Brown leather"]],
  ["miroon-classic-steel", "MIROON Classic Steel", "cat-watches", 3990, null, 1900, ["Silver", "Black"]],
  ["miroon-heritage-leather", "MIROON Heritage Leather", "cat-watches", 3690, 4290, 1750, ["Tan", "Black"]],
  ["signature-gift-box", "Signature Gift Box", "cat-gift", 2990, 3490, 1400, [""]],
  ["the-gifting-edit-bundle", "The Gifting Edit", "cat-gift", 4490, 5200, 2100, [""]],
  ["the-seekers-journal", "The Seeker's Journal", "cat-books", 650, null, 260, ["Hardcover · Maroon"]],
  ["reflections-on-faith", "Reflections on Faith", "cat-books", 520, null, 210, ["Paperback"]],
  ["riyad-as-salihin-english", "Riyad as-Salihin (English)", "cat-books", 1350, 1500, 700, ["Hardcover"]],
  ["the-seerah-companion", "The Seerah Companion", "cat-books", 780, null, 330, ["Paperback"]],
  ["classic-reading-set-3-books", "Classic Reading Set (3 books)", "cat-books", 1890, 2200, 900, [""]],
  ["the-ramadan-reset-bundle", "The Ramadan Reset", "cat-books", 1590, 1900, 760, [""]],
  ["velvet-prayer-mat-maroon", "Velvet Prayer Mat, Maroon", "cat-gift", 1290, 1490, 560, [""]],
  ["raw-sundarbans-honey-500g", "Raw Forest Honey 500g", "cat-foods", 750, null, 420, ["500g"]],
  ["medjool-dates-1kg", "Medjool Dates 1kg", "cat-foods", 1450, 1650, 980, ["1kg"]],
  ["the-iftar-table-bundle", "The Iftar Table", "cat-foods", 2190, 2500, 1350, [""]],
];

const products: Row[] = [];
const product_variants: Row[] = [];
const inventory_batches: Row[] = [];
P.forEach(([slug, name, cat, price, compare, cost, vs], i) => {
  const id = `prod-${i + 1}`;
  products.push({
    id, slug, name, category_id: cat, status: "active", currency: "BDT", compare_at_price: compare,
    description: null, details: null, headline: null, how_to_use: [], og_image_url: null, returns_note: null,
    seo_description: null, seo_keywords: [], seo_title: null, specs: [], subtitle: null,
    created_at: iso(`2026-11-${String((i % 20) + 1).padStart(2, "0")}`), updated_at: T0,
  });
  vs.forEach((label, j) => {
    const vid = `var-${i + 1}-${j + 1}`;
    product_variants.push({
      id: vid, product_id: id, variant_label: label || null, selling_price: price, is_active: true,
      reorder_threshold: 5, sku_code: `MRN-${String(i + 1).padStart(3, "0")}-${j + 1}`, created_at: T0,
    });
    const qty = 20 + ((i * 7 + j * 3) % 25);
    inventory_batches.push({
      id: `batch-${i + 1}-${j + 1}`, variant_id: vid, supplier_id: i % 2 ? "sup-1" : "sup-2",
      purchase_date: "2026-11-05", purchase_quantity: qty + 10, remaining_quantity: qty, damaged_quantity: 0,
      supplier_unit_cost: cost, freight_allocated: 0, duties_allocated: 0, other_cost_allocated: 0,
      landed_unit_cost: cost, notes: null, created_at: T0,
    });
  });
});

const suppliers: Row[] = [
  { id: "sup-1", name: "Demo Supplier One", contact_name: "Rahim", phone: "+880 1700-000001", email: "supplier1@example.com", bin: null, notes: null, created_at: T0 },
  { id: "sup-2", name: "Demo Supplier Two", contact_name: "Karim", phone: "+880 1700-000002", email: "supplier2@example.com", bin: null, notes: null, created_at: T0 },
];

const people = [
  ["Ayesha Rahman", "Dhanmondi, Dhaka"],
  ["Tanvir Hasan", "Agrabad, Chattogram"],
  ["Nusrat Jahan", "Zindabazar, Sylhet"],
  ["Rafiq Ahmed", "Uttara, Dhaka"],
  ["Sadia Islam", "Shaheb Bazar, Rajshahi"],
  ["Imran Hossain", "Mirpur, Dhaka"],
];
const customers: Row[] = people.map(([full_name, address], i) => ({
  id: `cust-${i + 1}`, customer_no: 1001 + i, full_name, phone: `+880 1700-00010${i}`, alt_phone: null,
  email: `customer${i + 1}@example.com`, address, social_handle: null, source: i % 2 ? "facebook" : "website",
  status: "active", archived_at: null, merged_into: null, created_by: null,
  created_at: iso(`2026-11-${String(3 + i * 3).padStart(2, "0")}`), updated_at: T0,
}));
customers.push({
  id: DEMO_USER_ID, customer_no: 1100, full_name: "Demo Visitor", phone: "+880 1700-000000", alt_phone: null,
  email: "demo@miroon.example.com", address: "Gulshan, Dhaka", social_handle: null, source: "website",
  status: "active", archived_at: null, merged_into: null, created_by: null, created_at: T0, updated_at: T0,
});

const customer_addresses: Row[] = customers.map((c, i) => ({
  id: `addr-${i + 1}`, customer_id: c.id, label: "Home", district: String(c.address).split(", ")[1] ?? "Dhaka",
  area: String(c.address).split(", ")[0], address: "House 1, Road 1 (demo)", landmark: null, is_default: true,
  created_by: null, created_at: T0,
}));

const STATUSES = ["delivered", "delivered", "shipped", "confirmed", "pending", "delivered", "cancelled", "packed", "delivered", "pending", "shipped", "delivered"];
const orders: Row[] = [];
const order_items: Row[] = [];
STATUSES.forEach((status, i) => {
  const cust = customers[i % customers.length];
  const v1 = product_variants[(i * 5) % product_variants.length];
  const v2 = product_variants[(i * 3 + 7) % product_variants.length];
  const lines = i % 3 === 0 ? [[v1, 1]] : [[v1, 1], [v2, i % 2 ? 2 : 1]];
  let subtotal = 0;
  const id = `ord-${i + 1}`;
  lines.forEach(([v, q], j) => {
    const vv = v as Row;
    const price = Number(vv.selling_price);
    subtotal += price * Number(q);
    const batch = inventory_batches.find((b) => b.variant_id === vv.id);
    order_items.push({ id: `item-${i + 1}-${j + 1}`, order_id: id, variant_id: vv.id, quantity: q, unit_price: price, unit_cost_at_sale: batch?.landed_unit_cost ?? 0, created_at: T0 });
  });
  const day = String(1 + i * 2).padStart(2, "0");
  const paid = status === "delivered" || i % 4 === 1;
  orders.push({
    id, order_no: 10001 + i, customer_id: cust.id, status, subtotal, discount: 0, shipping_fee: 120, total: subtotal + 120,
    payment_method: i % 4 === 1 ? "online" : "cod", payment_status: paid ? "paid" : "unpaid",
    fulfillment_status: status === "delivered" ? "fulfilled" : "unfulfilled",
    shipment_status: status === "shipped" ? "in_transit" : status === "delivered" ? "delivered" : "pending",
    placed_at: iso(`2026-12-${day}`, 9 + (i % 8)), updated_at: iso(`2026-12-${day}`, 18),
    shipping_address: `${cust.address} (demo address)`, delivery_zone: "inside", courier: status === "pending" ? null : "Steadfast",
    tracking_number: status === "shipped" || status === "delivered" ? `DEMO${4000 + i}` : null, channel: i % 3 ? "website" : "facebook",
    notes: null, cancel_reason: status === "cancelled" ? "Customer changed mind" : null, cancelled_at: status === "cancelled" ? iso(`2026-12-${day}`, 20) : null,
    refund_amount: null, refund_method: null, refunded_at: null, return_reason: null, created_by: null,
  });
});

const product_reviews: Row[] = products.slice(0, 12).flatMap((p, i) => [
  {
    id: `rev-${i + 1}`, product_id: p.id, customer_id: null, display_name: people[i % people.length][0], location: people[i % people.length][1].split(", ")[1],
    rating: 5 - (i % 2), title: "Good quality", body: "Well packed and arrived on time. Exactly as described.", details: {}, photos: [],
    variant_label: null, verified: true, source: "website", status: "published", helpful_yes: i % 5, entered_by: null,
    moderated_at: null, moderated_by: null, created_at: iso(`2026-12-${String(2 + i).padStart(2, "0")}`),
  },
]);

const profiles: Row[] = [{ id: DEMO_USER_ID, full_name: "Demo Admin", role: "admin", created_at: T0 }];

export const DEMO_TABLES: Record<string, Row[]> = {
  categories, products, product_variants, product_images: [], inventory_batches, suppliers,
  customers, customer_addresses, orders, order_items, product_reviews, profiles,
};
