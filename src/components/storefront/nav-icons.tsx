import type { SVGProps } from "react";

/**
 * Navbar icons, taken verbatim from the Figma exports (node 4414:14192):
 * search-loupe, heart, bag-shopping-2, sparkle, user-02, chevrons-left-right.
 * Strokes use currentColor so they follow the button's text colour; the
 * heart/cart exports had their count badge baked in, which is removed here
 * (NavIconButton renders the live count). Their glyph sat at y+4 in the 24×24
 * export, hence the "0 4 20 20" viewBox.
 */
type P = SVGProps<SVGSVGElement> & { size?: number };

const base = (size: number, viewBox: string, p: Omit<P, "size">) => ({
  width: size,
  height: size,
  viewBox,
  fill: "none",
  xmlns: "http://www.w3.org/2000/svg",
  "aria-hidden": true,
  focusable: false,
  ...p,
});

export function SearchIcon({ size = 20, ...p }: P) {
  return (
    <svg {...base(size, "0 0 20 20", p)}>
      <circle cx="9.215" cy="9.215" r="5.885" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16.67 16.67L13.377 13.377" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HeartIcon({ size = 20, ...p }: P) {
  return (
    <svg {...base(size, "0 4 20 20", p)}>
      <path
        d="M10.4242 8.9785L9.99998 9.40926L9.57569 8.97843C8.80211 8.19255 7.74551 7.75 6.64277 7.75C5.54004 7.75 4.48343 8.19255 3.70985 8.97843C2.09672 10.6361 2.09672 13.2769 3.70985 14.9346L8.20373 19.4976C8.67751 19.9789 9.32464 20.25 10 20.25C10.6754 20.25 11.3225 19.9789 11.7963 19.4976L16.2902 14.9347C17.9033 13.277 17.9033 10.6362 16.2902 8.9785C15.5166 8.1926 14.4599 7.75003 13.3572 7.75003C12.2544 7.75003 11.1978 8.19259 10.4242 8.9785Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BagIcon({ size = 20, ...p }: P) {
  return (
    <svg {...base(size, "0 4 20 20", p)}>
      <path d="M7.08203 12.332C7.08203 13.9435 8.38841 15.2499 9.99991 15.2499C11.6114 15.2499 12.9178 13.9435 12.9178 12.332" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.08203 9.83277V9.41593C7.08203 7.80443 8.38841 6.49805 9.99991 6.49805C11.6114 6.49805 12.9178 7.80443 12.9178 9.41593V9.83277" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M5.38412 9.83203C4.50367 9.83203 3.77497 10.5166 3.72005 11.3954L3.33739 17.518C3.27279 18.5516 3.63832 19.5659 4.34739 20.3207C5.05646 21.0754 6.046 21.5036 7.0816 21.5036H12.9171C13.9527 21.5036 14.9422 21.0755 15.6513 20.3207C16.3604 19.5659 16.7259 18.5516 16.6613 17.518L16.2787 11.3954C16.2237 10.5166 15.495 9.83203 14.6146 9.83203H5.38412Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Filled brand sparkle used in the points pill (#B84050 by default). */
export function SparkleIcon({ size = 20, ...p }: P) {
  return (
    <svg {...base(size, "0 0 20 20", p)}>
      <path
        d="M8.59805 5.34589C9.34481 3.97988 9.71829 3.29688 10.0038 3.29688C10.2893 3.29688 10.6627 3.97988 11.4096 5.34589C12.1783 6.75189 13.2055 7.79119 14.6512 8.583C16.0196 9.33245 16.7037 9.70707 16.7037 9.99292C16.7037 10.2788 16.0191 10.6539 14.6499 11.404C13.2453 12.1735 12.2071 13.2019 11.4161 14.6491C10.6675 16.0188 10.2932 16.7037 10.0076 16.7037C9.72212 16.7037 9.34739 16.0184 8.59805 14.6477C7.82936 13.2417 6.80208 12.2024 5.35629 11.4106C3.98334 10.6587 3.29688 10.2827 3.29688 9.99685C3.29688 9.7109 3.98334 9.33494 5.35629 8.583C6.80208 7.79119 7.82936 6.75189 8.59805 5.34589Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function UserIcon({ size = 20, ...p }: P) {
  return (
    <svg {...base(size, "0 0 20 20", p)}>
      <path d="M13.3327 5.83333C13.3327 7.67428 11.8403 9.16667 9.99935 9.16667C8.1584 9.16667 6.66602 7.67428 6.66602 5.83333C6.66602 3.99238 8.1584 2.5 9.99935 2.5C11.8403 2.5 13.3327 3.99238 13.3327 5.83333Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.0007 11.666C5.83398 11.666 3.33398 13.7493 3.33398 15.8327C3.33398 16.7532 4.08018 17.4993 5.00065 17.4993H15.0007C15.9212 17.4993 16.6673 16.7532 16.6673 15.8327C16.6673 13.7493 14.1673 11.666 10.0007 11.666Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Up/down chevrons next to the profile icon (14×14). */
export function ChevronsIcon({ size = 14, ...p }: P) {
  return (
    <svg {...base(size, "0 0 14 14", p)}>
      <path d="M4.08268 5.25063C4.08268 5.25063 6.23075 2.33399 6.99935 2.33398C7.76795 2.33398 9.91602 5.25065 9.91602 5.25065" stroke="currentColor" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.08268 8.75C4.08268 8.75 6.23075 11.6667 6.99935 11.6667C7.76795 11.6667 9.91602 8.75 9.91602 8.75" stroke="currentColor" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
