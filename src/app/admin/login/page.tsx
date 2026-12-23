import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { BrandMark } from "@/components/icons";
import { getAdmin } from "@/lib/auth";
import { ADMIN_THEME_COLOR } from "@/components/admin/admin-ui";

export const metadata: Metadata = { title: "Connexion admin", robots: { index: false } };
export const viewport: Viewport = { themeColor: ADMIN_THEME_COLOR };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getAdmin()) redirect("/admin");
  const { next } = await searchParams;
  return (
    <div className="admin-theme flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMark className="size-11 text-xl" />
          <h1 className="mt-4 text-xl font-extrabold text-ink">Espace administrateur</h1>
          <p className="mt-1 text-sm text-ink-3">Connecte-toi pour gérer le contenu du site.</p>
        </div>
        <LoginForm next={next} />
      </div>
    </div>
  );
}
