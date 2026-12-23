import type { Metadata, Viewport } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { ADMIN_THEME_COLOR } from "@/components/admin/admin-ui";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: ADMIN_THEME_COLOR };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [admin, settings] = await Promise.all([requireAdmin(), getSettings()]);
  return (
    <div className="admin-theme min-h-dvh">
      <AdminNav email={admin.email} siteName={settings.siteName} />
      <main className="lg:pl-60">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">{children}</div>
      </main>
    </div>
  );
}
