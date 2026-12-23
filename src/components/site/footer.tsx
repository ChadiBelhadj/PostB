import Link from "next/link";
import type { SiteSettings } from "@/lib/settings";

export function Footer({ settings }: { settings: SiteSettings }) {
  const links = [
    { href: "/ecoles", label: "Écoles" },
    { href: "/agenda", label: "Agenda" },
    { href: "/seuils", label: "Seuils" },
    { href: "/concours", label: "Anciens concours" },
    { href: "/simulateur", label: "Simulateur" },
  ];
  const socials = [
    settings.whatsappUrl && { href: settings.whatsappUrl, label: "WhatsApp" },
    settings.instagramUrl && { href: settings.instagramUrl, label: "Instagram" },
    settings.tiktokUrl && { href: settings.tiktokUrl, label: "TikTok" },
    settings.telegramUrl && { href: settings.telegramUrl, label: "Telegram" },
    settings.contactEmail && { href: `mailto:${settings.contactEmail}`, label: "Contact" },
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8 text-sm sm:px-6">
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-ink-2">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-ink">{l.label}</Link>
          ))}
          {socials.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-ink">{s.label}</a>
          ))}
        </nav>
        <p className="text-xs text-ink-3">
          © {new Date().getFullYear()} {settings.siteName} — informations fournies à titre indicatif, vérifiez toujours auprès des sites officiels.
        </p>
      </div>
    </footer>
  );
}
