import React from "react";
import clsx from "clsx";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "icon";
  size?: "sm" | "md" | "lg";
};

const base = "inline-flex items-center justify-center rounded-md font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:pointer-events-none transition-colors";

const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "text-sm px-3 py-1.5",
  md: "text-sm px-4 py-2",
  lg: "text-base px-5 py-2.5",
};

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "bg-accent-500 text-white shadow-sm hover:bg-accent-700 focus-visible:ring-accent-500/30",
  secondary: "bg-white text-primary-700 border border-neutral-300 hover:bg-neutral-100 focus-visible:ring-neutral-300",
  ghost: "bg-transparent text-primary-700 hover:bg-neutral-100 focus-visible:ring-neutral-300",
  danger: "bg-danger-500 text-white hover:brightness-95 focus-visible:ring-danger-500/30",
  icon: "bg-white text-primary-700 hover:bg-neutral-100 focus-visible:ring-neutral-300 p-2",
};

export function Button({ variant = "primary", size = "md", className, children, ...props }: ButtonProps) {
  return (
    <button
      className={clsx(base, sizes[size], variants[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;