"use client";
import React, { useState } from "react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { ArrowLeft, Pencil, Trash } from "lucide-react";
import { useRouter, useParams } from "next/navigation";

type Audience = {
  date: string;
  tribunal: string;
  case: string;
  status: string;
};

const data: Audience[] = [
  { date: "15/12/2025", tribunal: "TJ Paris", case: "DX-2025-001", status: "À venir" },
  { date: "18/12/2025", tribunal: "TJ Lyon", case: "DX-2025-002", status: "Reporté" },
];

export default function AudienceDetailPage() {
  const { case: caseId } = useParams() as { case: string };
  const cas = decodeURIComponent(caseId);
   const initial = data.find((a) => a.case === cas);
  const [item, setItem] = useState<Audience | undefined>(initial);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [message, setMessage] = useState<string>("");
  const router = useRouter();

  if (!item) {
    return (
      <div className="p-4 sm:p-6">
        <Card variant="large" title="Audience introuvable">
          <div className="text-sm text-neutral-600">Aucune audience correspondante.</div>
        </Card>
      </div>
    );
  }

  const variant = item.status === "À venir" ? "warn" : item.status === "Reporté" ? "danger" : "neutral" as const;

  const onSubmitEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const next: Audience = {
      date: String(formData.get("date") || item.date),
      tribunal: String(formData.get("tribunal") || item.tribunal),
      case: item.case,
      status: String(formData.get("status") || item.status),
    };
    setItem(next);
    setEditOpen(false);
    setMessage("Audience modifiée avec succès");
  };

  const cycleStatus = () => {
    const order = ["À venir", "Reporté", "Clôturé"] as const;
    const idx = order.indexOf(item.status as typeof order[number]);
    const next = order[(idx + 1) % order.length];
    setItem({ ...item, status: next });
    setMessage(`Statut mis à jour: ${next}`);
  };

  const confirmDelete = () => {
    setDeleteOpen(false);
    router.push("/audiences");
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Card variant="large" title={`Audience ${item.case}`}>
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
          </div>
        </div>
        {message && (
          <div className="mb-4 rounded-md border border-success-500/30 bg-success-500/10 text-success-700 px-3 py-2 text-sm">
            {message}
          </div>
        )}
        <div className="space-y-3 text-sm text-neutral-700">
          <div><span className="font-semibold">Date:</span> {item.date}</div>
          <div><span className="font-semibold">Tribunal:</span> {item.tribunal}</div>
          <div><span className="font-semibold">Affaire:</span> {item.case}</div>
          <div><span className="font-semibold">Statut:</span> <Badge variant={variant}>{item.status}</Badge></div>
        </div>
      </Card>

      {/* Edit modal */}
      <Modal open={editOpen} title={`Modifier l'audience ${item.case}`} onClose={() => setEditOpen(false)}>
        <form onSubmit={onSubmitEdit} className="space-y-4">
          <Input name="date" label="Date" defaultValue={item.date} />
          <Input name="tribunal" label="Tribunal" defaultValue={item.tribunal} />
          <div className="space-y-1">
            <label className="text-sm font-medium text-neutral-600">Statut</label>
            <select name="status" defaultValue={item.status} className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
              <option value="À venir">À venir</option>
              <option value="Reporté">Reporté</option>
              <option value="Clôturé">Clôturé</option>
            </select>
          </div>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Annuler</Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </Modal>

      {/* Delete modal */}
      <Modal open={deleteOpen} title="Supprimer l'audience" onClose={() => setDeleteOpen(false)}>
        <div className="space-y-3 text-sm text-neutral-700">
          <p>Confirmez-vous la suppression de cette audience ? Cette action est irréversible dans cet exemple.</p>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>Annuler</Button>
            <Button variant="danger" onClick={confirmDelete}>Supprimer</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}