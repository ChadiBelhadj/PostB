"use server";

import { z } from "zod";
import { refreshSite, reindexDocument } from "@/lib/admin-helpers";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkbox, optionalText, parseForm, requiredText, type ActionState } from "@/lib/forms";
import { deleteUpload } from "@/lib/storage";

const documentSchema = z.object({
  title: requiredText("Le titre", 200),
  type: z.enum(["EPREUVE", "CORRIGE", "LISTE_PRESELECTION", "LISTE_ADMIS", "LISTE_ATTENTE", "AVIS", "BROCHURE", "AUTRE"]),
  year: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? Number(v) : null))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 1990 && v <= 2100), "Année invalide."),
  subject: optionalText,
  description: optionalText,
  schoolId: optionalText,
  newsId: optionalText,
  published: checkbox,
});

export async function updateDocument(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, state } = parseForm(documentSchema, formData);
  if (!data) return state;
  await db.document.update({ where: { id }, data });
  await reindexDocument(id);
  refreshSite();
  return { ok: true, message: "Document mis à jour." };
}

export async function deleteDocument(id: string) {
  await requireAdmin();
  const doc = await db.document.findUnique({ where: { id } });
  if (!doc) return;
  await db.document.delete({ where: { id } });
  await deleteUpload(doc.fileKey);
  refreshSite();
}

export async function toggleDocumentPublished(id: string) {
  await requireAdmin();
  const doc = await db.document.findUnique({ where: { id }, select: { published: true } });
  if (!doc) return;
  await db.document.update({ where: { id }, data: { published: !doc.published } });
  refreshSite();
}
