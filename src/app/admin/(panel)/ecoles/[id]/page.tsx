import { notFound } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";
import { deleteSchool } from "@/actions/schools";
import { AdminHeader, Panel, Tabs } from "@/components/admin/admin-ui";
import { DocumentTable } from "@/components/admin/document-table";
import { DocumentUploader } from "@/components/admin/document-uploader";
import { EventForm } from "@/components/admin/event-form";
import { EventTable } from "@/components/admin/event-table";
import { ConfirmAction } from "@/components/admin/form-parts";
import { SchoolForm } from "@/components/admin/school-form";
import { SeuilsEditor } from "@/components/admin/seuils-editor";
import { buttonClass } from "@/components/ui";
import { db } from "@/lib/db";
import { lastConcoursYear } from "@/lib/utils";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; created?: string }> };

export default async function EditSchool({ params, searchParams }: Props) {
  const { id } = await params;
  const { tab = "infos", created } = await searchParams;
  const school = await db.school.findUnique({
    where: { id },
    include: {
      filieres: { select: { id: true } },
      parent: { select: { name: true, acronym: true } },
      _count: { select: { seuils: true, documents: true, events: true, children: true } },
    },
  });
  if (!school) notFound();

  const base = `/admin/ecoles/${id}`;
  const tabs = [
    { key: "infos", label: "Informations" },
    { key: "seuils", label: "Seuils", count: school._count.seuils },
    { key: "documents", label: "Concours & documents", count: school._count.documents },
    { key: "dates", label: "Dates clés", count: school._count.events },
  ];

  return (
    <>
      <AdminHeader
        title={school.name}
        subtitle={school.parent ? `Membre du réseau ${school.parent.acronym ?? school.parent.name}` : school._count.children ? `Tête de réseau · ${school._count.children} écoles membres` : undefined}
        back={{ href: "/admin/ecoles", label: "Écoles" }}
        actions={
          <a href={`/ecoles/${school.slug}`} target="_blank" className={buttonClass("secondary")}>
            Voir la fiche <ExternalLink className="size-4" />
          </a>
        }
      />
      {created && <p className="mb-4 rounded-xl px-4 py-2.5 text-sm font-semibold tone-green">École créée. Ajoute maintenant ses seuils, documents et dates clés.</p>}
      <Tabs tabs={tabs} active={tab} base={base} />

      {tab === "infos" && <InfosTab id={id} />}
      {tab === "seuils" && <SeuilsTab id={id} eligibleIds={school.filieres.map((f) => f.id)} isMember={!!school.parent} />}
      {tab === "documents" && <DocumentsTab id={id} />}
      {tab === "dates" && <DatesTab id={id} />}

      {tab === "infos" && (
        <Panel title="Zone sensible" className="mt-6 border-danger/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-2">Supprimer l&apos;école efface ses seuils et dates clés. Ses documents sont conservés (détachés).</p>
            <ConfirmAction action={deleteSchool.bind(null, id)} message={`Supprimer définitivement « ${school.name} » ?`} className={buttonClass("danger")}>
              <Trash2 className="size-4" /> Supprimer l&apos;école
            </ConfirmAction>
          </div>
        </Panel>
      )}
    </>
  );
}

async function InfosTab({ id }: { id: string }) {
  const [school, categories, filieres, networks] = await Promise.all([
    db.school.findUniqueOrThrow({ where: { id }, include: { filieres: { select: { id: true } } } }),
    db.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
    db.filiere.findMany({ orderBy: { order: "asc" } }),
    db.school.findMany({ where: { parentId: null, id: { not: id } }, orderBy: { name: "asc" }, select: { id: true, name: true, acronym: true } }),
  ]);
  return <SchoolForm school={school} categories={categories} filieres={filieres} networks={networks} />;
}

async function SeuilsTab({ id, eligibleIds, isMember }: { id: string; eligibleIds: string[]; isMember: boolean }) {
  const [filieres, seuils] = await Promise.all([
    db.filiere.findMany({ orderBy: { order: "asc" } }),
    db.seuil.findMany({ where: { schoolId: id }, select: { filiereId: true, year: true, value: true, phase: true } }),
  ]);
  return (
    <Panel
      title="Seuils par filière et par année"
      description={
        isMember
          ? "Cette école fait partie d'un réseau : si les seuils sont communs, saisis-les plutôt sur l'école parente (ils s'afficheront ici automatiquement)."
          : "Note du dernier candidat retenu. Utilisés sur la fiche école, la page Seuils et le simulateur."
      }
    >
      <SeuilsEditor schoolId={id} filieres={filieres} eligibleIds={eligibleIds} seuils={seuils} defaultYear={lastConcoursYear()} />
    </Panel>
  );
}

async function DocumentsTab({ id }: { id: string }) {
  const docs = await db.document.findMany({ where: { schoolId: id }, orderBy: [{ year: "desc" }, { type: "asc" }, { subject: "asc" }] });
  return (
    <div className="space-y-6">
      <Panel title="Ajouter des fichiers" description="Épreuves, corrigés, listes des admis, avis officiels, brochures…">
        <DocumentUploader schoolId={id} />
      </Panel>
      <DocumentTable docs={docs} showSchool={false} />
    </div>
  );
}

async function DatesTab({ id }: { id: string }) {
  const [events, school] = await Promise.all([
    db.event.findMany({ where: { schoolId: id }, orderBy: { startDate: "desc" } }),
    db.school.findUniqueOrThrow({ where: { id }, select: { id: true, name: true, acronym: true } }),
  ]);
  return (
    <div className="space-y-6">
      <Panel title="Nouvelle date clé" description="Astuce : l'icône « dupliquer » recrée une date pour l'année suivante en un clic.">
        <EventForm schoolId={id} schools={[school]} />
      </Panel>
      <EventTable events={events} showSchool={false} />
    </div>
  );
}
