import React from "react";
import clsx from "clsx";

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "success" | "warn" | "danger" | "neutral";
};

const base = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium";
const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
  success: "bg-success-500/15 text-success-500",
  warn: "bg-warn-500/15 text-warn-500",
  danger: "bg-danger-500/15 text-danger-500",
  neutral: "bg-neutral-300/50 text-neutral-600",
};

export default function Badge({ variant = "neutral", className, children, ...props }: BadgeProps) {
  return (
    <span className={clsx(base, variants[variant], className)} {...props}>
      {children}
    </span>
  );
}