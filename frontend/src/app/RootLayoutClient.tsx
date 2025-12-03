"use client";
import React, { useEffect, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export const UserCabinetContext = React.createContext<string>("Cabinet Alpha");

export default function RootLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<{ first_name?: string; last_name?: string } | undefined>(undefined);
  const API_BASE = "http://localhost:8000/api/v1";
  const getToken = () => (typeof window !== "undefined" ? (localStorage.getItem("access") || localStorage.getItem("token") || "") : "");
  const authHeaders = () => {
    const token = getToken();
    const base: Record<string, string> = {};
    if (token) base.Authorization = `Bearer ${token}`;
    return base;
  };
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/me/`, { headers: authHeaders() });
        const me = await res.json();
        setUser({ first_name: me?.first_name, last_name: me?.last_name });
      } catch {}
    };
    load();
  }, []);
  
  const userCabinet = "Cabinet Alpha";
  return (
    <UserCabinetContext.Provider value={userCabinet}>
      <div className="min-h-screen grid grid-cols-[80px_1fr] lg:grid-cols-[220px_1fr] grid-rows-[64px_1fr]">
        <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
        <div className="col-start-2">
          <Header onOpenMenu={() => setMobileOpen(true)} user={user} />
          <main className="flex-1 overflow-auto">{children}</main>
          <Footer />
        </div>
      </div>
    </UserCabinetContext.Provider>
  );
}
