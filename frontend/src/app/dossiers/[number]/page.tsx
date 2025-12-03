"use client";
import React, { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { ArrowLeft, Pencil, Trash } from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { CalendarClock, Clock } from "lucide-react";

type Dossier = {
  number: string;
  client: string;
  type: string;
  status: string;
  updatedAt: string;
};

const data: Dossier[] = [
  { number: "DX-2025-001", client: "Société ABC", type: "Contrat", status: "Ouvert", updatedAt: "01/12/2025" },
  { number: "DX-2025-002", client: "Jean Dupont", type: "Litige", status: "En cours", updatedAt: "10/12/2025" },
  { number: "DX-2025-003", client: "Mme Martin", type: "Famille", status: "Clôturé", updatedAt: "05/12/2025" },
];

export default function DossierDetailPage() {
  const { number } = useParams() as { number: string };
  const num = decodeURIComponent(number);
   const initial = data.find((d) => d.number === num);
  const [item, setItem] = useState<Dossier | undefined>(initial);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [message, setMessage] = useState<string>("");
  const API_BASE = "http://localhost:8000/api/v1";
  const getToken = () => localStorage.getItem("access") || localStorage.getItem("token") || "";
  const authHeaders = (extra?: Record<string, string>) => {
    const token = getToken();
    const base: Record<string, string> = {};
    if (token) base.Authorization = `Bearer ${token}`;
    return extra ? { ...base, ...extra } : base;
  };
  const [upcoming, setUpcoming] = useState<Array<{ reference: string; date_heure: string; lieu: string; statut: string }>>([]);
  const [past, setPast] = useState<Array<{ reference: string; date_heure: string; lieu: string; statut: string }>>([]);
  const [nearest, setNearest] = useState<string>("");

  useEffect(() => {
    const load = async () => {
      try {
        const dres = await fetch(`${API_BASE}/dossiers/?search=${encodeURIComponent(num)}`, { headers: authHeaders() });
        const dj = await dres.json();
        const list: Array<{ id: number; numero_dossier: string; reference: string | null }> = Array.isArray(dj) ? dj : dj.results || [];
        const found = list.find((x) => x.numero_dossier === num || x.reference === num);
        const id = found?.id;
        if (!id) return;
        const ares = await fetch(`${API_BASE}/audiences/?dossier=${id}&ordering=date_heure`, { headers: authHeaders() });
        const aj = await ares.json();
        const alist: Array<{ reference: string; date_heure: string; lieu: string; statut: string }> = Array.isArray(aj) ? aj : aj.results || [];
        const now = Date.now();
        const up = alist.filter((a) => new Date(a.date_heure).getTime() >= now);
        const pa = alist.filter((a) => new Date(a.date_heure).getTime() < now);
        setUpcoming(up);
        setPast(pa.reverse());
        if (up.length) setNearest(up[0].date_heure);
      } catch {}
    };
    load();
  }, [num]);
  const router = useRouter();

  if (!item) {
    return (
      <div className="p-4 sm:p-6">
        <Card variant="large" title="Dossier introuvable">
          <div className="text-sm text-neutral-600">Aucun dossier correspondant à ce numéro.</div>
        </Card>
      </div>
    );
  }

  const statusVariant = item.status === "Ouvert" ? "success" : item.status === "En cours" ? "warn" : "neutral" as const;

  const onSubmitEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const next: Dossier = {
      number: item.number,
      client: String(formData.get("client") || item.client),
      type: String(formData.get("type") || item.type),
      status: String(formData.get("status") || item.status),
      updatedAt: String(formData.get("updatedAt") || item.updatedAt),
    };
    setItem(next);
    setEditOpen(false);
    setMessage("Dossier modifié avec succès");
  };

  const cycleStatus = () => {
    const order = ["Ouvert", "En cours", "Clôturé"] as const;
    const idx = order.indexOf(item.status as typeof order[number]);
    const next = order[(idx + 1) % order.length];
    setItem({ ...item, status: next });
    setMessage(`Statut mis à jour: ${next}`);
  };

  const confirmDelete = () => {
    setDeleteOpen(false);
    router.push("/dossiers");
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Card variant="large" title={`Dossier ${item.number}`}>
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft size={16} className="mr-1" />
            Retour
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil size={16} className="mr-1" />
              Modifier
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash size={16} className="mr-1" />
              Supprimer
            </Button>
            <Button variant="secondary" onClick={cycleStatus}>Changer statut</Button>
            <Button onClick={() => { router.push(`/audiences?add=1&case=${encodeURIComponent(item.number)}`); }}>Ajouter une audience</Button>
          </div>
        </div>
        {message && (
          <div className="mb-4 rounded-md border border-success-500/30 bg-success-500/10 text-success-700 px-3 py-2 text-sm">
            {message}
          </div>
        )}
        <div className="space-y-3 text-sm text-neutral-700">
          <div><span className="font-semibold">Client:</span> {item.client}</div>
          <div><span className="font-semibold">Type:</span> <Badge variant="neutral">{item.type}</Badge></div>
          <div><span className="font-semibold">Statut:</span> <Badge variant={statusVariant}>{item.status}</Badge></div>
          <div><span className="font-semibold">Mis à jour:</span> {item.updatedAt}</div>
        </div>
      </Card>

      <Card variant="large" title="Audiences du dossier">
        <div className="space-y-3">
          <div className="text-sm text-neutral-700">
            <span className="font-semibold">Prochaine audience:</span> {nearest ? (
              <span className="inline-flex items-center gap-1"><CalendarClock size={14} /> {new Date(nearest).toLocaleString("fr-FR")}</span>
            ) : (
              <span className="text-neutral-500">—</span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="font-semibold text-sm mb-2">À venir</div>
              <div className="space-y-2">
                {upcoming.length === 0 ? (
                  <div className="text-sm text-neutral-600">Aucune audience à venir</div>
                ) : (
                  upcoming.map((a, i) => (
                    <div key={`up-${i}`} className="flex items-center justify-between rounded border px-3 py-2 text-sm">
                      <div className="flex items-center gap-2"><Clock size={14} /> {new Date(a.date_heure).toLocaleString("fr-FR")}</div>
                      <div className="flex items-center gap-2"><Badge variant="neutral">{a.statut}</Badge><span className="text-neutral-600">{a.lieu}</span></div>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div>
              <div className="font-semibold text-sm mb-2">Passées</div>
              <div className="space-y-2">
                {past.length === 0 ? (
                  <div className="text-sm text-neutral-600">Aucune audience passée</div>
                ) : (
                  past.map((a, i) => (
                    <div key={`pa-${i}`} className="flex items-center justify-between rounded border px-3 py-2 text-sm">
                      <div className="flex items-center gap-2"><Clock size={14} /> {new Date(a.date_heure).toLocaleString("fr-FR")}</div>
                      <div className="flex items-center gap-2"><Badge variant="neutral">{a.statut}</Badge><span className="text-neutral-600">{a.lieu}</span></div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Edit modal */}
      <Modal open={editOpen} title={`Modifier le dossier ${item.number}`} onClose={() => setEditOpen(false)}>
        <form onSubmit={onSubmitEdit} className="space-y-4">
          <Input name="client" label="Client" defaultValue={item.client} />
          <div className="space-y-1">
            <label className="text-sm font-medium text-neutral-600">Type</label>
            <select name="type" defaultValue={item.type} className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
              <option value="Contrat">Contrat</option>
              <option value="Litige">Litige</option>
              <option value="Famille">Famille</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-neutral-600">Statut</label>
            <select name="status" defaultValue={item.status} className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
              <option value="Ouvert">Ouvert</option>
              <option value="En cours">En cours</option>
              <option value="Clôturé">Clôturé</option>
            </select>
          </div>
          <Input name="updatedAt" label="Mis à jour" defaultValue={item.updatedAt} />
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Annuler</Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </Modal>

      {/* Delete modal */}
      <Modal open={deleteOpen} title="Supprimer le dossier" onClose={() => setDeleteOpen(false)}>
        <div className="space-y-3 text-sm text-neutral-700">
          <p>Confirmez-vous la suppression de ce dossier ? Cette action est irréversible dans cet exemple.</p>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>Annuler</Button>
            <Button variant="danger" onClick={confirmDelete}>Supprimer</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
