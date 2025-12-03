"use client";
import { useEffect, useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import Link from "next/link";

export default function DashboardPage() {
  const API_BASE = "http://localhost:8000/api/v1";
  const getToken = () => (typeof window !== "undefined" ? (localStorage.getItem("access") || localStorage.getItem("token") || "") : "");
  const authHeaders = () => {
    const token = getToken();
    const base: Record<string, string> = {};
    if (token) base.Authorization = `Bearer ${token}`;
    return base;
  };
  const [counts, setCounts] = useState<{ clients: number; dossiers: number; audiences: number; collaborateurs: number }>({ clients: 0, dossiers: 0, audiences: 0, collaborateurs: 0 });
  const [audiencesByMonth, setAudiencesByMonth] = useState<Record<string, number>>({});
  const [dossiersByMonth, setDossiersByMonth] = useState<Record<string, number>>({});
  const [clientsByMonth, setClientsByMonth] = useState<Record<string, number>>({});
  useEffect(() => {
    const load = async () => {
      try {
        const [cpRes, cmRes, dsRes, auRes] = await Promise.all([
          fetch(`${API_BASE}/clients-physiques/`, { headers: authHeaders() }),
          fetch(`${API_BASE}/clients-moraux/`, { headers: authHeaders() }),
          fetch(`${API_BASE}/dossiers/`, { headers: authHeaders() }),
          fetch(`${API_BASE}/audiences/`, { headers: authHeaders() }),
        ]);
        const [cp, cm, ds, au] = await Promise.all([cpRes.json(), cmRes.json(), dsRes.json(), auRes.json()]);
        const list = (j: any) => (Array.isArray(j) ? j : j.results || []);
        const cpList = list(cp);
        const cmList = list(cm);
        const dsList = list(ds);
        const auList = list(au);
        setCounts({ clients: cpList.length + cmList.length, dossiers: dsList.length, audiences: auList.length, collaborateurs: 0 });
        const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const agg = (arr: any[], dateField: string) => {
          const map: Record<string, number> = {};
          for (const x of arr) {
            const dt = new Date(x[dateField] || x.created_at || x.date_creation || Date.now());
            const k = monthKey(dt);
            map[k] = (map[k] || 0) + 1;
          }
          return map;
        };
        setClientsByMonth(agg([...cpList, ...cmList], "date_creation"));
        setDossiersByMonth(agg(dsList, "date_creation"));
        setAudiencesByMonth(agg(auList, "created_at"));
      } catch {}
    };
    load();
  }, []);

  const stats = [
    { label: "Clients", value: counts.clients, icon: "👥", href: "/clients" },
    { label: "Dossiers", value: counts.dossiers, icon: "📁", href: "/dossiers" },
    { label: "Audiences", value: counts.audiences, icon: "⚖️", href: "/audiences" },
    { label: "Collaborateurs", value: counts.collaborateurs, icon: "👤" },
  ];

  const Chart = ({ data, title }: { data: Record<string, number>; title: string }) => {
    const keys = useMemo(() => Object.keys(data).sort().slice(-12), [data]);
    const max = useMemo(() => Math.max(1, ...keys.map((k) => data[k])), [keys, data]);
    return (
      <Card className="p-4">
        <div className="text-sm text-neutral-700 mb-3">{title}</div>
        <div className="flex items-end gap-2 h-32">
          {keys.map((k) => (
            <div key={k} className="w-6 bg-primary-600/20" title={`${k}: ${data[k]}`} style={{ height: `${(data[k] / max) * 100}%` }} />
          ))}
        </div>
        <div className="flex justify-between text-xs text-neutral-500 mt-2">
          <span>{keys[0] || ""}</span>
          <span>{keys[keys.length - 1] || ""}</span>
        </div>
      </Card>
    );
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-6">Tableau de bord</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat) => (
          <div key={stat.label}>
            {stat.href ? (
              <Link href={stat.href}>
                <Card className="p-4 hover:bg-neutral-50 transition-colors cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-3xl mb-1">{stat.icon}</div>
                      <div className="text-sm text-neutral-600">{stat.label}</div>
                      <div className="text-2xl font-semibold">{stat.value}</div>
                    </div>
                  </div>
                </Card>
              </Link>
            ) : (
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-3xl mb-1">{stat.icon}</div>
                    <div className="text-sm text-neutral-600">{stat.label}</div>
                    <div className="text-2xl font-semibold">{stat.value}</div>
                  </div>
                </div>
              </Card>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Chart data={clientsByMonth} title="Clients par mois (12 derniers)" />
        <Chart data={dossiersByMonth} title="Dossiers par mois (12 derniers)" />
        <Chart data={audiencesByMonth} title="Audiences par mois (12 derniers)" />
      </div>
    </div>
  );
}
