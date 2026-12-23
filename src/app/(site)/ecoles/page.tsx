import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { AutoSubmitForm } from "@/components/site/auto-form";
import { Empty, List, SchoolRow } from "@/components/site/lists";
import { Input, PageHeader, Select } from "@/components/ui";
import { db } from "@/lib/db";
import { getOpenSchoolIds, schoolCardSelect } from "@/lib/queries";
import { cn, normalize } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Écoles et établissements post-bac",
  description: "Annuaire des écoles post-bac au Maroc : ingénierie, commerce, médecine, CPGE, EST… avec conditions, seuils et concours.",
};

// secteur / ville / acces restent acceptés dans l'URL (liens existants), sans encombrer l'interface.
type Params = { q?: string; categorie?: string; filiere?: string; ouvert?: string; secteur?: string; ville?: string; acces?: string };

export default async function SchoolsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const terms = sp.q ? normalize(sp.q).split(" ").filter(Boolean) : [];

  const where: Prisma.SchoolWhereInput = {
    published: true,
    ...(sp.categorie && { category: { slug: sp.categorie } }),
    ...(sp.secteur && { sector: sp.secteur }),
    ...(sp.ville && { city: sp.ville }),
    ...(sp.acces && { accessMode: sp.acces }),
    ...(sp.filiere && { filieres: { some: { code: sp.filiere } } }),
    AND: terms.map((t) => ({ searchText: { contains: t } })),
  };

  const [schools, categories, filieres, openIds] = await Promise.all([
    db.school.findMany({ where, select: schoolCardSelect, orderBy: [{ featured: "desc" }, { name: "asc" }] }),
    db.category.findMany({ orderBy: { order: "asc" } }),
    db.filiere.findMany({ orderBy: { order: "asc" } }),
    getOpenSchoolIds(),
  ]);

  const list = sp.ouvert ? schools.filter((s) => openIds.has(s.id)) : schools;
  const hasFilters = Object.values(sp).some(Boolean);

  // Lien qui bascule le filtre "inscriptions ouvertes" en gardant les autres
  const params = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
  if (sp.ouvert) params.delete("ouvert");
  else params.set("ouvert", "1");
  const toggleOpen = params.size ? `/ecoles?${params}` : "/ecoles";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader title="Écoles">Choisis ta filière de bac pour ne voir que les écoles qui t&apos;acceptent.</PageHeader>

      <AutoSubmitForm action="/ecoles" className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <Input name="q" defaultValue={sp.q} placeholder="Nom, sigle, ville…" className="pl-9" aria-label="Rechercher une école" />
        </div>
        <Select name="categorie" defaultValue={sp.categorie ?? ""} aria-label="Domaine">
          <option value="">Tous les domaines</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </Select>
        <Select name="filiere" defaultValue={sp.filiere ?? ""} aria-label="Ma filière de bac">
          <option value="">Ma filière de bac</option>
          {filieres.map((f) => (
            <option key={f.id} value={f.code}>{f.name}</option>
          ))}
        </Select>
        {(["ouvert", "secteur", "ville", "acces"] as const).map((k) => sp[k] && <input key={k} type="hidden" name={k} value={sp[k]} />)}
      </AutoSubmitForm>

      <div className="mb-3 mt-4 flex items-center gap-4 text-sm">
        <span className="text-ink-3">{list.length} école{list.length > 1 ? "s" : ""}</span>
        <Link href={toggleOpen} scroll={false} className={cn("inline-flex items-center gap-2", sp.ouvert ? "font-semibold text-success" : "text-ink-2 hover:text-ink")}>
          <span className={cn("flex size-4 items-center justify-center rounded border", sp.ouvert ? "border-success bg-success text-white" : "border-line-strong")}>
            {sp.ouvert && <span className="text-[10px] leading-none">✓</span>}
          </span>
          Inscriptions ouvertes
        </Link>
        {hasFilters && (
          <Link href="/ecoles" className="ml-auto text-ink-3 hover:text-ink">
            Effacer les filtres
          </Link>
        )}
      </div>

      {list.length === 0 ? (
        <Empty>Aucune école ne correspond. Essaie d&apos;élargir tes filtres.</Empty>
      ) : (
        <List>
          {list.map((s) => (
            <SchoolRow key={s.id} school={s} open={openIds.has(s.id)} />
          ))}
        </List>
      )}
    </div>
  );
}
