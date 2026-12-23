import type { Metadata } from "next";
import { Simulator, type SimSchool } from "@/components/site/simulator";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Simulateur : quelles écoles avec ma note du bac ?",
  description: "Entre tes notes du bac (national, régional, contrôle continu) et compare-les aux seuils des écoles post-bac au Maroc.",
};

export default async function SimulatorPage() {
  const [filieres, seuils] = await Promise.all([
    db.filiere.findMany({ orderBy: { order: "asc" }, select: { code: true, name: true } }),
    db.seuil.findMany({
      where: { phase: "PRESELECTION", school: { published: true } },
      orderBy: { year: "asc" },
      select: {
        year: true,
        value: true,
        filiere: { select: { code: true } },
        school: {
          select: {
            id: true, name: true, acronym: true, slug: true, city: true, logo: true,
            weightNational: true, weightRegional: true, weightCC: true, formulaNote: true,
            category: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  // Dernier seuil connu par école et par filière.
  const map = new Map<string, SimSchool>();
  for (const s of seuils) {
    const sc = s.school;
    if (!map.has(sc.id)) {
      map.set(sc.id, {
        id: sc.id, name: sc.name, acronym: sc.acronym, slug: sc.slug, city: sc.city, logo: sc.logo,
        category: sc.category?.name ?? "Autre",
        weights: [sc.weightNational, sc.weightRegional, sc.weightCC],
        formulaNote: sc.formulaNote,
        seuils: {},
      });
    }
    map.get(sc.id)!.seuils[s.filiere.code] = { year: s.year, value: s.value };
  }

  const usedFilieres = new Set(seuils.map((s) => s.filiere.code));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader title="Simulateur">
        Entre tes notes : on les compare au dernier seuil de chaque école. Rien n&apos;est envoyé, tout reste sur ton téléphone.
      </PageHeader>
      <Simulator filieres={filieres.filter((f) => usedFilieres.has(f.code))} schools={[...map.values()]} />
    </div>
  );
}
