"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { SchoolLogo } from "@/components/school-logo";
import { Field, Input, Select } from "@/components/ui";
import { cn, formatNote } from "@/lib/utils";

export type SimSchool = {
  id: string;
  name: string;
  acronym: string | null;
  slug: string;
  city: string | null;
  logo: string | null;
  category: string;
  weights: [number, number, number];
  formulaNote: string | null;
  seuils: Record<string, { year: number; value: number }>;
};

const STORAGE_KEY = "jp:simulateur";

function parseNote(v: string) {
  if (!v.trim()) return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n <= 20 ? n : NaN;
}

export function Simulator({ filieres, schools }: { filieres: { code: string; name: string }[]; schools: SimSchool[] }) {
  const [filiere, setFiliere] = useState("");
  const [national, setNational] = useState("");
  const [regional, setRegional] = useState("");
  const [cc, setCc] = useState("");

  // Restaure la dernière saisie (pratique sur mobile).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved.filiere) setFiliere(saved.filiere);
      if (saved.national) setNational(saved.national);
      if (saved.regional) setRegional(saved.regional);
      if (saved.cc) setCc(saved.cc);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ filiere, national, regional, cc }));
    } catch {}
  }, [filiere, national, regional, cc]);

  const n = parseNote(national);
  const r = parseNote(regional);
  const c = parseNote(cc);
  const invalid = [n, r, c].some((x) => Number.isNaN(x));
  const ready = !!filiere && n !== null && r !== null && !invalid;
  const moyenneBac = ready && c !== null ? 0.5 * n! + 0.25 * r! + 0.25 * c! : null;

  const results = useMemo(() => {
    if (!ready) return [];
    return schools
      .filter((s) => s.seuils[filiere])
      .map((s) => {
        const [wN, wR, wC] = s.weights;
        const needsCC = wC > 0;
        const total = wN + wR + wC || 100;
        const score = needsCC && c === null ? null : (wN * n! + wR * r! + wC * (c ?? 0)) / total;
        const seuil = s.seuils[filiere];
        return { school: s, score, seuil, margin: score === null ? null : score - seuil.value, needsCC };
      })
      .sort((a, b) => (b.margin ?? -99) - (a.margin ?? -99));
  }, [ready, schools, filiere, n, r, c]);

  const above = results.filter((x) => x.margin !== null && x.margin >= 0);
  const close = results.filter((x) => x.margin !== null && x.margin < 0 && x.margin >= -0.5);
  const below = results.filter((x) => x.margin !== null && x.margin < -0.5);
  const missing = results.filter((x) => x.margin === null);

  function reset() {
    setFiliere("");
    setNational("");
    setRegional("");
    setCc("");
  }

  return (
    <div>
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <Field label="Filière de bac" htmlFor="sim-filiere">
            <Select id="sim-filiere" value={filiere} onChange={(e) => setFiliere(e.target.value)}>
              <option value="">Choisir…</option>
              {filieres.map((f) => (
                <option key={f.code} value={f.code}>{f.code} · {f.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Examen national" htmlFor="sim-nat">
            <Input id="sim-nat" inputMode="decimal" placeholder="ex. 15,40" value={national} onChange={(e) => setNational(e.target.value)} />
          </Field>
          <Field label="Examen régional" htmlFor="sim-reg">
            <Input id="sim-reg" inputMode="decimal" placeholder="ex. 16,20" value={regional} onChange={(e) => setRegional(e.target.value)} />
          </Field>
          <Field label="Contrôle continu" htmlFor="sim-cc">
            <Input id="sim-cc" inputMode="decimal" placeholder="optionnel" value={cc} onChange={(e) => setCc(e.target.value)} />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {invalid ? (
            <span className="font-medium text-danger">Les notes doivent être comprises entre 0 et 20.</span>
          ) : moyenneBac !== null ? (
            <span className="text-ink-2">
              Moyenne générale du bac : <strong className="text-ink tabular">{formatNote(moyenneBac)}</strong>
            </span>
          ) : null}
          {(filiere || national || regional || cc) && (
            <button onClick={reset} className="ml-auto inline-flex items-center gap-1.5 text-ink-3 hover:text-ink">
              <RotateCcw className="size-3.5" /> Effacer
            </button>
          )}
        </div>
      </div>

      <div className="mt-8">
        {!ready ? (
          <p className="text-center text-sm text-ink-3">Choisis ta filière et entre tes notes : les résultats s&apos;affichent ici.</p>
        ) : results.length === 0 ? (
          <p className="text-center text-sm text-ink-3">Aucun seuil enregistré pour cette filière pour le moment.</p>
        ) : (
          <>
            <Group title="Au-dessus du seuil" items={above} />
            <Group title="Juste en dessous (moins de 0,5 point)" items={close} />
            <Group title="En dessous du seuil" items={below} />
            <Group title="Contrôle continu requis pour le calcul" items={missing} />
          </>
        )}
        <p className="mt-6 text-xs text-ink-3">
          Simulation indicative basée sur les seuils des années passées. Les seuils varient selon le nombre de candidats et de places.
        </p>
      </div>
    </div>
  );
}

type Result = { school: SimSchool; score: number | null; seuil: { year: number; value: number }; margin: number | null; needsCC: boolean };

function Group({ title, items }: { title: string; items: Result[] }) {
  if (!items.length) return null;
  return (
    <section className="mb-6">
      <h2 className="mb-2 text-sm font-semibold text-ink">
        {title} <span className="font-normal text-ink-3">({items.length})</span>
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {items.map(({ school, score, seuil, margin }) => (
          <li key={school.id}>
            <Link href={`/ecoles/${school.slug}#seuils`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60">
              <SchoolLogo name={school.name} acronym={school.acronym} logo={school.logo} size="sm" plain />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{school.name}</span>
                <span className="block text-xs text-ink-3">
                  Seuil {seuil.year} : {formatNote(seuil.value)}
                  {score !== null && <> · Ta note : {formatNote(score)}</>}
                </span>
              </span>
              {margin !== null ? (
                <span className={cn("text-sm font-semibold tabular", margin >= 0 ? "text-success" : margin >= -0.5 ? "text-accent" : "text-ink-3")}>
                  {margin >= 0 ? "+" : ""}
                  {formatNote(margin)}
                </span>
              ) : (
                <span className="text-xs text-ink-3">CC ?</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
