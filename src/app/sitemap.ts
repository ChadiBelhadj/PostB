import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [schools, news] = await Promise.all([
    db.school.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    db.news.findMany({ where: { published: true, publishedAt: { lte: new Date() } }, select: { slug: true, updatedAt: true } }),
  ]);
  const pages = ["", "/ecoles", "/actualites", "/agenda", "/seuils", "/concours", "/simulateur"].map((p) => ({
    url: siteUrl(p),
    changeFrequency: "daily" as const,
    priority: p === "" ? 1 : 0.8,
  }));
  return [
    ...pages,
    ...schools.map((s) => ({ url: siteUrl(`/ecoles/${s.slug}`), lastModified: s.updatedAt, priority: 0.7 })),
    ...news.map((n) => ({ url: siteUrl(`/actualites/${n.slug}`), lastModified: n.updatedAt, priority: 0.6 })),
  ];
}
