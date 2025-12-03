"use client";
import React, { useState, useRef, useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import DataTable, { Column } from "@/components/ui/DataTable";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { User, Mail, Phone, Calendar, MapPin, IdCard, Briefcase, Building2, FileText, CalendarClock } from "lucide-react";
import { UserCabinetContext } from "@/app/RootLayoutClient";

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

const columns: Column<Client>[] = [
  { key: "client_type", label: "Type", id: "type" },
  {
    key: "slug",
    id: "name",
    label: "Nom / Raison sociale",
    render: (_, row) => (row.client_type === "Morale" ? row.raison_sociale : `${row.prenom} ${row.nom}`),
  },
  {
    key: "slug",
    id: "email",
    label: "Email",
    render: (_, row) => (row.client_type === "Morale" ? row.email_entreprise : row.email),
  },
  {
    key: "slug",
    id: "phone",
    label: "Téléphone",
    render: (_, row) => (row.client_type === "Morale" ? row.telephone_entreprise : row.telephone),
  },
  { key: "is_active", label: "Actif", id: "active", render: (v) => <Badge variant={v ? "success" : "danger"}>{v ? "Oui" : "Non"}</Badge> },
];

const initialData: Client[] = [
  {
    client_type: "Morale",
    cabinet: "Cabinet Alpha",
    created_by: "Admin",
    created_at: new Date().toLocaleDateString("fr-FR"),
    updated_at: new Date().toLocaleDateString("fr-FR"),
    notes_internes: "Client VIP",
    is_active: true,
    slug: "societe-abc",
    raison_sociale: "Société ABC",
    forme_juridique: "SARL",
    nif_ou_rc: "RC-12345",
    telephone_entreprise: "+33 1 23 45 67 89",
    email_entreprise: "contact@abc.com",
    adresse_siege: "10 rue de la Paix, Paris",
    nom_contact: "Mme Duval",
    fonction_contact: "Responsable juridique",
    telephone_contact: "+33 6 12 34 56 78",
    email_contact: "duval@abc.com",
  },
  {
    client_type: "Physique",
    cabinet: "Cabinet Alpha",
    created_by: "Admin",
    created_at: new Date().toLocaleDateString("fr-FR"),
    updated_at: new Date().toLocaleDateString("fr-FR"),
    notes_internes: "A traiter rapidement",
    is_active: true,
    slug: "jean-dupont",
    nom: "Dupont",
    prenom: "Jean",
    date_naissance: "01/01/1980",
    sexe: "M",
    telephone: "+33 6 11 22 33 44",
    email: "jean.dupont@mail.com",
    adresse: "15 avenue des Champs-Élysées, Paris",
    type_piece_identite: "CNI",
    numero_piece_identite: "123456789",
    profession: "Ingénieur",
  },
  {
    client_type: "Physique",
    cabinet: "Cabinet Beta",
    created_by: "Admin",
    created_at: new Date().toLocaleDateString("fr-FR"),
    updated_at: new Date().toLocaleDateString("fr-FR"),
    is_active: false,
    slug: "mme-martin",
    nom: "Martin",
    prenom: "Sophie",
    telephone: "+33 7 55 66 77 88",
    email: "martin@mail.com",
  },
];

export default function ClientsPage() {
  // État des données et des filtres
  const [data, setData] = useState<Client[]>(initialData);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"Tous" | "Actif" | "Inactif">("Tous");
  const [addOpen, setAddOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsItem, setDetailsItem] = useState<Client | null>(null);
  const [addType, setAddType] = useState<"Physique" | "Morale">("Physique");
  const [addStatus, setAddStatus] = useState<"Actif" | "Inactif">("Actif");
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const [addStep, setAddStep] = useState<0 | 1 | 2>(0);
  const addFormRef = useRef<HTMLFormElement>(null);
  const currentCabinet = useContext(UserCabinetContext);
  const addProgress = Math.round(((addStep + 1) / 3) * 100);
  const [summary, setSummary] = useState<Record<string, string>>({});
  const requiredOk = addType === "Physique"
    ? ["prenom", "nom", "email", "telephone"].every((n) => !!summary[n])
    : ["raison_sociale", "email_entreprise", "telephone_entreprise"].every((n) => !!summary[n]);
  const router = useRouter();
  const API_BASE = "http://localhost:8000/api/v1";
  const getToken = () => localStorage.getItem("access") || localStorage.getItem("token") || "";
  const authHeaders = (extra?: Record<string, string>) => {
    const token = getToken();
    const base: Record<string, string> = {};
    if (token) base.Authorization = `Bearer ${token}`;
    return extra ? { ...base, ...extra } : base;
  };
  const [clientDossiers, setClientDossiers] = useState<Array<{ id: number; reference: string; numero_dossier: string; titre: string }>>([]);
  const [clientUpcomingAudiences, setClientUpcomingAudiences] = useState<Array<{ reference: string; date_heure: string; dossier_id: number }>>([]);

  const filtered = data.filter((row) => {
    const q = search.trim().toLowerCase();
    const displayName = row.client_type === "Morale" ? row.raison_sociale : `${row.prenom ?? ""} ${row.nom ?? ""}`;
    const displayEmail = row.client_type === "Morale" ? row.email_entreprise : row.email;
    const displayPhone = row.client_type === "Morale" ? row.telephone_entreprise : row.telephone;
    const matchesSearch = !q || [
      row.client_type,
      row.cabinet ?? "",
      row.created_by ?? "",
      row.slug,
      displayName,
      displayEmail ?? "",
      displayPhone ?? "",
    ].some((f) => String(f).toLowerCase().includes(q));
    const matchesStatus = status === "Tous" || (status === "Actif" ? row.is_active : !row.is_active);
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    if (!detailsOpen || !detailsItem) return;
    const name = detailsItem.client_type === "Morale" ? detailsItem.raison_sociale : `${detailsItem.nom ?? ""} ${detailsItem.prenom ?? ""}`;
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/dossiers/?search=${encodeURIComponent(name)}`, { headers: authHeaders() });
        const json = await res.json();
        const list: Array<{ id: number; reference: string | null; numero_dossier: string; titre: string }> = Array.isArray(json) ? json : json.results || [];
        const mapped = list.map((d) => ({ id: d.id, reference: d.reference || d.numero_dossier, numero_dossier: d.numero_dossier, titre: d.titre }));
        setClientDossiers(mapped);
        const auds: Array<{ reference: string; date_heure: string; dossier_id: number }> = [];
        const now = Date.now();
        for (const d of mapped) {
          try {
            const ares = await fetch(`${API_BASE}/audiences/?dossier=${d.id}&ordering=date_heure`, { headers: authHeaders() });
            const aj = await ares.json();
            const alist: Array<{ reference: string; date_heure: string; dossier: number }> = Array.isArray(aj) ? aj : aj.results || [];
            const upcoming = alist.find((a) => new Date(a.date_heure).getTime() >= now);
            if (upcoming) auds.push({ reference: upcoming.reference, date_heure: upcoming.date_heure, dossier_id: d.id });
          } catch {}
        }
        auds.sort((a, b) => new Date(a.date_heure).getTime() - new Date(b.date_heure).getTime());
        setClientUpcomingAudiences(auds);
      } catch {}
    };
    load();
  }, [detailsOpen, detailsItem]);

  const validateAdd = (fd: FormData, type: "Physique" | "Morale") => {
    const errors: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[+0-9\s().-]{6,}$/;
    const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;

    if (type === "Physique") {
      const prenom = String(fd.get("prenom") || "").trim();
      const nom = String(fd.get("nom") || "").trim();
      const email = String(fd.get("email") || "").trim();
      const telephone = String(fd.get("telephone") || "").trim();
      const date_naissance = String(fd.get("date_naissance") || "").trim();
      const sexe = String(fd.get("sexe") || "").trim();

      if (!prenom) errors["prenom"] = "Le prénom est requis";
      if (!nom) errors["nom"] = "Le nom est requis";
      if (!email) errors["email"] = "L'email est requis";
      else if (!emailRegex.test(email)) errors["email"] = "Format d'email invalide";
      if (!telephone) errors["telephone"] = "Le téléphone est requis";
      else if (!phoneRegex.test(telephone)) errors["telephone"] = "Format de téléphone invalide";
      if (date_naissance && !dateRegex.test(date_naissance)) errors["date_naissance"] = "Format JJ/MM/AAAA attendu";
      if (sexe && !["M", "F"].includes(sexe.toUpperCase())) errors["sexe"] = "Valeur attendue: M ou F";
    } else {
      const raison_sociale = String(fd.get("raison_sociale") || "").trim();
      const email_entreprise = String(fd.get("email_entreprise") || "").trim();
      const telephone_entreprise = String(fd.get("telephone_entreprise") || "").trim();

      if (!raison_sociale) errors["raison_sociale"] = "La raison sociale est requise";
      if (!email_entreprise) errors["email_entreprise"] = "L'email entreprise est requis";
      else if (!emailRegex.test(email_entreprise)) errors["email_entreprise"] = "Format d'email invalide";
      if (!telephone_entreprise) errors["telephone_entreprise"] = "Le téléphone entreprise est requis";
      else if (!phoneRegex.test(telephone_entreprise)) errors["telephone_entreprise"] = "Format de téléphone invalide";

      const email_contact = String(fd.get("email_contact") || "").trim();
      const telephone_contact = String(fd.get("telephone_contact") || "").trim();
      if (email_contact && !emailRegex.test(email_contact)) errors["email_contact"] = "Format d'email invalide";
      if (telephone_contact && !phoneRegex.test(telephone_contact)) errors["telephone_contact"] = "Format de téléphone invalide";
    }

    return errors;
  };

  const onAddSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    const now = new Date().toLocaleDateString("fr-FR");

    const errors = validateAdd(fd, addType);
    if (Object.keys(errors).length > 0) {
      setAddErrors(errors);
      return;
    }
    setAddErrors({});

    if (addType === "Physique") {
      const prenom = String(fd.get("prenom") || "");
      const nom = String(fd.get("nom") || "");
      const next: Client = {
        client_type: "Physique",
        cabinet: currentCabinet,
        created_by: "Admin",
        created_at: now,
        updated_at: now,
        notes_internes: String(fd.get("notes_internes") || ""),
        is_active: String(fd.get("is_active") || "Actif") === "Actif",
        slug: slugify(`${prenom} ${nom}`),
        nom,
        prenom,
        date_naissance: String(fd.get("date_naissance") || ""),
        sexe: String(fd.get("sexe") || ""),
        telephone: String(fd.get("telephone") || ""),
        email: String(fd.get("email") || ""),
        adresse: String(fd.get("adresse") || ""),
        type_piece_identite: String(fd.get("type_piece_identite") || ""),
        numero_piece_identite: String(fd.get("numero_piece_identite") || ""),
        profession: String(fd.get("profession") || ""),
      };
      setData((prev) => [...prev, next]);
    } else {
      const raison_sociale = String(fd.get("raison_sociale") || "");
      const next: Client = {
        client_type: "Morale",
        cabinet: currentCabinet,
        created_by: "Admin",
        created_at: now,
        updated_at: now,
        notes_internes: String(fd.get("notes_internes") || ""),
        is_active: String(fd.get("is_active") || "Actif") === "Actif",
        slug: slugify(raison_sociale),
        raison_sociale,
        forme_juridique: String(fd.get("forme_juridique") || ""),
        nif_ou_rc: String(fd.get("nif_ou_rc") || ""),
        telephone_entreprise: String(fd.get("telephone_entreprise") || ""),
        email_entreprise: String(fd.get("email_entreprise") || ""),
        adresse_siege: String(fd.get("adresse_siege") || ""),
        nom_contact: String(fd.get("nom_contact") || ""),
        fonction_contact: String(fd.get("fonction_contact") || ""),
        telephone_contact: String(fd.get("telephone_contact") || ""),
        email_contact: String(fd.get("email_contact") || ""),
      };
      setData((prev) => [...prev, next]);
    }

    setAddOpen(false);
    form.reset();
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Card variant="large" title="Liste des clients">
        {/* Barre d'actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <div className="flex flex-1 gap-2">
            <Input placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-sm:w-full" />
            <div className="w-40">
              <select
                className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                value={status}
                onChange={(e) => setStatus(e.target.value as "Tous" | "Actif" | "Inactif")}
              >
                <option value="Tous">Tous</option>
                <option value="Actif">Actif</option>
                <option value="Inactif">Inactif</option>
              </select>
            </div>
          </div>
          <Button onClick={() => setAddOpen(true)}>Ajouter</Button>
        </div>

        <DataTable columns={columns} data={filtered} zebra headerTint="primary" compact rowAccent={(row) => (row.is_active ? "success" : "danger")} onRowClick={(row) => { setDetailsItem(row); setDetailsOpen(true); }} />
      </Card>

      {/* Modal d'ajout */}
      <Modal open={addOpen} title="Ajouter un client" onClose={() => setAddOpen(false)}>
        <form
          ref={addFormRef}
          onInput={(e) => {
            const fd = new FormData(e.currentTarget);
            const obj: Record<string, string> = {};
            [
              "prenom",
              "nom",
              "email",
              "telephone",
              "raison_sociale",
              "email_entreprise",
              "telephone_entreprise",
              "adresse_siege",
            ].forEach((n) => (obj[n] = String(fd.get(n) || "").trim()));
            setSummary(obj);
          }}
          onSubmit={onAddSubmit}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button type="button" variant={addType === "Physique" ? "primary" : "secondary"} onClick={() => setAddType("Physique")}>Physique</Button>
              <Button type="button" variant={addType === "Morale" ? "primary" : "secondary"} onClick={() => setAddType("Morale")}>Morale</Button>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={addStatus === "Actif" ? "success" : "danger"}>{addStatus}</Badge>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" className="cursor-pointer" onClick={() => setAddStep(0)}><Badge variant={addStep === 0 ? "success" : "neutral"}>Général</Badge></button>
            <button type="button" className="cursor-pointer" onClick={() => setAddStep(1)}><Badge variant={addStep === 1 ? "success" : "neutral"}>Coordonnées</Badge></button>
            <button type="button" className="cursor-pointer" onClick={() => setAddStep(2)}><Badge variant={addStep === 2 ? "success" : "neutral"}>Pièces</Badge></button>
          </div>
          <div className="w-full h-1 rounded bg-neutral-200">
            <div className="h-1 rounded bg-accent-500" style={{ width: `${addProgress}%` }} />
          </div>

          {addStep === 0 && (
            <div className="space-y-3 rounded-md border bg-neutral-100 p-4">
              <div className="flex items-center gap-2"><Badge variant="neutral">Informations générales</Badge></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-1">
                  <label className="text-sm font-medium text-neutral-600 flex items-center gap-1"><Building2 size={14}/> Cabinet</label>
                  <div className="mt-1">
                    <Badge>{currentCabinet}</Badge>
                  </div>
                </div>
                <Input name="notes_internes" label={<><FileText size={14}/> Notes internes</>} placeholder="Notes (optionnel)" error={addErrors["notes_internes"]} helperText={addErrors["notes_internes"]} />
                <div className="md:col-span-2 space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Statut</label>
                  <select
                    name="is_active"
                    value={addStatus}
                    onChange={(e) => setAddStatus(e.target.value as "Actif" | "Inactif")}
                    className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                  >
                    <option value="Actif">Actif</option>
                    <option value="Inactif">Inactif</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {addStep === 1 && (
            addType === "Physique" ? (
              <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
                <div className="flex items-center gap-2"><Badge variant="neutral">Personne physique</Badge></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input name="prenom" label={<><User size={14}/> Prénom <Badge variant="danger" className="ml-1">Requis</Badge></>} error={addErrors["prenom"]} helperText={addErrors["prenom"]} />
                  <Input name="nom" label={<><User size={14}/> Nom <Badge variant="danger" className="ml-1">Requis</Badge></>} error={addErrors["nom"]} helperText={addErrors["nom"]} />
                  <Input name="telephone" label={<><Phone size={14}/> Téléphone <Badge variant="danger" className="ml-1">Requis</Badge></>} error={addErrors["telephone"]} helperText={addErrors["telephone"] ?? "Ex: +33 6 12 34 56 78"} />
                  <Input name="email" label={<><Mail size={14}/> Email <Badge variant="danger" className="ml-1">Requis</Badge></>} type="email" error={addErrors["email"]} helperText={addErrors["email"] ?? "Format: nom@domaine.com"} />
                  <Input name="adresse" label={<><MapPin size={14}/> Adresse</>} error={addErrors["adresse"]} helperText={addErrors["adresse"]} />
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
                <div className="flex items-center gap-2"><Badge variant="neutral">Personne morale</Badge></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input name="raison_sociale" label={<><Building2 size={14}/> Raison sociale <Badge variant="danger" className="ml-1">Requis</Badge></>} error={addErrors["raison_sociale"]} helperText={addErrors["raison_sociale"]} />
                  <Input name="telephone_entreprise" label={<><Phone size={14}/> Téléphone entreprise <Badge variant="danger" className="ml-1">Requis</Badge></>} error={addErrors["telephone_entreprise"]} helperText={addErrors["telephone_entreprise"] ?? "Ex: +33 1 23 45 67 89"} />
                  <Input name="email_entreprise" label={<><Mail size={14}/> Email entreprise <Badge variant="danger" className="ml-1">Requis</Badge></>} type="email" error={addErrors["email_entreprise"]} helperText={addErrors["email_entreprise"] ?? "Format: nom@domaine.com"} />
                  <Input name="adresse_siege" label={<><MapPin size={14}/> Adresse du siège</>} error={addErrors["adresse_siege"]} helperText={addErrors["adresse_siege"]} />
                </div>
              </div>
            )
          )}

          {addStep === 2 && (
            addType === "Physique" ? (
              <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
                <div className="flex items-center gap-2"><Badge variant="neutral">Pièces et détails</Badge></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input name="date_naissance" label={<><Calendar size={14}/> Date de naissance</>} placeholder="JJ/MM/AAAA" error={addErrors["date_naissance"]} helperText={addErrors["date_naissance"] ?? "JJ/MM/AAAA"} />
                  <Input name="sexe" label={<><IdCard size={14}/> Sexe</>} placeholder="M/F" error={addErrors["sexe"]} helperText={addErrors["sexe"] ?? "M ou F"} />
                  <Input name="type_piece_identite" label={<><IdCard size={14}/> Type de pièce d&apos;identité</>} error={addErrors["type_piece_identite"]} helperText={addErrors["type_piece_identite"]} />
                  <Input name="numero_piece_identite" label={<><IdCard size={14}/> Numéro de pièce d&apos;identité</>} error={addErrors["numero_piece_identite"]} helperText={addErrors["numero_piece_identite"]} />
                  <Input name="profession" label={<><Briefcase size={14}/> Profession</>} error={addErrors["profession"]} helperText={addErrors["profession"]} />
                </div>
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2"><Badge variant="neutral">Résumé</Badge>{!requiredOk && <Badge variant="danger">Champs requis manquants</Badge>}</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    <div>Prénom: {summary["prenom"] || <Badge variant="danger">Manquant</Badge>}</div>
                    <div>Nom: {summary["nom"] || <Badge variant="danger">Manquant</Badge>}</div>
                    <div>Email: {summary["email"] || <Badge variant="danger">Manquant</Badge>}</div>
                    <div>Téléphone: {summary["telephone"] || <Badge variant="danger">Manquant</Badge>}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
                <div className="flex items-center gap-2"><Badge variant="neutral">Pièces et détails</Badge></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input name="forme_juridique" label={<><Briefcase size={14}/> Forme juridique</>} placeholder="Ex: SARL, SA" error={addErrors["forme_juridique"]} helperText={addErrors["forme_juridique"] ?? "Ex: SARL, SA"} />
                  <Input name="nif_ou_rc" label={<><IdCard size={14}/> NIF/RC</>} error={addErrors["nif_ou_rc"]} helperText={addErrors["nif_ou_rc"]} />
                  <Input name="nom_contact" label={<><User size={14}/> Nom du contact</>} error={addErrors["nom_contact"]} helperText={addErrors["nom_contact"]} />
                  <Input name="fonction_contact" label={<><Briefcase size={14}/> Fonction du contact</>} error={addErrors["fonction_contact"]} helperText={addErrors["fonction_contact"]} />
                  <Input name="telephone_contact" label={<><Phone size={14}/> Téléphone du contact</>} error={addErrors["telephone_contact"]} helperText={addErrors["telephone_contact"]} />
                  <Input name="email_contact" label={<><Mail size={14}/> Email du contact</>} type="email" error={addErrors["email_contact"]} helperText={addErrors["email_contact"]} />
                </div>
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2"><Badge variant="neutral">Résumé</Badge>{!requiredOk && <Badge variant="danger">Champs requis manquants</Badge>}</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    <div>Raison sociale: {summary["raison_sociale"] || <Badge variant="danger">Manquant</Badge>}</div>
                    <div>Email entreprise: {summary["email_entreprise"] || <Badge variant="danger">Manquant</Badge>}</div>
                    <div>Téléphone entreprise: {summary["telephone_entreprise"] || <Badge variant="danger">Manquant</Badge>}</div>
                    <div>Adresse siège: {summary["adresse_siege"] || <Badge variant="neutral">Optionnel</Badge>}</div>
                  </div>
                </div>
              </div>
            )
          )}

          <div className="flex items-center justify-between">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Annuler</Button>
            <div className="flex gap-2">
              {addStep > 0 && <Button type="button" variant="secondary" onClick={() => setAddStep((s) => (s - 1) as typeof addStep)}>Précédent</Button>}
              {addStep < 2 && <Button type="button" onClick={() => setAddStep((s) => (s + 1) as typeof addStep)}>Suivant</Button>}
              {addStep === 2 && <Button type="submit" disabled={!requiredOk}>Enregistrer</Button>}
            </div>
          </div>
        </form>
      </Modal>
      {/* Modal de détails client */}
      <Modal open={detailsOpen} title="Détails du client" onClose={() => setDetailsOpen(false)}>
        {detailsItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {detailsItem.client_type === "Morale" ? (
                <>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Raison sociale</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.raison_sociale}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Email entreprise</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.email_entreprise}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Téléphone entreprise</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.telephone_entreprise}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Adresse du siège</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.adresse_siege ?? "—"}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Contact</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.nom_contact ?? "—"} {detailsItem.fonction_contact ? `(${detailsItem.fonction_contact})` : ""}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Téléphone contact</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.telephone_contact ?? "—"}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Email contact</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.email_contact ?? "—"}</div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Nom complet</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.prenom} {detailsItem.nom}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Email</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.email}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Téléphone</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{detailsItem.telephone}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-neutral-600">Adresse</label>
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{"adresse" in detailsItem ? (detailsItem as ClientPhysique).adresse ?? "—" : "—"}</div>
                  </div>
                </>
              )}
            </div>
            <div className="flex items-center justify-between">
              <Button type="button" variant="secondary" onClick={() => setDetailsOpen(false)}>Fermer</Button>
              <Button type="button" onClick={() => {
                const t = detailsItem.client_type === "Morale" ? "moral" : "physique";
                const name = detailsItem.client_type === "Morale" ? detailsItem.raison_sociale : `${detailsItem.nom ?? ""} ${detailsItem.prenom ?? ""}`;
                const url = `/dossiers?add=1&clientType=${encodeURIComponent(t)}&clientName=${encodeURIComponent(name)}`;
                setDetailsOpen(false);
                router.push(url);
              }}>Ajouter un dossier</Button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2"><Badge variant="neutral">Dossiers</Badge></div>
              <div className="text-sm text-neutral-700">Nombre de dossiers: {clientDossiers.length}</div>
              <div className="flex gap-2 flex-wrap">
                {clientDossiers.slice(0, 5).map((d) => (
                  <Button key={`cd-${d.id}`} variant="secondary" onClick={() => {
                    const t = detailsItem.client_type === "Morale" ? "moral" : "physique";
                    const name = detailsItem.client_type === "Morale" ? detailsItem.raison_sociale : `${detailsItem.nom ?? ""} ${detailsItem.prenom ?? ""}`;
                    router.push(`/dossiers?clientOnly=1&clientType=${encodeURIComponent(t)}&clientName=${encodeURIComponent(name)}`);
                    setDetailsOpen(false);
                  }}>{d.reference || d.numero_dossier}</Button>
                ))}
                {clientDossiers.length > 5 && (
                  <Button variant="ghost" onClick={() => {
                    const t = detailsItem.client_type === "Morale" ? "moral" : "physique";
                    const name = detailsItem.client_type === "Morale" ? detailsItem.raison_sociale : `${detailsItem.nom ?? ""} ${detailsItem.prenom ?? ""}`;
                    router.push(`/dossiers?clientOnly=1&clientType=${encodeURIComponent(t)}&clientName=${encodeURIComponent(name)}`);
                    setDetailsOpen(false);
                  }}>Voir tous</Button>
                )}
              </div>

              <div className="flex items-center gap-2"><Badge variant="neutral">Prochaines audiences</Badge></div>
              <div className="space-y-2">
                {clientUpcomingAudiences.length === 0 ? (
                  <div className="text-sm text-neutral-600">Aucune audience à venir</div>
                ) : (
                  clientUpcomingAudiences.slice(0, 3).map((a, idx) => (
                    <div key={`ca-${idx}`} className="flex items-center gap-2 text-sm">
                      <CalendarClock size={14} />
                      <span className="font-medium">{new Date(a.date_heure).toLocaleString("fr-FR")}</span>
                      <span className="text-neutral-600">• Dossier {clientDossiers.find((d) => d.id === a.dossier_id)?.reference || a.dossier_id}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const slugify = (s: string) => s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
