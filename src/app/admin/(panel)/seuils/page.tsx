import Link from "next/link";
import { Check, Pencil } from "lucide-react";
import { AdminHeader, Table, td, th } from "@/components/admin/admin-ui";
import { SchoolLogo } from "@/components/school-logo";
import { db } from "@/lib/db";
import { cn, lastConcoursYear } from "@/lib/utils";

// Vue de couverture : quelles écoles ont des seuils pour quelles années.
export default async function AdminSeuils() {
  const last = lastConcoursYear();
  const years = [last - 3, last - 2, last - 1, last];
  const schools = await db.school.findMany({
    where: { OR: [{ parentId: null }, { seuils: { some: {} } }], accessMode: { not: "OUVERT" } },
    orderBy: { name: "asc" },
    select: {
      id: true, name: true, acronym: true, logo: true,
      parent: { select: { acronym: true } },
      seuils: { where: { year: { in: years } }, select: { year: true } },
    },
  });

  const missing = schools.filter((s) => !s.seuils.some((x) => x.year === last)).length;

  return (
    <>
      <AdminHeader
        title="Seuils"
        subtitle={`${missing} école${missing > 1 ? "s" : ""} sans seuils ${last}. Clique sur une école pour saisir sa grille (filières × années).`}
      />
      <Table>
        <thead className="border-b border-line bg-surface-2">
          <tr>
            <th className={th}>École</th>
            {years.map((y) => (
              <th key={y} className={cn(th, "text-center", y === last && "text-primary")}>{y}</th>
            ))}
            <th className={th} />
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {schools.map((s) => (
            <tr key={s.id} className="hover:bg-surface-2/50">
              <td className={td}>
                <Link href={`/admin/ecoles/${s.id}?tab=seuils`} className="flex items-center gap-3">
                  <SchoolLogo name={s.name} acronym={s.acronym} logo={s.logo} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink hover:text-primary">{s.name}</span>
                    {s.parent && <span className="text-xs text-ink-3">Réseau {s.parent.acronym}</span>}
                  </span>
                </Link>
              </td>
              {years.map((y) => {
                const count = s.seuils.filter((x) => x.year === y).length;
                return (
                  <td key={y} className={cn(td, "text-center")}>
                    {count > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tone-green">
                        <Check className="size-3" /> {count}
                      </span>
                    ) : (
                      <span className={cn("text-xs", y === last ? "font-semibold text-accent" : "text-ink-3")}>—</span>
                    )}
                  </td>
                );
              })}
              <td className={cn(td, "text-right")}>
                <Link href={`/admin/ecoles/${s.id}?tab=seuils`} className="inline-flex rounded-lg p-2 text-ink-3 hover:bg-surface-2 hover:text-ink" title="Saisir">
                  <Pencil className="size-4" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <p className="mt-3 text-xs text-ink-3">Les écoles membres d&apos;un réseau sans seuils propres héritent de ceux de leur école parente (non listées ici).</p>
    </>
  );
}
