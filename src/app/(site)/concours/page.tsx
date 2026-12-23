import type { Metadata } from "next";
import Link from "next/link";
import { AutoSubmitForm } from "@/components/site/auto-form";
import { ConcoursList } from "@/components/site/school-sections";
import { Empty } from "@/components/site/lists";
import { PageHeader, Select } from "@/components/ui";
import { CONCOURS_TYPES } from "@/lib/constants";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: "Anciens concours post-bac corrigés",
  description: "Sujets et corrigés des concours ENSA, ENSAM, ENCG, Médecine et autres écoles post-bac au Maroc.",
};

type Params = { ecole?: string; annee?: string; matiere?: string };

export default async function ConcoursPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const base = { published: true, type: { in: CONCOURS_TYPES }, schoolId: { not: null } };

  const [docs, options] = await Promise.all([
    db.document.findMany({
      where: {
        ...base,
        ...(sp.ecole && { school: { slug: sp.ecole } }),
        ...(sp.annee && { year: Number(sp.annee) }),
        ...(sp.matiere && { subject: sp.matiere }),
      },
      orderBy: [{ year: "desc" }, { subject: "asc" }],
      include: { school: { select: { id: true, name: true, acronym: true, slug: true, logo: true } } },
    }),
    db.document.findMany({
      where: base,
      select: { year: true, subject: true, school: { select: { name: true, slug: true, acronym: true } } },
    }),
  ]);

  const schoolOptions = [...new Map(options.map((o) => [o.school!.slug, o.school!])).values()].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const yearOptions = [...new Set(options.map((o) => o.year).filter(Boolean))].sort((a, b) => b! - a!);
  const subjectOptions = [...new Set(options.map((o) => o.subject).filter(Boolean))].sort() as string[];

  const bySchool = new Map<string, { school: NonNullable<(typeof docs)[number]["school"]>; docs: typeof docs }>();
  for (const d of docs) {
    if (!d.school) continue;
    const entry = bySchool.get(d.school.id) ?? { school: d.school, docs: [] };
    entry.docs.push(d);
    bySchool.set(d.school.id, entry);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader title="Anciens concours">Les sujets et corrigés des années précédentes, en téléchargement gratuit.</PageHeader>

      <AutoSubmitForm action="/concours" className="mb-8 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Select name="ecole" defaultValue={sp.ecole ?? ""} aria-label="École">
          <option value="">Toutes les écoles</option>
          {schoolOptions.map((s) => (
            <option key={s.slug} value={s.slug}>{s.acronym ? `${s.acronym} — ` : ""}{s.name}</option>
          ))}
        </Select>
        <Select name="annee" defaultValue={sp.annee ?? ""} aria-label="Année">
          <option value="">Toutes les années</option>
          {yearOptions.map((y) => (
            <option key={y} value={y!}>{y}</option>
          ))}
        </Select>
        <Select name="matiere" defaultValue={sp.matiere ?? ""} aria-label="Matière">
          <option value="">Toutes les matières</option>
          {subjectOptions.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
      </AutoSubmitForm>

      {bySchool.size === 0 ? (
        <Empty>Aucun sujet pour ces critères.</Empty>
      ) : (
        <div className="space-y-10">
          {[...bySchool.values()].map(({ school, docs }) => (
            <section key={school.id}>
              <h2 className="mb-3 text-lg font-bold text-ink">
                <Link href={`/ecoles/${school.slug}`} className="hover:text-primary">{school.name}</Link>
              </h2>
              <ConcoursList docs={docs} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
