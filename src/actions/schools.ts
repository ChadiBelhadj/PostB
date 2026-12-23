"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { refreshSite, reindexSchool, uniqueSlug } from "@/lib/admin-helpers";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkbox, optionalInt, optionalText, optionalUrl, parseForm, requiredText, stringList, type ActionState } from "@/lib/forms";
import { deleteUpload } from "@/lib/storage";
import { slugify } from "@/lib/utils";

const weight = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? Number(v) : 0))
  .refine((v) => Number.isInteger(v) && v >= 0 && v <= 100, "Entre 0 et 100.");

const schoolSchema = z
  .object({
    name: requiredText("Le nom"),
    slug: optionalText,
    acronym: optionalText,
    sector: z.enum(["PUBLIC", "PRIVE", "SEMI_PUBLIC", "MILITAIRE"]),
    accessMode: z.enum(["CONCOURS", "DOSSIER", "OUVERT"]),
    city: optionalText,
    categoryId: optionalText,
    parentId: optionalText,
    logo: optionalText,
    website: optionalUrl,
    inscriptionUrl: optionalUrl,
    summary: optionalText.refine((v) => !v || v.length <= 400, "400 caractères maximum."),
    description: optionalText,
    conditions: optionalText,
    procedure: optionalText,
    diploma: optionalText,
    duration: optionalText,
    fees: optionalText,
    places: optionalInt,
    phone: optionalText,
    email: optionalText,
    address: optionalText,
    weightNational: weight,
    weightRegional: weight,
    weightCC: weight,
    formulaNote: optionalText,
    published: checkbox,
    featured: checkbox,
    filiereIds: stringList,
  })
  .refine((d) => d.weightNational + d.weightRegional + d.weightCC === 100, {
    message: "La somme des pondérations doit faire 100 %.",
    path: ["weightNational"],
  });

export async function saveSchool(id: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, state } = parseForm(schoolSchema, formData);
  if (!data) return state;
  if (id && data.parentId === id) return { error: "Une école ne peut pas être son propre réseau.", fieldErrors: { parentId: "Choix invalide." } };

  const { filiereIds, slug: rawSlug, ...fields } = data;
  const slug = await uniqueSlug("school", rawSlug ? slugify(rawSlug) : data.name, id ?? undefined);
  const filieres = filiereIds.map((fid) => ({ id: fid }));

  let schoolId = id;
  if (id) {
    const before = await db.school.findUnique({ where: { id }, select: { logo: true } });
    await db.school.update({ where: { id }, data: { ...fields, slug, filieres: { set: filieres } } });
    if (before?.logo && before.logo !== fields.logo) await deleteUpload(before.logo);
  } else {
    const created = await db.school.create({ data: { ...fields, slug, filieres: { connect: filieres } } });
    schoolId = created.id;
  }
  await reindexSchool(schoolId!);
  refreshSite();
  if (!id) redirect(`/admin/ecoles/${schoolId}?created=1`);
  return { ok: true, message: "École enregistrée." };
}

export async function deleteSchool(id: string) {
  await requireAdmin();
  const school = await db.school.findUnique({ where: { id }, include: { documents: { select: { id: true } } } });
  if (!school) return;
  await deleteUpload(school.logo);
  // Les documents sont conservés (détachés de l'école) pour éviter toute perte accidentelle.
  await db.school.delete({ where: { id } });
  refreshSite();
  redirect("/admin/ecoles?deleted=1");
}

/** Enregistre la grille de seuils (filières × années) d'une école pour une phase. */
export async function saveSeuils(schoolId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const phase = String(formData.get("phase") ?? "PRESELECTION");
  if (!["PRESELECTION", "ADMISSION", "ATTENTE"].includes(phase)) return { error: "Phase invalide." };

  const existing = await db.seuil.findMany({ where: { schoolId, phase } });
  const ops = [];
  const errors: string[] = [];

  for (const [key, raw] of formData.entries()) {
    const match = /^v_([^_]+)_(\d{4})$/.exec(key);
    if (!match || typeof raw !== "string") continue;
    const [, filiereId, yearStr] = match;
    const year = Number(yearStr);
    const text = raw.trim().replace(",", ".");
    const current = existing.find((s) => s.filiereId === filiereId && s.year === year);
    const noteKey = `n_${filiereId}_${year}`;
    const note = formData.has(noteKey) ? String(formData.get(noteKey) ?? "").trim() || null : (current?.note ?? null);

    if (!text) {
      if (current) ops.push(db.seuil.delete({ where: { id: current.id } }));
      continue;
    }
    const value = Number(text);
    if (!Number.isFinite(value) || value < 0 || value > 20) {
      errors.push(`${raw} (${year})`);
      continue;
    }
    const rounded = Math.round(value * 100) / 100;
    if (current) {
      if (current.value !== rounded || (current.note ?? null) !== note) {
        ops.push(db.seuil.update({ where: { id: current.id }, data: { value: rounded, note } }));
      }
    } else {
      ops.push(db.seuil.create({ data: { schoolId, filiereId, year, phase, value: rounded, note } }));
    }
  }

  if (errors.length) return { error: `Valeurs invalides (0 à 20) : ${errors.join(", ")}` };
  await db.$transaction(ops);
  refreshSite();
  return { ok: true, message: ops.length ? `${ops.length} seuil(s) mis à jour.` : "Aucun changement." };
}
