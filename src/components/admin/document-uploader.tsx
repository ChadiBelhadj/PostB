"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CheckCircle2, CircleAlert, FileUp, Loader2, X } from "lucide-react";
import { uploadFile } from "./upload-client";
import { Button, Input, Select } from "@/components/ui";
import { DOC_TYPES } from "@/lib/constants";
import { cn, formatBytes } from "@/lib/utils";

type Item = {
  id: string;
  file: File;
  title: string;
  type: string;
  year: string;
  subject: string;
  status: "pending" | "uploading" | "done" | "error";
  progress: number;
  error?: string;
};

const SUBJECTS: [RegExp, string][] = [
  [/math/i, "Mathématiques"],
  [/phys/i, "Physique"],
  [/chim/i, "Chimie"],
  [/svt|bio/i, "SVT"],
  [/fran[cç]ais|french/i, "Français"],
  [/anglais|english/i, "Anglais"],
  [/logique|psycho/i, "Logique"],
  [/culture/i, "Culture générale"],
  [/dessin/i, "Dessin"],
];

/** Devine le type, l'année et la matière à partir du nom de fichier. */
function guess(name: string, defaults: { type: string; year: string; subject: string }) {
  const n = name.toLowerCase();
  const type = /corrig|correction|solution/.test(n)
    ? "CORRIGE"
    : /admis|resultat/.test(n)
      ? "LISTE_ADMIS"
      : /attente/.test(n)
        ? "LISTE_ATTENTE"
        : /presel|convoq|pr[ée]s[ée]lec/.test(n)
          ? "LISTE_PRESELECTION"
          : /sujet|epreuve|concours|examen/.test(n)
            ? "EPREUVE"
            : defaults.type;
  const year = /(20\d{2})/.exec(n)?.[1] ?? defaults.year;
  const subject = SUBJECTS.find(([re]) => re.test(n))?.[1] ?? defaults.subject;
  const title = name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return { type, year, subject, title };
}

export function DocumentUploader({
  schools,
  schoolId: fixedSchoolId,
  newsId,
  defaultType = "EPREUVE",
  compact,
}: {
  schools?: { id: string; name: string; acronym: string | null }[];
  schoolId?: string;
  newsId?: string;
  defaultType?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [defaults, setDefaults] = useState({ type: defaultType, year: String(new Date().getFullYear()), subject: "", schoolId: fixedSchoolId ?? "" });

  function add(files: FileList | null) {
    if (!files) return;
    const next = [...files].map((file) => ({
      id: `${file.name}-${file.size}-${Math.random()}`,
      file,
      ...guess(file.name, defaults),
      status: "pending" as const,
      progress: 0,
    }));
    setItems((prev) => [...prev, ...next]);
    if (input.current) input.current.value = "";
  }

  function update(id: string, patch: Partial<Item>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  async function send() {
    setBusy(true);
    for (const it of items.filter((i) => i.status === "pending" || i.status === "error")) {
      update(it.id, { status: "uploading", progress: 0, error: undefined });
      try {
        await uploadFile(
          it.file,
          {
            kind: "document",
            title: it.title,
            type: it.type,
            year: it.year,
            subject: it.subject,
            schoolId: fixedSchoolId ?? defaults.schoolId,
            newsId,
          },
          (p) => update(it.id, { progress: p }),
        );
        update(it.id, { status: "done", progress: 100 });
      } catch (e) {
        update(it.id, { status: "error", error: (e as Error).message });
      }
    }
    setBusy(false);
    router.refresh();
  }

  const pending = items.filter((i) => i.status === "pending" || i.status === "error").length;
  const showSchool = !fixedSchoolId && schools;

  return (
    <div className="space-y-4">
      {!compact && (
        <div className={cn("grid gap-2", showSchool ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
          {showSchool && (
            <Select value={defaults.schoolId} onChange={(e) => setDefaults({ ...defaults, schoolId: e.target.value })} aria-label="École">
              <option value="">Aucune école (général)</option>
              {schools!.map((s) => (
                <option key={s.id} value={s.id}>{s.acronym && !s.name.startsWith(s.acronym) ? `${s.acronym} — ` : ""}{s.name}</option>
              ))}
            </Select>
          )}
          <Select value={defaults.type} onChange={(e) => setDefaults({ ...defaults, type: e.target.value })} aria-label="Type par défaut">
            {DOC_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </Select>
          <Input value={defaults.year} onChange={(e) => setDefaults({ ...defaults, year: e.target.value })} placeholder="Année" inputMode="numeric" aria-label="Année par défaut" />
          <Input value={defaults.subject} onChange={(e) => setDefaults({ ...defaults, subject: e.target.value })} placeholder="Matière (optionnel)" aria-label="Matière par défaut" />
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
        onClick={() => input.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition-colors",
          compact ? "py-6" : "py-10",
          drag ? "border-primary bg-primary-soft" : "border-line-strong hover:border-primary/60 hover:bg-surface-2",
        )}
      >
        <FileUp className="size-7 text-primary" />
        <p className="mt-2 text-sm font-semibold text-ink">Glisse tes fichiers ici ou clique pour choisir</p>
        <p className="mt-0.5 text-xs text-ink-3">PDF, images, Word, Excel… plusieurs fichiers à la fois. Le type, l&apos;année et la matière sont devinés depuis le nom du fichier.</p>
        <input ref={input} type="file" multiple className="hidden" onChange={(e) => add(e.target.files)} />
      </div>

      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.id} className="rounded-xl border border-line bg-surface p-3">
              <div className="grid items-center gap-2 md:grid-cols-[minmax(0,1fr)_180px_90px_150px_32px]">
                <Input value={it.title} onChange={(e) => update(it.id, { title: e.target.value })} disabled={it.status === "done"} aria-label="Titre" className="h-9" />
                <Select value={it.type} onChange={(e) => update(it.id, { type: e.target.value })} disabled={it.status === "done"} aria-label="Type" className="h-9">
                  {DOC_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </Select>
                <Input value={it.year} onChange={(e) => update(it.id, { year: e.target.value })} disabled={it.status === "done"} placeholder="Année" aria-label="Année" className="h-9" />
                <Input value={it.subject} onChange={(e) => update(it.id, { subject: e.target.value })} disabled={it.status === "done"} placeholder="Matière" aria-label="Matière" className="h-9" />
                <span className="flex justify-center">
                  {it.status === "done" ? (
                    <CheckCircle2 className="size-5 text-success" />
                  ) : it.status === "uploading" ? (
                    <Loader2 className="size-5 animate-spin text-primary" />
                  ) : it.status === "error" ? (
                    <CircleAlert className="size-5 text-danger" />
                  ) : (
                    <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))} className="rounded-md p-1 text-ink-3 hover:bg-surface-2 hover:text-ink" aria-label="Retirer">
                      <X className="size-4" />
                    </button>
                  )}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3 text-xs text-ink-3">
                <span className="truncate">{it.file.name} · {formatBytes(it.file.size)}</span>
                {it.status === "uploading" && (
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <span className="block h-full bg-primary transition-all" style={{ width: `${it.progress}%` }} />
                  </span>
                )}
                {it.error && <span className="font-semibold text-danger">{it.error}</span>}
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button type="button" onClick={() => setItems((p) => p.filter((i) => i.status !== "done"))} className="text-sm font-semibold text-ink-3 hover:text-ink">
              Vider les fichiers envoyés
            </button>
            <Button type="button" onClick={send} disabled={busy || pending === 0}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              Envoyer {pending > 0 ? `${pending} fichier${pending > 1 ? "s" : ""}` : ""}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
