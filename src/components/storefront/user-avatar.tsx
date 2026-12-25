/* eslint-disable @next/next/no-img-element -- exact supplied SVG / user photo */

/**
 * Profile picture with the MIROON placeholder (Figma "Avatar" 4483:137987).
 * The placeholder shows everywhere until the customer uploads their own photo.
 */
export const AVATAR_PLACEHOLDER = "/avatar-default.svg";

export function UserAvatar({ src, size = 40, className = "" }: { src?: string | null; size?: number; className?: string }) {
  return (
    <img
      src={src || AVATAR_PLACEHOLDER}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full bg-[#f2a39e] object-cover ${className}`}
    />
  );
}
