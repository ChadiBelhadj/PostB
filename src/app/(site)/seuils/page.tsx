import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { AutoSubmitForm } from "@/components/site/auto-form";
import { Delta } from "@/components/site/school-sections";
import { Empty } from "@/components/site/lists";
import { PageHeader, Select } from "@/components/ui";
import { db } from "@/lib/db";
import { formatNote } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Seuils de présélection des écoles post-bac",
  description: "Seuils ENSA, ENSAM, ENCG, Médecine, CPGE… par filière et par année, avec leur évolution.",
};

type Params = { annee?: string; filiere?: string; categorie?: string; phase?: string };

export default async function SeuilsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const yearsRaw = await db.seuil.findMany({ select: { year: true }, distinct: ["year"], orderBy: { year: "desc" } });
  const years = yearsRaw.map((y) => y.year);
  const year = Number(sp.annee) || years[0];
  const phase = sp.phase || "PRESELECTION";

  const schoolFilter: Prisma.SchoolWhereInput = { published: true, ...(sp.categorie && { category: { slug: sp.categorie } }) };
  const [seuils, previous, filieres, categories] = await Promise.all([
    year
      ? db.seuil.findMany({
          where: { year, phase, school: schoolFilter, ...(sp.filiere && { filiere: { code: sp.filiere } }) },
          include: { filiere: true, school: { select: { id: true, name: true, acronym: true, slug: true, logo: true, city: true } } },
        })
      : [],
    year && sp.filiere
      ? db.seuil.findMany({ where: { year: year - 1, phase, filiere: { code: sp.filiere }, school: schoolFilter }, select: { schoolId: true, value: true } })
      : [],
    db.filiere.findMany({ orderBy: { order: "asc" } }),
    db.category.findMany({ orderBy: { order: "asc" } }),
  ]);

  const columns = filieres.filter((f) => seuils.some((s) => s.filiereId === f.id));
  const schools = [...new Map(seuils.map((s) => [s.school.id, s.school])).values()];
  const value = (schoolId: string, filiereId: string) => seuils.find((s) => s.schoolId === schoolId && s.filiereId === filiereId)?.value;
  const prevBySchool = new Map(previous.map((p) => [p.schoolId, p.value]));
  const ranked = sp.filiere ? [...seuils].sort((a, b) => b.value - a.value) : [];
  const selectedFiliere = filieres.find((f) => f.code === sp.filiere);
  if (!sp.filiere) schools.sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader title="Seuils">
        La note du dernier candidat présélectionné, par école et par filière. Un repère, pas une garantie : les seuils changent chaque année.
      </PageHeader>

      <div className="mb-6">
        <AutoSubmitForm action="/seuils" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Select name="annee" defaultValue={String(year ?? "")} aria-label="Année">
            {years.map((y) => (
              <option key={y} value={y}>Session {y}</option>
            ))}
          </Select>
          <Select name="filiere" defaultValue={sp.filiere ?? ""} aria-label="Filière">
            <option value="">Toutes les filières</option>
            {filieres.map((f) => (
              <option key={f.id} value={f.code}>{f.name}</option>
            ))}
          </Select>
          <Select name="categorie" defaultValue={sp.categorie ?? ""} aria-label="Domaine">
            <option value="">Tous les domaines</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </Select>
          {sp.phase && <input type="hidden" name="phase" value={sp.phase} />}
        </AutoSubmitForm>
      </div>

      {seuils.length === 0 ? (
        <Empty>Aucun seuil pour ces critères. Essaie une autre année ou une autre filière.</Empty>
      ) : sp.filiere ? (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line px-4 py-2.5 text-sm text-ink-3">
            Classement {year} · {selectedFiliere?.name}
          </div>
          <ol className="divide-y divide-line">
            {ranked.map((s, i) => {
              const prev = prevBySchool.get(s.schoolId);
              return (
                <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="w-6 text-right text-sm text-ink-3 tabular">{i + 1}</span>
                  <Link href={`/ecoles/${s.school.slug}#seuils`} className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink hover:text-primary">{s.school.name}</span>
                    {s.school.city && <span className="block text-xs text-ink-3">{s.school.city}</span>}
                  </Link>
                  <span className="hidden w-20 text-right sm:block">
                    <Delta value={prev !== undefined ? s.value - prev : null} />
                  </span>
                  <span className="w-16 text-right font-semibold text-ink tabular">{formatNote(s.value)}</span>
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-ink-3">
                <th className="sticky left-0 z-10 bg-surface px-4 py-2.5 text-left font-medium">École · {year}</th>
                {columns.map((f) => (
                  <th key={f.id} className="px-3 py-2.5 text-right font-medium" title={f.name}>
                    <Link href={`/seuils?annee=${year}&filiere=${f.code}${sp.categorie ? `&categorie=${sp.categorie}` : ""}`} className="hover:text-primary">
                      {f.code}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {schools.map((school) => (
                <tr key={school.id}>
                  <td className="sticky left-0 z-10 bg-surface px-4 py-2.5">
                    <Link href={`/ecoles/${school.slug}#seuils`} className="block max-w-[180px] truncate font-medium text-ink hover:text-primary sm:max-w-xs">
                      {school.name}
                    </Link>
                  </td>
                  {columns.map((f) => {
                    const v = value(school.id, f.id);
                    return (
                      <td key={f.id} className="px-3 py-2.5 text-right tabular text-ink">
                        {v !== undefined ? formatNote(v) : <span className="text-ink-3">—</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-ink-3">
        <span>Clique sur une filière pour voir le classement des écoles.</span>
        <Link href="/simulateur" className="font-medium text-primary hover:underline">Comparer avec ma note →</Link>
      </p>
    </div>
  );
}
