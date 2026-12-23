"use client";

import { useRef, useState } from "react";
import { Bold, Heading2, Heading3, Italic, Link, List, ListOrdered, Quote, Table } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

type Tool = { icon: typeof Bold; label: string; apply: (sel: string) => { text: string; cursor?: number }; block?: boolean };

const TOOLS: Tool[] = [
  { icon: Heading2, label: "Titre", block: true, apply: (s) => ({ text: `## ${s || "Titre"}` }) },
  { icon: Heading3, label: "Sous-titre", block: true, apply: (s) => ({ text: `### ${s || "Sous-titre"}` }) },
  { icon: Bold, label: "Gras", apply: (s) => ({ text: `**${s || "texte"}**` }) },
  { icon: Italic, label: "Italique", apply: (s) => ({ text: `*${s || "texte"}*` }) },
  { icon: List, label: "Liste", block: true, apply: (s) => ({ text: (s || "élément").split("\n").map((l) => `- ${l}`).join("\n") }) },
  { icon: ListOrdered, label: "Liste numérotée", block: true, apply: (s) => ({ text: (s || "étape").split("\n").map((l, i) => `${i + 1}. ${l}`).join("\n") }) },
  { icon: Quote, label: "Citation", block: true, apply: (s) => ({ text: `> ${s || "À noter"}` }) },
  { icon: Link, label: "Lien", apply: (s) => ({ text: `[${s || "texte du lien"}](https://)` }) },
  {
    icon: Table,
    label: "Tableau",
    block: true,
    apply: () => ({ text: "| Colonne 1 | Colonne 2 |\n|---|---|\n| Valeur | Valeur |" }),
  },
];

export function MarkdownEditor({
  name,
  defaultValue,
  rows = 12,
  placeholder,
}: {
  name: string;
  defaultValue?: string | null;
  rows?: number;
  placeholder?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const ref = useRef<HTMLTextAreaElement>(null);

  function apply(tool: Tool) {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const selected = value.slice(start, end);
    let { text } = tool.apply(selected);
    if (tool.block) {
      const before = value.slice(0, start);
      if (before && !before.endsWith("\n\n")) text = (before.endsWith("\n") ? "\n" : "\n\n") + text;
      text += "\n";
    }
    const next = value.slice(0, start) + text + value.slice(end);
    setValue(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + text.length, start + text.length);
    });
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface focus-within:border-primary focus-within:ring-4 focus-within:ring-[var(--ring)]">
      <div className="flex items-center gap-1 border-b border-line bg-surface-2 px-2 py-1.5">
        <div className="flex rounded-lg bg-surface p-0.5 text-[13px] font-semibold">
          {(["write", "preview"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn("rounded-md px-2.5 py-1", tab === t ? "bg-primary-soft text-primary" : "text-ink-3 hover:text-ink")}
            >
              {t === "write" ? "Écrire" : "Aperçu"}
            </button>
          ))}
        </div>
        {tab === "write" && (
          <div className="scrollbar-none ml-1 flex overflow-x-auto">
            {TOOLS.map((tool) => (
              <button
                key={tool.label}
                type="button"
                onClick={() => apply(tool)}
                title={tool.label}
                aria-label={tool.label}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-surface hover:text-ink"
              >
                <tool.icon className="size-4" />
              </button>
            ))}
          </div>
        )}
      </div>
      <textarea
        ref={ref}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        dir="auto"
        className={cn("block w-full resize-y bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-ink outline-none placeholder:text-ink-3", tab === "preview" && "hidden")}
      />
      {tab === "preview" && (
        <div className="min-h-40 px-4 py-3">
          {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-sm text-ink-3">Rien à afficher.</p>}
        </div>
      )}
    </div>
  );
}
