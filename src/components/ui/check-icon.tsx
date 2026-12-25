import * as React from "react";

/**
 * Vuesax linear "check" tick (Figma component "check", 88:4859), drawn inline.
 * iconsax-react's `Check` is a bank-cheque icon, not this tick.
 */
export function CheckIcon({ size = 16, strokeWidth = 1.5, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M4 12.611 8.923 17.5 20 6.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
