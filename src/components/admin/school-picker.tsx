"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { normalize } from "@/lib/utils";

type Option = { id: string; name: string; acronym: string | null };

/** Sélection multiple d'écoles avec recherche. */
export function SchoolPicker({ name, options, defaultValue = [] }: { name: string; options: Option[]; defaultValue?: string[] }) {
  const [selected, setSelected] = useState<string[]>(defaultValue);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const n = normalize(q);
    return options.filter((o) => !selected.includes(o.id) && (!n || normalize(`${o.name} ${o.acronym ?? ""}`).includes(n))).slice(0, 8);
  }, [q, options, selected]);

  const byId = new Map(options.map((o) => [o.id, o]));

  return (
    <div className="relative">
      {selected.map((id) => (
        <input key={id} type="hidden" name={name} value={id} />
      ))}
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-1.5 focus-within:border-primary focus-within:ring-4 focus-within:ring-[var(--ring)]">
        {selected.map((id) => (
          <span key={id} className="inline-flex items-center gap-1 rounded-lg bg-primary-soft py-0.5 pl-2 pr-1 text-[13px] font-semibold text-primary">
            {byId.get(id)?.acronym && !byId.get(id)!.name.startsWith(byId.get(id)!.acronym!) ? `${byId.get(id)!.acronym} · ` : ""}
            {byId.get(id)?.name ?? id}
            <button type="button" onClick={() => setSelected((s) => s.filter((x) => x !== id))} className="rounded p-0.5 hover:bg-primary/10" aria-label="Retirer">
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <span className="flex min-w-40 flex-1 items-center gap-1.5 px-1">
          <Search className="size-3.5 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            placeholder="Ajouter une école…"
            className="h-7 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
          />
        </span>
      </div>
      {open && filtered.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lg">
          {filtered.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSelected((s) => [...s, o.id]);
                  setQ("");
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-surface-2"
              >
                {o.acronym && <strong className="mr-1.5">{o.acronym}</strong>}
                <span className="text-ink-2">{o.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
