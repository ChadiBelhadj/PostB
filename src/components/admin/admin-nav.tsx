"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  School,
  Settings,
  X,
} from "lucide-react";
import { logout } from "@/actions/auth";
import { BrandMark } from "@/components/icons";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
  { href: "/admin/actualites", label: "Actualités", icon: Newspaper },
  { href: "/admin/ecoles", label: "Écoles", icon: School },
  { href: "/admin/documents", label: "Documents", icon: FileText },
  { href: "/admin/seuils", label: "Seuils", icon: BarChart3 },
  { href: "/admin/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/admin/parametres", label: "Paramètres", icon: Settings },
];

export function AdminNav({ email, siteName }: { email: string; siteName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const links = (
    <nav className="flex flex-col gap-0.5">
      {NAV.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              active ? "bg-primary-soft text-primary" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
            )}
          >
            <item.icon className="size-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-1 border-t border-line pt-3">
      <a href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink">
        <ExternalLink className="size-[18px]" /> Voir le site
      </a>
      <form action={logout}>
        <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink">
          <LogOut className="size-[18px]" /> Déconnexion
        </button>
      </form>
      <p className="truncate px-3 pt-1 text-xs text-ink-3">{email}</p>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-surface p-3 lg:flex">
        <Link href="/admin" className="mb-5 flex items-center gap-2.5 px-2 pt-2 font-extrabold text-ink">
          <BrandMark />
          <span>{siteName}</span>
          <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-bg">Admin</span>
        </Link>
        <div className="flex-1">{links}</div>
        {footer}
      </aside>

      {/* Mobile */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <button onClick={() => setOpen(true)} className="-ml-1 rounded-lg p-1.5 text-ink hover:bg-surface-2" aria-label="Menu">
          <Menu className="size-5" />
        </button>
        <span className="font-extrabold text-ink">{siteName} · Admin</span>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-surface p-3">
            <div className="mb-4 flex items-center justify-between px-2 pt-1">
              <span className="flex items-center gap-2 font-extrabold text-ink">
                <BrandMark /> Admin
              </span>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-surface-2" aria-label="Fermer">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1">{links}</div>
            {footer}
          </div>
        </div>
      )}
    </>
  );
}
