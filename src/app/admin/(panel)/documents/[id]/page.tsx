import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AdminHeader, Panel } from "@/components/admin/admin-ui";
import { DocumentForm } from "@/components/admin/document-form";
import { buttonClass } from "@/components/ui";
import { db } from "@/lib/db";
import { formatBytes, formatDate } from "@/lib/utils";

export default async function EditDocument({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [doc, schools, news] = await Promise.all([
    db.document.findUnique({ where: { id } }),
    db.school.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, acronym: true } }),
    db.news.findMany({ orderBy: { publishedAt: "desc" }, take: 100, select: { id: true, title: true } }),
  ]);
  if (!doc) notFound();
  return (
    <>
      <AdminHeader
        title="Modifier le document"
        back={{ href: "/admin/documents", label: "Documents" }}
        actions={
          <a href={`/telecharger/${doc.id}`} target="_blank" className={buttonClass("secondary")}>
            Ouvrir <ExternalLink className="size-4" />
          </a>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <Panel>
          <DocumentForm doc={doc} schools={schools} news={news} />
        </Panel>
        <Panel title="Fichier">
          <dl className="space-y-2 text-sm">
            <div><dt className="text-xs text-ink-3">Nom d&apos;origine</dt><dd className="break-all text-ink">{doc.fileName}</dd></div>
            <div><dt className="text-xs text-ink-3">Taille</dt><dd className="text-ink">{formatBytes(doc.size)}</dd></div>
            <div><dt className="text-xs text-ink-3">Ajouté le</dt><dd className="text-ink">{formatDate(doc.createdAt)}</dd></div>
            <div><dt className="text-xs text-ink-3">Téléchargements</dt><dd className="text-ink">{doc.downloads}</dd></div>
          </dl>
        </Panel>
      </div>
    </>
  );
}
