"use client";
import React from "react";
import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, Folder, Calendar, Bell, X } from "lucide-react";

type NavItem = { icon: React.ReactNode; label: string; href: string };

const navItems: NavItem[] = [
  { icon: <Home size={16} />, label: "Dashboard", href: "/" },
  { icon: <Users size={16} />, label: "Clients", href: "/clients" },
  { icon: <Folder size={16} />, label: "Dossiers", href: "/dossiers" },
  { icon: <Calendar size={16} />, label: "Audiences", href: "/audiences" },
  { icon: <Bell size={16} />, label: "Notifications", href: "/notifications" },
];

const Item: React.FC<{ icon: React.ReactNode; label: string; href: string; showLabel?: boolean; active?: boolean }> = ({ icon, label, href, showLabel = false, active = false }) => (
  <Link
    href={href}
    className={clsx(
      "flex items-center gap-2 px-3 py-2 rounded-md transition-colors",
      active ? "bg-primary-900" : "hover:bg-primary-900"
    )}
  >
    {icon}
    <span className={clsx("text-sm", showLabel ? "inline" : "hidden lg:inline")}>{label}</span>
  </Link>
);

export default function Sidebar({ mobileOpen = false, onClose }: { mobileOpen?: boolean; onClose?: () => void }) {
  const pathname = usePathname();

  const isActive = (href: string) => (pathname === href || pathname?.startsWith(href) || (href === "/" && pathname === "/"));

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="row-span-2 bg-primary-700 text-white p-4 hidden sm:block w-[80px] lg:w-[220px]">
        <div className="flex flex-col gap-4">
          <div className="text-sm font-semibold">LexAgenda</div>
          <nav className="flex flex-col gap-2 text-sm">
            {navItems.map((item) => (
              <Item key={item.href} icon={item.icon} label={item.label} href={item.href} active={isActive(item.href)} />
            ))}
          </nav>
        </div>
      </aside>

      {/* Mobile drawer */}
      <div className="fixed inset-0 z-50 sm:hidden pointer-events-none">
        {/* Backdrop */}
        <div
          className={clsx(
            "absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity",
            mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0"
          )}
          onClick={onClose}
        />
        {/* Panel */}
        <div
          className={clsx(
            "absolute left-0 top-0 bottom-0 w-64 bg-primary-700 text-white p-4 shadow-lg transform transition-transform duration-300",
            mobileOpen ? "translate-x-0 pointer-events-auto" : "-translate-x-full"
          )}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm font-semibold">LexAgenda</div>
            <button className="p-2 rounded-md hover:bg-primary-900" aria-label="Fermer" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
          <nav className="flex flex-col gap-2 text-sm">
            {navItems.map((item) => (
              <Item key={item.href} icon={item.icon} label={item.label} href={item.href} showLabel active={isActive(item.href)} />
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}