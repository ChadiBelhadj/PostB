import { db } from "@/lib/db";
import { addDaysISO, siteUrl } from "@/lib/utils";

// Fichier .ics pour ajouter une date clé à Google Agenda / Apple Calendar / Outlook.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await db.event.findUnique({ where: { id }, include: { school: { select: { name: true, slug: true } } } });
  if (!event) return new Response("Introuvable", { status: 404 });

  const compact = (iso: string) => iso.replace(/-/g, "");
  const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const url = event.school ? siteUrl(`/ecoles/${event.school.slug}`) : siteUrl("/agenda");
  const description = [event.description, event.link, url].filter(Boolean).join("\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Jpense//Agenda post-bac//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.id}@jpense`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(event.startDate)}`,
    `DTEND;VALUE=DATE:${compact(addDaysISO(event.endDate ?? event.startDate, 1))}`,
    `SUMMARY:${escape(event.title)}`,
    `DESCRIPTION:${escape(description)}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(event.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="echeance-${event.id}.ics"`,
    },
  });
}
