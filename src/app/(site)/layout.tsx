import Link from "next/link";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const showBanner = settings.bannerEnabled === "true" && settings.bannerText.trim();

  return (
    <div className="flex min-h-dvh flex-col">
      {showBanner && (
        <div className="border-b border-primary/15 bg-primary-soft text-primary">
          <div className="mx-auto max-w-4xl px-4 py-2 text-center text-[13px] font-medium sm:px-6">
            {settings.bannerLink ? (
              <Link href={settings.bannerLink} className="font-semibold hover:underline">
                {settings.bannerText} →
              </Link>
            ) : (
              settings.bannerText
            )}
          </div>
        </div>
      )}
      <Header siteName={settings.siteName} />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} />
    </div>
  );
}
