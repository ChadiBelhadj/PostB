"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useFavorites } from "@/components/site/favorite-button";
import { Empty, EventRow, List, NewsRow, SchoolRow, Section, type EventData, type NewsRowData, type SchoolRowData } from "@/components/site/lists";

type Payload = {
  today: string;
  schools: (SchoolRowData & { id: string })[];
  events: EventData[];
  news: (Omit<NewsRowData, "publishedAt"> & { publishedAt: string })[];
};

export function MyschoolsView() {
  const favorites = useFavorites();
  const [data, setData] = useState<Payload | null>(null);
  const key = favorites.join(",");

  useEffect(() => {
    if (!key) {
      setData(null);
      return;
    }
    const ctrl = new AbortController();
    fetch(`/api/suivi?slugs=${encodeURIComponent(key)}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
    return () => ctrl.abort();
  }, [key]);

  if (!favorites.length) {
    return (
      <Empty>
        Tu ne suis encore aucune école. Appuie sur « Suivre » sur la page d&apos;une école pour la retrouver ici.
        <br />
        <Link href="/ecoles" className="mt-3 inline-block font-medium text-primary hover:underline">Parcourir les écoles →</Link>
      </Empty>
    );
  }

  if (!data) return <div className="h-40 animate-pulse rounded-xl bg-surface-2" />;

  return (
    <div className="space-y-10">
      <Section title="Prochaines dates">
        {data.events.length ? (
          <List>
            {data.events.map((e) => (
              <EventRow key={e.id} event={e} today={data.today} />
            ))}
          </List>
        ) : (
          <Empty>Aucune date annoncée pour l&apos;instant.</Empty>
        )}
      </Section>
      <Section title={`Écoles suivies (${data.schools.length})`}>
        <List>
          {data.schools.map((s) => (
            <SchoolRow key={s.id} school={s} />
          ))}
        </List>
      </Section>
      {data.news.length > 0 && (
        <Section title="Actualités">
          <List>
            {data.news.map((n) => (
              <NewsRow key={n.slug} news={{ ...n, publishedAt: new Date(n.publishedAt) }} />
            ))}
          </List>
        </Section>
      )}
    </div>
  );
}
