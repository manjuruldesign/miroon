import { Box1 } from "@/lib/iconsax";

/** 40px product photo for admin tables; a neutral box icon when there's no photo. */
export function ProductThumb({ src, alt = "" }: { src: string | null | undefined; alt?: string }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-lg)] bg-[var(--color-bg-secondary)] text-[var(--color-icon-secondary)]">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="size-full object-cover" loading="lazy" />
      ) : (
        <Box1 size={18} color="currentColor" variant="Bulk" />
      )}
    </span>
  );
}
