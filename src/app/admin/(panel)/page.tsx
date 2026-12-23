import Link from "next/link";
import { AlertTriangle, ArrowRight, BarChart3, CalendarDays, Download, Eye, FileText, Newspaper, Plus, School, Sparkles } from "lucide-react";
import { deleteDemoContent } from "@/actions/settings";
import { AdminHeader, Panel } from "@/components/admin/admin-ui";
import { ConfirmAction } from "@/components/admin/form-parts";
import { buttonClass } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDay, lastConcoursYear, todayISO } from "@/lib/utils";

export default async function Dashboard() {
  const today = todayISO();
  const year = lastConcoursYear();

  const [schools, news, docs, downloads, seuils, upcoming, topDocs, topNews, demo, candidates] = await Promise.all([
    db.school.count(),
    db.news.count(),
    db.document.count(),
    db.document.aggregate({ _sum: { downloads: true } }),
    db.seuil.count(),
    db.event.findMany({
      where: { OR: [{ endDate: { gte: today } }, { endDate: null, startDate: { gte: today } }] },
      orderBy: { startDate: "asc" },
      take: 6,
      include: { school: { select: { acronym: true, name: true } } },
    }),
    db.document.findMany({ orderBy: { downloads: "desc" }, take: 5, include: { school: { select: { acronym: true } } } }),
    db.news.findMany({ orderBy: { views: "desc" }, take: 5, select: { id: true, title: true, views: true } }),
    db.setting.findUnique({ where: { key: "demoContent" } }),
    // Écoles « têtes de réseau » ou indépendantes : c'est là que se saisissent seuils et conditions.
    db.school.findMany({
      where: { parentId: null, published: true },
      select: {
        id: true, name: true, acronym: true, accessMode: true, conditions: true,
        seuils: { where: { year }, select: { id: true }, take: 1 },
        events: { where: { OR: [{ endDate: { gte: today } }, { startDate: { gte: today } }] }, select: { id: true }, take: 1 },
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const todo = [
    {
      label: `Seuils ${year} manquants`,
      tab: "seuils",
      items: candidates.filter((s) => s.accessMode !== "OUVERT" && s.seuils.length === 0),
    },
    { label: "Conditions d'accès vides", tab: "infos", items: candidates.filter((s) => !s.conditions) },
    { label: "Aucune date à venir", tab: "dates", items: candidates.filter((s) => s.events.length === 0) },
  ].filter((t) => t.items.length > 0);

  const stats = [
    { label: "Écoles", value: schools, icon: School, href: "/admin/ecoles" },
    { label: "Actualités", value: news, icon: Newspaper, href: "/admin/actualites" },
    { label: "Documents", value: docs, icon: FileText, href: "/admin/documents" },
    { label: "Téléchargements", value: downloads._sum.downloads ?? 0, icon: Download, href: "/admin/documents" },
    { label: "Seuils", value: seuils, icon: BarChart3, href: "/admin/seuils" },
  ];

  return (
    <>
      <AdminHeader title="Tableau de bord" subtitle="Vue d'ensemble du contenu publié." />

      {demo && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[color:var(--tone-amber-fg)]/30 bg-[var(--tone-amber-bg)] p-4 text-[var(--tone-amber-fg)] sm:flex-row sm:items-center">
          <Sparkles className="size-5 shrink-0" />
          <p className="flex-1 text-sm">
            <strong>Contenu de démonstration chargé.</strong> Les écoles, seuils, documents et actus d&apos;exemple sont fictifs. Supprime-les avant
            la mise en ligne (tes propres ajouts sont conservés).
          </p>
          <ConfirmAction
            action={deleteDemoContent}
            message="Supprimer tout le contenu de démonstration ? Tes propres ajouts sont conservés."
            className="h-9 shrink-0 rounded-lg bg-[var(--tone-amber-fg)] px-3 text-sm font-semibold text-[var(--tone-amber-bg)]"
          >
            Supprimer la démo
          </ConfirmAction>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
            <s.icon className="size-5 text-ink-3" />
            <p className="mt-3 text-2xl font-extrabold text-ink tabular">{s.value.toLocaleString("fr-FR")}</p>
            <p className="text-xs text-ink-3">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/admin/actualites/nouveau" className={buttonClass("primary")}><Plus className="size-4" /> Actualité</Link>
        <Link href="/admin/documents" className={buttonClass("secondary")}><Plus className="size-4" /> Documents</Link>
        <Link href="/admin/agenda" className={buttonClass("secondary")}><Plus className="size-4" /> Date clé</Link>
        <Link href="/admin/ecoles/nouveau" className={buttonClass("secondary")}><Plus className="size-4" /> École</Link>
        <Link href="/admin/seuils" className={buttonClass("secondary")}><Plus className="size-4" /> Seuils</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="À compléter" description="Ce qui manque pour que les fiches soient utiles aux élèves.">
          {todo.length === 0 ? (
            <p className="text-sm text-ink-3">Tout est à jour 🎉</p>
          ) : (
            <div className="space-y-5">
              {todo.map((t) => (
                <div key={t.label}>
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                    <AlertTriangle className="size-4 text-accent" /> {t.label}
                    <span className="rounded-full bg-surface-2 px-2 text-xs text-ink-3">{t.items.length}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {t.items.slice(0, 10).map((s) => (
                      <Link key={s.id} href={`/admin/ecoles/${s.id}?tab=${t.tab}`} className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-2 hover:border-primary hover:text-primary">
                        {s.acronym && !s.name.startsWith(s.acronym) ? s.acronym : s.name}
                      </Link>
                    ))}
                    {t.items.length > 10 && <span className="px-2 py-1 text-xs text-ink-3">+{t.items.length - 10}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Prochaines échéances" actions={<Link href="/admin/agenda" className="text-sm font-semibold text-primary">Agenda</Link>}>
          {upcoming.length === 0 ? (
            <p className="text-sm text-ink-3">Aucune date à venir.</p>
          ) : (
            <ul className="space-y-2.5">
              {upcoming.map((e) => (
                <li key={e.id} className="flex items-center gap-3 text-sm">
                  <CalendarDays className="size-4 shrink-0 text-ink-3" />
                  <span className="w-24 shrink-0 text-xs font-semibold text-ink-3 tabular">{formatDay(e.startDate, { day: "2-digit", month: "short" })}</span>
                  <span className="min-w-0 flex-1 truncate text-ink">{e.title}</span>
                  <span className="text-xs text-ink-3">{e.school?.acronym ?? ""}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Documents les plus téléchargés">
          <ul className="space-y-2.5">
            {topDocs.map((d) => (
              <li key={d.id} className="flex items-center gap-3 text-sm">
                <Download className="size-4 shrink-0 text-ink-3" />
                <Link href={`/admin/documents/${d.id}`} className="min-w-0 flex-1 truncate text-ink hover:text-primary">{d.title}</Link>
                <span className="text-xs font-semibold text-ink-3 tabular">{d.downloads}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Actualités les plus lues">
          <ul className="space-y-2.5">
            {topNews.map((n) => (
              <li key={n.id} className="flex items-center gap-3 text-sm">
                <Eye className="size-4 shrink-0 text-ink-3" />
                <Link href={`/admin/actualites/${n.id}`} className="min-w-0 flex-1 truncate text-ink hover:text-primary">{n.title}</Link>
                <span className="text-xs font-semibold text-ink-3 tabular">{n.views}</span>
              </li>
            ))}
          </ul>
          <Link href="/admin/actualites" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Toutes les actus <ArrowRight className="size-3.5" />
          </Link>
        </Panel>
      </div>
    </>
  );
}
