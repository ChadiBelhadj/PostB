import type { Metadata } from "next";
import { Search } from "lucide-react";
import { DocumentRow, Empty, List, NewsRow, SchoolRow, Section } from "@/components/site/lists";
import { Input, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { getOpenSchoolIds, schoolCardSelect } from "@/lib/queries";
import { normalize } from "@/lib/utils";

export const metadata: Metadata = { title: "Recherche", robots: { index: false } };

// Synonymes courants : les élèves tapent souvent le domaine plutôt que le nom.
const SYNONYMS: Record<string, string> = {
  medecine: "medecine pharmacie fmp",
  ingenieur: "ingenieurs ingenierie ensa ensam",
  commerce: "commerce gestion encg",
  prepa: "cpge preparatoires",
  seuil: "",
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const terms = normalize(q).split(" ").filter((t) => t.length > 1 && SYNONYMS[t] !== "");
  const expanded = terms.map((t) => [t, ...(SYNONYMS[t]?.split(" ") ?? [])]);

  // Chaque terme doit correspondre (ET), un terme peut correspondre via un synonyme (OU).
  const match = expanded.map((alts) => ({ OR: alts.map((a) => ({ searchText: { contains: a } })) }));

  const [schools, news, docs, openIds] = terms.length
    ? await Promise.all([
        db.school.findMany({ where: { published: true, AND: match }, select: schoolCardSelect, take: 24, orderBy: [{ featured: "desc" }, { name: "asc" }] }),
        db.news.findMany({ where: { published: true, publishedAt: { lte: new Date() }, AND: match }, take: 6, orderBy: { publishedAt: "desc" } }),
        db.document.findMany({ where: { published: true, AND: match }, take: 10, orderBy: [{ year: "desc" }, { downloads: "desc" }] }),
        getOpenSchoolIds(),
      ])
    : [[], [], [], new Set<string>()];

  const total = schools.length + news.length + docs.length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader title="Recherche" />
      <form action="/recherche" className="relative mb-8">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
        <Input name="q" defaultValue={q} autoFocus={!q} placeholder="École, ville, concours, matière…" className="h-12 pl-11 text-[15px]" aria-label="Rechercher" />
      </form>

      {q && total === 0 && <Empty>Aucun résultat. Vérifie l&apos;orthographe ou essaie un sigle (ENSA, ENCG…) ou une ville.</Empty>}

      <div className="space-y-10">
        {schools.length > 0 && (
          <Section title={`Écoles (${schools.length})`}>
            <List>
              {schools.map((s) => (
                <SchoolRow key={s.id} school={s} open={openIds.has(s.id)} />
              ))}
            </List>
          </Section>
        )}
        {news.length > 0 && (
          <Section title={`Actualités (${news.length})`}>
            <List>
              {news.map((n) => (
                <NewsRow key={n.id} news={n} />
              ))}
            </List>
          </Section>
        )}
        {docs.length > 0 && (
          <Section title={`Documents (${docs.length})`}>
            <List>
              {docs.map((d) => (
                <DocumentRow key={d.id} doc={d} />
              ))}
            </List>
          </Section>
        )}
      </div>
    </div>
  );
}
