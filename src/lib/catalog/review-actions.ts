"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  OFFLINE_REVIEW_SOURCES,
  type AdminReviewStatus,
  type OfflineReviewInput,
} from "@/lib/catalog/review-types";

type Result = { success: true } | { success: false; error: string; fieldErrors?: Record<string, string> };

async function staffClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

function refresh(productId: string) {
  revalidateTag("reviews", "max");
  revalidatePath(`/admin/products/${productId}/reviews`);
  revalidatePath(`/admin/products/${productId}`);
}

/** Approve, hide, reject or send back to pending. RLS limits this to staff. */
export async function setReviewStatus(
  productId: string,
  reviewId: string,
  status: AdminReviewStatus
): Promise<Result> {
  const { supabase, userId } = await staffClient();
  if (!userId) return { success: false, error: "Your session has expired. Sign in again." };

  const { error } = await supabase
    .from("product_reviews")
    .update({ status, moderated_at: new Date().toISOString(), moderated_by: userId })
    .eq("id", reviewId)
    .eq("product_id", productId);
  if (error) return { success: false, error: error.message };

  refresh(productId);
  return { success: true };
}

/**
 * Records a genuine review a customer gave outside the website (WhatsApp,
 * Facebook, phone…). It is labelled with its source on the storefront, never
 * marked as a verified website purchase, and attributed to the staff member
 * who entered it.
 */
export async function addOfflineReview(productId: string, input: OfflineReviewInput): Promise<Result> {
  const errors: Record<string, string> = {};
  const name = input.display_name.trim();
  const title = input.title.trim();
  const body = input.body.trim();

  if (!name) errors.display_name = "Enter the customer's name as they'd like it shown.";
  else if (name.length > 60) errors.display_name = "Keep the name to 60 characters.";
  if (!OFFLINE_REVIEW_SOURCES.some((s) => s.value === input.source))
    errors.source = "Choose where this review came from.";
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) errors.rating = "Pick a rating.";
  if (title.length < 3 || title.length > 120) errors.title = "Title must be 3–120 characters.";
  if (body.length < 10 || body.length > 1000) errors.body = "Review must be 10–1,000 characters.";
  if (!input.confirmed)
    errors.confirmed = "Confirm the customer gave this review and agreed to it being shown.";

  const received = input.received_on ? new Date(input.received_on) : new Date();
  if (Number.isNaN(received.getTime()) || received.getTime() > Date.now() + 86_400_000)
    errors.received_on = "Use the date the customer sent it (not a future date).";

  if (Object.keys(errors).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors: errors };

  const { supabase, userId } = await staffClient();
  if (!userId) return { success: false, error: "Your session has expired. Sign in again." };

  const { error } = await supabase.from("product_reviews").insert({
    product_id: productId,
    // Explicit null: the column defaults to auth.uid(), which would wrongly
    // record the staff member as the reviewing customer.
    customer_id: null,
    entered_by: userId,
    source: input.source,
    display_name: name,
    location: input.location.trim() || null,
    variant_label: input.variant_label.trim() || null,
    rating: input.rating,
    title,
    body,
    verified: false,
    status: input.publish ? "approved" : "pending",
    created_at: received.toISOString(),
    moderated_at: input.publish ? new Date().toISOString() : null,
    moderated_by: input.publish ? userId : null,
  });
  if (error) return { success: false, error: error.message };

  refresh(productId);
  return { success: true };
}
