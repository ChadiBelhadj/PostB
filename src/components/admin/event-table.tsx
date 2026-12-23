import Link from "next/link";
import { CopyPlus, Pencil, Trash2 } from "lucide-react";
import { deleteEvent, duplicateEventNextYear } from "@/actions/events";
import { ConfirmAction, InstantAction } from "./form-parts";
import { Table, td, th } from "./admin-ui";
import { Badge } from "@/components/ui";
import { EVENT_TYPES, EVENT_TYPE_TONE, labelOf } from "@/lib/constants";
import { eventStatus } from "@/lib/events";
import { cn, formatDay, todayISO } from "@/lib/utils";

type Row = {
  id: string;
  title: string;
  type: string;
  startDate: string;
  endDate: string | null;
  school?: { name: string; acronym: string | null } | null;
};

export function EventTable({ events, showSchool = true }: { events: Row[]; showSchool?: boolean }) {
  const today = todayISO();
  if (!events.length) return <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-ink-3">Aucune date.</p>;
  return (
    <Table>
      <thead className="border-b border-line bg-surface-2">
        <tr>
          <th className={th}>Date</th>
          <th className={th}>Titre</th>
          {showSchool && <th className={cn(th, "hidden md:table-cell")}>École</th>}
          <th className={th}>Statut</th>
          <th className={th} />
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {events.map((e) => {
          const status = eventStatus(e, today);
          return (
            <tr key={e.id} className={cn(status.state === "past" && "opacity-60")}>
              <td className={cn(td, "whitespace-nowrap text-xs font-semibold text-ink-2 tabular")}>
                {formatDay(e.startDate, { day: "2-digit", month: "short", year: "numeric" })}
                {e.endDate && e.endDate !== e.startDate && (
                  <span className="block font-normal text-ink-3">→ {formatDay(e.endDate, { day: "2-digit", month: "short", year: "numeric" })}</span>
                )}
              </td>
              <td className={td}>
                <span className="block font-semibold text-ink">{e.title}</span>
                <Badge tone={EVENT_TYPE_TONE[e.type]} className="mt-1">{labelOf(EVENT_TYPES, e.type)}</Badge>
              </td>
              {showSchool && <td className={cn(td, "hidden text-ink-2 md:table-cell")}>{e.school ? (e.school.acronym ?? e.school.name) : "Général"}</td>}
              <td className={cn(td, "whitespace-nowrap text-xs font-semibold", status.state === "open" ? "text-success" : status.urgent ? "text-accent" : "text-ink-3")}>
                {status.label}
              </td>
              <td className={cn(td, "whitespace-nowrap text-right")}>
                <div className="flex justify-end gap-1">
                  <InstantAction action={duplicateEventNextYear.bind(null, e.id)} className="rounded-lg p-2 text-ink-3 hover:bg-surface-2 hover:text-ink" title="Dupliquer pour l'année suivante">
                    <CopyPlus className="size-4" />
                  </InstantAction>
                  <Link href={`/admin/agenda/${e.id}`} className="rounded-lg p-2 text-ink-3 hover:bg-surface-2 hover:text-ink" title="Modifier">
                    <Pencil className="size-4" />
                  </Link>
                  <ConfirmAction action={deleteEvent.bind(null, e.id)} message={`Supprimer « ${e.title} » ?`} className="rounded-lg p-2 text-ink-3 hover:bg-danger-soft hover:text-danger">
                    <Trash2 className="size-4" />
                  </ConfirmAction>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
