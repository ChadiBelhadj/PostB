"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import { ImageIcon, Loader2, Trash, Upload } from "lucide-react";
import { uploadFile } from "./upload-client";
import { cn } from "@/lib/utils";

export function ImageUpload({
  name,
  defaultValue,
  aspect = "square",
  label = "Choisir une image",
}: {
  name: string;
  defaultValue?: string | null;
  aspect?: "square" | "wide";
  label?: string;
}) {
  const [key, setKey] = useState(defaultValue ?? "");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setProgress(0);
    try {
      const res = await uploadFile(file, { kind: "image" }, setProgress);
      if (res.key) setKey(res.key);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-4">
      <input type="hidden" name={name} value={key} />
      <div
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-line-strong bg-surface-2",
          aspect === "square" ? "size-20" : "h-24 w-40",
        )}
      >
        {progress !== null ? (
          <span className="flex flex-col items-center gap-1 text-xs text-ink-3">
            <Loader2 className="size-5 animate-spin" /> {progress}%
          </span>
        ) : key ? (
          <img src={`/media/${key}`} alt="" className={cn("size-full", aspect === "square" ? "object-contain p-1" : "object-cover")} />
        ) : (
          <ImageIcon className="size-6 text-ink-3" />
        )}
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => input.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-semibold text-ink hover:bg-surface-2">
            <Upload className="size-4" /> {key ? "Remplacer" : label}
          </button>
          {key && (
            <button type="button" onClick={() => setKey("")} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-danger hover:bg-danger-soft">
              <Trash className="size-4" /> Retirer
            </button>
          )}
        </div>
        <p className="text-xs text-ink-3">PNG, JPG ou WebP.</p>
        {error && <p className="text-xs font-semibold text-danger">{error}</p>}
      </div>
      <input ref={input} type="file" accept=".png,.jpg,.jpeg,.webp,.gif" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
    </div>
  );
}
