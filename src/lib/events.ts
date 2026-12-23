import { daysBetween } from "./utils";

export type EventLike = { type: string; startDate: string; endDate: string | null };

export type EventStatus = {
  state: "open" | "upcoming" | "past";
  label: string;
  /** Moins de 3 jours avant la clôture / l'échéance */
  urgent: boolean;
};

export function eventStatus(e: EventLike, today: string): EventStatus {
  const end = e.endDate ?? e.startDate;
  const toStart = daysBetween(today, e.startDate);
  const toEnd = daysBetween(today, end);
  const isPeriod = !!e.endDate && e.endDate !== e.startDate;

  if (toEnd < 0) {
    return { state: "past", label: e.type === "INSCRIPTION" ? "Clôturé" : "Passé", urgent: false };
  }
  if (toStart <= 0) {
    if (!isPeriod) return { state: "open", label: "Aujourd'hui", urgent: true };
    const verb = e.type === "INSCRIPTION" ? "Clôture" : "Fin";
    const label = toEnd === 0 ? `${verb} aujourd'hui` : toEnd === 1 ? `${verb} demain` : `${verb} dans ${toEnd} j`;
    return { state: "open", label, urgent: toEnd <= 3 };
  }
  const prefix = e.type === "INSCRIPTION" ? "Ouvre" : "";
  const when = toStart === 1 ? "demain" : `dans ${toStart} j`;
  return { state: "upcoming", label: prefix ? `${prefix} ${when}` : when.charAt(0).toUpperCase() + when.slice(1), urgent: toStart <= 3 };
}
