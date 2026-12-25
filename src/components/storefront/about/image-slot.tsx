import Image from "next/image";

type Props = {
  src: string | null | undefined;
  alt: string;
  className?: string;
  /** Background shown until a real photo is set. */
  tone?: string;
  sizes?: string;
  priority?: boolean;
};

/**
 * Photo slot that keeps the Figma geometry. Renders the image when one is set
 * in ABOUT_IMAGES / article data, otherwise a soft branded placeholder.
 */
export function ImageSlot({ src, alt, className = "", tone = "#ece7e3", sizes = "100vw", priority }: Props) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={src ? undefined : { backgroundColor: tone }}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_20%,rgba(255,255,255,0.55),transparent_60%),radial-gradient(90%_80%_at_20%_100%,rgba(137,18,46,0.10),transparent_70%)]"
        />
      )}
    </div>
  );
}
