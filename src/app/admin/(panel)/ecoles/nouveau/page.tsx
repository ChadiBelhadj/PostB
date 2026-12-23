import { AdminHeader } from "@/components/admin/admin-ui";
import { SchoolForm } from "@/components/admin/school-form";
import { db } from "@/lib/db";

export default async function NewSchool() {
  const [categories, filieres, networks] = await Promise.all([
    db.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
    db.filiere.findMany({ orderBy: { order: "asc" } }),
    db.school.findMany({ where: { parentId: null }, orderBy: { name: "asc" }, select: { id: true, name: true, acronym: true } }),
  ]);
  return (
    <>
      <AdminHeader title="Nouvelle école" back={{ href: "/admin/ecoles", label: "Écoles" }} subtitle="Après la création, tu pourras ajouter les seuils, documents et dates clés." />
      <SchoolForm school={null} categories={categories} filieres={filieres} networks={networks} />
    </>
  );
}
