"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";

/** Un seul bouton : feuille de partage native sur mobile (WhatsApp inclus), copie du lien sinon. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {}
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <button type="button" onClick={share} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-ink hover:bg-surface-2">
      {copied ? <Check className="size-4 text-success" /> : <Share2 className="size-4" />}
      {copied ? "Lien copié" : "Partager"}
    </button>
  );
}
