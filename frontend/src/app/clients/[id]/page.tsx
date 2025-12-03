"use client";
import React, { useState } from "react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { ArrowLeft, Pencil, Trash, User, Mail, Phone, Calendar, MapPin, IdCard, Briefcase, Building2, FileText } from "lucide-react";
import { useRouter, useParams } from "next/navigation";

type ClientPhysique = {
  client_type: "Physique";
  cabinet?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  notes_internes?: string;
  is_active: boolean;
  slug: string;
  nom: string;
  prenom: string;
  date_naissance?: string;
  sexe?: string;
  telephone: string;
  email: string;
  adresse?: string;
  type_piece_identite?: string;
  numero_piece_identite?: string;
  profession?: string;
};

type ClientMorale = {
  client_type: "Morale";
  cabinet?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  notes_internes?: string;
  is_active: boolean;
  slug: string;
  raison_sociale: string;
  forme_juridique?: string;
  nif_ou_rc?: string;
  telephone_entreprise: string;
  email_entreprise: string;
  adresse_siege?: string;
  nom_contact?: string;
  fonction_contact?: string;
  telephone_contact?: string;
  email_contact?: string;
};

type Client = ClientPhysique | ClientMorale;

const data: Client[] = [
  {
    client_type: "Morale",
    is_active: true,
    slug: "societe-abc",
    created_at: "2024-01-15",
    updated_at: "2024-11-30",
    raison_sociale: "Société ABC",
    telephone_entreprise: "+33 1 23 45 67 89",
    email_entreprise: "contact@abc.com",
  },
  {
    client_type: "Physique",
    is_active: true,
    slug: "jean-dupont",
    created_at: "2023-09-01",
    updated_at: "2024-10-12",
    nom: "Dupont",
    prenom: "Jean",
    telephone: "+33 6 11 22 33 44",
    email: "jean.dupont@mail.com",
  },
  {
    client_type: "Physique",
    is_active: false,
    slug: "mme-martin",
    created_at: "2022-05-22",
    updated_at: "2024-06-18",
    nom: "Martin",
    prenom: "Sophie",
    telephone: "+33 7 55 66 77 88",
    email: "martin@mail.com",
  },
];

export default function ClientDetailPage() {
  const { id: rawId } = useParams() as { id: string };
  const id = decodeURIComponent(rawId);
  const idx = Number(id);
  const initial = Number.isFinite(idx) ? data[idx] : undefined;
  const router = useRouter();
  const [item, setItem] = useState<Client | undefined>(initial);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [message, setMessage] = useState<string>("");
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  if (!item) {
    return (
      <div className="p-4 sm:p-6">
        <Card variant="large" title="Client introuvable">
          <div className="text-sm text-neutral-600">Aucun client correspondant.</div>
        </Card>
      </div>
    );
  }

  const statusVariant = item.is_active ? "success" : "danger" as const;

  const validateEdit = (formData: FormData, type: "Physique" | "Morale") => {
    const errors: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[+0-9\s().-]{6,}$/;
    const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;

    if (type === "Physique") {
      const prenom = String(formData.get("prenom") || "").trim();
      const nom = String(formData.get("nom") || "").trim();
      const email = String(formData.get("email") || "").trim();
      const telephone = String(formData.get("telephone") || "").trim();
      const date_naissance = String(formData.get("date_naissance") || "").trim();
      const sexe = String(formData.get("sexe") || "").trim();

      if (!prenom) errors["prenom"] = "Le prénom est requis";
      if (!nom) errors["nom"] = "Le nom est requis";
      if (!email) errors["email"] = "L'email est requis";
      else if (!emailRegex.test(email)) errors["email"] = "Format d'email invalide";
      if (!telephone) errors["telephone"] = "Le téléphone est requis";
      else if (!phoneRegex.test(telephone)) errors["telephone"] = "Format de téléphone invalide";
      if (date_naissance && !dateRegex.test(date_naissance)) errors["date_naissance"] = "Format JJ/MM/AAAA attendu";
      if (sexe && !["M", "F"].includes(sexe.toUpperCase())) errors["sexe"] = "Valeur attendue: M ou F";
    } else {
      const raison_sociale = String(formData.get("raison_sociale") || "").trim();
      const email_entreprise = String(formData.get("email_entreprise") || "").trim();
      const telephone_entreprise = String(formData.get("telephone_entreprise") || "").trim();

      if (!raison_sociale) errors["raison_sociale"] = "La raison sociale est requise";
      if (!email_entreprise) errors["email_entreprise"] = "L'email entreprise est requis";
      else if (!emailRegex.test(email_entreprise)) errors["email_entreprise"] = "Format d'email invalide";
      if (!telephone_entreprise) errors["telephone_entreprise"] = "Le téléphone entreprise est requis";
      else if (!phoneRegex.test(telephone_entreprise)) errors["telephone_entreprise"] = "Format de téléphone invalide";

      const email_contact = String(formData.get("email_contact") || "").trim();
      const telephone_contact = String(formData.get("telephone_contact") || "").trim();
      if (email_contact && !emailRegex.test(email_contact)) errors["email_contact"] = "Format d'email invalide";
      if (telephone_contact && !phoneRegex.test(telephone_contact)) errors["telephone_contact"] = "Format de téléphone invalide";
    }

    return errors;
  };

  const onSubmitEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const errors = validateEdit(formData, item.client_type);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }
    setEditErrors({});

    const now = new Date().toLocaleDateString("fr-FR");
    const nextCommon = {
      cabinet: String(formData.get("cabinet") || item.cabinet || ""),
      notes_internes: String(formData.get("notes_internes") || item.notes_internes || ""),
      is_active: String(formData.get("status") || (item.is_active ? "Actif" : "Inactif")) === "Actif",
      updated_at: now,
    };

    const next: Client = {
      ...item,
      ...nextCommon,
      ...(item.client_type === "Morale"
        ? {
            raison_sociale: String(formData.get("raison_sociale") || item.raison_sociale),
            forme_juridique: String(formData.get("forme_juridique") || (item.forme_juridique || "")),
            nif_ou_rc: String(formData.get("nif_ou_rc") || (item.nif_ou_rc || "")),
            telephone_entreprise: String(formData.get("telephone_entreprise") || item.telephone_entreprise),
            email_entreprise: String(formData.get("email_entreprise") || item.email_entreprise),
            adresse_siege: String(formData.get("adresse_siege") || (item.adresse_siege || "")),
            nom_contact: String(formData.get("nom_contact") || (item.nom_contact || "")),
            fonction_contact: String(formData.get("fonction_contact") || (item.fonction_contact || "")),
            telephone_contact: String(formData.get("telephone_contact") || (item.telephone_contact || "")),
            email_contact: String(formData.get("email_contact") || (item.email_contact || "")),
          }
        : {
            nom: String(formData.get("nom") || item.nom),
            prenom: String(formData.get("prenom") || item.prenom),
            email: String(formData.get("email") || item.email),
            telephone: String(formData.get("telephone") || item.telephone),
            date_naissance: String(formData.get("date_naissance") || (item.date_naissance || "")),
            sexe: String(formData.get("sexe") || (item.sexe || "")),
            adresse: String(formData.get("adresse") || (item.adresse || "")),
            type_piece_identite: String(formData.get("type_piece_identite") || (item.type_piece_identite || "")),
            numero_piece_identite: String(formData.get("numero_piece_identite") || (item.numero_piece_identite || "")),
            profession: String(formData.get("profession") || (item.profession || "")),
          }
      ),
    };
    setItem(next);
    setEditOpen(false);
    setMessage("Client modifié avec succès");
  };

  const markToggle = () => {
    const nextStatus = item.is_active ? "Inactif" : "Actif";
    setItem({ ...item, is_active: !item.is_active });
    setMessage(`Statut mis à jour: ${nextStatus}`);
  };

  const confirmDelete = () => {
    setDeleteOpen(false);
    router.push("/clients");
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Card variant="large" title={`Client: ${item.client_type === "Morale" ? item.raison_sociale : `${item.prenom} ${item.nom}`}` }>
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
            <Button variant="secondary" onClick={markToggle}>
              {item.is_active ? "Marquer Inactif" : "Marquer Actif"}
            </Button>
          </div>
        </div>
        {message && (
          <div className="mb-4 rounded-md border border-success-500/30 bg-success-500/10 text-success-700 px-3 py-2 text-sm">
            {message}
          </div>
        )}
        <div className="space-y-3 text-sm text-neutral-700">
          <div><span className="font-semibold">Type:</span> {item.client_type}</div>
          {item.client_type === "Morale" ? (
            <>
              <div><span className="font-semibold">Raison sociale:</span> {item.raison_sociale}</div>
              <div><span className="font-semibold">Email:</span> {item.email_entreprise}</div>
              <div><span className="font-semibold">Téléphone:</span> {item.telephone_entreprise}</div>
            </>
          ) : (
            <>
              <div><span className="font-semibold">Nom:</span> {item.nom}</div>
              <div><span className="font-semibold">Prénom:</span> {item.prenom}</div>
              <div><span className="font-semibold">Email:</span> {item.email}</div>
              <div><span className="font-semibold">Téléphone:</span> {item.telephone}</div>
            </>
          )}
          <div><span className="font-semibold">Actif:</span> <Badge variant={statusVariant}>{item.is_active ? "Oui" : "Non"}</Badge></div>
        </div>
      </Card>

      {/* Edit modal */}
          <Modal open={editOpen} title="Modifier le client" onClose={() => setEditOpen(false)}>
        <form onSubmit={onSubmitEdit} className="space-y-6">
          <div className="flex items-center justify-between">
            <Badge variant="neutral">{item.client_type}</Badge>
            <Badge variant={item.is_active ? "success" : "danger"}>{item.is_active ? "Actif" : "Inactif"}</Badge>
          </div>

          <div className="space-y-3 rounded-md border bg-neutral-100 p-4">
            <div className="flex items-center gap-2"><Badge variant="neutral">Informations générales</Badge></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input name="cabinet" label={<><Building2 size={14}/> Cabinet</>} defaultValue={item.cabinet || ""} disabled readOnly helperText="Assigné automatiquement" />
              <Input name="notes_internes" label={<><FileText size={14}/> Notes internes</>} defaultValue={item.notes_internes || ""} error={editErrors["notes_internes"]} helperText={editErrors["notes_internes"]} />
              <div className="md:col-span-2 space-y-1">
                <label className="text-sm font-medium text-neutral-600">Statut</label>
                <select name="status" defaultValue={item.is_active ? "Actif" : "Inactif"} className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
                  <option value="Actif">Actif</option>
                  <option value="Inactif">Inactif</option>
                </select>
              </div>
            </div>
          </div>

          {item.client_type === "Morale" ? (
            <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
              <div className="flex items-center gap-2"><Badge variant="neutral">Personne morale</Badge></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input name="raison_sociale" label={<><Building2 size={14}/> Raison sociale <Badge variant="danger" className="ml-1">Requis</Badge></>} defaultValue={item.raison_sociale} error={editErrors["raison_sociale"]} helperText={editErrors["raison_sociale"]} />
                <Input name="forme_juridique" label={<><Briefcase size={14}/> Forme juridique</>} defaultValue={item.forme_juridique || ""} error={editErrors["forme_juridique"]} helperText={editErrors["forme_juridique"]} />
                <Input name="nif_ou_rc" label={<><IdCard size={14}/> NIF/RC</>} defaultValue={item.nif_ou_rc || ""} error={editErrors["nif_ou_rc"]} helperText={editErrors["nif_ou_rc"]} />
                <Input name="telephone_entreprise" label={<><Phone size={14}/> Téléphone entreprise <Badge variant="danger" className="ml-1">Requis</Badge></>} defaultValue={item.telephone_entreprise} error={editErrors["telephone_entreprise"]} helperText={editErrors["telephone_entreprise"] ?? "Ex: +33 1 23 45 67 89"} />
                <Input name="email_entreprise" label={<><Mail size={14}/> Email entreprise <Badge variant="danger" className="ml-1">Requis</Badge></>} type="email" defaultValue={item.email_entreprise} error={editErrors["email_entreprise"]} helperText={editErrors["email_entreprise"] ?? "Format: nom@domaine.com"} />
                <Input name="adresse_siege" label={<><MapPin size={14}/> Adresse du siège</>} defaultValue={item.adresse_siege || ""} error={editErrors["adresse_siege"]} helperText={editErrors["adresse_siege"]} />
                <Input name="nom_contact" label={<><User size={14}/> Nom du contact</>} defaultValue={item.nom_contact || ""} error={editErrors["nom_contact"]} helperText={editErrors["nom_contact"]} />
                <Input name="fonction_contact" label={<><Briefcase size={14}/> Fonction du contact</>} defaultValue={item.fonction_contact || ""} error={editErrors["fonction_contact"]} helperText={editErrors["fonction_contact"]} />
                <Input name="telephone_contact" label={<><Phone size={14}/> Téléphone du contact</>} defaultValue={item.telephone_contact || ""} error={editErrors["telephone_contact"]} helperText={editErrors["telephone_contact"]} />
                <Input name="email_contact" label={<><Mail size={14}/> Email du contact</>} type="email" defaultValue={item.email_contact || ""} error={editErrors["email_contact"]} helperText={editErrors["email_contact"]} />
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
              <div className="flex items-center gap-2"><Badge variant="neutral">Personne physique</Badge></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input name="nom" label={<><User size={14}/> Nom <Badge variant="danger" className="ml-1">Requis</Badge></>} defaultValue={item.nom} error={editErrors["nom"]} helperText={editErrors["nom"]} />
                <Input name="prenom" label={<><User size={14}/> Prénom <Badge variant="danger" className="ml-1">Requis</Badge></>} defaultValue={item.prenom} error={editErrors["prenom"]} helperText={editErrors["prenom"]} />
                <Input name="email" label={<><Mail size={14}/> Email <Badge variant="danger" className="ml-1">Requis</Badge></>} type="email" defaultValue={item.email} error={editErrors["email"]} helperText={editErrors["email"] ?? "Format: nom@domaine.com"} />
                <Input name="telephone" label={<><Phone size={14}/> Téléphone <Badge variant="danger" className="ml-1">Requis</Badge></>} defaultValue={item.telephone} error={editErrors["telephone"]} helperText={editErrors["telephone"] ?? "Ex: +33 6 12 34 56 78"} />
                <Input name="date_naissance" label={<><Calendar size={14}/> Date de naissance</>} placeholder="JJ/MM/AAAA" defaultValue={item.date_naissance || ""} error={editErrors["date_naissance"]} helperText={editErrors["date_naissance"] ?? "JJ/MM/AAAA"} />
                <Input name="sexe" label={<><IdCard size={14}/> Sexe</>} placeholder="M/F" defaultValue={item.sexe || ""} error={editErrors["sexe"]} helperText={editErrors["sexe"] ?? "M ou F"} />
                <Input name="adresse" label={<><MapPin size={14}/> Adresse</>} defaultValue={item.adresse || ""} error={editErrors["adresse"]} helperText={editErrors["adresse"]} />
                <Input name="type_piece_identite" label={<><IdCard size={14}/> Type de pièce d&apos;identité</>} defaultValue={item.type_piece_identite || ""} error={editErrors["type_piece_identite"]} helperText={editErrors["type_piece_identite"]} />
                <Input name="numero_piece_identite" label={<><IdCard size={14}/> Numéro de pièce d&apos;identité</>} defaultValue={item.numero_piece_identite || ""} error={editErrors["numero_piece_identite"]} helperText={editErrors["numero_piece_identite"]} />
                <Input name="profession" label={<><Briefcase size={14}/> Profession</>} defaultValue={item.profession || ""} error={editErrors["profession"]} helperText={editErrors["profession"]} />
              </div>
            </div>
          )}
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Annuler</Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <Modal open={deleteOpen} title="Supprimer le client" onClose={() => setDeleteOpen(false)}>
        <div className="space-y-3 text-sm text-neutral-700">
          <p>Confirmez-vous la suppression de ce client ? Cette action est irréversible dans cet exemple.</p>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>Annuler</Button>
            <Button variant="danger" onClick={confirmDelete}>Supprimer</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
