"use client";
import React from "react";
import Input from "@/components/ui/Input";
import { Menu } from "lucide-react";

export default function Header({ onOpenMenu, user }: { onOpenMenu?: () => void; user?: { first_name?: string; last_name?: string } }) {
  const today = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
  const initials = ((user?.first_name?.[0] || "").toUpperCase() + (user?.last_name?.[0] || "").toUpperCase()).slice(0, 2) || "--";
  const fullName = `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() || "Utilisateur";
  return (
    <header className="bg-white border-b border-neutral-300 h-[64px] flex items-center justify-between px-4">
      <div className="flex items-center gap-3">
        <button className="sm:hidden p-2 rounded-md border" aria-label="Ouvrir le menu" onClick={onOpenMenu}>
          <Menu size={18} />
        </button>
        <Input placeholder="Rechercher..." className="w-40 sm:w-64" />
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-neutral-600">{today}</span>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center text-sm font-semibold">{initials}</div>
          <span className="text-sm font-medium text-neutral-800">{fullName}</span>
        </div>
      </div>
    </header>
  );
}
