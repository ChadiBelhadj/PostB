import Link from "next/link";
import { Plus, Search } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { AdminHeader, StatusDot, Table, td, th } from "@/components/admin/admin-ui";
import { AutoSubmitForm } from "@/components/site/auto-form";
import { SchoolLogo } from "@/components/school-logo";
import { Input, Select, buttonClass } from "@/components/ui";
import { db } from "@/lib/db";
import { cn, normalize } from "@/lib/utils";

export default async function AdminSchools({ searchParams }: { searchParams: Promise<{ q?: string; categorie?: string; deleted?: string }> }) {
  const sp = await searchParams;
  const terms = sp.q ? normalize(sp.q).split(" ").filter(Boolean) : [];
  const where: Prisma.SchoolWhereInput = {
    ...(sp.categorie && { categoryId: sp.categorie }),
    AND: terms.map((t) => ({ searchText: { contains: t } })),
  };
  const [schools, categories] = await Promise.all([
    db.school.findMany({
      where,
      orderBy: { name: "asc" },
      include: {
        category: { select: { name: true } },
        parent: { select: { acronym: true, name: true } },
        _count: { select: { seuils: true, documents: true, events: true } },
      },
    }),
    db.category.findMany({ orderBy: { order: "asc" } }),
  ]);

  return (
    <>
      <AdminHeader
        title="Écoles"
        subtitle={`${schools.length} établissement${schools.length > 1 ? "s" : ""}`}
        actions={<Link href="/admin/ecoles/nouveau" className={buttonClass()}><Plus className="size-4" /> Nouvelle école</Link>}
      />
      {sp.deleted && <p className="mb-4 rounded-xl px-4 py-2.5 text-sm font-semibold tone-green">École supprimée.</p>}

      <AutoSubmitForm action="/admin/ecoles" className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <Input name="q" defaultValue={sp.q} placeholder="Rechercher…" className="pl-9" />
        </div>
        <Select name="categorie" defaultValue={sp.categorie ?? ""} className="sm:w-64">
          <option value="">Tous les domaines</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </AutoSubmitForm>

      <Table>
        <thead className="border-b border-line bg-surface-2">
          <tr>
            <th className={th}>École</th>
            <th className={cn(th, "hidden md:table-cell")}>Domaine</th>
            <th className={cn(th, "hidden lg:table-cell")}>Contenu</th>
            <th className={th}>Statut</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {schools.map((s) => (
            <tr key={s.id} className="hover:bg-surface-2/50">
              <td className={td}>
                <Link href={`/admin/ecoles/${s.id}`} className="flex items-center gap-3">
                  <SchoolLogo name={s.name} acronym={s.acronym} logo={s.logo} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink hover:text-primary">{s.name}</span>
                    <span className="block text-xs text-ink-3">
                      {[s.city, s.parent && `Réseau ${s.parent.acronym ?? s.parent.name}`].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </span>
                </Link>
              </td>
              <td className={cn(td, "hidden text-ink-2 md:table-cell")}>{s.category?.name ?? "—"}</td>
              <td className={cn(td, "hidden text-xs text-ink-3 lg:table-cell")}>
                {s._count.seuils} seuils · {s._count.documents} docs · {s._count.events} dates
              </td>
              <td className={td}>
                <StatusDot on={s.published} labelOff="Masquée" labelOn="Publiée" />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
