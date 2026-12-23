"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, Star, X } from "lucide-react";
import { BrandMark } from "@/components/icons";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/ecoles", label: "Écoles" },
  { href: "/actualites", label: "Actualités" },
  { href: "/agenda", label: "Agenda" },
  { href: "/simulateur", label: "Simulateur" },
];

export function Header({ siteName }: { siteName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  // Ctrl+K ouvre la recherche
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/recherche");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-4xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="mr-4 flex items-center gap-2 font-bold text-ink">
          <BrandMark className="size-7 text-[15px]" />
          {siteName}
        </Link>

        <nav className="hidden items-center gap-5 md:flex" aria-label="Navigation principale">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn("text-sm font-medium transition-colors", isActive(item.href) ? "text-primary" : "text-ink-2 hover:text-primary")}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center">
          <Link href="/recherche" className="inline-flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink" aria-label="Rechercher">
            <Search className="size-[18px]" />
          </Link>
          <Link
            href="/mes-ecoles"
            className={cn("inline-flex size-9 items-center justify-center rounded-lg hover:bg-surface-2", isActive("/mes-ecoles") ? "text-primary" : "text-ink-2")}
            aria-label="Mes écoles"
            title="Mes écoles"
          >
            <Star className="size-[18px]" />
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-9 items-center justify-center rounded-lg text-ink hover:bg-surface-2 md:hidden"
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-line md:hidden" aria-label="Navigation mobile">
          <div className="mx-auto flex max-w-4xl flex-col px-4 py-2">
            {[...NAV, { href: "/mes-ecoles", label: "Mes écoles" }].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn("py-2.5 text-[15px] font-medium", isActive(item.href) ? "text-primary" : "text-ink")}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
