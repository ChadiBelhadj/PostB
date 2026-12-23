import type { Metadata } from "next";
import { MyschoolsView } from "@/components/site/my-schools";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Mes écoles", robots: { index: false } };

export default function MySchoolsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader title="Mes écoles">Les écoles que tu suis et leurs prochaines dates. Enregistré sur cet appareil, sans compte.</PageHeader>
      <MyschoolsView />
    </div>
  );
}
