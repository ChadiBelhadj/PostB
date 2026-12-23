import Link from "next/link";
import { Pin, PinOff, Plus } from "lucide-react";
import { toggleNewsPin } from "@/actions/news";
import { AdminHeader, Table, td, th } from "@/components/admin/admin-ui";
import { InstantAction } from "@/components/admin/form-parts";
import { Badge, buttonClass } from "@/components/ui";
import { NEWS_CATEGORIES, NEWS_CATEGORY_TONE, labelOf } from "@/lib/constants";
import { db } from "@/lib/db";
import { cn, formatDate } from "@/lib/utils";

export default async function AdminNews({ searchParams }: { searchParams: Promise<{ deleted?: string; categorie?: string }> }) {
  const sp = await searchParams;
  const news = await db.news.findMany({
    where: sp.categorie ? { category: sp.categorie } : undefined,
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
    include: { _count: { select: { documents: true, schools: true } } },
  });
  const now = new Date();

  return (
    <>
      <AdminHeader
        title="Actualités"
        subtitle={`${news.length} article${news.length > 1 ? "s" : ""}`}
        actions={<Link href="/admin/actualites/nouveau" className={buttonClass()}><Plus className="size-4" /> Nouvelle actualité</Link>}
      />
      {sp.deleted && <p className="mb-4 rounded-xl px-4 py-2.5 text-sm font-semibold tone-green">Actualité supprimée.</p>}

      <div className="scrollbar-none mb-4 flex gap-2 overflow-x-auto">
        <Link href="/admin/actualites" className={chip(!sp.categorie)}>Toutes</Link>
        {NEWS_CATEGORIES.map((c) => (
          <Link key={c.value} href={`/admin/actualites?categorie=${c.value}`} className={chip(sp.categorie === c.value)}>{c.label}</Link>
        ))}
      </div>

      <Table>
        <thead className="border-b border-line bg-surface-2">
          <tr>
            <th className={th}>Titre</th>
            <th className={cn(th, "hidden md:table-cell")}>Date</th>
            <th className={cn(th, "hidden lg:table-cell")}>Vues</th>
            <th className={th}>Statut</th>
            <th className={th} />
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {news.map((n) => {
            const status = !n.published ? ["Brouillon", "text-ink-3"] : n.publishedAt > now ? ["Programmée", "text-[var(--tone-blue-fg)]"] : ["Publiée", "text-success"];
            return (
              <tr key={n.id} className="hover:bg-surface-2/50">
                <td className={td}>
                  <Link href={`/admin/actualites/${n.id}`} className="block max-w-lg truncate font-semibold text-ink hover:text-primary">
                    {n.pinned && <Pin className="mr-1.5 inline size-3.5 text-accent" />}
                    {n.title}
                  </Link>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-3">
                    <Badge tone={NEWS_CATEGORY_TONE[n.category]}>{labelOf(NEWS_CATEGORIES, n.category)}</Badge>
                    {n._count.schools > 0 && <span>{n._count.schools} école(s)</span>}
                    {n._count.documents > 0 && <span>· {n._count.documents} pièce(s) jointe(s)</span>}
                  </span>
                </td>
                <td className={cn(td, "hidden whitespace-nowrap text-xs text-ink-2 md:table-cell")}>{formatDate(n.publishedAt, { day: "numeric", month: "short", year: "numeric" })}</td>
                <td className={cn(td, "hidden text-ink-2 tabular lg:table-cell")}>{n.views}</td>
                <td className={cn(td, "whitespace-nowrap text-xs font-semibold", status[1])}>{status[0]}</td>
                <td className={cn(td, "text-right")}>
                  <InstantAction action={toggleNewsPin.bind(null, n.id)} className="rounded-lg p-2 text-ink-3 hover:bg-surface-2 hover:text-ink" title={n.pinned ? "Désépingler" : "Épingler"}>
                    {n.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
                  </InstantAction>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}

function chip(active: boolean) {
  return cn("shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold", active ? "bg-ink text-bg" : "border border-line bg-surface text-ink-2 hover:text-ink");
}
