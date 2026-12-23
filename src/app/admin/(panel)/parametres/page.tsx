import { AdminHeader, Panel } from "@/components/admin/admin-ui";
import { CategoryRow, FiliereRow, PasswordForm, SiteSettingsForm } from "@/components/admin/settings-forms";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export default async function SettingsPage() {
  const [settings, filieres, categories] = await Promise.all([
    getSettings(),
    db.filiere.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { seuils: true } } } }),
    db.category.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { schools: true } } } }),
  ]);

  return (
    <>
      <AdminHeader title="Paramètres" />
      <div className="space-y-6">
        <Panel title="Site" description="Nom, bandeau d'annonce et réseaux sociaux.">
          <SiteSettingsForm settings={settings} />
        </Panel>

        <Panel title="Domaines d'études" description="Catégories utilisées pour classer les écoles (page d'accueil, filtres).">
          <div className="space-y-2">
            {categories.map((c) => (
              <CategoryRow key={c.id} category={c} />
            ))}
            <p className="pt-2 text-xs font-semibold text-ink-3">Nouveau domaine</p>
            <CategoryRow />
          </div>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <Panel title="Filières du bac" description="Code court (affiché dans les tableaux), nom complet et ordre d'affichage.">
            <div className="space-y-2">
              {filieres.map((f) => (
                <FiliereRow key={f.id} filiere={f} />
              ))}
              <p className="pt-2 text-xs font-semibold text-ink-3">Nouvelle filière</p>
              <FiliereRow />
            </div>
          </Panel>
          <Panel title="Sécurité" description="Mot de passe du compte superadmin.">
            <PasswordForm />
          </Panel>
        </div>
      </div>
    </>
  );
}
