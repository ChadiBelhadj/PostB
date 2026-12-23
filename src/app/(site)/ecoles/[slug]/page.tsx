import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { FavoriteButton } from "@/components/site/favorite-button";
import { DocumentRow, Empty, EventRow, List, NewsRow, SchoolRow } from "@/components/site/lists";
import { ConcoursList, SeuilsTable } from "@/components/site/school-sections";
import { ShareButton } from "@/components/site/share-button";
import { Tabs } from "@/components/site/tabs";
import { Markdown } from "@/components/markdown";
import { SchoolLogo } from "@/components/school-logo";
import { buttonClass } from "@/components/ui";
import { ACCESS_MODES, CONCOURS_TYPES, SECTORS, labelOf } from "@/lib/constants";
import { db } from "@/lib/db";
import { eventStatus } from "@/lib/events";
import { schoolCardSelect } from "@/lib/queries";
import { formatDay, siteUrl, todayISO } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  return db.school.findUnique({
    where: { slug },
    include: {
      category: true,
      parent: true,
      children: { where: { published: true }, select: schoolCardSelect, orderBy: { name: "asc" } },
      filieres: { orderBy: { order: "asc" } },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const school = await load(slug);
  if (!school) return {};
  const title = school.acronym && !school.name.includes(school.acronym) ? `${school.name} (${school.acronym})` : school.name;
  return {
    title: `${title} : concours, seuils, inscription`,
    description: school.summary ?? `Conditions d'accès, seuils, anciens concours et dates d'inscription de ${school.name}.`,
    alternates: { canonical: `/ecoles/${school.slug}` },
  };
}

export default async function SchoolPage({ params }: Props) {
  const { slug } = await params;
  const school = await load(slug);
  if (!school || !school.published) notFound();

  const today = todayISO();
  const parent = school.parent;
  const ids = parent ? [school.id, parent.id] : [school.id];
  const network = parent ? (parent.acronym ?? parent.name) : "";

  const [seuilsOwn, seuilsParent, docs, events, news] = await Promise.all([
    db.seuil.findMany({ where: { schoolId: school.id }, include: { filiere: true }, orderBy: { year: "asc" } }),
    parent ? db.seuil.findMany({ where: { schoolId: parent.id }, include: { filiere: true }, orderBy: { year: "asc" } }) : [],
    db.document.findMany({
      where: { schoolId: { in: ids }, published: true },
      orderBy: [{ year: "desc" }, { createdAt: "desc" }],
    }),
    db.event.findMany({ where: { schoolId: { in: ids } }, orderBy: { startDate: "asc" } }),
    db.news.findMany({
      where: { published: true, schools: { some: { id: { in: ids } } } },
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
  ]);

  // Héritage réseau : une école membre affiche les données communes si elle n'a pas les siennes.
  const seuils = seuilsOwn.length ? seuilsOwn : seuilsParent;
  const seuilsInherited = !seuilsOwn.length && seuilsParent.length > 0;
  const concoursOwn = docs.filter((d) => CONCOURS_TYPES.includes(d.type) && d.schoolId === school.id);
  const concours = concoursOwn.length ? concoursOwn : docs.filter((d) => CONCOURS_TYPES.includes(d.type));
  const concoursInherited = !concoursOwn.length && concours.length > 0;
  const otherDocs = docs.filter((d) => !CONCOURS_TYPES.includes(d.type));
  const conditions = school.conditions || parent?.conditions;
  const procedure = school.procedure || parent?.procedure;
  const weights = parent && !school.conditions ? parent : school;

  const eventsWithSchool = events.map((e) => ({ ...e, school: null }));
  const upcoming = eventsWithSchool.filter((e) => eventStatus(e, today).state !== "past");
  const past = eventsWithSchool.filter((e) => eventStatus(e, today).state === "past").reverse();
  const openInscription = events.find((e) => e.type === "INSCRIPTION" && eventStatus(e, today).state === "open");
  const nextEvent = upcoming.find((e) => eventStatus(e, today).state === "upcoming");
  const inscriptionLink = openInscription?.link || school.inscriptionUrl;

  const facts = [
    ["Statut", labelOf(SECTORS, school.sector)],
    ["Accès", labelOf(ACCESS_MODES, school.accessMode)],
    ["Diplôme", school.diploma],
    ["Durée", school.duration],
    ["Frais", school.fees],
    ["Places", school.places ? `${school.places}` : null],
    ["Site web", school.website],
    ["Téléphone", school.phone],
    ["E-mail", school.email],
    ["Adresse", school.address],
  ].filter(([, v]) => v) as [string, string][];

  const inherited = (what: string) => <p className="mb-4 text-sm text-ink-3">{what} communs au réseau {network}.</p>;

  const tabs = [
    {
      id: "presentation",
      label: "Présentation",
      content: (
        <div className="space-y-8">
          {school.description && <Markdown>{school.description}</Markdown>}
          {facts.length > 0 && (
            <dl className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="flex gap-4 px-4 py-2.5">
                  <dt className="w-28 shrink-0 text-ink-3">{label}</dt>
                  <dd className="min-w-0 break-words text-ink">
                    {label === "Site web" ? (
                      <a href={value} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        {value.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                      </a>
                    ) : label === "Téléphone" ? (
                      <a href={`tel:${value.replace(/\s/g, "")}`} className="hover:text-primary">{value}</a>
                    ) : label === "E-mail" ? (
                      <a href={`mailto:${value}`} className="hover:text-primary">{value}</a>
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {school.children.length > 0 && (
            <div>
              <h2 className="mb-3 font-semibold text-ink">Écoles du réseau ({school.children.length})</h2>
              <List>
                {school.children.map((c) => (
                  <SchoolRow key={c.id} school={c} />
                ))}
              </List>
            </div>
          )}
          {news.length > 0 && (
            <div>
              <h2 className="mb-3 font-semibold text-ink">Actualités</h2>
              <List>
                {news.map((n) => (
                  <NewsRow key={n.id} news={n} />
                ))}
              </List>
            </div>
          )}
        </div>
      ),
    },
    (conditions || school.filieres.length > 0) && {
      id: "conditions",
      label: "Conditions",
      content: (
        <div className="space-y-6">
          {!school.conditions && parent?.conditions && inherited("Conditions")}
          {school.filieres.length > 0 && (
            <div>
              <h2 className="mb-2 font-semibold text-ink">Bacs acceptés</h2>
              <p className="text-ink-2">{school.filieres.map((f) => f.name).join(" · ")}</p>
            </div>
          )}
          {conditions && <Markdown>{conditions}</Markdown>}
          {procedure && (
            <div>
              <h2 className="mb-2 font-semibold text-ink">Étapes de sélection</h2>
              <Markdown>{procedure}</Markdown>
            </div>
          )}
        </div>
      ),
    },
    seuils.length > 0 && {
      id: "seuils",
      label: "Seuils",
      content: (
        <div>
          {seuilsInherited ? inherited("Seuils") : <p className="mb-4 text-sm text-ink-3">Note du dernier candidat retenu, par filière.</p>}
          <SeuilsTable seuils={seuils} />
          <p className="mt-3 text-xs text-ink-3">
            Note calculée : {weights.weightNational}% national + {weights.weightRegional}% régional
            {weights.weightCC ? ` + ${weights.weightCC}% contrôle continu` : ""}. {weights.formulaNote}
          </p>
          <Link href="/simulateur" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
            Comparer ma note avec le simulateur →
          </Link>
        </div>
      ),
    },
    concours.length > 0 && {
      id: "concours",
      label: "Concours",
      content: (
        <div>
          {concoursInherited && inherited("Concours")}
          <ConcoursList docs={concours} />
        </div>
      ),
    },
    otherDocs.length > 0 && {
      id: "documents",
      label: "Documents",
      content: (
        <List>
          {otherDocs.map((d) => (
            <DocumentRow key={d.id} doc={d} />
          ))}
        </List>
      ),
    },
    {
      id: "dates",
      label: "Dates",
      content:
        upcoming.length || past.length ? (
          <div className="space-y-6">
            {upcoming.length > 0 && (
              <List>
                {upcoming.map((e) => (
                  <EventRow key={e.id} event={e} today={today} showSchool={false} />
                ))}
              </List>
            )}
            {past.length > 0 && (
              <div>
                <h2 className="mb-2 text-sm font-semibold text-ink-3">Dates passées</h2>
                <List>
                  {past.map((e) => (
                    <EventRow key={e.id} event={e} today={today} showSchool={false} />
                  ))}
                </List>
              </div>
            )}
          </div>
        ) : (
          <Empty>Aucune date annoncée. Suis cette école pour la retrouver dans « Mes écoles ».</Empty>
        ),
    },
  ].filter(Boolean) as { id: string; label: string; content: React.ReactNode }[];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: school.name,
    alternateName: school.acronym ?? undefined,
    url: siteUrl(`/ecoles/${school.slug}`),
    sameAs: school.website ?? undefined,
    address: school.city ? { "@type": "PostalAddress", addressLocality: school.city, addressCountry: "MA" } : undefined,
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <Link href="/ecoles" className="text-sm text-ink-3 hover:text-ink">← Écoles</Link>

      <header className="mt-4 flex items-start gap-4">
        <SchoolLogo name={school.name} acronym={school.acronym} logo={school.logo} size="lg" plain />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink">{school.name}</h1>
          <p className="mt-1 text-ink-3">
            {[school.city, school.category?.name].filter(Boolean).join(" · ")}
            {parent && (
              <>
                {" · Réseau "}
                <Link href={`/ecoles/${parent.slug}`} className="hover:text-primary">{network}</Link>
              </>
            )}
          </p>
        </div>
      </header>

      {school.summary && <p className="mt-4 max-w-2xl text-ink-2">{school.summary}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {inscriptionLink && (
          <a href={inscriptionLink} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "sm", "h-9")}>
            {openInscription ? "S'inscrire" : "Plateforme d'inscription"} <ExternalLink className="size-3.5" />
          </a>
        )}
        <FavoriteButton slug={school.slug} variant="full" />
        <ShareButton title={school.name} />
      </div>

      {/* Statut des inscriptions, en une ligne */}
      {(openInscription || nextEvent) && (
        <p className="mt-5 rounded-lg bg-surface-2 px-4 py-3 text-sm text-ink-2">
          {openInscription ? (
            <>
              <span className="mr-2 inline-block size-2 rounded-full bg-success align-middle" />
              <strong className="text-ink">Inscriptions ouvertes</strong> jusqu&apos;au{" "}
              {formatDay(openInscription.endDate!, { day: "numeric", month: "long" })} ({eventStatus(openInscription, today).label.toLowerCase()})
            </>
          ) : (
            nextEvent && (
              <>
                Prochaine étape : <strong className="text-ink">{nextEvent.title}</strong>,{" "}
                {formatDay(nextEvent.startDate, { day: "numeric", month: "long" })} ({eventStatus(nextEvent, today).label.toLowerCase()})
              </>
            )
          )}
        </p>
      )}

      <div className="mt-8">
        <Tabs tabs={tabs} />
      </div>
    </div>
  );
}
