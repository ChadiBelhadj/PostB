import { db } from "@/lib/db";
import { schoolCardSelect } from "@/lib/queries";
import { todayISO } from "@/lib/utils";

// Données publiques pour la page « Mes écoles » (favoris stockés côté navigateur).
export async function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get("slugs") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[a-z0-9-]{1,80}$/.test(s))
    .slice(0, 50);
  if (!slugs.length) return Response.json({ schools: [], events: [], news: [] });

  const today = todayISO();
  const schools = await db.school.findMany({ where: { slug: { in: slugs }, published: true }, select: { ...schoolCardSelect, parentId: true } });
  const ids = [...new Set(schools.flatMap((s) => [s.id, s.parentId].filter(Boolean) as string[]))];

  const [events, news] = await Promise.all([
    db.event.findMany({
      where: { schoolId: { in: ids }, OR: [{ endDate: { gte: today } }, { endDate: null, startDate: { gte: today } }] },
      orderBy: { startDate: "asc" },
      include: { school: { select: { name: true, acronym: true, slug: true, logo: true } } },
      take: 30,
    }),
    db.news.findMany({
      where: { published: true, publishedAt: { lte: new Date() }, schools: { some: { id: { in: ids } } } },
      orderBy: { publishedAt: "desc" },
      select: { slug: true, title: true, excerpt: true, category: true, cover: true, publishedAt: true },
      take: 6,
    }),
  ]);

  return Response.json({ today, schools, events, news }, { headers: { "Cache-Control": "no-store" } });
}
