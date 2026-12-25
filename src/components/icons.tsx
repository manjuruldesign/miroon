/**
 * Hand-built icon set standing in for the Figma file's actual icon assets
 * (vuesax "bulk" icon pack, Tabler icons, and a couple of bespoke marks).
 *
 * This environment's network proxy blocks direct requests to figma.com, so
 * the real exported SVGs referenced by the design (e.g.
 * https://www.figma.com/api/mcp/asset/...) can't be downloaded — only the
 * Figma MCP tool calls themselves succeed, not raw fetches of the asset
 * URLs they return. These are redrawn by eye against the Figma screenshots
 * to match silhouette, proportions and duotone fill style as closely as
 * possible. Swap in the real exports if they're ever supplied as files.
 */
import * as React from "react";

type IconProps = React.SVGProps<SVGSVGElement>;

/** vuesax/bulk/sms — email field icon */
export function MailIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M1.667 6.333c0-1.473 1.194-2.666 2.666-2.666h11.334c1.472 0 2.666 1.193 2.666 2.666v7.334c0 1.472-1.194 2.666-2.666 2.666H4.333c-1.472 0-2.666-1.194-2.666-2.666V6.333Z"
        fill="currentColor"
        fillOpacity="0.35"
      />
      <path
        d="m2.5 6.25 6.158 4.313a2.5 2.5 0 0 0 2.684 0L17.5 6.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** vuesax/bulk/lock — password field icon */
export function LockIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M3.333 9.167c0-.92.747-1.667 1.667-1.667h10c.92 0 1.667.746 1.667 1.667v6.666c0 .92-.746 1.667-1.667 1.667H5c-.92 0-1.667-.746-1.667-1.667V9.167Z"
        fill="currentColor"
        fillOpacity="0.35"
      />
      <path
        d="M6.25 7.5V6.25a3.75 3.75 0 1 1 7.5 0V7.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="10" cy="12.083" r="1.25" fill="currentColor" />
    </svg>
  );
}

/** vuesax/bulk/eye-slash — "hide password" state (password currently masked) */
export function EyeSlashIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M8.183 8.183a2.5 2.5 0 0 0 3.634 3.634"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.73 5.342A8.3 8.3 0 0 0 10 4.917c-4.583 0-7.5 5.083-7.5 5.083a13.84 13.84 0 0 0 2.567 3.1M6.95 15.098A8 8 0 0 0 10 15.083c4.583 0 7.5-5.083 7.5-5.083a13.78 13.78 0 0 0-1.89-2.52"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M2.5 2.5 17.5 17.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** vuesax/bulk/frame (eye) — "show password" state (password currently visible) */
export function EyeIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M2.5 10s2.917-5.083 7.5-5.083S17.5 10 17.5 10s-2.917 5.083-7.5 5.083S2.5 10 2.5 10Z"
        fill="currentColor"
        fillOpacity="0.35"
      />
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** tabler:alert-circle — inline field-error icon */
export function AlertCircleIcon(props: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" {...props}>
      <circle cx="8" cy="8" r="6.333" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 5.333V8.667" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="8" cy="11" r="0.75" fill="currentColor" />
    </svg>
  );
}

/** check mark used inside the checked Checkbox */
export function CheckIcon(props: IconProps) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" {...props}>
      <path
        d="M2.917 7.292 5.542 9.917l5.541-5.834"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** vuesax/bold/info-circle — Error (lighter/large) + Warning + Information alert icon */
export function InfoCircleIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M10 1.667c-4.595 0-8.333 3.738-8.333 8.333 0 4.595 3.738 8.333 8.333 8.333 4.595 0 8.333-3.738 8.333-8.333 0-4.595-3.738-8.333-8.333-8.333Zm.833 12.5a.833.833 0 1 1-1.666 0V9.583a.833.833 0 1 1 1.666 0v4.584Zm-.833-6.459a1.042 1.042 0 1 1 0-2.083 1.042 1.042 0 0 1 0 2.083Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** vuesax/bold/danger — Error + Stroke + Small alert icon */
export function DangerIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M8.995 2.343 2.102 14.167a1.818 1.818 0 0 0 1.575 2.727h13.786a1.818 1.818 0 0 0 1.575-2.727L12.145 2.343a1.818 1.818 0 0 0-3.15 0ZM10 7.083a.833.833 0 0 1 .833.834v3.333a.833.833 0 1 1-1.666 0V7.917A.833.833 0 0 1 10 7.083Zm.833 6.25a.833.833 0 1 1-1.666 0 .833.833 0 0 1 1.666 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** vuesax/bold/star — Feature alert icon */
export function StarIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="m10 1.667 2.455 4.975 5.49.8-3.973 3.871.938 5.47L10 14.142l-4.91 2.641.938-5.47-3.973-3.87 5.49-.801L10 1.667Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** vuesax/linear/export — alert action-link icon ("Upgrade") */
export function ExportIcon(props: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M9.167 11.667 17.5 3.333M17.5 3.333h-5.833M17.5 3.333v5.833M15.833 10.833v3.334c0 1.414 0 2.12-.439 2.56-.438.439-1.145.439-2.56.439H6.667c-1.414 0-2.121 0-2.56-.44-.44-.438-.44-1.145-.44-2.56V7.5c0-1.414 0-2.121.44-2.56.439-.44 1.146-.44 2.56-.44H10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** vuesax/bold/tick-circle — success toast icon */
export function TickCircleIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M10 1.667c-4.595 0-8.333 3.738-8.333 8.333 0 4.595 3.738 8.333 8.333 8.333 4.595 0 8.333-3.738 8.333-8.333 0-4.595-3.738-8.333-8.333-8.333Zm3.866 6.517-4.383 4.383a.828.828 0 0 1-1.175 0l-2.175-2.175a.833.833 0 1 1 1.179-1.179l1.587 1.588 3.796-3.796a.833.833 0 0 1 1.179 1.179h-.008Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** close ("x") icon used on the dismissible toast */
export function CloseIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="m5 5 10 10M15 5 5 15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** vuesax/bulk/home-2 — Overview nav item */
export function HomeIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M8.242 2.108 3.633 5.725c-.766.6-1.391 1.875-1.391 2.841v6.084c0 2.009 1.633 3.65 3.642 3.65h8.233c2.009 0 3.642-1.641 3.642-3.642V8.675c0-1.034-.692-2.359-1.541-2.95l-5.3-3.717c-1.209-.85-3.159-.809-4.326.1Z"
        fill="currentColor"
        fillOpacity="0.35"
      />
      <path d="M10 15.417v-2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** vuesax/bulk/receipt-text — Orders nav item / recent-orders panel */
export function ReceiptIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M5 2.5h10a1.667 1.667 0 0 1 1.667 1.667v12.5a.417.417 0 0 1-.64.352l-1.86-1.19-1.86 1.19a.417.417 0 0 1-.447 0l-1.86-1.19-1.86 1.19a.417.417 0 0 1-.447 0l-1.86-1.19-1.86 1.19a.417.417 0 0 1-.64-.352v-12.5A1.667 1.667 0 0 1 5 2.5Z"
        fill="currentColor"
        fillOpacity="0.35"
      />
      <path d="M6.667 6.667h6.666M6.667 10h6.666M6.667 13.333h3.333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** vuesax/bold/receipt-text — filled variant, used on the KPI "Orders" icon */
export function ReceiptSolidIcon(props: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M5 2.5h10a1.667 1.667 0 0 1 1.667 1.667v12.5a.417.417 0 0 1-.64.352l-1.86-1.19-1.86 1.19a.417.417 0 0 1-.447 0l-1.86-1.19-1.86 1.19a.417.417 0 0 1-.447 0l-1.86-1.19-1.86 1.19a.417.417 0 0 1-.64-.352v-12.5A1.667 1.667 0 0 1 5 2.5Z"
        fill="currentColor"
      />
      <path d="M6.667 6.667h6.666M6.667 10h6.666M6.667 13.333h3.333" stroke="var(--color-brand-50,#fdf1f4)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** vuesax/bulk/3dcube — Products nav item */
export function CubeIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="m10 2.083 7.083 4.084v7.666L10 17.917l-7.083-4.084V6.167L10 2.083Z" fill="currentColor" fillOpacity="0.35" />
      <path d="M2.917 6.167 10 10.25l7.083-4.083M10 10.25v7.667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** vuesax/bulk/archive — Inventory nav item */
export function ArchiveIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M2.5 5.833c0-.92.746-1.666 1.667-1.666h11.666c.92 0 1.667.746 1.667 1.666V15c0 1.38-1.12 2.5-2.5 2.5H5c-1.38 0-2.5-1.12-2.5-2.5V5.833Z" fill="currentColor" fillOpacity="0.35" />
      <path d="M1.667 5.833c0-.92.746-1.666 1.666-1.666h13.334c.92 0 1.666.746 1.666 1.666v1.25H1.667v-1.25Z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8.333 10.417h3.334" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** vuesax/bulk/profile-2user — Customers nav item */
export function UsersIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <circle cx="7.5" cy="6.25" r="2.917" fill="currentColor" fillOpacity="0.35" />
      <path d="M2.917 16.25c0-2.3 2.05-4.167 4.583-4.167s4.583 1.866 4.583 4.167" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M13.333 5c1.306.2 2.292 1.293 2.292 2.604 0 1.31-.986 2.405-2.292 2.604M15.417 12.671c1.14.33 1.98 1.158 1.98 2.246" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** vuesax/bulk/menu-board — Content nav item */
export function MenuBoardIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <rect x="2.5" y="2.5" width="15" height="15" rx="3" fill="currentColor" fillOpacity="0.35" />
      <path d="M6.667 7.5h6.666M6.667 10.833h6.666M6.667 14.167h3.333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** vuesax/bulk/setting-2 — Settings nav item */
export function SettingsIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <circle cx="10" cy="10" r="2.917" fill="currentColor" fillOpacity="0.35" />
      <path
        d="M2.5 10.833v-1.666l1.692-.3c.117-.409.283-.8.5-1.159L3.667 6.25l1.183-1.183 1.458 1.025c.359-.217.75-.383 1.159-.5L7.767 3.9h1.666l.3 1.692c.409.117.8.283 1.159.5l1.458-1.025 1.183 1.183-1.025 1.458c.217.359.383.75.5 1.159l1.692.3v1.666l-1.692.3c-.117.409-.283.8-.5 1.159l1.025 1.458-1.183 1.183-1.458-1.025c-.359.217-.75.383-1.159.5l-.3 1.692H7.767l-.3-1.692a5.047 5.047 0 0 1-1.159-.5l-1.458 1.025-1.183-1.183 1.025-1.458a5.047 5.047 0 0 1-.5-1.159l-1.692-.3Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** vuesax/bulk/logout — Log out nav item */
export function LogoutIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M8.333 6.25V5A2.5 2.5 0 0 1 10.833 2.5h3.334A2.5 2.5 0 0 1 16.667 5v10a2.5 2.5 0 0 1-2.5 2.5h-3.334A2.5 2.5 0 0 1 8.333 15v-1.25" fill="currentColor" fillOpacity="0.35" />
      <path
        d="M8.333 6.25V5A2.5 2.5 0 0 1 10.833 2.5h3.334A2.5 2.5 0 0 1 16.667 5v10a2.5 2.5 0 0 1-2.5 2.5h-3.334A2.5 2.5 0 0 1 8.333 15v-1.25M12.5 10H3.333M5.833 7.083 2.917 10l2.916 2.917"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** vuesax/linear/search-normal — top bar search field */
export function SearchIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <circle cx="9.167" cy="9.167" r="6.667" stroke="currentColor" strokeWidth="1.5" />
      <path d="m17.5 17.5-3.625-3.625" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** chevrons-left-right (rotated) — profile menu disclosure chevron */
export function ChevronUpDownIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="m6.667 12.5 3.333 3.333 3.333-3.333M6.667 7.5 10 4.167 13.333 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** vuesax/linear/arrow-up — "Export" action icon */
export function ArrowUpIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M10 15.833V4.167M5 9.167 10 4.167l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** vuesax/linear/arrow-down — chevron for filter/date dropdown triggers */
export function ChevronDownIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** vuesax/linear/add — "Add product" action icon */
export function PlusIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M10 4.167v11.666M4.167 10h11.666" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** vuesax/bulk/calendar-2 — date-range filter trigger */
export function CalendarIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M2.5 7.917h15V15a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 15V7.917Z" fill="currentColor" fillOpacity="0.35" />
      <path d="M2.5 7.917V5.833a1.667 1.667 0 0 1 1.667-1.666h11.666A1.667 1.667 0 0 1 17.5 5.833v2.084h-15ZM5.833 2.5v2.5M14.167 2.5v2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** vuesax/bold/chart — KPI "Total Sales" icon */
export function ChartBarIcon(props: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M3.333 17.5a.833.833 0 0 1-.833-.833V8.333a.833.833 0 0 1 .833-.833H5a.833.833 0 0 1 .833.833v8.334A.833.833 0 0 1 5 17.5H3.333ZM9.167 17.5a.833.833 0 0 1-.834-.833V3.333A.833.833 0 0 1 9.167 2.5h1.666a.833.833 0 0 1 .834.833v13.334a.833.833 0 0 1-.834.833H9.167ZM15 17.5a.833.833 0 0 1-.833-.833V11.667a.833.833 0 0 1 .833-.834h1.667a.833.833 0 0 1 .833.834v5a.833.833 0 0 1-.833.833H15Z" fill="currentColor" />
    </svg>
  );
}

/** vuesax/bold/money — KPI "Revenue" icon */
export function MoneyIcon(props: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M15.833 3.333H4.167A2.5 2.5 0 0 0 1.667 5.833v8.334a2.5 2.5 0 0 0 2.5 2.5h11.666a2.5 2.5 0 0 0 2.5-2.5V5.833a2.5 2.5 0 0 0-2.5-2.5ZM10 13.125A3.125 3.125 0 1 1 10 6.875a3.125 3.125 0 0 1 0 6.25Z" fill="currentColor" />
    </svg>
  );
}

/** vuesax/bold/receipt-edit — KPI "Avg. Order Value" icon */
export function ReceiptEditIcon(props: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M5 2.5h10a1.667 1.667 0 0 1 1.667 1.667v12.5a.417.417 0 0 1-.64.352l-1.86-1.19-1.86 1.19a.417.417 0 0 1-.447 0l-1.86-1.19-1.86 1.19a.417.417 0 0 1-.447 0l-1.86-1.19-1.86 1.19a.417.417 0 0 1-.64-.352v-12.5A1.667 1.667 0 0 1 5 2.5Z" fill="currentColor" />
      <path d="M6.667 7.083h6.666M6.667 10h4.166" stroke="var(--color-brand-50,#fdf1f4)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** vuesax/bold/dollar-circle — "no sales yet" empty-state icon */
export function DollarCircleIcon(props: IconProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10 10-4.49 10-10S17.51 2 12 2Zm.75 15.08v.6c0 .4-.34.74-.75.74s-.75-.34-.75-.74v-.58c-.84-.15-1.59-.59-2.1-1.26a.75.75 0 0 1 1.2-.9c.36.48.98.78 1.65.78 1.07 0 1.95-.72 1.95-1.6s-.88-1.6-1.95-1.6c-1.9 0-3.45-1.39-3.45-3.1 0-1.49 1.17-2.73 2.7-3.03v-.57c0-.41.34-.75.75-.75s.75.34.75.75v.56c.75.14 1.41.52 1.89 1.09a.75.75 0 1 1-1.15.96 1.86 1.86 0 0 0-1.49-.69c-1.07 0-1.95.71-1.95 1.58 0 .88.88 1.6 1.95 1.6 1.9 0 3.45 1.39 3.45 3.1 0 1.49-1.17 2.74-2.7 3.04Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** vuesax/bold/bag-2 — "no orders" empty-state icon */
export function BagIcon(props: IconProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M17.606 8.158H6.394c-1.67 0-2.95 1.17-2.77 2.59l1.08 8.47c.21 1.68 1.17 3 3.05 3h6.5c1.88 0 2.83-1.32 3.05-3l1.08-8.47c.17-1.42-1.11-2.59-2.78-2.59ZM8.25 6.5c0-2.21 1.79-4 4-4s4 1.79 4 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** vuesax/linear/danger — panel error-state icon */
export function DangerOutlineIcon(props: IconProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M10.8 3.2 3.07 16.5a2.1 2.1 0 0 0 1.82 3.15h15.46a2.1 2.1 0 0 0 1.82-3.15L14.44 3.2a2.1 2.1 0 0 0-3.64 0Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12 8.667v4.666" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="12" cy="16.5" r="1" fill="currentColor" />
    </svg>
  );
}

/** vuesax/linear/menu — hamburger trigger for the mobile nav drawer */
export function MenuIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M2.5 5.833h15M2.5 10h15M2.5 14.167h15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * MIROON logo — the official brand SVG (public/miroon-logo.svg, 58×28),
 * served exactly as supplied. Use this component everywhere the logo appears;
 * pass `height` to scale it (width follows the 58:28 ratio).
 */
export function MiroonLogo({ className, height = 28 }: { className?: string; height?: number }) {
  const width = Math.round((height * 58) / 28 * 100) / 100;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static vector logo, no optimisation needed
    <img src="/miroon-logo.svg" alt="MIROON" width={width} height={height} className={className} style={{ height, width }} />
  );
}
