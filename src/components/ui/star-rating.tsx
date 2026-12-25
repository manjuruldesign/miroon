import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * MIROON star — Figma "Star icon" (88:4883).
 * A 5-point star (Figma star primitive, inner ratio 0.382) in a 20×20 frame. The coloured
 * star is clipped to the fill width over a pale background star, in 10% steps (0–100%).
 *  - color "brand": Icon/Primary #89122e (Figma "Yellow")
 *  - color "dark":  Icon/Primary #2b303b (Figma "Gray")
 *  - background:    Background/Secondary #f5f7fa
 */
const STAR_PATH =
  "M10 0.5L12.245 7.41L19.511 7.41L13.633 11.68L15.878 18.59L10 14.32L4.122 18.59L6.367 11.68L0.489 7.41L7.755 7.41Z";

const COLORS = { brand: "#89122e", dark: "#2b303b" } as const;
const EMPTY = "#f5f7fa";

export type StarColor = keyof typeof COLORS;

/** Fill 0–1, rounded to the nearest 10% like the Figma variants. */
export function StarIcon({
  fill = 1,
  size = 20,
  color = "brand",
  emptyColor = EMPTY,
  className,
}: {
  fill?: number;
  size?: number;
  color?: StarColor;
  /** Override the pale background star, e.g. on a pale card. */
  emptyColor?: string;
  className?: string;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, fill)) * 10) * 10;
  return (
    <span aria-hidden className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 20 20" className="absolute inset-0">
        <path d={STAR_PATH} fill={emptyColor} />
      </svg>
      {pct > 0 && (
        <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}>
          <svg width={size} height={size} viewBox="0 0 20 20" className="block">
            <path d={STAR_PATH} fill={COLORS[color]} />
          </svg>
        </span>
      )}
    </span>
  );
}

/** Five stars showing a rating out of 5, with partial stars for decimals (e.g. 4.3). */
export function StarRating({
  value,
  size = 20,
  gap = 2,
  color = "brand",
  emptyColor,
  className,
  label,
}: {
  value: number;
  size?: number;
  gap?: number;
  color?: StarColor;
  emptyColor?: string;
  className?: string;
  /** Accessible label; defaults to "Rated 4.5 out of 5". */
  label?: string;
}) {
  const shown = Math.round(value * 10) / 10;
  return (
    <span role="img" aria-label={label ?? `Rated ${shown} out of 5`} className={cn("inline-flex items-center", className)} style={{ gap }}>
      {Array.from({ length: 5 }, (_, i) => (
        <StarIcon key={i} fill={value - i} size={size} color={color} emptyColor={emptyColor} />
      ))}
    </span>
  );
}
