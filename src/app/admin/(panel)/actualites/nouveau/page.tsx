import { AdminHeader } from "@/components/admin/admin-ui";
import { NewsForm } from "@/components/admin/news-form";
import { db } from "@/lib/db";

export default async function NewNews() {
  const schools = await db.school.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, acronym: true } });
  return (
    <>
      <AdminHeader title="Nouvelle actualité" back={{ href: "/admin/actualites", label: "Actualités" }} subtitle="Les pièces jointes (listes, avis…) s'ajoutent après la création." />
      <NewsForm news={null} schools={schools} />
    </>
  );
}
