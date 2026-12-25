/** Settings navigation, shared by the client sidebar and the server overview page. */
import type { Icon } from "iconsax-react";
import {
  Building,
  Card,
  Clock,
  Global,
  Home2,
  Lock,
  Notification,
  Profile,
  Profile2User,
  ReceiptEdit,
  Refresh2,
  ShieldTick,
  Truck,
} from "@/lib/iconsax";

export const SETTINGS_NAV: { group: string; items: { label: string; href: string; icon: Icon; hint: string }[] }[] = [
  {
    group: "Business",
    items: [
      { label: "Overview", href: "/admin/settings", icon: Home2, hint: "" },
      { label: "Business profile", href: "/admin/settings/business", icon: Building, hint: "Name, contact and address" },
      { label: "General", href: "/admin/settings/general", icon: Global, hint: "Currency, time zone, formats" },
    ],
  },
  {
    group: "Team",
    items: [
      { label: "Staff", href: "/admin/settings/staff", icon: Profile2User, hint: "Team members and access" },
      { label: "Roles & permissions", href: "/admin/settings/roles", icon: ShieldTick, hint: "What each role can do" },
    ],
  },
  {
    group: "Store",
    items: [
      { label: "Orders & points", href: "/admin/settings/orders", icon: ReceiptEdit, hint: "Points and vouchers at checkout" },
      { label: "Payments", href: "/admin/settings/payments", icon: Card, hint: "Methods shown at checkout" },
      { label: "Delivery", href: "/admin/settings/delivery", icon: Truck, hint: "Zones, charges and couriers" },
      { label: "Notifications", href: "/admin/settings/notifications", icon: Notification, hint: "Alerts for the team" },
    ],
  },
  {
    group: "System",
    items: [
      { label: "Integrations", href: "/admin/settings/integrations", icon: Refresh2, hint: "Couriers, payments, analytics" },
      { label: "Security", href: "/admin/settings/security", icon: Lock, hint: "Password and sessions" },
      { label: "Activity log", href: "/admin/settings/activity", icon: Clock, hint: "Who changed what, and when" },
    ],
  },
  {
    group: "Your account",
    items: [{ label: "Your preferences", href: "/admin/settings/preferences", icon: Profile, hint: "Your name and display" }],
  },
];
