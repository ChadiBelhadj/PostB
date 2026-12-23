import Link from "next/link";
import { BrandMark } from "@/components/icons";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <BrandMark className="size-12 text-2xl" />
      <h1 className="mt-6 text-3xl font-extrabold text-ink">Page introuvable</h1>
      <p className="mt-2 max-w-sm text-ink-2">Cette page n&apos;existe pas ou a été déplacée.</p>
      <div className="mt-6 flex gap-2">
        <Link href="/" className={buttonClass("primary")}>Accueil</Link>
        <Link href="/ecoles" className={buttonClass("secondary")}>Voir les écoles</Link>
      </div>
    </div>
  );
}
