import React, { forwardRef } from "react";
import clsx from "clsx";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: React.ReactNode;
  error?: string;
  helperText?: string;
};

const inputBase = "w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500";

const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, helperText, className, ...props },
  ref
) {
  return (
    <div className="space-y-1">
      {label && <label className="text-sm font-medium text-neutral-600 flex items-center gap-1">{label}</label>}
      <input ref={ref} className={clsx(inputBase, className, error && "border-danger-500 focus:ring-danger-500")} {...props} />
      {helperText && !error && (
        <p className="text-xs text-neutral-600">{helperText}</p>
      )}
      {error && <p className="text-xs text-danger-500">{error}</p>}
    </div>
  );
});

export default Input;
