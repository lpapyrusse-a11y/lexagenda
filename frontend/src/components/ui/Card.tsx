import React from "react";
import clsx from "clsx";

export type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  variant?: "stat" | "medium" | "large";
  title?: string;
};

const base = "bg-white rounded-lg shadow-sm border";
const variants: Record<NonNullable<CardProps["variant"]>, string> = {
  stat: "p-4",
  medium: "p-4 md:p-6",
  large: "p-4 md:p-8",
};

export default function Card({ variant = "medium", title, className, children, ...props }: CardProps) {
  return (
    <div className={clsx(base, variants[variant], className)} {...props}>
      {title && <h3 className="text-sm font-semibold text-primary-700 mb-2">{title}</h3>}
      {children}
    </div>
  );
}