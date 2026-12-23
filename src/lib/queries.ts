import "server-only";
import { db } from "./db";
import { todayISO } from "./utils";

export const schoolCardSelect = {
  id: true,
  slug: true,
  name: true,
  acronym: true,
  city: true,
  logo: true,
  sector: true,
  accessMode: true,
  summary: true,
  category: { select: { name: true, slug: true, icon: true } },
  parent: { select: { acronym: true, name: true, slug: true } },
} as const;

const eventSchoolSelect = { select: { name: true, acronym: true, slug: true, logo: true } } as const;

/** Inscriptions ouvertes aujourd'hui. */
export function getOpenInscriptions(limit = 12) {
  const today = todayISO();
  return db.event.findMany({
    where: { type: "INSCRIPTION", startDate: { lte: today }, endDate: { gte: today } },
    orderBy: { endDate: "asc" },
    include: { school: eventSchoolSelect },
    take: limit,
  });
}

/** Échéances à venir (hors inscriptions déjà ouvertes). */
export function getUpcomingEvents(limit = 8) {
  const today = todayISO();
  return db.event.findMany({
    where: { startDate: { gt: today } },
    orderBy: { startDate: "asc" },
    include: { school: eventSchoolSelect },
    take: limit,
  });
}

/** Ensemble des écoles dont les inscriptions sont ouvertes (inclut les écoles d'un réseau ouvert). */
export async function getOpenSchoolIds() {
  const today = todayISO();
  const events = await db.event.findMany({
    where: { type: "INSCRIPTION", startDate: { lte: today }, endDate: { gte: today }, schoolId: { not: null } },
    select: { schoolId: true, school: { select: { children: { select: { id: true } } } } },
  });
  const ids = new Set<string>();
  for (const e of events) {
    if (e.schoolId) ids.add(e.schoolId);
    e.school?.children.forEach((c) => ids.add(c.id));
  }
  return ids;
}

export async function getStats() {
  const [schools, documents, seuils, news] = await Promise.all([
    db.school.count({ where: { published: true } }),
    db.document.count({ where: { published: true } }),
    db.seuil.count(),
    db.news.count({ where: { published: true } }),
  ]);
  return { schools, documents, seuils, news };
}
