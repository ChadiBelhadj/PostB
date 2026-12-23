import { notFound } from "next/navigation";
import { AdminHeader, Panel } from "@/components/admin/admin-ui";
import { EventForm } from "@/components/admin/event-form";
import { db } from "@/lib/db";

export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [event, schools] = await Promise.all([
    db.event.findUnique({ where: { id } }),
    db.school.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, acronym: true } }),
  ]);
  if (!event) notFound();
  return (
    <>
      <AdminHeader title="Modifier la date" back={{ href: event.schoolId ? `/admin/ecoles/${event.schoolId}?tab=dates` : "/admin/agenda", label: "Retour" }} />
      <Panel>
        <EventForm event={event} schools={schools} />
      </Panel>
    </>
  );
}
