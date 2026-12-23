"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { refreshSite, reindexNews, uniqueSlug } from "@/lib/admin-helpers";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkbox, optionalText, optionalUrl, parseForm, requiredText, stringList, type ActionState } from "@/lib/forms";
import { deleteUpload } from "@/lib/storage";
import { slugify } from "@/lib/utils";

const newsSchema = z.object({
  title: requiredText("Le titre", 200),
  slug: optionalText,
  category: z.enum(["INSCRIPTIONS", "RESULTATS", "CONCOURS", "BOURSES", "ORIENTATION", "ACTUALITE"]),
  excerpt: optionalText.refine((v) => !v || v.length <= 400, "400 caractères maximum."),
  content: z.string().optional().transform((v) => v ?? ""),
  cover: optionalText,
  sourceUrl: optionalUrl,
  pinned: checkbox,
  published: checkbox,
  publishedAt: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : new Date()))
    .refine((d) => !Number.isNaN(d.getTime()), "Date invalide."),
  schoolIds: stringList,
});

export async function saveNews(id: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, state } = parseForm(newsSchema, formData);
  if (!data) return state;

  const { schoolIds, slug: rawSlug, ...fields } = data;
  const slug = await uniqueSlug("news", rawSlug ? slugify(rawSlug) : data.title, id ?? undefined);
  const schools = schoolIds.map((sid) => ({ id: sid }));

  let newsId = id;
  if (id) {
    const before = await db.news.findUnique({ where: { id }, select: { cover: true } });
    await db.news.update({ where: { id }, data: { ...fields, slug, schools: { set: schools } } });
    if (before?.cover && before.cover !== fields.cover) await deleteUpload(before.cover);
  } else {
    const created = await db.news.create({ data: { ...fields, slug, schools: { connect: schools } } });
    newsId = created.id;
  }
  await reindexNews(newsId!);
  refreshSite();
  if (!id) redirect(`/admin/actualites/${newsId}?created=1`);
  return { ok: true, message: fields.published ? "Actualité publiée." : "Brouillon enregistré." };
}

export async function deleteNews(id: string) {
  await requireAdmin();
  const news = await db.news.findUnique({ where: { id } });
  if (!news) return;
  await deleteUpload(news.cover);
  await db.news.delete({ where: { id } });
  refreshSite();
  redirect("/admin/actualites?deleted=1");
}

export async function toggleNewsPin(id: string) {
  await requireAdmin();
  const news = await db.news.findUnique({ where: { id }, select: { pinned: true } });
  if (!news) return;
  await db.news.update({ where: { id }, data: { pinned: !news.pinned } });
  refreshSite();
}
