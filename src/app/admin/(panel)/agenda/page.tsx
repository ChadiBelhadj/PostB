import Link from "next/link";
import { AdminHeader, Panel } from "@/components/admin/admin-ui";
import { EventForm } from "@/components/admin/event-form";
import { EventTable } from "@/components/admin/event-table";
import { db } from "@/lib/db";
import { cn, todayISO } from "@/lib/utils";

export default async function AdminAgenda({ searchParams }: { searchParams: Promise<{ passes?: string }> }) {
  const { passes } = await searchParams;
  const today = todayISO();
  const past = passes === "1";
  const [events, schools] = await Promise.all([
    db.event.findMany({
      where: past
        ? { OR: [{ endDate: { lt: today } }, { endDate: null, startDate: { lt: today } }] }
        : { OR: [{ endDate: { gte: today } }, { endDate: null, startDate: { gte: today } }] },
      orderBy: { startDate: past ? "desc" : "asc" },
      include: { school: { select: { name: true, acronym: true } } },
      take: 300,
    }),
    db.school.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, acronym: true } }),
  ]);

  return (
    <>
      <AdminHeader title="Agenda" subtitle="Ouvertures d'inscriptions, concours, oraux et résultats." />
      <Panel title="Nouvelle date clé" className="mb-6" description="Une période d'inscription avec date de clôture déclenche automatiquement le badge « Inscriptions ouvertes » sur le site.">
        <EventForm schools={schools} />
      </Panel>
      <div className="mb-3 flex gap-2">
        <Link href="/admin/agenda" className={chip(!past)}>À venir & en cours</Link>
        <Link href="/admin/agenda?passes=1" className={chip(past)}>Passées</Link>
      </div>
      <EventTable events={events} />
      {past && <p className="mt-3 text-xs text-ink-3">Astuce : utilise « dupliquer » pour recréer les dates de l&apos;an dernier pour la nouvelle session.</p>}
    </>
  );
}

function chip(active: boolean) {
  return cn("rounded-full px-3 py-1 text-[13px] font-semibold", active ? "bg-ink text-bg" : "border border-line bg-surface text-ink-2 hover:text-ink");
}
