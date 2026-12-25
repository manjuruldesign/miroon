import { Danger } from "@/lib/iconsax";
import { Button } from "@/components/ui/button";

export function PanelErrorState({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-[var(--spacing-lg)] py-[var(--spacing-5xl)] text-center">
      <span className="flex size-12 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-error-100)] text-[var(--color-error-600)]">
        <Danger variant="Bold" size={24} color="currentColor" />
      </span>
      <div>
        <p className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{title}</p>
        <p className="mt-1 max-w-[320px] text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">
          {description}
        </p>
      </div>
      <Button variant="secondary" size="small" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
