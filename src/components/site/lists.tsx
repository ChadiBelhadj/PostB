/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarPlus, ChevronRight, Download } from "lucide-react";
import { SchoolLogo } from "@/components/school-logo";
import { DOC_TYPES, EVENT_TYPES, NEWS_CATEGORIES, labelOf } from "@/lib/constants";
import { eventStatus } from "@/lib/events";
import { cn, formatBytes, formatDate, formatDay } from "@/lib/utils";

// Briques du site public : des listes sobres plutôt que des cartes colorées.

export function List({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn("divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface", className)}>{children}</ul>;
}

export function Section({ title, link, children, className }: { title: string; link?: { href: string; label: string }; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {link && (
          <Link href={link.href} className="text-sm font-medium text-primary hover:underline">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line-strong px-4 py-8 text-center text-sm text-ink-3">{children}</p>;
}

/** Petit sélecteur à deux ou trois options, sous forme de liens. */
export function Segmented({ options }: { options: { href: string; label: string; active: boolean }[] }) {
  return (
    <div className="inline-flex rounded-lg bg-surface-2 p-0.5 text-sm">
      {options.map((o) => (
        <Link
          key={o.href}
          href={o.href}
          scroll={false}
          className={cn("rounded-md px-3 py-1.5 font-medium", o.active ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink")}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

export function OpenDot({ label = "Inscriptions ouvertes" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
      <span className="size-1.5 rounded-full bg-success" />
      {label}
    </span>
  );
}

// ---------- École ----------

export type SchoolRowData = {
  slug: string;
  name: string;
  acronym: string | null;
  city: string | null;
  logo: string | null;
  category: { name: string } | null;
};

export function SchoolRow({ school, open }: { school: SchoolRowData; open?: boolean }) {
  return (
    <li>
      <Link href={`/ecoles/${school.slug}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60">
        <SchoolLogo name={school.name} acronym={school.acronym} logo={school.logo} size="sm" plain />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-ink">{school.name}</span>
          <span className="block truncate text-sm text-ink-3">{[school.city, school.category?.name].filter(Boolean).join(" · ")}</span>
        </span>
        {open && (
          <span className="hidden sm:inline">
            <OpenDot />
          </span>
        )}
        <ChevronRight className="size-4 shrink-0 text-ink-3" />
      </Link>
    </li>
  );
}

// ---------- Actualité ----------

export type NewsRowData = {
  slug: string;
  title: string;
  excerpt: string | null;
  category: string;
  cover: string | null;
  publishedAt: Date;
};

export function NewsRow({ news }: { news: NewsRowData }) {
  return (
    <li>
      <Link href={`/actualites/${news.slug}`} className="flex gap-4 px-4 py-3.5 hover:bg-surface-2/60">
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-ink-3">
            {formatDate(news.publishedAt, { day: "numeric", month: "long" })} · {labelOf(NEWS_CATEGORIES, news.category)}
          </span>
          <span className="mt-0.5 block font-semibold leading-snug text-ink" dir="auto">
            {news.title}
          </span>
          {news.excerpt && (
            <span className="mt-0.5 line-clamp-1 block text-sm text-ink-3" dir="auto">
              {news.excerpt}
            </span>
          )}
        </span>
        {news.cover && <img src={`/media/${news.cover}`} alt="" loading="lazy" className="hidden size-16 shrink-0 rounded-lg object-cover sm:block" />}
      </Link>
    </li>
  );
}

// ---------- Date clé ----------

export type EventData = {
  id: string;
  title: string;
  type: string;
  startDate: string;
  endDate: string | null;
  link: string | null;
  school: { name: string; acronym: string | null; slug: string; logo: string | null } | null;
};

export function EventRow({ event, today, showSchool = true }: { event: EventData; today: string; showSchool?: boolean }) {
  const status = eventStatus(event, today);
  const statusColor = status.urgent ? "text-accent" : status.state === "open" ? "text-success" : "text-ink-3";
  const period = event.endDate && event.endDate !== event.startDate;
  const when = period
    ? `${formatDay(event.startDate, { day: "numeric", month: "short" })} → ${formatDay(event.endDate!, { day: "numeric", month: "short" })}`
    : formatDay(event.startDate, { day: "numeric", month: "long", year: "numeric" });

  return (
    <li className={cn("flex items-center gap-4 px-4 py-3", status.state === "past" && "opacity-55")}>
      <span className="w-12 shrink-0 text-center leading-tight" aria-hidden>
        <span className="block text-lg font-bold text-ink tabular">{Number(event.startDate.slice(8, 10))}</span>
        <span className="block text-xs uppercase text-ink-3">{formatDay(event.startDate, { month: "short" }).replace(".", "")}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-ink">
          {event.link ? (
            <a href={event.link} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
              {event.title}
            </a>
          ) : (
            event.title
          )}
        </span>
        <span className="block truncate text-sm text-ink-3">
          {showSchool && event.school && (
            <>
              <Link href={`/ecoles/${event.school.slug}`} className="hover:text-primary">
                {event.school.acronym ?? event.school.name}
              </Link>
              {" · "}
            </>
          )}
          {labelOf(EVENT_TYPES, event.type)} · {when}
        </span>
        <span className={cn("mt-0.5 block text-xs font-semibold sm:hidden", statusColor)}>{status.label}</span>
      </span>
      <span className={cn("hidden shrink-0 text-right text-xs font-semibold sm:block", statusColor)}>{status.label}</span>
      {status.state !== "past" && (
        <a href={`/api/ics/${event.id}`} className="hidden shrink-0 text-ink-3 hover:text-ink sm:block" title="Ajouter à mon agenda (rappel la veille)" aria-label="Ajouter à mon agenda">
          <CalendarPlus className="size-4" />
        </a>
      )}
    </li>
  );
}

// ---------- Document ----------

export type DocumentData = {
  id: string;
  title: string;
  type: string;
  year: number | null;
  size: number;
};

export function DocumentRow({ doc }: { doc: DocumentData }) {
  return (
    <li>
      <a href={`/telecharger/${doc.id}`} target="_blank" rel="noopener" className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-ink">{doc.title}</span>
          <span className="block text-sm text-ink-3">
            {labelOf(DOC_TYPES, doc.type)}
            {doc.year ? ` · ${doc.year}` : ""} · {formatBytes(doc.size)}
          </span>
        </span>
        <Download className="size-4 shrink-0 text-ink-3" />
      </a>
    </li>
  );
}
