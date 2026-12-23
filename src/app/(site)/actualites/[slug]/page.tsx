/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { DocumentRow, List, NewsRow } from "@/components/site/lists";
import { ShareButton } from "@/components/site/share-button";
import { Markdown } from "@/components/markdown";
import { NEWS_CATEGORIES, labelOf } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDate, siteUrl } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const news = await db.news.findUnique({ where: { slug } });
  if (!news) return {};
  return {
    title: news.title,
    description: news.excerpt ?? undefined,
    alternates: { canonical: `/actualites/${news.slug}` },
    openGraph: {
      type: "article",
      title: news.title,
      description: news.excerpt ?? undefined,
      publishedTime: news.publishedAt.toISOString(),
      images: news.cover ? [`/media/${news.cover}`] : undefined,
    },
  };
}

export default async function NewsPage({ params }: Props) {
  const { slug } = await params;
  const news = await db.news.findUnique({
    where: { slug },
    include: {
      schools: { select: { id: true, name: true, acronym: true, slug: true } },
      documents: { where: { published: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!news || !news.published || news.publishedAt > new Date()) notFound();

  // Compteur de vues : reste visible dans l'admin uniquement.
  await db.news.update({ where: { id: news.id }, data: { views: { increment: 1 } } }).catch(() => {});

  const related = await db.news.findMany({
    where: {
      published: true,
      id: { not: news.id },
      publishedAt: { lte: new Date() },
      OR: [{ category: news.category }, { schools: { some: { id: { in: news.schools.map((s) => s.id) } } } }],
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: news.title,
    datePublished: news.publishedAt.toISOString(),
    dateModified: news.updatedAt.toISOString(),
    image: news.cover ? [siteUrl(`/media/${news.cover}`)] : undefined,
    mainEntityOfPage: siteUrl(`/actualites/${news.slug}`),
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Link href="/actualites" className="text-sm text-ink-3 hover:text-ink">← Actualités</Link>

      <article className="mt-6">
        <p className="text-sm text-ink-3">
          <time dateTime={news.publishedAt.toISOString()}>{formatDate(news.publishedAt)}</time> · {labelOf(NEWS_CATEGORIES, news.category)}
        </p>
        <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl" dir="auto">
          {news.title}
        </h1>
        {news.excerpt && (
          <p className="mt-3 text-lg text-ink-2" dir="auto">
            {news.excerpt}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {news.schools.length > 0 && (
            <span className="text-ink-3">
              {news.schools.map((s, i) => (
                <span key={s.id}>
                  {i > 0 && ", "}
                  <Link href={`/ecoles/${s.slug}`} className="font-medium text-primary hover:underline">{s.acronym ?? s.name}</Link>
                </span>
              ))}
            </span>
          )}
          <span className="ml-auto">
            <ShareButton title={news.title} />
          </span>
        </div>

        {news.cover && <img src={`/media/${news.cover}`} alt="" className="mt-6 w-full rounded-xl" />}

        <Markdown className="mt-6 text-[16px]">{news.content}</Markdown>

        {news.documents.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-3 font-semibold text-ink">Documents</h2>
            <List>
              {news.documents.map((d) => (
                <DocumentRow key={d.id} doc={d} />
              ))}
            </List>
          </section>
        )}

        {news.sourceUrl && (
          <a href={news.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
            Source officielle <ExternalLink className="size-3.5" />
          </a>
        )}
      </article>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-3 font-semibold text-ink">À lire aussi</h2>
          <List>
            {related.map((n) => (
              <NewsRow key={n.id} news={n} />
            ))}
          </List>
        </section>
      )}
    </div>
  );
}
