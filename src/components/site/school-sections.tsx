import { SEUIL_PHASES, labelOf } from "@/lib/constants";
import { cn, formatNote } from "@/lib/utils";

// ---------- Tableau des seuils (filières × années) ----------

export type SeuilData = {
  year: number;
  value: number;
  phase: string;
  note?: string | null;
  filiere: { code: string; name: string; order: number };
};

export function SeuilsTable({ seuils, maxYears = 4 }: { seuils: SeuilData[]; maxYears?: number }) {
  const phases = SEUIL_PHASES.map((p) => p.value).filter((p) => seuils.some((s) => s.phase === p));

  return (
    <div className="space-y-6">
      {phases.map((phase) => {
        const rows = seuils.filter((s) => s.phase === phase);
        const years = [...new Set(rows.map((s) => s.year))].sort((a, b) => a - b).slice(-maxYears);
        const filieres = [...new Map(rows.map((s) => [s.filiere.code, s.filiere])).values()].sort((a, b) => a.order - b.order);
        const get = (code: string, year: number) => rows.find((s) => s.filiere.code === code && s.year === year);
        const notes = rows.filter((s) => s.note && years.includes(s.year));

        return (
          <div key={phase}>
            {phases.length > 1 && <h3 className="mb-2 text-sm font-semibold text-ink">{labelOf(SEUIL_PHASES, phase)}</h3>}
            <div className="overflow-x-auto rounded-xl border border-line bg-surface">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-3">
                    <th className="px-4 py-2.5 font-medium">Filière</th>
                    {years.map((y) => (
                      <th key={y} className="px-3 py-2.5 text-right font-medium tabular">{y}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filieres.map((f) => (
                    <tr key={f.code}>
                      <td className="px-4 py-2.5 font-medium text-ink" title={f.name}>{f.code}</td>
                      {years.map((y, i) => {
                        const s = get(f.code, y);
                        return (
                          <td key={y} className={cn("px-3 py-2.5 text-right tabular", i === years.length - 1 ? "font-semibold text-ink" : "text-ink-2")}>
                            {s ? formatNote(s.value) : <span className="text-ink-3">—</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {notes.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-xs text-ink-3">
                {notes.map((s, i) => (
                  <li key={i}>{s.filiere.code} {s.year} : {s.note}</li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Écart d'une année sur l'autre, en texte simple. */
export function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-ink-3">—</span>;
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) return <span className="text-xs text-ink-3">=</span>;
  return (
    <span className="text-xs text-ink-3 tabular">
      {rounded > 0 ? "+" : ""}
      {formatNote(rounded)}
    </span>
  );
}

// ---------- Anciens concours (sujets + corrigés) ----------

export type ConcoursDoc = {
  id: string;
  type: string;
  year: number | null;
  subject: string | null;
  title: string;
};

export function ConcoursList({ docs }: { docs: ConcoursDoc[] }) {
  const byYear = new Map<number, Map<string, { epreuve?: ConcoursDoc; corrige?: ConcoursDoc }>>();
  for (const d of docs) {
    const year = d.year ?? 0;
    const subject = d.subject || d.title;
    if (!byYear.has(year)) byYear.set(year, new Map());
    const subjects = byYear.get(year)!;
    const entry = subjects.get(subject) ?? {};
    if (d.type === "CORRIGE") entry.corrige ??= d;
    else entry.epreuve ??= d;
    subjects.set(subject, entry);
  }
  const years = [...byYear.keys()].sort((a, b) => b - a);

  return (
    <div className="space-y-5">
      {years.map((year) => (
        <div key={year}>
          <h3 className="mb-2 text-sm font-semibold text-ink tabular">{year || "Année non précisée"}</h3>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {[...byYear.get(year)!.entries()].map(([subject, { epreuve, corrige }]) => (
              <li key={subject} className="flex items-center gap-4 px-4 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate text-ink">{subject}</span>
                {epreuve && (
                  <a href={`/telecharger/${epreuve.id}`} target="_blank" rel="noopener" className="font-medium text-primary hover:underline">
                    Sujet
                  </a>
                )}
                {corrige ? (
                  <a href={`/telecharger/${corrige.id}`} target="_blank" rel="noopener" className="font-medium text-primary hover:underline">
                    Corrigé
                  </a>
                ) : (
                  <span className="text-ink-3" title="Corrigé non disponible">Corrigé —</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
