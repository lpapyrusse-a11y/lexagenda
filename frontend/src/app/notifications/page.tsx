"use client";
import React, { useState } from "react";
import Card from "@/components/ui/Card";
import DataTable, { Column } from "@/components/ui/DataTable";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";

type Notification = {
  message: string;
  type: string;
  date: string;
};

const columns: Column<Notification>[] = [
  { key: "message", label: "Message" },
  { key: "type", label: "Type", render: (value) => {
    const v = String(value);
    const variant = v === "Succès" ? "success" : v === "Erreur" ? "danger" : v === "Alerte" ? "warn" : "neutral";
    return <Badge variant={variant}>{v}</Badge>;
  } },
  { key: "date", label: "Date" },
];

const initialData: Notification[] = [
  { message: "Audience créée pour DX-2025-001", type: "Info", date: "10/12/2025" },
  { message: "Dossier DX-2025-003 clôturé", type: "Succès", date: "05/12/2025" },
];

export default function NotificationsPage() {
  const [data, setData] = useState<Notification[]>(initialData);
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"Tous" | "Info" | "Succès" | "Alerte" | "Erreur">("Tous");
  const [addOpen, setAddOpen] = useState(false);

  const filtered = data.filter((row) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || [row.message, row.type, row.date].some((f) => String(f).toLowerCase().includes(q));
    const matchesType = type === "Tous" || row.type === type;
    return matchesSearch && matchesType;
  });

  const onAddSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    const next: Notification = {
      message: String(fd.get("message") || ""),
      type: String(fd.get("type") || "Info"),
      date: new Date().toLocaleDateString("fr-FR"),
    };
    setData((prev) => [next, ...prev]);
    setAddOpen(false);
    form.reset();
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Card variant="large" title="Notifications">
        {/* Barre d'actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <div className="flex flex-1 gap-2">
            <Input placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-sm:w-full" />
            <div className="w-40">
              <select
                className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                value={type}
                onChange={(e) => setType(e.target.value as "Tous" | "Info" | "Succès" | "Alerte" | "Erreur")}
              >
                <option value="Tous">Tous</option>
                <option value="Info">Info</option>
                <option value="Succès">Succès</option>
                <option value="Alerte">Alerte</option>
                <option value="Erreur">Erreur</option>
              </select>
            </div>
          </div>
          <Button onClick={() => setAddOpen(true)}>Ajouter</Button>
        </div>

        <DataTable columns={columns} data={filtered} headerTint="primary" compact rowAccent={(row) => {
          const v = row.type;
          if (v === "Succès") return "success";
          if (v === "Erreur") return "danger";
          if (v === "Alerte") return "warn";
          return "neutral";
        }} rowHref={(row, idx) => `/notifications/${idx}`} />
      </Card>

      {/* Modal d'ajout */}
      <Modal open={addOpen} title="Ajouter une notification" onClose={() => setAddOpen(false)}>
        <form onSubmit={onAddSubmit} className="space-y-4">
          <Input name="message" label="Message" placeholder="Contenu de la notification" />
          <div className="space-y-1">
            <label className="text-sm font-medium text-neutral-600">Type</label>
            <select name="type" defaultValue="Info" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
              <option value="Info">Info</option>
              <option value="Succès">Succès</option>
              <option value="Alerte">Alerte</option>
              <option value="Erreur">Erreur</option>
            </select>
          </div>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Annuler</Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
