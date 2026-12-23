import type { Metadata } from "next";
import Link from "next/link";
import { AutoSubmitForm } from "@/components/site/auto-form";
import { Empty, List, NewsRow } from "@/components/site/lists";
import { PageHeader, Select } from "@/components/ui";
import { NEWS_CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: "Actualités post-bac",
  description: "Ouvertures d'inscriptions, résultats, listes des admis, bourses et conseils d'orientation au Maroc.",
};

const PER_PAGE = 15;

export default async function NewsListPage({ searchParams }: { searchParams: Promise<{ categorie?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = {
    published: true,
    publishedAt: { lte: new Date() },
    ...(sp.categorie && { category: sp.categorie }),
  };
  const [items, total] = await Promise.all([
    db.news.findMany({
      where,
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    db.news.count({ where }),
  ]);
  const pages = Math.ceil(total / PER_PAGE);
  const href = (p: number) => {
    const params = new URLSearchParams();
    if (sp.categorie) params.set("categorie", sp.categorie);
    if (p > 1) params.set("page", String(p));
    return params.size ? `/actualites?${params}` : "/actualites";
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title="Actualités">Inscriptions, résultats, listes des admis et bourses.</PageHeader>
        <AutoSubmitForm action="/actualites">
          <Select name="categorie" defaultValue={sp.categorie ?? ""} aria-label="Catégorie" className="h-9 w-auto">
            <option value="">Toutes les catégories</option>
            {NEWS_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </Select>
        </AutoSubmitForm>
      </div>

      {items.length === 0 ? (
        <Empty>Aucune actualité pour le moment.</Empty>
      ) : (
        <List>
          {items.map((n) => (
            <NewsRow key={n.id} news={n} />
          ))}
        </List>
      )}

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={href(page - 1)} className="font-medium text-primary hover:underline">← Plus récentes</Link> : <span />}
          <span className="text-ink-3">Page {page} / {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="font-medium text-primary hover:underline">Plus anciennes →</Link> : <span />}
        </div>
      )}
    </div>
  );
}
