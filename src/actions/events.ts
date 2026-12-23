"use server";

import { z } from "zod";
import { refreshSite } from "@/lib/admin-helpers";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isoDate, optionalText, optionalUrl, parseForm, requiredText, type ActionState } from "@/lib/forms";

const eventSchema = z
  .object({
    title: requiredText("Le titre", 200),
    type: z.enum(["INSCRIPTION", "CONCOURS", "ORAL", "RESULTATS", "AUTRE"]),
    startDate: isoDate,
    endDate: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v : null))
      .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Date invalide."),
    link: optionalUrl,
    description: optionalText,
    schoolId: optionalText,
  })
  .refine((d) => !d.endDate || d.endDate >= d.startDate, { message: "La date de fin doit suivre la date de début.", path: ["endDate"] });

export async function saveEvent(id: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, state } = parseForm(eventSchema, formData);
  if (!data) return state;
  if (id) await db.event.update({ where: { id }, data });
  else await db.event.create({ data });
  refreshSite();
  return { ok: true, message: id ? "Date mise à jour." : "Date ajoutée." };
}

export async function deleteEvent(id: string) {
  await requireAdmin();
  await db.event.delete({ where: { id } }).catch(() => {});
  refreshSite();
}

/** Les calendriers se répètent d'une année sur l'autre : on duplique avec +1 an. */
export async function duplicateEventNextYear(id: string) {
  await requireAdmin();
  const e = await db.event.findUnique({ where: { id } });
  if (!e) return;
  const shift = (iso: string | null) => (iso ? `${Number(iso.slice(0, 4)) + 1}${iso.slice(4).replace("-02-29", "-02-28")}` : null);
  const title = e.title.replace(/\b(20\d{2})\b/g, (y) => String(Number(y) + 1));
  await db.event.create({
    data: {
      title,
      type: e.type,
      startDate: shift(e.startDate)!,
      endDate: shift(e.endDate),
      link: e.link,
      description: e.description,
      schoolId: e.schoolId,
    },
  });
  refreshSite();
}
