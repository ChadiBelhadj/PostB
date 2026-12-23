"use client";

import { useMemo, useState, type ClipboardEvent } from "react";
import { Plus } from "lucide-react";
import { saveSeuils } from "@/actions/schools";
import { FormMessage, SubmitButton, useActionForm } from "./form-parts";
import { Input, Select } from "@/components/ui";
import { SEUIL_PHASES } from "@/lib/constants";
import { cn } from "@/lib/utils";

type Seuil = { filiereId: string; year: number; value: number; phase: string };
type Filiere = { id: string; code: string; name: string };

export function SeuilsEditor({
  schoolId,
  filieres,
  eligibleIds,
  seuils,
  defaultYear,
}: {
  schoolId: string;
  filieres: Filiere[];
  eligibleIds: string[];
  seuils: Seuil[];
  defaultYear: number;
}) {
  const { state, onSubmit, pending } = useActionForm(saveSeuils.bind(null, schoolId));
  const [phase, setPhase] = useState("PRESELECTION");
  const [extraYears, setExtraYears] = useState<number[]>([]);
  const [showAll, setShowAll] = useState(eligibleIds.length === 0);

  const phaseSeuils = seuils.filter((s) => s.phase === phase);
  const years = useMemo(() => {
    const set = new Set([...phaseSeuils.map((s) => s.year), defaultYear, ...extraYears]);
    return [...set].sort((a, b) => a - b).slice(-6);
  }, [phaseSeuils, defaultYear, extraYears]);

  const rows = filieres.filter((f) => showAll || eligibleIds.includes(f.id) || phaseSeuils.some((s) => s.filiereId === f.id));
  const get = (fid: string, y: number) => phaseSeuils.find((s) => s.filiereId === fid && s.year === y)?.value;

  // Coller une colonne / un tableau copié depuis Excel ou un PDF : remplit les cellules suivantes.
  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text");
    if (!/[\t\n]/.test(text.trim())) return;
    e.preventDefault();
    const row = Number(e.currentTarget.dataset.row);
    const col = Number(e.currentTarget.dataset.col);
    const form = e.currentTarget.form!;
    text
      .trim()
      .split(/\r?\n/)
      .forEach((line, i) =>
        line.split("\t").forEach((cell, j) => {
          const target = form.querySelector<HTMLInputElement>(`input[data-row="${row + i}"][data-col="${col + j}"]`);
          if (target) target.value = cell.trim();
        }),
      );
  }

  function addYear() {
    const y = Number(prompt("Année à ajouter (ex. 2027)", String(Math.max(...years) + 1)));
    if (Number.isInteger(y) && y > 1990 && y < 2100) setExtraYears((v) => [...v, y]);
  }

  return (
    <form onSubmit={onSubmit} key={phase}>
      <input type="hidden" name="phase" value={phase} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="w-60">
          <Select value={phase} onChange={(e) => setPhase(e.target.value)} aria-label="Type de seuil">
            {SEUIL_PHASES.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </Select>
        </div>
        <button type="button" onClick={addYear} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold text-ink hover:bg-surface-2">
          <Plus className="size-4" /> Année
        </button>
        <label className="ml-auto flex items-center gap-2 text-sm text-ink-2">
          <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="accent-[var(--primary)]" />
          Afficher toutes les filières
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-2 text-xs text-ink-3">
              <th className="px-3 py-2.5 text-left font-semibold">Filière</th>
              {years.map((y) => (
                <th key={y} className={cn("px-2 py-2.5 text-center font-semibold tabular", y === defaultYear && "text-primary")}>{y}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((f, r) => (
              <tr key={f.id}>
                <td className="whitespace-nowrap px-3 py-1.5">
                  <span className="font-semibold text-ink">{f.code}</span>
                  <span className="ml-2 hidden text-xs text-ink-3 xl:inline">{f.name}</span>
                </td>
                {years.map((y, c) => {
                  const v = get(f.id, y);
                  return (
                    <td key={y} className="px-1.5 py-1.5">
                      <Input
                        name={`v_${f.id}_${y}`}
                        defaultValue={v !== undefined ? String(v).replace(".", ",") : ""}
                        inputMode="decimal"
                        placeholder="—"
                        data-row={r}
                        data-col={c}
                        onPaste={onPaste}
                        className="h-9 min-w-[76px] text-center tabular"
                        aria-label={`${f.code} ${y}`}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-3">
        Laisse une case vide pour supprimer une valeur. Astuce : copie une colonne depuis Excel et colle-la dans la première case, elle se
        remplit automatiquement vers le bas.
      </p>
      <div className="mt-4 flex items-center justify-end gap-3">
        <FormMessage state={state} className="mr-auto" />
        <SubmitButton pending={pending}>Enregistrer les seuils</SubmitButton>
      </div>
    </form>
  );
}
