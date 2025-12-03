"use client";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Card from "@/components/ui/Card";
import DataTable, { Column } from "@/components/ui/DataTable";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";

type AudienceRow = {
  date: string;
  details: string;
  case: string;
  status: string;
};

const columns: Column<AudienceRow>[] = [
  { key: "date", label: "Date" },
  { key: "details", label: "Détails" },
  { key: "case", label: "Dossier" },
  { key: "status", label: "Statut", render: (value) => {
    const v = String(value);
    const variant = v === "À venir" ? "warn" : v === "Reporté" ? "danger" : "neutral";
    return <Badge variant={variant}>{v}</Badge>;
  } },
];

const initialData: AudienceRow[] = [];

export default function AudiencesPage() {
  const [data, setData] = useState<AudienceRow[]>(initialData);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"Tous" | "À venir" | "Reporté" | "Clôturé">("Tous");
  const [addOpen, setAddOpen] = useState(false);
  const [addStep, setAddStep] = useState<0 | 1 | 2>(0);
  const addProgress = Math.round(((addStep + 1) / 3) * 100);
  const [summary, setSummary] = useState<Record<string, string>>({});
  const [caseLocked, setCaseLocked] = useState(false);
  const [caseValue, setCaseValue] = useState("");
  const searchParams = useSearchParams();

  const API_BASE = "http://localhost:8000/api/v1";
  const getToken = () => localStorage.getItem("access") || localStorage.getItem("token") || "";
  const authHeaders = (extra?: Record<string, string>) => {
    const token = getToken();
    const base: Record<string, string> = {};
    if (token) base.Authorization = `Bearer ${token}`;
    return extra ? { ...base, ...extra } : base;
  };

  const [cabinetId, setCabinetId] = useState<number | null>(null);
  const [users, setUsers] = useState<Array<{ id: number; first_name: string; last_name: string }>>([]);
  const [documents, setDocuments] = useState<Array<{ id: number; titre: string }>>([]);
  const [avocatResponsableId, setAvocatResponsableId] = useState<number | "">("");
  const [documentIds, setDocumentIds] = useState<number[]>([]);
  const [docUploads, setDocUploads] = useState<Array<{ file?: File; titre?: string }>>([{ file: undefined, titre: "" }]);
  const [juges, setJuges] = useState<string[]>([""]);
  const [partiesPresentes, setPartiesPresentes] = useState<Array<{ nom: string; avocat?: string }>>([{ nom: "", avocat: "" }]);
  const [partiesAbsentes, setPartiesAbsentes] = useState<Array<{ nom: string; avocat?: string }>>([{ nom: "", avocat: "" }]);
  const [loadingList, setLoadingList] = useState(false);

  useEffect(() => {
    const add = searchParams.get("add");
    const cas = (searchParams.get("case") || "").trim();
    if (add === "1") setAddOpen(true);
    if (cas) { setCaseValue(cas); setCaseLocked(true); }
  }, [searchParams]);

  useEffect(() => {
    const load = async () => {
      try {
        const meRes = await fetch(`${API_BASE}/auth/me/`, { headers: authHeaders() });
        const me = await meRes.json();
        const cabId = Number(me?.cabinet_id || 0);
        if (cabId) {
          setCabinetId(cabId);
          const [usersRes, docsRes] = await Promise.all([
            fetch(`${API_BASE}/users/?cabinet=${cabId}`, { headers: authHeaders() }),
            fetch(`${API_BASE}/documents/`, { headers: authHeaders() }),
          ]);
          const usersJson = await usersRes.json();
          const docsJson = await docsRes.json();
          const usersList: Array<{ id: number; first_name: string; last_name: string }> = (Array.isArray(usersJson) ? usersJson : usersJson.results || []);
          const docsList: Array<{ id: number; titre: string }> = (Array.isArray(docsJson) ? docsJson : docsJson.results || []);
          setUsers(usersList);
          setDocuments(docsList);
          setLoadingList(true);
          const audRes = await fetch(`${API_BASE}/audiences/?cabinet=${cabId}&ordering=date_heure`, { headers: authHeaders() });
          const aj = await audRes.json();
          const alist: Array<{ reference: string; date_heure: string; lieu: string; statut: string; dossier: number }> = Array.isArray(aj) ? aj : aj.results || [];
          const dossierCache = new Map<number, any>();
          const clientNameCache = new Map<string, string>();
          const rows: AudienceRow[] = [];
          for (const a of alist) {
            let dossier = dossierCache.get(a.dossier);
            if (!dossier) {
              try {
                const dRes = await fetch(`${API_BASE}/dossiers/${a.dossier}/`, { headers: authHeaders() });
                dossier = await dRes.json();
                dossierCache.set(a.dossier, dossier);
              } catch {}
            }
            const advs: Array<{ nom?: string }> = Array.isArray(dossier?.adversaires) ? dossier.adversaires : [];
            const advNames = advs.map((x) => (x?.nom || "").trim()).filter((n) => n.length > 0);
            let advDisplay = "";
            if (advNames.length === 1) advDisplay = advNames[0];
            else if (advNames.length === 2) advDisplay = `${advNames[0]} et ${advNames[1]}`;
            else if (advNames.length >= 3) advDisplay = `${advNames[0]} et autres`;

            let clientKey = "";
            if (typeof dossier?.client_physique === "number") clientKey = `physique:${dossier.client_physique}`;
            else if (typeof dossier?.client_moral === "number") clientKey = `moral:${dossier.client_moral}`;
            let clientName = clientNameCache.get(clientKey) || "";
            if (!clientName) {
              try {
                if (clientKey.startsWith("physique:")) {
                  const cid = clientKey.split(":")[1];
                  const cRes = await fetch(`${API_BASE}/clients-physiques/${cid}/`, { headers: authHeaders() });
                  const c = await cRes.json();
                  clientName = `${c.nom ?? ""} ${c.prenom ?? ""}`.trim();
                } else if (clientKey.startsWith("moral:")) {
                  const cid = clientKey.split(":")[1];
                  const cRes = await fetch(`${API_BASE}/clients-moraux/${cid}/`, { headers: authHeaders() });
                  const c = await cRes.json();
                  clientName = `${c.raison_sociale ?? ""}`.trim();
                }
                if (clientName) clientNameCache.set(clientKey, clientName);
              } catch {}
            }
            const details = `${clientName || "Client"} — ${advDisplay || "Adversaire"} — ${a.lieu || ""}`.trim();
            rows.push({ date: new Date(a.date_heure).toLocaleString("fr-FR"), details, case: String(dossier?.reference || dossier?.numero_dossier || a.dossier), status: a.statut });
          }
          setData(rows);
          setLoadingList(false);
        }
      } catch {}
    };
    load();
  }, []);

  const filtered = data.filter((row) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || [row.date, row.details, row.case, row.status].some((f) => String(f).toLowerCase().includes(q));
    const matchesStatus = status === "Tous" || row.status === status;
    return matchesSearch && matchesStatus;
  });

  const onAddSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    let dossierId: number | null = null;
    try {
      const res = await fetch(`${API_BASE}/dossiers/?search=${encodeURIComponent(caseValue)}`, { headers: authHeaders() });
      const json = await res.json();
      const list = Array.isArray(json) ? json : json.results || [];
      const found = list.find((d: any) => String(d.numero_dossier) === caseValue || String(d.reference) === caseValue);
      if (found) dossierId = Number(found.id);
    } catch {}
    if (!dossierId) return;

    const uploadedDocIds: number[] = [];
    for (const row of docUploads) {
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

    const payload = {
      dossier: dossierId,
      avocat_responsable: typeof avocatResponsableId === "number" ? avocatResponsableId : undefined,
      date_audience: String(fd.get("date") || "").trim(),
      heure: String(fd.get("heure") || "").trim(),
      lieu: String(fd.get("lieu") || "").trim(),
      type_audience: String(fd.get("type_audience") || "AUTRE"),
      juges: juges.map((j) => j.trim()).filter((j) => j.length > 0),
      parties_presentes: partiesPresentes.filter((p) => (p.nom || "").trim().length > 0).map((p) => ({ nom: (p.nom || "").trim(), avocat: (p.avocat || "").trim() })),
      parties_absentes: partiesAbsentes.filter((p) => (p.nom || "").trim().length > 0).map((p) => ({ nom: (p.nom || "").trim(), avocat: (p.avocat || "").trim() })),
      statut: String(fd.get("status") || "PROGRAMMEE"),
      motif_report: String(fd.get("motif_report") || "").trim() || undefined,
      nouvelle_date: String(fd.get("nouvelle_date") || "").trim() || undefined,
      compte_rendu: String(fd.get("compte_rendu") || "").trim() || undefined,
      decision: String(fd.get("decision") || "").trim() || undefined,
      documents: allDocIds.length ? allDocIds : undefined,
    };
    try {
      const res = await fetch(`${API_BASE}/audiences/`, { method: "POST", headers: authHeaders({ "Content-Type": "application/json" }), body: JSON.stringify(payload) });
      if (!res.ok) throw new Error("create_error");
      setAddOpen(false);
      form.reset();
      setJuges([""]); setPartiesPresentes([{ nom: "", avocat: "" }]); setPartiesAbsentes([{ nom: "", avocat: "" }]); setDocUploads([{ file: undefined, titre: "" }]);
    } catch {}
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Card variant="large" title="Audiences">
        {/* Barre d'actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <div className="flex flex-1 gap-2">
            <Input placeholder="Rechercher (date, tribunal, dossier)..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-sm:w-full" />
            <div className="w-40">
              <select
                className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                value={status}
                onChange={(e) => setStatus(e.target.value as "Tous" | "À venir" | "Reporté" | "Clôturé")}
              >
                <option value="Tous">Tous</option>
                <option value="À venir">À venir</option>
                <option value="Reporté">Reporté</option>
                <option value="Clôturé">Clôturé</option>
              </select>
            </div>
          </div>
          {/* Bouton d'ajout retiré: l'ajout se fait depuis les détails du dossier */}
        </div>

        <DataTable columns={columns} data={filtered} headerTint="primary" compact rowAccent={(row) => {
          const v = row.status;
          if (v === "À venir") return "warn";
          if (v === "Reporté") return "danger";
          return "neutral";
        }} rowHref={(row) => `/audiences/${encodeURIComponent(row.case)}`} />
      </Card>

      {/* Modal d'ajout */}
      <Modal open={addOpen} title="Ajouter une audience" onClose={() => setAddOpen(false)}>
        <form
          onInput={(e) => {
            const fd = new FormData(e.currentTarget as HTMLFormElement);
            const obj: Record<string, string> = {};
            ["date", "heure", "lieu", "type_audience", "status"].forEach((n) => (obj[n] = String(fd.get(n) || "").trim()));
            obj["case"] = caseValue;
            setSummary(obj);
          }}
          onSubmit={(e) => {
            onAddSubmit(e);
            setAddStep(0);
          }}
          className="space-y-6"
        >
          <div className="flex items-center gap-2">
            <button type="button" className="cursor-pointer" onClick={() => setAddStep(0)}><Badge variant={addStep === 0 ? "success" : "neutral"}>Infos</Badge></button>
            <button type="button" className="cursor-pointer" onClick={() => setAddStep(1)}><Badge variant={addStep === 1 ? "success" : "neutral"}>Tribunal & parties</Badge></button>
            <button type="button" className="cursor-pointer" onClick={() => setAddStep(2)}><Badge variant={addStep === 2 ? "success" : "neutral"}>Compte rendu & documents</Badge></button>
          </div>
          <div className="w-full h-1 rounded bg-neutral-200"><div className="h-1 rounded bg-accent-500" style={{ width: `${addProgress}%` }} /></div>

          {addStep === 0 && (
            <div className="space-y-3 rounded-md border bg-neutral-100 p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input name="date" label="Date" placeholder="AAAA-MM-JJ" />
                <Input name="heure" label="Heure" placeholder="HH:MM" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Dossier</label>
                  {caseLocked ? (
                    <div className="px-3 py-2 border rounded-md text-sm bg-neutral-50">{caseValue || "(non défini)"}</div>
                  ) : (
                    <Input name="case" label="" placeholder="Ex: DX-2025-010" value={caseValue} onChange={(e) => setCaseValue(e.target.value)} />
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Lieu</label>
                  <Input name="lieu" label="" placeholder="Tribunal, chambre, salle…" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Type d'audience</label>
                  <select name="type_audience" defaultValue="AUTRE" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
                    <option value="PREMIERE_COMPARUTION">Première comparution</option>
                    <option value="MISE_EN_ETAT">Mise en état</option>
                    <option value="DELIBERE">Délibéré</option>
                    <option value="PLAIDOIRIE">Plaidoirie</option>
                    <option value="FIXATION">Fixation</option>
                    <option value="RENVOI">Renvoi</option>
                    <option value="AUTRE">Autre</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Statut</label>
                  <select name="status" defaultValue="PROGRAMMEE" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500">
                    <option value="PROGRAMMEE">Programmée</option>
                    <option value="EN_COURS">En cours</option>
                    <option value="TERMINEE">Terminée</option>
                    <option value="REPORTEE">Reportée</option>
                    <option value="ANNULEE">Annulée</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Avocat responsable</label>
                  <select
                    className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                    value={avocatResponsableId}
                    onChange={(e) => setAvocatResponsableId(Number(e.target.value) || "")}
                  >
                    <option value="">Sélectionner…</option>
                    {users.map((u) => (
                      <option key={`u-resp-${u.id}`} value={u.id}>{u.last_name} {u.first_name}</option>
                    ))}
                  </select>
                </div>
                {summary["status"] === "REPORTEE" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:col-span-1">
                    <Input name="nouvelle_date" label="Nouvelle date" placeholder="AAAA-MM-JJ" />
                    <Input name="motif_report" label="Motif du report" placeholder="Motif" />
                  </div>
                )}
              </div>
            </div>
          )}

          {addStep === 1 && (
            <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-600">Juges</label>
                {juges.map((j, idx) => (
                  <div key={`j-${idx}`} className="grid grid-cols-1 md:grid-cols-[1fr,auto] gap-3">
                    <Input label="Nom" placeholder="Nom du juge" value={j} onChange={(e) => setJuges((prev) => prev.map((x, i) => i === idx ? e.target.value : x))} />
                    <div className="flex items-end justify-end md:justify-start"><Button type="button" variant="icon" onClick={() => setJuges((prev) => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)}>−</Button></div>
                  </div>
                ))}
                <div className="flex gap-2 justify-end"><Button type="button" variant="icon" onClick={() => setJuges((prev) => [...prev, ""])}>+</Button></div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-600">Parties présentes</label>
                {partiesPresentes.map((p, idx) => (
                  <div key={`pp-${idx}`} className="grid grid-cols-1 md:grid-cols-[1fr,1fr,auto] gap-3">
                    <Input label="Nom" placeholder="Nom" value={p.nom} onChange={(e) => setPartiesPresentes((prev) => prev.map((x, i) => i === idx ? { ...x, nom: e.target.value } : x))} />
                    <Input label="Avocat" placeholder="Avocat" value={p.avocat || ""} onChange={(e) => setPartiesPresentes((prev) => prev.map((x, i) => i === idx ? { ...x, avocat: e.target.value } : x))} />
                    <div className="flex items-end justify-end md:justify-start"><Button type="button" variant="icon" onClick={() => setPartiesPresentes((prev) => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)}>−</Button></div>
                  </div>
                ))}
                <div className="flex gap-2 justify-end"><Button type="button" variant="icon" onClick={() => setPartiesPresentes((prev) => [...prev, { nom: "", avocat: "" }])}>+</Button></div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-600">Parties absentes</label>
                {partiesAbsentes.map((p, idx) => (
                  <div key={`pa-${idx}`} className="grid grid-cols-1 md:grid-cols-[1fr,1fr,auto] gap-3">
                    <Input label="Nom" placeholder="Nom" value={p.nom} onChange={(e) => setPartiesAbsentes((prev) => prev.map((x, i) => i === idx ? { ...x, nom: e.target.value } : x))} />
                    <Input label="Avocat" placeholder="Avocat" value={p.avocat || ""} onChange={(e) => setPartiesAbsentes((prev) => prev.map((x, i) => i === idx ? { ...x, avocat: e.target.value } : x))} />
                    <div className="flex items-end justify-end md:justify-start"><Button type="button" variant="icon" onClick={() => setPartiesAbsentes((prev) => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)}>−</Button></div>
                  </div>
                ))}
                <div className="flex gap-2 justify-end"><Button type="button" variant="icon" onClick={() => setPartiesAbsentes((prev) => [...prev, { nom: "", avocat: "" }])}>+</Button></div>
              </div>
            </div>
          )}

          {addStep === 2 && (
            <div className="space-y-3 rounded-md border bg-primary-900/5 p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Compte rendu</label>
                  <textarea name="compte_rendu" placeholder="Compte rendu" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500" rows={4} />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-neutral-600">Décision</label>
                  <textarea name="decision" placeholder="Décision" className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500" rows={4} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-neutral-600">Documents existants</label>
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
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-neutral-600">Ajouter des documents</label>
                  {docUploads.map((row, idx) => (
                    <div key={`doc-upload-aud-${idx}`} className="grid grid-cols-1 md:grid-cols-[1fr,1fr,auto] gap-3">
                      <div>
                        <input type="file" accept="audio/*,video/*,application/pdf,image/*" className="w-full text-sm" onChange={(e) => {
                          const file = e.target.files?.[0];
                          setDocUploads((prev) => prev.map((x, i) => i === idx ? { ...x, file, titre: file ? (x.titre || file.name) : x.titre } : x));
                        }} />
                      </div>
                      <Input label="Titre" placeholder="Titre du document" value={row.titre || ""} onChange={(e) => setDocUploads((prev) => prev.map((x, i) => i === idx ? { ...x, titre: e.target.value } : x))} />
                      <div className="flex items-end justify-end md:justify-start">
                        <Button type="button" variant="icon" onClick={() => setDocUploads((prev) => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)}>−</Button>
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="icon" onClick={() => setDocUploads((prev) => [...prev, { file: undefined, titre: "" }])}>+</Button>
                  </div>
                  {docUploads.some((r) => r.file) && (
                    <div className="text-sm text-neutral-700">
                      <div>Documents ajoutés:</div>
                      <ul className="list-disc pl-5">
                        {docUploads.filter((r) => r.file).map((r, i) => (
                          <li key={`doc-added-aud-${i}`}>{r.titre || (r.file ? r.file.name : "")}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Annuler</Button>
            <div className="flex gap-2">
              {addStep > 0 && <Button type="button" variant="secondary" onClick={() => setAddStep((s) => (s - 1) as typeof addStep)}>Précédent</Button>}
              {addStep < 2 && <Button type="button" onClick={() => setAddStep((s) => (s + 1) as typeof addStep)}>Suivant</Button>}
              {addStep === 2 && <Button type="submit" disabled={!summary["date"] || !summary["heure"] || !summary["lieu"] || !caseValue || !summary["status"]}>Enregistrer</Button>}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
