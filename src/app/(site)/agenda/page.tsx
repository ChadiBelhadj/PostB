import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { AutoSubmitForm } from "@/components/site/auto-form";
import { Empty, EventRow, List, Segmented } from "@/components/site/lists";
import { PageHeader, Select } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDay, todayISO } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Agenda des inscriptions et concours post-bac",
  description: "Toutes les dates d'inscription, de concours et de résultats des écoles post-bac au Maroc.",
};

// `type` reste accepté dans l'URL (anciens liens) sans être affiché.
type Params = { type?: string; passes?: string; categorie?: string };

export default async function AgendaPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const today = todayISO();
  const past = sp.passes === "1";

  const where: Prisma.EventWhereInput = {
    ...(sp.type && { type: sp.type }),
    ...(sp.categorie && { school: { category: { slug: sp.categorie } } }),
    ...(past
      ? { OR: [{ endDate: { lt: today } }, { endDate: null, startDate: { lt: today } }] }
      : { OR: [{ endDate: { gte: today } }, { endDate: null, startDate: { gte: today } }] }),
  };

  const [events, categories] = await Promise.all([
    db.event.findMany({
      where,
      orderBy: { startDate: past ? "desc" : "asc" },
      include: { school: { select: { name: true, acronym: true, slug: true, logo: true } } },
      take: 200,
    }),
    db.category.findMany({ orderBy: { order: "asc" }, select: { name: true, slug: true } }),
  ]);

  // Périodes en cours d'abord, puis regroupement par mois.
  const ongoing = past ? [] : events.filter((e) => e.startDate <= today);
  const rest = past ? events : events.filter((e) => e.startDate > today);
  const months = new Map<string, typeof events>();
  for (const e of rest) {
    const key = e.startDate.slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), e]);
  }
  const groups: [string, typeof events][] = [
    ...(ongoing.length ? [["En ce moment", ongoing] as [string, typeof events]] : []),
    ...[...months.entries()].map(([m, list]) => [formatDay(`${m}-01`, { month: "long", year: "numeric" }), list] as [string, typeof events]),
  ];

  const href = (patch: Partial<Params>) => {
    const params = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return params.size ? `/agenda?${params}` : "/agenda";
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader title="Agenda">Inscriptions, concours et résultats. L&apos;icône calendrier ajoute une date à ton téléphone.</PageHeader>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Segmented
          options={[
            { href: href({ passes: undefined }), label: "À venir", active: !past },
            { href: href({ passes: "1" }), label: "Passées", active: past },
          ]}
        />
        <AutoSubmitForm action="/agenda" className="ml-auto">
          <Select name="categorie" defaultValue={sp.categorie ?? ""} aria-label="Domaine" className="h-9 w-auto">
            <option value="">Tous les domaines</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </Select>
          {sp.passes && <input type="hidden" name="passes" value={sp.passes} />}
          {sp.type && <input type="hidden" name="type" value={sp.type} />}
        </AutoSubmitForm>
      </div>

      {events.length === 0 ? (
        <Empty>Aucune date pour le moment.</Empty>
      ) : (
        <div className="space-y-8">
          {groups.map(([title, list]) => (
            <section key={title}>
              <h2 className="mb-2 text-sm font-semibold text-ink-3 first-letter:uppercase">{title}</h2>
              <List>
                {list.map((e) => (
                  <EventRow key={e.id} event={e} today={today} />
                ))}
              </List>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
