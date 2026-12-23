import "server-only";
import { revalidatePath } from "next/cache";
import { DOC_TYPES, labelOf } from "./constants";
import { db } from "./db";
import { searchText, slugify } from "./utils";

export async function uniqueSlug(model: "school" | "news", base: string, excludeId?: string) {
  const root = slugify(base);
  for (let i = 1; i < 500; i++) {
    const slug = i === 1 ? root : `${root}-${i}`;
    const existing =
      model === "school"
        ? await db.school.findUnique({ where: { slug }, select: { id: true } })
        : await db.news.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === excludeId) return slug;
  }
  return `${root}-${Date.now()}`;
}

export async function reindexSchool(id: string) {
  const s = await db.school.findUnique({
    where: { id },
    include: { category: { select: { name: true } }, parent: { select: { acronym: true, name: true } } },
  });
  if (!s) return;
  await db.school.update({
    where: { id },
    data: { searchText: searchText(s.name, s.acronym, s.city, s.summary, s.category?.name, s.parent?.acronym, s.parent?.name) },
  });
}

export async function reindexNews(id: string) {
  const n = await db.news.findUnique({ where: { id }, include: { schools: { select: { acronym: true, name: true } } } });
  if (!n) return;
  await db.news.update({
    where: { id },
    data: { searchText: searchText(n.title, n.excerpt, ...n.schools.flatMap((s) => [s.acronym, s.name])) },
  });
}

export async function reindexDocument(id: string) {
  const d = await db.document.findUnique({ where: { id }, include: { school: { select: { acronym: true, name: true } } } });
  if (!d) return;
  await db.document.update({
    where: { id },
    data: { searchText: searchText(d.title, d.subject, labelOf(DOC_TYPES, d.type), d.year?.toString(), d.school?.acronym, d.school?.name) },
  });
}

/** Les pages publiques sont dynamiques, mais on vide quand même le cache du routeur. */
export function refreshSite() {
  revalidatePath("/", "layout");
}
