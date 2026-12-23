import Link from "next/link";
import { Search } from "lucide-react";
import { Empty, EventRow, List, NewsRow, Section } from "@/components/site/lists";
import { db } from "@/lib/db";
import { getOpenInscriptions, getUpcomingEvents } from "@/lib/queries";
import { todayISO } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const today = todayISO();
  const [open, upcoming, news, categories] = await Promise.all([
    getOpenInscriptions(5),
    getUpcomingEvents(3),
    db.news.findMany({
      where: { published: true, publishedAt: { lte: new Date() } },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      take: 5,
    }),
    db.category.findMany({ where: { schools: { some: { published: true } } }, orderBy: { order: "asc" }, select: { name: true, slug: true } }),
  ]);
  // S'il y a peu d'inscriptions ouvertes, on complète avec les prochaines dates.
  const dates = [...open, ...upcoming].slice(0, 5);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6">
      <section className="py-12 sm:py-16">
        <h1 className="max-w-2xl text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
          Toute l&apos;info après le bac, <span className="text-primary">au même endroit.</span>
        </h1>
        <p className="mt-3 max-w-xl text-ink-2">Inscriptions, concours, seuils et résultats des écoles post-bac au Maroc.</p>
        <form action="/recherche" className="mt-6 flex max-w-xl items-center gap-2 rounded-xl border border-line-strong bg-surface p-1.5 pl-3 focus-within:border-primary">
          <Search className="size-5 shrink-0 text-ink-3" />
          <input
            name="q"
            placeholder="Une école, une ville… (ex. ENSA, Médecine)"
            className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
            aria-label="Rechercher"
          />
          <button type="submit" className="h-10 shrink-0 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-ink hover:bg-primary-hover">
            Rechercher
          </button>
        </form>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-3">
          <Link href="/seuils" className="text-primary hover:underline">Seuils</Link>
          <Link href="/concours" className="text-primary hover:underline">Anciens concours</Link>
          <Link href="/simulateur" className="text-primary hover:underline">Simulateur de chances</Link>
        </p>
      </section>

      <div className="space-y-12">
        <Section title="Dates à retenir" link={{ href: "/agenda", label: "Tout l'agenda" }}>
          {dates.length ? (
            <List>
              {dates.map((e) => (
                <EventRow key={e.id} event={e} today={today} />
              ))}
            </List>
          ) : (
            <Empty>Aucune date annoncée pour le moment.</Empty>
          )}
        </Section>

        <Section title="Actualités" link={{ href: "/actualites", label: "Toutes les actus" }}>
          {news.length ? (
            <List>
              {news.map((n) => (
                <NewsRow key={n.id} news={n} />
              ))}
            </List>
          ) : (
            <Empty>Aucune actualité pour le moment.</Empty>
          )}
        </Section>

        <Section title="Écoles par domaine" link={{ href: "/ecoles", label: "Toutes les écoles" }}>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/ecoles?categorie=${c.slug}`}
                className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-ink-2 hover:border-primary hover:text-primary"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
