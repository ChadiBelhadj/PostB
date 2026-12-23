import { notFound } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";
import { deleteNews } from "@/actions/news";
import { AdminHeader, Panel } from "@/components/admin/admin-ui";
import { DocumentTable } from "@/components/admin/document-table";
import { DocumentUploader } from "@/components/admin/document-uploader";
import { ConfirmAction } from "@/components/admin/form-parts";
import { NewsForm } from "@/components/admin/news-form";
import { buttonClass } from "@/components/ui";
import { db } from "@/lib/db";

export default async function EditNews({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const [news, schools] = await Promise.all([
    db.news.findUnique({
      where: { id },
      include: {
        schools: { select: { id: true } },
        documents: { orderBy: { createdAt: "asc" }, include: { school: { select: { name: true, acronym: true } } } },
      },
    }),
    db.school.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, acronym: true } }),
  ]);
  if (!news) notFound();
  const firstSchool = news.schools.length === 1 ? news.schools[0].id : undefined;

  return (
    <>
      <AdminHeader
        title="Modifier l'actualité"
        back={{ href: "/admin/actualites", label: "Actualités" }}
        actions={
          <>
            <a href={`/actualites/${news.slug}`} target="_blank" className={buttonClass("secondary")}>
              Voir <ExternalLink className="size-4" />
            </a>
            <ConfirmAction action={deleteNews.bind(null, id)} message={`Supprimer « ${news.title} » ?`} className={buttonClass("danger")}>
              <Trash2 className="size-4" /> Supprimer
            </ConfirmAction>
          </>
        }
      />
      {created && <p className="mb-4 rounded-xl px-4 py-2.5 text-sm font-semibold tone-green">Actualité créée. Tu peux maintenant joindre des fichiers.</p>}

      <Panel title="Pièces jointes" description="Listes des admis, avis, convocations… affichées sous l'article (et sur la fiche de l'école si une seule école est liée)." className="mb-6">
        <div className="space-y-4">
          <DocumentUploader newsId={id} schoolId={firstSchool} defaultType="LISTE_ADMIS" schools={firstSchool ? undefined : schools} />
          {news.documents.length > 0 && <DocumentTable docs={news.documents} />}
        </div>
      </Panel>

      <NewsForm news={news} schools={schools} />
    </>
  );
}
