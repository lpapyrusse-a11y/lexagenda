"use client";
import React from "react";
import clsx from "clsx";
import { useRouter } from "next/navigation";

export type Column<T> = {
  key: keyof T;
  label: string;
  className?: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  id?: string;
};

type RowAccentVariant = "success" | "warn" | "danger" | "neutral";

export type DataTableProps<T> = {
  columns: Column<T>[];
  data: T[];
  zebra?: boolean;
  className?: string;
  headerTint?: "neutral" | "primary";
  rowAccent?: (row: T) => RowAccentVariant | null | undefined;
  compact?: boolean;
  rowHref?: (row: T, idx: number) => string;
  onRowClick?: (row: T, idx: number) => void;
};

export default function DataTable<T extends Record<string, unknown>>({ columns, data, zebra = false, className, headerTint = "neutral", rowAccent, compact = false, rowHref, onRowClick }: DataTableProps<T>) {
  const router = useRouter();
  const headerClass = headerTint === "primary" ? "bg-primary-900/5 text-primary-700" : "bg-neutral-100";
  const cellPadding = compact ? "px-2 py-1" : "px-3 py-2";

  const accentBg: Record<RowAccentVariant, string> = {
    success: "bg-success-500/5",
    warn: "bg-warn-500/5",
    danger: "bg-danger-500/5",
    neutral: "bg-neutral-200/30",
  };

  return (
    <div className={clsx("overflow-auto border rounded-lg shadow-sm", className)}>
      <table className="min-w-full divide-y divide-neutral-300">
        <thead className={clsx(headerClass, "sticky top-0 z-10")}>
          <tr>
            {columns.map((col) => (
              <th key={col.id ?? String(col.key)} className={clsx("text-left text-xs font-semibold px-3 py-2", headerTint === "primary" ? "text-primary-700" : "text-neutral-600", col.className)}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-300">
          {data.map((row, idx) => {
            const accent = rowAccent?.(row);
            const clickable = Boolean(rowHref || onRowClick);
            const handleClick = () => {
              if (onRowClick) onRowClick(row, idx);
              else if (rowHref) router.push(rowHref(row, idx));
            };
            return (
              <tr
                key={idx}
                onClick={clickable ? handleClick : undefined}
                className={clsx(
                  zebra && idx % 2 === 1 && "bg-neutral-100",
                  accent && accentBg[accent],
                  "hover:bg-neutral-100 transition-colors",
                  clickable && "cursor-pointer"
                )}
              > 
                {columns.map((col) => (
                  <td key={col.id ?? String(col.key)} className={clsx("text-sm text-neutral-600", cellPadding, col.className)}>
                    {col.render ? col.render(row[col.key], row) : String(row[col.key])}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {/* Pagination placeholder */}
      <div className="p-2 flex justify-end gap-2">
        <button className="text-sm px-2 py-1 rounded border">Préc.</button>
        <button className="text-sm px-2 py-1 rounded border">Suiv.</button>
      </div>
    </div>
  );
}
