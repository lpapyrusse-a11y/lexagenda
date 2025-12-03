"use client";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Card from "@/components/ui/Card";
import DataTable, { Column } from "@/components/ui/DataTable";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";

type BDossier = {
  id: number;
  reference: string | null;
  numero_dossier: string;
  titre: string;
  type_affaire: string;
  nature_procedure?: string;
  statut: "EN_COURS" | "SUSPENDU" | "CLOTURE" | "ARCHIVE";
  date_derniere_mise_a_jour: string;
  client_physique?: number | null;
  client_moral?: number | null;
};

type DossierRow = {
  id: number;
  reference: string;
  client: string;
  type_affaire: string;
  statut: string;
  updatedAt: string;
  clientPhysiqueId?: number | null;
  clientMoralId?: number | null;
};

type APIClientPhysique = { id: number; nom: string; prenom: string };
type APIClientMoral = { id: number; raison_sociale: string };
type AdversaireItem = { nom: string; qualite?: string; avocat?: string; contact?: string };
type IntervenantItem = { nom: string; type?: "volontaire" | "forcé"; avocat?: string; contact?: string };
type APIUser = { id: number; first_name: string; last_name: string; role?: string };
type APIDocument = { id: number; titre: string };

type DossierDetail = {
  id: number;
  titre?: string;
  type_affaire: string;
  nature_procedure?: string;
  statut: "EN_COURS" | "SUSPENDU" | "CLOTURE" | "ARCHIVE";
  description?: string;
  notes_internes?: string;
  adversaires?: AdversaireItem[];
  intervenants?: IntervenantItem[];
  date_cloture?: string | null;
  motif_cloture?: string;
  client_physique?: number | null;
  client_moral?: number | null;
  avocat_en_charge?: number | null;
  collaborateur_responsable?: number | null;
  collaborateurs_assignes?: number[];
  documents?: number[];
};

type DossierCreatePayload = {
  titre: string;
  type_affaire: string;
  nature_procedure?: string;
  statut: "EN_COURS" | "SUSPENDU" | "CLOTURE" | "ARCHIVE";
  client_physique: number | null;
  client_moral: number | null;
  cabinet: number;
  description?: string;
  notes_internes?: string;
  adversaires?: AdversaireItem[];
  intervenants?: IntervenantItem[];
  date_cloture?: string | null;
  motif_cloture?: string;
  avocat_en_charge?: number;
  collaborateur_responsable?: number;
  collaborateurs_assignes?: number[];
  documents?: number[];
};

type DossierUpdatePayload = {
  titre?: string;
  type_affaire?: string;
  nature_procedure?: string;
  statut?: "EN_COURS" | "SUSPENDU" | "CLOTURE" | "ARCHIVE";
};

const columns: Column<DossierRow>[] = [
  { key: "reference", label: "Référence" },
  { key: "client", label: "Client" },
  { key: "type_affaire", label: "Type", render: (value) => (
    <Badge variant="neutral">{String(value)}</Badge>
  ) },
  { key: "statut", label: "Statut", render: (value) => {
    const v = String(value);
    const variant = v === "EN_COURS" ? "warn" : v === "CLOTURE" ? "neutral" : v === "SUSPENDU" ? "danger" : "neutral";
    return <Badge variant={variant}>{v.replace("_", " ")}</Badge>;
  } },
  { key: "updatedAt", label: "Mis à jour" },
];

const API_BASE = "http://localhost:8000/api/v1";
const getToken = () => localStorage.getItem("access") || localStorage.getItem("token") || "";
const authHeaders = (extra?: Record<string, string>) => {
  const token = getToken();
  const base: Record<string, string> = {};
  if (token) base.Authorization = `Bearer ${token}`;
  return extra ? { ...base, ...extra } : base;
};

export default function DossiersPage() {
  const [rows, setRows] = useState<DossierRow[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"Tous" | "EN_COURS" | "SUSPENDU" | "CLOTURE" | "ARCHIVE">("Tous");
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editItem, setEditItem] = useState<DossierRow | null>(null);
  const [editDetails, setEditDetails] = useState<DossierDetail | null>(null);
  const [adversairesEdit, setAdversairesEdit] = useState<AdversaireItem[]>([{ nom: "", avocat: "" }]);
  const [intervenantsEdit, setIntervenantsEdit] = useState<IntervenantItem[]>([{ nom: "", avocat: "" }]);
  const [cabinetId, setCabinetId] = useState<number | null>(null);
  const [clientType, setClientType] = useState<"physique" | "moral">("physique");
  const [clientId, setClientId] = useState<number | null>(null);
  const [clientsPhysiques, setClientsPhysiques] = useState<Array<{ id: number; nom: string; prenom: string }>>([]);
  const [clientsMoraux, setClientsMoraux] = useState<Array<{ id: number; raison_sociale: string }>>([]);
  const [users, setUsers] = useState<Array<{ id: number; first_name: string; last_name: string; role?: string }>>([]);
  const [documents, setDocuments] = useState<Array<{ id: number; titre: string }>>([]);
  const [avocatEnChargeId, setAvocatEnChargeId] = useState<number | "">("");
  const [collaborateurResponsableId, setCollaborateurResponsableId] = useState<number | "">("");
  const [collaborateursAssignesIds, setCollaborateursAssignesIds] = useState<number[]>([]);
  const [documentIds, setDocumentIds] = useState<number[]>([]);
  const [adversairesAdd, setAdversairesAdd] = useState<AdversaireItem[]>([{ nom: "", avocat: "" }]);
  const [intervenantsAdd, setIntervenantsAdd] = useState<IntervenantItem[]>([{ nom: "", avocat: "" }]);
  const [addStep, setAddStep] = useState<0 | 1 | 2>(0);
  const addProgress = Math.round(((addStep + 1) / 3) * 100);
  const [editStep, setEditStep] = useState<0 | 1 | 2>(0);
  const editProgress = Math.round(((editStep + 1) / 3) * 100);
  const [summaryAdd, setSummaryAdd] = useState<Record<string, string>>({});
  const [summaryEdit, setSummaryEdit] = useState<Record<string, string>>({});
  const [clientLocked, setClientLocked] = useState(false);
  const [docUploadsAdd, setDocUploadsAdd] = useState<Array<{ file?: File; titre?: string }>>([{ file: undefined, titre: "" }]);
  const [docUploadsEdit, setDocUploadsEdit] = useState<Array<{ file?: File; titre?: string }>>([{ file: undefined, titre: "" }]);
  const searchParams = useSearchParams();

  const loadDossiers = async () => {
    try {
      const res = await fetch(`${API_BASE}/dossiers/`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      const list: BDossier[] = Array.isArray(json) ? json : json.results || [];
      const mapped: DossierRow[] = list.map((d) => ({
        id: d.id,
        reference: d.reference || d.numero_dossier,
        client: d.client_moral ? `Client moral #${d.client_moral}` : d.client_physique ? `Client physique #${d.client_physique}` : "—",
        type_affaire: d.type_affaire,
        statut: d.statut,
        updatedAt: new Date(d.date_derniere_mise_a_jour).toLocaleDateString("fr-FR"),
        clientPhysiqueId: d.client_physique ?? null,
        clientMoralId: d.client_moral ?? null,
      }));
      setRows(mapped);
    } catch {
      setRows([]);
    }
  };

  useEffect(() => { loadDossiers(); }, []);

  const loadMeAndClients = async () => {
    try {
      const meRes = await fetch(`${API_BASE}/auth/me/`, { headers: authHeaders() });
      const me = await meRes.json();
      const cabId = Number(me?.cabinet_id || 0);
      if (cabId) {
        setCabinetId(cabId);
        const [physRes, morRes] = await Promise.all([
          fetch(`${API_BASE}/clients-physiques/?cabinet=${cabId}`, { headers: authHeaders() }),
          fetch(`${API_BASE}/clients-moraux/?cabinet=${cabId}`, { headers: authHeaders() }),
        ]);
        const physJson = await physRes.json();
        const morJson = await morRes.json();
        const physList: APIClientPhysique[] = (Array.isArray(physJson) ? physJson : physJson.results || []) as APIClientPhysique[];
        const morList: APIClientMoral[] = (Array.isArray(morJson) ? morJson : morJson.results || []) as APIClientMoral[];
        setClientsPhysiques(physList.map((c) => ({ id: c.id, nom: c.nom, prenom: c.prenom })));
        setClientsMoraux(morList.map((c) => ({ id: c.id, raison_sociale: c.raison_sociale })));
        const [usersRes, docsRes] = await Promise.all([
          fetch(`${API_BASE}/users/?cabinet=${cabId}`, { headers: authHeaders() }),
          fetch(`${API_BASE}/documents/`, { headers: authHeaders() }),
        ]);
        const usersJson = await usersRes.json();
        const docsJson = await docsRes.json();
        const usersList: APIUser[] = (Array.isArray(usersJson) ? usersJson : usersJson.results || []) as APIUser[];
        const docsList: APIDocument[] = (Array.isArray(docsJson) ? docsJson : docsJson.results || []) as APIDocument[];
        setUsers(usersList);
        setDocuments(docsList);
      }
    } catch {}
  };

  useEffect(() => { loadMeAndClients(); }, []);
  useEffect(() => {
    const add = searchParams.get("add");
    const ctype = searchParams.get("clientType");
    const cid = searchParams.get("clientId");
    const cname = (searchParams.get("clientName") || "").trim();
    if (add === "1") setAddOpen(true);
    if (ctype === "physique" || ctype === "moral") setClientType(ctype as "physique" | "moral");
    if (cid && !Number.isNaN(Number(cid))) { setClientId(Number(cid)); setClientLocked(true); }
    else if (cname) { setClientLocked(true); }
  }, [searchParams]);

  
  useEffect(() => {
    const cname = (searchParams.get("clientName") || "").trim().toLowerCase();
    if (!cname || clientId == null) {
      if (!cname) return;
    }
    if (clientId == null) {
      if (clientType === "physique") {
        const found = clientsPhysiques.find((c) => `${c.nom} ${c.prenom}`.toLowerCase() === cname);
        if (found) setClientId(found.id);
      } else {
        const found = clientsMoraux.find((c) => (c.raison_sociale || "").toLowerCase() === cname);
        if (found) setClientId(found.id);
      }
    }
  }, [clientsPhysiques, clientsMoraux, clientType, clientId, searchParams]);

  const clientOnly = searchParams.get("clientOnly") === "1";
  const filtered = rows.filter((row) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || [row.reference, row.client, row.type_affaire, row.statut].some((f) => String(f).toLowerCase().includes(q));
    const matchesStatus = status === "Tous" || row.statut === status;
    const matchesClientOnly = !clientOnly || (
      (clientId != null && ((row.clientPhysiqueId ?? null) === clientId || (row.clientMoralId ?? null) === clientId))
    );
    return matchesSearch && matchesStatus && matchesClientOnly;
  });

  const requiredAddOk = Boolean((summaryAdd["titre"] || "").trim() && (summaryAdd["type_affaire"] || "").trim() && clientId);
  const requiredEditOk = Boolean((summaryEdit["titre"] || "").trim() && (summaryEdit["type_affaire"] || "").trim() && clientId);

  useEffect(() => {
    setSummaryAdd((prev) => ({ ...prev, client: clientId ? String(clientId) : "" }));
  }, [clientId]);
  useEffect(() => {
    setSummaryEdit((prev) => ({ ...prev, client: clientId ? String(clientId) : "" }));
  }, [clientId]);

  const selectedClientName = clientId ? (
    clientType === "physique"
      ? (() => { const c = clientsPhysiques.find((x) => x.id === clientId); return c ? `${c.nom} ${c.prenom}` : `#${clientId}`; })()
      : (() => { const c = clientsMoraux.find((x) => x.id === clientId); return c ? c.raison_sociale : `#${clientId}`; })()
  ) : "";

  const onAddSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    const adversaires: AdversaireItem[] = adversairesAdd
      .map((a) => ({ nom: (a.nom || "").trim(), qualite: (a.qualite || "").trim(), avocat: (a.avocat || "").trim() }))
      .filter((a) => a.nom.length > 0);

    const dc = String(fd.get("date_cloture") || "").trim();
    const qc = String(fd.get("qualite_client") || "").trim();
    const desc = String(fd.get("description") || "").trim();
    const descriptionFinal = qc ? `${qc}${desc ? " — " + desc : ""}` : desc;

    const uploadedDocIds: number[] = [];
    for (const row of docUploadsAdd) {
      const f = row.file;
      if (!f) continue;
      const fdDoc = new FormData();
      fdDoc.append("file", f);
      fdDoc.append("titre", (row.titre || f.name));
      try {
        const resDoc = await fetch(`${API_BASE}/documents/`, { method: "POST", headers: authHeaders(), body: fdDoc });
        const docJson = await resDoc.json();
        if (docJson && typeof docJson.id === "number") uploadedDocIds.push(docJson.id);
      } catch {}
    }
    const allDocIds = [...documentIds, ...uploadedDocIds];

    const payload: DossierCreatePayload = {
      titre: String(fd.get("titre") || "").trim(),
      type_affaire: String(fd.get("type_affaire") || "").trim(),
      nature_procedure: String(fd.get("nature_procedure") || "").trim(),
      statut: (String(fd.get("statut") || "EN_COURS") as "EN_COURS" | "SUSPENDU" | "CLOTURE" | "ARCHIVE"),
      client_physique: clientType === "physique" ? (clientId || null) : null,
      client_moral: clientType === "moral" ? (clientId || null) : null,
      description: descriptionFinal || undefined,
      notes_internes: String(fd.get("notes_internes") || "").trim() || undefined,
      adversaires,
      date_cloture: dc ? dc : undefined,
      motif_cloture: String(fd.get("motif_cloture") || "").trim() || undefined,
      cabinet: cabinetId || 0,
      avocat_en_charge: typeof avocatEnChargeId === "number" ? avocatEnChargeId : undefined,
      collaborateur_responsable: typeof collaborateurResponsableId === "number" ? collaborateurResponsableId : undefined,
      collaborateurs_assignes: collaborateursAssignesIds.length ? collaborateursAssignesIds : undefined,
      documents: allDocIds.length ? allDocIds : undefined,
    };
    try {
      const res = await fetch(`${API_BASE}/dossiers/`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("create_error");
      await loadDossiers();
      setAddOpen(false);
      form.reset();
      setAdversairesAdd([{ nom: "", avocat: "" }]);
      setIntervenantsAdd([{ nom: "", avocat: "" }]);
      setDocUploadsAdd([{ file: undefined, titre: "" }]);
    } catch {}
  };

  const loadDossierDetails = async (id: number) => {
    try {
      const res = await fetch(`${API_BASE}/dossiers/${id}/`, { headers: authHeaders() });
      const det: DossierDetail = await res.json();
      setEditDetails(det);
      const ct = det.client_moral ? "moral" : "physique";
      setClientType(ct);
      setClientId((ct === "moral" ? det.client_moral : det.client_physique) || null);
      setAvocatEnChargeId(det.avocat_en_charge || "");
      setCollaborateurResponsableId(det.collaborateur_responsable || "");
      setCollaborateursAssignesIds(det.collaborateurs_assignes || []);
      setDocumentIds(det.documents || []);
      setAdversairesEdit((det.adversaires || []).map((a) => ({ nom: a.nom || "", avocat: a.avocat || "" })) || [{ nom: "", avocat: "" }]);
      setIntervenantsEdit((det.intervenants || []).map((i) => ({ nom: i.nom || "", avocat: i.avocat || "" })) || [{ nom: "", avocat: "" }]);
    } catch {}
  };

  const onRowClick = (row: DossierRow) => {
    setEditItem(row);
    setEditOpen(true);
    loadDossierDetails(row.id);
  };

  const onEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editItem) return;
    const form = e.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    const adversaires: AdversaireItem[] = adversairesEdit
      .map((a) => ({ nom: (a.nom || "").trim(), avocat: (a.avocat || "").trim() }))
      .filter((a) => a.nom.length > 0);
    const intervenants: IntervenantItem[] = intervenantsEdit
      .map((i) => ({ nom: (i.nom || "").trim(), avocat: (i.avocat || "").trim() }))
      .filter((i) => i.nom.length > 0);

    const uploadedDocIds: number[] = [];
    for (const row of docUploadsEdit) {
      const f = row.file;
      if (!f) continue;
      const fdDoc = new FormData();
      fdDoc.append("file", f);
      fdDoc.append("titre", (row.titre || f.name));
      try {
        const resDoc = await fetch(`${API_BASE}/documents/`, { method: "POST", headers: authHeaders(), body: fdDoc });
        const docJson = await resDoc.json();
        if (docJson && typeof docJson.id === "number") uploadedDocIds.push(docJson.id);
      } catch {}
    }
    const allDocIds = [...documentIds, ...uploadedDocIds];

    const payload: DossierUpdatePayload & {
      client_physique?: number | null;
      client_moral?: number | null;
      description?: string;
      notes_internes?: string;
      date_cloture?: string | null;
      motif_cloture?: string;
      avocat_en_charge?: number;
      collaborateur_responsable?: number;
      collaborateurs_assignes?: number[];
      documents?: number[];
      adversaires?: AdversaireItem[];
      intervenants?: IntervenantItem[];
    } = {
      titre: String(fd.get("titre") || "").trim(),
      type_affaire: String(fd.get("type_affaire") || "").trim(),
      nature_procedure: String(fd.get("nature_procedure") || "").trim(),
      statut: (String(fd.get("statut") || editItem.statut) as "EN_COURS" | "SUSPENDU" | "CLOTURE" | "ARCHIVE"),
      description: String(fd.get("description") || "").trim() || undefined,
      notes_internes: String(fd.get("notes_internes") || "").trim() || undefined,
      date_cloture: String(fd.get("date_cloture") || "").trim() || undefined,
      motif_cloture: String(fd.get("motif_cloture") || "").trim() || undefined,
      client_physique: clientType === "physique" ? (clientId || null) : null,
      client_moral: clientType === "moral" ? (clientId || null) : null,
      avocat_en_charge: typeof avocatEnChargeId === "number" ? avocatEnChargeId : undefined,
      collaborateur_responsable: typeof collaborateurResponsableId === "number" ? collaborateurResponsableId : undefined,
      collaborateurs_assignes: collaborateursAssignesIds.length ? collaborateursAssignesIds : undefined,
      documents: allDocIds.length ? allDocIds : undefined,
      adversaires: adversaires.length ? adversaires : undefined,
      intervenants: intervenants.length ? intervenants : undefined,
    };
    try {
      const res = await fetch(`${API_BASE}/dossiers/${editItem.id}/`, {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("update_error");
      await loadDossiers();
      setEditOpen(false);
      setDocUploadsEdit([{ file: undefined, titre: "" }]);
    } catch {}
  };

  const onDelete = async () => {
    if (!editItem) return;
    try {
      const res = await fetch(`${API_BASE}/dossiers/${editItem.id}/`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("delete_error");
      await loadDossiers();
      setEditOpen(false);
    } catch {}
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Card variant="large" title="Dossiers">
        {/* Barre d'actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <div className="flex flex-1 gap-2">
              <Input placeholder="Rechercher (n°, client, type)..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-sm:w-full" />
              <div className="w-40">
                <select
                  className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "Tous" | "EN_COURS" | "SUSPENDU" | "CLOTURE" | "ARCHIVE")}
                >
                  <option value="Tous">Tous</option>
                  <option value="EN_COURS">En cours</option>
                  <option value="SUSPENDU">Suspendu</option>
                  <option value="CLOTURE">Clos</option>
                  <option value="ARCHIVE">Archivé</option>
                </select>
              </div>
            </div>
            {/* Bouton d'ajout retiré: l'ajout se fait depuis les détails du client */}
          </div>

        <DataTable columns={columns} data={filtered} zebra headerTint="primary" compact rowAccent={(row) => {
          const v = row.statut;
          if (v === "EN_COURS") return "warn";
          if (v === "SUSPENDU") return "danger";
          return "neutral";
        }} onRowClick={(row) => onRowClick(row)} />
      </Card>

      <Modal open={addOpen} title="Ajouter un dossier" onClose={() => setAddOpen(false)}>
        <form
          onInput={(e) => {
            const fd = new FormData(e.currentTarget as HTMLFormElement);
            const obj: Record<string, string> = {};
            ["titre", "type_affaire", "nature_procedure", "description"].forEach((n) => (obj[n] = String(fd.get(n) || "").trim()));
            setSummaryAdd(obj);
          }}
          onSubmit={onAddSubmit}
          className="space-y-6"
        >
          <div className="flex items-center gap-2">
            <button type="button" className="cursor-pointer" onClick={() => setAddStep(0)}><Badge variant={addStep === 0 ? "success" : "neutral"}>Général</Badge></button>
            <button type="button" className="cursor-pointer" onClick={() => setAddStep(1)}><Badge variant={addStep === 1 ? "success" : "neutral"}>Client & équipe</Badge></button>
            <button type="button" className="cursor-pointer" onClick={() => setAddStep(2)}><Badge variant={addStep === 2 ? "success" : "neutral"}>Parties</Badge></button>
          </div>
          <div className="w-full h-1 rounded bg-neutral-200"><div className="h-1 rounded bg-accent-500" style={{ width: `${addProgress}%` }} /></div>

          {addStep === 0 && (
            <div className="space-y-3 rounded-md border bg-neutral-100 p-4">
              <div className="flex items-center gap-2"><Badge variant="neutral">Informations générales</Badge></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input name="titre" label="Titre" placeholder="Intitulé du dossier" />
                <Input name="type_affaire" label="Type d'affaire" placeholder="Ex: Civil, Pénal, Commercial" />
                <Input name="nature_procedure" label="Nature de procédure" placeholder="Ex: Référé, Appel" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-neutral-600">Description</label>
                <textarea name="description" placeholder="Résumé des faits" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500" rows={3} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Statut</label>
                  <select name="statut" defaultValue="EN_COURS" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
                    <option value="EN_COURS">En cours</option>
                    <option value="SUSPENDU">Suspendu</option>
                    <option value="CLOTURE">Clos</option>
                    <option value="ARCHIVE">Archivé</option>
                  </select>
                </div>
                <Input name="date_cloture" label="Date de clôture" placeholder="AAAA-MM-JJ" />
                <Input name="motif_cloture" label="Motif de clôture" placeholder="Raison" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-neutral-600">Notes internes</label>
                <textarea name="notes_internes" placeholder="Observations" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500" rows={3} />
              </div>
            </div>
          )}

          {addStep === 1 && (
            <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
              <div className="flex items-center gap-2"><Badge variant="neutral">Client & équipe</Badge></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {!clientLocked && (
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-neutral-600">Type de client</label>
                    <select
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                      value={clientType}
                      onChange={(e) => { setClientType(e.target.value as "physique" | "moral"); setClientId(null); }}
                    >
                      <option value="physique">Physique</option>
                      <option value="moral">Morale</option>
                    </select>
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Client</label>
                  {clientLocked ? (
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{selectedClientName || "(non défini)"}</div>
                  ) : (
                    <select
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                      value={clientId ?? ""}
                      onChange={(e) => setClientId(Number(e.target.value) || null)}
                    >
                      <option value="">Sélectionner…</option>
                      {clientType === "physique" && clientsPhysiques.map((c) => (
                        <option key={`cp-${c.id}`} value={c.id}>{c.nom} {c.prenom}</option>
                      ))}
                      {clientType === "moral" && clientsMoraux.map((c) => (
                        <option key={`cm-${c.id}`} value={c.id}>{c.raison_sociale}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Input name="qualite_client" label="Qualité du client" placeholder="Ex: Demandeur, Défendeur" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Collaborateur responsable</label>
                  <select
                    className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                    value={collaborateurResponsableId}
                    onChange={(e) => setCollaborateurResponsableId(Number(e.target.value) || "")}
                  >
                    <option value="">Sélectionner…</option>
                    {users.map((u) => (
                      <option key={`u-resp-${u.id}`} value={u.id}>{u.last_name} {u.first_name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Avocat en charge</label>
                  <select
                    className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                    value={avocatEnChargeId}
                    onChange={(e) => setAvocatEnChargeId(Number(e.target.value) || "")}
                  >
                    <option value="">Sélectionner…</option>
                    {users.map((u) => (
                      <option key={`u-enc-${u.id}`} value={u.id}>{u.last_name} {u.first_name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Collaborateurs assignés</label>
                  <select
                    multiple
                    className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500 h-28"
                    value={collaborateursAssignesIds.map(String)}
                    onChange={(e) => {
                      const opts = Array.from(e.target.selectedOptions).map((o) => Number(o.value)).filter((n) => !Number.isNaN(n));
                      setCollaborateursAssignesIds(opts);
                    }}
                  >
                    {users.map((u) => (
                      <option key={`u-ass-${u.id}`} value={u.id}>{u.last_name} {u.first_name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-neutral-600">Documents</label>
                  {documents.length > 0 && (
                    <select
                      multiple
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500 h-28"
                      value={documentIds.map(String)}
                      onChange={(e) => {
                        const opts = Array.from(e.target.selectedOptions).map((o) => Number(o.value)).filter((n) => !Number.isNaN(n));
                        setDocumentIds(opts);
                      }}
                    >
                      {documents.map((d) => (
                        <option key={`doc-${d.id}`} value={d.id}>{d.titre}</option>
                      ))}
                    </select>
                  )}
                  <div className="space-y-2">
                    {docUploadsAdd.map((row, idx) => (
                      <div key={`doc-upload-${idx}`} className="grid grid-cols-1 md:grid-cols-[1fr,1fr,auto] gap-3">
                        <div>
                          <input type="file" accept="audio/*,video/*,application/pdf,image/*" className="w-full text-sm" onChange={(e) => {
                            const file = e.target.files?.[0];
                            setDocUploadsAdd((prev) => prev.map((x, i) => i === idx ? { ...x, file, titre: file ? (x.titre || file.name) : x.titre } : x));
                          }} />
                        </div>
                        <Input label="Titre" placeholder="Titre du document" value={row.titre || ""} onChange={(e) => setDocUploadsAdd((prev) => prev.map((x, i) => i === idx ? { ...x, titre: e.target.value } : x))} />
                        <div className="flex items-end justify-end md:justify-start">
                          <Button type="button" variant="icon" onClick={() => setDocUploadsAdd((prev) => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)}>−</Button>
                        </div>
                      </div>
                    ))}
                    <div className="flex gap-2 justify-end">
                      <Button type="button" variant="icon" onClick={() => setDocUploadsAdd((prev) => [...prev, { file: undefined, titre: "" }])}>+</Button>
                    </div>
                    {docUploadsAdd.some((r) => r.file) && (
                      <div className="text-sm text-neutral-700">
                        <div>Documents ajoutés:</div>
                        <ul className="list-disc pl-5">
                          {docUploadsAdd.filter((r) => r.file).map((r, i) => (
                            <li key={`doc-added-${i}`}>{r.titre || (r.file ? r.file.name : "")}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {addStep === 2 && (
            <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
              <div className="flex items-center gap-2"><Badge variant="neutral">Parties</Badge></div>
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-2"><Badge variant="neutral">Résumé</Badge>{!requiredAddOk && <Badge variant="danger">Champs requis manquants</Badge>}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                  <div>Titre: {summaryAdd["titre"] || <Badge variant="danger">Manquant</Badge>}</div>
                  <div>Type d&apos;affaire: {summaryAdd["type_affaire"] || <Badge variant="danger">Manquant</Badge>}</div>
                  <div>Client: {selectedClientName || <Badge variant="danger">Manquant</Badge>}</div>
                  <div>Adversaires: {adversairesAdd.filter((a) => (a.nom || "").trim().length > 0).length}</div>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-600">Adversaires</label>
                {adversairesAdd.map((a, idx) => (
                  <div key={`adv-add-${idx}`} className="grid grid-cols-1 md:grid-cols-[1fr,1fr,1fr,auto] gap-3">
                    <Input label="Nom complet" placeholder="Nom complet" value={a.nom} onChange={(e) => setAdversairesAdd((prev: AdversaireItem[]) => prev.map((x, i) => i === idx ? { ...x, nom: e.target.value } : x))} />
                    <Input label="Qualité" placeholder="Ex: Demandeur, Défendeur" value={a.qualite || ""} onChange={(e) => setAdversairesAdd((prev: AdversaireItem[]) => prev.map((x, i) => i === idx ? { ...x, qualite: e.target.value } : x))} />
                    <Input label="Avocat" placeholder="Nom de l'avocat" value={a.avocat || ""} onChange={(e) => setAdversairesAdd((prev: AdversaireItem[]) => prev.map((x, i) => i === idx ? { ...x, avocat: e.target.value } : x))} />
                    <div className="flex items-end justify-end md:justify-start">
                      <Button type="button" variant="icon" onClick={() => setAdversairesAdd((prev: AdversaireItem[]) => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)}>−</Button>
                    </div>
                  </div>
                ))}
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="icon" onClick={() => setAdversairesAdd((prev: AdversaireItem[]) => [...prev, { nom: "", avocat: "" }])}>+</Button>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Annuler</Button>
            <div className="flex gap-2">
              {addStep > 0 && <Button type="button" variant="secondary" onClick={() => setAddStep((s) => (s - 1) as typeof addStep)}>Précédent</Button>}
              {addStep < 2 && <Button type="button" onClick={() => setAddStep((s) => (s + 1) as typeof addStep)}>Suivant</Button>}
              {addStep === 2 && <Button type="submit" disabled={!requiredAddOk}>Enregistrer</Button>}
            </div>
          </div>
        </form>
      </Modal>

      <Modal open={editOpen} title="Modifier le dossier" onClose={() => setEditOpen(false)}>
        {editItem && (
          <form
            onInput={(e) => {
              const fd = new FormData(e.currentTarget as HTMLFormElement);
              const obj: Record<string, string> = {};
              ["titre", "type_affaire", "nature_procedure", "description"].forEach((n) => (obj[n] = String(fd.get(n) || "").trim()));
              setSummaryEdit(obj);
            }}
            onSubmit={onEditSubmit}
            className="space-y-6"
          >
            <div className="flex items-center gap-2">
              <button type="button" className="cursor-pointer" onClick={() => setEditStep(0)}><Badge variant={editStep === 0 ? "success" : "neutral"}>Général</Badge></button>
              <button type="button" className="cursor-pointer" onClick={() => setEditStep(1)}><Badge variant={editStep === 1 ? "success" : "neutral"}>Client & équipe</Badge></button>
              <button type="button" className="cursor-pointer" onClick={() => setEditStep(2)}><Badge variant={editStep === 2 ? "success" : "neutral"}>Parties</Badge></button>
            </div>
            <div className="w-full h-1 rounded bg-neutral-200"><div className="h-1 rounded bg-accent-500" style={{ width: `${editProgress}%` }} /></div>

            {editStep === 0 && (
              <div className="space-y-3 rounded-md border bg-neutral-100 p-4">
                <div className="flex items-center gap-2"><Badge variant="neutral">Informations générales</Badge></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input name="titre" defaultValue={editDetails?.titre || ""} label="Titre" placeholder="Intitulé" />
                  <Input name="type_affaire" defaultValue={editDetails?.type_affaire || ""} label="Type d'affaire" />
                  <Input name="nature_procedure" defaultValue={editDetails?.nature_procedure || ""} label="Nature de procédure" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Statut</label>
                  <select name="statut" defaultValue={editDetails?.statut || editItem.statut} className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
                    <option value="EN_COURS">En cours</option>
                    <option value="SUSPENDU">Suspendu</option>
                    <option value="CLOTURE">Clos</option>
                    <option value="ARCHIVE">Archivé</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Description</label>
                  <textarea name="description" defaultValue={editDetails?.description || ""} placeholder="Résumé des faits" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500" rows={3} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input name="date_cloture" defaultValue={editDetails?.date_cloture || ""} label="Date de clôture" placeholder="AAAA-MM-JJ" />
                  <Input name="motif_cloture" defaultValue={editDetails?.motif_cloture || ""} label="Motif de clôture" placeholder="Raison" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Notes internes</label>
                  <textarea name="notes_internes" defaultValue={editDetails?.notes_internes || ""} placeholder="Observations" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500" rows={3} />
                </div>
              </div>
            )}

            {editStep === 1 && (
              <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
                <div className="flex items-center gap-2"><Badge variant="neutral">Client & équipe</Badge></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-neutral-600">Type de client</label>
                    <select
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                      value={clientType}
                      onChange={(e) => { setClientType(e.target.value as "physique" | "moral"); setClientId(null); }}
                    >
                      <option value="physique">Physique</option>
                      <option value="moral">Morale</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-neutral-600">Client</label>
                    <select
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                      value={clientId ?? ""}
                      onChange={(e) => setClientId(Number(e.target.value) || null)}
                    >
                      <option value="">Sélectionner…</option>
                      {clientType === "physique" && clientsPhysiques.map((c) => (
                        <option key={`cp-${c.id}`} value={c.id}>{c.nom} {c.prenom}</option>
                      ))}
                      {clientType === "moral" && clientsMoraux.map((c) => (
                        <option key={`cm-${c.id}`} value={c.id}>{c.raison_sociale}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-neutral-600">Collaborateur responsable</label>
                    <select
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                      value={collaborateurResponsableId}
                      onChange={(e) => setCollaborateurResponsableId(Number(e.target.value) || "")}
                    >
                      <option value="">Sélectionner…</option>
                      {users.map((u) => (
                        <option key={`u-resp-${u.id}`} value={u.id}>{u.last_name} {u.first_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-neutral-600">Avocat en charge</label>
                    <select
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                      value={avocatEnChargeId}
                      onChange={(e) => setAvocatEnChargeId(Number(e.target.value) || "")}
                    >
                      <option value="">Sélectionner…</option>
                      {users.map((u) => (
                        <option key={`u-enc-${u.id}`} value={u.id}>{u.last_name} {u.first_name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-neutral-600">Collaborateurs assignés</label>
                    <select
                      multiple
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500 h-28"
                      value={collaborateursAssignesIds.map(String)}
                      onChange={(e) => {
                        const opts = Array.from(e.target.selectedOptions).map((o) => Number(o.value)).filter((n) => !Number.isNaN(n));
                        setCollaborateursAssignesIds(opts);
                      }}
                    >
                      {users.map((u) => (
                        <option key={`u-ass-${u.id}`} value={u.id}>{u.last_name} {u.first_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-600">Documents</label>
                    <select
                      multiple
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500 h-28"
                      value={documentIds.map(String)}
                      onChange={(e) => {
                        const opts = Array.from(e.target.selectedOptions).map((o) => Number(o.value)).filter((n) => !Number.isNaN(n));
                        setDocumentIds(opts);
                      }}
                    >
                      {documents.map((d) => (
                        <option key={`doc-${d.id}`} value={d.id}>{d.titre}</option>
                      ))}
                    </select>
                    <div className="space-y-2">
                      {docUploadsEdit.map((row, idx) => (
                        <div key={`doc-upload-edit-${idx}`} className="grid grid-cols-1 md:grid-cols-[1fr,1fr,auto] gap-3">
                          <div>
                            <input type="file" accept="audio/*,video/*,application/pdf,image/*" className="w-full text-sm" onChange={(e) => {
                              const file = e.target.files?.[0];
                              setDocUploadsEdit((prev) => prev.map((x, i) => i === idx ? { ...x, file, titre: file ? (x.titre || file.name) : x.titre } : x));
                            }} />
                          </div>
                          <Input label="Titre" placeholder="Titre du document" value={row.titre || ""} onChange={(e) => setDocUploadsEdit((prev) => prev.map((x, i) => i === idx ? { ...x, titre: e.target.value } : x))} />
                          <div className="flex items-end justify-end md:justify-start">
                            <Button type="button" variant="icon" onClick={() => setDocUploadsEdit((prev) => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)}>−</Button>
                          </div>
                        </div>
                      ))}
                      <div className="flex gap-2 justify-end">
                        <Button type="button" variant="icon" onClick={() => setDocUploadsEdit((prev) => [...prev, { file: undefined, titre: "" }])}>+</Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {editStep === 2 && (
              <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
                <div className="flex items-center gap-2"><Badge variant="neutral">Parties</Badge></div>
                <div className="mt-2 space-y-2">
                  <div className="flex items-center gap-2"><Badge variant="neutral">Résumé</Badge>{!requiredEditOk && <Badge variant="danger">Champs requis manquants</Badge>}</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    <div>Titre: {summaryEdit["titre"] || <Badge variant="danger">Manquant</Badge>}</div>
                    <div>Type d&apos;affaire: {summaryEdit["type_affaire"] || <Badge variant="danger">Manquant</Badge>}</div>
                    <div>Client: {selectedClientName || <Badge variant="danger">Manquant</Badge>}</div>
                    <div>Adversaires: {adversairesEdit.filter((a) => (a.nom || "").trim().length > 0).length}</div>
                    <div>Intervenants: {intervenantsEdit.filter((i) => (i.nom || "").trim().length > 0).length}</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-neutral-600">Adversaires</label>
                  {adversairesEdit.map((a: AdversaireItem, idx: number) => (
                    <div key={`adv-edit-${idx}`} className="grid grid-cols-1 md:grid-cols-[1fr,1fr,auto] gap-3">
                      <Input label="Nom complet" placeholder="Nom complet" value={a.nom} onChange={(e) => setAdversairesEdit((prev: AdversaireItem[]) => prev.map((x, i) => i === idx ? { ...x, nom: e.target.value } : x))} />
                      <Input label="Avocat" placeholder="Nom de l'avocat" value={a.avocat || ""} onChange={(e) => setAdversairesEdit((prev: AdversaireItem[]) => prev.map((x, i) => i === idx ? { ...x, avocat: e.target.value } : x))} />
                      <div className="flex items-end justify-end md:justify-start">
                        <Button type="button" variant="icon" onClick={() => setAdversairesEdit((prev: AdversaireItem[]) => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)}>−</Button>
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="icon" onClick={() => setAdversairesEdit((prev: AdversaireItem[]) => [...prev, { nom: "", avocat: "" }])}>+</Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-neutral-600">Intervenants</label>
                  {intervenantsEdit.map((i: IntervenantItem, idx: number) => (
                    <div key={`int-edit-${idx}`} className="grid grid-cols-1 md:grid-cols-[1fr,1fr,auto] gap-3">
                      <Input label="Nom complet" placeholder="Nom complet" value={i.nom} onChange={(e) => setIntervenantsEdit((prev: IntervenantItem[]) => prev.map((x, ii) => ii === idx ? { ...x, nom: e.target.value } : x))} />
                      <Input label="Avocat" placeholder="Nom de l'avocat" value={i.avocat || ""} onChange={(e) => setIntervenantsEdit((prev: IntervenantItem[]) => prev.map((x, ii) => ii === idx ? { ...x, avocat: e.target.value } : x))} />
                      <div className="flex items-end justify-end md:justify-start">
                        <Button type="button" variant="icon" onClick={() => setIntervenantsEdit((prev: IntervenantItem[]) => prev.length > 1 ? prev.filter((_, ii) => ii !== idx) : prev)}>−</Button>
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="icon" onClick={() => setIntervenantsEdit((prev: IntervenantItem[]) => [...prev, { nom: "", avocat: "" }])}>+</Button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <Button type="button" variant="danger" onClick={onDelete}>Supprimer</Button>
              <div className="flex gap-2">
                {editStep > 0 && <Button type="button" variant="secondary" onClick={() => setEditStep((s) => (s - 1) as typeof editStep)}>Précédent</Button>}
                {editStep < 2 && <Button type="button" onClick={() => setEditStep((s) => (s + 1) as typeof editStep)}>Suivant</Button>}
                {editStep === 2 && <Button type="submit" disabled={!requiredEditOk}>Enregistrer</Button>}
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
