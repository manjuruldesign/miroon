/** Order status model (Figma "Orders · Status model"). Client-safe. */

export type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled" | "returned";
export type PaymentStatus = "unpaid" | "pending" | "paid" | "partial" | "failed" | "refunded";
export type FulfillmentStatus = "unfulfilled" | "packing" | "packed" | "fulfilled" | "returned";
export type ShipmentStatus = "not_booked" | "booked" | "in_transit" | "delivered" | "returned";
export type OrderChannel = "website" | "facebook" | "instagram" | "whatsapp" | "phone" | "walk_in" | "other";
export type Tone = "brand" | "success" | "warning" | "error" | "neutral";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone; hint: string }> = {
  pending: { label: "Pending", tone: "warning", hint: "New order, not yet verified" },
  confirmed: { label: "Confirmed", tone: "brand", hint: "Verified, stock reserved" },
  processing: { label: "Processing", tone: "brand", hint: "Being picked or packed" },
  shipped: { label: "Shipped", tone: "brand", hint: "Handed to courier" },
  delivered: { label: "Delivered", tone: "success", hint: "Courier confirmed delivery" },
  cancelled: { label: "Cancelled", tone: "error", hint: "Stopped before handover; stock released" },
  returned: { label: "Returned", tone: "error", hint: "Came back after delivery" },
};

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  unpaid: { label: "Unpaid", tone: "neutral" },
  pending: { label: "Pending", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  partial: { label: "Part paid", tone: "warning" },
  failed: { label: "Failed", tone: "error" },
  refunded: { label: "Refunded", tone: "neutral" },
};

export const FULFILLMENT_STATUS: Record<FulfillmentStatus, { label: string; tone: Tone }> = {
  unfulfilled: { label: "Unfulfilled", tone: "neutral" },
  packing: { label: "Packing", tone: "warning" },
  packed: { label: "Packed", tone: "brand" },
  fulfilled: { label: "Fulfilled", tone: "success" },
  returned: { label: "Returned", tone: "neutral" },
};

export const SHIPMENT_STATUS: Record<ShipmentStatus, { label: string; tone: Tone }> = {
  not_booked: { label: "Not booked", tone: "neutral" },
  booked: { label: "Booked", tone: "warning" },
  in_transit: { label: "In transit", tone: "brand" },
  delivered: { label: "Delivered", tone: "success" },
  returned: { label: "Returned", tone: "error" },
};

export const CHANNEL_LABEL: Record<OrderChannel, string> = {
  website: "Website",
  facebook: "Facebook",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  phone: "Phone",
  walk_in: "Walk-in",
  other: "Other",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = { cod: "Cash on delivery", online: "Online (SSLCommerz)", bkash: "bKash", nagad: "Nagad", card: "Card", bank: "Bank transfer" };

export const COURIERS = ["Steadfast", "Pathao", "RedX", "Paperfly", "Sundarban Courier", "Own rider"];

export const CANCEL_REASONS = [
  "Customer asked to cancel",
  "Couldn't reach the customer",
  "Out of stock",
  "Fake or duplicate order",
  "Address outside delivery area",
  "Other",
];

export const RETURN_REASONS = ["Damaged on arrival", "Wrong item sent", "Size or fit", "Changed mind", "Failed delivery", "Other"];

export const orderNumber = (no: number | null | undefined, id: string) => (no ? `MQ-${no}` : `MQ-${id.slice(0, 8).toUpperCase()}`);

/** The next main-status steps staff can take from each status. */
export const NEXT_STEPS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

/** Items, address and charges can change until the parcel leaves. */
export const EDITABLE: OrderStatus[] = ["pending", "confirmed"];

export interface NewOrderItem {
  variant_id: string;
  quantity: number;
  unit_price: number;
}

export interface OrderInput {
  customer_id: string;
  channel: OrderChannel;
  items: NewOrderItem[];
  address: string;
  delivery_zone: string;
  shipping_fee: number;
  discount: number;
  payment_method: string;
  payment_status: "unpaid" | "paid";
  note: string;
  confirm_now: boolean;
}
