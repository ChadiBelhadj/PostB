"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { refreshSite, reindexSchool } from "@/lib/admin-helpers";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { optionalText, parseForm, requiredText, type ActionState } from "@/lib/forms";
import { DEFAULT_SETTINGS, type SettingKey } from "@/lib/settings";
import { deleteUpload } from "@/lib/storage";
import { slugify } from "@/lib/utils";

export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const keys = Object.keys(DEFAULT_SETTINGS) as SettingKey[];
  for (const key of keys) {
    let value = key === "bannerEnabled" ? (formData.get(key) === "on" ? "true" : "false") : String(formData.get(key) ?? "").trim();
    if (key === "siteName" && !value) value = DEFAULT_SETTINGS.siteName;
    if (key.endsWith("Url") && value && !/^https?:\/\//.test(value)) {
      return { error: "Les liens doivent commencer par https://", fieldErrors: { [key]: "Lien invalide." } };
    }
    await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  refreshSite();
  return { ok: true, message: "Paramètres enregistrés." };
}

// ---------- Filières ----------

const filiereSchema = z.object({
  code: requiredText("Le code", 12).transform((v) => v.toUpperCase().replace(/\s+/g, "")),
  name: requiredText("Le nom", 120),
  order: z.coerce.number().int().default(0),
});

export async function saveFiliere(id: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, state } = parseForm(filiereSchema, formData);
  if (!data) return state;
  const clash = await db.filiere.findUnique({ where: { code: data.code } });
  if (clash && clash.id !== id) return { error: `Le code ${data.code} existe déjà.`, fieldErrors: { code: "Déjà utilisé." } };
  if (id) await db.filiere.update({ where: { id }, data });
  else await db.filiere.create({ data });
  revalidatePath("/admin/parametres");
  refreshSite();
  return { ok: true, message: "Filière enregistrée." };
}

export async function deleteFiliere(id: string) {
  await requireAdmin();
  // Supprime aussi les seuils liés (cascade) : on bloque si des seuils existent.
  const used = await db.seuil.count({ where: { filiereId: id } });
  if (used > 0) return;
  await db.filiere.delete({ where: { id } });
  revalidatePath("/admin/parametres");
}

// ---------- Catégories ----------

const categorySchema = z.object({
  name: requiredText("Le nom", 80),
  slug: optionalText,
  icon: z.string().default("graduation-cap"),
  description: optionalText,
  order: z.coerce.number().int().default(0),
});

export async function saveCategory(id: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, state } = parseForm(categorySchema, formData);
  if (!data) return state;
  const slug = slugify(data.slug || data.name);
  const clash = await db.category.findUnique({ where: { slug } });
  if (clash && clash.id !== id) return { error: "Ce slug existe déjà.", fieldErrors: { slug: "Déjà utilisé." } };
  const payload = { ...data, slug };
  if (id) {
    await db.category.update({ where: { id }, data: payload });
    const schools = await db.school.findMany({ where: { categoryId: id }, select: { id: true } });
    for (const s of schools) await reindexSchool(s.id);
  } else {
    await db.category.create({ data: payload });
  }
  revalidatePath("/admin/parametres");
  refreshSite();
  return { ok: true, message: "Domaine enregistré." };
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  await db.category.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/parametres");
  refreshSite();
}

// ---------- Contenu de démonstration ----------

export async function deleteDemoContent() {
  await requireAdmin();
  const row = await db.setting.findUnique({ where: { key: "demoContent" } });
  if (!row) return;
  const ids = JSON.parse(row.value) as Record<"schools" | "news" | "events" | "documents", string[]>;

  const docs = await db.document.findMany({ where: { id: { in: ids.documents ?? [] } }, select: { id: true, fileKey: true } });
  await db.document.deleteMany({ where: { id: { in: docs.map((d) => d.id) } } });
  for (const d of docs) await deleteUpload(d.fileKey);
  await db.event.deleteMany({ where: { id: { in: ids.events ?? [] } } });
  await db.news.deleteMany({ where: { id: { in: ids.news ?? [] } } });
  // Enfants d'abord (réseaux), puis parents ; les seuils partent en cascade.
  await db.school.deleteMany({ where: { id: { in: ids.schools ?? [] }, parentId: { not: null } } });
  await db.school.deleteMany({ where: { id: { in: ids.schools ?? [] } } });
  await db.setting.delete({ where: { key: "demoContent" } });
  await db.setting.updateMany({ where: { key: "bannerEnabled" }, data: { value: "false" } });
  refreshSite();
}
