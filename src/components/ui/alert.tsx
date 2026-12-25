"use client";

import * as React from "react";
import { XClose } from "@/components/ui/x-close";
import { cn } from "@/lib/cn";
import { InfoCircle, Danger, TickCircle, Star1, Export } from "@/lib/iconsax";

type SvgIconProps = React.SVGProps<SVGSVGElement>;

const InfoCircleIcon = (props: SvgIconProps) => (
  <InfoCircle variant="Bold" {...(props as Record<string, unknown>)} />
);
const DangerIcon = (props: SvgIconProps) => (
  <Danger variant="Bold" {...(props as Record<string, unknown>)} />
);
const TickCircleIcon = (props: SvgIconProps) => (
  <TickCircle variant="Bold" {...(props as Record<string, unknown>)} />
);
const StarIcon = (props: SvgIconProps) => (
  <Star1 variant="Bold" {...(props as Record<string, unknown>)} />
);
const ExportIcon = (props: SvgIconProps) => (
  <Export variant="Linear" {...(props as Record<string, unknown>)} />
);

/**
 * Alert / Notification / Toast — Figma component "AlertNotificationToast"
 * (node 68:2430). A single component covering every `status` × `style` ×
 * `size` combination from the design:
 *
 * - status: error | warning | success | information | feature
 * - style (here `appearance`, to avoid colliding with the DOM `style` prop):
 *     lighter — tinted background + tinted border, colored by status
 *     stroke  — white background + subtle border + shadow, same for every status
 * - size: small (a 36px pill, single line, inline action) |
 *         large (a card with title + description + a row of actions)
 *
 * Renders as a static banner/notification by default; pass `onDismiss` for a
 * dismiss ("x") control, and `role="status"`/`"alert"` is picked automatically
 * from `status`.
 */

export type AlertStatus = "error" | "warning" | "success" | "information" | "feature";
export type AlertAppearance = "lighter" | "stroke";
export type AlertSize = "small" | "large";

export interface AlertAction {
  label: string;
  onClick?: () => void;
  href?: string;
  /** Show the export/arrow glyph after the label (Figma's "Upgrade" action). */
  icon?: boolean;
}

export interface AlertProps {
  status?: AlertStatus;
  appearance?: AlertAppearance;
  size?: AlertSize;
  /** Override the default per-status icon. Pass `false` to hide it (Figma's `leftIcon` toggle). */
  icon?: React.ReactNode | false;
  title: React.ReactNode;
  /** Large size only — small (pill) alerts are single-line. */
  description?: React.ReactNode;
  primaryAction?: AlertAction;
  /** Rendered only alongside `primaryAction`, separated by a dot (Figma's `doubleLink`). */
  secondaryAction?: AlertAction;
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
}

const STATUS_ICON: Record<AlertStatus, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  error: InfoCircleIcon,
  warning: InfoCircleIcon,
  success: TickCircleIcon,
  information: InfoCircleIcon,
  feature: StarIcon,
};

const LIGHTER_CLASSES: Record<AlertStatus, { bg: string; border: string; icon: string }> = {
  error: {
    bg: "bg-[var(--color-error-50)]",
    border: "border-[var(--color-error-200)]",
    icon: "text-[var(--color-error-500)]",
  },
  warning: {
    bg: "bg-[var(--color-warning-50)]",
    border: "border-[var(--color-warning-200)]",
    icon: "text-[var(--color-warning-500)]",
  },
  success: {
    bg: "bg-[var(--color-success-50)]",
    border: "border-[var(--color-success-200)]",
    icon: "text-[var(--color-success-500)]",
  },
  information: {
    bg: "bg-[var(--color-brand-50)]",
    border: "border-[var(--color-brand-200)]",
    icon: "text-[var(--color-brand-500)]",
  },
  feature: {
    bg: "bg-[var(--color-neutral-50)]",
    border: "border-[var(--color-neutral-200)]",
    icon: "text-[var(--color-neutral-600)]",
  },
};

const ACTION_TEXT_CLASS: Record<AlertStatus, string> = {
  error: "text-[var(--color-error-600)] hover:text-[var(--color-error-700)]",
  warning: "text-[var(--color-warning-700)] hover:text-[var(--color-warning-800)]",
  success: "text-[var(--color-success-600)] hover:text-[var(--color-success-700)]",
  information: "text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]",
  feature: "text-[var(--color-neutral-700)] hover:text-[var(--color-neutral-900)]",
};

function ActionLink({
  action,
  className,
}: {
  action: AlertAction;
  className: string;
}) {
  const content = (
    <>
      {action.label}
      {action.icon && <ExportIcon className="size-4" />}
    </>
  );
  const sharedClassName = cn(
    "inline-flex items-center gap-1 text-[length:var(--text-sm)] font-medium underline-offset-2 hover:underline",
    className
  );
  if (action.href) {
    return (
      <a href={action.href} className={sharedClassName}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" onClick={action.onClick} className={sharedClassName}>
      {content}
    </button>
  );
}

export function Alert({
  status = "information",
  appearance = "lighter",
  size = "large",
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  dismissible,
  onDismiss,
  className,
}: AlertProps) {
  const isStroke = appearance === "stroke";
  const isSmall = size === "small";
  const lighter = LIGHTER_CLASSES[status];

  // Figma data: every status/size uses the same glyph for a given status,
  // except Error + Stroke + Small, which swaps to the sharper "danger" mark.
  const DefaultIcon = status === "error" && isStroke && isSmall ? DangerIcon : STATUS_ICON[status];
  const iconClassName = isStroke ? "text-[var(--color-neutral-600)]" : lighter.icon;
  const resolvedIcon =
    icon === false
      ? null
      : icon !== undefined
        ? icon
        : <DefaultIcon className={cn("size-5 shrink-0", iconClassName)} />;

  const showDismiss = dismissible ?? Boolean(onDismiss);
  const showActions = Boolean(primaryAction);

  const actionTextClass = isStroke ? "text-[var(--color-neutral-700)] hover:text-[var(--color-neutral-900)]" : ACTION_TEXT_CLASS[status];

  if (isSmall) {
    return (
      <div
        role={status === "error" ? "alert" : "status"}
        className={cn(
          "inline-flex w-full max-w-fit items-center gap-2 rounded-[var(--radius-full)] px-2.5 py-2",
          isStroke
            ? "border-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-neutral-0)] shadow-xl"
            : cn(lighter.bg),
          className
        )}
      >
        {resolvedIcon}
        <span className="flex-1 whitespace-nowrap text-[length:var(--text-sm)] leading-[20px] font-medium text-[var(--color-neutral-900)]">
          {title}
        </span>
        {primaryAction && (
          <ActionLink action={primaryAction} className={actionTextClass} />
        )}
        {showDismiss && (
          <XClose label="Dismiss" onClick={onDismiss} className="-my-1.5 -mr-1.5" />
        )}
      </div>
    );
  }

  return (
    <div
      role={status === "error" ? "alert" : "status"}
      className={cn(
        "flex w-full max-w-[390px] items-start gap-3 rounded-[var(--radius-3xl)] border px-3.5 pt-3.5 pb-4",
        isStroke
          ? "border-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-neutral-0)] shadow-xl"
          : cn(lighter.bg, lighter.border),
        className
      )}
    >
      {resolvedIcon}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-[var(--color-neutral-900)]">
          {title}
        </p>
        {description && (
          <p className="w-full text-[length:var(--text-sm)] leading-[20px] text-[var(--color-neutral-600)]">
            {description}
          </p>
        )}
        {showActions && (
          <div className="mt-1 flex items-center gap-3">
            {primaryAction && <ActionLink action={primaryAction} className={actionTextClass} />}
            {secondaryAction && (
              <>
                <span className="size-1 shrink-0 rounded-full bg-[var(--color-neutral-300)]" />
                <ActionLink action={secondaryAction} className={actionTextClass} />
              </>
            )}
          </div>
        )}
      </div>
      {showDismiss && (
        <XClose label="Dismiss" onClick={onDismiss} className="-mt-1.5 -mr-1.5" />
      )}
    </div>
  );
}
