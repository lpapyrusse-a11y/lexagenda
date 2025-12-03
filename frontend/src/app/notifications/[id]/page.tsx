"use client";
import React, { useState } from "react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

type Notification = {
  message: string;
  type: string;
  date: string;
};

const data: Notification[] = [
  { message: "Audience créée pour DX-2025-001", type: "Info", date: "10/12/2025" },
  { message: "Dossier DX-2025-003 clôturé", type: "Succès", date: "05/12/2025" },
];

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { ArrowLeft, Trash } from "lucide-react";
import { useRouter, useParams } from "next/navigation";

export default function NotificationDetailPage() {
  const { id } = useParams() as { id: string };
  const idx = Number(id);
  const initial = Number.isFinite(idx) ? data[idx] : undefined;
  const [item, setItem] = useState<Notification | undefined>(initial);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [message, setMessage] = useState<string>("");
  const router = useRouter();

  if (!item) {
    return (
      <div className="p-4 sm:p-6">
        <Card variant="large" title="Notification introuvable">
          <div className="text-sm text-neutral-600">Aucune notification correspondante.</div>
        </Card>
      </div>
    );
  }

  const variant = item.type === "Succès" ? "success" : item.type === "Erreur" ? "danger" : item.type === "Alerte" ? "warn" : "neutral" as const;

  const onSubmitEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const next: Notification = {
      message: String(formData.get("message") || item.message),
      type: String(formData.get("type") || item.type),
      date: String(formData.get("date") || item.date),
    };
    setItem(next);
    setEditOpen(false);
    setMessage("Notification modifiée avec succès");
  };

  const confirmDelete = () => {
    setDeleteOpen(false);
    router.push("/notifications");
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Card variant="large" title={item.message}>
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft size={16} className="mr-1" />
            Retour
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              Modifier
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash size={16} className="mr-1" />
              Supprimer
            </Button>
          </div>
        </div>
        {message && (
          <div className="mb-4 rounded-md border border-success-500/30 bg-success-500/10 text-success-700 px-3 py-2 text-sm">
            {message}
          </div>
        )}
        <div className="space-y-3 text-sm text-neutral-700">
          <div><span className="font-semibold">Type:</span> <Badge variant={variant}>{item.type}</Badge></div>
          <div><span className="font-semibold">Date:</span> {item.date}</div>
        </div>
      </Card>

      {/* Edit modal */}
      <Modal open={editOpen} title="Modifier la notification" onClose={() => setEditOpen(false)}>
        <form onSubmit={onSubmitEdit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-neutral-600">Message</label>
            <textarea name="message" defaultValue={item.message} className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500" rows={4} />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-neutral-600">Type</label>
            <select name="type" defaultValue={item.type} className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
              <option value="Info">Info</option>
              <option value="Succès">Succès</option>
              <option value="Erreur">Erreur</option>
              <option value="Alerte">Alerte</option>
            </select>
          </div>
          <Input name="date" label="Date" defaultValue={item.date} />
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Annuler</Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </Modal>

      {/* Delete modal */}
      <Modal open={deleteOpen} title="Supprimer la notification" onClose={() => setDeleteOpen(false)}>
        <div className="space-y-3 text-sm text-neutral-700">
          <p>Confirmez-vous la suppression de cette notification ? Cette action est irréversible dans cet exemple.</p>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>Annuler</Button>
            <Button variant="danger" onClick={confirmDelete}>Supprimer</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}