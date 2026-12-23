import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** Couleur de la barre du navigateur mobile dans l'admin (qui suit le mode sombre). */
export const ADMIN_THEME_COLOR = [
  { media: "(prefers-color-scheme: light)", color: "#f6f6f3" },
  { media: "(prefers-color-scheme: dark)", color: "#0e1013" },
];

export function AdminHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-3 hover:text-ink">
          <ArrowLeft className="size-4" /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-ink-3">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Panel({ title, description, children, className, actions }: { title?: ReactNode; description?: ReactNode; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="font-bold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[13px] text-ink-3">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export const th = "px-4 py-3 text-left text-xs font-semibold text-ink-3";
export const td = "px-4 py-3 align-middle";

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-2xl border border-line bg-surface", className)}>
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}

export function StatusDot({ on, labelOn = "Publié", labelOff = "Brouillon" }: { on: boolean; labelOn?: string; labelOff?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", on ? "text-success" : "text-ink-3")}>
      <span className={cn("size-1.5 rounded-full", on ? "bg-success" : "bg-ink-3")} />
      {on ? labelOn : labelOff}
    </span>
  );
}

export function Tabs({ tabs, active, base }: { tabs: { key: string; label: string; count?: number }[]; active: string; base: string }) {
  return (
    <div className="scrollbar-none mb-6 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={`${base}?tab=${t.key}`}
          scroll={false}
          className={cn(
            "-mb-px shrink-0 border-b-2 px-3 pb-2.5 pt-1 text-sm font-semibold transition-colors",
            active === t.key ? "border-primary text-ink" : "border-transparent text-ink-3 hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 rounded-full bg-surface-2 px-1.5 py-0.5 text-[11px] text-ink-3">{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}
