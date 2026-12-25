/** Review moderation types shared by admin server actions and client components. */

export type AdminReviewStatus = "pending" | "approved" | "hidden" | "rejected";

export const REVIEW_STATUS_LABEL: Record<AdminReviewStatus, string> = {
  pending: "Pending",
  approved: "Published",
  hidden: "Hidden",
  rejected: "Rejected",
};

export type ReviewSource = "website" | "whatsapp" | "facebook" | "instagram" | "phone" | "in_person" | "email";

export const REVIEW_SOURCE_LABEL: Record<ReviewSource, string> = {
  website: "Website",
  whatsapp: "WhatsApp",
  facebook: "Facebook",
  instagram: "Instagram",
  phone: "Phone call",
  in_person: "In person",
  email: "Email",
};

/** Sources staff can record a review from (website reviews come from customers). */
export const OFFLINE_REVIEW_SOURCES = (
  ["whatsapp", "facebook", "instagram", "phone", "in_person", "email"] as const
).map((value) => ({ value, label: REVIEW_SOURCE_LABEL[value] }));

export interface OfflineReviewInput {
  display_name: string;
  source: ReviewSource;
  rating: number;
  title: string;
  body: string;
  location: string;
  variant_label: string;
  /** yyyy-mm-dd — when the customer sent it. */
  received_on: string;
  /** Staff confirms it's a real customer's words, shared with permission. */
  confirmed: boolean;
  /** Publish now instead of leaving it pending. */
  publish: boolean;
}

export interface AdminReview {
  id: string;
  display_name: string;
  location: string | null;
  variant_label: string | null;
  rating: number;
  title: string;
  body: string;
  photos: string[];
  verified: boolean;
  status: AdminReviewStatus;
  source: ReviewSource;
  entered_by_staff: boolean;
  created_at: string;
  moderated_at: string | null;
}
