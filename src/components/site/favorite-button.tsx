"use client";

import { Star } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

// Favoris stockés dans le navigateur : pas besoin de compte.
const KEY = "jp:favorites";
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

let snapshot: string | null = null;
function getSnapshot() {
  try {
    snapshot = localStorage.getItem(KEY) ?? "[]";
  } catch {
    snapshot = "[]";
  }
  return snapshot;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  let favorites: string[] = [];
  try {
    favorites = JSON.parse(raw);
  } catch {}
  return favorites;
}

export function toggleFavorite(slug: string) {
  const current = read();
  const next = current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug];
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

export function FavoriteButton({ slug, variant = "icon" }: { slug: string; variant?: "icon" | "full" }) {
  const favorites = useFavorites();
  const active = favorites.includes(slug);
  const label = active ? "Retirer de mes écoles" : "Suivre cette école";

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(slug);
      }}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg transition-colors hover:bg-surface-2",
        variant === "icon" ? "size-9" : "h-9 border border-line px-3 text-sm font-medium text-ink",
      )}
    >
      <Star className={cn("size-4", active ? "fill-amber-400 text-amber-500" : "text-ink-3")} />
      {variant === "full" && (active ? "Suivie" : "Suivre")}
    </button>
  );
}
