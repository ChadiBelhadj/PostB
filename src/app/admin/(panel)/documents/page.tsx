import type { Prisma } from "@prisma/client";
import { Search } from "lucide-react";
import { AdminHeader, Panel } from "@/components/admin/admin-ui";
import { DocumentTable } from "@/components/admin/document-table";
import { DocumentUploader } from "@/components/admin/document-uploader";
import { AutoSubmitForm } from "@/components/site/auto-form";
import { Input, Select } from "@/components/ui";
import { DOC_TYPES } from "@/lib/constants";
import { db } from "@/lib/db";
import { normalize } from "@/lib/utils";

type Params = { q?: string; type?: string; ecole?: string; annee?: string };

export default async function AdminDocuments({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const terms = sp.q ? normalize(sp.q).split(" ").filter(Boolean) : [];
  const where: Prisma.DocumentWhereInput = {
    ...(sp.type && { type: sp.type }),
    ...(sp.ecole && { schoolId: sp.ecole === "aucune" ? null : sp.ecole }),
    ...(sp.annee && { year: Number(sp.annee) }),
    AND: terms.map((t) => ({ searchText: { contains: t } })),
  };
  const [docs, total, schools, years] = await Promise.all([
    db.document.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { school: { select: { name: true, acronym: true } } },
    }),
    db.document.count({ where }),
    db.school.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, acronym: true } }),
    db.document.findMany({ where: { year: { not: null } }, select: { year: true }, distinct: ["year"], orderBy: { year: "desc" } }),
  ]);

  return (
    <>
      <AdminHeader title="Documents" subtitle="Épreuves, corrigés, listes, avis et brochures téléchargeables sur le site." />

      <Panel title="Ajouter des documents" className="mb-6" description="Choisis l'école et les valeurs par défaut, puis dépose les fichiers. Chaque ligne reste modifiable avant l'envoi.">
        <DocumentUploader schools={schools} />
      </Panel>

      <AutoSubmitForm action="/admin/documents" className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <Input name="q" defaultValue={sp.q} placeholder="Rechercher…" className="pl-9" />
        </div>
        <Select name="type" defaultValue={sp.type ?? ""}>
          <option value="">Tous les types</option>
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </Select>
        <Select name="ecole" defaultValue={sp.ecole ?? ""}>
          <option value="">Toutes les écoles</option>
          <option value="aucune">Sans école</option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>{s.acronym && !s.name.startsWith(s.acronym) ? `${s.acronym} — ` : ""}{s.name}</option>
          ))}
        </Select>
        <Select name="annee" defaultValue={sp.annee ?? ""}>
          <option value="">Toutes les années</option>
          {years.map((y) => (
            <option key={y.year} value={y.year!}>{y.year}</option>
          ))}
        </Select>
      </AutoSubmitForm>
      <p className="mb-2 text-xs text-ink-3">{total} document{total > 1 ? "s" : ""}{total > docs.length ? ` (200 premiers affichés)` : ""}</p>
      <DocumentTable docs={docs} />
    </>
  );
}
