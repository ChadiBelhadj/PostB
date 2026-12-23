import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/** Minuscule, sans accents ni ponctuation — pour la recherche et les slugs. */
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9؀-ۿ]+/g, " ")
    .trim();
}

export function slugify(text: string) {
  return normalize(text).replace(/[؀-ۿ]+/g, "").trim().replace(/\s+/g, "-").slice(0, 80) || "item";
}

export function searchText(...parts: (string | null | undefined)[]) {
  return normalize(parts.filter(Boolean).join(" "));
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;
}

export function formatNote(value: number) {
  return value.toFixed(2).replace(".", ",");
}

// ---------- Dates ----------
// Les dates clés sont stockées en "AAAA-MM-JJ" et interprétées à l'heure du Maroc.

const TZ = "Africa/Casablanca";

export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDaysISO(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(fromISO: string, toISO: string) {
  const a = Date.parse(`${fromISO}T00:00:00Z`);
  const b = Date.parse(`${toISO}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function formatDay(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("fr-FR", { ...opts, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

export function formatDate(date: Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  return new Intl.DateTimeFormat("fr-FR", { ...opts, timeZone: TZ }).format(date);
}

export function relativeDays(days: number) {
  if (days === 0) return "aujourd'hui";
  if (days === 1) return "demain";
  if (days === -1) return "hier";
  if (days > 0) return `dans ${days} jours`;
  return `il y a ${-days} jours`;
}

/** Dernière session de concours terminée (les concours post-bac ont lieu en juillet). */
export function lastConcoursYear() {
  const [y, m] = todayISO().split("-").map(Number);
  return m >= 7 ? y : y - 1;
}

export function siteUrl(path = "") {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${base}${path}`;
}
