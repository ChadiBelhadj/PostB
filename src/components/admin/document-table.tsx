import Link from "next/link";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { deleteDocument, toggleDocumentPublished } from "@/actions/documents";
import { ConfirmAction, InstantAction } from "./form-parts";
import { StatusDot, Table, td, th } from "./admin-ui";
import { Badge } from "@/components/ui";
import { DOC_TYPES, labelOf } from "@/lib/constants";
import { cn, formatBytes } from "@/lib/utils";

type Row = {
  id: string;
  title: string;
  type: string;
  year: number | null;
  subject: string | null;
  size: number;
  downloads: number;
  published: boolean;
  school?: { acronym: string | null; name: string } | null;
};

export function DocumentTable({ docs, showSchool = true }: { docs: Row[]; showSchool?: boolean }) {
  if (!docs.length) return <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-ink-3">Aucun document.</p>;
  return (
    <Table>
      <thead className="border-b border-line bg-surface-2">
        <tr>
          <th className={th}>Document</th>
          {showSchool && <th className={cn(th, "hidden md:table-cell")}>École</th>}
          <th className={cn(th, "hidden sm:table-cell")}>Année</th>
          <th className={cn(th, "hidden lg:table-cell")}>Téléch.</th>
          <th className={th}>Statut</th>
          <th className={th} />
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {docs.map((d) => (
          <tr key={d.id}>
            <td className={td}>
              <a href={`/telecharger/${d.id}`} target="_blank" className="block max-w-md truncate font-semibold text-ink hover:text-primary">{d.title}</a>
              <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
                <Badge>{labelOf(DOC_TYPES, d.type)}</Badge>
                {d.subject && <span>{d.subject}</span>}
                <span>· {formatBytes(d.size)}</span>
              </span>
            </td>
            {showSchool && <td className={cn(td, "hidden text-ink-2 md:table-cell")}>{d.school ? (d.school.acronym ?? d.school.name) : "—"}</td>}
            <td className={cn(td, "hidden text-ink-2 tabular sm:table-cell")}>{d.year ?? "—"}</td>
            <td className={cn(td, "hidden text-ink-2 tabular lg:table-cell")}>{d.downloads}</td>
            <td className={td}><StatusDot on={d.published} labelOff="Masqué" /></td>
            <td className={cn(td, "whitespace-nowrap")}>
              <div className="flex justify-end gap-1">
                <InstantAction action={toggleDocumentPublished.bind(null, d.id)} className="rounded-lg p-2 text-ink-3 hover:bg-surface-2 hover:text-ink" title={d.published ? "Masquer" : "Publier"}>
                  {d.published ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </InstantAction>
                <Link href={`/admin/documents/${d.id}`} className="rounded-lg p-2 text-ink-3 hover:bg-surface-2 hover:text-ink" title="Modifier">
                  <Pencil className="size-4" />
                </Link>
                <ConfirmAction action={deleteDocument.bind(null, d.id)} message={`Supprimer définitivement « ${d.title} » ? Le fichier sera effacé.`} className="rounded-lg p-2 text-ink-3 hover:bg-danger-soft hover:text-danger">
                  <Trash2 className="size-4" />
                </ConfirmAction>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
